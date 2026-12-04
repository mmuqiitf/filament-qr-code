/**
 * Offline queue for server-checked scans (OfflineMode::Queue).
 *
 * A scan that cannot reach the server is kept in browser storage with the
 * UUID it got when it was scanned, and replayed later, one at a time and in
 * order, through the same Livewire funnel with `scanId` and `queuedAt`. The
 * server's scan ledger makes a replay of an already-applied scan a no-op.
 */

export const QUEUE_PREFIX = 'fqc:queue:v1:';
const OWNER_LOCK_PREFIX = 'fqc-queue-owner:';
const TAB_ID_KEY = 'fqc:queue:tab';
const BACKOFF_MS = [1000, 2000, 5000, 15000, 30000, 60000];

export function memoryStorage() {
    const data = new Map();

    return {
        get length() {
            return data.size;
        },
        key: (index) => Array.from(data.keys())[index] ?? null,
        getItem: (key) => (data.has(key) ? data.get(key) : null),
        setItem: (key, value) => {
            data.set(key, String(value));
        },
        removeItem: (key) => {
            data.delete(key);
        },
    };
}

const fallbackStorage = memoryStorage();

/** localStorage when it works (it throws in some private modes), else an in-memory store for this page. */
export function resolveStorage(kind = 'local', candidate = typeof window !== 'undefined' ? window.localStorage : undefined) {
    if (kind !== 'local' || !candidate) {
        return fallbackStorage;
    }

    try {
        const probe = `${QUEUE_PREFIX}probe`;
        candidate.setItem(probe, '1');
        candidate.removeItem(probe);

        return candidate;
    } catch {
        return fallbackStorage;
    }
}

export function newScanId() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }

    const bytes = new Uint8Array(16);

    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
        crypto.getRandomValues(bytes);
    } else {
        for (let index = 0; index < bytes.length; index++) bytes[index] = Math.floor(Math.random() * 256);
    }

    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');

    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/** An id for this browser tab that survives a reload of it (sessionStorage). */
export function tabId(session = typeof window !== 'undefined' ? window.sessionStorage : undefined) {
    try {
        let id = session?.getItem(TAB_ID_KEY);

        if (!id) {
            id = newScanId();
            session?.setItem(TAB_ID_KEY, id);
        }

        return id;
    } catch {
        return newScanId();
    }
}

function readEntries(storage, key) {
    try {
        const parsed = JSON.parse(storage.getItem(key) ?? '[]');

        return Array.isArray(parsed) ? parsed.filter((entry) => entry && typeof entry.id === 'string') : [];
    } catch {
        return [];
    }
}

function writeEntries(storage, key, entries) {
    if (entries.length === 0) {
        storage.removeItem(key);

        return;
    }

    storage.setItem(key, JSON.stringify(entries));
}

/**
 * One component's queue. Every call reads storage again, so another tab's
 * changes are seen; each change is one synchronous read-modify-write.
 */
export function createOfflineQueue({ key, storage = memoryStorage(), maxItems = 200, ttlMs = 12 * 60 * 60 * 1000, now = () => Date.now() }) {
    const entries = () => readEntries(storage, key);

    return {
        key,
        entries,
        size: () => entries().length,

        /** Add a scan. A full queue rejects the new scan; `single` keeps only the newest. */
        enqueue({ id, code, source = 'camera', queuedAt = null }, { single = false } = {}) {
            const current = entries();
            const superseded = single ? current : [];
            const kept = single ? [] : current;

            if (kept.length >= maxItems) {
                return { ok: false, reason: 'full' };
            }

            const entry = {
                id,
                code,
                source,
                queuedAt: queuedAt ?? new Date(now()).toISOString(),
                enqueuedAt: now(),
                attempts: 0,
            };

            try {
                writeEntries(storage, key, [...kept, entry]);
            } catch {
                return { ok: false, reason: 'full' };
            }

            return { ok: true, entry, superseded };
        },

        remove(id) {
            writeEntries(storage, key, entries().filter((entry) => entry.id !== id));
        },

        update(id, patch) {
            try {
                writeEntries(storage, key, entries().map((entry) => (entry.id === id ? { ...entry, ...patch } : entry)));
            } catch {
                // Keeping the old attempt count is harmless.
            }
        },

        /** Remove and return the scans older than the TTL. */
        purgeExpired() {
            const cutoff = now() - ttlMs;
            const current = entries();
            const expired = current.filter((entry) => (entry.enqueuedAt ?? 0) < cutoff);

            if (expired.length > 0) {
                writeEntries(storage, key, current.filter((entry) => !expired.includes(entry)));
            }

            return expired;
        },
    };
}

/** Drop expired scans left by any user or component on this browser (shared terminals). */
export function purgeExpiredQueues(storage, { now = Date.now(), ttlMs = 12 * 60 * 60 * 1000 } = {}) {
    try {
        const keys = [];

        for (let index = 0; index < storage.length; index++) {
            const key = storage.key(index);

            if (key?.startsWith(QUEUE_PREFIX) && key !== `${QUEUE_PREFIX}probe`) {
                keys.push(key);
            }
        }

        keys.forEach((key) => {
            writeEntries(storage, key, readEntries(storage, key).filter((entry) => (entry.enqueuedAt ?? 0) >= now - ttlMs));
        });
    } catch {
        // Storage is best effort.
    }
}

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
    lockSeconds = 120,
    locks = typeof navigator !== 'undefined' ? navigator.locks : undefined,
    schedule = (fn, ms) => setTimeout(fn, ms),
    cancel = (timer) => clearTimeout(timer),
    random = Math.random,
}) {
    let timer = null;
    let running = null;
    let stopped = false;

    const retryLater = (attempts) => {
        cancel(timer);
        timer = schedule(() => {
            timer = null;
            replayer.kick({ force: true });
        }, retryDelay(Math.max(0, attempts - 1), { lockSeconds, random }));
    };

    const drain = async () => {
        queue.purgeExpired().forEach((entry) => onSettled(entry, { passes: false, expired: true, code: entry.code, source: entry.source }));

        while (!stopped) {
            const entry = queue.entries()[0];

            if (!entry) return;

            let result;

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
                onPaused(result.failure, entry);

                return;
            }

            // Decided (accepted or rejected), a ledger that cannot lock, or another final error.
            queue.remove(entry.id);
            onSettled(entry, result);
        }
    };

    const replayer = {
        isRunning: () => running !== null,

        /** Replay now. While a retry waits out its backoff, only `force` (back online, page shown) cuts it short. */
        kick({ force = false } = {}) {
            if (stopped || running) return running ?? Promise.resolve();
            if (timer !== null && !force) return Promise.resolve();

            cancel(timer);
            timer = null;

            const run = locks?.request
                ? locks.request(lockName, { ifAvailable: true }, (lock) => (lock ? drain() : undefined))
                : drain();

            running = Promise.resolve(run).finally(() => {
                running = null;
            });

            return running;
        },

        /** Wait out the backoff for `attempts` failed sends before the next replay. */
        backoff(attempts = 1) {
            if (!stopped) retryLater(attempts);
        },

        stop() {
            stopped = true;
            cancel(timer);
            timer = null;
        },
    };

    return replayer;
}

/** Hold this tab's owner lock until the returned release function runs, so other tabs know it is open. */
export function holdOwnerLock(locks, key) {
    if (!locks?.request) return () => {};

    let release = () => {};
    const held = new Promise((resolve) => {
        release = resolve;
    });

    locks.request(`${OWNER_LOCK_PREFIX}${key}`, () => held).catch(() => {});

    return () => release();
}

/**
 * Move the scans of closed tabs (no owner lock) for the same user and
 * component into this tab's queue, oldest scan first.
 */
export async function adoptOrphanQueues({ storage, baseKey, ownKey, locks = typeof navigator !== 'undefined' ? navigator.locks : undefined }) {
    if (!locks?.request) return;

    const keys = [];

    for (let index = 0; index < storage.length; index++) {
        const key = storage.key(index);

        if (key && key !== ownKey && key.startsWith(`${baseKey}:`)) {
            keys.push(key);
        }
    }

    for (const key of keys) {
        await locks.request(`${OWNER_LOCK_PREFIX}${key}`, { ifAvailable: true }, (lock) => {
            if (!lock) return;

            const orphans = readEntries(storage, key);
            const own = readEntries(storage, ownKey);
            const ids = new Set(own.map((entry) => entry.id));
            const merged = [...own, ...orphans.filter((entry) => !ids.has(entry.id))]
                .sort((a, b) => String(a.queuedAt).localeCompare(String(b.queuedAt)));

            try {
                writeEntries(storage, ownKey, merged);
                storage.removeItem(key);
            } catch {
                // Leave the orphan in place; the next page load tries again.
            }
        });
    }
}
