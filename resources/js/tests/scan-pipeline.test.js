import { afterEach, describe, expect, it, vi } from 'vitest';
import {
    createScanDeduper,
    normalizeCode,
    normalizeScanResult,
    requestCollectorAccept,
    requestCollectorNotify,
    requestScanCheck,
    requestSequenceCheck,
} from '../hardware/scan-pipeline.js';

function clock(start = 0) {
    const state = { now: start };

    return { state, now: () => state.now };
}

describe('createScanDeduper', () => {
    it('forgets the last code on reset', () => {
        const deduper = createScanDeduper({ now: () => 1000 });

        deduper.isDuplicate('SKU-1', 1500);
        deduper.reset();

        expect(deduper.isDuplicate('SKU-1', 1500)).toBe(false);
    });

    it('same code within 1500 ms is dropped', () => {
        const { state, now } = clock();
        const deduper = createScanDeduper({ now });

        expect(deduper.isDuplicate('SKU-1', 1500)).toBe(false);
        state.now = 1499;
        expect(deduper.isDuplicate('SKU-1', 1500)).toBe(true);
        state.now = 1500;
        expect(deduper.isDuplicate('SKU-1', 1500)).toBe(false);
    });

    it('never drops a different code', () => {
        const { now } = clock();
        const deduper = createScanDeduper({ now });

        expect(deduper.isDuplicate('SKU-1', 1500)).toBe(false);
        expect(deduper.isDuplicate('SKU-2', 1500)).toBe(false);
        expect(deduper.isDuplicate('SKU-1', 1500)).toBe(false);
    });

    it('never drops anything when the cooldown is 0', () => {
        const { now } = clock();
        const deduper = createScanDeduper({ now });

        expect(deduper.isDuplicate('SKU-1', 0)).toBe(false);
        expect(deduper.isDuplicate('SKU-1', 0)).toBe(false);
    });

    it('tracks distinct codes independently when multi is enabled (multi-code frames)', () => {
        const { state, now } = clock();
        const deduper = createScanDeduper({ now, multi: true });

        expect(deduper.isDuplicate('SKU-1', 500)).toBe(false);
        expect(deduper.isDuplicate('SKU-2', 500)).toBe(false);

        state.now = 200;
        expect(deduper.isDuplicate('SKU-1', 500)).toBe(true);
        expect(deduper.isDuplicate('SKU-2', 500)).toBe(true);

        state.now = 500;
        expect(deduper.isDuplicate('SKU-1', 500)).toBe(false);
    });
});

describe('normalizeScanResult', () => {
    const context = { code: 'SKU-1', source: 'camera', scanFailedMessage: 'Check failed' };

    it('maps a server result to the client shape', () => {
        expect(
            normalizeScanResult(
                { passes: true, code: 'SKU-1', source: 'hardware', message: null, record_key: 7 },
                context,
            ),
        ).toEqual({
            passes: true,
            code: 'SKU-1',
            source: 'hardware',
            message: null,
            recordKey: 7,
            checked: true,
            failure: null,
        });
    });

    it.each([[null], [undefined], ['oops'], [{}], [{ passes: 'yes' }]])('treats %j as a failed check', (result) => {
        expect(normalizeScanResult(result, context)).toEqual({
            passes: false,
            code: 'SKU-1',
            source: 'camera',
            message: 'Check failed',
            recordKey: null,
            checked: false,
            failure: 'transient',
        });
    });
});

describe('requestScanCheck', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('calls handleScan once through callSchemaComponentMethod', async () => {
        const calls = [];
        const wire = {
            callSchemaComponentMethod(...args) {
                calls.push(args);

                return Promise.resolve({
                    passes: true,
                    code: 'SKU-1',
                    source: 'camera',
                    message: null,
                    record_key: null,
                });
            },
        };

        const result = await requestScanCheck(wire, {
            componentKey: 'form.sku',
            code: 'SKU-1',
            source: 'camera',
            scanFailedMessage: 'Check failed',
        });

        expect(calls).toEqual([['form.sku', 'handleScan', { code: 'SKU-1', source: 'camera' }]]);
        expect(result.passes).toBe(true);
    });

    it('turns a rejected call into a failed check and logs the error', async () => {
        const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
        const wire = { callSchemaComponentMethod: () => Promise.reject(new Error('offline')) };

        const result = await requestScanCheck(wire, {
            componentKey: 'form.sku',
            code: 'SKU-1',
            source: 'camera',
            scanFailedMessage: 'Check failed',
        });

        expect(result).toEqual({
            passes: false,
            code: 'SKU-1',
            source: 'camera',
            message: 'Check failed',
            recordKey: null,
            checked: false,
            failure: 'transient',
        });
        expect(errors).toHaveBeenCalledTimes(1);
    });
});

describe('normalizeCode', () => {
    it('returns the code unchanged without presets', () => {
        expect(normalizeCode(' abc ', undefined)).toBe(' abc ');
        expect(normalizeCode(' abc ', null)).toBe(' abc ');
    });

    it('trims, strips the first matching prefix, then uppercases (mirrors CodeNormalizer::apply)', () => {
        const presets = { trim: true, uppercase: true, stripPrefixes: ['SKU:', 'SKU'] };

        expect(normalizeCode('  sku:ab-1 ', { ...presets, stripPrefixes: ['sku:', 'sku'] })).toBe('AB-1');
        expect(normalizeCode(' SKU:ab-1 ', presets)).toBe('AB-1');
        expect(normalizeCode(' other ', presets)).toBe('OTHER');
    });

    it('keeps whitespace when trim is off and ignores empty prefixes', () => {
        expect(normalizeCode(' ab ', { trim: false, uppercase: false, stripPrefixes: [''] })).toBe(' ab ');
    });
});

describe('requestScanCheck with a scan id', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('sends scanId and queuedAt and reports in_flight and duplicate answers', async () => {
        const calls = [];
        const wire = {
            callSchemaComponentMethod(...args) {
                calls.push(args);

                return Promise.resolve({
                    passes: false,
                    code: 'SKU-1',
                    source: 'camera',
                    message: null,
                    record_key: null,
                    in_flight: true,
                });
            },
        };

        const result = await requestScanCheck(wire, {
            componentKey: 'form.sku',
            code: 'SKU-1',
            source: 'camera',
            scanFailedMessage: 'x',
            scanId: 'id-1',
            queuedAt: '2026-01-01T00:00:00.000Z',
        });

        expect(calls).toEqual([
            [
                'form.sku',
                'handleScan',
                { code: 'SKU-1', source: 'camera', scanId: 'id-1', queuedAt: '2026-01-01T00:00:00.000Z' },
            ],
        ]);
        expect(result).toMatchObject({ passes: false, checked: true, inFlight: true, failure: null });
    });

    it.each([
        [{ status: null, body: null, json: null, errors: null }, 'transient'],
        [{ status: 503, body: '', json: null, errors: null }, 'transient'],
        [{ status: 419, body: '', json: null, errors: null }, 'session_expired'],
    ])('tells a Livewire failure %j apart from a rejection', async (error, failure) => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        const wire = { callSchemaComponentMethod: () => Promise.reject(error) };

        const result = await requestScanCheck(wire, {
            componentKey: 'k',
            code: 'A',
            source: 'camera',
            scanFailedMessage: 'x',
            scanId: 'id-1',
        });

        expect(result).toMatchObject({ passes: false, checked: false, failure });
    });

    it('stops Livewire showing its error modal for a retryable failure of this scan only', async () => {
        let interceptor = null;
        const stop = vi.fn();
        const wire = {
            $intercept: (name, callback) => {
                interceptor = { name, callback };

                return stop;
            },
            callSchemaComponentMethod: () => Promise.reject({ status: 503 }),
        };
        const prevented = {};
        const fire = (scanId, status) => {
            let onError = null;
            interceptor.callback({
                action: { params: ['k', 'handleScan', { scanId }] },
                onError: (cb) => {
                    onError = cb;
                },
            });
            onError?.({
                response: { status },
                preventDefault: () => {
                    prevented[`${scanId}:${status}`] = true;
                },
            });
        };

        const pending = requestScanCheck(wire, {
            componentKey: 'k',
            code: 'A',
            source: 'camera',
            scanFailedMessage: 'x',
            scanId: 'mine',
        });
        fire('mine', 503);
        fire('mine', 419);
        fire('other', 503);
        await pending;

        expect(interceptor.name).toBe('callSchemaComponentMethod');
        expect(prevented).toEqual({ 'mine:503': true });
        expect(stop).toHaveBeenCalled();
    });
});

describe('requestSequenceCheck', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('forwards step args with scanId/queuedAt and preserves SequenceScanResult + queue flags', async () => {
        const calls = [];
        const wire = {
            callSchemaComponentMethod(...args) {
                calls.push(args);

                return Promise.resolve({
                    passes: true,
                    code: 'PO-1',
                    step: 'po',
                    next_step: 'sku',
                    completed: false,
                    values: { po: 'PO-1' },
                    duplicate: true,
                });
            },
        };

        const result = await requestSequenceCheck(wire, {
            componentKey: 'form.receipt',
            args: { step: 'po', code: 'PO-1', source: 'hardware', deferCompletion: true },
            scanId: 'seq-1',
            queuedAt: '2026-01-01T00:00:00.000Z',
            scanFailedMessage: 'Failed',
        });

        expect(calls).toEqual([
            [
                'form.receipt',
                'handleStepScan',
                {
                    step: 'po',
                    code: 'PO-1',
                    source: 'hardware',
                    deferCompletion: true,
                    scanId: 'seq-1',
                    queuedAt: '2026-01-01T00:00:00.000Z',
                },
            ],
        ]);
        expect(result).toMatchObject({
            passes: true,
            step: 'po',
            next_step: 'sku',
            checked: true,
            duplicate: true,
            failure: null,
        });
    });

    it('classifies Livewire transport/auth errors without losing the step', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        const wire = { callSchemaComponentMethod: () => Promise.reject({ status: 419 }) };

        const result = await requestSequenceCheck(wire, {
            componentKey: 'form.receipt',
            args: { step: 'sku', code: 'SKU-1', source: 'camera' },
            scanId: 'seq-2',
            scanFailedMessage: 'Failed',
        });

        expect(result).toMatchObject({
            passes: false,
            checked: false,
            failure: 'session_expired',
            step: 'sku',
            message: 'Failed',
        });
    });
});

describe('requestCollectorAccept and requestCollectorNotify', () => {
    it('preserves expired: true so replayer retries keep the original scanId', async () => {
        const acceptWire = {
            callSchemaComponentMethod: () => Promise.resolve({ passes: false, expired: true, message: 'Expired' }),
        };
        const notifyWire = {
            handleCollectorScan: () => Promise.resolve({ passes: false, expired: true, message: 'Expired' }),
        };

        await expect(
            requestCollectorAccept(acceptWire, {
                componentKey: 'form.codes',
                code: 'SKU-1',
                scanId: 'scan-1',
                queuedAt: '2026-01-01T00:00:00.000Z',
            }),
        ).resolves.toMatchObject({ passes: false, checked: true, expired: true, message: 'Expired' });

        await expect(
            requestCollectorNotify(notifyWire, {
                code: 'SKU-1',
                scanId: 'scan-1',
                queuedAt: '2026-01-01T00:00:00.000Z',
            }),
        ).resolves.toMatchObject({ passes: false, checked: true, expired: true, message: 'Expired' });
    });
});
