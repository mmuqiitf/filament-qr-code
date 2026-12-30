import { newScanId, shouldPreserveRetryId } from '../offline/queue.js';
import { requestSequenceCheck } from '../hardware/scan-pipeline.js';

/**
 * Queue replay dispatch, halted-step recovery, and deferred completion mixin for QrScanSequence.
 */
export function sequenceQueueRecoveryMixin({ normalizeValues }) {
    return {
        sendSequenceEntry(entry) {
            const { componentKey, scanFailedMessage } = this.options;

            if (Array.isArray(entry.codes)) {
                const pending = this.offlineQueue?.queue.pending() ?? [];
                const hasMorePending = pending.filter((candidate) => candidate.id !== entry.id).length > 0;

                return requestSequenceCheck(this.$wire, {
                    componentKey,
                    method: 'handleFrameScans',
                    args: {
                        step: entry.step,
                        codes: entry.codes,
                        source: entry.source,
                        ...(hasMorePending ? { deferCompletion: true } : {}),
                    },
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
                            this.persistSequenceQueueMeta?.();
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
                this.deferredCompletionScanId = null;
                this.skippedOptionalSteps = {};
                this.persistSequenceQueueMeta?.();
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
                this.deferredCompletionScanId = null;
                this.persistSequenceQueueMeta?.();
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
            if (this.finishingDeferredSequence || (this.offlineQueue?.queue.size() ?? 0) > 0) {
                return undefined;
            }

            this.finishingDeferredSequence = true;
            clearTimeout(this.deferredCompletionTimer);
            this.deferredCompletionTimer = null;

            const { componentKey, scanFailedMessage } = this.options;
            const lastField = this.fields[this.fields.length - 1] ?? { key: 'sequence' };
            const scanId = this.deferredCompletionScanId || newScanId();
            this.deferredCompletionScanId = scanId;
            let result;

            try {
                result = await requestSequenceCheck(this.$wire, {
                    componentKey,
                    method: 'completeQueuedSequence',
                    args: {},
                    scanId,
                    scanFailedMessage,
                });

                if (result.failure === 'transient') {
                    this.deferredCompletionPending = true;
                    this.persistSequenceQueueMeta?.();
                    this.deferredCompletionTimer = setTimeout(() => {
                        this.deferredCompletionTimer = null;
                        if (this.deferredCompletionPending && !this.queuePaused && this.isOnline !== false) {
                            this.finishDeferredSequence();
                        }
                    }, 1500);

                    return result;
                }

                if (result.failure === 'session_expired' || result.failure === 'unauthorized') {
                    this.deferredCompletionPending = true;
                    this.persistSequenceQueueMeta?.();
                    this.queuePausedBy(result.failure);

                    return result;
                }

                this.deferredCompletionPending = false;
                this.deferredCompletionScanId = null;
                this.persistSequenceQueueMeta?.();
                this.settleServerResult(lastField, '', 'manual', result, { replayed: true });
            } finally {
                this.finishingDeferredSequence = false;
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
            }

            return result;
        },

        canReachServer() {
            return Boolean(this.options.serverCheck && this.options.componentKey && this.$wire);
        },
    };
}
