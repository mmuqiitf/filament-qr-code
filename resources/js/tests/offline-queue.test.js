import { describe, expect, it, vi } from 'vitest';
import {
    adoptOrphanQueues,
    classifyError,
    createOfflineQueue,
    createReplayer,
    memoryStorage,
    resolveStorage,
    retryDelay,
    retryPayloadForFailed,
    shouldPreserveRetryId,
} from '../offline/queue.js';

const HOUR = 60 * 60 * 1000;

function queueWith({ now = () => 1_000_000, ...options } = {}) {
    const storage = memoryStorage();

    return { storage, queue: createOfflineQueue({ key: 'fqc:queue:v1:k:tab', storage, now, ...options }) };
}

describe('createOfflineQueue', () => {
    it('keeps scans in order across a reload of the same storage', () => {
        const { storage, queue } = queueWith();

        queue.enqueue({ id: 'a', code: 'A', source: 'hardware' });
        queue.enqueue({ id: 'b', code: 'B', source: 'camera' });

        const reloaded = createOfflineQueue({ key: 'fqc:queue:v1:k:tab', storage, now: () => 1_000_000 });

        expect(reloaded.entries().map((entry) => entry.code)).toEqual(['A', 'B']);
        expect(reloaded.entries()[0].queuedAt).toBe(new Date(1_000_000).toISOString());
    });

    it('rejects the new scan when full instead of dropping an older one', () => {
        const { queue } = queueWith({ maxItems: 2 });

        queue.enqueue({ id: 'a', code: 'A' });
        queue.enqueue({ id: 'b', code: 'B' });

        expect(queue.enqueue({ id: 'c', code: 'C' })).toEqual({ ok: false, reason: 'full' });
        expect(queue.entries().map((entry) => entry.id)).toEqual(['a', 'b']);
    });

    it('lets a single field keep only its newest scan', () => {
        const { queue } = queueWith();

        queue.enqueue({ id: 'a', code: 'A' }, { single: true });
        const result = queue.enqueue({ id: 'b', code: 'B' }, { single: true });

        expect(result.superseded.map((entry) => entry.id)).toEqual(['a']);
        expect(queue.entries().map((entry) => entry.id)).toEqual(['b']);
    });

    it('drops scans older than the TTL', () => {
        let now = 0;
        const { queue } = queueWith({ now: () => now, ttlMs: 12 * HOUR });

        queue.enqueue({ id: 'a', code: 'A' });
        now = 12 * HOUR + 1;

        expect(queue.purgeExpired().map((entry) => entry.id)).toEqual(['a']);
        expect(queue.size()).toBe(0);
    });

    it('treats a full browser storage as a full queue', () => {
        const storage = memoryStorage();
        storage.setItem = () => {
            throw new DOMException('quota', 'QuotaExceededError');
        };
        const queue = createOfflineQueue({ key: 'k', storage });

        expect(queue.enqueue({ id: 'a', code: 'A' })).toEqual({ ok: false, reason: 'full' });
    });
});

describe('failed scans', () => {
    it('keeps a failed scan out of the pending count and the replay order, and across a reload', () => {
        const { storage, queue } = queueWith();
        queue.enqueue({ id: 'a', code: 'A' });
        queue.enqueue({ id: 'b', code: 'B' });

        queue.fail('a', { reason: 'rejected', message: 'Out of stock' });

        expect(queue.size()).toBe(1);
        expect(queue.pending().map((entry) => entry.id)).toEqual(['b']);
        expect(createOfflineQueue({ key: queue.key, storage }).failed()).toMatchObject([
            { id: 'a', code: 'A', failure: { reason: 'rejected', message: 'Out of stock' } },
        ]);
    });

    it('does not count failed scans against the limit, and a single field only replaces its pending scan', () => {
        const { queue } = queueWith({ maxItems: 1 });
        queue.enqueue({ id: 'a', code: 'A' });
        queue.fail('a', { reason: 'rejected', message: 'No' });

        expect(queue.enqueue({ id: 'b', code: 'B' }).ok).toBe(true);
        expect(queue.enqueue({ id: 'c', code: 'C' }).ok).toBe(false);

        const replaced = queue.enqueue({ id: 'd', code: 'D' }, { single: true });

        expect(replaced.superseded.map((entry) => entry.id)).toEqual(['b']);
        expect(queue.failed().map((entry) => entry.id)).toEqual(['a']);
        expect(queue.pending().map((entry) => entry.id)).toEqual(['d']);
    });

    it('turns an expired scan into a failed one the operator can see, and forgets old failures quietly', () => {
        let clock = 1_000_000;
        const { queue } = queueWith({ now: () => clock, ttlMs: HOUR });
        queue.enqueue({ id: 'a', code: 'A' });
        queue.enqueue({ id: 'b', code: 'B' });
        queue.fail('b', { reason: 'rejected', message: 'No' });

        clock += HOUR + 1;
        const expired = queue.purgeExpired();

        expect(expired.map((entry) => entry.id)).toEqual(['a']);
        expect(queue.failed()).toMatchObject([{ id: 'a', failure: { reason: 'expired' } }]);

        clock += HOUR + 1;
        expect(queue.purgeExpired()).toEqual([]);
        expect(queue.entries()).toEqual([]);
    });

    it('keeps at most 50 failed scans, dropping the oldest', () => {
        const { queue } = queueWith({ maxItems: 100 });

        for (let index = 0; index < 52; index++) {
            queue.enqueue({ id: `s${index}`, code: `C${index}` });
            queue.fail(`s${index}`, { reason: 'rejected', message: 'No' });
        }

        expect(queue.failed()).toHaveLength(50);
        expect(queue.failed()[0].id).toBe('s2');
    });

    it('builds retry payloads by failure reason and removes only the failed copy when preserving id', () => {
        const base = {
            id: 'scan-orig-1',
            code: 'SKU-1',
            source: 'hardware',
            queuedAt: '2026-12-26T00:00:00.000Z',
            step: 'sku',
        };
        const now = () => '2026-12-26T05:00:00.000Z';

        expect(shouldPreserveRetryId('rejected')).toBe(false);
        expect(shouldPreserveRetryId('error')).toBe(true);
        expect(shouldPreserveRetryId('ledger_unavailable')).toBe(true);
        expect(shouldPreserveRetryId('expired')).toBe(true);

        const rejectedRetry = retryPayloadForFailed({ ...base, failure: { reason: 'rejected' } }, { now });
        expect(rejectedRetry.id).not.toBe('scan-orig-1');
        expect(rejectedRetry.queuedAt).toBe('2026-12-26T05:00:00.000Z');
        expect(rejectedRetry.step).toBe('sku');

        const errorRetry = retryPayloadForFailed({ ...base, failure: { reason: 'error' } }, { now });
        expect(errorRetry.id).toBe('scan-orig-1');
        expect(errorRetry.queuedAt).toBe('2026-12-26T00:00:00.000Z');

        const ledgerRetry = retryPayloadForFailed({ ...base, failure: { reason: 'ledger_unavailable' } }, { now });
        expect(ledgerRetry.id).toBe('scan-orig-1');
        expect(ledgerRetry.queuedAt).toBe('2026-12-26T05:00:00.000Z');

        const expiredRetry = retryPayloadForFailed({ ...base, failure: { reason: 'expired' } }, { now });
        expect(expiredRetry.id).toBe('scan-orig-1');
        expect(expiredRetry.queuedAt).toBe('2026-12-26T05:00:00.000Z');

        // Preserving id while re-enqueueing must only remove the failed entry, not the new pending one.
        const { queue } = queueWith();
        queue.enqueue({ id: 'same-id', code: 'SKU-1' });
        queue.fail('same-id', { reason: 'error', message: 'boom' });
        queue.enqueue({ id: 'same-id', code: 'SKU-1' });
        queue.removeFailed('same-id');

        expect(queue.failed()).toEqual([]);
        expect(queue.pending().map((entry) => entry.id)).toEqual(['same-id']);
    });
});

describe('resolveStorage', () => {
    it('falls back to memory when localStorage throws (private mode)', () => {
        const broken = {
            setItem() {
                throw new Error('denied');
            },
            removeItem() {},
        };
        const storage = resolveStorage('local', broken);

        storage.setItem('x', '1');

        expect(storage.getItem('x')).toBe('1');
        expect(storage).not.toBe(broken);
    });
});

describe('classifyError', () => {
    it.each([
        [{ status: null }, 'transient'],
        [new TypeError('Failed to fetch'), 'transient'],
        [{ status: 500 }, 'transient'],
        [{ status: 503 }, 'transient'],
        [{ status: 429 }, 'transient'],
        [{ status: 419 }, 'session_expired'],
        [{ status: 401 }, 'unauthorized'],
        [{ status: 403 }, 'unauthorized'],
        [{ status: 404 }, 'fatal'],
        [{ status: 422 }, 'fatal'],
    ])('classifies %j as %s', (error, expected) => {
        expect(classifyError(error)).toBe(expected);
    });
});

describe('retryDelay', () => {
    it('backs off and ends longer than the ledger lock so a held id is free again', () => {
        const delays = [0, 1, 2, 3, 4, 5, 6, 7, 20].map((attempt) =>
            retryDelay(attempt, { lockSeconds: 120, random: () => 0.5 }),
        );

        expect(delays.slice(0, 3)).toEqual([1000, 2000, 5000]);
        expect(delays.at(-1)).toBeGreaterThan(120_000);
        expect([...delays].sort((a, b) => a - b)).toEqual(delays);
    });
});

function harness(results, { locks = undefined, now = () => 1_000_000 } = {}) {
    const { queue } = queueWith({ now });
    const sent = [];
    const settled = [];
    const paused = [];
    const timers = [];
    const replayer = createReplayer({
        queue,
        lockName: 'fqc-queue:test',
        lockSeconds: 120,
        locks,
        random: () => 0.5,
        schedule: (fn, ms) => timers.push({ fn, ms }),
        cancel: () => {},
        send: async (entry) => {
            sent.push(entry.id);

            return results.shift();
        },
        onSettled: (entry, result) => settled.push([entry.id, result]),
        onPaused: (reason) => paused.push(reason),
    });

    return { queue, replayer, sent, settled, paused, timers };
}

describe('createReplayer', () => {
    it('replays FIFO one at a time and settles decided results, including rejections', async () => {
        const { queue, replayer, sent, settled } = harness([
            { passes: true, checked: true },
            { passes: false, checked: true, message: 'Out of stock' },
        ]);
        queue.enqueue({ id: 'a', code: 'A' });
        queue.enqueue({ id: 'b', code: 'B' });

        await replayer.kick();

        expect(sent).toEqual(['a', 'b']);
        expect(settled.map(([id, result]) => [id, result.passes])).toEqual([
            ['a', true],
            ['b', false],
        ]);
        expect(queue.size()).toBe(0);
        expect(queue.entries().map((entry) => [entry.id, entry.failure?.reason, entry.failure?.message])).toEqual([
            ['b', 'rejected', 'Out of stock'],
        ]);
    });

    it('reports when it starts and stops sending so the UI can show progress', async () => {
        const { queue, replayer } = harness([
            { passes: true, checked: true },
            { passes: true, checked: true },
        ]);
        const log = [];
        const again = createReplayer({
            queue,
            lockName: 'x',
            locks: undefined,
            lockSeconds: 120,
            send: async () => ({ passes: true, checked: true }),
            onSending: (entry) => log.push(`send ${entry.id}`),
            onIdle: () => log.push('idle'),
        });
        queue.enqueue({ id: 'a', code: 'A' });
        queue.enqueue({ id: 'b', code: 'B' });

        await again.kick();

        expect(log).toEqual(['send a', 'send b', 'idle']);
        expect(replayer.isRunning()).toBe(false);
    });

    it('keeps the entry and retries later on a transport failure or in_flight answer', async () => {
        const { queue, replayer, sent, settled, timers } = harness([
            { passes: false, checked: false, failure: 'transient' },
        ]);
        queue.enqueue({ id: 'a', code: 'A' });
        queue.enqueue({ id: 'b', code: 'B' });

        await replayer.kick();

        expect(sent).toEqual(['a']);
        expect(settled).toEqual([]);
        expect(queue.entries()[0]).toMatchObject({ id: 'a', attempts: 1 });
        expect(timers).toHaveLength(1);

        const inFlight = harness([{ passes: false, checked: true, inFlight: true }]);
        inFlight.queue.enqueue({ id: 'x', code: 'X' });
        await inFlight.replayer.kick();

        expect(inFlight.queue.size()).toBe(1);
        expect(inFlight.timers).toHaveLength(1);
    });

    it('pauses without retrying when the session expired', async () => {
        const { queue, replayer, paused, timers } = harness([
            { passes: false, checked: false, failure: 'session_expired' },
        ]);
        queue.enqueue({ id: 'a', code: 'A' });

        await replayer.kick();

        expect(paused).toEqual(['session_expired']);
        expect(timers).toEqual([]);
        expect(queue.size()).toBe(1);
    });

    it('settles a ledger that cannot lock as a final failure instead of retrying forever', async () => {
        const { queue, replayer, settled, timers } = harness([
            { passes: false, checked: true, ledgerUnavailable: true, message: 'No ledger' },
        ]);
        queue.enqueue({ id: 'a', code: 'A' });

        await replayer.kick();

        expect(settled.map(([id, result]) => [id, result.ledgerUnavailable])).toEqual([['a', true]]);
        expect(timers).toEqual([]);
        expect(queue.size()).toBe(0);
    });

    it('does not replay while another tab holds the replay lock', async () => {
        const locks = { request: vi.fn(async (name, options, callback) => callback(null)) };
        const { queue, replayer, sent } = harness([{ passes: true, checked: true }], { locks });
        queue.enqueue({ id: 'a', code: 'A' });

        await replayer.kick();

        expect(locks.request).toHaveBeenCalledWith('fqc-queue:test', { ifAvailable: true }, expect.any(Function));
        expect(sent).toEqual([]);
    });
});

describe('adoptOrphanQueues', () => {
    it('moves the scans of a closed tab into this tab in scan order, and leaves a live tab alone', async () => {
        const storage = memoryStorage();
        const base = 'fqc:queue:v1:k';
        const write = (key, entries) => storage.setItem(key, JSON.stringify(entries));
        write(`${base}:closed`, [{ id: 'c1', code: 'C1', queuedAt: '2026-01-01T00:00:01.000Z', enqueuedAt: 1 }]);
        write(`${base}:live`, [{ id: 'l1', code: 'L1', queuedAt: '2026-01-01T00:00:00.000Z', enqueuedAt: 0 }]);
        write(`${base}:mine`, [{ id: 'm1', code: 'M1', queuedAt: '2026-01-01T00:00:02.000Z', enqueuedAt: 2 }]);
        const held = new Set([`fqc-queue-owner:${base}:live`]);
        const locks = {
            request: async (name, options, callback) => callback(held.has(name) ? null : { name }),
        };

        await adoptOrphanQueues({ storage, baseKey: base, ownKey: `${base}:mine`, locks });

        expect(JSON.parse(storage.getItem(`${base}:mine`)).map((entry) => entry.id)).toEqual(['c1', 'm1']);
        expect(storage.getItem(`${base}:closed`)).toBeNull();
        expect(storage.getItem(`${base}:live`)).not.toBeNull();
    });
});

describe('replayer suspend', () => {
    it('does not send from a backoff timer or a forced kick while suspended, and resumes after', async () => {
        const queue = createOfflineQueue({ key: 'fqc:queue:v1:s' });
        const timers = [];
        let suspended = false;
        const send = vi.fn(() =>
            Promise.resolve(
                send.mock.calls.length === 1
                    ? { passes: false, checked: false, failure: 'transient' }
                    : { passes: true, checked: true },
            ),
        );
        const replayer = createReplayer({
            queue,
            lockName: 's',
            send,
            suspended: () => suspended,
            locks: undefined,
            schedule: (fn, ms) => timers.push({ fn, ms }) && timers.length,
            cancel: () => {},
            random: () => 0.5,
        });

        queue.enqueue({ id: '1', code: 'A' });
        await replayer.kick();
        expect(send).toHaveBeenCalledTimes(1);
        expect(timers).toHaveLength(1);

        suspended = true;
        timers[0].fn();
        await replayer.kick({ force: true });

        expect(send).toHaveBeenCalledTimes(1);
        expect(queue.size()).toBe(1);

        suspended = false;
        await replayer.kick({ force: true });

        expect(send).toHaveBeenCalledTimes(2);
        expect(queue.size()).toBe(0);
    });

    it('stops sending the next scan when it is suspended mid-replay', async () => {
        const queue = createOfflineQueue({ key: 'fqc:queue:v1:m' });
        let suspended = false;
        const send = vi.fn(async () => {
            suspended = true;

            return { passes: true, checked: true };
        });
        const replayer = createReplayer({ queue, lockName: 'm', send, suspended: () => suspended, locks: undefined });

        queue.enqueue({ id: '1', code: 'A' });
        queue.enqueue({ id: '2', code: 'B' });
        await replayer.kick();

        expect(send).toHaveBeenCalledTimes(1);
        expect(queue.entries().map((entry) => entry.id)).toEqual(['2']);
    });
});

describe('replayer backoff', () => {
    it('lets new scans wait out a pending backoff unless forced', async () => {
        const queue = createOfflineQueue({ key: 'fqc:queue:v1:b' });
        const timers = [];
        const send = vi.fn(() => Promise.resolve({ passes: false, checked: false, failure: 'transient' }));
        const replayer = createReplayer({
            queue,
            lockName: 'b',
            send,
            locks: undefined,
            schedule: (fn, ms) => timers.push({ fn, ms }) && timers.length,
            cancel: () => {},
            random: () => 0.5,
        });

        queue.enqueue({ id: '1', code: 'A' });
        await replayer.kick();
        expect(send).toHaveBeenCalledTimes(1);

        queue.enqueue({ id: '2', code: 'B' });
        await replayer.kick();
        expect(send).toHaveBeenCalledTimes(1);

        await replayer.kick({ force: true });
        expect(send).toHaveBeenCalledTimes(2);
        expect(send.mock.calls.map(([entry]) => entry.id)).toEqual(['1', '1']);
    });
});

describe('haltOnFailure sequence mode', () => {
    it('halts at the front on failure, leaves later entries pending, and resumes or discards cleanly', async () => {
        const storage = memoryStorage();
        const queue = createOfflineQueue({ key: 'fqc:queue:v1:seq', storage });
        const halted = [];
        const sent = [];
        const results = [
            { passes: true, checked: true },
            { passes: false, checked: true, message: 'Unknown SKU' },
            { passes: true, checked: true },
            { passes: true, checked: true },
        ];
        const replayer = createReplayer({
            queue,
            lockName: 'seq',
            haltOnFailure: true,
            locks: undefined,
            send: async (entry) => {
                sent.push([entry.id, entry.step, entry.code]);

                return results.shift();
            },
            onHalted: (entry, result) => halted.push([entry.id, result.message]),
        });

        queue.enqueue({ id: '1', step: 'po', code: 'PO-1' });
        queue.enqueue({ id: '2', step: 'sku', code: 'BAD-SKU' });
        queue.enqueue({ id: '3', step: 'serial', code: 'SN-1' });

        await replayer.kick();

        expect(sent).toEqual([
            ['1', 'po', 'PO-1'],
            ['2', 'sku', 'BAD-SKU'],
        ]);
        expect(halted).toEqual([['2', 'Unknown SKU']]);
        expect(queue.size()).toBe(2);
        expect(queue.halted()).toMatchObject({
            id: '2',
            step: 'sku',
            status: 'halted',
            failure: { reason: 'rejected', message: 'Unknown SKU' },
        });
        expect(queue.pending().map((entry) => entry.id)).toEqual(['2', '3']);

        // Subsequent forced kicks do not skip past the halted head.
        await replayer.kick({ force: true });
        expect(sent).toHaveLength(2);

        // Resuming the halted entry with a corrected code drains it and everything behind it.
        expect(queue.resumeHalted('2', { id: '2b', code: 'SKU-1' })).toBe(true);
        await replayer.kick({ force: true });

        expect(sent).toEqual([
            ['1', 'po', 'PO-1'],
            ['2', 'sku', 'BAD-SKU'],
            ['2b', 'sku', 'SKU-1'],
            ['3', 'serial', 'SN-1'],
        ]);
        expect(queue.size()).toBe(0);
    });

    it('replaces a pending step in place and discards from a halted entry onward', () => {
        const queue = createOfflineQueue({ key: 'fqc:queue:v1:seq2' });
        queue.enqueue({ id: '1', step: 'po', code: 'PO-1' });
        queue.enqueue({ id: '2', step: 'sku', code: 'SKU-1' });
        queue.enqueue({ id: '3', step: 'serial', code: 'SN-1' });

        const replaced = queue.replacePendingStep('po', { id: '1b', code: 'PO-2', source: 'hardware' });
        expect(replaced.replaced.id).toBe('1');
        expect(queue.pending().map((entry) => [entry.id, entry.step, entry.code])).toEqual([
            ['1b', 'po', 'PO-2'],
            ['2', 'sku', 'SKU-1'],
            ['3', 'serial', 'SN-1'],
        ]);

        queue.halt('2', { reason: 'rejected', message: 'No' });
        const dropped = queue.discardFrom('2');
        expect(dropped.map((entry) => entry.id)).toEqual(['2', '3']);
        expect(queue.pending().map((entry) => entry.id)).toEqual(['1b']);
    });
});
