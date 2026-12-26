import {
    QUEUE_PREFIX,
    adoptOrphanQueues,
    createOfflineQueue,
    createReplayer,
    holdOwnerLock,
    newScanId,
    purgeExpiredQueues,
    resolveStorage,
    tabId,
} from './queue.js';
import { requestScanCheck } from '../hardware/scan-pipeline.js';

const MINUTE = 60 * 1000;

function webLocks() {
    return typeof navigator !== 'undefined' ? navigator.locks : undefined;
}

/**
 * offline: 'queue' for a server-checked field. Scans made while the server
 * cannot be reached wait in the browser (pending, not applied) and are sent
 * FIFO, one at a time, each with its scan id, once it can. The host supplies
 * `onChange(size)`, `onSettled(entry, result)`, `onPaused(reason)` and
 * `single()` (a single-value field keeps only its newest scan). A surface
 * whose scan is more than one server call (the collector) passes its own
 * `send(entry)`, answering like requestScanCheck().
 */
export function createScanQueue({
    options,
    wire,
    componentKey,
    scanFailedMessage,
    method = 'handleScan',
    send = null,
    single,
    isEntryBusy = () => false,
    haltOnFailure = false,
    onChange,
    onSettled,
    onPaused,
    onHalted = () => {},
    onSending,
    onIdle,
}) {
    const config = options.offlineQueue ?? {};

    if (!config.key || !wire || (!componentKey && !send)) {
        return null;
    }

    const storage = resolveStorage(config.storage ?? 'local');
    const ttlMs = Math.max(1, Number(config.ttlMinutes) || 720) * MINUTE;
    const baseKey = `${QUEUE_PREFIX}${config.key}`;
    const ownKey = `${baseKey}:${tabId()}`;
    const locks = webLocks();

    purgeExpiredQueues(storage, { ttlMs, skip: ownKey });

    const releaseOwner = holdOwnerLock(locks, ownKey);
    const queue = createOfflineQueue({
        key: ownKey,
        storage,
        maxItems: Math.max(1, Number(config.maxItems) || 200),
        ttlMs,
    });
    let suspended = false;

    const replayer = createReplayer({
        queue,
        suspended: () => suspended,
        isEntryBusy,
        lockName: `fqc-queue:${ownKey}`,
        lockSeconds: Number(config.lockSeconds) || 120,
        haltOnFailure,
        locks,
        send:
            send ??
            ((entry) =>
                requestScanCheck(wire, {
                    componentKey,
                    code: entry.code,
                    source: entry.source,
                    scanFailedMessage,
                    scanId: entry.id,
                    queuedAt: entry.queuedAt,
                    method,
                })),
        onSettled: (entry, result) => {
            onChange(queue.size());
            onSettled(entry, result);
        },
        onPaused: (reason, entry) => onPaused(reason, entry),
        onHalted: (entry, result) => {
            onChange(queue.size());
            onHalted(entry, result);
        },
        onSending,
        onIdle,
    });

    const api = {
        queue,
        fullMessage: config.fullMessage || '',
        submitGuard: ['block', 'warn', 'off'].includes(config.submitGuard) ? config.submitGuard : 'block',
        volatile: storage.memory === true,
        size: () => queue.size(),
        newScanId,
        isSuspended: () => suspended,

        /** A hidden modal must not replay; the scans stay stored until it opens. */
        suspend() {
            suspended = true;
        },

        resume() {
            suspended = false;

            return api.kick({ force: true });
        },

        /** @returns {{ok: true, entry: object, superseded: object[]} | {ok: false, reason: string}} */
        add(scan) {
            const added = queue.enqueue(scan, { single: single() });
            onChange(queue.size());

            return added;
        },

        kick({ force = false } = {}) {
            if (typeof navigator !== 'undefined' && navigator.onLine === false) {
                return Promise.resolve();
            }

            return replayer.kick({ force });
        },

        backoff: (attempts) => replayer.backoff(attempts),

        stop() {
            replayer.stop();
            releaseOwner();
        },
    };

    adoptOrphanQueues({ storage, baseKey, ownKey, locks })
        .catch(() => {})
        .finally(() => {
            onChange(queue.size());
            api.kick();
        });

    return api;
}
