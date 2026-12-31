// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { qrFeedback } from '../camera/audio-feedback.js';
import qrScannerComponent from '../scanner/qr-scanner.js';
import { clearDocument, mountSkuField } from './alpine-test-harness.js';
import { resolveStorage } from '../offline/queue.js';

const seen = [];
const mounted = [];

function capture(name) {
    const events = [];
    const listener = (event) => events.push(event.detail);
    window.addEventListener(name, listener);
    seen.push([name, listener]);

    return events;
}

function setOnline(online) {
    Object.defineProperty(window.navigator, 'onLine', { configurable: true, get: () => online });
    window.dispatchEvent(new Event(online ? 'online' : 'offline'));
}

function mountQueued({ respond, offlineQueue = {}, ...options } = {}) {
    const result = mountSkuField(
        qrScannerComponent({
            statePath: 'data.sku',
            sound: false,
            vibrate: false,
            hardwareScanner: false,
            serverCheck: true,
            componentKey: 'form.sku',
            cooldownMs: 0,
            mode: 'continuous',
            offline: 'queue',
            offlineQueue: {
                key: 'k1',
                maxItems: 200,
                ttlMinutes: 720,
                lockSeconds: 120,
                storage: 'memory',
                fullMessage: 'Queue full.',
                ...offlineQueue,
            },
            ...options,
        }),
        { respond },
    );

    mounted.push(result.scanner);

    return result;
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => setOnline(true));

afterEach(() => {
    mounted.splice(0).forEach((scanner) => scanner.destroy());
    const memory = resolveStorage('memory');
    for (let index = memory.length - 1; index >= 0; index--) memory.removeItem(memory.key(index));
    clearDocument();
    seen.splice(0).forEach(([name, listener]) => window.removeEventListener(name, listener));
    setOnline(true);
});

describe('qrScanner offline queue', () => {
    it('holds scans made offline as pending and sends them in order, with their ids, once online', async () => {
        const { scanner, wire } = mountQueued({
            respond: (key, method, { code }) =>
                Promise.resolve({ passes: true, code, source: 'hardware', message: null, record_key: null }),
        });
        const queued = capture('qr-scan-queued');
        const replayed = capture('qr-scan-replayed');
        await settle();

        setOnline(false);
        const first = await scanner.handleScanResult('A-1', 'hardware');
        await scanner.handleScanResult('A-2', 'hardware');

        expect(first).toMatchObject({ passes: false, queued: true, code: 'A-1' });
        expect(wire.methodCalls).toEqual([]);
        expect(scanner.queuedCount).toBe(2);
        expect(scanner.value).not.toBe('A-1');
        expect(queued.map((event) => event.value)).toEqual(['A-1', 'A-2']);

        setOnline(true);
        await settle();
        await settle();

        expect(wire.methodCalls.map(([, , args]) => args.code)).toEqual(['A-1', 'A-2']);
        expect(wire.methodCalls[0][2]).toMatchObject({ scanId: first.scanId, queuedAt: expect.any(String) });
        expect(replayed.map((event) => [event.value, event.passes])).toEqual([
            ['A-1', true],
            ['A-2', true],
        ]);
        expect(scanner.queuedCount).toBe(0);
    });

    it('keeps a scan lost on the way under the same id and retries it', async () => {
        let calls = 0;
        const { scanner, wire } = mountQueued({
            respond: (key, method, { code }) =>
                ++calls === 1
                    ? Promise.reject({ status: null })
                    : Promise.resolve({
                          passes: true,
                          code,
                          source: 'manual',
                          message: null,
                          record_key: null,
                          duplicate: true,
                      }),
        });
        await settle();

        const result = await scanner.handleScanResult('B-1', 'manual');

        expect(result).toMatchObject({ queued: true });
        expect(scanner.queuedCount).toBe(1);
        await settle();
        expect(wire.methodCalls).toHaveLength(1);

        // Back online (or the backoff ran out): the same scan goes again.
        window.dispatchEvent(new Event('online'));
        await settle();

        expect(wire.methodCalls).toHaveLength(2);
        expect(wire.methodCalls[1][2].scanId).toBe(wire.methodCalls[0][2].scanId);
        expect(scanner.queuedCount).toBe(0);
    });

    it('rejects the new scan when the queue is full', async () => {
        const { scanner } = mountQueued({ respond: () => new Promise(() => {}), offlineQueue: { maxItems: 1 } });
        const rejected = capture('qr-scan-rejected');
        await settle();

        setOnline(false);
        await scanner.handleScanResult('C-1', 'manual');
        const second = await scanner.handleScanResult('C-2', 'manual');

        expect(second).toMatchObject({ passes: false, message: 'Queue full.' });
        expect(scanner.rejectionMessage).toBe('Queue full.');
        expect(rejected.map((event) => event.value)).toEqual(['C-2']);
        expect(scanner.queuedCount).toBe(1);
    });

    it('leaves banner mode untouched: no queue, no scan id', async () => {
        const { scanner, wire } = mountQueued({
            offline: 'banner',
            respond: (key, method, { code }) =>
                Promise.resolve({ passes: true, code, source: 'manual', message: null, record_key: null }),
        });

        await scanner.handleScanResult('D-1', 'manual');

        expect(scanner.offlineQueue).toBeNull();
        expect(wire.methodCalls).toEqual([['form.sku', 'handleScan', { code: 'D-1', source: 'manual' }]]);
    });
});

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function rejectedBy(message) {
    return (key, method, { code }) =>
        Promise.resolve({ passes: false, code, source: 'manual', message, record_key: null });
}

describe('qrScanner offline queue: what the operator sees', () => {
    it('lists a held scan the server refused, without a beep, a pause or touching the field, and announces the outcome once', async () => {
        const tones = vi.spyOn(qrFeedback, 'playTones').mockImplementation(() => {});
        const { scanner } = mountQueued({
            respond: rejectedBy('Out of stock'),
            pauseOnReject: true,
            errorFeedback: { sound: true, vibrate: [], flash: false },
        });
        const rejected = capture('qr-scan-rejected');
        await settle();

        setOnline(false);
        await scanner.handleScanResult('R-1', 'manual');
        scanner.value = 'typed later';
        setOnline(true);
        await pause(600);

        expect(scanner.failedScans).toEqual([expect.objectContaining({ code: 'R-1', text: 'Out of stock' })]);
        expect(scanner.queuedCount).toBe(0);
        expect(scanner.isPaused).toBe(false);
        expect(scanner.value).toBe('typed later');
        expect(scanner.rejectionReasons).toEqual([]);
        expect(rejected).toEqual([expect.objectContaining({ value: 'R-1', replayed: true })]);
        expect(tones).not.toHaveBeenCalled();
        expect(scanner.announcement).toBe('Scans not applied: 1');
        tones.mockRestore();
    });

    it('does not claim every scan was sent when one was refused', async () => {
        const { scanner } = mountQueued({
            respond: (key, method, { code }) =>
                Promise.resolve({
                    passes: code !== 'BAD',
                    code,
                    source: 'manual',
                    message: code === 'BAD' ? 'Out of stock' : null,
                    record_key: null,
                }),
        });
        await settle();

        setOnline(false);
        await scanner.handleScanResult('OK-1', 'manual');
        await scanner.handleScanResult('BAD', 'manual');
        setOnline(true);
        await settle();
        await settle();

        expect(scanner.failedScans.map((entry) => entry.code)).toEqual(['BAD']);
        expect(scanner.queueView()).toBe('synced');
        expect(scanner.queueHeadline()).toBe('Sent');
        expect(scanner.queueBadge()).toBe('1');
    });

    it('retries a failed scan as a new scan, and discards one on request', async () => {
        let reply = rejectedBy('Out of stock');
        const { scanner, wire } = mountQueued({ respond: (...args) => reply(...args) });
        const dropped = capture('qr-scan-queue-dropped');
        await settle();

        setOnline(false);
        await scanner.handleScanResult('F-1', 'manual');
        await scanner.handleScanResult('F-2', 'manual');
        setOnline(true);
        await settle();
        await settle();
        expect(scanner.failedScans.map((entry) => entry.code)).toEqual(['F-1', 'F-2']);

        const [first, second] = scanner.failedScans;
        reply = (key, method, { code }) =>
            Promise.resolve({ passes: true, code, source: 'manual', message: null, record_key: null });
        scanner.retryFailed(first.id);
        await settle();
        await settle();

        const retried = wire.methodCalls.filter(([, , args]) => args.code === 'F-1');
        expect(retried).toHaveLength(2);
        expect(retried[1][2].scanId).not.toBe(first.id);
        expect(scanner.failedScans.map((entry) => entry.code)).toEqual(['F-2']);

        scanner.discardFailed(second.id);

        expect(scanner.failedScans).toEqual([]);
        expect(dropped).toEqual([expect.objectContaining({ value: 'F-2', reason: 'discarded' })]);
    });

    it('retries all failed scans in FIFO order, stops cleanly when full, and discards all failed scans', async () => {
        let reply = rejectedBy('Temporary reject');
        const { scanner, wire } = mountQueued({
            offlineQueue: { maxItems: 2 },
            respond: (...args) => reply(...args),
        });
        const dropped = capture('qr-scan-queue-dropped');
        await settle();

        setOnline(false);
        await scanner.handleScanResult('B-1', 'manual');
        await scanner.handleScanResult('B-2', 'manual');
        setOnline(true);
        await settle();
        await settle();
        expect(scanner.failedScans.map((entry) => entry.code)).toEqual(['B-1', 'B-2']);

        // Stop cleanly when the pending queue cannot fit another failed scan.
        setOnline(false);
        scanner.offlineQueue.queue.enqueue({ id: 'hold-1', code: 'H-1', source: 'manual' });
        scanner.retryAllFailed();

        expect(scanner.failedScans.map((entry) => entry.code)).toEqual(['B-2']);
        expect(scanner.offlineQueue.queue.pending().map((entry) => entry.code)).toEqual(['H-1', 'B-1']);

        // Discarding all clears remaining failed entries and dispatches qr-scan-queue-dropped per item.
        scanner.failedOpen = true;
        scanner.discardAllFailed();
        expect(scanner.failedScans).toEqual([]);
        expect(scanner.failedOpen).toBe(false);
        expect(dropped).toEqual([expect.objectContaining({ value: 'B-2', reason: 'discarded' })]);

        // Re-enqueueing while online sends all failed items once in FIFO order.
        reply = (key, method, { code }) =>
            Promise.resolve({ passes: true, code, source: 'manual', message: null, record_key: null });
        setOnline(true);
        await settle();
        await settle();
        wire.methodCalls.length = 0;

        scanner.offlineQueue.queue.enqueue({ id: 'f1', code: 'R-1', source: 'manual' });
        scanner.offlineQueue.queue.fail('f1', { reason: 'rejected', message: 'No' });
        scanner.offlineQueue.queue.enqueue({ id: 'f2', code: 'R-2', source: 'manual' });
        scanner.offlineQueue.queue.fail('f2', { reason: 'error', message: 'Boom' });
        scanner.refreshQueueView();

        scanner.retryAllFailed();
        await settle();
        await settle();

        expect(wire.methodCalls.map(([, , args]) => args.code)).toEqual(['R-1', 'R-2']);
        expect(wire.methodCalls[0][2].scanId).not.toBe('f1');
        expect(wire.methodCalls[1][2].scanId).toBe('f2');
        expect(scanner.failedScans).toEqual([]);
    });

    it('preserves scanId when retrying ambiguous error or ledger_unavailable failures', async () => {
        let mode = 'fatal';
        const { scanner, wire } = mountQueued({
            respond: (key, method, { code }) => {
                if (mode === 'fatal') {
                    return Promise.reject({ status: 422, body: 'validation error' });
                }

                if (mode === 'ledger') {
                    return Promise.resolve({
                        passes: false,
                        checked: true,
                        ledger_unavailable: true,
                        code,
                        source: 'manual',
                        message: 'Ledger unavailable',
                    });
                }

                return Promise.resolve({ passes: true, code, source: 'manual', message: null, record_key: null });
            },
        });
        await settle();

        setOnline(false);
        await scanner.handleScanResult('E-1', 'manual');
        setOnline(true);
        await settle();
        await settle();

        const [failedError] = scanner.failedScans;
        expect(failedError.failureReason).toBe('error');

        mode = 'ledger';
        scanner.retryFailed(failedError.id);
        await settle();
        await settle();

        const [failedLedger] = scanner.failedScans;
        expect(failedLedger.id).toBe(failedError.id);
        expect(failedLedger.failureReason).toBe('ledger_unavailable');

        mode = 'ok';
        scanner.retryFailed(failedLedger.id);
        await settle();
        await settle();

        const calls = wire.methodCalls.filter(([, , args]) => args.code === 'E-1');
        expect(calls).toHaveLength(3);
        expect(calls[1][2].scanId).toBe(calls[0][2].scanId);
        expect(calls[2][2].scanId).toBe(calls[0][2].scanId);
        expect(scanner.failedScans).toEqual([]);
    });

    it('walks through offline, sending and sent', async () => {
        const open = [];
        const { scanner } = mountQueued({
            respond: (key, method, { code }) =>
                new Promise((resolve) =>
                    open.push(() => resolve({ passes: true, code, source: 'manual', message: null, record_key: null })),
                ),
        });
        await settle();

        setOnline(false);
        await scanner.handleScanResult('P-1', 'manual');
        await scanner.handleScanResult('P-2', 'manual');

        expect(scanner.queueView()).toBe('offline');
        expect(scanner.queueHeadline()).toBe('Offline. Scans are saved and sent later.');
        expect(scanner.queueBadge()).toBe('2');

        setOnline(true);
        await settle();

        expect(scanner.queueView()).toBe('syncing');
        expect(scanner.queueHeadline()).toBe('Sending 1 of 2');
        expect(scanner.queueBadge()).toBe('');

        open.shift()();
        await settle();

        expect(scanner.queueHeadline()).toBe('Sending 2 of 2');

        open.shift()();
        await settle();
        await settle();

        expect(scanner.queueView()).toBe('synced');
        expect(scanner.queueHeadline()).toBe('All sent');
        expect(scanner.queueBadge()).toBe('2');
    });

    it('says plainly when a single field holds a scan, and leaves its value alone', async () => {
        const { scanner } = mountQueued({ mode: 'single', respond: () => new Promise(() => {}) });
        await settle();

        setOnline(false);
        await scanner.handleScanResult('ONE-1', 'camera');

        expect(scanner.queueHeadline()).toBe('Held, will send automatically');
        expect(scanner.queueTone()).toBe('gray');
        expect(scanner.queueBadge()).toBe('');
        expect(scanner.value).not.toBe('ONE-1');
    });

    it('pauses with a prompt when the session expired, and Retry sends the scans again', async () => {
        let expired = true;
        const { scanner, wire } = mountQueued({
            respond: (key, method, { code }) =>
                expired
                    ? Promise.reject({ status: 419 })
                    : Promise.resolve({ passes: true, code, source: 'manual', message: null, record_key: null }),
        });
        const paused = capture('qr-scan-queue-paused');
        await settle();

        setOnline(false);
        await scanner.handleScanResult('S-1', 'manual');
        setOnline(true);
        await settle();
        await settle();

        expect(scanner.queueView()).toBe('paused');
        expect(scanner.queueTone()).toBe('danger');
        expect(scanner.queueHeadline()).toContain('Session expired');
        expect(paused).toEqual([expect.objectContaining({ reason: 'session_expired', queued: 1 })]);

        expired = false;
        scanner.resumeQueue();
        await settle();
        await settle();

        expect(scanner.queuedCount).toBe(0);
        expect(wire.methodCalls.at(-1)[2].scanId).toBe(wire.methodCalls[0][2].scanId);
    });

    it.each([419, 401, 403])(
        'pauses immediately on a live %i response, holds under the same scanId, and resumes cleanly',
        async (status) => {
            let blocked = true;
            const { scanner, wire } = mountQueued({
                respond: (_key, _method, { code }) =>
                    blocked
                        ? Promise.reject({ status })
                        : Promise.resolve({ passes: true, code, source: 'manual', message: null, record_key: null }),
            });
            const paused = capture('qr-scan-queue-paused');
            await settle();

            const expectedReason = status === 419 ? 'session_expired' : 'unauthorized';
            const held = await scanner.handleScanResult('LIVE-1', 'manual');

            expect(held).toMatchObject({ passes: false, queued: true });
            expect(scanner.queuedCount).toBe(1);
            expect(scanner.queuePaused).toBe(expectedReason);
            expect(paused).toEqual([expect.objectContaining({ reason: expectedReason, queued: 1 })]);
            expect(wire.methodCalls).toHaveLength(1);

            await settle();
            expect(wire.methodCalls).toHaveLength(1);

            blocked = false;
            scanner.resumeQueue();
            await settle();
            await settle();

            expect(scanner.queuedCount).toBe(0);
            expect(wire.methodCalls).toHaveLength(2);
            expect(wire.methodCalls[1][2].scanId).toBe(held.scanId);
        },
    );

    it('returns the full-queue rejection instead of queued: true on a live 419 when the queue is full', async () => {
        let rejectInFlight;
        const { scanner, wire } = mountQueued({
            offlineQueue: { maxItems: 1 },
            respond: () =>
                new Promise((_resolve, reject) => {
                    rejectInFlight = reject;
                }),
        });
        await settle();

        const pending = scanner.handleScanResult('OVER-1', 'manual');
        await settle();
        // Queue fills up (e.g. from another tab) while the live request is in flight.
        scanner.offlineQueue.add({ id: 'fill-id-1', code: 'FILL-1', source: 'manual' });

        rejectInFlight({ status: 419 });
        const result = await pending;

        expect(result.queued).toBeUndefined();
        expect(result.passes).toBe(false);
        expect(scanner.queuePaused).toBe('session_expired');
        expect(scanner.queuedCount).toBe(1);
        expect(wire.methodCalls).toHaveLength(1);
    });
});

describe('qrScanner offline queue: submit guard', () => {
    function withForm(scanner) {
        const form = document.createElement('form');
        const root = scanner.fieldElement();
        root.parentNode.insertBefore(form, root);
        form.appendChild(root);
        const submitted = vi.fn((event) => event.preventDefault());
        form.addEventListener('submit', submitted);

        return {
            submit: () => form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })),
            submitted,
        };
    }

    it('blocks a submit while scans are held, says why, and lets it through once they are sent', async () => {
        const { scanner } = mountQueued({
            respond: (key, method, { code }) =>
                Promise.resolve({ passes: true, code, source: 'manual', message: null, record_key: null }),
        });
        const { submit, submitted } = withForm(scanner);
        await settle();

        setOnline(false);
        await scanner.handleScanResult('G-1', 'manual');
        submit();

        expect(submitted).not.toHaveBeenCalled();
        expect(scanner.submitNotice).toBe(
            'Scans are still waiting to be sent (1). Wait until they are sent, then save.',
        );

        setOnline(true);
        await settle();
        await settle();
        submit();

        expect(scanner.submitNotice).toBe('');
        expect(submitted).toHaveBeenCalledTimes(1);
    });

    it('only asks in warn mode, and not at all when off', async () => {
        window.confirm = vi.fn(() => true);
        const warn = mountQueued({ respond: () => new Promise(() => {}), offlineQueue: { submitGuard: 'warn' } });
        const guarded = withForm(warn.scanner);
        await settle();

        setOnline(false);
        await warn.scanner.handleScanResult('W-1', 'manual');
        guarded.submit();

        expect(window.confirm).toHaveBeenCalledWith(
            'Scans are still waiting to be sent (1). Saving now leaves them out. Save anyway?',
        );
        expect(guarded.submitted).toHaveBeenCalledTimes(1);

        clearDocument();
        window.confirm = vi.fn();
        const off = mountQueued({
            respond: () => new Promise(() => {}),
            offlineQueue: { submitGuard: 'off', key: 'k2' },
        });
        const free = withForm(off.scanner);
        await settle();
        await off.scanner.handleScanResult('O-1', 'manual');
        free.submit();

        expect(window.confirm).not.toHaveBeenCalled();
        expect(free.submitted).toHaveBeenCalledTimes(1);
    });
});
