import { qrFeedback } from './audio-feedback.js';
import { sanitizeScannedValue } from './qr-hardware-scanner.js';
import { createInViewTracker, createScanDeduper, normalizeCode, requestSequenceCheck } from './scan-pipeline.js';
import { newScanId, shouldPreserveRetryId } from './offline-queue.js';
import { createScanQueue } from './scanner-offline-queue.js';
import { offlineQueueUiMixin } from './queue-ui.js';
import { inputRouter } from './input-router.js';
import { announcerMixin, formatMessage } from './announcer.js';
import { fallbackMessages } from './messages.js';
import {
    changedKeys,
    feedSource,
    listenForControlEvents,
    observeOptions,
    readOptionsAttribute,
} from './runtime-control.js';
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

const DEFAULT_OPTIONS = {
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
    fps: 25,
    qrbox: 250,
    scanRegion: null,
    preferRearCamera: true,
    formats: [],
    multiCode: false,
    decoder: 'auto',
    wasmUrl: null,
    cooldownMs: 1500,
    statePrefix: 'data',
    componentStatePath: null,
    serverCheck: false,
    steps: [],
    componentKey: null,
    ...fallbackMessages,
    syncOptions: 'morph',
    offline: 'banner',
};

const ROUTER_OPTIONS = [
    'hardwareScanner',
    'burstThresholdMs',
    'minFastKeys',
    'minBarcodeLength',
    'terminators',
    'scanTimeoutMs',
];

function definedOnly(options) {
    return Object.fromEntries(Object.entries(options ?? {}).filter(([, value]) => value !== undefined));
}

// PHP sends an empty array for "no values".
function normalizeValues(values) {
    return values && typeof values === 'object' && !Array.isArray(values) ? { ...values } : {};
}

function countCapturedCodes(values) {
    return Object.values(normalizeValues(values)).reduce((total, value) => {
        if (Array.isArray(value)) {
            return total + value.filter((item) => item !== '' && item !== null && item !== undefined).length;
        }

        return value !== '' && value !== null && value !== undefined ? total + 1 : total;
    }, 0);
}

/**
 * Alpine component for QrScanSequence container. Options live in
 * `this.options` and follow the server through data-qr-options on the
 * wrapper outside the wire:ignore'd UI.
 */
export default function qrScanSequenceComponent({
    fields = [],
    editable = true,
    values = undefined,
    cameraStorageKey = null,
    ...options
} = {}) {
    const storageKey = cameraStorageKey || storageKeyFor('sequence');
    const rejectedFrameCodes = new Map();
    const inViewTracker = createInViewTracker();
    const capturedInView = new Set();
    const deduper = createScanDeduper();
    const REJECT_COOLDOWN_MS = 1500;

    return {
        ...cameraControlsMixin(),
        ...announcerMixin(),
        ...offlineQueueUiMixin(),
        fields: fields, // array of { key: string, label: string }
        currentFieldIndex: 0,
        results: {},
        confirmedResults: {},
        editable: editable,
        renderedEditable: editable,
        isScanning: false,
        isLoading: false,
        hasError: false,
        errorMessage: '',
        devices: [],
        selectedDeviceId: null,
        html5Qrcode: null,
        elementId: '',
        unregisterTarget: null,
        queuedScan: null,
        isChecking: false,
        isFrameProcessing: false,
        isPaused: false,
        isOnline: true,
        offlineMode: 'banner',
        rejectionReasons: [],
        // Every step is done: no step is highlighted as the one to scan next.
        isCompleted: false,
        stepError: null,
        manualStepSelection: false,
        sendingScanId: null,
        pendingCompletion: null,
        deferredCompletionPending: false,
        finishedRepeatSteps: {},
        skippedOptionalSteps: {},
        options: { ...DEFAULT_OPTIONS, ...definedOnly(options) },
        pendingOptions: null,
        deferredFields: null,
        decoderIsStale: false,
        sequenceRoot: null,
        stopObservingOptions: null,
        stopListeningForControls: null,

        init() {
            this.sequenceRoot = this.$root ?? this.$el;
            bindOnlineState(this);
            this.elementId = `qr-sequence-${this.$id('qr-seq')}`;

            if (this.options.serverCheck && values !== undefined) {
                this.results = normalizeValues(values);
                this.confirmedResults = normalizeValues(values);
                this.syncFinishedRepeatStepsFromSeeded();
                this.currentFieldIndex = this.firstEmptyActiveIndex();
            }

            this.setUpOfflineQueue();
            this.registerWithRouter();

            this.stopWatchingVisibility = watchPageVisibility(this, {
                stop: () => this.stopScanner(),
                resume: () => this.startScanner(),
            });

            this.stopObservingOptions = observeOptions(this.$root ?? this.$el, (rendered) => {
                if (this.options.syncOptions !== 'refresh') {
                    this.replaceRenderedOptions(rendered);
                }
            });

            this.stopListeningForControls = listenForControlEvents(
                {
                    'qr-sequence-feed': ({ code, source }) => this.feed(code, source),
                    'qr-sequence-go-to': ({ step }) => this.goToStep(step),
                    'qr-sequence-reset': ({ values: seeded, fromServer }) =>
                        this.resetTo(seeded, { writeState: !fromServer }),
                    'qr-sequence-pause': () => this.pause(),
                    'qr-sequence-resume': () => this.resume(),
                    'qr-sequence-refresh': () => this.refreshOptions(),
                    'qr-sequence-set-options': ({ options: changes }) => this.setOptions(changes ?? {}),
                    'qr-sequence-set-repeat': ({ step, count }) => this.setRepeatCount(step, count),
                },
                () => [this.options.componentKey, this.options.componentStatePath].filter(Boolean),
            );

            (this.$root ?? this.$el).qrScanSequence = this.controlApi();

            // Listing devices asks for the camera: wait for Start unless access is already granted.
            cameraAccessGranted().then((granted) => {
                if (granted) this.loadCameras();
            });
        },

        destroy() {
            this.unbindOnlineState?.();
            this.tearDownOfflineQueue();
            this.stopWatchingVisibility?.();
            this.stopWatchingVisibility = null;
            this.stopObservingOptions?.();
            this.stopObservingOptions = null;
            this.stopListeningForControls?.();
            this.stopListeningForControls = null;
            delete (this.$root ?? this.$el).qrScanSequence;

            this.unregisterTarget?.();
            this.unregisterTarget = null;
            this.stopScanner();
        },

        // The documented per-element API: element.qrScanSequence.
        controlApi() {
            return {
                feed: (code, source) => this.feed(code, source),
                goToStep: (step) => this.goToStep(step),
                reset: ({ values: seeded = {} } = {}) => this.resetTo(seeded),
                pause: () => this.pause(),
                resume: () => this.resume(),
                setOptions: (changes) => this.setOptions(changes),
                refresh: () => this.refreshOptions(),
                getOptions: () => ({ ...this.options, fields: [...this.fields], editable: this.editable }),
                getState: () => ({
                    currentStep: this.getCurrentField()?.key ?? null,
                    values: { ...this.results },
                    isPaused: this.isPaused,
                    isChecking: this.isChecking,
                    isScanning: this.isScanning,
                }),
            };
        },

        feed(code, source) {
            if (this.isPaused) return undefined;

            return this.processScan(code, feedSource(source));
        },

        goToStep(key) {
            const index = this.indexOfStep(key);

            if (index < 0) return;
            if (this.haltedScan && this.haltedScan.step !== key) return;

            this.currentFieldIndex = index;
            this.manualStepSelection = true;
            this.isCompleted = false;
            this.stepError = null;
        },

        pause() {
            this.isPaused = true;
        },

        resume() {
            this.isPaused = false;
        },

        /**
         * Start over with seeded values. Page code also writes them to Livewire
         * state; a reset the server sent already did that.
         */
        resetTo(seeded = {}, { writeState = true } = {}) {
            this.results = normalizeValues(seeded);
            this.confirmedResults = normalizeValues(seeded);
            deduper.reset();
            inViewTracker.clear();
            capturedInView.clear();
            this.stepError = null;
            this.isPaused = false;
            this.isCompleted = false;
            this.queuedScan = null;
            this.pendingCompletion = null;
            this.deferredCompletionPending = false;
            this.manualStepSelection = false;
            this.finishedRepeatSteps = {};
            this.skippedOptionalSteps = {};
            this.applyDeferredFields();
            this.syncFinishedRepeatStepsFromSeeded();
            if (this.offlineQueue && this.queuedCount > 0) {
                this.syncQueueCursor();
            } else {
                this.currentFieldIndex = this.firstEmptyActiveIndex();
            }

            if (writeState) this.writeAllValues();
        },

        writeAllValues() {
            if (!this.$wire) return;

            this.fields.forEach(({ key }) => this.$wire.set(this.statePathFor(key), this.results[key] ?? null, false));

            if (this.options.componentStatePath) {
                this.$wire.set(this.options.componentStatePath, { ...this.results });
            }
        },

        setRepeatCount(key, count) {
            this.options = {
                ...this.options,
                steps: this.options.steps.map((step) => (step.key === key ? { ...step, repeat: count ?? null } : step)),
            };

            if (this.offlineQueue) {
                this.syncQueueCursor();
            }
        },

        refreshOptions() {
            this.replaceRenderedOptions(readOptionsAttribute(this.$root ?? this.$el));
        },

        // scanRegion is omitted from the payload when empty, so a full replace must clear it.
        replaceRenderedOptions(rendered) {
            if (!rendered) {
                return;
            }

            this.setOptions({ scanRegion: null, multiCode: false, decoder: 'auto', wasmUrl: null, ...rendered });
        },

        // Options wait for a running check; the step list waits for the round to end.
        setOptions(changes = {}) {
            this.pendingOptions = { ...(this.pendingOptions ?? {}), ...definedOnly(changes) };

            if (!this.isChecking) this.applyPendingOptions();
        },

        applyPendingOptions() {
            while (this.pendingOptions && !this.isChecking) {
                const changes = this.pendingOptions;
                this.pendingOptions = null;

                const countWatch = this.watchCurrentRepeatCount();
                const { fields: nextFields, values: nextValues, editable: nextEditable, ...rest } = changes;
                const changed = changedKeys(this.options, rest);
                this.options = { ...this.options, ...rest };
                if (changed.includes('offline')) this.offlineMode = this.options.offline ?? 'banner';

                if (changed.some((key) => ['offline', 'offlineQueue', 'serverCheck', 'componentKey'].includes(key))) {
                    this.tearDownOfflineQueue();
                    this.setUpOfflineQueue();
                }

                if (changed.some((key) => ['formats', 'decoder', 'wasmUrl'].includes(key))) this.markDecoderStale();
                if (changed.some((key) => ROUTER_OPTIONS.includes(key))) this.registerWithRouter();

                // Only a server-side change of editable() wins over a qr-sequence-editable toggle.
                if (nextEditable !== undefined && nextEditable !== this.renderedEditable) {
                    this.renderedEditable = nextEditable;
                    this.editable = nextEditable;
                }

                if (nextFields !== undefined) this.applyFields(nextFields);
                if (nextValues !== undefined && this.options.serverCheck) this.applyValues(nextValues);

                countWatch();
            }
        },

        /**
         * A live repeat() count (say a quantity input) can drop to the codes
         * already scanned. The k / n then reads full, so finish the step on the
         * server, which re-reads the count, like the scan that filled it would.
         */
        watchCurrentRepeatCount() {
            const key = this.isCompleted ? null : this.getCurrentField()?.key;

            if (!key || !this.isRepeating(key) || this.isFilled(key)) return () => {};

            const before = this.stepOptions(key)?.repeat;

            return () => {
                const options = this.stepOptions(key);

                if (!options?.advance || !options.repeat || options.repeat === before) return;
                if (!this.options.serverCheck || this.isCompleted || !this.isFilled(key)) return;

                this.finishStep(key);
            };
        },

        applyFields(nextFields) {
            const keysOf = (list) => list.map(({ key }) => key).join('\u0000');

            if (keysOf(nextFields) === keysOf(this.fields)) {
                this.fields = nextFields;

                return;
            }

            if (this.isRoundInProgress()) {
                this.deferredFields = nextFields;

                return;
            }

            this.fields = nextFields;
            this.deferredFields = null;
            this.currentFieldIndex = this.firstEmptyActiveIndex();
        },

        applyDeferredFields() {
            if (!this.deferredFields) return;

            this.fields = this.deferredFields;
            this.deferredFields = null;
        },

        // A round is in progress once any non-sticky step holds a value.
        isRoundInProgress() {
            return Object.keys(this.results).some((key) => !this.isSticky(key));
        },

        applyValues(nextValues) {
            const normalized = normalizeValues(nextValues);
            this.confirmedResults = normalizeValues(normalized);

            if (JSON.stringify(normalized) === JSON.stringify(this.results)) return;

            this.results = normalized;

            if (this.offlineQueue && this.queuedCount > 0) {
                this.syncQueueCursor();

                return;
            }

            const current = this.getCurrentField();

            if (!current || !this.isActive(current.key) || this.isFilled(current.key)) {
                this.currentFieldIndex = this.firstEmptyActiveIndex();
            }
        },

        isFilled(key) {
            const value = this.results[key];

            if (!this.isRepeating(key)) return value !== undefined && value !== null && value !== '';

            const count = Array.isArray(value) ? value.length : 0;

            return count >= (this.stepOptions(key)?.repeat ?? 1);
        },

        isActive(key) {
            return this.stepOptions(key)?.active !== false;
        },

        isStepCompleteLocally(key) {
            if (!this.isFilled(key)) return false;

            const options = this.stepOptions(key);
            if (!options?.repeating || options.advance) return true;

            return Boolean(this.finishedRepeatSteps[key]);
        },

        syncFinishedRepeatStepsFromSeeded() {
            const next = {};
            this.fields.forEach(({ key }) => {
                if (this.isRepeating(key) && this.isFilled(key)) {
                    next[key] = true;
                }
            });
            this.finishedRepeatSteps = next;
        },

        firstEmptyActiveIndex() {
            const index = this.fields.findIndex(({ key }) => this.isActive(key) && !this.isStepCompleteLocally(key));

            return index >= 0 ? index : 0;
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

            if (!this.options.hardwareScanner) return;

            const { burstThresholdMs, minFastKeys, minBarcodeLength, terminators, scanTimeoutMs } = this.options;

            this.unregisterTarget = inputRouter().register({
                id: `sequence-${this.elementId}-${Math.random().toString(36).slice(2)}`,
                element: this.$root ?? this.$el,
                name: null,
                kind: 'sequence',
                scope: 'page',
                detection: { burstThresholdMs, minFastKeys, minBarcodeLength, terminators, scanTimeoutMs },
                // While a server check runs, refuse bursts so the router can hold one for us.
                accept: () => !this.isChecking && !this.isFrameProcessing && !this.isPaused,
                hold: (scannedValue) => this.holdScan(scannedValue),
                deliver: (scannedValue) => {
                    this.focusStepFromInput();
                    this.processScan(scannedValue, 'hardware');
                },
            });
        },

        getCurrentField() {
            return this.fields[this.currentFieldIndex] || null;
        },

        setCurrentField(index) {
            if (index >= 0 && index < this.fields.length) {
                const target = this.fields[index];
                if (this.haltedScan && target?.key !== this.haltedScan.step) return;

                this.currentFieldIndex = index;
                this.manualStepSelection = true;
                this.isCompleted = false;
            }
        },

        isStepCurrent(index) {
            if (this.isCompleted) return false;
            if (this.haltedScan) {
                return this.fields[index]?.key === this.haltedScan.step;
            }
            if (this.offlineQueue && this.allStepsCovered() && !this.manualStepSelection) {
                return false;
            }

            return this.currentFieldIndex === index;
        },

        async loadCameras(run = currentCameraRun(this)) {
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
                deniedMessage: this.options.cameraUnavailableMessage,
                emptyMessage: this.options.noCamerasMessage,
                insecureMessage: this.options.insecureMessage,
                fixedMessage: true,
            });
        },

        currentQrbox() {
            return resolveQrboxFor(this.elementId, this.options.qrbox, this.options.formats, this.options.scanRegion);
        },

        statePathFor(fieldKey) {
            const prefix = (this.options.statePrefix || '').trim().replace(/\.$/, '');
            return prefix ? `${prefix}.${fieldKey}` : fieldKey;
        },

        // Retry button of the shared camera-status overlay.
        async retryCamera() {
            const run = currentCameraRun(this);
            this.hasError = false;
            this.errorMessage = '';
            await this.loadCameras(run);

            if (currentCameraRun(this) === run && this.selectedDeviceId && !this.hasError) {
                await this.startScanner(run);
            }
        },

        async startScanner(run = null) {
            run ??= currentCameraRun(this);

            // Start pressed before the permission prompt resolved: load the
            // cameras now instead of silently doing nothing.
            if (!this.selectedDeviceId) {
                await this.loadCameras(run);
            }

            if (currentCameraRun(this) !== run) {
                return;
            }

            if (!this.selectedDeviceId) {
                if (!this.hasError) {
                    this.hasError = true;
                    this.errorMessage = this.options.cameraUnavailableMessage;
                }

                return;
            }

            if (this.isScanning) {
                await this.stopScanner();
                run = currentCameraRun(this);
            }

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

            if (this.decoderIsStale) {
                this.html5Qrcode = null;
                this.decoderIsStale = false;
            }

            if (!this.html5Qrcode) {
                const decoderFormats = decoder.Html5QrcodeSupportedFormats;
                ensureScannerInstance(this, this.elementId, this.options.formats, decoder.Html5Qrcode, decoderFormats);
            }

            try {
                const scanConfig = {
                    fps: this.options.fps,
                    qrbox: this.currentQrbox(),
                    ...(this.options.multiCode
                        ? { multiCode: true, onResults: (hits) => this.processFrame(hits, 'camera') }
                        : {}),
                };
                if (
                    !(await startCameraFeed(
                        this,
                        () =>
                            this.html5Qrcode.start(
                                this.selectedDeviceId,
                                scanConfig,
                                (decodedText) => {
                                    this.processScan(decodedText, 'camera');
                                },
                                () => {},
                            ),
                        run,
                    ))
                ) {
                    return;
                }
                refreshCameraControls(this);
                persistCameraId(storageKey, this.selectedDeviceId);
            } catch (err) {
                console.debug('Sequence camera start failed:', err);
                this.hasError = true;
                this.errorMessage = this.options.cameraStartFailedMessage;
            }
        },

        async stopScanner() {
            inViewTracker.clear();
            capturedInView.clear();
            deduper.reset();
            await stopCameraFeed(this, 'sequence scanner');

            if (this.decoderIsStale) {
                this.html5Qrcode = null;
                this.decoderIsStale = false;
            }
        },

        rejectOffline(currentField, code, message) {
            this.stepError = message;
            this.rejectionReasons = rememberRejection(this.rejectionReasons, message);
            this.announceScan(this.options, {
                code,
                accepted: false,
                reason: message,
                field: currentField?.key ?? null,
                fallback: formatMessage(this.options.rejectedAnnouncement, { reason: message }),
            });
        },

        processScan(decodedText, source = 'camera') {
            const currentField = this.getCurrentField();
            if (!currentField) return;

            const trimmed = normalizeCode(sanitizeScannedValue(decodedText), this.options.normalize);
            if (!trimmed || this.isPaused) return;

            const blocked = offlineBlockResult(this, trimmed, source);
            if (blocked) {
                this.rejectOffline(currentField, trimmed, blocked.message);

                return blocked;
            }

            const { serverCheck, componentKey, cooldownMs } = this.options;
            const checkServer = Boolean(serverCheck && componentKey && this.$wire);

            if (checkServer && this.isChecking) {
                return;
            }

            if (source === 'camera' && deduper.isDuplicate(trimmed, cooldownMs)) {
                return;
            }

            if (checkServer) {
                if (this.offlineQueue) {
                    if (this.haltedScan) {
                        if (currentField.key !== this.haltedScan.step) {
                            this.syncQueueCursor();

                            return { passes: false, ignored: true };
                        }

                        return this.replaceHaltedScan(trimmed, source);
                    }

                    if (this.isOnline === false || this.offlineQueue.size() > 0) {
                        return this.queueStepScan(currentField, trimmed, source);
                    }
                }

                return this.processServerScan(currentField, trimmed, source).finally(() => this.replayQueuedScan());
            }

            const { step, code } = this.applyClientStep(currentField, trimmed, source);
            this.emitFeedback();
            this.announceAccepted(step, code, this.isCompleted);
            this.finishClientSequence();
        },

        applyClientStep(currentField, code, source) {
            const { componentStatePath } = this.options;
            this.results[currentField.key] = code;

            // Sync with Livewire form state (bound by statePrefix, default `data.*`)
            // plus the component's own state path when configured, so the
            // sequence participates in getState()/dehydrate().
            if (this.$wire) {
                this.$wire.set(this.statePathFor(currentField.key), code);
                if (componentStatePath) {
                    this.$wire.set(componentStatePath, { ...this.results });
                }
            }

            window.dispatchEvent(
                new CustomEvent('qr-sequence-step', {
                    detail: {
                        field: currentField.key,
                        value: code,
                        index: this.currentFieldIndex,
                        source,
                    },
                }),
            );

            // Auto-advance to the next active field, or mark complete once the
            // last active step finishes.
            const nextIndex = this.fields.findIndex(
                (candidate, index) => index > this.currentFieldIndex && this.isActive(candidate.key),
            );
            if (nextIndex >= 0) {
                this.currentFieldIndex = nextIndex;
                this.isCompleted = false;
            } else {
                this.isCompleted = true;
            }

            return { step: currentField.key, code };
        },

        finishClientSequence() {
            if (!this.isCompleted) {
                return;
            }

            // Stop the camera feed when complete so the button never gets stuck on "Stop".
            this.stopScanner();
            window.dispatchEvent(
                new CustomEvent('qr-sequence-completed', {
                    detail: { results: { ...this.results } },
                }),
            );
        },

        async processFrame(hits, source = 'camera') {
            const currentField = this.getCurrentField();
            if (!currentField || this.isPaused || this.isChecking || this.isFrameProcessing) {
                return;
            }

            const rawCodes = extractFrameCodes(hits);

            if (!this.options.multiCode) {
                if (rawCodes.length === 0) {
                    return;
                }

                return this.processScan(rawCodes[0], source);
            }

            const unique = [];
            const seen = new Set();

            for (const raw of rawCodes) {
                const trimmed = normalizeCode(sanitizeScannedValue(raw), this.options.normalize);
                if (!trimmed || seen.has(trimmed)) {
                    continue;
                }

                seen.add(trimmed);
                unique.push(trimmed);
            }

            const { expired } = inViewTracker.update(unique);
            expired.forEach((code) => capturedInView.delete(code));

            if (unique.length === 0) {
                return;
            }

            const blocked = offlineBlockResult(this, unique[0], source);
            if (blocked) {
                this.rejectOffline(currentField, unique[0], blocked.message);

                return blocked;
            }

            const now = Date.now();
            const candidates = unique.filter((code) => {
                if (capturedInView.has(code)) {
                    return false;
                }

                const rejectedTime = rejectedFrameCodes.get(`${currentField.key}\u0000${code}`);
                return rejectedTime === undefined || now - rejectedTime >= REJECT_COOLDOWN_MS;
            });

            if (candidates.length === 0) {
                return;
            }

            const { serverCheck, componentKey } = this.options;

            if (!serverCheck || !componentKey || !this.$wire) {
                return this.processClientFrame(candidates, source);
            }

            if (this.offlineQueue) {
                if (this.haltedScan) {
                    if (candidates.length === 1 && currentField.key === this.haltedScan.step) {
                        if (source === 'camera') capturedInView.add(candidates[0]);

                        return this.replaceHaltedScan(candidates[0], source);
                    }

                    return;
                }

                if (this.isOnline === false || this.offlineQueue.size() > 0) {
                    return this.queueFrameScans(candidates, source);
                }
            }

            this.isFrameProcessing = true;

            try {
                if (candidates.length === 1) {
                    return await this.processServerScan(currentField, candidates[0], source).then((res) => {
                        if (res && res.passes === false && !res.queued) {
                            rejectedFrameCodes.set(`${currentField.key}\u0000${candidates[0]}`, Date.now());
                        }
                        return res;
                    });
                }

                return await this.processServerFrame(currentField, candidates, source);
            } finally {
                this.isFrameProcessing = false;
                this.replayQueuedScan();
            }
        },

        processClientFrame(codes, source) {
            const accepted = [];

            for (const code of codes) {
                const field = this.getCurrentField();
                if (!field) {
                    break;
                }

                if (source === 'camera') {
                    capturedInView.add(code);
                }

                accepted.push(this.applyClientStep(field, code, source));

                if (this.isCompleted) {
                    break;
                }
            }

            if (accepted.length === 0) {
                return;
            }

            this.emitFeedback();
            this.announceBatchAccepted(accepted, this.isCompleted, countCapturedCodes(this.results));
            this.finishClientSequence();
        },

        async processServerFrame(currentField, codes, source) {
            if (this.isChecking) {
                return;
            }

            const blocked = offlineBlockResult(this, codes[0], source);
            if (blocked) {
                this.rejectOffline(currentField, codes[0], blocked.message);

                return blocked;
            }

            const { componentKey, scanFailedMessage } = this.options;
            const scanId = this.offlineQueue ? this.offlineQueue.newScanId() : null;
            const scannedAt = new Date().toISOString();
            this.isChecking = true;
            let result;

            try {
                if (this.offlineQueue) {
                    result = await requestSequenceCheck(this.$wire, {
                        componentKey,
                        method: 'handleFrameScans',
                        args: { step: currentField.key, codes, source },
                        scanId,
                        scanFailedMessage,
                    });
                } else {
                    result = await this.$wire.callSchemaComponentMethod(componentKey, 'handleFrameScans', {
                        step: currentField.key,
                        codes,
                        source,
                    });
                }
            } catch (error) {
                console.error('QR sequence frame check failed:', error);
                result = null;
            } finally {
                this.isChecking = false;
            }

            if (
                this.offlineQueue &&
                (result?.failure === 'transient' ||
                    result?.failure === 'session_expired' ||
                    result?.failure === 'unauthorized' ||
                    result?.inFlight)
            ) {
                return this.holdLiveFailure(currentField, codes.join(', '), source, {
                    scanId,
                    queuedAt: scannedAt,
                    failure: result.failure,
                    codes,
                });
            }

            return this.settleServerResult(currentField, codes[0], source, result, { rejectedCodes: codes });
        },

        announceBatchAccepted(acceptedSteps, completed, totalCount = null) {
            if (acceptedSteps.length === 1) {
                this.announceAccepted(acceptedSteps[0].step, acceptedSteps[0].code, completed);

                return;
            }

            const count = totalCount ?? countCapturedCodes(this.results);
            const parts = [formatMessage(this.options.batchAddedAnnouncement, { added: acceptedSteps.length, count })];
            if (completed) {
                parts.push(this.options.completedAnnouncement);
            }

            const last = acceptedSteps[acceptedSteps.length - 1];
            this.announceScan(this.options, {
                code: last.code,
                accepted: true,
                field: last.step || null,
                fallback: parts.join('. '),
            });
        },

        // A focused step input owns the burst: scan into that step.
        focusStepFromInput() {
            const stepKey = document.activeElement?.closest?.('[data-qr-step]')?.getAttribute('data-qr-step');
            const index = stepKey ? this.indexOfStep(stepKey) : -1;

            if (index >= 0) {
                if (this.haltedScan && this.haltedScan.step !== stepKey) return;
                this.currentFieldIndex = index;
                this.manualStepSelection = true;
            }
        },

        // One burst that arrives during a server check waits; any more are dropped.
        holdScan(scannedValue) {
            const code = sanitizeScannedValue(scannedValue);

            if (!code) return false;

            if (this.queuedScan) {
                window.dispatchEvent(
                    new CustomEvent('qr-scan-dropped', {
                        detail: { value: code, field: this.getCurrentField()?.key ?? null, source: 'hardware' },
                    }),
                );

                return true;
            }

            this.queuedScan = code;

            return true;
        },

        replayQueuedScan() {
            if (this.isFrameProcessing || this.isChecking) {
                return;
            }

            const queued = this.queuedScan;
            this.queuedScan = null;

            if (queued) return this.processScan(queued, 'hardware');
        },

        emitFeedback() {
            // The single beep for this delivery (camera or hardware): the
            // interceptor that routed hardware bursts never beeps.
            const { sound, vibrate, beepFrequency, beepDurationMs, vibrateDurationMs } = this.options;

            emitScanFeedback(qrFeedback, { sound, vibrate, beepFrequency, beepDurationMs, vibrateDurationMs });
        },

        // One polite announcement per accepted scan; completion rides along so it is not overwritten.
        announceAccepted(stepKey, code, completed) {
            const parts = [];
            const label = this.fields[this.indexOfStep(stepKey)]?.label || stepKey;

            if (stepKey && code) parts.push(formatMessage(this.options.stepAddedAnnouncement, { code, step: label }));
            if (completed) parts.push(this.options.completedAnnouncement);

            this.announceScan(this.options, {
                code,
                accepted: true,
                field: stepKey || null,
                fallback: parts.join('. '),
            });
        },

        indexOfStep(key) {
            return this.fields.findIndex((field) => field.key === key);
        },

        stepOptions(key) {
            return this.options.steps.find((step) => step.key === key) ?? null;
        },

        isRepeating(key) {
            return Boolean(this.stepOptions(key)?.repeating);
        },

        // "k / n" for a counted repeat step, "k" when open-ended, null otherwise.
        stepProgress(key) {
            const options = this.stepOptions(key);

            if (!options?.repeating) return null;

            const count = this.repeatLocalCount(key);

            return options.repeat ? `${count} / ${options.repeat}` : `${count}`;
        },

        repeatLocalCount(key) {
            const confirmed = Array.isArray(this.results[key]) ? this.results[key].length : 0;
            const queued = this.offlineQueue ? this.pendingItemScansForStep(key).length : 0;

            return confirmed + queued;
        },

        async finishStep(key) {
            const field = this.fields[this.indexOfStep(key)];

            if (!field || !this.canReachServer()) return;

            if (this.offlineQueue) {
                if (this.haltedScan) return { passes: false, ignored: true };

                if (this.isOnline === false || this.offlineQueue.size() > 0) {
                    return this.queueFinishStep(field);
                }
            }

            return this.processServerScan(field, '', 'manual', { method: 'finishStep', args: { step: key } }).finally(
                () => this.replayQueuedScan(),
            );
        },

        isSticky(key) {
            return Boolean(this.stepOptions(key)?.sticky);
        },

        // Remove one mis-scanned code from a repeat step.
        async removeCode(key, index) {
            capturedInView.clear();
            return this.runStepAction(key, 'removeStepCode', { step: key, index });
        },

        // The Clear control: empty a step (usually sticky) and ask for it again.
        async clearStep(key) {
            capturedInView.clear();
            return this.runStepAction(key, 'clearStep', { step: key });
        },

        async runStepAction(key, method, args) {
            const field = this.fields[this.indexOfStep(key)];

            if (!field || !this.canReachServer()) return;

            return this.processServerScan(field, '', 'manual', { method, args, quiet: true }).finally(() =>
                this.replayQueuedScan(),
            );
        },

        /**
         * One server call per scan: checks the step, writes state and answers
         * with the step to show next.
         */
        async processServerScan(
            currentField,
            code,
            source,
            { keepStep = false, method = 'handleStepScan', args = null, quiet = false } = {},
        ) {
            if (this.isChecking) return;

            const blocked = offlineBlockResult(this, code, source);
            if (blocked && method === 'handleStepScan') {
                this.rejectOffline(currentField, code, blocked.message);

                return blocked;
            }

            if (
                this.offlineQueue &&
                method !== 'handleStepScan' &&
                method !== 'finishStep' &&
                (this.isOnline === false || this.offlineQueue.size() > 0)
            ) {
                this.rejectOffline(currentField, code, this.options.offlineBlockedMessage);

                return { passes: false, code, source, message: this.options.offlineBlockedMessage, checked: false };
            }

            const { componentKey, scanFailedMessage } = this.options;
            const useReplay = Boolean(this.offlineQueue && (method === 'handleStepScan' || method === 'finishStep'));
            const scanId = useReplay ? this.offlineQueue.newScanId() : null;
            const scannedAt = new Date().toISOString();
            this.isChecking = true;
            let result;

            try {
                if (useReplay) {
                    result = await requestSequenceCheck(this.$wire, {
                        componentKey,
                        method,
                        args: args ?? { step: currentField.key, code, source },
                        scanId,
                        scanFailedMessage,
                    });
                } else {
                    result = await this.$wire.callSchemaComponentMethod(
                        componentKey,
                        method,
                        args ?? { step: currentField.key, code, source },
                    );
                }
            } catch (error) {
                console.error('QR sequence check failed:', error);
                result = null;
            } finally {
                this.isChecking = false;
            }

            if (
                useReplay &&
                (result?.failure === 'transient' ||
                    result?.failure === 'session_expired' ||
                    result?.failure === 'unauthorized' ||
                    result?.inFlight)
            ) {
                return this.holdLiveFailure(currentField, code, source, {
                    scanId,
                    queuedAt: scannedAt,
                    failure: result.failure,
                    action: method === 'finishStep' ? 'finish' : null,
                });
            }

            return this.settleServerResult(currentField, code, source, result, { keepStep, quiet, method });
        },

        settleServerResult(
            currentField,
            code,
            source,
            result,
            { keepStep = false, quiet = false, rejectedCodes = [], replayed = false, method = 'handleStepScan' } = {},
        ) {
            const { scanFailedMessage } = this.options;

            if (result === null || typeof result !== 'object' || typeof result.passes !== 'boolean') {
                result = {
                    passes: false,
                    step: currentField.key,
                    next_step: currentField.key,
                    message: scanFailedMessage,
                    values: { ...this.results },
                    accepted_steps: [],
                };
            }

            const hasBatchSteps = Array.isArray(result.accepted_steps);
            const stepCode = result.code ?? code;
            const acceptedSteps = hasBatchSteps
                ? result.accepted_steps
                : result.passes && result.step && !result.finished && stepCode !== ''
                  ? [{ step: result.step, code: stepCode, skipped: result.skipped || [] }]
                  : [];

            const completedValues = {
                ...this.results,
                ...(result.reset ? {} : normalizeValues(result.values)),
            };
            if (!hasBatchSteps) {
                (result.skipped || []).forEach((key) => delete completedValues[key]);
            }

            for (const entry of acceptedSteps) {
                (entry.skipped || []).forEach((key) => delete completedValues[key]);
                if (entry.step) {
                    const previous = completedValues[entry.step];
                    completedValues[entry.step] = this.isRepeating(entry.step)
                        ? [...(Array.isArray(previous) ? previous : []), entry.code]
                        : entry.code;
                }
            }

            this.results = normalizeValues(result.values);
            this.confirmedResults = normalizeValues(result.values);

            if (result.passes) {
                if (result.reset) {
                    this.finishedRepeatSteps = {};
                    this.skippedOptionalSteps = {};
                } else {
                    const targetStep = result.step ?? currentField.key;

                    if (this.skippedOptionalSteps[targetStep]) {
                        const nextSkipped = { ...this.skippedOptionalSteps };
                        delete nextSkipped[targetStep];
                        this.skippedOptionalSteps = nextSkipped;
                    }

                    if (method === 'removeStepCode' || method === 'clearStep') {
                        delete this.finishedRepeatSteps[targetStep];
                    } else if (
                        result.finished ||
                        (this.isRepeating(targetStep) && result.next_step !== targetStep && this.isFilled(targetStep))
                    ) {
                        this.finishedRepeatSteps[targetStep] = true;
                    }
                }
            }

            if (result.completed || result.reset) {
                this.applyDeferredFields();
            }

            // A rejected typed correction stays visible so the operator can fix it.
            if (!result.passes && keepStep && code !== '') {
                this.results[currentField.key] = code;
            }

            const nextIndex = this.indexOfStep(result.next_step);
            if (nextIndex >= 0 && !keepStep) {
                this.currentFieldIndex = nextIndex;
            }

            this.applyPendingOptions();

            if (!quiet) {
                if (source === 'camera') {
                    acceptedSteps.forEach((entry) => entry.code && capturedInView.add(entry.code));
                    if (result.passes && result.finished && (result.code ?? code)) {
                        capturedInView.add(result.code ?? code);
                    }
                }

                for (const entry of acceptedSteps) {
                    window.dispatchEvent(
                        new CustomEvent('qr-sequence-step', {
                            detail: {
                                field: entry.step,
                                value: entry.code,
                                index: this.indexOfStep(entry.step),
                                skipped: entry.skipped || [],
                                source,
                                ...(replayed ? { replayed: true } : {}),
                            },
                        }),
                    );
                }
            }

            if (!result.passes) {
                if (rejectedCodes.length > 0) {
                    const timestamp = Date.now();
                    rejectedCodes.forEach((item) =>
                        rejectedFrameCodes.set(`${currentField.key}\u0000${item}`, timestamp),
                    );
                }

                return this.applyServerRejection(currentField, code, source, result, { replayed });
            }

            this.stepError = null;
            if (result.deferred_completion) {
                this.deferredCompletionPending = true;
            }

            if (replayed && this.offlineQueue) {
                if (result.completed) {
                    this.deferredCompletionPending = false;
                    this.pendingCompletion = {
                        results: completedValues,
                        submitted: result.submitted ?? null,
                        reset: Boolean(result.reset),
                    };
                    this.isCompleted = false;
                }

                return result;
            }

            this.isCompleted = Boolean(result.completed && !result.reset);

            // Remove and Clear only resync state: no feedback, no step events.
            if (quiet) {
                return result;
            }

            if (source !== 'manual') {
                this.emitFeedback();
            }

            if (hasBatchSteps && acceptedSteps.length > 0) {
                const totalCount = countCapturedCodes(
                    result.completed && result.reset ? completedValues : this.results,
                );
                this.announceBatchAccepted(acceptedSteps, Boolean(result.completed), totalCount);
            } else {
                this.announceAccepted(
                    result.finished ? null : (result.step ?? null),
                    result.code ?? code,
                    Boolean(result.completed),
                );
            }

            if (result.completed) {
                if (!result.reset) {
                    this.stopScanner();
                }

                window.dispatchEvent(
                    new CustomEvent('qr-sequence-completed', {
                        detail: { results: completedValues, submitted: result.submitted ?? null },
                    }),
                );
            }

            return result;
        },

        /**
         * Sync a manually typed or corrected step value to form state.
         */
        syncEditedValue(fieldKey) {
            const trimmed = ((this.results[fieldKey] || '') + '').trim();

            if (this.offlineQueue) {
                if (this.haltedScan) {
                    this.results = { ...this.confirmedResults };

                    if (this.haltedScan.step === fieldKey && trimmed) {
                        return this.replaceHaltedScan(trimmed, 'manual');
                    }

                    this.syncQueueCursor();

                    return;
                }

                if (this.isOnline === false || this.offlineQueue.size() > 0) {
                    this.results = { ...this.confirmedResults };

                    if (trimmed) {
                        this.manualStepSelection = true;
                        const field = this.fields[this.indexOfStep(fieldKey)] ?? { key: fieldKey };

                        return this.queueStepScan(field, trimmed, 'manual');
                    }

                    return;
                }
            }

            // Typed corrections go through the same server checks as scans.
            if (trimmed && this.canReachServer()) {
                const field = this.fields[this.indexOfStep(fieldKey)] ?? { key: fieldKey };
                this.results[fieldKey] = trimmed;

                return this.processServerScan(field, trimmed, 'manual', { keepStep: true });
            }

            if (!trimmed) {
                delete this.results[fieldKey];
                delete this.confirmedResults[fieldKey];
            } else {
                this.results[fieldKey] = trimmed;
                this.confirmedResults[fieldKey] = trimmed;
            }

            if (this.$wire) {
                this.$wire.set(this.statePathFor(fieldKey), trimmed);

                if (this.options.componentStatePath) {
                    this.$wire.set(this.options.componentStatePath, { ...this.results });
                }
            }

            window.dispatchEvent(
                new CustomEvent('qr-sequence-edited', {
                    detail: {
                        field: fieldKey,
                        value: trimmed,
                    },
                }),
            );
        },

        resetSequence() {
            deduper.reset();
            inViewTracker.clear();
            capturedInView.clear();
            this.currentFieldIndex = 0;
            this.results = {};
            this.confirmedResults = {};
            this.pendingCompletion = null;
            this.deferredCompletionPending = false;
            this.manualStepSelection = false;
            this.finishedRepeatSteps = {};
            this.skippedOptionalSteps = {};
            this.stepError = null;
            this.applyDeferredFields();
        },

        applyServerRejection(currentField, code, source, result, { replayed = false } = {}) {
            this.stepError = result.message || this.options.scanFailedMessage;
            if (!replayed) {
                this.rejectionReasons = rememberRejection(this.rejectionReasons, this.stepError);
                this.announceScan(this.options, {
                    code,
                    accepted: false,
                    reason: this.stepError,
                    field: result.step || currentField.key || null,
                    fallback: formatMessage(this.options.rejectedAnnouncement, { reason: this.stepError }),
                });
            }

            const extra = replayed ? { replayed: true } : {};

            if (result.invalid_step) {
                window.dispatchEvent(
                    new CustomEvent('qr-sequence-invalid', {
                        detail: {
                            field: result.invalid_step,
                            message: this.stepError,
                            values: { ...(result.values || {}) },
                            ...extra,
                        },
                    }),
                );
            } else {
                window.dispatchEvent(
                    new CustomEvent('qr-sequence-rejected', {
                        detail: {
                            field: result.step ?? currentField.key,
                            value: code,
                            message: this.stepError,
                            source,
                            ...extra,
                        },
                    }),
                );
            }

            return result;
        },

        setUpOfflineQueue() {
            const { serverCheck, componentKey, scanFailedMessage } = this.options;

            const queue =
                this.offlineMode === 'queue' && serverCheck && componentKey && this.$wire
                    ? createScanQueue({
                          options: this.options,
                          wire: this.$wire,
                          componentKey,
                          scanFailedMessage,
                          haltOnFailure: true,
                          send: (entry) => this.sendSequenceEntry(entry),
                          single: () => false,
                          ...this.queueHandlers(),
                          onSending: (entry) => {
                              this.queueSyncing = true;
                              this.sendingScanId = entry?.id ?? null;
                          },
                          onHalted: (entry, result) => this.handleSequenceHalted(entry, result),
                          onSettled: (entry, result) => this.settleQueuedStep(entry, result),
                          onIdle: () => this.handleSequenceQueueIdle(),
                      })
                    : null;

            if (queue) {
                this.attachQueue(queue);
                this.syncQueueCursor();
            } else {
                this.refreshQueueView();
            }
        },

        tearDownOfflineQueue() {
            this.detachQueue();
        },

        queueMessageSource() {
            return this.options;
        },

        queueFieldName() {
            return this.options.componentStatePath || this.options.componentKey || null;
        },

        queueSingle() {
            return false;
        },

        queueFeedbackSettings() {
            return this.options;
        },

        queueResumed() {
            if (this.deferredCompletionPending && this.queuedCount === 0 && !this.haltedScan) {
                this.deferredCompletionPending = false;
                this.finishDeferredSequence();
            }
        },

        pendingForStep(key) {
            return this.heldScans.find((scan) => scan.step === key && scan.status !== 'halted') ?? null;
        },

        pendingItemScansForStep(key) {
            return this.heldScans.filter(
                (scan) => scan.step === key && scan.status !== 'halted' && scan.action !== 'finish' && !scan.isFinish,
            );
        },

        pendingFinishForStep(key) {
            return (
                this.heldScans.find(
                    (scan) =>
                        scan.step === key && scan.status !== 'halted' && (scan.action === 'finish' || scan.isFinish),
                ) ?? null
            );
        },

        removePendingScan(key, scanId) {
            if (!this.offlineQueue || scanId === this.sendingScanId) return;

            const entry = this.heldScans.find(
                (scan) => scan.id === scanId && scan.step === key && scan.status !== 'halted',
            );
            if (!entry) return;

            capturedInView.clear();
            this.offlineQueue.queue.remove(scanId);

            const field = this.queueFieldName();
            window.dispatchEvent(
                new CustomEvent('qr-scan-queue-dropped', {
                    detail: { value: entry.code, field, source: entry.source, scanId: entry.id, reason: 'removed' },
                }),
            );

            const options = this.stepOptions(key);
            if (options?.repeating && !options.advance) {
                this.refreshQueueView();
                const minRequired = options.optional ? 0 : (options.repeat ?? 1);
                const orphanFinish = this.repeatLocalCount(key) < minRequired ? this.pendingFinishForStep(key) : null;

                if (orphanFinish && orphanFinish.id !== this.sendingScanId) {
                    this.offlineQueue.queue.remove(orphanFinish.id);
                    window.dispatchEvent(
                        new CustomEvent('qr-scan-queue-dropped', {
                            detail: {
                                value: orphanFinish.code,
                                field,
                                source: orphanFinish.source,
                                scanId: orphanFinish.id,
                                reason: 'superseded',
                            },
                        }),
                    );
                }
            }

            this.stepError = null;
            this.refreshQueueView();
            this.syncQueueCursor();
        },

        haltedForStep(key) {
            return this.haltedScan && this.haltedScan.step === key ? this.haltedScan : null;
        },

        haltedStepLabel() {
            const key = this.haltedScan?.step;

            return key ? this.fields[this.indexOfStep(key)]?.label || key : '';
        },

        hasFocusWithin() {
            const root = this.sequenceRoot ?? this.$root ?? this.$el;

            return typeof document !== 'undefined' && Boolean(root?.contains?.(document.activeElement));
        },

        hasFocusedTargetStep() {
            const root = this.sequenceRoot ?? this.$root ?? this.$el;
            const active = typeof document !== 'undefined' ? document.activeElement : null;
            const targetKey = this.haltedScan?.step || this.getCurrentField()?.key || null;

            return Boolean(
                targetKey &&
                active &&
                active.tagName === 'INPUT' &&
                active.getAttribute('data-qr-step') === targetKey &&
                root?.contains?.(active),
            );
        },

        focusCurrentStepInput({ fallbackToRoot = false } = {}) {
            const root = this.sequenceRoot ?? this.$root ?? this.$el;
            const targetKey = this.haltedScan?.step || this.getCurrentField()?.key || null;

            if (targetKey && (!this.offlineQueue || !this.allStepsCovered() || this.haltedScan?.step === targetKey)) {
                const input = Array.from(root?.querySelectorAll?.('[data-qr-step]') ?? []).find(
                    (element) => element.getAttribute('data-qr-step') === targetKey,
                );

                if (input && typeof input.focus === 'function') {
                    input.focus({ preventScroll: true });

                    return true;
                }
            }

            if (fallbackToRoot && typeof root?.focus === 'function') {
                root.focus({ preventScroll: true });

                return true;
            }

            return false;
        },

        preserveStepFocus(callback, { fallbackToRoot = true } = {}) {
            const hadFocus = this.hasFocusWithin();
            const result = callback();

            if (hadFocus && !this.isCompleted) {
                const apply = () => {
                    if (this.isCompleted || this.hasFocusedTargetStep()) {
                        return;
                    }

                    const active = typeof document !== 'undefined' ? document.activeElement : null;
                    const movedOutside = active && active !== document.body && !this.hasFocusWithin();

                    if (movedOutside) {
                        return;
                    }

                    this.focusCurrentStepInput({ fallbackToRoot });
                };

                this.$nextTick(() => {
                    apply();

                    if (typeof queueMicrotask === 'function') {
                        queueMicrotask(() => {
                            if (!this.isCompleted && !this.hasFocusWithin()) {
                                apply();
                            }
                        });
                    }
                });
            }

            return result;
        },

        hasQueuedOrConfirmed(key) {
            const options = this.stepOptions(key);

            if (this.skippedOptionalSteps[key]) {
                return true;
            }

            if (options?.repeating) {
                if (options.repeat == null) {
                    return Boolean(this.pendingFinishForStep(key)) || Boolean(this.finishedRepeatSteps[key]);
                }

                const limit = options.repeat;
                if (this.repeatLocalCount(key) < limit) return false;
                if (options.advance) return true;

                return Boolean(this.pendingFinishForStep(key)) || Boolean(this.finishedRepeatSteps[key]);
            }

            return this.isFilled(key) || this.heldScans.some((scan) => scan.step === key);
        },

        allRequiredCoveredOffline() {
            return this.fields.every(({ key }) => {
                if (!this.isActive(key)) return true;
                if (this.stepOptions(key)?.optional) return true;

                return this.hasQueuedOrConfirmed(key);
            });
        },

        clearSkippedOptional(key) {
            if (!this.skippedOptionalSteps[key]) return;

            const next = { ...this.skippedOptionalSteps };
            delete next[key];
            this.skippedOptionalSteps = next;
        },

        skipOptionalStep(key) {
            return this.preserveStepFocus(
                () => {
                    const options = this.stepOptions(key);
                    if (!this.offlineQueue || !options?.optional || this.haltedScan) return;
                    if (this.isFilled(key) || this.pendingForStep(key)) return;
                    if (options.repeating && this.repeatLocalCount(key) > 0) return;

                    this.skippedOptionalSteps = { ...this.skippedOptionalSteps, [key]: true };
                    this.manualStepSelection = false;
                    this.stepError = null;
                    this.syncQueueCursor();

                    if (this.allStepsCovered() && this.allRequiredCoveredOffline()) {
                        if (this.isScanning) {
                            this.stopScanner();
                        }

                        if (this.queuedCount === 0 && this.isOnline !== false && this.canReachServer()) {
                            return this.finishDeferredSequence();
                        }

                        this.deferredCompletionPending = true;
                    }
                },
                { fallbackToRoot: true },
            );
        },

        nextQueueableIndex() {
            return this.fields.findIndex(({ key }) => this.isActive(key) && !this.hasQueuedOrConfirmed(key));
        },

        allStepsCovered() {
            return this.fields.length > 0 && this.nextQueueableIndex() < 0;
        },

        syncQueueCursor() {
            if (this.haltedScan) {
                const haltedIndex = this.indexOfStep(this.haltedScan.step);
                if (haltedIndex >= 0) this.currentFieldIndex = haltedIndex;
                this.stepError = this.haltedScan.failure?.message || this.options.scanFailedMessage;
                this.isCompleted = false;

                return;
            }

            const nextIndex = this.nextQueueableIndex();
            if (nextIndex >= 0) {
                this.currentFieldIndex = nextIndex;
            } else if (this.queuedCount === 0) {
                this.currentFieldIndex = this.firstEmptyActiveIndex();
            }
        },

        sendSequenceEntry(entry) {
            const { componentKey, scanFailedMessage } = this.options;

            if (Array.isArray(entry.codes)) {
                return requestSequenceCheck(this.$wire, {
                    componentKey,
                    method: 'handleFrameScans',
                    args: { step: entry.step, codes: entry.codes, source: entry.source },
                    scanId: entry.id,
                    queuedAt: entry.queuedAt ?? null,
                    scanFailedMessage,
                });
            }

            const pending = this.offlineQueue?.queue.pending() ?? [];
            const hasMorePending = pending.filter((candidate) => candidate.id !== entry.id).length > 0;

            if (entry.action === 'finish') {
                return requestSequenceCheck(this.$wire, {
                    componentKey,
                    method: 'finishStep',
                    args: {
                        step: entry.step,
                        ...(hasMorePending ? { deferCompletion: true } : {}),
                    },
                    scanId: entry.id,
                    queuedAt: entry.queuedAt ?? null,
                    scanFailedMessage,
                });
            }

            return requestSequenceCheck(this.$wire, {
                componentKey,
                method: 'handleStepScan',
                args: {
                    step: entry.step,
                    code: entry.code,
                    source: entry.source,
                    ...(hasMorePending ? { deferCompletion: true } : {}),
                },
                scanId: entry.id,
                queuedAt: entry.queuedAt ?? null,
                scanFailedMessage,
            });
        },

        holdLiveFailure(currentField, code, source, { scanId, queuedAt, failure, codes = null, action = null }) {
            this.results = { ...this.confirmedResults };
            const paused = failure === 'session_expired' || failure === 'unauthorized';

            const queued = this.queueStepScan(currentField, code, source, {
                failed: true,
                kick: !paused,
                silent: paused,
                scanId,
                queuedAt,
                codes,
                action,
            });

            if (paused) {
                this.queuePausedBy(failure);
            }

            return queued;
        },

        evaluateRepeatQueueInput(field, trimmed, { failed = false } = {}) {
            if (failed || !this.isRepeating(field.key)) {
                return { ok: true, isFinish: false };
            }

            const options = this.stepOptions(field.key);
            const limit = options?.repeat ?? null;
            const needed = limit ?? 1;
            const finishCode = options?.finishCode ?? null;
            const count = this.repeatLocalCount(field.key);
            const allowsEmpty = Boolean(options?.optional) && count === 0;

            if (finishCode && trimmed === finishCode) {
                if (count < needed && !allowsEmpty) {
                    return {
                        ok: false,
                        message: formatMessage(this.options.repeatNeedsCodesMessage, { count: needed }),
                    };
                }

                return { ok: true, isFinish: true };
            }

            if (limit !== null && count >= limit) {
                return {
                    ok: false,
                    message: formatMessage(this.options.repeatFullMessage, { count: limit }),
                };
            }

            return { ok: true, isFinish: false };
        },

        queueFinishStep(field) {
            return this.preserveStepFocus(() => {
                this.results = { ...this.confirmedResults };
                const options = this.stepOptions(field.key);
                const limit = options?.repeat ?? null;
                const needed = limit ?? 1;
                const count = this.repeatLocalCount(field.key);
                const allowsEmpty = Boolean(options?.optional) && count === 0;

                if (count < needed && !allowsEmpty) {
                    const message = formatMessage(this.options.repeatNeedsCodesMessage, { count: needed });
                    this.rejectOffline(field, '', message);

                    return { passes: false, code: '', source: 'manual', step: field.key, message };
                }

                if (this.pendingFinishForStep(field.key)) {
                    this.syncQueueCursor();

                    return { passes: false, queued: true, code: '', source: 'manual' };
                }

                const held = this.holdForQueue(
                    {
                        id: newScanId(),
                        step: field.key,
                        code: '',
                        source: 'manual',
                        action: 'finish',
                    },
                    { silent: true },
                );

                if (!held.ok) {
                    this.rejectOffline(field, '', this.offlineQueue.fullMessage);

                    return {
                        passes: false,
                        code: '',
                        source: 'manual',
                        step: field.key,
                        message: this.offlineQueue.fullMessage,
                    };
                }

                this.clearSkippedOptional(field.key);
                this.queueHeldFeedback();
                this.manualStepSelection = false;
                this.stepError = null;
                this.syncQueueCursor();

                if (this.allStepsCovered() && this.isScanning) {
                    this.stopScanner();
                }

                return { passes: false, queued: true, code: '', source: 'manual', scanId: held.entry.id };
            });
        },

        queueStepScan(
            currentField,
            trimmed,
            source,
            {
                failed = false,
                kick = true,
                silent = false,
                scanId = null,
                queuedAt = null,
                codes = null,
                action = null,
            } = {},
        ) {
            return this.preserveStepFocus(() => {
                this.results = { ...this.confirmedResults };
                const repeating = this.isRepeating(currentField.key);
                const repeatDecision = this.evaluateRepeatQueueInput(currentField, trimmed, { failed });

                if (!repeatDecision.ok) {
                    this.rejectOffline(currentField, trimmed, repeatDecision.message);

                    return {
                        passes: false,
                        code: trimmed,
                        source,
                        step: currentField.key,
                        message: repeatDecision.message,
                    };
                }

                if (!failed && this.manualStepSelection && !repeating) {
                    const replaced = this.offlineQueue.queue.replacePendingStep(
                        currentField.key,
                        { id: scanId ?? newScanId(), code: trimmed, source, queuedAt },
                        { excludeId: this.sendingScanId },
                    );

                    if (replaced) {
                        const field = this.queueFieldName();
                        window.dispatchEvent(
                            new CustomEvent('qr-scan-queue-dropped', {
                                detail: {
                                    value: replaced.replaced.code,
                                    field,
                                    source: replaced.replaced.source,
                                    scanId: replaced.replaced.id,
                                    reason: 'superseded',
                                },
                            }),
                        );
                        window.dispatchEvent(
                            new CustomEvent('qr-scan-queued', {
                                detail: {
                                    value: trimmed,
                                    field,
                                    source,
                                    scanId: replaced.entry.id,
                                    queued: this.queuedCount,
                                    mode: this.options?.mode,
                                },
                            }),
                        );
                        this.manualStepSelection = false;
                        this.stepError = null;
                        this.refreshQueueView();
                        this.syncQueueCursor();

                        if (!silent) {
                            this.queueHeldFeedback();
                            this.queueAnnounce(this.queueText('queueHeldAnnouncement', { code: trimmed }));
                        }

                        return { passes: false, queued: true, code: trimmed, source, scanId: replaced.entry.id };
                    }
                }

                if (!failed && (!this.manualStepSelection || repeating) && this.allStepsCovered()) {
                    return { passes: false, ignored: true };
                }

                const id = scanId ?? newScanId();
                const held = this.holdForQueue(
                    {
                        id,
                        step: currentField.key,
                        code: trimmed,
                        source,
                        queuedAt,
                        ...(Array.isArray(codes) ? { codes } : {}),
                        ...(action ? { action } : {}),
                        ...(repeatDecision.isFinish ? { isFinish: true } : {}),
                    },
                    { failed, kick, silent },
                );

                if (!held.ok) {
                    if (!silent) {
                        this.rejectOffline(currentField, trimmed, this.offlineQueue.fullMessage);
                    }

                    return {
                        passes: false,
                        code: trimmed,
                        source,
                        step: currentField.key,
                        message: this.offlineQueue.fullMessage,
                    };
                }

                this.clearSkippedOptional(currentField.key);
                if (this.stepOptions(currentField.key)?.optional) {
                    this.deferredCompletionPending = false;
                }
                this.manualStepSelection = false;
                this.stepError = null;
                this.syncQueueCursor();

                if (!failed && this.allStepsCovered() && this.isScanning) {
                    this.stopScanner();
                }

                return { passes: false, queued: true, code: trimmed, source, scanId: held.entry.id };
            });
        },

        queueFrameScans(candidates, source) {
            let queuedAny = false;
            let lastCode = '';

            for (const code of candidates) {
                const index = this.nextQueueableIndex();
                if (index < 0) break;

                const field = this.fields[index];
                const repeatDecision = this.evaluateRepeatQueueInput(field, code);
                if (!repeatDecision.ok) {
                    continue;
                }

                const held = this.holdForQueue(
                    {
                        id: newScanId(),
                        step: field.key,
                        code,
                        source,
                        ...(repeatDecision.isFinish ? { isFinish: true } : {}),
                    },
                    { kick: false, silent: true },
                );

                if (!held.ok) {
                    this.rejectOffline(field, code, this.offlineQueue.fullMessage);
                    break;
                }

                if (source === 'camera') {
                    capturedInView.add(code);
                }

                queuedAny = true;
                lastCode = code;
                this.syncQueueCursor();
            }

            if (!queuedAny) return;

            this.stepError = null;
            this.queueHeldFeedback();
            this.queueAnnounce(this.queueText('queueHeldAnnouncement', { code: lastCode }));

            if (this.allStepsCovered() && this.isScanning) {
                this.stopScanner();
            }

            if (this.isOnline !== false && !this.queuePaused) {
                this.offlineQueue.kick();
            }
        },

        replaceHaltedScan(code, source) {
            return this.preserveStepFocus(
                () => {
                    this.results = { ...this.confirmedResults };

                    const entry = this.haltedScan;
                    if (!this.offlineQueue || !entry) return null;

                    const newId = newScanId();
                    const queuedAt = new Date().toISOString();
                    const finishCode = this.stepOptions(entry.step)?.finishCode ?? null;
                    const updated = this.offlineQueue.queue.resumeHalted(entry.id, {
                        id: newId,
                        code,
                        source,
                        queuedAt,
                        enqueuedAt: Date.now(),
                        action: null,
                        isFinish: Boolean(finishCode && code === finishCode),
                    });

                    if (!updated) return null;

                    this.stepError = null;
                    this.manualStepSelection = false;
                    this.refreshQueueView();
                    this.syncQueueCursor();

                    if (this.isOnline === false) {
                        this.queueHeldFeedback();
                        this.queueAnnounce(this.queueText('queueHeldAnnouncement', { code }));
                    } else {
                        this.offlineQueue.kick({ force: true });
                    }

                    return { passes: false, queued: true, code, source, scanId: newId };
                },
                { fallbackToRoot: true },
            );
        },

        retryHaltedStep(key) {
            this.preserveStepFocus(
                () => {
                    if (!this.offlineQueue || !this.haltedScan || this.haltedScan.step !== key) return;

                    const preserveId = shouldPreserveRetryId(this.haltedScan.failure?.reason);
                    const updated = this.offlineQueue.queue.resumeHalted(this.haltedScan.id, {
                        id: preserveId ? this.haltedScan.id : newScanId(),
                        ...(preserveId && this.haltedScan.failure?.reason === 'error'
                            ? {}
                            : { queuedAt: new Date().toISOString() }),
                        enqueuedAt: Date.now(),
                    });

                    if (!updated) return;

                    this.stepError = null;
                    this.manualStepSelection = false;
                    this.refreshQueueView();
                    this.syncQueueCursor();
                    this.offlineQueue.kick({ force: true });
                },
                { fallbackToRoot: true },
            );
        },

        skipHaltedStep(key) {
            this.preserveStepFocus(
                () => {
                    if (!this.offlineQueue || !this.haltedScan || this.haltedScan.step !== key) return;

                    const entry = this.haltedScan;
                    this.offlineQueue.queue.remove(entry.id);
                    window.dispatchEvent(
                        new CustomEvent('qr-scan-queue-dropped', {
                            detail: {
                                value: entry.code,
                                field: this.queueFieldName(),
                                source: entry.source,
                                scanId: entry.id,
                                reason: 'skipped',
                            },
                        }),
                    );

                    this.stepError = null;
                    this.manualStepSelection = false;
                    this.refreshQueueView();
                    this.syncQueueCursor();

                    if (this.queuedCount > 0) {
                        if (this.isOnline !== false && !this.queuePaused) {
                            this.offlineQueue.kick({ force: true });
                        }
                    } else {
                        if (this.stepOptions(key)?.optional && this.allRequiredCoveredOffline()) {
                            this.skippedOptionalSteps = { ...this.skippedOptionalSteps, [key]: true };
                            this.deferredCompletionPending = true;
                        }
                        this.handleSequenceQueueIdle();
                    }
                },
                { fallbackToRoot: true },
            );
        },

        discardHaltedStep(key) {
            this.preserveStepFocus(() => {
                if (!this.offlineQueue || !this.haltedScan || this.haltedScan.step !== key) return;

                const entry = this.haltedScan;
                const dropped = this.offlineQueue.queue.discardFrom(entry.id);
                const field = this.queueFieldName();

                dropped.forEach((item) => {
                    window.dispatchEvent(
                        new CustomEvent('qr-scan-queue-dropped', {
                            detail: {
                                value: item.code,
                                field,
                                source: item.source,
                                scanId: item.id,
                                reason: 'discarded',
                            },
                        }),
                    );
                });

                this.pendingCompletion = null;
                this.deferredCompletionPending = false;
                this.skippedOptionalSteps = {};
                this.stepError = null;
                this.manualStepSelection = false;
                this.queueDone = 0;
                this.queueApplied = 0;
                this.queueFailedRun = 0;
                this.refreshQueueView();
                this.currentFieldIndex = this.firstEmptyActiveIndex();
            });
        },

        handleSequenceHalted(entry, result) {
            this.preserveStepFocus(() => {
                this.sendingScanId = null;
                this.refreshQueueView();

                if (result?.checked === true && result.values && typeof result.values === 'object') {
                    this.results = normalizeValues(result.values);
                    this.confirmedResults = normalizeValues(result.values);
                }

                const field = this.fields[this.indexOfStep(entry.step)] ?? { key: entry.step };
                this.applyServerRejection(
                    field,
                    entry.code,
                    entry.source,
                    {
                        ...result,
                        step: result?.step ?? entry.step,
                        message: result?.message || this.options.scanFailedMessage,
                    },
                    { replayed: true },
                );

                const idx = this.indexOfStep(entry.step);
                if (idx >= 0) this.currentFieldIndex = idx;
                this.isCompleted = false;

                this.queueAnnounce(
                    this.queueText('queueHaltedAnnouncement', {
                        step: this.haltedStepLabel() || entry.step || '',
                        reason: this.stepError,
                    }),
                );
            });
        },

        settleQueuedStep(entry, result) {
            this.sendingScanId = null;
            this.refreshQueueView();

            if (result.expired) {
                this.pendingCompletion = null;
                this.deferredCompletionPending = false;
                this.queueSettled(entry, result);

                return;
            }

            const field = this.fields[this.indexOfStep(entry.step)] ?? { key: entry.step };

            if (!result.halted && result.passes === true) {
                this.settleServerResult(field, entry.code, entry.source, result, { replayed: true });
            }

            window.dispatchEvent(
                new CustomEvent('qr-scan-replayed', {
                    detail: {
                        value: result.code ?? entry.code,
                        field: this.queueFieldName(),
                        step: entry.step,
                        source: entry.source,
                        scanId: entry.id,
                        queuedAt: entry.queuedAt,
                        passes: result.passes === true,
                        duplicate: result.duplicate === true,
                        message: result.message ?? null,
                        queued: this.queuedCount,
                    },
                }),
            );

            this.queueSettled(entry, result);
        },

        handleSequenceQueueIdle() {
            this.preserveStepFocus(() => {
                this.sendingScanId = null;
                this.queueIdle();

                if (this.queuedCount > 0 || this.queuePaused || this.haltedScan) {
                    this.syncQueueCursor();

                    return;
                }

                if (this.pendingCompletion) {
                    const completion = this.pendingCompletion;
                    this.pendingCompletion = null;
                    this.isCompleted = Boolean(!completion.reset);

                    if (!completion.reset) {
                        this.stopScanner();
                    }

                    window.dispatchEvent(
                        new CustomEvent('qr-sequence-completed', {
                            detail: { results: completion.results, submitted: completion.submitted, replayed: true },
                        }),
                    );

                    return;
                }

                if (this.deferredCompletionPending) {
                    if (this.isOnline === false) {
                        this.syncQueueCursor();

                        return;
                    }

                    this.deferredCompletionPending = false;
                    this.finishDeferredSequence();

                    return;
                }

                this.syncQueueCursor();
            });
        },

        async finishDeferredSequence() {
            const { componentKey, scanFailedMessage } = this.options;
            const lastField = this.fields[this.fields.length - 1] ?? { key: 'sequence' };

            const result = await requestSequenceCheck(this.$wire, {
                componentKey,
                method: 'completeQueuedSequence',
                args: {},
                scanId: newScanId(),
                scanFailedMessage,
            });

            if (result.failure === 'transient') {
                this.deferredCompletionPending = true;

                return result;
            }

            if (result.failure === 'session_expired' || result.failure === 'unauthorized') {
                this.deferredCompletionPending = true;
                this.queuePausedBy(result.failure);

                return result;
            }

            this.settleServerResult(lastField, '', 'manual', result, { replayed: true });

            if (this.pendingCompletion) {
                const completion = this.pendingCompletion;
                this.pendingCompletion = null;
                this.isCompleted = Boolean(!completion.reset);

                if (!completion.reset) {
                    this.stopScanner();
                }

                window.dispatchEvent(
                    new CustomEvent('qr-sequence-completed', {
                        detail: { results: completion.results, submitted: completion.submitted, replayed: true },
                    }),
                );
            }

            return result;
        },

        canReachServer() {
            return Boolean(this.options.serverCheck && this.options.componentKey && this.$wire);
        },
    };
}
