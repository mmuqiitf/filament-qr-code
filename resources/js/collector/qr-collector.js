import { qrFeedback } from '../camera/audio-feedback.js';
import { sanitizeScannedValue } from '../hardware/qr-hardware-scanner.js';
import { createInViewTracker, createScanDeduper, normalizeCode } from '../hardware/scan-pipeline.js';
import { retryDelay } from '../offline/queue.js';
import { offlineQueueUiMixin } from '../offline/queue-ui.js';
import { inputRouter } from '../hardware/input-router.js';
import { announcerMixin, formatMessage } from '../camera/announcer.js';
import { messagesFrom } from '../messages.js';
import { bindOnlineState, offlineBlockResult, rememberRejection } from '../camera/online-state.js';
import { collectorChecksMixin } from './checks.js';
import { collectorCsvMixin } from './csv.js';
import { collectorOfflineMixin } from './offline.js';
import { collectorStateMixin, normalizeInitialItems } from './state.js';
import {
    emitScanFeedback,
    ensureScannerInstance,
    extractFrameCodes,
    cameraAccessGranted,
    loadCameraDevices,
    persistCameraId,
    resolveDecoderModule,
    cameraControlsMixin,
    refreshCameraControls,
    resolveQrboxFor,
    stopCameraFeed,
    startCameraFeed,
    watchPageVisibility,
    currentCameraRun,
    storageKeyFor,
} from '../camera/qr-camera-core.js';

/**
 * Alpine component for QrCollector (batch scanning).
 */
export default function qrCollectorComponent({
    state = null,
    statePath = null,
    allowDuplicates = false,
    quantity = false,
    maxItems = null,
    csvImport = false,
    csvExport = false,
    csvFileName = 'collected-codes.csv',
    sound = true,
    vibrate = true,
    beepFrequency = 880,
    beepDurationMs = 80,
    vibrateDurationMs = 100,
    hardwareScanner = true,
    burstThresholdMs = 50,
    terminators = ['Enter', 'Tab'],
    minBarcodeLength = 2,
    minFastKeys = 3,
    scanTimeoutMs = 150,
    fps = 25,
    qrbox = 250,
    scanRegion = null,
    preferRearCamera = true,
    formats = [],
    cameraControls = true,
    delayBetweenScansMs = 1200,
    multiCode = false,
    decoder = 'auto',
    wasmUrl = null,
    cameraStorageKey = null,
    autoStart = false,
    wireScanHandler = false,
    itemAcceptHandler = false,
    hasItemRules = false,
    normalize = null,
    announcements = true,
    customAnnouncements = false,
    componentKey = null,
    actionName = null,
    offline = 'banner',
    offlineBlockedMessage = null,
    offlineQueue = null,
    ...messageOptions
} = {}) {
    const messages = messagesFrom(messageOptions);
    const announceOptions = { announcements, customAnnouncements, componentKey };
    const initialItems = normalizeInitialItems(state, quantity);
    const frameDeduper = createScanDeduper({ multi: true });
    const rejectionDeduper = createScanDeduper({ multi: true });
    const inViewTracker = createInViewTracker();
    const inFlightDirectIds = new Set();

    const storageKey = cameraStorageKey || storageKeyFor('collector');

    return {
        ...cameraControlsMixin(),
        ...announcerMixin(),
        ...offlineQueueUiMixin(),
        ...collectorStateMixin({ maxItems, quantity, allowDuplicates, rejectionDeduper, messages }),
        ...collectorCsvMixin({
            csvFileName,
            csvImport,
            csvExport,
            componentKey,
            maxItems,
            allowDuplicates,
            quantity,
            messages,
        }),
        ...collectorChecksMixin({
            wireScanHandler,
            itemAcceptHandler,
            actionName,
            componentKey,
            hasItemRules,
            quantity,
            sound,
            vibrate,
            beepFrequency,
            beepDurationMs,
            vibrateDurationMs,
            delayBetweenScansMs,
            messages,
            announceOptions,
            rejectionDeduper,
        }),
        ...collectorOfflineMixin({
            statePath,
            offline,
            hasItemRules,
            wireScanHandler,
            itemAcceptHandler,
            componentKey,
            offlineQueue,
            quantity,
            sound,
            vibrate,
            beepFrequency,
            beepDurationMs,
            vibrateDurationMs,
            messages,
            messageOptions,
            announcements,
            announceOptions,
            inFlightDirectIds,
        }),
        state,
        items: initialItems,
        lastAddedCode: null,
        statePath: statePath,
        scannedSet: new Set(initialItems.map((i) => i.code)),
        importReport: null,
        isScanning: false,
        isProcessing: false,
        queuedScan: null,
        isLoading: false,
        hasError: false,
        errorMessage: '',
        isOnline: true,
        offlineMode: offline,
        offlineBlockedMessage: offlineBlockedMessage || messages.offlineBlockedMessage,
        rejectionReasons: [],
        devices: [],
        selectedDeviceId: null,
        html5Qrcode: null,
        elementId: '',
        unregisterTarget: null,
        stateDeferred: false,

        init() {
            bindOnlineState(this);
            this.setUpOfflineQueue();
            if (this.items.length === 0 && Array.isArray(this.state) && this.state.length > 0) {
                this.items = normalizeInitialItems(this.state, quantity);
                this.scannedSet = new Set(this.items.map((i) => i.code));
            }

            this.elementId = `qr-collector-${this.$id('qr-col')}`;

            this.stopWatchingVisibility = watchPageVisibility(this, {
                stop: () => this.stopCollector(),
                resume: () => this.startCollector(),
            });

            if (hardwareScanner) {
                this.unregisterTarget = inputRouter().register({
                    id: `collector-${this.elementId}-${Math.random().toString(36).slice(2)}`,
                    element: this.$root ?? this.$el,
                    name: null,
                    kind: 'collector',
                    scope: 'page',
                    detection: { burstThresholdMs, minFastKeys, minBarcodeLength, terminators, scanTimeoutMs },
                    accept: () => !this.isProcessing,
                    hold: (scannedValue) => this.holdScan(scannedValue, 'hardware'),
                    deliver: (scannedValue) => this.handleDetectedCode(scannedValue, 'hardware'),
                });
            }

            // Listing devices asks for the camera: wait for Start unless auto-start
            // is on or access is already granted.
            if (autoStart) {
                this.loadCameras();
            } else {
                cameraAccessGranted().then((granted) => {
                    if (granted) this.loadCameras({ start: false });
                });
            }
        },

        destroy() {
            this.queuedScan = null;
            clearTimeout(this.commitTimer);
            this.detachQueue();
            this.unbindOnlineState?.();
            this.stopWatchingVisibility?.();
            this.stopWatchingVisibility = null;
            this.unregisterTarget?.();
            this.unregisterTarget = null;
            this.stopCollector();
        },

        serializedState() {
            if (quantity) {
                return this.items.map((i) => ({
                    code: i.code,
                    qty: Math.max(1, parseInt(i.qty, 10) || 1),
                }));
            }

            return this.items.map((i) => i.code);
        },

        syncState() {
            const payload = this.serializedState();
            if (!this.statePath || !this.$wire) return;

            // Queue mode, while scans wait or replay: write the list locally only.
            // Livewire sends it with the next request that gets through, and
            // flushDeferredState() commits it once the queue is empty.
            if (this.offlineQueue && (this.isOnline === false || this.queueSyncing || this.offlineQueue.size() > 0)) {
                this.stateDeferred = true;
                this.$wire.set(this.statePath, payload, false);

                return;
            }

            this.stateDeferred = false;
            this.$wire.set(this.statePath, payload);
        },

        flushDeferredState() {
            if (
                this.stateCommit ||
                !this.stateDeferred ||
                this.isOnline === false ||
                (this.offlineQueue?.size() ?? 0) > 0
            )
                return;

            const commit = this.$wire?.$commit?.();

            if (typeof commit?.then !== 'function') {
                this.stateDeferred = false;

                return;
            }

            // Stay dirty until the commit lands. A lost commit must not look synced,
            // and must not run the scan hooks again.
            this.stateCommit = commit
                .then(() => {
                    this.stateDeferred = false;
                    this.commitAttempts = 0;
                })
                .catch(() => {
                    this.commitAttempts = (this.commitAttempts ?? 0) + 1;

                    // Offline, back online or page show starts it again (queueResumed()).
                    if (this.commitAttempts > 5 || this.isOnline === false) return;

                    this.commitTimer = setTimeout(() => this.flushDeferredState(), retryDelay(this.commitAttempts - 1));
                })
                .finally(() => {
                    this.stateCommit = null;
                });
        },

        /** Back online, page shown or Retry: a list commit that was lost gets a fresh set of attempts. */
        queueResumed() {
            this.commitAttempts = 0;
            clearTimeout(this.commitTimer);
            this.flushDeferredState();
        },

        async loadCameras({ start = autoStart } = {}) {
            // A destroy while devices load bumps the run: skip the auto-start.
            const run = currentCameraRun(this);
            let decoderModule;
            try {
                decoderModule = await resolveDecoderModule(formats, { decoder, wasmUrl });
            } catch {
                this.hasError = true;
                this.errorMessage = messages.decoderFailedMessage;
                return;
            }

            await loadCameraDevices(this, {
                Html5QrcodeClass: decoderModule.Html5Qrcode,
                preferRearCamera,
                storageKey,
                deniedMessage: messages.cameraUnavailableMessage,
                emptyMessage: messages.noCamerasMessage,
                insecureMessage: messages.insecureMessage,
                fixedMessage: true,
            });

            if (start && !this.hasError) {
                await this.startCollector({ reloaded: true, run });
            }
        },

        // Retry button of the shared camera-status overlay.
        async retryCamera() {
            this.hasError = false;
            this.errorMessage = '';
            await this.loadCameras({ start: false });

            if (this.selectedDeviceId && !this.hasError) {
                await this.startCollector();
            }
        },

        currentQrbox() {
            return resolveQrboxFor(this.elementId, qrbox, formats, scanRegion);
        },

        async startCollector({ reloaded = false, run = null } = {}) {
            run ??= currentCameraRun(this);

            // Start pressed before the permission prompt resolved: load the
            // cameras now instead of silently doing nothing.
            if (!this.selectedDeviceId && !reloaded) {
                await this.loadCameras({ start: false });
            }

            if (currentCameraRun(this) !== run) {
                return;
            }

            if (!this.selectedDeviceId) {
                if (!this.hasError) {
                    this.hasError = true;
                    this.errorMessage = messages.cameraUnavailableMessage;
                }

                return;
            }

            if (this.isScanning) {
                await this.stopCollector();
            }

            if (currentCameraRun(this) !== run) {
                return;
            }

            let decoderModule;
            try {
                decoderModule = await resolveDecoderModule(formats, { decoder, wasmUrl });
            } catch {
                if (currentCameraRun(this) !== run) {
                    return;
                }
                this.hasError = true;
                this.errorMessage = messages.decoderFailedMessage;
                return;
            }

            if (currentCameraRun(this) !== run) {
                return;
            }

            await this.waitForViewfinderLayout();

            if (currentCameraRun(this) !== run) {
                return;
            }

            if (!this.html5Qrcode) {
                const decoderFormats = decoderModule.Html5QrcodeSupportedFormats;
                ensureScannerInstance(this, this.elementId, formats, decoderModule.Html5Qrcode, decoderFormats);
            }

            try {
                const scanConfig = {
                    fps,
                    qrbox: this.currentQrbox(),
                    ...(multiCode ? { multiCode: true, onResults: (hits) => this.handleDetectedFrame(hits) } : {}),
                };
                if (
                    !(await startCameraFeed(
                        this,
                        () =>
                            this.html5Qrcode.start(
                                this.selectedDeviceId,
                                scanConfig,
                                (decodedText) => {
                                    this.handleDetectedCode(decodedText);
                                },
                                () => {},
                            ),
                        run,
                    ))
                ) {
                    return;
                }
                refreshCameraControls(this, cameraControls);
                persistCameraId(storageKey, this.selectedDeviceId);
            } catch (err) {
                console.debug('Collector camera start failed:', err);
                this.hasError = true;
                this.errorMessage = messages.cameraStartFailedMessage;
            }
        },

        // html5-qrcode sizes the <video> from the container's width at start.
        // Inside an opening action modal that width is still 0, which leaves a
        // zero-sized, invisible feed, so wait (bounded) for real layout first.
        async waitForViewfinderLayout(timeoutMs = 2000) {
            const element = document.getElementById(this.elementId);
            const deadline = Date.now() + timeoutMs;

            while (element && element.clientWidth === 0 && Date.now() < deadline) {
                await new Promise((resolve) => requestAnimationFrame(resolve));
            }
        },

        async stopCollector() {
            inViewTracker.clear();
            await stopCameraFeed(this, 'collector');
        },

        handleDetectedCode(code, source = 'camera') {
            const trimmed = normalizeCode(sanitizeScannedValue(code), normalize);
            if (!trimmed || this.isProcessing) return;

            const blocked = offlineBlockResult(this, trimmed, source);
            if (blocked) {
                this.rejectCode(trimmed, blocked.message);

                return blocked;
            }

            if (this.offlineQueue) {
                return this.handleQueuedCode(trimmed, source);
            }

            if (!quantity && !allowDuplicates && this.scannedSet.has(trimmed)) {
                // The code just added is usually still in view: not a new rejection.
                if (trimmed !== this.lastAddedCode) {
                    this.rejectCode(trimmed, messages.duplicateMessage);
                }

                return;
            }

            if (hasItemRules) {
                return this.acceptWhenItemRulesPass(trimmed, source);
            }

            const existingItem = quantity ? this.items.find((i) => i.code === trimmed) : null;
            if (maxItems !== null && !existingItem && this.items.length >= maxItems) {
                this.rejectCode(trimmed, this.maxItemsError());

                return;
            }

            this.acceptCode(trimmed, source);
        },

        holdScan(scannedText, source = 'hardware') {
            const code = sanitizeScannedValue(scannedText);

            if (!code) {
                return false;
            }

            if (this.queuedScan) {
                window.dispatchEvent(
                    new CustomEvent('qr-scan-dropped', {
                        detail: { value: code, field: this.statePath || null, source },
                    }),
                );

                return true;
            }

            this.queuedScan = { code, source };

            return true;
        },

        replayQueuedScan() {
            if (this.isProcessing) {
                return;
            }

            const queued = this.queuedScan;
            this.queuedScan = null;

            if (!queued) {
                return;
            }

            this.$nextTick(() => {
                if (this.isProcessing) {
                    if (!this.queuedScan) {
                        this.queuedScan = queued;
                    } else {
                        window.dispatchEvent(
                            new CustomEvent('qr-scan-dropped', {
                                detail: { value: queued.code, field: this.statePath || null, source: queued.source },
                            }),
                        );
                    }

                    return;
                }

                this.handleDetectedCode(queued.code, queued.source);
            });
        },

        async handleDetectedFrame(hits, source = 'camera') {
            if (this.isProcessing) {
                return;
            }

            if (!multiCode) {
                const [first] = extractFrameCodes(hits);
                if (first) {
                    return this.handleDetectedCode(first, source);
                }

                return;
            }

            const normalizedCodes = [];
            const seenInFrame = new Set();

            for (const raw of extractFrameCodes(hits)) {
                const trimmed = normalizeCode(sanitizeScannedValue(raw), normalize);
                if (!trimmed || seenInFrame.has(trimmed)) {
                    continue;
                }

                seenInFrame.add(trimmed);
                normalizedCodes.push(trimmed);
            }

            const { previouslyInView } = inViewTracker.update(normalizedCodes);

            if (normalizedCodes.length === 0) {
                return;
            }

            const blocked = offlineBlockResult(this, normalizedCodes[0], source);
            if (blocked) {
                this.rejectCode(normalizedCodes[0], blocked.message);

                return blocked;
            }

            const pendingSet = this.offlineQueue ? new Set(this.heldScans.map((scan) => scan.code)) : null;
            const candidates = [];

            for (const trimmed of normalizedCodes) {
                // A code held continuously in view after cooldown expires should not spam Duplicate rejections.
                const isListedOrPending = this.scannedSet.has(trimmed) || Boolean(pendingSet?.has(trimmed));
                if (!quantity && !allowDuplicates && isListedOrPending && previouslyInView.has(trimmed)) {
                    continue;
                }

                if (
                    delayBetweenScansMs > 0 &&
                    frameDeduper.isDuplicate(trimmed, delayBetweenScansMs, { multi: true })
                ) {
                    continue;
                }

                candidates.push(trimmed);
            }

            if (candidates.length === 0) {
                return;
            }

            this.isProcessing = true;
            const accepted = [];
            const rejections = [];
            let heldCount = 0;
            let shouldKickQueue = false;
            let lastHeldCode = null;

            try {
                let keptInvalid = false;

                const applyKeptInvalid = (code, reason) => {
                    this.addItem(code, { invalid: true, error: reason });
                    keptInvalid = true;
                    rejections.push(reason);
                };

                for (const trimmed of candidates) {
                    if (this.offlineQueue) {
                        const outcome = await this.dispatchQueuedScan(trimmed, source, { silent: true });

                        if (outcome.stage === 'list_rejected') {
                            rejections.push(outcome.message);
                        } else if (outcome.stage === 'rejected') {
                            rejections.push(outcome.result.message);
                        } else if (outcome.stage === 'held') {
                            heldCount++;
                            shouldKickQueue ||= Boolean(outcome.shouldKick);
                            lastHeldCode = trimmed;
                        } else if (outcome.result.passes) {
                            accepted.push({
                                code: outcome.result.code,
                                item: this.addItem(outcome.result.code),
                                alreadyNotifiedWire: wireScanHandler || itemAcceptHandler,
                            });
                        } else if (outcome.result.keep === true) {
                            applyKeptInvalid(
                                outcome.result.code ?? trimmed,
                                outcome.result.message || messages.scanFailedMessage,
                            );
                        } else {
                            rejections.push(outcome.result.message || messages.scanFailedMessage);
                        }

                        continue;
                    }

                    const outcome = await this.evaluateItemCandidate(trimmed, source);
                    if (outcome.passes) {
                        accepted.push({ code: outcome.code, item: this.addItem(outcome.code) });
                    } else if (outcome.keep === true) {
                        applyKeptInvalid(outcome.code, outcome.rejected);
                    } else if (outcome.rejected) {
                        rejections.push(outcome.rejected);
                    }
                }

                if (keptInvalid && accepted.length === 0) {
                    this.syncState();
                }
            } finally {
                this.isProcessing = false;
                this.replayQueuedScan();
            }

            if (shouldKickQueue && !this.queuePaused && this.isOnline !== false) {
                this.offlineQueue?.kick();
            }

            if (heldCount > 0 && accepted.length === 0 && !this.queuePaused) {
                this.queueHeldFeedback();
                this.queueAnnounce(this.queueText('queueHeldAnnouncement', { code: lastHeldCode }));
            }

            for (const reason of rejections) {
                this.rejectionReasons = rememberRejection(this.rejectionReasons, reason);
            }

            if (accepted.length > 0) {
                const last = accepted[accepted.length - 1];
                this.lastAddedCode = last.code;
                const total = quantity ? this.totalQuantity() : this.items.length;

                this.announceScan(announceOptions, {
                    code: last.code,
                    accepted: true,
                    fallback:
                        accepted.length === 1
                            ? formatMessage(messages.addedAnnouncement, { code: last.code, count: total })
                            : formatMessage(messages.batchAddedAnnouncement, { added: accepted.length, count: total }),
                });

                emitScanFeedback(qrFeedback, {
                    sound,
                    vibrate,
                    beepFrequency,
                    beepDurationMs,
                    vibrateDurationMs,
                });

                for (const { code, item, alreadyNotifiedWire } of accepted) {
                    if (alreadyNotifiedWire) {
                        continue;
                    }

                    this.notifyAddedChannel(code, item);
                }

                this.syncState();
            } else if (rejections.length > 0) {
                this.announceScan(announceOptions, {
                    code: candidates[0],
                    accepted: false,
                    reason: rejections[0],
                    fallback: formatMessage(messages.rejectedAnnouncement, { reason: rejections[0] }),
                });
            }
        },
    };
}
