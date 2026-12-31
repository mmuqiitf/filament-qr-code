import { describe, expect, it, vi, afterEach } from 'vitest';
import qrCollectorComponent from '../collector/qr-collector.js';
import { qrFeedback } from '../camera/audio-feedback.js';

function makeCollector(overrides = {}) {
    return qrCollectorComponent({
        state: null,
        statePath: null,
        allowDuplicates: true,
        delayBetweenScansMs: 0,
        ...overrides,
    });
}

function stubWindow() {
    const dispatched = [];
    globalThis.window = {
        dispatchEvent: (event) => {
            dispatched.push(event);
            return true;
        },
    };
    globalThis.CustomEvent = class CustomEvent {
        constructor(type, options = {}) {
            this.type = type;
            this.detail = options.detail;
        }
    };
    return dispatched;
}

afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    delete globalThis.window;
    delete globalThis.CustomEvent;
});

describe('collector server-notify channel', () => {
    it('prefers the Livewire hook and skips the event when defined', () => {
        const dispatched = stubWindow();
        const collector = makeCollector({ wireScanHandler: true });
        const wire = { handleCollectorScan: vi.fn(), set: vi.fn() };
        collector.$wire = wire;

        collector.handleDetectedCode('PRD-1');

        expect(wire.handleCollectorScan).toHaveBeenCalledTimes(1);
        expect(wire.handleCollectorScan).toHaveBeenCalledWith('PRD-1');
        expect(dispatched).toEqual([]);
    });

    it('prioritizes itemAcceptHandler over wireScanHandler and skips window events', () => {
        const dispatched = stubWindow();
        const collector = makeCollector({
            itemAcceptHandler: true,
            wireScanHandler: true,
            componentKey: 'form.codes',
        });
        const wire = {
            handleCollectorScan: vi.fn(),
            callSchemaComponentMethod: vi.fn().mockResolvedValue({ passes: true, message: null }),
            set: vi.fn(),
        };
        collector.$wire = wire;

        collector.handleDetectedCode('PRD-9');

        expect(wire.callSchemaComponentMethod).toHaveBeenCalledWith('form.codes', 'acceptCollectorItem', {
            code: 'PRD-9',
        });
        expect(wire.handleCollectorScan).not.toHaveBeenCalled();
        expect(dispatched).toEqual([]);

        // Missing componentKey with itemAcceptHandler must still not fall back to handleCollectorScan or window events.
        const keyless = makeCollector({ itemAcceptHandler: true, wireScanHandler: true, componentKey: null });
        keyless.$wire = { handleCollectorScan: vi.fn(), callSchemaComponentMethod: vi.fn(), set: vi.fn() };
        keyless.handleDetectedCode('PRD-10');
        expect(keyless.$wire.handleCollectorScan).not.toHaveBeenCalled();
        expect(keyless.$wire.callSchemaComponentMethod).not.toHaveBeenCalled();
        expect(dispatched).toEqual([]);
    });

    it('uses the window event with a real Livewire $wire proxy when the host has no hook (#35)', () => {
        const dispatched = stubWindow();
        const collector = makeCollector();
        const calls = [];
        // Livewire's $wire answers every property with a callable proxy.
        collector.$wire = new Proxy(
            {},
            {
                get:
                    (_, name) =>
                    (...args) =>
                        calls.push([name, ...args]),
            },
        );

        collector.handleDetectedCode('PRD-3');

        expect(calls.map(([name]) => name)).not.toContain('handleCollectorScan');
        expect(dispatched.map((event) => event.type)).toEqual(['qr-collector-item-added']);
    });

    it('falls back to the window event when no Livewire hook exists', () => {
        const dispatched = stubWindow();
        const collector = makeCollector();
        collector.$wire = { set: vi.fn() };

        collector.handleDetectedCode('PRD-2');

        expect(dispatched).toHaveLength(1);
        expect(dispatched[0].type).toBe('qr-collector-item-added');
        expect(dispatched[0].detail).toEqual({ code: 'PRD-2' });
    });

    it('still syncs entangled state on either channel', () => {
        stubWindow();
        const withHook = makeCollector({ statePath: 'data.codes', wireScanHandler: true });
        withHook.$wire = { handleCollectorScan: vi.fn(), set: vi.fn() };
        withHook.handleDetectedCode('A-1');
        expect(withHook.$wire.set).toHaveBeenCalledWith('data.codes', ['A-1']);

        const withEvent = makeCollector({ statePath: 'data.codes' });
        withEvent.$wire = { set: vi.fn() };
        withEvent.handleDetectedCode('B-1');
        expect(withEvent.$wire.set).toHaveBeenCalledWith('data.codes', ['B-1']);
    });

    it('asks item rules before adding a code, and skips a rejection', async () => {
        const dispatched = stubWindow();
        const accepted = makeCollector({
            hasItemRules: true,
            componentKey: 'form.codes',
            wireScanHandler: true,
            delayBetweenScansMs: 0,
        });
        const wire = {
            handleCollectorScan: vi.fn(),
            set: vi.fn(),
            callSchemaComponentMethod: vi.fn().mockResolvedValue({ passes: true, message: null }),
        };
        accepted.$wire = wire;

        await accepted.handleDetectedCode('PRD-1');

        expect(wire.callSchemaComponentMethod).toHaveBeenCalledWith('form.codes', 'checkCollectorItem', {
            code: 'PRD-1',
        });
        expect(wire.handleCollectorScan).toHaveBeenCalledTimes(1);
        expect(wire.handleCollectorScan).toHaveBeenCalledWith('PRD-1');
        expect(accepted.items).toHaveLength(1);
        expect(dispatched).toEqual([]);

        const normalized = makeCollector({
            hasItemRules: true,
            componentKey: 'form.codes',
            wireScanHandler: true,
            delayBetweenScansMs: 0,
        });
        const normalizedWire = {
            handleCollectorScan: vi.fn(),
            set: vi.fn(),
            callSchemaComponentMethod: vi.fn().mockResolvedValue({
                passes: true,
                message: null,
                code: '(01)09506000134352(17)261231',
            }),
        };
        normalized.$wire = normalizedWire;

        await normalized.handleDetectedCode('010950600013435217261231');

        expect(normalizedWire.callSchemaComponentMethod).toHaveBeenCalledWith('form.codes', 'checkCollectorItem', {
            code: '010950600013435217261231',
        });
        expect(normalizedWire.handleCollectorScan).toHaveBeenCalledWith('(01)09506000134352(17)261231');
        expect(normalized.items[0].code).toBe('(01)09506000134352(17)261231');

        const rejected = makeCollector({
            hasItemRules: true,
            componentKey: 'form.codes',
            wireScanHandler: true,
            delayBetweenScansMs: 0,
        });
        const rejectWire = {
            handleCollectorScan: vi.fn(),
            set: vi.fn(),
            callSchemaComponentMethod: vi.fn().mockResolvedValue({ passes: false, message: 'Unknown code' }),
        };
        rejected.$wire = rejectWire;

        await rejected.handleDetectedCode('NOPE');

        expect(rejectWire.handleCollectorScan).not.toHaveBeenCalled();
        expect(rejected.items).toHaveLength(0);
        expect(dispatched).toEqual([]);
    });

    it('rejects an item-rules scan that cannot reach the server', async () => {
        const dispatched = stubWindow();
        const collector = makeCollector({ hasItemRules: true, wireScanHandler: true, delayBetweenScansMs: 0 });
        const wire = { handleCollectorScan: vi.fn(), set: vi.fn(), callSchemaComponentMethod: vi.fn() };
        collector.$wire = wire;

        await collector.handleDetectedCode('PRD-1');

        expect(wire.callSchemaComponentMethod).not.toHaveBeenCalled();
        expect(wire.handleCollectorScan).not.toHaveBeenCalled();
        expect(collector.items).toHaveLength(0);
        expect(dispatched).toEqual([]);
    });

    it('throttles bursts so one scan yields one delivery', () => {
        stubWindow();
        const collector = makeCollector({ delayBetweenScansMs: 1200, wireScanHandler: true });
        const wire = { handleCollectorScan: vi.fn(), set: vi.fn() };
        collector.$wire = wire;

        collector.handleDetectedCode('PRD-3');
        collector.handleDetectedCode('PRD-3');

        expect(wire.handleCollectorScan).toHaveBeenCalledTimes(1);
        expect(collector.items).toHaveLength(1);
    });
});

describe('collector normalizeWith presets', () => {
    it('applies the presets before duplicates are checked and the code is added', () => {
        const dispatched = stubWindow();
        const collector = makeCollector({
            allowDuplicates: false,
            normalize: { trim: true, uppercase: true, stripPrefixes: [']C1'] },
        });

        collector.handleDetectedCode(' ]C1sku-1 ');
        collector.handleDetectedCode('sku-1');

        expect(collector.items).toHaveLength(1);
        expect(collector.items[0].code).toBe('SKU-1');
        expect(dispatched).toHaveLength(1);
        expect(dispatched[0].detail).toEqual({ code: 'SKU-1' });
    });
});

describe('collector multi-code frames', () => {
    it('adds all unique codes from one frame with one feedback beep, one state sync, and a batch announcement', async () => {
        const dispatched = stubWindow();
        const triggerSpy = vi.spyOn(qrFeedback, 'trigger').mockImplementation(() => {});
        const collector = makeCollector({
            statePath: 'data.codes',
            multiCode: true,
            allowDuplicates: false,
            sound: true,
            vibrate: false,
            delayBetweenScansMs: 1200,
            normalize: { trim: true, uppercase: true },
        });
        collector.$wire = { set: vi.fn() };

        await collector.handleDetectedFrame([
            { decodedText: ' prd-1 ' },
            { decodedText: 'PRD-1' },
            { decodedText: 'prd-2' },
            { decodedText: 'prd-3' },
        ]);

        expect(collector.items.map((item) => item.code)).toEqual(['PRD-3', 'PRD-2', 'PRD-1']);
        expect(collector.$wire.set).toHaveBeenCalledTimes(1);
        expect(collector.$wire.set).toHaveBeenCalledWith('data.codes', ['PRD-3', 'PRD-2', 'PRD-1']);
        expect(dispatched.map((event) => event.detail)).toEqual([
            { code: 'PRD-1' },
            { code: 'PRD-2' },
            { code: 'PRD-3' },
        ]);
        expect(triggerSpy).toHaveBeenCalledTimes(1);
        expect(collector.announcement).toBe('Added 3 items (3 total)');
    });

    it('uses per-code cooldown and suppresses duplicate spam while codes remain in view', async () => {
        vi.useFakeTimers();
        stubWindow();
        const collector = makeCollector({
            statePath: 'data.codes',
            multiCode: true,
            allowDuplicates: false,
            delayBetweenScansMs: 1200,
        });
        collector.$wire = { set: vi.fn() };

        await collector.handleDetectedFrame(['PRD-1', 'PRD-2']);
        expect(collector.items.map((item) => item.code)).toEqual(['PRD-2', 'PRD-1']);

        // 200ms later: PRD-1 and PRD-2 are still cooling down, PRD-3 is added immediately.
        vi.advanceTimersByTime(200);
        await collector.handleDetectedFrame(['PRD-1', 'PRD-2', 'PRD-3']);
        expect(collector.items.map((item) => item.code)).toEqual(['PRD-3', 'PRD-2', 'PRD-1']);
        expect(collector.rejectionReasons).toEqual([]);

        // After cooldown elapses while PRD-1/PRD-2 stay continuously in view, do not spam Duplicate rejections.
        vi.advanceTimersByTime(1200);
        await collector.handleDetectedFrame(['PRD-1', 'PRD-2', 'PRD-3']);
        expect(collector.rejectionReasons).toEqual([]);

        // Once PRD-1 leaves the frame and later re-enters, reject it once as duplicate.
        await collector.handleDetectedFrame(['PRD-2']);
        vi.advanceTimersByTime(1200);
        await collector.handleDetectedFrame(['PRD-1']);
        expect(collector.rejectionReasons).toEqual(['Duplicate codes are not allowed.']);
    });

    it('keeps suppressing duplicates across brief missed frames and clears them after empty frames exceed grace', async () => {
        vi.useFakeTimers();
        stubWindow();
        const collector = makeCollector({
            statePath: 'data.codes',
            multiCode: true,
            allowDuplicates: false,
            delayBetweenScansMs: 1200,
        });
        collector.$wire = { set: vi.fn() };

        await collector.handleDetectedFrame(['PRD-1', 'PRD-2']);
        vi.advanceTimersByTime(1100);
        // Brief 1-frame decode miss for PRD-1 around cooldown expiry should not drop suppression.
        await collector.handleDetectedFrame(['PRD-2']);
        vi.advanceTimersByTime(200);
        await collector.handleDetectedFrame(['PRD-1', 'PRD-2']);
        expect(collector.rejectionReasons).toEqual([]);

        // Pulling labels out of view produces empty frames; once grace expires, rescanning rejects once.
        await collector.handleDetectedFrame([]);
        vi.advanceTimersByTime(600);
        await collector.handleDetectedFrame(['PRD-1']);
        expect(collector.rejectionReasons).toEqual(['Duplicate codes are not allowed.']);
    });

    it('increments each distinct code once per cooldown in quantity mode', async () => {
        vi.useFakeTimers();
        stubWindow();
        const collector = makeCollector({
            statePath: 'data.codes',
            multiCode: true,
            quantity: true,
            delayBetweenScansMs: 1000,
        });
        collector.$wire = { set: vi.fn() };

        await collector.handleDetectedFrame(['PRD-1', 'PRD-2']);
        expect(collector.totalQuantity()).toBe(2);

        vi.advanceTimersByTime(400);
        await collector.handleDetectedFrame(['PRD-1', 'PRD-2']);
        expect(collector.totalQuantity()).toBe(2);

        vi.advanceTimersByTime(600);
        await collector.handleDetectedFrame(['PRD-1', 'PRD-2']);
        expect(collector.totalQuantity()).toBe(4);
    });

    it('accepts valid codes and records rejected ones when itemRules or maxItems reject part of a frame', async () => {
        stubWindow();
        const collector = makeCollector({
            statePath: 'data.codes',
            multiCode: true,
            hasItemRules: true,
            componentKey: 'form.codes',
            maxItems: 2,
            delayBetweenScansMs: 0,
        });
        collector.$wire = {
            set: vi.fn(),
            callSchemaComponentMethod: vi.fn(async (_key, _method, { code }) =>
                code.startsWith('BAD')
                    ? { passes: false, message: `${code} invalid` }
                    : { passes: true, message: null },
            ),
        };

        await collector.handleDetectedFrame(['GOOD-1', 'BAD-2', 'GOOD-3', 'GOOD-4']);

        expect(collector.items.map((item) => item.code)).toEqual(['GOOD-3', 'GOOD-1']);
        expect(collector.rejectionReasons).toEqual(['Maximum of 2 items reached.', 'BAD-2 invalid']);
    });
});

describe('collector single-code rejection throttling', () => {
    it('throttles repeated identical rejections and announceScan requests per frame', async () => {
        vi.useFakeTimers();
        stubWindow();
        const callSchemaComponentMethod = vi.fn().mockResolvedValue(null);
        const collector = makeCollector({
            allowDuplicates: false,
            delayBetweenScansMs: 0,
            customAnnouncements: true,
            componentKey: 'form.codes',
        });
        collector.$wire = { set: vi.fn(), callSchemaComponentMethod };

        collector.handleDetectedCode('DUP-1');
        collector.handleDetectedCode('OTHER');
        await vi.advanceTimersByTimeAsync(0);
        expect(callSchemaComponentMethod).toHaveBeenCalledTimes(2);

        // Repeated camera hits on DUP-1 within the cooldown window emit only one rejection and one server announce call.
        for (let frame = 0; frame < 5; frame++) {
            vi.advanceTimersByTime(100);
            collector.handleDetectedCode('DUP-1');
        }
        await vi.advanceTimersByTimeAsync(0);

        expect(collector.rejectionReasons).toEqual(['Duplicate codes are not allowed.']);
        expect(callSchemaComponentMethod).toHaveBeenCalledTimes(3);

        // Once the window expires, another rejection announces again.
        vi.advanceTimersByTime(1500);
        collector.handleDetectedCode('DUP-1');
        await vi.advanceTimersByTimeAsync(0);
        expect(callSchemaComponentMethod).toHaveBeenCalledTimes(4);
    });
});
