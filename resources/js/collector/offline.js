import { qrFeedback } from '../camera/audio-feedback.js';
import { formatMessage } from '../camera/announcer.js';
import { emitScanFeedback } from '../camera/qr-camera-core.js';
import { requestCollectorAccept, requestCollectorNotify } from '../hardware/scan-pipeline.js';
import { createScanQueue } from '../offline/queue-controller.js';

/**
 * Offline queue, direct-send, and replay settlement mixin for QrCollector.
 */
export function collectorOfflineMixin({
    statePath,
    offline,
    hasItemRules,
    wireScanHandler,
    itemAcceptHandler = false,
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
}) {
    return {
        setUpOfflineQueue() {
            if (offline !== 'queue' || !this.$wire || !(hasItemRules || itemAcceptHandler || wireScanHandler)) return;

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

            if (itemAcceptHandler && componentKey) {
                const accepted = await requestCollectorAccept(this.$wire, {
                    componentKey,
                    code: stored,
                    scanId: entry.id,
                    queuedAt: entry.queuedAt ?? null,
                });

                if (!accepted.passes) return accepted;

                return {
                    passes: true,
                    code: stored,
                    source: entry.source,
                    message: null,
                    checked: true,
                    failure: null,
                    duplicate: accepted.duplicate === true,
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
    };
}
