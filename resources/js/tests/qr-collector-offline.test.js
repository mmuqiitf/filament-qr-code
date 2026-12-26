// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import qrCollectorComponent from '../collector/qr-collector.js';
import { inputRouter } from '../hardware/input-router.js';
import { mountComponent } from './alpine-test-harness.js';
import { QUEUE_PREFIX, resolveStorage, tabId } from '../offline/queue.js';

function mountCollector() {
    const host = document.createElement('div');
    document.body.appendChild(host);

    return mountComponent(
        qrCollectorComponent({
            state: [],
            hardwareScanner: true,
            sound: false,
            vibrate: false,
            delayBetweenScansMs: 0,
            offline: 'block',
            offlineBlockedMessage: 'Scanning is blocked while this page is offline.',
        }),
        { element: host },
    );
}

let debugSpy;

beforeEach(() => {
    debugSpy = vi.spyOn(console, 'debug').mockImplementation(() => {});
});

afterEach(() => {
    debugSpy?.mockRestore();
    inputRouter().destroy();
    document.body.innerHTML = '';
});

describe('collector offline block', () => {
    it('removes the offline listener when destroyed', () => {
        const collector = mountCollector();
        collector.destroy();
        collector.isOnline = true;

        window.dispatchEvent(new Event('offline'));

        expect(collector.isOnline).toBe(true);
    });

    it('labels a hardware burst as hardware when the scan is blocked', () => {
        const router = inputRouter();
        const original = router.register.bind(router);
        let deliver = null;
        router.register = (target) => {
            deliver = target.deliver;

            return original(target);
        };

        const collector = mountCollector();
        router.register = original;
        collector.isOnline = false;
        collector.offlineMode = 'block';
        collector.offlineBlockedMessage = 'Scanning is blocked while this page is offline.';

        expect(deliver('GUN-1').source).toBe('hardware');
    });
});

function setOnline(online) {
    Object.defineProperty(window.navigator, 'onLine', { configurable: true, get: () => online });
    window.dispatchEvent(new Event(online ? 'online' : 'offline'));
}

const settle = async (rounds = 3) => {
    for (let round = 0; round < rounds; round++) await new Promise((resolve) => setTimeout(resolve, 0));
};

/** A $wire that records item checks, host-hook calls and state syncs. */
function collectorWire({ check = ({ code }) => ({ passes: true, message: null, code }), hook = () => null } = {}) {
    const wire = {
        checks: [],
        hooks: [],
        sets: [],
        commits: 0,
        callSchemaComponentMethod(key, method, args) {
            wire.checks.push(args);

            return Promise.resolve().then(() => check(args));
        },
        handleCollectorScan(...args) {
            wire.hooks.push(args);

            return Promise.resolve().then(() => hook(...args));
        },
        set(path, value, live = true) {
            wire.sets.push({ path, value, live });

            return Promise.resolve();
        },
        $commit() {
            wire.commits++;

            return Promise.resolve();
        },
    };

    return wire;
}

const queueMounts = [];

function mountQueuedCollector({ wire = collectorWire(), offlineQueue = {}, ...options } = {}) {
    const host = document.createElement('div');
    document.body.appendChild(host);

    const collector = mountComponent(
        qrCollectorComponent({
            state: [],
            statePath: 'data.codes',
            hardwareScanner: false,
            sound: false,
            vibrate: false,
            delayBetweenScansMs: 0,
            hasItemRules: true,
            componentKey: 'form.codes',
            offline: 'queue',
            offlineQueue: {
                key: 'col',
                maxItems: 200,
                ttlMinutes: 720,
                lockSeconds: 120,
                storage: 'memory',
                fullMessage: 'Queue full.',
                submitGuard: 'block',
            },
            duplicateMessage: 'Duplicate codes are not allowed.',
            ...options,
            ...(Object.keys(offlineQueue).length
                ? { offlineQueue: { key: 'col', storage: 'memory', fullMessage: 'Queue full.', ...offlineQueue } }
                : {}),
        }),
        { element: host, wire },
    );

    queueMounts.push(collector);

    return { collector, wire };
}

describe('collector offline queue', () => {
    beforeEach(() => setOnline(true));

    afterEach(() => {
        queueMounts.splice(0).forEach((collector) => collector.destroy());
        const memory = resolveStorage('memory');
        for (let index = memory.length - 1; index >= 0; index--) memory.removeItem(memory.key(index));
        setOnline(true);
        vi.useRealTimers();
    });

    it('holds offline scans as pending, then checks them in order with their ids and syncs the list once at drain', async () => {
        const { collector, wire } = mountQueuedCollector();
        await settle();

        setOnline(false);
        await collector.handleDetectedCode('A-1');
        await collector.handleDetectedCode('A-2');

        expect(collector.items).toEqual([]);
        expect(collector.pendingRows().map((row) => row.code)).toEqual(['A-2', 'A-1']);
        expect(wire.checks).toEqual([]);

        setOnline(true);
        await settle(8);

        expect(wire.checks.map((args) => args.code)).toEqual(['A-1', 'A-2']);
        expect(wire.checks[0]).toMatchObject({ scanId: expect.any(String), queuedAt: expect.any(String) });
        expect(collector.items.map((item) => item.code)).toEqual(['A-2', 'A-1']);
        expect(collector.pendingRows()).toEqual([]);
        // Replayed items ride along with the next request; one flush when the queue is empty.
        expect(wire.sets.every((set) => set.live === false)).toBe(true);
        expect(wire.sets.at(-1).value).toEqual(['A-2', 'A-1']);
        expect(wire.commits).toBe(1);
    });

    it('puts a replayed rejection on the failed list with its reason instead of the list', async () => {
        const { collector } = mountQueuedCollector({
            wire: collectorWire({
                check: ({ code }) =>
                    code === 'BAD' ? { passes: false, message: 'Unknown SKU.' } : { passes: true, message: null },
            }),
        });
        await settle();

        setOnline(false);
        await collector.handleDetectedCode('BAD');
        await collector.handleDetectedCode('OK-1');
        setOnline(true);
        await settle(8);

        expect(collector.items.map((item) => item.code)).toEqual(['OK-1']);
        expect(collector.failedScans.map((entry) => [entry.code, entry.text])).toEqual([['BAD', 'Unknown SKU.']]);
        expect(collector.rejectionReasons).toEqual([]);
    });

    it('rejects a second scan of a waiting code at once, and a replay that lands on a listed code', async () => {
        // GS1: two raw scans the server normalizes to the same item.
        const { collector } = mountQueuedCollector({
            wire: collectorWire({ check: () => ({ passes: true, message: null, code: '(01)09506000134352' }) }),
        });
        await settle();

        setOnline(false);
        await collector.handleDetectedCode('RAW-1');
        await collector.handleDetectedCode('RAW-2');
        await collector.handleDetectedCode('RAW-1');

        expect(collector.queuedCount).toBe(2);
        expect(collector.rejectionReasons).toContain('Duplicate codes are not allowed.');

        setOnline(true);
        await settle(8);

        expect(collector.items.map((item) => item.code)).toEqual(['(01)09506000134352']);
        expect(collector.failedScans.map((entry) => [entry.code, entry.text])).toEqual([
            ['RAW-2', 'Duplicate codes are not allowed.'],
        ]);
        expect(collector.rejectionReasons).toEqual([]);
    });

    it('counts waiting scans of one code as its quantity and adds them all on replay', async () => {
        const { collector, wire } = mountQueuedCollector({ quantity: true });
        await settle();

        setOnline(false);
        await collector.handleDetectedCode('Q-1');
        await collector.handleDetectedCode('Q-1');
        await collector.handleDetectedCode('Q-1');

        expect(collector.pendingRows()).toMatchObject([{ code: 'Q-1', qty: 3 }]);

        setOnline(true);
        await settle(10);

        expect(collector.items).toMatchObject([{ code: 'Q-1', qty: 3 }]);
        expect(wire.sets.at(-1).value).toEqual([{ code: 'Q-1', qty: 3 }]);
    });

    it('keeps maxItems at replay: waiting scans count toward it, and a full list fails the replay', async () => {
        const { collector } = mountQueuedCollector({ maxItems: 1, maxItemsMessage: 'Maximum of :max items reached.' });
        await settle();

        setOnline(false);
        await collector.handleDetectedCode('M-1');
        await collector.handleDetectedCode('M-2');

        expect(collector.queuedCount).toBe(1);
        expect(collector.rejectionReasons).toContain('Maximum of 1 items reached.');

        // The failed-list Retry path skips the scan-time check; the replay still holds the limit.
        collector.holdForQueue({ id: collector.offlineQueue.newScanId(), code: 'M-3', source: 'manual' });
        setOnline(true);
        await settle(10);

        expect(collector.items.map((item) => item.code)).toEqual(['M-1']);
        expect(collector.failedScans.map((entry) => [entry.code, entry.text])).toEqual([
            ['M-3', 'Maximum of 1 items reached.'],
        ]);
    });

    it('notifies the host hook with the scan id, and retries only the hook when it was lost after the check', async () => {
        let hookCalls = 0;
        const wire = collectorWire({
            hook: () => {
                if (++hookCalls === 1) throw { status: null };

                return null;
            },
        });
        const { collector } = mountQueuedCollector({ wire, wireScanHandler: true });
        await settle();

        setOnline(false);
        await collector.handleDetectedCode('H-1');
        setOnline(true);
        await settle(8);

        expect(wire.checks).toHaveLength(1);
        expect(wire.hooks).toHaveLength(1);
        expect(collector.items).toEqual([]);

        window.dispatchEvent(new Event('online'));
        await settle(8);

        expect(wire.checks).toHaveLength(1);
        expect(wire.hooks.map(([code]) => code)).toEqual(['H-1', 'H-1']);
        expect(wire.hooks[1][1]).toBe(wire.hooks[0][1]);
        expect(wire.hooks[0][1]).toBe(wire.checks[0].scanId);
        expect(collector.items.map((item) => item.code)).toEqual(['H-1']);
    });

    it('queues a live scan lost on the way under the same id', async () => {
        let checks = 0;
        const wire = collectorWire({
            check: ({ code }) => {
                if (++checks === 1) throw { status: null };

                return { passes: true, message: null, code };
            },
        });
        const { collector } = mountQueuedCollector({ wire });
        await settle();

        await collector.handleDetectedCode('L-1');

        expect(collector.items).toEqual([]);
        expect(collector.queuedCount).toBe(1);

        window.dispatchEvent(new Event('online'));
        await settle(8);

        expect(wire.checks.map((args) => args.scanId)).toEqual([wire.checks[0].scanId, wire.checks[0].scanId]);
        expect(collector.items.map((item) => item.code)).toEqual(['L-1']);
    });

    it('holds a live scan before the server answers, and destroying it mid-request does not drop the scan', async () => {
        let release = () => {};
        const gate = new Promise((resolve) => {
            release = resolve;
        });
        const wire = collectorWire({
            hook: () =>
                gate.then(() => {
                    throw { status: null };
                }),
        });
        const { collector } = mountQueuedCollector({ wire, wireScanHandler: true });
        await settle();

        const scan = collector.handleDetectedCode('LIVE-1');
        await settle(4);

        expect(collector.queuedCount).toBe(1);

        collector.destroy();
        release();
        await expect(scan).resolves.toEqual(expect.objectContaining({ code: 'LIVE-1' }));

        const next = collectorWire({ hook: () => null });
        mountQueuedCollector({ wire: next, wireScanHandler: true });
        await settle(8);

        expect(next.hooks.map(([code]) => code)).toContain('LIVE-1');
    });

    describe('a lost list commit', () => {
        function lostFirstCommit() {
            let commits = 0;
            const wire = collectorWire();
            wire.$commit = () => {
                commits += 1;

                return commits === 1 ? Promise.reject(new Error('lost')) : Promise.resolve();
            };

            return { wire, commits: () => commits };
        }

        async function drainWithLostCommit(context) {
            const { collector } = mountQueuedCollector({ wire: context.wire });
            await vi.advanceTimersByTimeAsync(10);

            setOnline(false);
            await collector.handleDetectedCode('C-1');
            setOnline(true);
            await vi.advanceTimersByTimeAsync(10);

            return collector;
        }

        afterEach(() => vi.useRealTimers());

        it('is committed again after a backoff, without running the item check again', async () => {
            vi.useFakeTimers();
            const context = lostFirstCommit();
            const collector = await drainWithLostCommit(context);

            expect(context.commits()).toBe(1);

            await vi.advanceTimersByTimeAsync(5000);

            expect(collector.items.map((item) => item.code)).toEqual(['C-1']);
            expect(context.commits()).toBe(2);
            expect(context.wire.checks).toHaveLength(1);
        });

        it('is committed again when the page comes back online, without waiting for the backoff', async () => {
            vi.useFakeTimers();
            const context = lostFirstCommit();
            const collector = await drainWithLostCommit(context);

            expect(context.commits()).toBe(1);

            window.dispatchEvent(new Event('online'));
            await vi.advanceTimersByTimeAsync(0);

            expect(context.commits()).toBe(2);
            expect(collector.stateDeferred).toBe(false);
            expect(context.wire.checks).toHaveLength(1);
        });
    });

    it('lost list commit: a page restored from the back/forward cache commits it again', async () => {
        vi.useFakeTimers();
        let commits = 0;
        const wire = collectorWire();
        wire.$commit = () => {
            commits += 1;

            return commits === 1 ? Promise.reject(new Error('lost')) : Promise.resolve();
        };
        const { collector } = mountQueuedCollector({ wire });
        await vi.advanceTimersByTimeAsync(10);
        setOnline(false);
        await collector.handleDetectedCode('P-1');
        setOnline(true);
        await vi.advanceTimersByTimeAsync(10);
        expect(commits).toBe(1);

        window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }));
        await vi.advanceTimersByTimeAsync(0);

        expect(commits).toBe(2);
        vi.useRealTimers();
    });

    describe('hidden collect-action modal', () => {
        function mountModalCollector({ open, offlineQueue = {}, wire = collectorWire() }) {
            const modal = document.createElement('div');
            modal.setAttribute('data-fi-modal-id', 'collect');
            if (open) modal.classList.add('fi-modal-open');
            const host = document.createElement('div');
            modal.appendChild(host);
            document.body.appendChild(modal);

            const collector = mountComponent(
                qrCollectorComponent({
                    state: [],
                    statePath: null,
                    hardwareScanner: false,
                    sound: false,
                    vibrate: false,
                    delayBetweenScansMs: 0,
                    hasItemRules: true,
                    componentKey: 'collect',
                    offline: 'queue',
                    offlineQueue: {
                        key: 'modal',
                        storage: 'memory',
                        fullMessage: 'Queue full.',
                        submitGuard: 'warn',
                        ...offlineQueue,
                    },
                }),
                { element: host, wire },
            );
            queueMounts.push(collector);

            return { collector, wire };
        }

        afterEach(() => vi.useRealTimers());

        const modalEvent = (type) =>
            window.dispatchEvent(new CustomEvent(type, { bubbles: true, detail: { id: 'collect' } }));

        it('does not replay once it is closed, until it opens again', async () => {
            const { collector, wire } = mountModalCollector({ open: true });
            await settle();

            setOnline(false);
            await collector.handleDetectedCode('HID-1');
            expect(collector.queuedCount).toBe(1);

            modalEvent('close-modal-quietly');
            setOnline(true);
            await settle(8);

            expect(wire.checks).toEqual([]);

            modalEvent('open-modal');
            await settle(8);

            expect(wire.checks.map((args) => args.code)).toEqual(['HID-1']);
        });

        it('does not let a retry timer replay it while it is closed', async () => {
            vi.useFakeTimers();
            let fail = true;
            const wire = collectorWire({
                check: ({ code }) => {
                    if (fail) throw { status: 503 };

                    return { passes: true, message: null, code };
                },
            });
            const { collector } = mountModalCollector({ open: true, wire });
            await vi.advanceTimersByTimeAsync(10);

            await collector.handleDetectedCode('HID-2');
            await vi.advanceTimersByTimeAsync(10);
            expect(wire.checks).toHaveLength(1);

            modalEvent('close-modal-quietly');
            fail = false;
            await vi.advanceTimersByTimeAsync(10 * 60 * 1000);

            expect(wire.checks).toHaveLength(1);
            expect(collector.queuedCount).toBe(1);

            modalEvent('open-modal');
            await vi.advanceTimersByTimeAsync(10);

            expect(wire.checks).toHaveLength(2);
            expect(collector.queuedCount).toBe(0);
        });

        it('does not replay scans stored before the page loaded into a modal that starts closed', async () => {
            const storage = resolveStorage('local');
            const key = `${QUEUE_PREFIX}modal-stored:${tabId()}`;
            storage.setItem(
                key,
                JSON.stringify([
                    {
                        id: 'stored-1',
                        code: 'OLD-1',
                        source: 'camera',
                        queuedAt: new Date().toISOString(),
                        enqueuedAt: Date.now(),
                    },
                ]),
            );

            try {
                const { wire } = mountModalCollector({
                    open: false,
                    offlineQueue: { key: 'modal-stored', storage: 'local' },
                });
                await settle(8);

                expect(wire.checks).toEqual([]);

                modalEvent('open-modal');
                await settle(8);

                expect(wire.checks.map((args) => args.code)).toEqual(['OLD-1']);
            } finally {
                storage.removeItem(key);
            }
        });
    });

    it('accepts online scans straight away with a live sync, like before', async () => {
        const { collector, wire } = mountQueuedCollector({ wireScanHandler: true });
        await settle();

        await collector.handleDetectedCode('N-1');

        expect(collector.items.map((item) => item.code)).toEqual(['N-1']);
        expect(wire.hooks).toEqual([['N-1', wire.checks[0].scanId, expect.any(String)]]);
        expect(wire.sets.at(-1)).toEqual({ path: 'data.codes', value: ['N-1'], live: true });
        expect(collector.queuedCount).toBe(0);
    });
});

describe('collector queue replay window', () => {
    beforeEach(() => setOnline(true));

    afterEach(() => {
        queueMounts.splice(0).forEach((collector) => collector.destroy());
        const memory = resolveStorage('memory');
        for (let index = memory.length - 1; index >= 0; index--) memory.removeItem(memory.key(index));
        setOnline(true);
    });

    const expired = 'This scan was held back too long ago and was not applied. Scan it again.';

    // The server refuses the hook for a stale queuedAt (CollectorHookReplayWindow).
    const staleWire = () =>
        collectorWire({
            hook: (code, scanId, queuedAt) =>
                queuedAt && Date.parse(queuedAt) < Date.now() - 24 * 60 * 60 * 1000
                    ? { passes: false, message: expired }
                    : null,
        });

    const replayStale = async (collector) => {
        setOnline(false);
        await collector.handleDetectedCode('OLD-1');
        const [held] = collector.offlineQueue.queue.pending();
        collector.offlineQueue.queue.update(held.id, {
            queuedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
        });
        setOnline(true);
        await settle(8);

        return held;
    };

    it('sends the queue time to a hook-only collector and puts a stale scan on the failed list', async () => {
        const wire = staleWire();
        const { collector } = mountQueuedCollector({ wire, wireScanHandler: true, hasItemRules: false });
        await settle();

        const held = await replayStale(collector, wire);

        expect(wire.checks).toEqual([]);
        expect(wire.hooks).toEqual([['OLD-1', held.id, expect.any(String)]]);
        expect(Date.parse(wire.hooks[0][2])).toBeLessThan(Date.now() - 2 * 24 * 60 * 60 * 1000);
        expect(collector.items).toEqual([]);
        expect(collector.failedScans.map((entry) => [entry.code, entry.text])).toEqual([['OLD-1', expired]]);
    });

    it('does the same in the collect action modal', async () => {
        const wire = staleWire();
        const { collector } = mountQueuedCollector({
            wire,
            wireScanHandler: true,
            hasItemRules: false,
            statePath: null,
        });
        await settle();

        const held = await replayStale(collector, wire);

        expect(wire.hooks).toEqual([['ACT-1', held.id, expect.any(String)]].map((call) => ['OLD-1', call[1], call[2]]));
        expect(collector.items).toEqual([]);
        expect(collector.failedScans.map((entry) => [entry.code, entry.text])).toEqual([['OLD-1', expired]]);
    });

    it('adds a fresh replayed scan whose hook answers nothing, as before', async () => {
        const wire = staleWire();
        const { collector } = mountQueuedCollector({ wire, wireScanHandler: true, hasItemRules: false });
        await settle();

        setOnline(false);
        await collector.handleDetectedCode('NEW-1');
        setOnline(true);
        await settle(8);

        expect(wire.hooks[0]).toHaveLength(3);
        expect(collector.items.map((item) => item.code)).toEqual(['NEW-1']);
        expect(collector.failedScans).toEqual([]);
    });

    it('queues and replays multi-code frames without double-calling handleCollectorScan', async () => {
        const wire = collectorWire({ hook: () => null });
        const { collector } = mountQueuedCollector({
            wire,
            wireScanHandler: true,
            multiCode: true,
            delayBetweenScansMs: 0,
        });
        await settle();

        // Online: wire hook runs once per item (not twice).
        await collector.handleDetectedFrame(['ON-1', 'ON-2']);
        expect(collector.items.map((item) => item.code)).toEqual(['ON-2', 'ON-1']);
        expect(wire.hooks.map(([code]) => code)).toEqual(['ON-1', 'ON-2']);

        // Offline: items hold in order and replay FIFO on reconnect.
        setOnline(false);
        await collector.handleDetectedFrame(['OFF-1', 'OFF-2']);
        expect(collector.queuedCount).toBe(2);
        expect(collector.items.map((item) => item.code)).toEqual(['ON-2', 'ON-1']);

        setOnline(true);
        await settle(8);
        expect(collector.queuedCount).toBe(0);
        expect(collector.items.map((item) => item.code)).toEqual(['OFF-2', 'OFF-1', 'ON-2', 'ON-1']);
        expect(wire.hooks.map(([code]) => code)).toEqual(['ON-1', 'ON-2', 'OFF-1', 'OFF-2']);
    });

    it('keeps session_expired pause banner when a multi-code frame arrives and restarts once unpaused', async () => {
        vi.useFakeTimers();
        let rejectWith419 = true;
        const wire = collectorWire({
            check: ({ code }) => {
                if (rejectWith419) throw { status: 419 };

                return { passes: true, message: null, code };
            },
        });
        const { collector } = mountQueuedCollector({ wire, multiCode: true });
        await vi.advanceTimersByTimeAsync(10);

        await collector.handleDetectedFrame(['EXP-1']);
        await vi.advanceTimersByTimeAsync(10);
        expect(collector.queuePaused).toBe('session_expired');

        // Another multi-code frame while paused keeps queuePaused='session_expired' instead of clearing & stalling.
        await collector.handleDetectedFrame(['EXP-2', 'EXP-3']);
        await vi.advanceTimersByTimeAsync(10);
        expect(collector.queuePaused).toBe('session_expired');
        expect(collector.queuedCount).toBe(3);

        // Once recovered and resumed, pending items replay.
        rejectWith419 = false;
        collector.resumeQueue();
        await vi.advanceTimersByTimeAsync(50);

        expect(collector.queuedCount).toBe(0);
        expect(collector.items.map((item) => item.code)).toEqual(['EXP-3', 'EXP-2', 'EXP-1']);

        // Unpaused online frame when queue already holds items still kicks replay after the loop.
        setOnline(false);
        await collector.handleDetectedFrame(['OFF-1']);
        expect(collector.queuedCount).toBe(1);
        setOnline(true);
        await collector.handleDetectedFrame(['ON-2', 'ON-3']);
        await vi.advanceTimersByTimeAsync(50);

        expect(collector.queuedCount).toBe(0);
        expect(collector.items.map((item) => item.code)).toEqual(['ON-3', 'ON-2', 'OFF-1', 'EXP-3', 'EXP-2', 'EXP-1']);
    });

    it('suppresses listed and pending duplicates while continuously in view in offline queue mode and avoids double queue-full rejections', async () => {
        vi.useFakeTimers();
        const { collector } = mountQueuedCollector({
            multiCode: true,
            allowDuplicates: false,
            delayBetweenScansMs: 1000,
            offlineQueue: { maxItems: 2, ttlMinutes: 720, lockSeconds: 120, submitGuard: 'block' },
        });
        await vi.advanceTimersByTimeAsync(10);

        // Online: Q-1 is listed; holding Q-1 continuously in view after cooldown does not spam Duplicate.
        await collector.handleDetectedFrame(['Q-1']);
        await vi.advanceTimersByTimeAsync(10);
        expect(collector.items.map((item) => item.code)).toEqual(['Q-1']);
        vi.advanceTimersByTime(1100);
        await collector.handleDetectedFrame(['Q-1']);
        expect(collector.rejectionReasons).toEqual([]);

        // Offline: Q-2 & Q-3 fill the queue (maxItems=2); Q-4 exceeds capacity and is recorded once (not twice).
        setOnline(false);
        await collector.handleDetectedFrame(['Q-1', 'Q-2', 'Q-3', 'Q-4']);
        expect(collector.heldScans.map((entry) => entry.code)).toEqual(['Q-2', 'Q-3']);
        expect(collector.rejectionReasons).toEqual(['Queue full.']);

        // While Q-2 stays continuously in view past cooldown, it does not emit Duplicate rejections.
        vi.advanceTimersByTime(1100);
        await collector.handleDetectedFrame(['Q-2', 'Q-3']);
        expect(collector.rejectionReasons).toEqual(['Queue full.']);

        // Removing Q-2 past grace and bringing it back rejects it once as Duplicate.
        await collector.handleDetectedFrame([]);
        vi.advanceTimersByTime(600);
        await collector.handleDetectedFrame(['Q-2']);
        expect(collector.rejectionReasons).toEqual(['Duplicate codes are not allowed.', 'Queue full.']);
    });
});

describe('collector parity and replay race fixes', () => {
    beforeEach(() => {
        vi.useRealTimers();
        setOnline(true);
    });

    afterEach(() => {
        queueMounts.splice(0).forEach((collector) => collector.destroy());
        const memory = resolveStorage('memory');
        for (let index = memory.length - 1; index >= 0; index--) memory.removeItem(memory.key(index));
        setOnline(true);
        vi.useRealTimers();
    });

    it('does not double-send an in-flight direct scan when kick runs mid-request, and drains queued followers after', async () => {
        let resolveFirst;
        let checkCount = 0;
        const wire = collectorWire({
            check: ({ code }) => {
                checkCount += 1;
                if (code === 'RACE-1' && checkCount === 1) {
                    return new Promise((resolve) => {
                        resolveFirst = resolve;
                    });
                }

                return { passes: true, message: null, code };
            },
        });
        const { collector } = mountQueuedCollector({ wire, wireScanHandler: true });
        await settle();

        const firstPromise = collector.handleDetectedCode('RACE-1');
        await settle(1);

        // Held while request is in flight so closing modal sees pending count = 1.
        expect(collector.queuedCount).toBe(1);

        // Enqueue a second scan and trigger online kick while first request is still open.
        await collector.dispatchQueuedScan('RACE-2', 'hardware');
        expect(collector.queuedCount).toBe(2);
        const kickPromise = collector.offlineQueue.kick({ force: true });
        await settle(2);

        // First scan must NOT have been sent a second time by the replayer.
        expect(wire.checks.map((c) => c.code)).toEqual(['RACE-1']);

        resolveFirst({ passes: true, message: null, code: 'RACE-1' });
        await firstPromise;
        await kickPromise;
        await settle(5);

        expect(collector.queuedCount).toBe(0);
        expect(collector.items.map((i) => i.code)).toEqual(['RACE-2', 'RACE-1']);
        expect(wire.checks.map((c) => c.code)).toEqual(['RACE-1', 'RACE-2']);
        expect(wire.hooks.map((h) => h[0])).toEqual(['RACE-1', 'RACE-2']);
    });

    it('propagates duplicate: true on qr-scan-replayed when the host hook deduplicates a replay', async () => {
        const wire = collectorWire({
            hook: () => ({ passes: true, duplicate: true }),
        });
        const replayed = [];
        const onReplay = (event) => replayed.push(event.detail);
        window.addEventListener('qr-scan-replayed', onReplay);

        try {
            const { collector } = mountQueuedCollector({ wire, wireScanHandler: true });
            await settle();

            setOnline(false);
            await collector.handleDetectedCode('DUP-1');
            expect(collector.queuedCount).toBe(1);

            setOnline(true);
            await settle(6);

            expect(replayed).toHaveLength(1);
            expect(replayed[0]).toMatchObject({
                value: 'DUP-1',
                passes: true,
                duplicate: true,
            });
        } finally {
            window.removeEventListener('qr-scan-replayed', onReplay);
        }
    });

    it('routes QrCollectAction item checks through checkCollectActionItem when actionName is configured', async () => {
        const actionChecks = [];
        const wire = {
            ...collectorWire(),
            checkCollectActionItem(actionName, code, scanId = null, queuedAt = null) {
                actionChecks.push({ actionName, code, scanId, queuedAt });

                if (code === 'RAW-1') {
                    return Promise.resolve({ passes: true, message: null, code: 'NORM-1' });
                }

                return Promise.resolve({ passes: true, message: null, code });
            },
        };

        const { collector } = mountQueuedCollector({
            wire,
            componentKey: null,
            statePath: null,
            actionName: 'collect',
            wireScanHandler: true,
        });
        await settle();

        // Direct online path uses checkCollectActionItem and normalizes code.
        await collector.handleDetectedCode('RAW-1');
        await settle(5);
        expect(collector.items.map((i) => i.code)).toEqual(['NORM-1']);
        expect(actionChecks[0]).toMatchObject({ actionName: 'collect', code: 'RAW-1' });
        expect(actionChecks[0].scanId).toBeTruthy();

        // Offline replay path also uses checkCollectActionItem with queuedAt.
        setOnline(false);
        await collector.handleDetectedCode('RAW-2');
        setOnline(true);
        await settle(6);

        expect(collector.items.map((i) => i.code)).toEqual(['RAW-2', 'NORM-1']);
        expect(actionChecks[1]).toMatchObject({ actionName: 'collect', code: 'RAW-2' });
        expect(actionChecks[1].queuedAt).toBeTruthy();
        expect(wire.checks).toEqual([]);
    });

    it('keeps flagged invalid scans when keepInvalid is dynamic without calling host hooks or failed summary announcements', async () => {
        const wire = collectorWire({
            check: ({ code }) =>
                code.startsWith('OK')
                    ? { passes: true, message: null, code }
                    : { passes: false, keep: true, code, message: 'Bad item.' },
        });
        const addedEvents = [];
        const onAdded = (event) => addedEvents.push(event.detail);
        window.addEventListener('qr-collector-item-added', onAdded);

        try {
            // Non-queued mode + wireScanHandler false, started without static keepInvalid flag (closure toggle)
            const host = document.createElement('div');
            document.body.appendChild(host);
            const live = mountComponent(
                qrCollectorComponent({
                    state: [],
                    statePath: 'data.codes',
                    hardwareScanner: false,
                    sound: false,
                    vibrate: false,
                    delayBetweenScansMs: 0,
                    hasItemRules: true,
                    quantity: true,
                    componentKey: 'form.codes',
                    duplicateMessage: 'Duplicate codes are not allowed.',
                    scanFailedMessage: 'Invalid.',
                }),
                { element: host, wire },
            );
            queueMounts.push(live);

            await live.handleDetectedCode('BAD-LIVE');
            expect(live.items[0]).toMatchObject({ code: 'BAD-LIVE', invalid: true, error: 'Bad item.' });
            expect(live.serializedState()).toEqual([{ code: 'BAD-LIVE', qty: 1 }]);
            expect(addedEvents).toEqual([]);

            // Quantity rescan that now passes clears invalid/error markers
            wire.checks.length = 0;
            const hostValid = document.createElement('div');
            document.body.appendChild(hostValid);
            const qtyWire = collectorWire({
                check: ({ code }) =>
                    qtyWire.checks.length === 1
                        ? { passes: false, keep: true, code, message: 'Needs label.' }
                        : { passes: true, message: null, code },
            });
            const qtyCollector = mountComponent(
                qrCollectorComponent({
                    state: [],
                    statePath: 'data.codes',
                    hardwareScanner: false,
                    sound: false,
                    vibrate: false,
                    delayBetweenScansMs: 0,
                    hasItemRules: true,
                    quantity: true,
                    componentKey: 'form.qty',
                    duplicateMessage: 'Duplicate codes are not allowed.',
                    scanFailedMessage: 'Invalid.',
                }),
                { element: hostValid, wire: qtyWire },
            );
            queueMounts.push(qtyCollector);

            await qtyCollector.handleDetectedCode('QTY-1');
            expect(qtyCollector.items[0]).toMatchObject({
                code: 'QTY-1',
                qty: 1,
                invalid: true,
                error: 'Needs label.',
            });
            await qtyCollector.handleDetectedCode('QTY-1');
            expect(qtyCollector.items[0].invalid).toBeUndefined();
            expect(qtyCollector.items[0].error).toBeUndefined();
            expect(qtyCollector.items[0].qty).toBe(2);

            // Queued mode with handleCollectorScan: invalid scan is kept flagged, not counted in queueFailedRun, and never hits handleCollectorScan.
            const { collector } = mountQueuedCollector({
                wire,
                wireScanHandler: true,
                queueFailedTitle: 'Not applied: :count',
                queueSentAnnouncement: 'Sent :count',
            });
            await settle();

            await collector.handleDetectedCode('BAD-ON');
            setOnline(false);
            await collector.handleDetectedCode('BAD-OFF');
            await collector.handleDetectedCode('OK-1');
            setOnline(true);
            await settle(8);

            expect(collector.queuedCount).toBe(0);
            expect(collector.failedScans).toEqual([]);
            expect(collector.queueFailedRun).toBe(0);
            expect(
                collector.items.map((i) => ({ code: i.code, invalid: Boolean(i.invalid), error: i.error ?? null })),
            ).toEqual([
                { code: 'OK-1', invalid: false, error: null },
                { code: 'BAD-OFF', invalid: true, error: 'Bad item.' },
                { code: 'BAD-ON', invalid: true, error: 'Bad item.' },
            ]);
            expect(wire.hooks.map((h) => h[0])).toEqual(['OK-1']);
        } finally {
            window.removeEventListener('qr-collector-item-added', onAdded);
        }
    });

    it('preserves duplicate: true on qr-scan-replayed when the host hook deduplicates a rejection', async () => {
        const wire = collectorWire({
            hook: () => ({ passes: false, message: 'Already processed as rejection.', duplicate: true }),
        });
        const replayed = [];
        const onReplay = (event) => replayed.push(event.detail);
        window.addEventListener('qr-scan-replayed', onReplay);

        try {
            const { collector } = mountQueuedCollector({ wire, wireScanHandler: true });
            await settle();

            setOnline(false);
            await collector.handleDetectedCode('REJ-DUP');
            setOnline(true);
            await settle(6);

            expect(replayed).toHaveLength(1);
            expect(replayed[0]).toMatchObject({
                value: 'REJ-DUP',
                passes: false,
                duplicate: true,
                message: 'Already processed as rejection.',
            });
        } finally {
            window.removeEventListener('qr-scan-replayed', onReplay);
        }
    });

    it('drains followers queued while an async navigator.locks replayer exited on inFlightDirectIds', async () => {
        let resolveFirst;
        let checkCount = 0;
        const originalLocks = navigator.locks;
        Object.defineProperty(navigator, 'locks', {
            configurable: true,
            value: {
                request(_name, _opts, fn) {
                    if (typeof _opts === 'function') return Promise.resolve(_opts({}));

                    return Promise.resolve().then(() => fn({}));
                },
            },
        });

        try {
            const wire = collectorWire({
                check: ({ code }) => {
                    checkCount += 1;
                    if (code === 'LOCK-1' && checkCount === 1) {
                        return new Promise((resolve) => {
                            resolveFirst = resolve;
                        });
                    }

                    return { passes: true, message: null, code };
                },
            });
            const { collector } = mountQueuedCollector({ wire, multiCode: true });
            await settle();

            const firstPromise = collector.handleDetectedFrame(['LOCK-1']);
            await settle(1);
            await collector.dispatchQueuedScan('LOCK-2', 'hardware');
            const kickMidLock = collector.offlineQueue.kick({ force: true });

            resolveFirst({ passes: true, message: null, code: 'LOCK-1' });
            await Promise.all([firstPromise, kickMidLock]);
            await settle(8);

            expect(collector.queuedCount).toBe(0);
            expect(collector.items.map((i) => i.code)).toEqual(['LOCK-2', 'LOCK-1']);
        } finally {
            Object.defineProperty(navigator, 'locks', { configurable: true, value: originalLocks });
        }
    });
});
