// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { inputRouter } from '../hardware/input-router.js';
import qrScanSequenceComponent from '../sequence/qr-sequence.js';
import { createWireSpy, mountComponent } from './alpine-test-harness.js';

vi.mock('../camera/qr-camera-core.js', async (importOriginal) => ({
    ...(await importOriginal()),
    resolveDecoderModule: () => Promise.reject(new Error('no decoder in tests')),
}));

const fields = [
    { key: 'po', label: 'PO' },
    { key: 'sku', label: 'SKU' },
    { key: 'serials', label: 'Serials' },
];

const steps = (repeat = 2, overrides = {}) => [
    { key: 'po', optional: false, sticky: true, repeating: false, repeat: null, active: true, ...(overrides.po ?? {}) },
    {
        key: 'sku',
        optional: false,
        sticky: false,
        repeating: false,
        repeat: null,
        active: true,
        ...(overrides.sku ?? {}),
    },
    {
        key: 'serials',
        optional: false,
        sticky: false,
        repeating: true,
        repeat,
        active: true,
        ...(overrides.serials ?? {}),
    },
];

const basePayload = (overrides = {}) => ({
    fields,
    steps: steps(),
    values: {},
    sound: false,
    vibrate: false,
    hardwareScanner: false,
    serverCheck: true,
    componentKey: 'form.receipt',
    componentStatePath: 'data.receipt',
    syncOptions: 'morph',
    ...overrides,
});

function result(overrides) {
    return {
        passes: true,
        code: '',
        source: 'hardware',
        message: null,
        record_key: null,
        step: null,
        skipped: [],
        next_step: null,
        completed: false,
        invalid_step: null,
        submitted: null,
        reset: false,
        values: {},
        ...overrides,
    };
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
const mounted = [];

function mountSequence({ respond = () => Promise.resolve(result({})), payload = basePayload() } = {}) {
    const host = document.createElement('div');
    host.setAttribute('data-qr-options', JSON.stringify(payload));
    host.innerHTML = '<div data-qr-sequence></div>';
    document.body.appendChild(host);

    const element = host.querySelector('[data-qr-sequence]');
    const wire = createWireSpy({ respond });
    const sequence = mountComponent(qrScanSequenceComponent(payload), { element, wire });
    mounted.push(sequence);

    const rerender = (changes) =>
        host.setAttribute('data-qr-options', JSON.stringify(basePayload({ ...payload, ...changes })));

    return { sequence, wire, host, element, rerender };
}

afterEach(() => {
    mounted.splice(0).forEach((sequence) => sequence.destroy());
    inputRouter().destroy();
    document.body.innerHTML = '';
});

describe('QrScanSequence runtime options', () => {
    it('clears scanRegion when a morph omits it', async () => {
        const region = { width: 0.8, height: 0.55 };
        const { sequence, host } = mountSequence({ payload: basePayload({ scanRegion: region }) });

        expect(sequence.options.scanRegion).toEqual(region);

        host.setAttribute('data-qr-options', JSON.stringify(basePayload()));
        await flush();

        expect(sequence.options.scanRegion).toBeNull();
    });

    it('changing quantity updates repeat k/n', async () => {
        const { sequence, rerender } = mountSequence({
            payload: basePayload({ values: { po: 'PO-1', sku: 'PRD-1', serials: ['SN-1'] } }),
        });

        expect(sequence.stepProgress('serials')).toBe('1 / 2');

        rerender({ steps: steps(5), values: { po: 'PO-1', sku: 'PRD-1', serials: ['SN-1'] } });
        await flush();

        expect(sequence.stepProgress('serials')).toBe('1 / 5');
    });

    it('finishes the current repeat step when a live count drops to its codes', async () => {
        const values = { po: 'PO-1', sku: 'PRD-1', serials: ['SN-1', 'SN-2'] };
        const { sequence, wire, rerender } = mountSequence({
            respond: () =>
                Promise.resolve(result({ step: 'serials', next_step: 'po', completed: true, finished: true, values })),
            payload: basePayload({ steps: steps(3, { serials: { advance: true } }), values }),
        });

        expect(sequence.getCurrentField().key).toBe('serials');

        rerender({ steps: steps(2, { serials: { advance: true } }), values });
        await flush();

        expect(sequence.stepProgress('serials')).toBe('2 / 2');
        expect(wire.methodCalls).toEqual([['form.receipt', 'finishStep', { step: 'serials' }]]);
    });

    it('leaves a waiting repeat step for the operator to finish', async () => {
        const values = { po: 'PO-1', sku: 'PRD-1', serials: ['SN-1', 'SN-2'] };
        const { wire, rerender } = mountSequence({
            payload: basePayload({ steps: steps(3, { serials: { advance: false } }), values }),
        });

        rerender({ steps: steps(2, { serials: { advance: false } }), values });
        await flush();

        expect(wire.methodCalls).toEqual([]);
    });

    it('does not finish a repeat step again when the count is unchanged', async () => {
        const values = { po: 'PO-1', sku: 'PRD-1', serials: ['SN-1', 'SN-2', 'SN-3'] };
        const { wire, rerender } = mountSequence({
            respond: () =>
                Promise.resolve(
                    result({ passes: false, step: 'serials', next_step: 'serials', message: 'Too many', values }),
                ),
            payload: basePayload({ steps: steps(4, { serials: { advance: true } }), values }),
        });

        rerender({ steps: steps(2, { serials: { advance: true } }), values });
        await flush();
        rerender({ steps: steps(2, { serials: { advance: true } }), values, sound: true });
        await flush();

        expect(wire.methodCalls).toHaveLength(1);
    });

    it('starts from the server values and follows them on re-render', async () => {
        const { sequence, rerender } = mountSequence({ payload: basePayload({ values: { po: 'PO-1' } }) });

        expect(sequence.results).toEqual({ po: 'PO-1' });
        expect(sequence.getCurrentField().key).toBe('sku');

        rerender({ values: { po: 'PO-2', sku: 'PRD-1' } });
        await flush();

        expect(sequence.results).toEqual({ po: 'PO-2', sku: 'PRD-1' });
        expect(sequence.getCurrentField().key).toBe('serials');

        rerender({ values: [] });
        await flush();

        expect(sequence.results).toEqual({});
    });

    it('keeps the step structure until the round completes or resets', async () => {
        const { sequence, rerender, element } = mountSequence({
            payload: basePayload({ values: { po: 'PO-1', sku: 'PRD-1' } }),
        });
        const longer = [...fields, { key: 'box', label: 'Box' }];

        rerender({ fields: longer, values: { po: 'PO-1', sku: 'PRD-1' } });
        await flush();

        expect(sequence.fields.map(({ key }) => key)).toEqual(['po', 'sku', 'serials']);

        element.qrScanSequence.reset();

        expect(sequence.fields.map(({ key }) => key)).toEqual(['po', 'sku', 'serials', 'box']);
    });

    it('applies label changes mid-round', async () => {
        const { sequence, rerender } = mountSequence({ payload: basePayload({ values: { po: 'PO-1' } }) });

        rerender({ fields: [{ key: 'po', label: 'Order' }, fields[1], fields[2]], values: { po: 'PO-1' } });
        await flush();

        expect(sequence.fields[0].label).toBe('Order');
    });

    it('waits for a running check before applying options', async () => {
        let finish;
        const { sequence, element } = mountSequence({
            respond: () =>
                new Promise((resolve) => {
                    finish = resolve;
                }),
        });

        const running = sequence.processScan('PO-1', 'hardware');
        element.qrScanSequence.setOptions({ steps: steps(4) });

        expect(sequence.stepOptions('serials').repeat).toBe(2);

        finish(result({ step: 'po', code: 'PO-1', next_step: 'sku', values: { po: 'PO-1' } }));
        await running;

        expect(sequence.stepOptions('serials').repeat).toBe(4);
    });

    it('waits for a refresh event in refresh mode', async () => {
        const { sequence, rerender } = mountSequence({ payload: basePayload({ syncOptions: 'refresh' }) });

        rerender({ steps: steps(7), syncOptions: 'refresh' });
        await flush();

        expect(sequence.stepOptions('serials').repeat).toBe(2);

        window.dispatchEvent(new CustomEvent('qr-sequence-refresh', { detail: { field: 'form.receipt' } }));

        expect(sequence.stepOptions('serials').repeat).toBe(7);
    });

    it('skips inactive steps when advancing without the server', async () => {
        const { sequence } = mountSequence({
            payload: basePayload({ serverCheck: false, steps: steps(2, { sku: { active: false } }) }),
        });

        await sequence.processScan('PO-1', 'hardware');

        expect(sequence.getCurrentField().key).toBe('serials');
        expect(sequence.isActive('sku')).toBe(false);
    });
});

describe('QrScanSequence control API', () => {
    it('feeds, moves, pauses and resets through the element', async () => {
        const { sequence, wire, element } = mountSequence({
            respond: (key, method, args) =>
                Promise.resolve(
                    result({ step: args.step, code: args.code, next_step: 'sku', values: { po: args.code } }),
                ),
        });
        const api = element.qrScanSequence;

        await api.feed('PO-1');
        expect(wire.methodCalls.at(-1)).toEqual([
            'form.receipt',
            'handleStepScan',
            { step: 'po', code: 'PO-1', source: 'hardware' },
        ]);

        api.goToStep('serials');
        expect(api.getState().currentStep).toBe('serials');

        api.pause();
        expect(await api.feed('SN-1')).toBeUndefined();
        expect(wire.methodCalls).toHaveLength(1);
        api.resume();

        api.reset({ values: { po: 'PO-9' } });
        expect(api.getState()).toMatchObject({ currentStep: 'sku', values: { po: 'PO-9' }, isPaused: false });
        expect(sequence.stepError).toBeNull();
    });

    it('answers window events aimed at its key or state path', async () => {
        const { sequence, wire } = mountSequence({
            respond: (key, method, args) =>
                Promise.resolve(
                    result({ step: args.step, code: args.code, next_step: 'sku', values: { po: args.code } }),
                ),
        });

        window.dispatchEvent(new CustomEvent('qr-sequence-go-to', { detail: { field: 'form.receipt', step: 'sku' } }));
        expect(sequence.getCurrentField().key).toBe('sku');

        window.dispatchEvent(new CustomEvent('qr-sequence-go-to', { detail: { field: 'form.other', step: 'po' } }));
        expect(sequence.getCurrentField().key).toBe('sku');

        window.dispatchEvent(
            new CustomEvent('qr-sequence-reset', { detail: { field: 'data.receipt', values: { po: 'PO-1' } } }),
        );
        expect(sequence.results).toEqual({ po: 'PO-1' });

        window.dispatchEvent(new CustomEvent('qr-sequence-feed', { detail: { field: 'form.receipt', code: 'PRD-1' } }));
        await flush();
        expect(wire.methodCalls.at(-1)[2]).toMatchObject({ step: 'sku', code: 'PRD-1' });

        window.dispatchEvent(
            new CustomEvent('qr-sequence-set-repeat', { detail: { field: 'form.receipt', step: 'serials', count: 9 } }),
        );
        expect(sequence.stepProgress('serials')).toBe('0 / 9');

        window.dispatchEvent(new CustomEvent('qr-sequence-pause', { detail: {} }));
        expect(sequence.isPaused).toBe(true);
        window.dispatchEvent(new CustomEvent('qr-sequence-resume', { detail: { field: 'form.receipt' } }));
        expect(sequence.isPaused).toBe(false);
    });

    it('ignores a go-to for an unknown step', () => {
        const { sequence, element } = mountSequence();

        element.qrScanSequence.goToStep('nope');

        expect(sequence.getCurrentField().key).toBe('po');
    });

    it('announces an offline block to the screen reader', () => {
        const { sequence } = mountSequence({
            payload: basePayload({
                offline: 'block',
                offlineBlockedMessage: 'Scanning is blocked while this page is offline.',
            }),
        });
        sequence.isOnline = false;
        sequence.offlineMode = 'block';

        sequence.processScan('PO-1', 'camera');

        expect(sequence.announcement).toContain('Scanning is blocked while this page is offline.');
        expect(sequence.rejectionReasons).toContain('Scanning is blocked while this page is offline.');
    });

    it('escapes special characters in step keys when focusing the current step input', () => {
        const key = 'part"1[a]';
        const { sequence, element } = mountSequence({
            payload: basePayload({
                fields: [{ key, label: 'Part 1' }],
                steps: [{ key, optional: false, sticky: false, repeating: false, repeat: null, active: true }],
            }),
        });
        const input = document.createElement('input');
        input.setAttribute('data-qr-step', key);
        element.appendChild(input);

        expect(sequence.focusCurrentStepInput()).toBe(true);
        expect(document.activeElement).toBe(input);
    });

    it('does not start the camera if stopScanner() runs while loadCameras() is pending', async () => {
        const { sequence } = mountSequence();
        await flush();
        let finishLoad;
        sequence.selectedDeviceId = null;
        sequence.loadCameras = vi.fn(
            () =>
                new Promise((resolve) => {
                    finishLoad ??= resolve;
                }),
        );
        const startSpy = vi.spyOn(sequence, 'currentQrbox');

        const pending = sequence.startScanner();
        await sequence.stopScanner();
        finishLoad();
        await pending;

        expect(sequence.loadCameras).toHaveBeenCalledTimes(1);
        expect(startSpy).not.toHaveBeenCalled();
    });

    it('resets sequence state when resetOnEvent fires and honors resetOnEventKeepSticky', () => {
        const { sequence } = mountSequence({
            payload: basePayload({
                steps: [
                    { key: 'po', optional: false, sticky: true, repeating: false, repeat: null, active: true },
                    { key: 'sku', optional: false, sticky: false, repeating: false, repeat: null, active: true },
                    { key: 'serials', optional: false, sticky: false, repeating: true, repeat: 2, active: true },
                ],
                resetOnEvent: 'order-saved',
                resetOnEventKeepSticky: true,
                values: { po: 'PO-1', sku: 'SKU-1' },
            }),
        });

        window.dispatchEvent(new CustomEvent('order-saved'));
        expect(sequence.results).toEqual({ po: 'PO-1' });

        sequence.setOptions({ resetOnEvent: 'order-cleared', resetOnEventKeepSticky: false });
        sequence.results = { po: 'PO-2', sku: 'SKU-2' };
        sequence.isCompleted = true;
        sequence.isPaused = true;
        window.dispatchEvent(new CustomEvent('order-saved'));
        expect(sequence.results).toEqual({ po: 'PO-2', sku: 'SKU-2' });

        window.dispatchEvent(new CustomEvent('order-cleared'));
        expect(sequence.results).toEqual({});
        expect(sequence.isCompleted).toBe(false);
        expect(sequence.isPaused).toBe(false);

        // Removing resetOnEvent via replaceRenderedOptions detaches the listener.
        sequence.results = { po: 'PO-3' };
        sequence.replaceRenderedOptions(basePayload({ values: { po: 'PO-3' } }));
        window.dispatchEvent(new CustomEvent('order-cleared'));
        expect(sequence.results).toEqual({ po: 'PO-3' });
    });
});
