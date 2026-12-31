import { qrFeedback } from '../camera/audio-feedback.js';
import { formatMessage } from '../camera/announcer.js';
import { messagesFrom } from '../messages.js';
import { retryPayloadForFailed } from './queue.js';
import { emitScanFeedback } from '../camera/qr-camera-core.js';
import { registerCloseGuard, registerSubmitGuard } from './submit-guard.js';

const SYNCED_NOTICE_MS = 5000;

/**
 * State and actions behind the offline-queue status partial
 * (components/offline-queue-status): a quiet text line (held, sending, sent,
 * paused), a failed-scans disclosure with Retry and Discard, and the submit guard. Spread
 * into a component that owns `offlineQueue` (scanner-offline-queue.js) and
 * provides `queueMessageSource()`, `queueFieldName()`, `queueSingle()` and
 * `queueFeedbackSettings()`.
 */
export function offlineQueueUiMixin() {
    return {
        offlineQueue: null,
        queuedCount: 0,
        heldScans: [],
        haltedScan: null,
        failedScans: [],
        failedOpen: false,
        queuePaused: null,
        queueSyncing: false,
        queueDone: 0,
        queueApplied: 0,
        queueFailedRun: 0,
        queueSynced: 0,
        queueOnline: true,
        submitNotice: '',
        queueTimer: null,
        stopQueueUi: null,

        queueText(name, replacements = {}) {
            return formatMessage(messagesFrom(this.queueMessageSource())[name], replacements);
        },

        queueAnnounce(message) {
            if (this.queueMessageSource()?.announcements === false) return;

            this.announce?.(message);
        },

        /**
         * Take over a ready queue (scanner-offline-queue.js): bind page events and the submit guard.
         * `guardModalClose`: closing the surrounding modal also waits for held scans (the collect action).
         */
        attachQueue(queue, { guardModalClose = false } = {}) {
            this.offlineQueue = queue;
            this.queueOnline = typeof navigator === 'undefined' ? true : navigator.onLine !== false;

            const onOnline = () => {
                this.queueOnline = true;

                if (!queue.isSuspended?.()) this.resumeQueue();
            };
            const onOffline = () => {
                this.queueOnline = false;
            };
            const onVisible = () => {
                if (document.visibilityState === 'visible' && !queue.isSuspended?.()) this.resumeQueue();
            };
            const onPageShow = (event) => {
                // Back from the back/forward cache: the page may have missed `online`.
                if (event?.persisted && !queue.isSuspended?.()) this.resumeQueue();
            };
            const onStorage = () => this.refreshQueueView();
            const onLeave = (event) => {
                if (queue.volatile && queue.size() > 0) {
                    event.preventDefault();
                    event.returnValue = '';
                }
            };

            window.addEventListener('online', onOnline);
            window.addEventListener('offline', onOffline);
            window.addEventListener('storage', onStorage);
            window.addEventListener('beforeunload', onLeave);
            document.addEventListener('visibilitychange', onVisible);
            window.addEventListener('pageshow', onPageShow);

            const stopGuard = registerSubmitGuard({
                element: this.$root ?? this.$el,
                pending: () => queue.size(),
                mode: queue.submitGuard,
                message: (count) =>
                    this.queueText(
                        queue.submitGuard === 'warn' ? 'queueSubmitWarnMessage' : 'queueSubmitBlockedMessage',
                        { count },
                    ),
                onBlocked: (message) => {
                    // The notice is role=alert, so it speaks for itself. A second
                    // live-region announcement would say the same sentence twice.
                    this.submitNotice = message;
                },
            });

            const stopCloseGuard = guardModalClose
                ? registerCloseGuard({
                      element: this.$root ?? this.$el,
                      pending: () => queue.size(),
                      mode: queue.submitGuard,
                      message: (count) =>
                          this.queueText(
                              queue.submitGuard === 'warn' ? 'queueCloseWarnMessage' : 'queueCloseBlockedMessage',
                              { count },
                          ),
                      onBlocked: (message) => {
                          this.submitNotice = message;
                      },
                  })
                : () => {};

            const modal = (this.$root ?? this.$el)?.closest?.('[data-fi-modal-id]');
            const modalId = modal?.getAttribute('data-fi-modal-id');

            // Scans stored before this page load must not replay into a modal nobody has opened.
            if (guardModalClose && modal && !modal.classList.contains('fi-modal-open')) queue.suspend?.();

            const onModalVisibility = (event) => {
                if (!guardModalClose || !modalId || event.detail?.id !== modalId) return;

                if (event.type === 'open-modal') {
                    queue.resume?.();

                    return;
                }

                queue.suspend?.();
            };

            if (guardModalClose && modalId) {
                window.addEventListener('close-modal-quietly', onModalVisibility, true);
                window.addEventListener('modal-closed', onModalVisibility, true);
                window.addEventListener('open-modal', onModalVisibility, true);
            }

            this.stopQueueUi = () => {
                window.removeEventListener('online', onOnline);
                window.removeEventListener('offline', onOffline);
                window.removeEventListener('storage', onStorage);
                window.removeEventListener('beforeunload', onLeave);
                document.removeEventListener('visibilitychange', onVisible);
                window.removeEventListener('pageshow', onPageShow);
                stopGuard();
                stopCloseGuard();
                window.removeEventListener('close-modal-quietly', onModalVisibility, true);
                window.removeEventListener('modal-closed', onModalVisibility, true);
                window.removeEventListener('open-modal', onModalVisibility, true);
                clearTimeout(this.queueTimer);
            };

            this.refreshQueueView();
        },

        detachQueue() {
            this.stopQueueUi?.();
            this.stopQueueUi = null;
            this.offlineQueue?.stop();
            this.offlineQueue = null;
            this.queueSyncing = false;
            this.queueDone = 0;
            this.queueApplied = 0;
            this.queueFailedRun = 0;
            this.queueSynced = 0;
            clearTimeout(this.queueTimer);
            this.refreshQueueView();
        },

        /** Handlers for createScanQueue(). */
        queueHandlers() {
            return {
                onChange: () => this.refreshQueueView(),
                onSending: () => {
                    this.queueSyncing = true;
                },
                onIdle: () => this.queueIdle(),
                onPaused: (reason) => this.queuePausedBy(reason),
                onHalted: () => this.refreshQueueView(),
            };
        },

        refreshQueueView() {
            const queue = this.offlineQueue?.queue;

            this.heldScans = (queue?.pending() ?? []).map((entry) => ({
                id: entry.id,
                code: entry.code,
                source: entry.source,
                attempts: entry.attempts ?? 0,
                ...(entry.step ? { step: entry.step } : {}),
                ...(entry.action ? { action: entry.action } : {}),
                ...(entry.isFinish ? { isFinish: true } : {}),
                ...(entry.status ? { status: entry.status } : {}),
                ...(entry.failure ? { failure: entry.failure } : {}),
            }));
            this.haltedScan = this.heldScans.find((scan) => scan.status === 'halted') ?? null;
            this.queuedCount = this.heldScans.length;
            this.failedScans = (queue?.failed() ?? []).map((entry) => ({
                id: entry.id,
                code: entry.code,
                source: entry.source,
                ...(entry.step ? { step: entry.step } : {}),
                ...(entry.failure?.reason ? { failureReason: entry.failure.reason } : {}),
                text: this.failureText(entry),
            }));

            if (this.queuedCount === 0) {
                this.submitNotice = '';
                this.queuePaused = null;
            }
        },

        failureText(entry) {
            if (entry.failure?.reason === 'expired') return this.queueText('queueExpiredMessage');

            return entry.failure?.message || this.queueText('scanFailedMessage');
        },

        /** Hold a scan: pending, not applied. Returns what the queue answered. */
        holdForQueue(scan, { failed = false, kick = true, silent = false } = {}) {
            const added = this.offlineQueue.add(scan);

            if (!added.ok) return added;

            if (failed) this.offlineQueue.queue.update(added.entry.id, { attempts: 1 });

            const authPaused = this.queuePaused === 'session_expired' || this.queuePaused === 'unauthorized';

            if (kick && !authPaused) {
                this.queuePaused = null;
            }
            clearTimeout(this.queueTimer);
            this.queueSynced = 0;
            this.refreshQueueView();

            const field = this.queueFieldName();

            added.superseded.forEach((entry) =>
                window.dispatchEvent(
                    new CustomEvent('qr-scan-queue-dropped', {
                        detail: {
                            value: entry.code,
                            field,
                            source: entry.source,
                            scanId: entry.id,
                            reason: 'superseded',
                        },
                    }),
                ),
            );

            window.dispatchEvent(
                new CustomEvent('qr-scan-queued', {
                    detail: {
                        value: scan.code,
                        field,
                        source: scan.source,
                        scanId: added.entry.id,
                        queued: this.queuedCount,
                        mode: this.options?.mode,
                    },
                }),
            );

            if (!silent) {
                this.queueHeldFeedback();
                this.queueAnnounce(this.queueText('queueHeldAnnouncement', { code: scan.code }));
            }

            // A scan that just failed waits out the first backoff; others go now if they can.
            // kick: false keeps the entry pending without a second sender (the live path sends it itself).
            if (!kick || this.directSend || authPaused) return added;

            if (failed) {
                this.offlineQueue.backoff(1);
            } else {
                this.offlineQueue.kick();
            }

            return added;
        },

        /** A softer, lower tone than success and error: the scan is held, not applied. */
        queueHeldFeedback() {
            const {
                sound = true,
                vibrate = true,
                beepFrequency = 880,
                beepDurationMs = 80,
            } = this.queueFeedbackSettings();

            emitScanFeedback(qrFeedback, {
                sound,
                vibrate,
                beepFrequency: Math.max(100, Math.round(beepFrequency * 0.6)),
                beepDurationMs: beepDurationMs * 2,
                vibrateDurationMs: 40,
            });
        },

        /** The queue answered a held scan. Host code applies the result to its field first. */
        queueSettled(entry, result) {
            this.refreshQueueView();

            if (result.expired) {
                this.queueFailedRun++;
                window.dispatchEvent(
                    new CustomEvent('qr-scan-queue-dropped', {
                        detail: {
                            value: entry.code,
                            field: this.queueFieldName(),
                            source: entry.source,
                            scanId: entry.id,
                            reason: 'expired',
                        },
                    }),
                );

                return;
            }

            if (result.halted) {
                return;
            }

            this.queueDone++;
            if (result.passes) {
                this.queueApplied++;
            } else if (result.keep !== true) {
                this.queueFailedRun++;
            }
        },

        queueIdle() {
            this.queueSyncing = false;
            this.refreshQueueView();

            if (
                this.queuedCount > 0 ||
                this.queuePaused ||
                this.haltedScan ||
                (this.queueApplied === 0 && this.queueFailedRun === 0)
            )
                return;

            const applied = this.queueApplied;
            const failed = this.queueFailedRun;

            this.queueAnnounce(
                failed === 0
                    ? this.queueText('queueSentAnnouncement', { count: applied })
                    : applied === 0
                      ? this.queueText('queueFailedTitle', { count: failed })
                      : this.queueText('queueSentFailedAnnouncement', { count: applied, failed }),
            );

            this.queueDone = 0;
            this.queueApplied = 0;
            this.queueFailedRun = 0;

            if (applied > 0) {
                this.queueSynced = applied;
                clearTimeout(this.queueTimer);
                this.queueTimer = setTimeout(() => {
                    this.queueSynced = 0;
                }, SYNCED_NOTICE_MS);
            }
        },

        queuePausedBy(reason) {
            this.queuePaused = reason;
            this.queueSyncing = false;
            this.queueAnnounce(
                this.queueText(
                    reason === 'session_expired' ? 'queueSessionExpiredMessage' : 'queueUnauthorizedMessage',
                ),
            );
            window.dispatchEvent(
                new CustomEvent('qr-scan-queue-paused', {
                    detail: { field: this.queueFieldName(), reason, queued: this.queuedCount },
                }),
            );
        },

        /** Try again now: the Retry button of the paused prompt, `online` and page show. */
        resumeQueue() {
            this.queuePaused = null;
            this.offlineQueue?.kick({ force: true });
            this.queueResumed?.();
        },

        reloadPage() {
            window.location.reload();
        },

        /**
         * Re-enqueue a failed scan: mint a new scanId for confirmed rejections
         * so checks re-run, and preserve the id for ambiguous/ledger failures.
         */
        retryFailed(id) {
            const entry = this.offlineQueue?.queue.failed().find((candidate) => candidate.id === id);

            if (!entry) return;

            const held = this.holdForQueue(retryPayloadForFailed(entry));

            if (!held.ok) {
                this.queueAnnounce(this.offlineQueue.fullMessage);

                return;
            }

            this.offlineQueue.queue.removeFailed(id);
            this.refreshQueueView();
            this.focusAfterQueueAction();
        },

        discardFailed(id) {
            const entry = this.offlineQueue?.queue.failed().find((candidate) => candidate.id === id);

            if (!entry) return;

            this.offlineQueue.queue.remove(id);
            window.dispatchEvent(
                new CustomEvent('qr-scan-queue-dropped', {
                    detail: {
                        value: entry.code,
                        field: this.queueFieldName(),
                        source: entry.source,
                        scanId: entry.id,
                        reason: 'discarded',
                    },
                }),
            );
            this.refreshQueueView();
            if (this.failedScans.length === 0) this.failedOpen = false;
            this.focusAfterQueueAction();
        },

        retryAllFailed() {
            const entries = [...(this.offlineQueue?.queue.failed() ?? [])];

            if (entries.length === 0) return;

            let requeued = 0;

            for (const entry of entries) {
                const held = this.holdForQueue(retryPayloadForFailed(entry), { kick: false, silent: true });

                if (!held.ok) {
                    this.queueAnnounce(this.offlineQueue.fullMessage);
                    break;
                }

                this.offlineQueue.queue.removeFailed(entry.id);
                requeued++;
            }

            this.refreshQueueView();
            if (this.failedScans.length === 0) this.failedOpen = false;

            const authPaused = this.queuePaused === 'session_expired' || this.queuePaused === 'unauthorized';

            if (requeued > 0 && !this.directSend && !authPaused) {
                this.offlineQueue.kick();
            }

            this.focusAfterQueueAction();
        },

        discardAllFailed() {
            const entries = [...(this.offlineQueue?.queue.failed() ?? [])];

            if (entries.length === 0) return;

            const field = this.queueFieldName();

            for (const entry of entries) {
                this.offlineQueue.queue.remove(entry.id);
                window.dispatchEvent(
                    new CustomEvent('qr-scan-queue-dropped', {
                        detail: {
                            value: entry.code,
                            field,
                            source: entry.source,
                            scanId: entry.id,
                            reason: 'discarded',
                        },
                    }),
                );
            }

            this.refreshQueueView();
            this.failedOpen = false;
            this.focusAfterQueueAction();
        },

        toggleFailed() {
            this.failedOpen = !this.failedOpen;
        },

        /** Keep keyboard focus in the field after a row disappears. */
        focusAfterQueueAction() {
            // After Alpine has removed the row: focusing the button that is about to go would drop focus to the page.
            // $root resolves from the clicked button, so read it before that button leaves the DOM.
            const root = this.$root ?? this.$el;

            this.$nextTick(() =>
                setTimeout(() => {
                    const visible = (element) =>
                        element.getClientRects().length > 0 && !element.classList.contains('fi-qr-sr-only');
                    const buttons = [
                        ...(root?.querySelectorAll('[data-qr-part="queue.failed-item"] button') ?? []),
                    ].filter(visible);
                    const focusable = [
                        ...(root?.querySelectorAll('input:not([type="hidden"]):not([type="file"]), textarea') ?? []),
                    ].filter(visible);

                    (buttons[0] ?? focusable[0])?.focus();
                }, 0),
            );
        },

        // What the status line shows.
        queueView() {
            if (this.queuedCount > 0) {
                if (this.queuePaused) return 'paused';
                if (this.queueSyncing) return 'syncing';
                if (this.haltedScan) return 'halted';
                if (this.queueOnline === false) return 'offline';

                return this.heldScans.some((scan) => scan.attempts > 0) ? 'retrying' : 'waiting';
            }

            if (this.queueSynced > 0) return 'synced';

            return this.queueOnline === false ? 'offline' : 'idle';
        },

        /** A single field holds one scan: say so quietly, without a count. */
        queueIsHint() {
            return (
                this.queueSingle() &&
                this.queuedCount === 1 &&
                ['offline', 'retrying', 'waiting'].includes(this.queueView())
            );
        },

        queueTone() {
            const view = this.queueView();

            if (this.queueIsHint()) return 'gray';
            if (view === 'syncing') return 'primary';
            if (view === 'synced') return 'success';
            if (view === 'paused' || view === 'halted') return 'danger';

            return 'warning';
        },

        queueHeadline() {
            switch (this.queueView()) {
                case 'syncing':
                    return this.queueText('queueSyncingMessage', {
                        current: this.queueDone + 1,
                        total: this.queueDone + this.queuedCount,
                    });
                // "All sent" is a lie when the failed list still has scans.
                case 'synced':
                    return this.failedScans.length > 0
                        ? this.queueText('queueSentMessage')
                        : this.queueText('queueSyncedMessage');
                case 'paused':
                    return this.queueText(
                        this.queuePaused === 'session_expired'
                            ? 'queueSessionExpiredMessage'
                            : 'queueUnauthorizedMessage',
                    );
                case 'halted':
                    return this.queueText('queueHaltedMessage', {
                        step: this.haltedStepLabel?.() || this.haltedScan?.step || '',
                    });
                case 'idle':
                    return '';
                default:
                    if (this.queueIsHint()) return this.queueText('queueHeldSingleMessage');

                    return this.queueText(
                        { offline: 'queueOfflineMessage', retrying: 'queueRetryingMessage' }[this.queueView()] ??
                            'queueHeldMessage',
                    );
            }
        },

        /** The count beside the headline; empty when the headline already says it. */
        queueBadge() {
            switch (this.queueView()) {
                case 'synced':
                    return String(this.queueSynced);
                case 'waiting':
                case 'retrying':
                case 'paused':
                case 'halted':
                case 'offline':
                    return this.queueIsHint() || this.queuedCount === 0 ? '' : String(this.queuedCount);
                default:
                    return '';
            }
        },
    };
}
