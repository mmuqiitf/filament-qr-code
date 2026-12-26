// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import qrScannerComponent from '../scanner/qr-scanner.js';
import { inputRouter } from '../hardware/input-router.js';
import { clearDocument, mountOnMarkup } from './alpine-test-harness.js';

const accepted = (code) => ({ passes: true, code, source: 'hardware', message: null, record_key: null });
const rejected = (code, message) => ({ passes: false, code, source: 'hardware', message, record_key: null });

function deferred() {
    let resolve;
    const promise = new Promise((done) => {
        resolve = done;
    });

    return { promise, resolve };
}

function mountContinuous({ respond = (key, method, { code }) => Promise.resolve(accepted(code)), ...options } = {}) {
    const { component: scanner, wire } = mountOnMarkup(
        '<div data-field-name="sku"><input type="text" wire:model="data.sku"><div data-qr-scanner-panel></div></div>',
        qrScannerComponent({
            statePath: 'data.sku',
            sound: false,
            vibrate: false,
            hardwareScanner: false,
            serverCheck: true,
            componentKey: 'form.sku',
            cooldownMs: 0,
            mode: 'continuous',
            successFeedback: { sound: false, vibrate: [], flash: false },
            errorFeedback: { sound: false, vibrate: [], flash: false },
            ...options,
        }),
        { selector: '[data-field-name="sku"]', respond },
    );

    return { scanner, wire };
}

const cleanups = [];

function captureEvents(name) {
    const seen = [];
    const record = (event) => seen.push(event.detail);
    window.addEventListener(name, record);
    cleanups.push(() => window.removeEventListener(name, record));

    return seen;
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

afterEach(() => {
    cleanups.splice(0).forEach((cleanup) => cleanup());
    inputRouter().destroy();
    clearDocument();
});

describe('QrScanner continuous mode', () => {
    it('continuous mode keeps state empty and calls onScanned per accepted code', async () => {
        const { scanner, wire } = mountContinuous();
        const acceptedEvents = captureEvents('qr-scan-accepted');

        for (const code of ['A-1', 'A-2', 'A-3']) {
            await scanner.handleScanResult(code, 'hardware');

            expect(scanner.value).toBe('');
        }

        expect(wire.methodCalls.map(([, method, { code }]) => [method, code])).toEqual([
            ['handleScan', 'A-1'],
            ['handleScan', 'A-2'],
            ['handleScan', 'A-3'],
        ]);
        expect(acceptedEvents.map(({ value, mode }) => [value, mode])).toEqual([
            ['A-1', 'continuous'],
            ['A-2', 'continuous'],
            ['A-3', 'continuous'],
        ]);
    });

    it('last_code display keeps the code', async () => {
        const { scanner } = mountContinuous({ continuousDisplay: 'last_code' });

        await scanner.handleScanResult('A-1', 'hardware');

        expect(scanner.value).toBe('A-1');
    });

    it('reject shows the message and keeps scanning', async () => {
        const { scanner, wire } = mountContinuous({
            respond: (key, method, { code }) =>
                Promise.resolve(code === 'BAD' ? rejected(code, 'Unknown code.') : accepted(code)),
        });

        await scanner.handleScanResult('BAD', 'hardware');

        expect(scanner.rejectionMessage).toBe('Unknown code.');
        expect(scanner.isPaused).toBe(false);

        await scanner.handleScanResult('A-1', 'hardware');

        expect(scanner.rejectionMessage).toBe('');
        expect(wire.methodCalls).toHaveLength(2);
    });

    it('pauseOnReject refuses scans until resumed and emits qr-scan-paused and qr-scan-resumed', async () => {
        const { scanner, wire } = mountContinuous({
            pauseOnReject: true,
            respond: (key, method, { code }) => Promise.resolve(rejected(code, 'Unknown code.')),
        });
        const paused = captureEvents('qr-scan-paused');
        const resumed = captureEvents('qr-scan-resumed');

        await scanner.handleScanResult('BAD', 'hardware');
        const ignored = await scanner.handleScanResult('NEXT', 'hardware');

        expect(scanner.isPaused).toBe(true);
        expect(ignored.ignored).toBe(true);
        expect(wire.methodCalls).toHaveLength(1);
        expect(paused).toEqual([{ field: 'sku' }]);

        scanner.resumeScanning();

        expect(scanner.isPaused).toBe(false);
        expect(scanner.rejectionMessage).toBe('');
        expect(resumed).toEqual([{ field: 'sku' }]);
    });

    it('camera modal closes after each accepted scan by default', async () => {
        const { scanner } = mountContinuous();
        const calls = [];
        scanner.isModalOpen = true;
        scanner.isScanning = true;
        scanner.html5Qrcode = {
            pause: () => calls.push('pause'),
            resume: () => calls.push('resume'),
            stop: () => {
                calls.push('stop');

                return Promise.resolve();
            },
        };

        await scanner.onCameraDecode('A-1');
        await flush();

        expect(calls).toEqual(['pause', 'stop']);
        expect(scanner.isModalOpen).toBe(false);
    });

    it('keepCameraOpen resumes the camera instead', async () => {
        const { scanner } = mountContinuous({ keepCameraOpen: true });
        const calls = [];
        scanner.isModalOpen = true;
        scanner.html5Qrcode = { pause: () => calls.push('pause'), resume: () => calls.push('resume') };

        await scanner.onCameraDecode('A-1');

        expect(calls).toEqual(['pause', 'resume']);
        expect(scanner.isModalOpen).toBe(true);
    });

    it('keeps the camera paused after a reject with pauseOnReject until resumed', async () => {
        const { scanner } = mountContinuous({
            pauseOnReject: true,
            respond: (key, method, { code }) => Promise.resolve(rejected(code, 'Unknown code.')),
        });
        const calls = [];
        scanner.isModalOpen = true;
        scanner.html5Qrcode = { pause: () => calls.push('pause'), resume: () => calls.push('resume') };

        await scanner.onCameraDecode('BAD');

        expect(calls).toEqual(['pause']);

        scanner.resumeScanning();

        expect(calls).toEqual(['pause', 'resume']);
    });

    it('a burst during a check is queued and replayed', async () => {
        const pending = deferred();
        const { scanner, wire } = mountContinuous({
            respond: (key, method, { code }) => (code === 'A-1' ? pending.promise : Promise.resolve(accepted(code))),
        });

        const first = scanner.handleScanResult('A-1', 'hardware');

        expect(scanner.holdScan('A-2', 'hardware')).toBe(true);

        pending.resolve(accepted('A-1'));
        await first;
        await flush();

        expect(wire.methodCalls.map(([, , { code }]) => code)).toEqual(['A-1', 'A-2']);
    });

    it('a second burst during a check is dropped with qr-scan-dropped', async () => {
        const pending = deferred();
        const { scanner } = mountContinuous({ respond: () => pending.promise });
        const dropped = captureEvents('qr-scan-dropped');

        scanner.handleScanResult('A-1', 'hardware');
        scanner.holdScan('A-2', 'hardware');

        expect(scanner.holdScan('A-3', 'hardware')).toBe(true);
        expect(dropped).toEqual([{ value: 'A-3', field: 'sku', source: 'hardware' }]);

        pending.resolve(accepted('A-1'));
    });

    it('a queued code is dropped when the field pauses', async () => {
        const pending = deferred();
        const { scanner, wire } = mountContinuous({ pauseOnReject: true, respond: () => pending.promise });
        const dropped = captureEvents('qr-scan-dropped');

        const first = scanner.handleScanResult('BAD', 'hardware');
        scanner.holdScan('A-2', 'hardware');
        pending.resolve(rejected('BAD', 'Unknown code.'));
        await first;
        await flush();

        expect(wire.methodCalls).toHaveLength(1);
        expect(dropped).toEqual([{ value: 'A-2', field: 'sku', source: 'hardware' }]);
    });

    it('single mode never holds a burst', () => {
        const { scanner } = mountContinuous({ mode: 'single' });

        expect(scanner.holdScan('A-1', 'hardware')).toBe(false);
    });

    it('continuous multiCode handles every unique non-cooldown hit in a frame and stops on pauseOnReject', async () => {
        const { scanner, wire } = mountContinuous({
            multiCode: true,
            keepCameraOpen: true,
            cooldownMs: 300,
        });
        const calls = [];
        scanner.isModalOpen = true;
        scanner.html5Qrcode = { pause: () => calls.push('pause'), resume: () => calls.push('resume') };

        await scanner.onCameraDecodeFrame([{ decodedText: 'A-1' }, { decodedText: 'A-2' }, { decodedText: 'A-1' }]);

        expect(wire.methodCalls.map(([, , { code }]) => code)).toEqual(['A-1', 'A-2']);
        expect(calls).toEqual(['pause', 'resume']);

        // Second frame immediately after: A-1 and A-2 are on per-code cooldown, A-3 passes.
        await scanner.onCameraDecodeFrame(['A-1', 'A-2', 'A-3']);
        expect(wire.methodCalls.map(([, , { code }]) => code)).toEqual(['A-1', 'A-2', 'A-3']);

        // Single mode still processes only one primary hit even when multiCode is true.
        const single = mountContinuous({ mode: 'single', multiCode: true });
        single.scanner.isModalOpen = true;
        single.scanner.html5Qrcode = { pause: () => {}, resume: () => {}, stop: () => Promise.resolve() };
        await single.scanner.onCameraDecodeFrame(['S-1', 'S-2']);
        expect(single.wire.methodCalls.map(([, , { code }]) => code)).toEqual(['S-1']);

        // pauseOnReject stops mid-frame after the first rejected code.
        const paused = mountContinuous({
            multiCode: true,
            pauseOnReject: true,
            keepCameraOpen: true,
            respond: (key, method, { code }) =>
                Promise.resolve(code === 'BAD' ? rejected(code, 'Bad') : accepted(code)),
        });
        paused.scanner.isModalOpen = true;
        paused.scanner.html5Qrcode = { pause: () => {}, resume: () => {} };
        await paused.scanner.onCameraDecodeFrame(['GOOD-1', 'BAD', 'GOOD-2']);
        expect(paused.wire.methodCalls.map(([, , { code }]) => code)).toEqual(['GOOD-1', 'BAD']);
        expect(paused.scanner.isPaused).toBe(true);
    });

    it('replays a hardware burst held mid-multi-code frame after the frame loop completes without dropping it', async () => {
        let resolveFirst;
        const resolvers = new Map();
        const { scanner, wire } = mountContinuous({
            multiCode: true,
            keepCameraOpen: true,
            cooldownMs: 0,
            respond: (key, method, { code }) =>
                new Promise((resolve) => {
                    resolvers.set(code, resolve);
                    if (code === 'CAM-1') resolveFirst = resolve;
                }),
        });
        const dropped = [];
        window.addEventListener('qr-scan-dropped', (event) => dropped.push(event.detail));
        scanner.isModalOpen = true;
        scanner.html5Qrcode = { pause: () => {}, resume: () => {} };

        const framePromise = scanner.onCameraDecodeFrame(['CAM-1', 'CAM-2']);

        // Hardware burst arrives while CAM-1 check is still in flight; second burst overflows once.
        expect(scanner.holdScan('GUN-1', 'hardware')).toBe(true);
        expect(scanner.holdScan('GUN-2', 'hardware')).toBe(true);
        expect(dropped).toEqual([{ value: 'GUN-2', field: 'sku', source: 'hardware' }]);

        resolveFirst(accepted('CAM-1'));
        while (!resolvers.has('CAM-2')) {
            await new Promise((resolve) => setTimeout(resolve, 0));
        }
        resolvers.get('CAM-2')(accepted('CAM-2'));
        await framePromise;

        // Replay schedules on $nextTick after the frame loop ends and processes GUN-1 cleanly.
        while (!resolvers.has('GUN-1')) {
            await new Promise((resolve) => setTimeout(resolve, 0));
        }
        resolvers.get('GUN-1')(accepted('GUN-1'));
        await new Promise((resolve) => setTimeout(resolve, 0));

        expect(wire.methodCalls.map(([, , { code, source }]) => [code, source])).toEqual([
            ['CAM-1', 'camera'],
            ['CAM-2', 'camera'],
            ['GUN-1', 'hardware'],
        ]);
    });
});
