import { qrFeedback } from '../camera/audio-feedback.js';
import { formatMessage } from '../camera/announcer.js';
import { rememberRejection } from '../camera/online-state.js';
import { emitScanFeedback } from '../camera/qr-camera-core.js';
import { requestActionItemCheck, requestScanCheck } from '../hardware/scan-pipeline.js';

/**
 * Item rule evaluation, acceptance/rejection, feedback, and list insertion mixin for QrCollector.
 */
export function collectorChecksMixin({
    wireScanHandler,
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
}) {
    return {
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

        /** The client-only channel: hosts without handleCollectorScan() hear about items here. */
        notifyItemAddedEvent(code, item, extra = {}) {
            if (wireScanHandler) return;

            window.dispatchEvent(
                new CustomEvent('qr-collector-item-added', {
                    detail: quantity ? { code, qty: item.qty, ...extra } : { code, ...extra },
                }),
            );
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
    };
}
