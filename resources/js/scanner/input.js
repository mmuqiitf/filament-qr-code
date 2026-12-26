import { findFieldInput } from '../hardware/field-locator.js';
import { sanitizeScannedValue } from '../hardware/qr-hardware-scanner.js';

/**
 * Typed-input check, wedge hold/replay, focus handoff, and control API mixin for QrScanner.
 */
export function scannerInputMixin() {
    return {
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
    };
}
