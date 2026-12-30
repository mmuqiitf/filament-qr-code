import { sanitizeScannedValue } from '../hardware/qr-hardware-scanner.js';
import { normalizeCode, requestSequenceCheck } from '../hardware/scan-pipeline.js';
import { offlineBlockResult } from '../camera/online-state.js';
import {
    currentCameraRun,
    ensureScannerInstance,
    extractFrameCodes,
    loadCameraDevices,
    persistCameraId,
    refreshCameraControls,
    resolveDecoderModule,
    resolveQrboxFor,
    startCameraFeed,
    stopCameraFeed,
} from '../camera/qr-camera-core.js';

/**
 * Camera lifecycle, decoder staleness, and multi-code frame delivery for QrScanSequence.
 */
export function sequenceCameraMixin({
    storageKey,
    rejectedFrameCodes,
    inViewTracker,
    capturedInView,
    deduper,
    rejectCooldownMs,
    countCapturedCodes,
}) {
    return {
        markDecoderStale() {
            if (this.isScanning) {
                this.decoderIsStale = true;

                return;
            }

            this.html5Qrcode = null;
            this.decoderIsStale = false;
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
            }

            if (currentCameraRun(this) !== run) {
                return;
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
            rejectedFrameCodes.clear();

            if (this.decoderIsStale) {
                this.html5Qrcode = null;
                this.decoderIsStale = false;
            }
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
                return rejectedTime === undefined || now - rejectedTime >= rejectCooldownMs;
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
    };
}
