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
    { key: 'serial', label: 'Serial' },
];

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

function mountSequence(respond, options = {}) {
    const wire = createWireSpy({ respond });
    const sequence = mountComponent(
        qrScanSequenceComponent({
            fields,
            sound: false,
            vibrate: false,
            hardwareScanner: false,
            serverCheck: true,
            componentKey: 'form.receipt',
            componentStatePath: 'data.receipt',
            ...options,
        }),
        { element: document.body, wire },
    );

    return { wire, sequence };
}

function captureEvents(...names) {
    const events = [];
    names.forEach((name) => window.addEventListener(name, (event) => events.push([name, event.detail])));

    return events;
}

afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    inputRouter().destroy();
    document.body.innerHTML = '';
});

describe('sequence server path', () => {
    it('sends one handleStepScan call per scan and never writes state itself', async () => {
        const { wire, sequence } = mountSequence((key, method, args) =>
            result({
                code: args.code,
                step: args.step,
                next_step: 'sku',
                values: { po: args.code },
            }),
        );

        await sequence.processScan('PO-1', 'hardware');

        expect(wire.methodCalls).toEqual([
            ['form.receipt', 'handleStepScan', { step: 'po', code: 'PO-1', source: 'hardware' }],
        ]);
        expect(wire.calls).toEqual([]);
        expect(sequence.results).toEqual({ po: 'PO-1' });
        expect(sequence.getCurrentField().key).toBe('sku');
    });

    it('applies the normalize presets before sending the step scan', async () => {
        const { wire, sequence } = mountSequence((key, method, args) => result({ code: args.code, step: args.step }), {
            normalize: { trim: true, uppercase: true, stripPrefixes: ['po:'] },
        });

        await sequence.processScan(' po:a1 ', 'hardware');

        expect(wire.methodCalls).toEqual([
            ['form.receipt', 'handleStepScan', { step: 'po', code: 'A1', source: 'hardware' }],
        ]);
    });

    it('stays on a rejected step and reports it', async () => {
        const events = captureEvents('qr-sequence-rejected', 'qr-sequence-step');
        const { sequence } = mountSequence((key, method, args) =>
            result({
                passes: false,
                code: args.code,
                step: 'po',
                next_step: 'po',
                message: 'Bad PO',
            }),
        );

        await sequence.processScan('nope', 'hardware');

        expect(sequence.getCurrentField().key).toBe('po');
        expect(sequence.stepError).toBe('Bad PO');
        expect(events).toEqual([
            ['qr-sequence-rejected', { field: 'po', value: 'nope', message: 'Bad PO', source: 'hardware' }],
        ]);
    });

    it('jumps to the invalid step after a failed whole-set check', async () => {
        const events = captureEvents('qr-sequence-invalid', 'qr-sequence-completed');
        const { sequence } = mountSequence(() =>
            result({
                passes: false,
                code: 'SN1',
                step: 'serial',
                next_step: 'sku',
                invalid_step: 'sku',
                message: 'Mismatch',
                values: { po: 'PO-1', sku: 'SKU-1', serial: 'SN1' },
            }),
        );
        sequence.setCurrentField(2);

        await sequence.processScan('SN1', 'camera');

        expect(sequence.getCurrentField().key).toBe('sku');
        expect(events).toEqual([
            [
                'qr-sequence-invalid',
                { field: 'sku', message: 'Mismatch', values: { po: 'PO-1', sku: 'SKU-1', serial: 'SN1' } },
            ],
        ]);
    });

    it('reports completion with the completed values even when the server reset', async () => {
        const events = captureEvents('qr-sequence-completed');
        const { sequence } = mountSequence(() =>
            result({
                code: 'SN1',
                step: 'serial',
                completed: true,
                submitted: true,
                reset: true,
                next_step: 'po',
                values: {},
            }),
        );
        sequence.results = { po: 'PO-1', sku: 'SKU-1' };
        sequence.setCurrentField(2);

        await sequence.processScan('SN1', 'hardware');

        expect(events).toEqual([
            ['qr-sequence-completed', { results: { po: 'PO-1', sku: 'SKU-1', serial: 'SN1' }, submitted: true }],
        ]);
        expect(sequence.results).toEqual({});
        expect(sequence.getCurrentField().key).toBe('po');
    });

    it('marks skipped optional steps', async () => {
        const events = captureEvents('qr-sequence-step');
        const { sequence } = mountSequence(() =>
            result({
                code: 'SN1',
                step: 'serial',
                skipped: ['sku'],
                next_step: null,
                values: { po: 'PO-1', serial: 'SN1' },
            }),
        );
        sequence.setCurrentField(1);

        await sequence.processScan('SN1', 'hardware');

        expect(events[0]).toEqual([
            'qr-sequence-step',
            { field: 'serial', value: 'SN1', index: 2, skipped: ['sku'], source: 'hardware' },
        ]);
    });

    it('drops a scan while a check is in flight', async () => {
        let release;
        const { wire, sequence } = mountSequence(
            () =>
                new Promise((resolve) => {
                    release = resolve;
                }),
        );

        const first = sequence.processScan('PO-1', 'hardware');
        await sequence.processScan('PO-2', 'hardware');
        release(result({ code: 'PO-1', step: 'po', next_step: 'sku', values: { po: 'PO-1' } }));
        await first;

        expect(wire.methodCalls).toHaveLength(1);
    });

    it('treats a failed request as a rejection', async () => {
        const { sequence } = mountSequence(
            () => {
                throw new Error('offline');
            },
            { scanFailedMessage: 'Scan failed' },
        );
        vi.spyOn(console, 'error').mockImplementation(() => {});

        await sequence.processScan('PO-1', 'hardware');

        expect(sequence.stepError).toBe('Scan failed');
        expect(sequence.getCurrentField().key).toBe('po');
    });

    it('keeps the browser-only path without serverCheck', async () => {
        const { wire, sequence } = mountSequence(() => null, { serverCheck: false });

        await sequence.processScan('PO-1', 'hardware');

        expect(wire.methodCalls).toEqual([]);
        expect(wire.calls).toEqual([
            ['data.po', 'PO-1'],
            ['data.receipt', { po: 'PO-1' }],
        ]);
    });

    it('checks a typed correction on the server as a manual scan without moving the step', async () => {
        const { wire, sequence } = mountSequence((key, method, args) =>
            result({
                code: args.code,
                source: 'manual',
                step: 'po',
                next_step: 'serial',
                values: { po: args.code, sku: 'SKU-1' },
            }),
        );
        sequence.setCurrentField(2);
        sequence.results = { po: ' PO-9 ', sku: 'SKU-1' };

        await sequence.syncEditedValue('po');

        expect(wire.methodCalls).toEqual([
            ['form.receipt', 'handleStepScan', { step: 'po', code: 'PO-9', source: 'manual' }],
        ]);
        expect(wire.calls).toEqual([]);
        expect(sequence.getCurrentField().key).toBe('serial');
        expect(sequence.results).toEqual({ po: 'PO-9', sku: 'SKU-1' });
    });

    it('keeps a rejected typed correction visible with its error', async () => {
        const events = captureEvents('qr-sequence-rejected');
        const { sequence } = mountSequence(() =>
            result({
                passes: false,
                code: 'oops',
                source: 'manual',
                step: 'po',
                next_step: 'po',
                message: 'Bad PO',
                values: { po: 'PO-1' },
            }),
        );
        sequence.results = { po: 'oops' };

        await sequence.syncEditedValue('po');

        expect(sequence.results.po).toBe('oops');
        expect(sequence.stepError).toBe('Bad PO');
        expect(events[0][1]).toMatchObject({ field: 'po', source: 'manual' });
    });

    it('clears an emptied step through state without a check', async () => {
        const { wire, sequence } = mountSequence(() => null);
        sequence.results = { po: '' };

        await sequence.syncEditedValue('po');

        expect(wire.methodCalls).toEqual([]);
        expect(wire.calls).toEqual([
            ['data.po', ''],
            ['data.receipt', {}],
        ]);
    });

    it('clears the active-step highlight once the sequence completes without a reset', async () => {
        const { sequence } = mountSequence(() =>
            result({
                code: 'SN1',
                step: 'serial',
                completed: true,
                next_step: null,
                values: { po: 'PO-1', sku: 'SKU-1', serial: 'SN1' },
            }),
        );
        sequence.results = { po: 'PO-1', sku: 'SKU-1' };
        sequence.setCurrentField(2);
        expect(sequence.isStepCurrent(2)).toBe(true);

        await sequence.processScan('SN1', 'hardware');

        expect(sequence.isCompleted).toBe(true);
        expect([0, 1, 2].some((index) => sequence.isStepCurrent(index))).toBe(false);

        sequence.setCurrentField(1);
        expect(sequence.isCompleted).toBe(false);
        expect(sequence.isStepCurrent(1)).toBe(true);
    });

    it('highlights the first step again after a completing reset', async () => {
        const { sequence } = mountSequence(() =>
            result({
                code: 'SN1',
                step: 'serial',
                completed: true,
                submitted: true,
                reset: true,
                next_step: 'po',
                values: {},
            }),
        );
        sequence.setCurrentField(2);

        await sequence.processScan('SN1', 'hardware');

        expect(sequence.isStepCurrent(0)).toBe(true);
    });

    it('clears the highlight when the browser-only path completes', async () => {
        const { sequence } = mountSequence(() => null, { serverCheck: false });
        sequence.setCurrentField(2);

        sequence.processScan('SN1', 'hardware');

        expect(sequence.isStepCurrent(2)).toBe(false);
        sequence.goToStep('po');
        expect(sequence.isStepCurrent(0)).toBe(true);
    });

    it('processes multiCode frames through handleFrameScans with one feedback, step events, and completion', async () => {
        const events = captureEvents('qr-sequence-step', 'qr-sequence-completed');
        const { wire, sequence } = mountSequence(
            (key, method, args) => ({
                ...result({
                    code: 'SN-1',
                    step: 'serial',
                    completed: true,
                    next_step: null,
                    values: { po: 'PO-1', sku: 'SKU-1', serial: 'SN-1' },
                }),
                accepted_steps: [
                    { step: 'po', code: 'PO-1', skipped: [] },
                    { step: 'sku', code: 'SKU-1', skipped: [] },
                    { step: 'serial', code: 'SN-1', skipped: [] },
                ],
            }),
            { multiCode: true },
        );

        await sequence.processFrame(['SKU-1', 'PO-1', 'SN-1'], 'camera');

        expect(wire.methodCalls).toEqual([
            ['form.receipt', 'handleFrameScans', { step: 'po', codes: ['SKU-1', 'PO-1', 'SN-1'], source: 'camera' }],
        ]);
        expect(sequence.results).toEqual({ po: 'PO-1', sku: 'SKU-1', serial: 'SN-1' });
        expect(sequence.isCompleted).toBe(true);
        expect(events).toEqual([
            ['qr-sequence-step', { field: 'po', value: 'PO-1', index: 0, skipped: [], source: 'camera' }],
            ['qr-sequence-step', { field: 'sku', value: 'SKU-1', index: 1, skipped: [], source: 'camera' }],
            ['qr-sequence-step', { field: 'serial', value: 'SN-1', index: 2, skipped: [], source: 'camera' }],
            ['qr-sequence-completed', { results: { po: 'PO-1', sku: 'SKU-1', serial: 'SN-1' }, submitted: null }],
        ]);
    });

    it('filters captured codes only while continuously in view, allowing deliberate rescan for another step', async () => {
        vi.useFakeTimers();
        const { wire, sequence } = mountSequence(
            (key, method, args) => {
                if (args.step === 'po') {
                    return result({
                        code: args.code,
                        step: 'po',
                        next_step: 'sku',
                        values: { po: args.code },
                    });
                }

                return result({
                    code: args.code,
                    step: 'sku',
                    next_step: 'serial',
                    values: { po: 'BIN-1', sku: args.code },
                });
            },
            { multiCode: true },
        );

        // Frame 1 captures BIN-1 for step 1; frame 2 still sees BIN-1 in view so only SKU-1 is checked.
        await sequence.processFrame(['BIN-1'], 'camera');
        await sequence.processFrame(['BIN-1', 'SKU-1'], 'camera');
        expect(wire.methodCalls).toEqual([
            ['form.receipt', 'handleStepScan', { step: 'po', code: 'BIN-1', source: 'camera' }],
            ['form.receipt', 'handleStepScan', { step: 'sku', code: 'SKU-1', source: 'camera' }],
        ]);

        // Same barcode (BIN-1) can be deliberately scanned again for another step once removed from view past grace.
        const confirm = mountSequence(
            (key, method, args) =>
                result({
                    code: args.code,
                    step: args.step,
                    completed: args.step === 'sku',
                    next_step: args.step === 'po' ? 'sku' : null,
                    values: args.step === 'po' ? { po: 'BIN-1' } : { po: 'BIN-1', sku: 'BIN-1' },
                }),
            {
                multiCode: true,
                fields: [
                    { key: 'po', label: 'Bin' },
                    { key: 'sku', label: 'Confirm Bin' },
                ],
            },
        );
        await confirm.sequence.processFrame(['BIN-1'], 'camera');
        expect(confirm.sequence.results).toEqual({ po: 'BIN-1' });
        await confirm.sequence.processFrame([], 'camera');
        vi.advanceTimersByTime(600);
        await confirm.sequence.processFrame(['BIN-1'], 'camera');
        expect(confirm.sequence.results).toEqual({ po: 'BIN-1', sku: 'BIN-1' });

        // Client-only sequence fills remaining active steps in one frame.
        const clientEvents = captureEvents('qr-sequence-step', 'qr-sequence-completed');
        const { sequence: client } = mountSequence(() => null, { serverCheck: false, multiCode: true });
        await client.processFrame(['PO-9', 'SKU-9', 'SN-9'], 'camera');

        expect(client.results).toEqual({ po: 'PO-9', sku: 'SKU-9', serial: 'SN-9' });
        expect(client.isCompleted).toBe(true);
        expect(clientEvents.filter(([name]) => name === 'qr-sequence-step')).toHaveLength(3);
        expect(clientEvents.filter(([name]) => name === 'qr-sequence-completed')).toHaveLength(1);
    });

    it('announces total code count across repeat steps/reset and announces finish-only frames', async () => {
        const repeatFields = [{ key: 'serials', label: 'Serials' }];
        const repeatSteps = [{ key: 'serials', repeating: true, repeat: 2 }];

        const { sequence } = mountSequence(
            () => ({
                ...result({
                    code: 'SN-2',
                    step: 'serials',
                    completed: true,
                    reset: true,
                    next_step: 'serials',
                    values: {},
                }),
                accepted_steps: [
                    { step: 'serials', code: 'SN-1', skipped: [] },
                    { step: 'serials', code: 'SN-2', skipped: [] },
                ],
            }),
            {
                multiCode: true,
                fields: repeatFields,
                steps: repeatSteps,
                batchAddedAnnouncement: 'Added :added items (:count total)',
                completedAnnouncement: 'Sequence complete.',
            },
        );

        await sequence.processFrame(['SN-1', 'SN-2'], 'camera');
        expect(sequence.announcement).toBe('Added 2 items (2 total). Sequence complete.');

        // Finish-only frame completes silently if not handled explicitly when accepted_steps is empty.
        const { sequence: finisher } = mountSequence(
            () => ({
                ...result({
                    code: 'DONE',
                    step: 'serials',
                    completed: true,
                    finished: true,
                    next_step: null,
                    values: { serials: ['SN-1'] },
                }),
                accepted_steps: [],
            }),
            {
                multiCode: true,
                fields: repeatFields,
                steps: repeatSteps,
                completedAnnouncement: 'Sequence complete.',
            },
        );

        await finisher.processFrame(['DONE', 'EXTRA'], 'camera');
        expect(finisher.announcement).toBe('Sequence complete.');
        expect(finisher.isCompleted).toBe(true);
    });

    it('throttles repeated rejected multiCode frames for the same step without blocking valid codes', async () => {
        const { wire, sequence } = mountSequence(
            (key, method, args) => {
                const codes = args.codes ?? [args.code];
                if (codes.includes('PO-1')) {
                    return {
                        ...result({ code: 'PO-1', step: 'po', next_step: 'sku', values: { po: 'PO-1' } }),
                        accepted_steps: [{ step: 'po', code: 'PO-1', skipped: [] }],
                    };
                }

                return {
                    ...result({ passes: false, code: codes[0], step: 'po', next_step: 'po', message: 'Bad PO' }),
                    accepted_steps: [],
                };
            },
            { multiCode: true },
        );

        await sequence.processFrame(['BAD-1', 'BAD-2'], 'camera');
        expect(wire.methodCalls).toHaveLength(1);
        expect(sequence.stepError).toBe('Bad PO');

        // Same rejected codes held steady are cooled down; adding PO-1 passes immediately.
        await sequence.processFrame(['BAD-1', 'BAD-2'], 'camera');
        expect(wire.methodCalls).toHaveLength(1);

        await sequence.processFrame(['BAD-1', 'PO-1'], 'camera');
        expect(wire.methodCalls).toHaveLength(2);
        expect(sequence.results).toEqual({ po: 'PO-1' });
        expect(sequence.getCurrentField().key).toBe('sku');
    });

    it('throttles repeated identical camera scans so one held label does not fill every step', () => {
        vi.useFakeTimers();
        const { sequence } = mountSequence(() => null, {
            serverCheck: false,
            cooldownMs: 1500,
        });

        // Holding PO-1 across camera frames only accepts step 1 (po); distinct SKU-1 advances immediately.
        sequence.processScan('PO-1', 'camera');
        sequence.processScan('PO-1', 'camera');
        expect(sequence.results).toEqual({ po: 'PO-1' });
        expect(sequence.getCurrentField().key).toBe('sku');

        sequence.processScan('SKU-1', 'camera');
        expect(sequence.results).toEqual({ po: 'PO-1', sku: 'SKU-1' });
        expect(sequence.getCurrentField().key).toBe('serial');

        // After cooldown elapses, the same value is allowed again; hardware scans bypass camera cooldown.
        vi.advanceTimersByTime(1500);
        sequence.processScan('SKU-1', 'camera');
        expect(sequence.results).toEqual({ po: 'PO-1', sku: 'SKU-1', serial: 'SKU-1' });

        const { sequence: gun } = mountSequence(() => null, {
            serverCheck: false,
            cooldownMs: 1500,
        });
        gun.processScan('BIN-1', 'hardware');
        gun.processScan('BIN-1', 'hardware');
        expect(gun.results).toEqual({ po: 'BIN-1', sku: 'BIN-1' });
    });
});
