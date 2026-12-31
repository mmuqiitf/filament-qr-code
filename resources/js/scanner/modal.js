import { FLASH_CLASSES, flashElement } from '../camera/outcome-feedback.js';
import {
    currentCameraRun,
    ensureScannerInstance,
    loadCameraDevices,
    persistCameraId,
    refreshCameraControls,
    resolveDecoderModule,
    resolveQrboxFor,
    startCameraFeed,
    stopCameraFeed,
} from '../camera/qr-camera-core.js';

/**
 * Modal lifecycle, camera start/stop/pause, and image-file upload mixin for QrScanner.
 */
export function scannerModalMixin({ getStorageKey }) {
    return {
        openScannerModal() {
            this.isModalOpen = true;
            this.hasError = false;
            this.errorMessage = '';
            this.$nextTick(() => {
                this.loadCamerasAndStart();
            });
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
                storageKey: getStorageKey(),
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

        async startScan(run = null, { preserveError = false } = {}) {
            if (!this.selectedDeviceId) return;

            run ??= currentCameraRun(this);

            if (this.isScanning) {
                await this.stopScan();
            }

            if (currentCameraRun(this) !== run) {
                return;
            }

            if (!preserveError) {
                this.hasError = false;
                this.errorMessage = '';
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
                persistCameraId(getStorageKey(), this.selectedDeviceId);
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
                    await this.startScan(null, { preserveError: true });
                }

                return;
            }

            for (const code of decodedCodes) {
                if (this.isPaused) {
                    break;
                }

                const result = await this.handleScanResult(code, 'upload');
                if (result?.ignored || (result?.passes === false && !result?.queued)) {
                    break;
                }
            }

            if (this.isPaused) {
                return;
            }

            if (!this.options.keepCameraOpen) {
                if (this.isModalOpen) {
                    this.closeScannerModal();
                }

                return;
            }

            if (resumeCamera && this.isModalOpen) {
                this.pendingFlash = null;
                await this.startScan();
            }
        },
    };
}
