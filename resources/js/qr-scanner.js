import { qrFeedback } from './audio-feedback.js';
import { sanitizeScannedValue } from './qr-hardware-scanner.js';
import { inputRouter } from './input-router.js';
import { findFieldInput, readWireModelPath } from './field-locator.js';
import { fallbackMessages, messagesFrom } from './messages.js';
import { announcerMixin, formatMessage } from './announcer.js';
import {
    emitScanFeedback,
    ensureScannerInstance,
    extractFrameCodes,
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
import { createScanDeduper, normalizeCode, requestScanCheck } from './scan-pipeline.js';
import { FLASH_CLASSES, flashElement, playOutcomeFeedback } from './feedback.js';
import {
    changedKeys,
    feedSource,
    listenForControlEvents,
    observeOptions,
    readOptionsAttribute,
} from './runtime-control.js';
import { bindOnlineState, offlineBlockResult, rememberRejection } from './online-state.js';
import { createScanQueue } from './scanner-offline-queue.js';
import { offlineQueueUiMixin } from './queue-ui.js';

const DEFAULT_OPTIONS = {
    nextField: null,
    sound: true,
    vibrate: true,
    beepFrequency: 880,
    beepDurationMs: 80,
    vibrateDurationMs: 100,
    hardwareScanner: true,
    burstThresholdMs: 50,
    terminators: ['Enter', 'Tab'],
    minBarcodeLength: 2,
    minFastKeys: 3,
    scanTimeoutMs: 150,
    hardwareScope: 'focus',
    preventSubmit: true,
    fps: 25,
    qrbox: 250,
    scanRegion: null,
    preferRearCamera: true,
    formats: [],
    ...fallbackMessages,
    serverCheck: false,
    componentKey: null,
    cooldownMs: 0,
    clearOnReject: true,
    successFeedback: null,
    errorFeedback: null,
    mode: 'single',
    continuousDisplay: 'empty',
    pauseOnReject: false,
    keepCameraOpen: false,
    multiCode: false,
    decoder: 'auto',
    wasmUrl: null,
    syncOptions: 'morph',
    gs1: false,
    offline: 'banner',
};

const ROUTER_OPTIONS = [
    'hardwareScanner',
    'hardwareScope',
    'burstThresholdMs',
    'minFastKeys',
    'minBarcodeLength',
    'terminators',
    'scanTimeoutMs',
    'preventSubmit',
];

function definedOnly(options) {
    return Object.fromEntries(Object.entries(options ?? {}).filter(([, value]) => value !== undefined));
}

/**
 * Alpine component for QrScanner field. Options live in `this.options` so
 * they can change at runtime (setOptions, a re-rendered data-qr-options, or
 * a qr-scanner-set-options event) without re-creating the component.
 */
export default function qrScannerComponent({ state = null, statePath = null, ...options } = {}) {
    const deduper = createScanDeduper();
    let storageKey = storageKeyFor('scanner');

    return {
        ...cameraControlsMixin(),
        ...announcerMixin(),
        ...offlineQueueUiMixin(),
        // State
        value: state,
        statePath: statePath,
        isModalOpen: false,
        pendingFlash: null,
        isScanning: false,
        isLoading: false,
        hasError: false,
        errorMessage: '',
        devices: [],
        selectedDeviceId: null,
        html5Qrcode: null,
        scannerElementId: '',
        unregisterTarget: null,
        isChecking: false,
        isFrameProcessing: false,
        isPaused: false,
        isOnline: true,
        offlineMode: 'banner',
        rejectionMessage: '',
        rejectionReasons: [],
        queuedScan: null,
        boundDeliverHandler: null,
        options: { ...DEFAULT_OPTIONS, ...definedOnly(options) },
        pendingOptions: null,
        decoderIsStale: false,
        stopObservingOptions: null,
        stopListeningForControls: null,

        init() {
            // The view keeps x-data constant and renders options on data-qr-options:
            // a changed x-data would make Alpine re-create the component on morph.
            const {
                statePath: renderedStatePath = null,
                cameraStorageKey = null,
                ...rendered
            } = readOptionsAttribute(this.fieldElement()) ?? {};
            this.options = { ...this.options, ...definedOnly(rendered) };
            this.statePath = this.statePath ?? renderedStatePath;
            bindOnlineState(this);
            this.setUpOfflineQueue();
            storageKey = cameraStorageKey || this.options.cameraStorageKey || storageKey;

            this.scannerElementId = `qr-reader-${this.$id('qr-reader')}`;

            this.registerWithRouter();

            this.stopWatchingVisibility = watchPageVisibility(this, {
                stop: () => this.stopScan(),
                resume: () => this.startScan(),
            });

            this.boundDeliverHandler = (event) => {
                if (!this.options.serverCheck || !this.options.componentKey) {
                    return;
                }

                event.preventDefault();
                this.handleScanResult(event.detail?.value, 'hardware');
            };
            this.fieldElement().addEventListener('qr-scan-deliver', this.boundDeliverHandler);

            this.stopObservingOptions = observeOptions(this.fieldElement(), (rendered) => {
                if (this.options.syncOptions !== 'refresh') {
                    this.replaceRenderedOptions(rendered);
                }
            });

            this.stopListeningForControls = listenForControlEvents(
                {
                    'qr-scanner-feed': ({ code, source }) => this.feed(code, source),
                    'qr-scanner-pause': () => this.pause(),
                    'qr-scanner-resume': () => this.resumeScanning(),
                    'qr-scanner-reset': () => this.reset(),
                    'qr-scanner-refresh': () => this.refreshOptions(),
                    'qr-scanner-set-options': ({ options: changes }) => this.setOptions(changes ?? {}),
                },
                () => this.identities(),
            );

            this.fieldElement().qrScanner = this.controlApi();
        },

        destroy() {
            this.stopWatchingVisibility?.();
            this.stopWatchingVisibility = null;
            if (this.boundDeliverHandler) {
                this.fieldElement().removeEventListener('qr-scan-deliver', this.boundDeliverHandler);
                this.boundDeliverHandler = null;
            }

            this.unbindOnlineState?.();
            this.tearDownOfflineQueue();
            this.stopObservingOptions?.();
            this.stopObservingOptions = null;
            this.stopListeningForControls?.();
            this.stopListeningForControls = null;
            delete this.fieldElement().qrScanner;

            this.unregisterTarget?.();
            this.unregisterTarget = null;
            this.stopScan();
        },

        // The documented per-element API: element.qrScanner.
        controlApi() {
            return {
                feed: (code, source) => this.feed(code, source),
                pause: () => this.pause(),
                resume: () => this.resumeScanning(),
                reset: () => this.reset(),
                setOptions: (changes) => this.setOptions(changes),
                refresh: () => this.refreshOptions(),
                getOptions: () => ({ ...this.options }),
                getState: () => ({
                    value: this.value,
                    isPaused: this.isPaused,
                    isChecking: this.isChecking,
                    isScanning: this.isScanning,
                }),
            };
        },

        identities() {
            return [this.getStatePath(), this.fieldName(), this.options.componentKey].filter(Boolean);
        },

        feed(code, source) {
            return this.handleScanResult(code, feedSource(source));
        },

        pause() {
            if (this.isPaused) {
                return;
            }

            this.isPaused = true;
            this.pauseCamera();
            window.dispatchEvent(new CustomEvent('qr-scan-paused', { detail: { field: this.fieldName() } }));
        },

        reset() {
            const wasPaused = this.isPaused;

            this.value = '';
            this.rejectionMessage = '';
            this.queuedScan = null;
            this.isPaused = false;
            deduper.reset();

            if (wasPaused) {
                window.dispatchEvent(new CustomEvent('qr-scan-resumed', { detail: { field: this.fieldName() } }));

                if (this.isModalOpen) {
                    this.resumeCamera();
                }
            }
        },

        refreshOptions() {
            this.replaceRenderedOptions(readOptionsAttribute(this.fieldElement()));
        },

        // scanRegion is omitted from the payload when empty, so a full replace must clear it.
        // setOptions merges, and a missing key would otherwise keep the previous box.
        replaceRenderedOptions(rendered) {
            if (!rendered) {
                return;
            }

            this.setOptions({ scanRegion: null, multiCode: false, decoder: 'auto', wasmUrl: null, ...rendered });
        },

        // New options wait for a running check; camera options apply on the next camera start.
        setOptions(changes = {}) {
            this.pendingOptions = { ...(this.pendingOptions ?? {}), ...definedOnly(changes) };

            if (!this.isChecking) {
                this.applyPendingOptions();
            }
        },

        applyPendingOptions() {
            const changes = this.pendingOptions;
            this.pendingOptions = null;

            if (!changes) {
                return;
            }

            const changed = changedKeys(this.options, changes);
            this.options = { ...this.options, ...changes };
            if (changed.includes('offline')) {
                this.offlineMode = this.options.offline ?? 'banner';
            }

            if (changed.some((key) => ['offline', 'offlineQueue', 'serverCheck', 'componentKey'].includes(key))) {
                this.tearDownOfflineQueue();
                this.setUpOfflineQueue();
            }

            if (changed.some((key) => ['formats', 'decoder', 'wasmUrl'].includes(key))) {
                this.markDecoderStale();
            }

            if (changed.some((key) => ROUTER_OPTIONS.includes(key))) {
                this.registerWithRouter();
            }
        },

        markDecoderStale() {
            if (this.isScanning) {
                this.decoderIsStale = true;

                return;
            }

            this.html5Qrcode = null;
            this.decoderIsStale = false;
        },

        registerWithRouter() {
            this.unregisterTarget?.();
            this.unregisterTarget = null;

            if (!this.options.hardwareScanner) {
                return;
            }

            const {
                burstThresholdMs,
                minFastKeys,
                minBarcodeLength,
                terminators,
                scanTimeoutMs,
                preventSubmit,
                hardwareScope,
            } = this.options;

            this.unregisterTarget = inputRouter().register({
                id: `${this.scannerElementId}-${Math.random().toString(36).slice(2)}`,
                element: this.fieldElement(),
                name: this.fieldElement().getAttribute('data-field-name') || null,
                kind: 'field',
                scope: hardwareScope === 'page' ? 'page' : 'focus',
                detection: {
                    burstThresholdMs,
                    minFastKeys,
                    minBarcodeLength,
                    terminators,
                    scanTimeoutMs,
                    preventSubmit,
                },
                accept: () => !this.isChecking && !this.isFrameProcessing && !this.isPaused,
                hold: (scannedValue) => this.holdScan(scannedValue, 'hardware'),
                isModalOpen: () => this.isModalOpen,
                deliver: (scannedValue) => {
                    this.handleScanResult(scannedValue, 'hardware');
                },
            });
        },

        getStatePath() {
            if (this.statePath) {
                return this.statePath;
            }

            return (
                readWireModelPath(this.fieldElement().querySelector('input')) ||
                readWireModelPath(this.fieldElement()) ||
                ''
            );
        },

        openScannerModal() {
            this.isModalOpen = true;
            this.hasError = false;
            this.errorMessage = '';
            this.$nextTick(() => {
                this.loadCamerasAndStart();
            });
        },

        // In Alpine, $el is the element whose directive called the method (e.g. the hidden file input);
        // $root is the x-data field wrapper.
        fieldElement() {
            return this.$root ?? this.$el;
        },

        closeScannerModal() {
            this.stopScan().then(() => {
                this.isModalOpen = false;

                const outcome = this.pendingFlash;
                this.pendingFlash = null;

                if (outcome) {
                    this.$nextTick(() => flashElement(this.fieldElement(), FLASH_CLASSES[outcome]));
                }
            });
        },

        // The modal overlay hides the field, so flash the panel now and the field once the modal closes.
        flashTargetFor(outcome, settings) {
            if (!this.isModalOpen) {
                return this.fieldElement();
            }

            if (settings?.flash) {
                this.pendingFlash = outcome;
            }

            return this.fieldElement().querySelector('[data-qr-scanner-panel]');
        },

        async loadCamerasAndStart() {
            // Closing the modal while devices load bumps the run: skip the start.
            const run = currentCameraRun(this);
            let decoder;
            try {
                decoder = await resolveDecoderModule(this.options.formats, {
                    decoder: this.options.decoder,
                    wasmUrl: this.options.wasmUrl,
                });
            } catch {
                this.hasError = true;
                this.errorMessage = this.options.decoderFailedMessage;
                return;
            }

            if (currentCameraRun(this) !== run) {
                return;
            }

            await loadCameraDevices(this, {
                Html5QrcodeClass: decoder.Html5Qrcode,
                preferRearCamera: this.options.preferRearCamera,
                storageKey,
                requireDevices: true,
                emptyMessage: this.options.noCamerasMessage,
                deniedMessage: this.options.cameraUnavailableMessage,
                insecureMessage: this.options.insecureMessage,
            });

            if (!this.hasError && currentCameraRun(this) === run) {
                await this.startScan(run);
            }
        },

        currentQrbox() {
            return resolveQrboxFor(
                this.scannerElementId,
                this.options.qrbox,
                this.options.formats,
                this.options.scanRegion,
            );
        },

        async startScan(run = null) {
            if (!this.selectedDeviceId) return;

            if (this.isScanning) {
                await this.stopScan();
            }

            run ??= currentCameraRun(this);

            let decoder;
            try {
                decoder = await resolveDecoderModule(this.options.formats, {
                    decoder: this.options.decoder,
                    wasmUrl: this.options.wasmUrl,
                });
            } catch {
                this.hasError = true;
                this.errorMessage = this.options.decoderFailedMessage;
                return;
            }

            if (this.decoderIsStale) {
                this.html5Qrcode = null;
                this.decoderIsStale = false;
            }

            if (!this.html5Qrcode) {
                const decoderFormats = decoder.Html5QrcodeSupportedFormats;
                ensureScannerInstance(
                    this,
                    this.scannerElementId,
                    this.options.formats,
                    decoder.Html5Qrcode,
                    decoderFormats,
                );
            }

            const config = {
                fps: this.options.fps,
                qrbox: this.currentQrbox(),
                ...(this.isMultiCodeCamera()
                    ? { multiCode: true, onResults: (hits) => this.onCameraDecodeFrame(hits) }
                    : {}),
            };

            try {
                if (
                    !(await startCameraFeed(
                        this,
                        () =>
                            this.html5Qrcode.start(
                                this.selectedDeviceId,
                                config,
                                (decodedText) => {
                                    this.onCameraDecode(decodedText);
                                },
                                () => {
                                    // Frame scan error (no QR/barcode detected in frame), silent ignore
                                },
                            ),
                        run,
                    ))
                ) {
                    return;
                }

                refreshCameraControls(this);
                persistCameraId(storageKey, this.selectedDeviceId);
            } catch (err) {
                console.debug('Scanner camera start failed:', err);
                this.hasError = true;
                this.errorMessage = this.options.cameraStartFailedMessage;
            }
        },

        async stopScan() {
            await stopCameraFeed(this, 'camera scanner');

            if (this.decoderIsStale) {
                this.html5Qrcode = null;
                this.decoderIsStale = false;
            }
        },

        async handleScanResult(scannedText, source = 'camera') {
            const code = normalizeCode(sanitizeScannedValue(scannedText), this.options.normalize);

            if (!code || this.isChecking || this.isPaused) {
                return { passes: false, ignored: true };
            }

            const field = this.fieldElement().getAttribute('data-field-name') || null;
            const blocked = offlineBlockResult(this, code, source);

            if (blocked) {
                this.applyRejected(blocked, field);

                return blocked;
            }

            const { serverCheck, componentKey, cooldownMs, mode, scanFailedMessage } = this.options;

            if (deduper.isDuplicate(code, cooldownMs, { multi: this.isMultiCodeCamera() })) {
                window.dispatchEvent(
                    new CustomEvent('qr-scan-duplicate', { detail: { value: code, field, source, mode } }),
                );

                return { passes: false, ignored: true };
            }

            if (!serverCheck || !componentKey || !this.$wire) {
                this.acceptLocally(code, source, field);

                return { passes: true, code, source };
            }

            // Queue mode keeps FIFO: while older scans wait, a new one waits behind them.
            if (this.offlineQueue && (this.isOnline === false || this.offlineQueue.size() > 0)) {
                return this.queueScan({ id: this.offlineQueue.newScanId(), code, source }, field);
            }

            const scanId = this.offlineQueue ? this.offlineQueue.newScanId() : null;
            const scannedAt = new Date().toISOString();

            this.isChecking = true;

            try {
                const result = await requestScanCheck(this.$wire, {
                    componentKey,
                    code,
                    source,
                    scanFailedMessage,
                    scanId,
                });

                // Lost on the way (or the server is still busy with it): keep it,
                // under the same id, so a scan that did land is not applied twice.
                if (
                    this.offlineQueue &&
                    (result.failure === 'transient' || result.failure === 'session_expired' || result.inFlight)
                ) {
                    return this.queueScan({ id: scanId, code, source, queuedAt: scannedAt }, field, { failed: true });
                }

                if (result.passes) {
                    this.applyAccepted(result, field);
                } else {
                    this.applyRejected(result, field);
                }

                return result;
            } finally {
                this.isChecking = false;
                this.applyPendingOptions();
                this.replayQueuedScan();
            }
        },

        /**
         * Enter in a field with server checks: send the typed value first, and
         * submit the form only if the server kept it. A value rejectWhen() or
         * gs1() rejects stays rejected, with its reason, instead of the submit
         * burying it under required-field errors. In continuous mode the typed
         * code is handled as a manual scan and the form is not submitted.
         * Returns undefined when the native Enter is left alone, else whether
         * the form was submitted.
         */
        async submitTyped(event) {
            const typed = String(this.value ?? '').trim();

            if (event.defaultPrevented || event.isComposing || !typed) return undefined;

            // Continuous mode has no form to submit: the typed code is one more scan.
            if (this.isContinuous()) {
                event.preventDefault();
                await this.handleScanResult(typed, 'manual');

                return false;
            }

            // Offline (or scans already waiting) in queue mode: hold the typed code like a scan
            // instead of a submit that cannot reach the server.
            if (this.offlineQueue && (this.isOnline === false || this.offlineQueue.size() > 0)) {
                event.preventDefault();
                await this.handleScanResult(typed, 'manual');

                return false;
            }

            if (!this.options.serverCheck || typeof this.$wire?.$commit !== 'function') return undefined;

            event.preventDefault();

            const form = event.target?.form ?? event.target?.closest?.('form') ?? null;
            let rejected = false;
            const onRejected = () => {
                rejected = true;
            };

            window.addEventListener('qr-scan-rejected', onRejected);

            try {
                await this.$wire.$commit();
            } finally {
                window.removeEventListener('qr-scan-rejected', onRejected);
            }

            const path = this.getStatePath();
            const kept = path ? this.$wire.get?.(path) : typed;

            if (rejected || kept === null || kept === undefined || String(kept).trim() === '' || !form) return false;

            form.requestSubmit();

            return true;
        },

        // Continuous mode keeps one burst that arrived during a check; any more are dropped.
        holdScan(scannedText, source = 'hardware') {
            const code = sanitizeScannedValue(scannedText);

            if (!this.isContinuous() || this.isPaused || !code) {
                return false;
            }

            if (this.queuedScan) {
                this.dispatchDropped(code, source);

                return true;
            }

            this.queuedScan = { code, source };

            return true;
        },

        replayQueuedScan() {
            if (this.isFrameProcessing || this.isChecking) {
                return;
            }

            const queued = this.queuedScan;
            this.queuedScan = null;

            if (!queued) {
                return;
            }

            if (this.isPaused) {
                this.dispatchDropped(queued.code, queued.source);

                return;
            }

            this.$nextTick(() => {
                if (this.isFrameProcessing || this.isChecking) {
                    if (!this.queuedScan) {
                        this.queuedScan = queued;
                    } else {
                        this.dispatchDropped(queued.code, queued.source);
                    }

                    return;
                }

                if (this.isPaused) {
                    this.dispatchDropped(queued.code, queued.source);

                    return;
                }

                this.handleScanResult(queued.code, queued.source);
            });
        },

        dispatchDropped(code, source) {
            window.dispatchEvent(
                new CustomEvent('qr-scan-dropped', {
                    detail: { value: code, field: this.fieldName(), source },
                }),
            );
        },

        fieldName() {
            return this.fieldElement().getAttribute('data-field-name') || null;
        },

        resumeScanning() {
            if (!this.isPaused) {
                return;
            }

            this.isPaused = false;
            this.rejectionMessage = '';
            window.dispatchEvent(new CustomEvent('qr-scan-resumed', { detail: { field: this.fieldName() } }));

            if (this.isModalOpen) {
                this.resumeCamera();
            }
        },

        isContinuous() {
            return this.options.mode === 'continuous';
        },

        isMultiCodeCamera() {
            return Boolean(this.options.multiCode && this.isContinuous());
        },

        async onCameraDecodeFrame(hits) {
            const codes = extractFrameCodes(hits);

            if (codes.length === 0) {
                return;
            }

            if (!this.isMultiCodeCamera()) {
                return this.onCameraDecode(codes[0]);
            }

            if (this.isChecking || this.isFrameProcessing || this.isPaused) {
                return;
            }

            this.isFrameProcessing = true;

            try {
                if (!this.options.serverCheck || !this.options.componentKey) {
                    for (const code of codes) {
                        if (this.isPaused) break;
                        await this.handleScanResult(code, 'camera');
                    }
                    if (!this.options.keepCameraOpen) {
                        this.closeScannerModal();
                    }

                    return;
                }

                this.pauseCamera();

                let anyPassedOrQueued = false;

                for (const code of codes) {
                    if (this.isPaused) {
                        break;
                    }

                    const result = await this.handleScanResult(code, 'camera');
                    if (result.passes || result.queued) {
                        anyPassedOrQueued = true;
                    }
                }

                if (anyPassedOrQueued) {
                    if (this.options.keepCameraOpen && !this.isPaused) {
                        this.resumeCamera();
                    } else if (!this.options.keepCameraOpen) {
                        this.closeScannerModal();
                    }

                    return;
                }

                if (!this.isPaused) {
                    this.resumeCamera();
                }
            } finally {
                this.isFrameProcessing = false;
                this.replayQueuedScan();
            }
        },

        async onCameraDecode(decodedText) {
            if (!this.options.serverCheck || !this.options.componentKey) {
                await this.handleScanResult(decodedText, 'camera');
                this.closeScannerModal();

                return;
            }

            if (this.isChecking || this.isPaused) {
                return;
            }

            this.pauseCamera();

            const result = await this.handleScanResult(decodedText, 'camera');

            if (result.ignored) {
                this.resumeCamera();

                return;
            }

            if (result.passes || result.queued) {
                if (this.isContinuous() && this.options.keepCameraOpen) {
                    this.resumeCamera();

                    return;
                }

                this.closeScannerModal();

                return;
            }

            if (!this.isPaused) {
                this.resumeCamera();
            }
        },

        pauseCamera() {
            try {
                this.html5Qrcode?.pause?.(true);
            } catch (error) {
                console.debug('QR camera pause failed:', error);
            }
        },

        resumeCamera() {
            this.pendingFlash = null;

            try {
                this.html5Qrcode?.resume?.();
            } catch (error) {
                console.debug('QR camera resume failed:', error);
            }
        },

        acceptLocally(code, source, field) {
            this.value = code;

            const path = this.getStatePath();
            if (this.$wire && path) {
                this.$wire.set(path, code);
            }

            this.emitDefaultFeedback();
            this.announceAccepted(code);

            const { nextField, mode } = this.options;
            window.dispatchEvent(
                new CustomEvent('qr-scanned', {
                    detail: { value: code, field, nextField, source, mode },
                }),
            );
            this.announceListenerDelivery(code, source, field);

            if (nextField) {
                this.$nextTick(() => this.advanceFocus(nextField));
            }
        },

        emitDefaultFeedback() {
            const { sound, vibrate, beepFrequency, beepDurationMs, vibrateDurationMs } = this.options;

            emitScanFeedback(qrFeedback, { sound, vibrate, beepFrequency, beepDurationMs, vibrateDurationMs });
        },

        applyAccepted({ code, source, recordKey }, field, { replayed = false } = {}) {
            const { successFeedback, beepFrequency, beepDurationMs, nextField, mode, continuousDisplay } = this.options;

            // The server already wrote the state; this keeps the deferred entangle in step without a request.
            this.value = this.isContinuous() && continuousDisplay === 'empty' ? '' : code;
            this.rejectionMessage = '';

            // A replayed scan was made a while ago: no beep or flash for it now.
            if (replayed) {
                // Silent.
            } else if (successFeedback) {
                playOutcomeFeedback('success', successFeedback, {
                    element: this.flashTargetFor('success', successFeedback),
                    beepFrequency,
                    beepDurationMs,
                });
            } else {
                this.emitDefaultFeedback();
            }

            if (!replayed) {
                this.announceAccepted(code);
            }

            const extra = replayed ? { replayed: true } : {};
            window.dispatchEvent(
                new CustomEvent('qr-scan-accepted', {
                    detail: { value: code, field, source, recordKey, mode, ...extra },
                }),
            );
            window.dispatchEvent(
                new CustomEvent('qr-scanned', {
                    detail: { value: code, field, nextField, source, recordKey, mode, ...extra },
                }),
            );

            if (replayed) {
                return;
            }

            this.announceListenerDelivery(code, source, field);

            if (nextField) {
                this.$nextTick(() => this.advanceFocus(nextField));
            }
        },

        announceAccepted(code) {
            const messages = messagesFrom(this.options);
            const fallback = formatMessage(messages.fieldAddedAnnouncement, {
                code,
                field: this.options.fieldLabel ?? '',
            });

            return this.announceScan(this.options, { code, accepted: true, fallback });
        },

        announceRejected(code, message) {
            const messages = messagesFrom(this.options);
            const reason = message || messages.scanRejectedMessage;

            return this.announceScan(this.options, {
                code,
                accepted: false,
                reason,
                fallback: formatMessage(messages.rejectedAnnouncement, { reason }),
            });
        },

        // Before the router, a page listener wrote hardware scans into this field and
        // announced them with qr-hardware-scanned. Keep that event for listener pages.
        announceListenerDelivery(code, source, field) {
            if (source !== 'hardware' || !inputRouter().hasTargetOfKind('listener')) {
                return;
            }

            window.dispatchEvent(new CustomEvent('qr-hardware-scanned', { detail: { value: code, field } }));
        },

        applyRejected({ code, source, message, checked }, field, { replayed = false } = {}) {
            const { clearOnReject, pauseOnReject, errorFeedback, beepFrequency, beepDurationMs, mode } = this.options;

            // A held scan the server refused went to the failed list (queue-ui.js). The
            // operator may be gone or busy with the next item: no beep, no pause, no
            // clearing of what is in the field now, and the summary is announced once.
            if (replayed) {
                window.dispatchEvent(
                    new CustomEvent('qr-scan-rejected', {
                        detail: { value: code, field, source, message, mode, replayed: true },
                    }),
                );

                return;
            }

            if (clearOnReject) {
                this.value = '';
            }

            // Continuous mode keeps a status line. In single mode the server puts a
            // rejection in the field's error bag, so GS1 fields only need the line
            // when the check itself failed.
            this.rejectionReasons = rememberRejection(this.rejectionReasons, message);

            if (
                this.isContinuous() ||
                (this.options.gs1 && checked === false) ||
                this.offlineMode === 'block' ||
                (this.offlineQueue && checked === false)
            ) {
                this.rejectionMessage = message ?? '';
            }

            if (this.isContinuous() && pauseOnReject) {
                this.isPaused = true;
                window.dispatchEvent(new CustomEvent('qr-scan-paused', { detail: { field } }));
            }

            playOutcomeFeedback('error', errorFeedback, {
                element: this.flashTargetFor('error', errorFeedback),
                beepFrequency,
                beepDurationMs,
            });

            this.announceRejected(code, message);

            window.dispatchEvent(
                new CustomEvent('qr-scan-rejected', { detail: { value: code, field, source, message, mode } }),
            );
        },

        setUpOfflineQueue() {
            const { serverCheck, componentKey, scanFailedMessage } = this.options;

            const queue =
                this.offlineMode === 'queue' && serverCheck
                    ? createScanQueue({
                          options: this.options,
                          wire: this.$wire,
                          componentKey,
                          scanFailedMessage,
                          single: () => this.queueSingle(),
                          ...this.queueHandlers(),
                          onSettled: (entry, result) => this.settleQueuedScan(entry, result),
                      })
                    : null;

            if (queue) {
                this.attachQueue(queue);
            } else {
                this.refreshQueueView();
            }
        },

        tearDownOfflineQueue() {
            this.detachQueue();
        },

        // What the shared queue UI (queue-ui.js) needs from a scanner field.
        queueMessageSource() {
            return this.options;
        },

        queueFieldName() {
            return this.fieldName();
        },

        queueSingle() {
            return !this.isContinuous();
        },

        queueFeedbackSettings() {
            return this.options;
        },

        /** A scan held back: pending, not applied. A full queue rejects the new scan. */
        queueScan(scan, field, { failed = false } = {}) {
            const { code, source } = scan;
            const held = this.holdForQueue(scan, { failed });

            if (!held.ok) {
                const rejected = {
                    passes: false,
                    code,
                    source,
                    message: this.offlineQueue.fullMessage,
                    recordKey: null,
                    checked: false,
                    failure: null,
                };
                this.applyRejected(rejected, field);

                return rejected;
            }

            // The input is ready for the next scan; a typed value is held, not left behind.
            if (this.isContinuous() || source === 'manual') {
                this.value = '';
            }

            return { passes: false, queued: true, code, source, scanId: held.entry.id };
        },

        settleQueuedScan(entry, result) {
            if (!result.expired) {
                const settled = { ...result, code: result.code ?? entry.code, source: entry.source };
                const field = this.fieldName();

                if (settled.passes) {
                    this.applyAccepted(settled, field, { replayed: true });
                } else {
                    this.applyRejected(settled, field, { replayed: true });
                }

                window.dispatchEvent(
                    new CustomEvent('qr-scan-replayed', {
                        detail: {
                            value: settled.code,
                            field,
                            source: entry.source,
                            scanId: entry.id,
                            queuedAt: entry.queuedAt,
                            passes: settled.passes === true,
                            duplicate: settled.duplicate === true,
                            message: settled.message ?? null,
                            queued: this.queuedCount,
                        },
                    }),
                );
            }

            this.queueSettled(entry, result);
        },

        advanceFocus(targetFieldName) {
            const targetElement = findFieldInput(targetFieldName);

            if (!targetElement) {
                return;
            }

            targetElement.focus();

            if (typeof targetElement.select === 'function') {
                targetElement.select();
            }
        },

        async scanFile(event) {
            const input = event.target;
            const file = input.files?.[0];

            // Reset so picking the same file again still fires `change`.
            input.value = '';

            if (!file) return;

            this.hasError = false;
            this.errorMessage = '';

            let decoder;
            try {
                decoder = await resolveDecoderModule(this.options.formats, {
                    decoder: this.options.decoder,
                    wasmUrl: this.options.wasmUrl,
                });
            } catch {
                this.hasError = true;
                this.errorMessage = this.options.decoderFailedMessage;
                return;
            }

            if (!this.html5Qrcode) {
                ensureScannerInstance(
                    this,
                    this.scannerElementId,
                    this.options.formats,
                    decoder.Html5Qrcode,
                    decoder.Html5QrcodeSupportedFormats,
                );
            }

            // html5-qrcode refuses a file scan on an instance that is
            // streaming the camera, so pause the feed and let any in-flight
            // camera start finish cancelling before decoding the file.
            const resumeCamera = this.isScanning || Boolean(this.cameraStartPromise);
            await this.stopScan();
            if (this.cameraStartPromise) {
                await this.cameraStartPromise;
            }

            if (!this.html5Qrcode) {
                ensureScannerInstance(
                    this,
                    this.scannerElementId,
                    this.options.formats,
                    decoder.Html5Qrcode,
                    decoder.Html5QrcodeSupportedFormats,
                );
            }

            let decodedCodes;
            try {
                if (this.isMultiCodeCamera() && typeof this.html5Qrcode.scanFileAll === 'function') {
                    decodedCodes = await this.html5Qrcode.scanFileAll(file);
                } else {
                    decodedCodes = [await this.html5Qrcode.scanFile(file, false)];
                }
            } catch (error) {
                console.debug('QR file scan failed:', error);
                this.hasError = true;
                this.errorMessage = this.options.fileScanFailedMessage;

                if (resumeCamera && this.isModalOpen) {
                    await this.startScan();
                }

                return;
            }

            for (const code of decodedCodes) {
                if (this.isPaused) break;
                await this.handleScanResult(code, 'upload');
            }
            this.closeScannerModal();
        },
    };
}
