import { formatMessage } from '../camera/announcer.js';
import { newScanId } from '../offline/queue.js';
import { createScanQueue } from '../offline/queue-controller.js';
import { sequenceQueueRecoveryMixin } from './queue-recovery.js';

/**
 * Offline queue, optional-step skip, repeat finish, and halt-recovery controller for QrScanSequence.
 */
export function sequenceQueueMixin({ capturedInView, normalizeValues }) {
    return {
        ...sequenceQueueRecoveryMixin({ normalizeValues }),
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
                this.restoreSequenceQueueMeta();
                this.syncQueueCursor();
            } else {
                this.refreshQueueView();
            }
        },

        sequenceQueueMetaKey() {
            const base = this.offlineQueue?.queue?.key;

            return base ? `${base}:meta` : null;
        },

        persistSequenceQueueMeta() {
            const key = this.sequenceQueueMetaKey();
            const storage = this.offlineQueue?.queue?.storage;
            if (!key || !storage) return;

            const hasSkipped = Object.keys(this.skippedOptionalSteps ?? {}).length > 0;
            const hasDeferred = Boolean(this.deferredCompletionPending);

            try {
                if (!hasSkipped && !hasDeferred) {
                    storage.removeItem(key);

                    return;
                }

                storage.setItem(
                    key,
                    JSON.stringify({
                        skippedOptionalSteps: this.skippedOptionalSteps ?? {},
                        deferredCompletionPending: hasDeferred,
                        ...(hasDeferred && this.deferredCompletionScanId
                            ? { deferredCompletionScanId: this.deferredCompletionScanId }
                            : {}),
                    }),
                );
            } catch {
                // Storage is best effort.
            }
        },

        restoreSequenceQueueMeta() {
            const key = this.sequenceQueueMetaKey();
            const storage = this.offlineQueue?.queue?.storage;
            if (!key || !storage) return;

            try {
                const raw = storage.getItem(key);
                if (!raw) return;

                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed === 'object') {
                    if (parsed.skippedOptionalSteps && typeof parsed.skippedOptionalSteps === 'object') {
                        this.skippedOptionalSteps = { ...parsed.skippedOptionalSteps };
                    }
                    this.deferredCompletionPending = Boolean(parsed.deferredCompletionPending);
                    this.deferredCompletionScanId =
                        this.deferredCompletionPending && typeof parsed.deferredCompletionScanId === 'string'
                            ? parsed.deferredCompletionScanId
                            : null;
                }
            } catch {
                // Ignore corrupt metadata.
            }
        },

        tearDownOfflineQueue() {
            clearTimeout(this.deferredCompletionTimer);
            this.deferredCompletionTimer = null;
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
            this.persistSequenceQueueMeta();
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
                            this.persistSequenceQueueMeta();

                            return this.finishDeferredSequence();
                        }

                        this.deferredCompletionPending = true;
                    }

                    this.persistSequenceQueueMeta();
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
                    this.persistSequenceQueueMeta();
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
    };
}
