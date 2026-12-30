/**
 * Error classification, exponential backoff, and FIFO single-tab replayer for offline queues.
 */

const BACKOFF_MS = [1000, 2000, 5000, 15000, 30000, 60000];
const isHalted = (entry) => entry.status === 'halted';

/**
 * What a failed Livewire call means. Livewire 4 rejects with
 * `{ status, body, json, errors }`: status null for a network failure or a
 * cancelled request, else the HTTP status.
 */
export function classifyError(error) {
    const status = error && typeof error === 'object' && 'status' in error ? error.status : null;

    if (status === null || status === undefined || status === 0) return 'transient';
    if (status === 419) return 'session_expired';
    if (status === 401 || status === 403) return 'unauthorized';
    if (status === 408 || status === 425 || status === 429 || status >= 500) return 'transient';
    if (status >= 200 && status < 300) return 'transient';

    return 'fatal';
}

/**
 * Delay before retry number `attempt` (0-based): 1s, 2s, 5s, 15s, 30s, 60s,
 * then longer than the server's ledger lock, so a scan id held by a request
 * that died is free again by the next try. ±20% jitter keeps tabs apart.
 */
export function retryDelay(attempt, { lockSeconds = 120, random = Math.random } = {}) {
    const ceiling = Math.max(60, lockSeconds + 5) * 1000;
    const base = attempt < BACKOFF_MS.length ? BACKOFF_MS[attempt] : ceiling;
    const jitter = 0.8 + random() * 0.4;

    return Math.round(Math.min(base, ceiling) * jitter);
}

/**
 * Replays a queue FIFO, one scan at a time. `send(entry)` resolves with a
 * normalized scan result (scan-pipeline.js). With Web Locks only one tab
 * replays a queue at a time; without them each page replays its own.
 */
export function createReplayer({
    queue,
    lockName,
    send,
    onSettled = () => {},
    onPaused = () => {},
    onHalted = () => {},
    onSending = () => {},
    onIdle = () => {},
    haltOnFailure = false,
    lockSeconds = 120,
    /** True while an entry is already in flight outside the replayer (direct send). */
    isEntryBusy = () => false,
    /** True while replay must wait (a hidden modal): scans stay stored and the backoff timer does nothing. */
    suspended = () => false,
    locks = typeof navigator !== 'undefined' ? navigator.locks : undefined,
    schedule = (fn, ms) => setTimeout(fn, ms),
    cancel = (timer) => clearTimeout(timer),
    random = Math.random,
}) {
    let timer = null;
    let running = null;
    let stopped = false;
    let queuedKick = false;

    const retryLater = (attempts) => {
        cancel(timer);
        timer = schedule(
            () => {
                timer = null;
                if (typeof navigator !== 'undefined' && navigator.onLine === false) {
                    return;
                }
                replayer.kick({ force: true });
            },
            retryDelay(Math.max(0, attempts - 1), { lockSeconds, random }),
        );
    };

    const drain = async () => {
        queue
            .purgeExpired()
            .forEach((entry) =>
                onSettled(entry, { passes: false, expired: true, code: entry.code, source: entry.source }),
            );

        try {
            while (!stopped && !suspended()) {
                const entry = queue.pending()[0];

                if (!entry) return;

                if (isEntryBusy(entry)) return;

                if (haltOnFailure && isHalted(entry)) return;

                let result;

                onSending(entry);

                try {
                    result = await send(entry);
                } catch (error) {
                    result = { passes: false, checked: false, failure: classifyError(error) };
                }

                if (result?.failure === 'transient' || result?.inFlight) {
                    const attempts = (entry.attempts ?? 0) + 1;
                    queue.update(entry.id, { attempts });
                    retryLater(attempts);

                    return;
                }

                if (result?.failure === 'session_expired' || result?.failure === 'unauthorized') {
                    queuedKick = false;
                    onPaused(result.failure, entry);

                    return;
                }

                // Decided. An accepted scan (or keepInvalid scan) is settled; in haltOnFailure
                // mode a rejected scan halts the queue at the front until resolved; otherwise it moves
                // to the failed list.
                if (result?.passes === true || result?.keep === true) {
                    queue.remove(entry.id);
                    onSettled(entry, result);
                } else if (haltOnFailure) {
                    const failure = {
                        reason: result?.expired
                            ? 'expired'
                            : result?.ledgerUnavailable
                              ? 'ledger_unavailable'
                              : result?.failure === 'fatal'
                                ? 'error'
                                : 'rejected',
                        message: result?.message ?? null,
                    };
                    queue.halt(entry.id, failure);
                    onHalted(entry, result);
                    onSettled(entry, { ...result, halted: true });

                    return;
                } else {
                    queue.fail(entry.id, {
                        reason: result?.expired
                            ? 'expired'
                            : result?.ledgerUnavailable
                              ? 'ledger_unavailable'
                              : result?.failure === 'fatal'
                                ? 'error'
                                : 'rejected',
                        message: result?.message ?? null,
                    });
                    onSettled(entry, result);
                }
            }
        } finally {
            onIdle();
        }
    };

    const replayer = {
        isRunning: () => running !== null,

        /** Replay now. While a retry waits out its backoff, only `force` (back online, page shown) cuts it short. */
        kick({ force = false } = {}) {
            if (stopped || suspended()) return Promise.resolve();
            if (running) {
                if (force) queuedKick = true;

                return running;
            }
            if (timer !== null && !force) return Promise.resolve();

            cancel(timer);
            timer = null;

            const run = locks?.request
                ? locks.request(lockName, { ifAvailable: true }, (lock) => (lock ? drain() : undefined))
                : drain();

            running = Promise.resolve(run).finally(() => {
                running = null;

                if (queuedKick && !stopped && !suspended()) {
                    queuedKick = false;
                    replayer.kick({ force: true });
                }
            });

            return running;
        },

        /** Wait out the backoff for `attempts` failed sends before the next replay. */
        backoff(attempts = 1) {
            if (!stopped) retryLater(attempts);
        },

        stop() {
            stopped = true;
            queuedKick = false;
            cancel(timer);
            timer = null;
        },
    };

    return replayer;
}
