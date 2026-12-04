// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import qrScannerComponent from './qr-scanner.js';
import { clearDocument, mountSkuField } from './alpine-test-harness.js';

const seen = [];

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
    return mountSkuField(qrScannerComponent({
        statePath: 'data.sku',
        sound: false,
        vibrate: false,
        hardwareScanner: false,
        serverCheck: true,
        componentKey: 'form.sku',
        cooldownMs: 0,
        mode: 'continuous',
        offline: 'queue',
        offlineQueue: { key: 'k1', maxItems: 200, ttlMinutes: 720, lockSeconds: 120, storage: 'memory', fullMessage: 'Queue full.', ...offlineQueue },
        ...options,
    }), { respond });
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => setOnline(true));

afterEach(() => {
    clearDocument();
    seen.splice(0).forEach(([name, listener]) => window.removeEventListener(name, listener));
    setOnline(true);
});

describe('qrScanner offline queue', () => {
    it('holds scans made offline as pending and sends them in order, with their ids, once online', async () => {
        const { scanner, wire } = mountQueued({
            respond: (key, method, { code }) => Promise.resolve({ passes: true, code, source: 'hardware', message: null, record_key: null }),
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
        expect(replayed.map((event) => [event.value, event.passes])).toEqual([['A-1', true], ['A-2', true]]);
        expect(scanner.queuedCount).toBe(0);
    });

    it('keeps a scan lost on the way under the same id and retries it', async () => {
        let calls = 0;
        const { scanner, wire } = mountQueued({
            respond: (key, method, { code }) => (++calls === 1
                ? Promise.reject({ status: null })
                : Promise.resolve({ passes: true, code, source: 'manual', message: null, record_key: null, duplicate: true })),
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
            respond: (key, method, { code }) => Promise.resolve({ passes: true, code, source: 'manual', message: null, record_key: null }),
        });

        await scanner.handleScanResult('D-1', 'manual');

        expect(scanner.offlineQueue).toBeNull();
        expect(wire.methodCalls).toEqual([['form.sku', 'handleScan', { code: 'D-1', source: 'manual' }]]);
    });
});
