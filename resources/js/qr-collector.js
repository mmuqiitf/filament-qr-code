import { qrFeedback } from './audio-feedback.js';
import { sanitizeScannedValue } from './qr-hardware-scanner.js';
import {
    createInViewTracker,
    createScanDeduper,
    normalizeCode,
    requestActionItemCheck,
    requestCollectorNotify,
    requestScanCheck,
} from './scan-pipeline.js';
import { retryDelay } from './offline-queue.js';
import { createScanQueue } from './scanner-offline-queue.js';
import { offlineQueueUiMixin } from './queue-ui.js';
import { inputRouter } from './input-router.js';
import { announcerMixin, formatMessage } from './announcer.js';
import { messagesFrom } from './messages.js';
import { bindOnlineState, offlineBlockResult, rememberRejection } from './online-state.js';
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
} from './qr-camera-core.js';

function normalizeInitialItems(state, quantity) {
    if (!Array.isArray(state)) {
        return [];
    }

    const now = new Date().toLocaleTimeString();

    if (!quantity) {
        return state.map((item) =>
            typeof item === 'object' && item !== null && item.code ? item : { code: String(item), scanned_at: now },
        );
    }

    const grouped = [];
    const byCode = new Map();

    for (const item of state) {
        const isObj = typeof item === 'object' && item !== null && item.code !== undefined;
        const code = isObj ? String(item.code) : String(item);
        const qty = isObj ? Math.max(1, parseInt(item.qty, 10) || 1) : 1;
        const scannedAt = isObj && item.scanned_at ? item.scanned_at : now;

        if (byCode.has(code)) {
            byCode.get(code).qty += qty;
        } else {
            const entry = { code, qty, scanned_at: scannedAt };
            byCode.set(code, entry);
            grouped.push(entry);
        }
    }

    return grouped;
}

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

        totalQuantity() {
            if (!quantity) {
                return this.items.length;
            }

            return this.items.reduce((sum, item) => sum + Math.max(1, parseInt(item.qty, 10) || 1), 0);
        },

        maxItemsError() {
            return formatMessage(messages.maxItemsMessage, { max: maxItems });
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
            // Start pressed before the permission prompt resolved: load the
            // cameras now instead of silently doing nothing.
            if (!this.selectedDeviceId && !reloaded) {
                await this.loadCameras({ start: false });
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

            run ??= currentCameraRun(this);

            let decoderModule;
            try {
                decoderModule = await resolveDecoderModule(formats, { decoder, wasmUrl });
            } catch {
                this.hasError = true;
                this.errorMessage = messages.decoderFailedMessage;
                return;
            }

            await this.waitForViewfinderLayout();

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
                                alreadyNotifiedWire: wireScanHandler,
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

            if (heldCount > 0 && accepted.length === 0) {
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

        notifyAddedChannel(code, item) {
            if (wireScanHandler && this.$wire) {
                this.$wire.handleCollectorScan(code);
            } else {
                this.notifyItemAddedEvent(code, item);
            }
        },

        async performItemCheck(code, { source = 'camera', scanId = null, queuedAt = null } = {}) {
            if (actionName) {
                if (!this.$wire || typeof this.$wire.checkCollectActionItem !== 'function') {
                    return {
                        passes: false,
                        checked: true,
                        code,
                        source,
                        message: messages.scanFailedMessage,
                        failure: null,
                    };
                }

                return requestActionItemCheck(this.$wire, {
                    actionName,
                    code,
                    source,
                    scanFailedMessage: messages.scanFailedMessage,
                    scanId,
                    queuedAt,
                });
            }

            if (!componentKey || typeof this.$wire?.callSchemaComponentMethod !== 'function') {
                return {
                    passes: false,
                    checked: true,
                    code,
                    source,
                    message: messages.scanFailedMessage,
                    failure: null,
                };
            }

            return requestScanCheck(this.$wire, {
                componentKey,
                code,
                source,
                scanFailedMessage: messages.scanFailedMessage,
                scanId,
                queuedAt,
                method: 'checkCollectorItem',
            });
        },

        resolveKeptInvalidCandidate(stored, reason) {
            const listRejection = this.listRejection(stored);

            if (listRejection !== null) {
                return { passes: false, code: stored, rejected: listRejection };
            }

            return { passes: false, keep: true, code: stored, rejected: reason };
        },

        // Item rules are checked before the code is added. A missing key or a
        // failed call rejects the code; it is not accepted unchecked.
        async evaluateItemCandidate(trimmed, source = 'camera') {
            let stored = trimmed;

            if (hasItemRules) {
                const result = await this.performItemCheck(trimmed, { source });

                if (!result || !result.checked || result.passes !== true) {
                    const reason =
                        result?.checked && typeof result.message === 'string' && result.message !== ''
                            ? result.message
                            : messages.scanFailedMessage;
                    stored = typeof result?.code === 'string' && result.code !== '' ? result.code : trimmed;

                    if (result?.checked && result.keep === true) {
                        return this.resolveKeptInvalidCandidate(stored, reason);
                    }

                    return { code: trimmed, rejected: reason };
                }

                stored = typeof result.code === 'string' && result.code !== '' ? result.code : trimmed;
            }

            const listRejection = this.listRejection(stored);

            if (listRejection !== null) {
                return { code: stored, rejected: listRejection };
            }

            return { passes: true, code: stored };
        },

        async acceptWhenItemRulesPass(trimmed, source = 'camera') {
            this.isProcessing = true;
            const outcome = await this.evaluateItemCandidate(trimmed, source);

            if (!outcome.passes) {
                if (outcome.keep === true) {
                    this.flagKeptInvalid(outcome.code, outcome.rejected);
                    this.releaseProcessing(source);

                    return;
                }

                this.releaseRejectedCode(outcome.code, outcome.rejected, source);

                return;
            }

            this.acceptCode(outcome.code, source);
        },

        /** Put a code on the list (or count it again in quantity mode); returns the list entry. */
        addItem(trimmed, { invalid = false, error = null } = {}) {
            const existing = quantity ? this.items.find((i) => i.code === trimmed) : null;

            if (existing) {
                existing.qty = Math.max(1, parseInt(existing.qty, 10) || 1) + 1;
                existing.scanned_at = new Date().toLocaleTimeString();

                if (invalid) {
                    existing.invalid = true;
                    existing.error = error;
                } else {
                    delete existing.invalid;
                    delete existing.error;
                }

                return existing;
            }

            this.scannedSet.add(trimmed);
            const entry = {
                code: trimmed,
                scanned_at: new Date().toLocaleTimeString(),
            };
            if (invalid) {
                entry.invalid = true;
                entry.error = error;
            }
            if (quantity) {
                entry.qty = 1;
            }
            this.items.unshift(entry);

            return entry;
        },

        flagKeptInvalid(trimmed, reason) {
            rejectionDeduper.reset();
            this.addItem(trimmed, { invalid: true, error: reason });
            this.lastAddedCode = trimmed;
            this.rejectCode(trimmed, reason);
            this.syncState();
        },

        acceptCode(trimmed, source = 'camera') {
            this.isProcessing = true;
            rejectionDeduper.reset();
            const item = this.addItem(trimmed);

            this.lastAddedCode = trimmed;
            const countForAnnouncement = quantity ? this.totalQuantity() : this.items.length;
            this.announceScan(announceOptions, {
                code: trimmed,
                accepted: true,
                fallback: formatMessage(messages.addedAnnouncement, { code: trimmed, count: countForAnnouncement }),
            });

            emitScanFeedback(qrFeedback, {
                sound,
                vibrate,
                beepFrequency,
                beepDurationMs,
                vibrateDurationMs,
            });

            // Single server-notify channel: prefer the Livewire hook when the
            // host defines it, otherwise fall back to the window event. The
            // server reports the hook (`wireScanHandler`): Livewire's $wire is a
            // proxy that answers every name, so `typeof` cannot detect it.
            // Never both — emitting both double-handles every scan on hosts
            // that wired both channels.
            if (wireScanHandler && this.$wire) {
                this.$wire.handleCollectorScan(trimmed);
            } else {
                this.notifyItemAddedEvent(trimmed, item);
            }

            this.syncState();
            this.releaseProcessing(source);
        },

        /** Why the list cannot take this code now (duplicate or full), or null. */
        listRejection(code, { pendingCodes = [] } = {}) {
            const pending = new Set(pendingCodes);
            const listed = this.scannedSet.has(code);

            if (!quantity && !allowDuplicates && (listed || pending.has(code))) {
                return messages.duplicateMessage;
            }

            if (maxItems === null) return null;

            const takesRow = !quantity || (!listed && !pending.has(code));
            const waitingRows = quantity
                ? [...pending].filter((pendingCode) => !this.scannedSet.has(pendingCode)).length
                : pendingCodes.length;

            return takesRow && this.items.length + waitingRows >= maxItems ? this.maxItemsError() : null;
        },

        // Offline queue (queueWhenOffline()): needs item rules or the host hook,
        // the server work a scan waits for. Without either the collector
        // accepts locally and the server sends `banner` instead.
        setUpOfflineQueue() {
            if (offline !== 'queue' || !this.$wire || !(hasItemRules || wireScanHandler)) return;

            const queue = createScanQueue({
                options: { offlineQueue },
                wire: this.$wire,
                componentKey,
                send: (entry) => this.sendCollectorScan(entry),
                single: () => false,
                isEntryBusy: (entry) => inFlightDirectIds.has(entry.id),
                ...this.queueHandlers(),
                onIdle: () => {
                    this.queueIdle();
                    this.flushDeferredState();
                    // Scan-time notices (a duplicate of a waiting code) are stale once
                    // the queue has drained. Replay failures stay on the failed list.
                    if ((this.offlineQueue?.size() ?? 0) === 0) {
                        this.rejectionReasons = [];
                    }
                },
                onSettled: (entry, result) => this.settleQueuedCode(entry, result),
            });

            // In the collect action, closing the modal would leave held scans behind.
            if (queue) this.attachQueue(queue, { guardModalClose: !statePath });
        },

        // What the shared queue UI (queue-ui.js) needs from the collector.
        queueMessageSource() {
            return { ...messageOptions, announcements };
        },

        queueFieldName() {
            return statePath;
        },

        queueSingle() {
            return false;
        },

        queueFeedbackSettings() {
            return { sound, vibrate, beepFrequency, beepDurationMs };
        },

        /** Waiting scans for the list: newest first, one row per code with its count in quantity mode. */
        pendingRows() {
            const rows = [];
            const byCode = new Map();

            for (const scan of [...this.heldScans].reverse()) {
                if (quantity && byCode.has(scan.code)) {
                    byCode.get(scan.code).qty++;

                    continue;
                }

                const row = quantity ? { key: scan.code, code: scan.code, qty: 1 } : { key: scan.id, code: scan.code };
                byCode.set(scan.code, row);
                rows.push(row);
            }

            return rows;
        },

        /**
         * Shared live-or-queued dispatch for offline-queue scans across single-code
         * and multi-code frame scans.
         */
        async dispatchQueuedScan(trimmed, source, { silent = false } = {}) {
            const queue = this.offlineQueue;
            const reason = this.listRejection(trimmed, { pendingCodes: this.heldScans.map((scan) => scan.code) });

            if (reason !== null) {
                return { stage: 'list_rejected', code: trimmed, message: reason };
            }

            if (!silent) {
                this.isProcessing = true;
            }

            const scan = { id: queue.newScanId(), code: trimmed, source, queuedAt: new Date().toISOString() };

            if (this.isOnline === false || queue.size() > 0) {
                const held = this.holdCollectorScan(scan, { kick: !silent, silent });

                return {
                    stage: held.queued ? 'held' : 'rejected',
                    shouldKick: silent && held.queued,
                    result: held,
                };
            }

            // Pending before the request, so closing the modal counts this scan
            // and a detach mid-request leaves it in storage instead of throwing.
            const held = this.holdCollectorScan(scan, { kick: false, silent });
            if (!held.queued) {
                return { stage: 'rejected', result: held };
            }

            let result;
            this.directSend = true;
            inFlightDirectIds.add(scan.id);
            try {
                result = await this.sendCollectorScan(scan);
            } finally {
                inFlightDirectIds.delete(scan.id);
                this.directSend = false;
            }

            if (!this.offlineQueue) {
                return {
                    stage: 'held',
                    result: { passes: false, queued: true, code: scan.code, scanId: scan.id },
                };
            }

            if (
                result.failure === 'transient' ||
                result.failure === 'session_expired' ||
                result.failure === 'unauthorized' ||
                result.inFlight
            ) {
                if (scan.checked) {
                    this.offlineQueue.queue.update(scan.id, { checked: true, stored: scan.stored });
                }

                if (result.failure === 'session_expired' || result.failure === 'unauthorized') {
                    this.queuePausedBy(result.failure);
                } else {
                    this.offlineQueue.backoff(1);
                }

                return {
                    stage: 'held',
                    result: { passes: false, queued: true, code: scan.code, scanId: scan.id },
                };
            }

            this.offlineQueue.queue.remove(scan.id);
            this.refreshQueueView();

            if ((this.offlineQueue?.size() ?? 0) > 0 && !this.queuePaused && this.isOnline !== false) {
                this.offlineQueue.kick({ force: true });
            }

            return { stage: 'settled', result };
        },

        async handleQueuedCode(trimmed, source) {
            const outcome = await this.dispatchQueuedScan(trimmed, source);

            if (outcome.stage === 'list_rejected') {
                // The code just taken is usually still in view: not a new rejection.
                if (trimmed !== this.lastAddedCode) {
                    this.rejectCode(trimmed, outcome.message);
                }

                return { passes: false, code: trimmed, message: outcome.message };
            }

            if (outcome.stage === 'settled') {
                if (outcome.result.passes) {
                    this.acceptQueuedCode(outcome.result.code);
                } else if (outcome.result.keep === true) {
                    this.flagKeptInvalid(
                        outcome.result.code ?? trimmed,
                        outcome.result.message || messages.scanFailedMessage,
                    );
                } else {
                    this.rejectCode(
                        outcome.result.code ?? trimmed,
                        outcome.result.message || messages.scanFailedMessage,
                    );
                }
            }

            this.releaseProcessing(source);

            return outcome.result;
        },

        /** Held: pending, not on the list. A full queue rejects the scan. */
        holdCollectorScan(scan, { failed = false, kick = true, silent = false } = {}) {
            const held = this.holdForQueue(scan, { failed, kick, silent });

            if (!held.ok) {
                if (!silent) {
                    this.rejectCode(scan.code, this.offlineQueue.fullMessage);
                }

                return { passes: false, code: scan.code, message: this.offlineQueue.fullMessage };
            }

            // A check that passed before the request was lost is not run again.
            if (scan.checked) {
                this.offlineQueue.queue.update(held.entry.id, { checked: true, stored: scan.stored });
            }

            this.lastAddedCode = scan.code;

            return { passes: false, queued: true, code: scan.code, scanId: held.entry.id };
        },

        /**
         * One scan's server work, in order: the item check (itemRules/gs1), the
         * list rules (duplicates, maxItems) against the list as it is now, then
         * the host hook with the scan id. Progress is kept on the entry, so a
         * retry after a lost hook call does not check the item again. Answers
         * like requestScanCheck(): passes, a decided rejection, or `failure`.
         */
        async sendCollectorScan(entry) {
            let stored = entry.stored ?? entry.code;

            if (hasItemRules && !entry.checked) {
                const check = await this.performItemCheck(entry.code, {
                    source: entry.source,
                    scanId: entry.id,
                    queuedAt: entry.queuedAt ?? null,
                });

                if (!check.checked || !check.passes) {
                    if (!check.checked) {
                        return check;
                    }

                    if (check.keep === true) {
                        stored = typeof check.code === 'string' && check.code !== '' ? check.code : entry.code;
                        const kept = this.resolveKeptInvalidCandidate(
                            stored,
                            check.message || messages.scanFailedMessage,
                        );

                        return {
                            passes: false,
                            ...(kept.keep ? { keep: true } : {}),
                            code: stored,
                            source: entry.source,
                            message: kept.rejected,
                            checked: true,
                            failure: null,
                        };
                    }

                    return { ...check, message: check.message || messages.scanFailedMessage };
                }

                stored = typeof check.code === 'string' && check.code !== '' ? check.code : entry.code;
                entry.checked = true;
                entry.stored = stored;
                this.offlineQueue?.queue.update(entry.id, { checked: true, stored });
            }

            const reason = this.listRejection(stored);

            if (reason !== null) {
                return {
                    passes: false,
                    code: stored,
                    source: entry.source,
                    message: reason,
                    checked: true,
                    failure: null,
                };
            }

            if (wireScanHandler) {
                const notified = await requestCollectorNotify(this.$wire, {
                    code: stored,
                    scanId: entry.id,
                    queuedAt: entry.queuedAt ?? null,
                });

                if (!notified.passes) return notified;

                return {
                    passes: true,
                    code: stored,
                    source: entry.source,
                    message: null,
                    checked: true,
                    failure: null,
                    duplicate: notified.duplicate === true,
                };
            }

            return { passes: true, code: stored, source: entry.source, message: null, checked: true, failure: null };
        },

        /** A live scan whose server work went through: on the list, with the usual feedback. */
        acceptQueuedCode(code) {
            const item = this.addItem(code);
            this.lastAddedCode = code;

            this.announceScan(announceOptions, {
                code,
                accepted: true,
                fallback: formatMessage(messages.addedAnnouncement, {
                    code,
                    count: quantity ? this.totalQuantity() : this.items.length,
                }),
            });
            emitScanFeedback(qrFeedback, { sound, vibrate, beepFrequency, beepDurationMs, vibrateDurationMs });
            this.notifyItemAddedEvent(code, item);
            this.syncState();
        },

        /** The client-only channel: hosts without handleCollectorScan() hear about items here. */
        notifyItemAddedEvent(code, item, extra = {}) {
            if (wireScanHandler) return;

            window.dispatchEvent(
                new CustomEvent('qr-collector-item-added', {
                    detail: quantity ? { code, qty: item.qty, ...extra } : { code, ...extra },
                }),
            );
        },

        settleQueuedCode(entry, result) {
            if (!result.expired) {
                const code = result.code ?? entry.code;

                if (result.passes) {
                    // Quiet: the queue announces one summary when it is done.
                    this.notifyItemAddedEvent(code, this.addItem(code), { replayed: true });
                    this.syncState();
                } else if (result.keep === true) {
                    this.addItem(code, { invalid: true, error: result.message || messages.scanFailedMessage });
                    this.syncState();
                }

                window.dispatchEvent(
                    new CustomEvent('qr-scan-replayed', {
                        detail: {
                            value: code,
                            field: statePath,
                            source: entry.source,
                            scanId: entry.id,
                            queuedAt: entry.queuedAt,
                            passes: result.passes === true,
                            duplicate: result.duplicate === true,
                            message: result.message ?? null,
                            queued: this.offlineQueue?.size() ?? 0,
                        },
                    }),
                );
            }

            this.queueSettled(entry, result);
        },

        releaseProcessing(source = 'camera') {
            const delayMs = source === 'camera' ? delayBetweenScansMs : 0;

            if (delayMs > 0) {
                setTimeout(() => {
                    this.isProcessing = false;
                    this.replayQueuedScan();
                }, delayMs);
            } else {
                this.isProcessing = false;
                this.replayQueuedScan();
            }
        },

        releaseRejectedCode(trimmed, reason, source = 'camera') {
            this.rejectCode(trimmed, reason);
            this.releaseProcessing(source);
        },

        rejectCode(trimmed, reason) {
            const rejectionWindowMs = Math.max(delayBetweenScansMs, 1500);
            if (trimmed && rejectionDeduper.isDuplicate(`${trimmed}\u0000${reason}`, rejectionWindowMs)) {
                return;
            }

            this.rejectionReasons = rememberRejection(this.rejectionReasons, reason);
            this.announceScan(announceOptions, {
                code: trimmed,
                accepted: false,
                reason,
                fallback: formatMessage(messages.rejectedAnnouncement, { reason }),
            });
        },

        incrementQty(index) {
            const item = this.items[index];
            if (!item) return;

            item.qty = Math.max(1, parseInt(item.qty, 10) || 1) + 1;
            this.syncState();
        },

        decrementQty(index) {
            const item = this.items[index];
            if (!item) return;

            item.qty = Math.max(1, (parseInt(item.qty, 10) || 1) - 1);
            this.syncState();
        },

        setQty(index, rawValue) {
            const item = this.items[index];
            if (!item) return;

            const parsed = parseInt(rawValue, 10);
            item.qty = Number.isFinite(parsed) && parsed >= 1 ? parsed : 1;
            this.syncState();
        },

        removeItem(index) {
            const item = this.items[index];
            if (item) {
                rejectionDeduper.reset();
                this.scannedSet.delete(item.code);
                this.items.splice(index, 1);
                this.syncState();
            }
        },

        clearAll() {
            rejectionDeduper.reset();
            this.items = [];
            this.scannedSet.clear();
            this.syncState();
        },

        escapeCsvCell(value) {
            const str = String(value ?? '');
            if (/[",\r\n]/.test(str)) {
                return `"${str.replace(/"/g, '""')}"`;
            }

            return str;
        },

        buildCsv() {
            const lines = [quantity ? 'code,qty' : 'code'];

            for (const item of this.items) {
                if (quantity) {
                    const qty = Math.max(1, parseInt(item.qty, 10) || 1);
                    lines.push(`${this.escapeCsvCell(item.code)},${qty}`);
                } else {
                    lines.push(this.escapeCsvCell(item.code));
                }
            }

            return `${lines.join('\n')}\n`;
        },

        exportCsv() {
            if (!csvExport) return;

            const csv = this.buildCsv();
            const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = csvFileName || 'collected-codes.csv';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
        },

        async importCsvFile(event) {
            const file = event?.target?.files?.[0];
            if (!file) return;

            try {
                const text = await file.text();
                await this.importCsvText(text);
            } finally {
                if (event?.target) {
                    event.target.value = '';
                }
            }
        },

        async importCsvText(csv) {
            if (!csvImport || !componentKey || typeof this.$wire?.callSchemaComponentMethod !== 'function') {
                this.rejectCode('', messages.scanFailedMessage);

                return;
            }

            const existing = this.serializedState();
            let result;

            try {
                result = await this.$wire.callSchemaComponentMethod(componentKey, 'importCollectorCsv', {
                    csv,
                    existing,
                });
            } catch {
                this.rejectCode('', messages.scanFailedMessage);

                return;
            }

            if (!result || !Array.isArray(result.items)) {
                this.rejectCode('', messages.scanFailedMessage);

                return;
            }

            const existingTimestamps = new Map(this.items.map((i) => [i.code, i.scanned_at]));
            const now = new Date().toLocaleTimeString();

            if (quantity) {
                const beforeQty = new Map();
                for (const entry of existing) {
                    if (entry && typeof entry === 'object' && entry.code) {
                        const code = String(entry.code);
                        beforeQty.set(code, (beforeQty.get(code) ?? 0) + Math.max(1, parseInt(entry.qty, 10) || 1));
                    }
                }

                const merged = this.items.map((item) => ({ ...item }));
                const byCode = new Map(merged.map((item) => [item.code, item]));

                for (const entry of result.items) {
                    if (!entry || typeof entry !== 'object' || !entry.code) {
                        continue;
                    }

                    const code = String(entry.code);
                    const deltaQty = Math.max(1, parseInt(entry.qty, 10) || 1) - (beforeQty.get(code) ?? 0);
                    if (deltaQty <= 0) {
                        continue;
                    }

                    const current = byCode.get(code);
                    if (current) {
                        current.qty = Math.max(1, parseInt(current.qty, 10) || 1) + deltaQty;
                    } else if (maxItems === null || merged.length < maxItems) {
                        const created = { code, qty: deltaQty, scanned_at: existingTimestamps.get(code) ?? now };
                        merged.push(created);
                        byCode.set(code, created);
                    }
                }

                this.items = merged;
            } else {
                const beforeCounts = new Map();
                for (const entry of existing) {
                    const code = String(entry);
                    beforeCounts.set(code, (beforeCounts.get(code) ?? 0) + 1);
                }

                const merged = this.items.map((item) => ({ ...item }));
                const mergedSet = new Set(merged.map((item) => item.code));

                for (const entry of result.items) {
                    const code = String(entry);
                    const skip = beforeCounts.get(code) ?? 0;
                    if (skip > 0) {
                        beforeCounts.set(code, skip - 1);
                        continue;
                    }

                    if (!allowDuplicates && mergedSet.has(code)) {
                        continue;
                    }

                    if (maxItems !== null && merged.length >= maxItems) {
                        continue;
                    }

                    merged.push({ code, scanned_at: existingTimestamps.get(code) ?? now });
                    mergedSet.add(code);
                }

                this.items = merged;
            }

            this.scannedSet = new Set(this.items.map((i) => i.code));
            this.importReport = {
                added: Number(result.added) || 0,
                rejected: Array.isArray(result.rejected) ? result.rejected : [],
            };
            this.syncState();
        },

        importSummary() {
            if (!this.importReport) return '';

            const rejectedCount = Array.isArray(this.importReport.rejected) ? this.importReport.rejected.length : 0;

            if (rejectedCount > 0) {
                return formatMessage(messages.csvImportSummary, {
                    added: this.importReport.added,
                    rejected: rejectedCount,
                });
            }

            return formatMessage(messages.csvImportSuccess, {
                added: this.importReport.added,
            });
        },

        formatRejectedRow(entry) {
            return formatMessage(messages.csvRejectedRow, {
                row: entry.row,
                code: entry.code || '-',
                reason: entry.reason,
            });
        },
    };
}
