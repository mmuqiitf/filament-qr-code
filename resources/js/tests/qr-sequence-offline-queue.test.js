// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { qrFeedback } from '../camera/audio-feedback.js';
import { inputRouter } from '../hardware/input-router.js';
import { purgeExpiredQueues, resolveStorage } from '../offline/queue.js';
import qrScanSequenceComponent from '../sequence/qr-sequence.js';
import { createWireSpy, mountComponent } from './alpine-test-harness.js';

vi.mock('../camera/qr-camera-core.js', async (importOriginal) => ({
    ...(await importOriginal()),
    resolveDecoderModule: () => Promise.reject(new Error('no decoder in tests')),
}));

const fields = [
    { key: 'po', label: 'Purchase Order' },
    { key: 'sku', label: 'SKU' },
    { key: 'serial', label: 'Serial' },
];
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

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function mountQueuedSequence({ respond, offlineQueue = {}, ...options } = {}) {
    document.body.innerHTML = '<form><div id="seq"></div></form>';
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
            cooldownMs: 0,
            offline: 'queue',
            offlineQueue: {
                key: 'seq-k1',
                maxItems: 200,
                ttlMinutes: 720,
                lockSeconds: 120,
                storage: 'memory',
                fullMessage: 'Queue full.',
                ...offlineQueue,
            },
            ...options,
        }),
        { element: document.getElementById('seq'), wire },
    );

    mounted.push(sequence);

    return { sequence, wire, form: document.querySelector('form') };
}

function linearServer({ rejectCodes = new Set(), onComplete = null, initialValues = {} } = {}) {
    let values = { ...initialValues };
    const order = ['po', 'sku', 'serial'];

    return (key, method, args) => {
        if (method === 'completeQueuedSequence') {
            onComplete?.(values);

            return {
                passes: true,
                code: '',
                source: 'manual',
                message: null,
                record_key: null,
                step: 'serial',
                skipped: [],
                next_step: null,
                completed: true,
                invalid_step: null,
                submitted: true,
                reset: false,
                finished: false,
                values: { ...values },
            };
        }

        if (rejectCodes.has(args.code)) {
            return {
                passes: false,
                code: args.code,
                source: args.source,
                message: `Bad ${args.step}`,
                record_key: null,
                step: args.step,
                skipped: [],
                next_step: args.step,
                completed: false,
                invalid_step: null,
                submitted: null,
                reset: false,
                finished: false,
                values: { ...values },
            };
        }

        values = { ...values, [args.step]: args.code };
        const next = order.find((candidate) => !values[candidate]) ?? null;

        if (next === null && args.deferCompletion) {
            return {
                passes: true,
                code: args.code,
                source: args.source,
                message: null,
                record_key: null,
                step: args.step,
                skipped: [],
                next_step: null,
                completed: false,
                deferred_completion: true,
                invalid_step: null,
                submitted: null,
                reset: false,
                finished: false,
                values: { ...values },
            };
        }

        if (next === null) {
            onComplete?.(values);
        }

        return {
            passes: true,
            code: args.code,
            source: args.source,
            message: null,
            record_key: null,
            step: args.step,
            skipped: [],
            next_step: next,
            completed: next === null,
            invalid_step: null,
            submitted: next === null ? true : null,
            reset: false,
            finished: false,
            values: { ...values },
        };
    };
}

beforeEach(() => setOnline(true));

afterEach(() => {
    mounted.splice(0).forEach((sequence) => sequence.destroy());
    const memory = resolveStorage('memory');
    for (let index = memory.length - 1; index >= 0; index--) memory.removeItem(memory.key(index));
    inputRouter().destroy();
    document.body.innerHTML = '';
    seen.splice(0).forEach(([name, listener]) => window.removeEventListener(name, listener));
    vi.restoreAllMocks();
    setOnline(true);
});

describe('qrScanSequence linear offline queue', () => {
    it('queues linear steps offline, advances cursor, holds completion until drain, and fires qr-sequence-completed once', async () => {
        const queued = capture('qr-scan-queued');
        const replayed = capture('qr-scan-replayed');
        const steps = capture('qr-sequence-step');
        const completed = capture('qr-sequence-completed');

        const { sequence, wire, form } = mountQueuedSequence({ respond: linearServer() });
        await settle();

        setOnline(false);
        await sequence.processScan('PO-1', 'hardware');
        expect(sequence.getCurrentField().key).toBe('sku');
        await sequence.processScan('SKU-1', 'camera');
        expect(sequence.getCurrentField().key).toBe('serial');
        await sequence.processScan('SN-1', 'hardware');

        expect(wire.methodCalls).toEqual([]);
        expect(sequence.results).toEqual({});
        expect(sequence.queuedCount).toBe(3);
        expect(sequence.isCompleted).toBe(false);
        expect(completed).toEqual([]);
        expect(queued.map((detail) => detail.value)).toEqual(['PO-1', 'SKU-1', 'SN-1']);

        // Submit guard blocks while scans remain queued.
        const submitEvent = new Event('submit', { bubbles: true, cancelable: true });
        form.dispatchEvent(submitEvent);
        expect(submitEvent.defaultPrevented).toBe(true);
        expect(sequence.submitNotice).toContain('(3)');

        setOnline(true);
        await pause(600);

        expect(
            wire.methodCalls.map(([, method, args]) => [method, args.step, args.code, Boolean(args.deferCompletion)]),
        ).toEqual([
            ['handleStepScan', 'po', 'PO-1', true],
            ['handleStepScan', 'sku', 'SKU-1', true],
            ['handleStepScan', 'serial', 'SN-1', false],
        ]);
        expect(steps.map((detail) => [detail.field, detail.value, detail.replayed])).toEqual([
            ['po', 'PO-1', true],
            ['sku', 'SKU-1', true],
            ['serial', 'SN-1', true],
        ]);
        expect(replayed.map((detail) => [detail.step, detail.value, detail.passes])).toEqual([
            ['po', 'PO-1', true],
            ['sku', 'SKU-1', true],
            ['serial', 'SN-1', true],
        ]);
        expect(completed).toEqual([
            { results: { po: 'PO-1', sku: 'SKU-1', serial: 'SN-1' }, submitted: true, replayed: true },
        ]);
        expect(sequence.queuedCount).toBe(0);
        expect(sequence.isCompleted).toBe(true);
        expect(sequence.announcement).toBe('Held scans sent: 3.');
    });

    it('halts on rejection without advancing to queued steps behind it, and supports rescan, retry, skip, and discard', async () => {
        const tones = vi.spyOn(qrFeedback, 'playTones').mockImplementation(() => {});
        const dropped = capture('qr-scan-queue-dropped');
        const completed = capture('qr-sequence-completed');
        const rejectCodes = new Set(['BAD-SKU']);

        const { sequence, wire } = mountQueuedSequence({ respond: linearServer({ rejectCodes }) });
        await settle();

        setOnline(false);
        await sequence.processScan('PO-1', 'hardware');
        await sequence.processScan('BAD-SKU', 'hardware');
        await sequence.processScan('SN-1', 'hardware');

        setOnline(true);
        await pause(600);

        // Halted on sku; serial stays pending behind it; no error beep on replay halt.
        expect(wire.methodCalls).toHaveLength(2);
        expect(sequence.haltedScan).toMatchObject({ step: 'sku', code: 'BAD-SKU', status: 'halted' });
        expect(sequence.queuedCount).toBe(2);
        expect(sequence.getCurrentField().key).toBe('sku');
        expect(sequence.stepError).toBe('Bad sku');
        expect(sequence.queueView()).toBe('halted');
        expect(sequence.queueHeadline()).toBe('Paused on SKU. Retry, skip, or discard.');
        expect(completed).toEqual([]);
        expect(tones).not.toHaveBeenCalled();

        // Retry with same still-bad code stays halted.
        sequence.retryHaltedStep('sku');
        await pause(40);
        expect(wire.methodCalls).toHaveLength(3);
        expect(sequence.haltedScan).toMatchObject({ step: 'sku', code: 'BAD-SKU' });

        // Rescanning the halted step with a valid code replaces it and drains the rest!
        await sequence.processScan('SKU-1', 'hardware');
        await pause(40);

        expect(sequence.queuedCount).toBe(0);
        expect(sequence.haltedScan).toBeNull();
        expect(sequence.results).toEqual({ po: 'PO-1', sku: 'SKU-1', serial: 'SN-1' });
        expect(completed).toHaveLength(1);

        // Now test Skip: skips halted sku, replays serial, and focuses empty sku.
        const { sequence: seqSkip } = mountQueuedSequence({
            respond: linearServer({ rejectCodes: new Set(['BAD-2']) }),
            offlineQueue: { key: 'seq-skip' },
        });
        mounted.push(seqSkip);
        await settle();

        setOnline(false);
        await seqSkip.processScan('PO-2', 'hardware');
        await seqSkip.processScan('BAD-2', 'hardware');
        await seqSkip.processScan('SN-2', 'hardware');
        setOnline(true);
        await pause(600);

        expect(seqSkip.haltedScan).toMatchObject({ step: 'sku', code: 'BAD-2' });
        seqSkip.skipHaltedStep('sku');
        await pause(40);

        expect(seqSkip.queuedCount).toBe(0);
        expect(seqSkip.results).toEqual({ po: 'PO-2', serial: 'SN-2' });
        expect(seqSkip.getCurrentField().key).toBe('sku');
        expect(seqSkip.isCompleted).toBe(false);
        expect(dropped).toContainEqual(expect.objectContaining({ value: 'BAD-2', reason: 'skipped' }));

        // Now test Discard: drops halted step AND everything queued behind it.
        const { sequence: seqDiscard } = mountQueuedSequence({
            respond: linearServer({ rejectCodes: new Set(['BAD-3']) }),
            offlineQueue: { key: 'seq-discard' },
        });
        mounted.push(seqDiscard);
        await settle();

        setOnline(false);
        await seqDiscard.processScan('PO-3', 'hardware');
        await seqDiscard.processScan('BAD-3', 'hardware');
        await seqDiscard.processScan('SN-3', 'hardware');
        setOnline(true);
        await pause(600);

        seqDiscard.discardHaltedStep('sku');
        expect(seqDiscard.queuedCount).toBe(0);
        expect(seqDiscard.haltedScan).toBeNull();
        expect(seqDiscard.results).toEqual({ po: 'PO-3' });
        expect(seqDiscard.getCurrentField().key).toBe('sku');
        expect(dropped).toContainEqual(expect.objectContaining({ value: 'BAD-3', reason: 'discarded' }));
        expect(dropped).toContainEqual(expect.objectContaining({ value: 'SN-3', reason: 'discarded' }));
    });

    it('holds a live scan lost mid-request under the same scanId and pauses on 419', async () => {
        let calls = 0;
        const { sequence, wire } = mountQueuedSequence({
            respond: (key, method, args) => {
                calls++;
                if (calls === 1) return Promise.reject({ status: null });
                if (calls === 2) return Promise.reject({ status: 419 });

                return Promise.resolve(linearServer()(key, method, args));
            },
        });
        await settle();

        const first = await sequence.processScan('PO-1', 'manual');
        expect(first).toMatchObject({ queued: true });
        expect(sequence.queuedCount).toBe(1);
        expect(sequence.results).toEqual({});

        // Retry gets 419 -> pauses with session_expired keeping the scanId.
        window.dispatchEvent(new Event('online'));
        await pause(40);

        expect(sequence.queuePaused).toBe('session_expired');
        expect(sequence.queuedCount).toBe(1);
        expect(wire.methodCalls[1][2].scanId).toBe(wire.methodCalls[0][2].scanId);

        // Resuming after reload/auth sends the exact same scanId and succeeds.
        sequence.resumeQueue();
        await pause(40);

        expect(wire.methodCalls[2][2].scanId).toBe(wire.methodCalls[0][2].scanId);
        expect(sequence.queuedCount).toBe(0);
        expect(sequence.results).toEqual({ po: 'PO-1' });
    });

    it('queues typed edits while offline without marking them confirmed, and rejects when full', async () => {
        const { sequence, wire } = mountQueuedSequence({
            respond: linearServer(),
            offlineQueue: { maxItems: 1 },
        });
        await settle();

        setOnline(false);
        sequence.results.po = 'PO-TYPED';
        sequence.syncEditedValue('po');

        expect(wire.methodCalls).toEqual([]);
        expect(sequence.results).toEqual({});
        expect(sequence.heldScans).toMatchObject([{ step: 'po', code: 'PO-TYPED', source: 'manual' }]);
        expect(sequence.getCurrentField().key).toBe('sku');

        const fullResult = await sequence.processScan('SKU-9', 'hardware');
        expect(fullResult).toMatchObject({ passes: false, message: 'Queue full.' });
        expect(sequence.stepError).toBe('Queue full.');
    });

    it('calls completeQueuedSequence once if an earlier step deferred completion and the trailing halted step was skipped', async () => {
        const completions = [];
        const completedEvents = capture('qr-sequence-completed');
        const server = linearServer({
            rejectCodes: new Set(['BAD-SN']),
            initialValues: { sku: 'SKU-1', serial: 'SN-OLD' },
            onComplete: (values) => completions.push({ ...values }),
        });

        const { sequence, wire } = mountQueuedSequence({
            respond: server,
            values: { sku: 'SKU-1', serial: 'SN-OLD' },
        });
        await settle();

        setOnline(false);
        sequence.goToStep('po');
        await sequence.processScan('PO-2', 'hardware');
        sequence.goToStep('serial');
        await sequence.processScan('BAD-SN', 'hardware');

        setOnline(true);
        await pause(600);

        expect(completions).toEqual([]);
        expect(completedEvents).toEqual([]);
        expect(sequence.haltedScan).toMatchObject({ step: 'serial', code: 'BAD-SN' });

        seqSkipCheck: {
            sequence.skipHaltedStep('serial');
            await pause(40);
            break seqSkipCheck;
        }

        expect(wire.methodCalls.some(([, method]) => method === 'completeQueuedSequence')).toBe(true);
        expect(completions).toEqual([{ sku: 'SKU-1', serial: 'SN-OLD', po: 'PO-2' }]);
        expect(completedEvents).toEqual([
            { results: { sku: 'SKU-1', serial: 'SN-OLD', po: 'PO-2' }, submitted: true, replayed: true },
        ]);
    });

    it('queues multi-code frames across uncovered steps while offline', async () => {
        const { sequence } = mountQueuedSequence({
            respond: linearServer(),
            multiCode: true,
        });
        await settle();

        setOnline(false);
        await sequence.processFrame(['PO-1', 'SKU-1'], 'camera');

        expect(sequence.heldScans.map((entry) => [entry.step, entry.code])).toEqual([
            ['po', 'PO-1'],
            ['sku', 'SKU-1'],
        ]);
        expect(sequence.getCurrentField().key).toBe('serial');
    });

    it('preserves sequence focus when pending step inputs unmount and clears unconfirmed results on replaceHaltedScan', async () => {
        const { sequence } = mountQueuedSequence({
            respond: linearServer({ rejectCodes: new Set(['BAD-SKU']) }),
        });
        await settle();

        const seqEl = document.getElementById('seq');
        seqEl.setAttribute('tabindex', '-1');
        // Real Alpine flushes reactive <template x-if> removals before running $nextTick callbacks.
        sequence.$nextTick = (callback) => queueMicrotask(callback);
        seqEl.innerHTML = '<input data-qr-step="po" /><input data-qr-step="sku" /><input data-qr-step="serial" />';
        const poInput = seqEl.querySelector('[data-qr-step="po"]');
        poInput.focus();
        expect(document.activeElement).toBe(poInput);

        setOnline(false);
        sequence.processScan('PO-1', 'hardware');
        poInput.remove(); // Matches <template x-if="!pendingForStep"> unmounting during the same tick before $nextTick.
        await settle();

        expect(document.activeElement).toBe(seqEl.querySelector('[data-qr-step="sku"]'));

        sequence.processScan('BAD-SKU', 'hardware');
        seqEl.querySelector('[data-qr-step="sku"]').remove();
        await settle();
        expect(document.activeElement).toBe(seqEl.querySelector('[data-qr-step="serial"]'));

        sequence.processScan('SN-1', 'hardware');
        seqEl.querySelector('[data-qr-step="serial"]').remove();
        await settle();

        expect(document.activeElement).toBe(seqEl);

        // Online replay halts on BAD-SKU and restores the halted step input + focus; replacing resets unconfirmed results.
        setOnline(true);
        await pause(600);
        const restoredSkuInput = document.createElement('input');
        restoredSkuInput.setAttribute('data-qr-step', 'sku');
        seqEl.appendChild(restoredSkuInput);
        await settle();

        sequence.handleSequenceHalted(sequence.haltedScan, {
            passes: false,
            step: 'sku',
            message: 'Bad sku',
            checked: true,
            values: { po: 'PO-1' },
        });
        await settle();
        expect(document.activeElement).toBe(restoredSkuInput);

        sequence.results.sku = 'TYPED-IN-PROGRESS';
        sequence.replaceHaltedScan('SKU-1', 'hardware');
        expect(sequence.results).toEqual({ po: 'PO-1' });
        await pause(40);
        expect(sequence.results).toEqual({ po: 'PO-1', sku: 'SKU-1', serial: 'SN-1' });
    });
});

function repeatServer({
    rejectCodes = new Set(),
    advance = true,
    finishCode = null,
    repeatLimit = 3,
    onComplete = null,
    initialValues = {},
} = {}) {
    let values = { ...initialValues };
    const order = ['po', 'serials', 'box'];

    const isFilled = (key, state) => {
        if (key !== 'serials') return Boolean(state[key]);

        return Array.isArray(state.serials) && state.serials.length >= (repeatLimit ?? 1);
    };

    const nextEmpty = (state, afterStep = null) => {
        const start = afterStep ? order.indexOf(afterStep) + 1 : 0;
        const after = order.slice(start).find((key) => !isFilled(key, state));
        if (after) return after;

        return order.find((key) => !isFilled(key, state)) ?? null;
    };

    return (key, method, args) => {
        if (method === 'completeQueuedSequence') {
            onComplete?.(values);

            return {
                passes: true,
                code: '',
                source: 'manual',
                message: null,
                record_key: null,
                step: 'box',
                skipped: [],
                next_step: null,
                completed: true,
                invalid_step: null,
                submitted: true,
                reset: false,
                finished: false,
                values: { ...values },
            };
        }

        if (method === 'finishStep') {
            const count = Array.isArray(values.serials) ? values.serials.length : 0;
            const needed = repeatLimit ?? 1;
            if (count < needed) {
                return {
                    passes: false,
                    code: '',
                    source: 'manual',
                    message: `Scan at least ${needed} code(s) before finishing this step.`,
                    step: args.step,
                    next_step: args.step,
                    completed: false,
                    finished: false,
                    values: { ...values },
                };
            }

            const next = nextEmpty(values, args.step);
            if (next === null && args.deferCompletion) {
                return {
                    passes: true,
                    code: '',
                    source: 'manual',
                    step: args.step,
                    next_step: null,
                    completed: false,
                    deferred_completion: true,
                    finished: true,
                    values: { ...values },
                };
            }

            if (next === null) onComplete?.(values);

            return {
                passes: true,
                code: '',
                source: 'manual',
                step: args.step,
                next_step: next,
                completed: next === null,
                submitted: next === null ? true : null,
                finished: true,
                values: { ...values },
            };
        }

        if (args.step === 'serials' && finishCode && args.code === finishCode) {
            const count = Array.isArray(values.serials) ? values.serials.length : 0;
            const needed = repeatLimit ?? 1;
            if (count < needed) {
                return {
                    passes: false,
                    code: args.code,
                    source: args.source,
                    message: `Scan at least ${needed} code(s) before finishing this step.`,
                    step: 'serials',
                    next_step: 'serials',
                    completed: false,
                    finished: false,
                    values: { ...values },
                };
            }

            const next = nextEmpty(values, 'serials');
            if (next === null && args.deferCompletion) {
                return {
                    passes: true,
                    code: args.code,
                    source: args.source,
                    step: 'serials',
                    next_step: null,
                    completed: false,
                    deferred_completion: true,
                    finished: true,
                    values: { ...values },
                };
            }

            if (next === null) onComplete?.(values);

            return {
                passes: true,
                code: args.code,
                source: args.source,
                step: 'serials',
                next_step: next,
                completed: next === null,
                submitted: next === null ? true : null,
                finished: true,
                values: { ...values },
            };
        }

        if (rejectCodes.has(args.code)) {
            return {
                passes: false,
                code: args.code,
                source: args.source,
                message: `Bad ${args.step}`,
                step: args.step,
                next_step: args.step,
                completed: false,
                finished: false,
                values: { ...values },
            };
        }

        if (args.step === 'serials') {
            const current = Array.isArray(values.serials) ? values.serials : [];
            if (repeatLimit !== null && current.length >= repeatLimit) {
                return {
                    passes: false,
                    code: args.code,
                    source: args.source,
                    message: `This step already has ${repeatLimit} codes.`,
                    step: 'serials',
                    next_step: 'serials',
                    completed: false,
                    finished: false,
                    values: { ...values },
                };
            }
            if (current.includes(args.code)) {
                return {
                    passes: false,
                    code: args.code,
                    source: args.source,
                    message: `"${args.code}" was already scanned in this step.`,
                    step: 'serials',
                    next_step: 'serials',
                    completed: false,
                    finished: false,
                    values: { ...values },
                };
            }

            values = { ...values, serials: [...current, args.code] };
            const full = repeatLimit !== null && values.serials.length >= repeatLimit;
            const next = full && advance ? nextEmpty(values, 'serials') : 'serials';

            if (next === null && args.deferCompletion) {
                return {
                    passes: true,
                    code: args.code,
                    source: args.source,
                    step: 'serials',
                    next_step: null,
                    completed: false,
                    deferred_completion: true,
                    finished: false,
                    values: { ...values },
                };
            }

            if (next === null) onComplete?.(values);

            return {
                passes: true,
                code: args.code,
                source: args.source,
                step: 'serials',
                next_step: next,
                completed: next === null,
                submitted: next === null ? true : null,
                finished: false,
                values: { ...values },
            };
        }

        values = { ...values, [args.step]: args.code };
        const next = nextEmpty(values, args.step);

        if (next === null && args.deferCompletion) {
            return {
                passes: true,
                code: args.code,
                source: args.source,
                step: args.step,
                next_step: null,
                completed: false,
                deferred_completion: true,
                finished: false,
                values: { ...values },
            };
        }

        if (next === null) onComplete?.(values);

        return {
            passes: true,
            code: args.code,
            source: args.source,
            step: args.step,
            next_step: next,
            completed: next === null,
            submitted: next === null ? true : null,
            finished: false,
            values: { ...values },
        };
    };
}

const repeatFields = [
    { key: 'po', label: 'PO' },
    { key: 'serials', label: 'Serials' },
    { key: 'box', label: 'Box' },
];

const repeatSteps = ({ repeat = 3, advance = true, finishCode = null } = {}) => [
    { key: 'po', optional: false, sticky: false, repeating: false, repeat: null, advance: false, active: true },
    {
        key: 'serials',
        optional: false,
        sticky: false,
        repeating: true,
        repeat,
        advance,
        active: true,
        ...(finishCode ? { finishCode } : {}),
    },
    { key: 'box', optional: false, sticky: false, repeating: false, repeat: null, advance: false, active: true },
];

describe('qrScanSequence counted repeat() offline queue', () => {
    it('queues counted repeat(n) items offline, updates k/n without overwriting on manual reselect, and completes once', async () => {
        const completions = [];
        const completed = capture('qr-sequence-completed');

        const { sequence, wire } = mountQueuedSequence({
            fields: repeatFields,
            steps: repeatSteps({ repeat: 3, advance: true }),
            respond: repeatServer({ repeatLimit: 3, onComplete: (vals) => completions.push({ ...vals }) }),
        });
        await settle();

        setOnline(false);
        await sequence.processScan('PO-1', 'hardware');
        expect(sequence.getCurrentField().key).toBe('serials');
        expect(sequence.stepProgress('serials')).toBe('0 / 3');

        await sequence.processScan('SN-1', 'hardware');
        expect(sequence.stepProgress('serials')).toBe('1 / 3');
        expect(sequence.getCurrentField().key).toBe('serials');

        // Re-selecting the repeat step must append, never overwrite SN-1.
        sequence.setCurrentField(1);
        await sequence.processScan('SN-2', 'hardware');
        expect(sequence.stepProgress('serials')).toBe('2 / 3');
        expect(sequence.getCurrentField().key).toBe('serials');

        await sequence.processScan('SN-3', 'hardware');
        expect(sequence.stepProgress('serials')).toBe('3 / 3');
        expect(sequence.getCurrentField().key).toBe('box');

        await sequence.processScan('BOX-1', 'hardware');
        expect(sequence.allStepsCovered()).toBe(true);
        expect(sequence.queuedCount).toBe(5);
        expect(completions).toEqual([]);
        expect(completed).toEqual([]);

        setOnline(true);
        await pause(600);

        expect(
            wire.methodCalls.map(([, method, args]) => [method, args.step, args.code, Boolean(args.deferCompletion)]),
        ).toEqual([
            ['handleStepScan', 'po', 'PO-1', true],
            ['handleStepScan', 'serials', 'SN-1', true],
            ['handleStepScan', 'serials', 'SN-2', true],
            ['handleStepScan', 'serials', 'SN-3', true],
            ['handleStepScan', 'box', 'BOX-1', false],
        ]);
        expect(sequence.results).toEqual({ po: 'PO-1', serials: ['SN-1', 'SN-2', 'SN-3'], box: 'BOX-1' });
        expect(completions).toEqual([{ po: 'PO-1', serials: ['SN-1', 'SN-2', 'SN-3'], box: 'BOX-1' }]);
        expect(completed).toHaveLength(1);
        expect(sequence.isCompleted).toBe(true);
    });

    it('supports RepeatComplete::Wait with finishWith() and Done button offline', async () => {
        const completed = capture('qr-sequence-completed');

        const { sequence } = mountQueuedSequence({
            fields: repeatFields,
            steps: repeatSteps({ repeat: 2, advance: false, finishCode: 'DONE' }),
            respond: repeatServer({ repeatLimit: 2, advance: false, finishCode: 'DONE' }),
        });
        await settle();

        setOnline(false);
        await sequence.processScan('PO-1', 'hardware');
        await sequence.processScan('SN-1', 'hardware');

        // Early finish rejected locally before reaching 2/2.
        const earlyFinish = await sequence.processScan('DONE', 'hardware');
        expect(earlyFinish).toMatchObject({ passes: false });
        expect(sequence.queuedCount).toBe(2);

        await sequence.processScan('SN-2', 'hardware');
        expect(sequence.stepProgress('serials')).toBe('2 / 2');
        expect(sequence.getCurrentField().key).toBe('serials');

        // Extra code past 2/2 rejected locally in Wait mode.
        const overflow = await sequence.processScan('SN-9', 'hardware');
        expect(overflow).toMatchObject({ passes: false });
        expect(sequence.queuedCount).toBe(3);

        // finishWith code advances cursor to box without inflating k/n.
        await sequence.processScan('DONE', 'hardware');
        expect(sequence.stepProgress('serials')).toBe('2 / 2');
        expect(sequence.getCurrentField().key).toBe('box');

        await sequence.processScan('BOX-1', 'hardware');
        expect(sequence.allStepsCovered()).toBe(true);

        setOnline(true);
        await pause(600);

        expect(sequence.results).toEqual({ po: 'PO-1', serials: ['SN-1', 'SN-2'], box: 'BOX-1' });
        expect(completed).toHaveLength(1);

        // Variant B: Done button (finishStep) offline.
        const { sequence: seqDone, wire: wireDone } = mountQueuedSequence({
            fields: repeatFields,
            steps: repeatSteps({ repeat: 2, advance: false }),
            respond: repeatServer({ repeatLimit: 2, advance: false }),
            offlineQueue: { key: 'seq-repeat-done' },
        });
        mounted.push(seqDone);
        await settle();

        setOnline(false);
        await seqDone.processScan('PO-2', 'hardware');
        await seqDone.processScan('SN-10', 'hardware');
        await seqDone.processScan('SN-11', 'hardware');
        expect(seqDone.getCurrentField().key).toBe('serials');

        await seqDone.finishStep('serials');
        expect(seqDone.getCurrentField().key).toBe('box');
        await seqDone.processScan('BOX-2', 'hardware');

        setOnline(true);
        await pause(600);

        expect(
            wireDone.methodCalls.some(
                ([, method, args]) => method === 'finishStep' && args.step === 'serials' && Boolean(args.scanId),
            ),
        ).toBe(true);
        expect(seqDone.results).toEqual({ po: 'PO-2', serials: ['SN-10', 'SN-11'], box: 'BOX-2' });
    });

    it('halts on a rejected item inside repeat(n), excludes halted from k/n, and supports replace, skip, and discard', async () => {
        const completed = capture('qr-sequence-completed');
        const { sequence } = mountQueuedSequence({
            fields: repeatFields,
            steps: repeatSteps({ repeat: 3, advance: true }),
            respond: repeatServer({ repeatLimit: 3, rejectCodes: new Set(['BAD-SN']) }),
            offlineQueue: { key: 'seq-repeat-halt' },
        });
        await settle();

        setOnline(false);
        await sequence.processScan('PO-1', 'hardware');
        await sequence.processScan('SN-1', 'hardware');
        await sequence.processScan('BAD-SN', 'hardware');
        await sequence.processScan('SN-2', 'hardware');
        await sequence.processScan('BOX-1', 'hardware');

        setOnline(true);
        await pause(600);

        expect(sequence.haltedScan).toMatchObject({ step: 'serials', code: 'BAD-SN', status: 'halted' });
        // 1 confirmed (SN-1) + 1 pending behind halt (SN-2) = 2/3 (halted BAD-SN is not counted).
        expect(sequence.stepProgress('serials')).toBe('2 / 3');
        expect(sequence.pendingItemScansForStep('serials').map((item) => item.code)).toEqual(['SN-2']);

        // Skip BAD-SN: SN-2 and BOX-1 drain, leaving serials at 2/3 and returning cursor to serials.
        sequence.skipHaltedStep('serials');
        await pause(40);

        expect(sequence.queuedCount).toBe(0);
        expect(sequence.results).toEqual({ po: 'PO-1', serials: ['SN-1', 'SN-2'], box: 'BOX-1' });
        expect(sequence.getCurrentField().key).toBe('serials');
        expect(sequence.isCompleted).toBe(false);
        expect(completed).toEqual([]);

        // Scanning the 3rd valid serial online completes the sequence!
        await sequence.processScan('SN-3', 'hardware');
        expect(sequence.isCompleted).toBe(true);
        expect(completed).toHaveLength(1);

        // Rescan / replace on halted repeat item keeps SN-2 behind it and completes.
        const { sequence: seqReplace } = mountQueuedSequence({
            fields: repeatFields,
            steps: repeatSteps({ repeat: 3, advance: true }),
            respond: repeatServer({ repeatLimit: 3, rejectCodes: new Set(['BAD-SN']) }),
            offlineQueue: { key: 'seq-repeat-replace' },
        });
        mounted.push(seqReplace);
        await settle();

        setOnline(false);
        await seqReplace.processScan('PO-2', 'hardware');
        await seqReplace.processScan('SN-1', 'hardware');
        await seqReplace.processScan('BAD-SN', 'hardware');
        await seqReplace.processScan('SN-2', 'hardware');
        await seqReplace.processScan('BOX-2', 'hardware');
        setOnline(true);
        await pause(600);

        await seqReplace.processScan('SN-99', 'hardware');
        await pause(40);

        expect(seqReplace.queuedCount).toBe(0);
        expect(seqReplace.results).toEqual({ po: 'PO-2', serials: ['SN-1', 'SN-99', 'SN-2'], box: 'BOX-2' });
        expect(seqReplace.isCompleted).toBe(true);

        // Discard drops halted item and pending items behind it, returning cursor to serials.
        const { sequence: seqDiscard } = mountQueuedSequence({
            fields: repeatFields,
            steps: repeatSteps({ repeat: 3, advance: true }),
            respond: repeatServer({ repeatLimit: 3, rejectCodes: new Set(['BAD-SN']) }),
            offlineQueue: { key: 'seq-repeat-discard' },
        });
        mounted.push(seqDiscard);
        await settle();

        setOnline(false);
        await seqDiscard.processScan('PO-3', 'hardware');
        await seqDiscard.processScan('SN-1', 'hardware');
        await seqDiscard.processScan('BAD-SN', 'hardware');
        await seqDiscard.processScan('SN-2', 'hardware');
        await seqDiscard.processScan('BOX-3', 'hardware');
        setOnline(true);
        await pause(600);

        seqDiscard.discardHaltedStep('serials');
        expect(seqDiscard.queuedCount).toBe(0);
        expect(seqDiscard.results).toEqual({ po: 'PO-3', serials: ['SN-1'] });
        expect(seqDiscard.getCurrentField().key).toBe('serials');
    });

    it('drops orphaned finish entries when removing a pending repeat item and syncs cursor on setRepeatCount', async () => {
        const dropped = capture('qr-scan-queue-dropped');
        const { sequence } = mountQueuedSequence({
            fields: repeatFields,
            steps: repeatSteps({ repeat: 2, advance: false, finishCode: 'DONE' }),
            respond: repeatServer({ repeatLimit: 2, advance: false, finishCode: 'DONE' }),
            offlineQueue: { key: 'seq-repeat-remove' },
        });
        await settle();

        setOnline(false);
        await sequence.processScan('PO-1', 'hardware');
        await sequence.processScan('SN-1', 'hardware');
        await sequence.processScan('SN-2', 'hardware');
        await sequence.processScan('DONE', 'hardware');
        expect(sequence.getCurrentField().key).toBe('box');

        const sn2 = sequence.pendingItemScansForStep('serials').find((item) => item.code === 'SN-2');
        sequence.removePendingScan('serials', sn2.id);

        expect(sequence.stepProgress('serials')).toBe('1 / 2');
        expect(sequence.pendingFinishForStep('serials')).toBeNull();
        expect(sequence.getCurrentField().key).toBe('serials');
        expect(dropped).toContainEqual(expect.objectContaining({ value: 'DONE', reason: 'superseded' }));

        // Raising repeat count via setRepeatCount pulls cursor back to repeat step.
        const { sequence: seqResize } = mountQueuedSequence({
            fields: repeatFields,
            steps: repeatSteps({ repeat: 2, advance: true }),
            respond: repeatServer({ repeatLimit: 2, advance: true }),
            offlineQueue: { key: 'seq-repeat-resize' },
        });
        mounted.push(seqResize);
        await settle();

        setOnline(false);
        await seqResize.processScan('PO-2', 'hardware');
        await seqResize.processScan('SN-1', 'hardware');
        await seqResize.processScan('SN-2', 'hardware');
        expect(seqResize.getCurrentField().key).toBe('box');

        seqResize.setRepeatCount('serials', 4);
        expect(seqResize.getCurrentField().key).toBe('serials');
        expect(seqResize.stepProgress('serials')).toBe('2 / 4');
    });

    it('queues multi-code frames into repeat(n) and respects Wait + finishCode boundaries', async () => {
        const { sequence } = mountQueuedSequence({
            fields: repeatFields,
            steps: repeatSteps({ repeat: 2, advance: false, finishCode: 'DONE' }),
            respond: repeatServer({ repeatLimit: 2, advance: false, finishCode: 'DONE' }),
            multiCode: true,
            offlineQueue: { key: 'seq-repeat-multicode' },
        });
        await settle();

        setOnline(false);
        await sequence.processScan('PO-1', 'hardware');
        await sequence.processFrame(['SN-1', 'SN-2', 'SN-EXTRA', 'DONE', 'BOX-1'], 'camera');

        expect(sequence.pendingItemScansForStep('serials').map((item) => item.code)).toEqual(['SN-1', 'SN-2']);
        expect(sequence.pendingFinishForStep('serials')).toMatchObject({ code: 'DONE', isFinish: true });
        expect(sequence.heldScans.map((item) => [item.step, item.code])).toEqual([
            ['po', 'PO-1'],
            ['serials', 'SN-1'],
            ['serials', 'SN-2'],
            ['serials', 'DONE'],
            ['box', 'BOX-1'],
        ]);
        expect(sequence.allStepsCovered()).toBe(true);
    });

    it('keeps focus on the sequence root when advancing offline or halting on a repeat step without an input', async () => {
        const { sequence } = mountQueuedSequence({
            fields: repeatFields,
            steps: repeatSteps({ repeat: 2, advance: true }),
            respond: repeatServer({ repeatLimit: 2, advance: true, rejectCodes: new Set(['BAD-SN']) }),
            offlineQueue: { key: 'seq-repeat-focus' },
        });
        await settle();

        const seqEl = document.getElementById('seq');
        seqEl.setAttribute('tabindex', '-1');
        sequence.$nextTick = (callback) => queueMicrotask(callback);
        seqEl.innerHTML = '<input data-qr-step="po" /><input data-qr-step="box" />';
        const poInput = seqEl.querySelector('[data-qr-step="po"]');
        poInput.focus();
        expect(document.activeElement).toBe(poInput);

        setOnline(false);
        sequence.processScan('PO-1', 'hardware');
        poInput.remove();
        await settle();

        expect(sequence.getCurrentField().key).toBe('serials');
        expect(document.activeElement).toBe(seqEl);

        sequence.processScan('BAD-SN', 'hardware');
        await settle();
        expect(document.activeElement).toBe(seqEl);

        setOnline(true);
        await pause(600);
        expect(sequence.haltedScan?.step).toBe('serials');
        expect(document.activeElement).toBe(seqEl);
    });

    it('queues open-ended repeat() offline, enforces 1-code minimum unless optional, and drops orphan finish', async () => {
        const openSteps = [
            { key: 'po', optional: false, sticky: false, repeating: false, repeat: null, advance: false, active: true },
            {
                key: 'serials',
                optional: false,
                sticky: false,
                repeating: true,
                repeat: null,
                advance: false,
                active: true,
                finishCode: 'DONE',
            },
            {
                key: 'box',
                optional: false,
                sticky: false,
                repeating: false,
                repeat: null,
                advance: false,
                active: true,
            },
        ];
        const { sequence } = mountQueuedSequence({
            fields: repeatFields,
            steps: openSteps,
            respond: repeatServer({ repeatLimit: null, advance: false, finishCode: 'DONE' }),
            multiCode: true,
            offlineQueue: { key: 'seq-open-repeat' },
        });
        await settle();

        setOnline(false);
        await sequence.processScan('PO-1', 'hardware');
        expect(sequence.getCurrentField().key).toBe('serials');

        // 0 codes cannot finish a required open-ended repeat step.
        const rejectedEmpty = await sequence.finishStep('serials');
        expect(rejectedEmpty.passes).toBe(false);
        const rejectedCode = await sequence.processScan('DONE', 'hardware');
        expect(rejectedCode.passes).toBe(false);

        // Multi-code frame accumulates multiple serials without stopping after 1, then DONE advances to box.
        await sequence.processFrame(['SN-1', 'SN-2', 'SN-3', 'DONE'], 'camera');
        expect(sequence.pendingItemScansForStep('serials').map((item) => item.code)).toEqual(['SN-1', 'SN-2', 'SN-3']);
        expect(sequence.pendingFinishForStep('serials')).toMatchObject({ code: 'DONE', isFinish: true });
        expect(sequence.getCurrentField().key).toBe('box');

        // Removing items down to 0 also drops the orphaned finish entry.
        for (const item of [...sequence.pendingItemScansForStep('serials')]) {
            sequence.removePendingScan('serials', item.id);
        }
        expect(sequence.pendingFinishForStep('serials')).toBeNull();
        expect(sequence.getCurrentField().key).toBe('serials');

        // Re-scan 2 items, click Done, and scan box; reconnect completes once.
        await sequence.processScan('SN-10', 'hardware');
        await sequence.processScan('SN-11', 'hardware');
        expect(sequence.getCurrentField().key).toBe('serials');
        await sequence.finishStep('serials');
        await sequence.processScan('BOX-1', 'hardware');
        expect(sequence.allStepsCovered()).toBe(true);

        setOnline(true);
        await pause(600);
        expect(sequence.confirmedResults).toEqual({
            po: 'PO-1',
            serials: ['SN-10', 'SN-11'],
            box: 'BOX-1',
        });

        // Optional open-ended repeat allows finishing with 0 codes.
        const { sequence: optOpen } = mountQueuedSequence({
            fields: repeatFields,
            steps: openSteps.map((step) => (step.key === 'serials' ? { ...step, optional: true } : step)),
            respond: repeatServer({ repeatLimit: null, advance: false, finishCode: 'DONE' }),
            offlineQueue: { key: 'seq-open-repeat-opt' },
        });
        await settle();

        setOnline(false);
        await optOpen.processScan('PO-2', 'hardware');
        const allowedEmpty = await optOpen.finishStep('serials');
        expect(allowedEmpty.queued).toBe(true);
        expect(optOpen.getCurrentField().key).toBe('box');
    });

    it('skips static optional() steps in the middle or at the tail and completes once drained', async () => {
        const trailingFields = [
            { key: 'po', label: 'PO' },
            { key: 'note', label: 'Note' },
        ];
        const trailingSteps = [
            { key: 'po', optional: false, sticky: false, repeating: false, repeat: null, advance: false, active: true },
            {
                key: 'note',
                optional: true,
                sticky: false,
                repeating: false,
                repeat: null,
                advance: false,
                active: true,
            },
        ];
        let values = {};
        let completions = 0;

        const { sequence, wire } = mountQueuedSequence({
            fields: trailingFields,
            steps: trailingSteps,
            offlineQueue: { key: 'seq-optional-tail' },
            respond: (_key, method, args) => {
                if (method === 'completeQueuedSequence') {
                    completions++;

                    return {
                        passes: true,
                        code: '',
                        source: 'manual',
                        message: null,
                        step: 'note',
                        skipped: [],
                        next_step: null,
                        completed: true,
                        invalid_step: null,
                        submitted: true,
                        reset: false,
                        finished: false,
                        values: { ...values },
                    };
                }

                values = { ...values, [args.step]: args.code };

                return {
                    passes: true,
                    code: args.code,
                    source: args.source,
                    message: null,
                    step: args.step,
                    skipped: [],
                    next_step: args.step === 'po' ? 'note' : null,
                    completed: args.step === 'note',
                    invalid_step: null,
                    submitted: args.step === 'note' ? true : null,
                    reset: false,
                    finished: false,
                    values: { ...values },
                };
            },
        });
        await settle();

        setOnline(false);
        await sequence.processScan('PO-9', 'hardware');
        expect(sequence.getCurrentField().key).toBe('note');

        sequence.skipOptionalStep('note');
        expect(sequence.allStepsCovered()).toBe(true);
        expect(sequence.deferredCompletionPending).toBe(true);

        setOnline(true);
        await pause(600);
        expect(completions).toBe(1);
        expect(wire.methodCalls.map(([, method]) => method)).toEqual(['handleStepScan', 'completeQueuedSequence']);
        expect(sequence.isCompleted).toBe(true);
    });

    it('completes when skipping a halted trailing optional() step with no queued scans left', async () => {
        const trailingFields = [
            { key: 'po', label: 'PO' },
            { key: 'note', label: 'Note' },
        ];
        const trailingSteps = [
            { key: 'po', optional: false, sticky: false, repeating: false, repeat: null, advance: false, active: true },
            {
                key: 'note',
                optional: true,
                sticky: false,
                repeating: false,
                repeat: null,
                advance: false,
                active: true,
            },
        ];
        let values = {};
        let completions = 0;

        const { sequence } = mountQueuedSequence({
            fields: trailingFields,
            steps: trailingSteps,
            offlineQueue: { key: 'seq-optional-halt-tail' },
            respond: (_key, method, args) => {
                if (method === 'completeQueuedSequence') {
                    completions++;

                    return {
                        passes: true,
                        code: '',
                        source: 'manual',
                        message: null,
                        step: 'note',
                        skipped: [],
                        next_step: null,
                        completed: true,
                        invalid_step: null,
                        submitted: true,
                        reset: false,
                        finished: false,
                        values: { ...values },
                    };
                }

                if (args.step === 'note' && args.code === 'BAD-NOTE') {
                    return {
                        passes: false,
                        code: args.code,
                        source: args.source,
                        message: 'Bad note',
                        step: 'note',
                        skipped: [],
                        next_step: 'note',
                        completed: false,
                        invalid_step: null,
                        submitted: null,
                        reset: false,
                        finished: false,
                        values: { ...values },
                    };
                }

                values = { ...values, [args.step]: args.code };

                return {
                    passes: true,
                    code: args.code,
                    source: args.source,
                    message: null,
                    step: args.step,
                    skipped: [],
                    next_step: 'note',
                    completed: false,
                    invalid_step: null,
                    submitted: null,
                    reset: false,
                    finished: false,
                    values: { ...values },
                };
            },
        });
        await settle();

        setOnline(false);
        await sequence.processScan('PO-9', 'hardware');
        await sequence.processScan('BAD-NOTE', 'hardware');

        setOnline(true);
        await pause(600);
        expect(sequence.haltedScan?.step).toBe('note');

        sequence.skipHaltedStep('note');
        await pause(100);
        expect(completions).toBe(1);
        expect(sequence.isCompleted).toBe(true);
    });

    it('guards finishDeferredSequence() against re-entrancy and retries transient failures with the same scanId', async () => {
        const trailingFields = [
            { key: 'po', label: 'PO' },
            { key: 'note', label: 'Note' },
        ];
        const trailingSteps = [
            { key: 'po', optional: false, sticky: false, repeating: false, repeat: null, advance: false, active: true },
            {
                key: 'note',
                optional: true,
                sticky: false,
                repeating: false,
                repeat: null,
                advance: false,
                active: true,
            },
        ];
        const scanIds = [];
        let calls = 0;

        const { sequence } = mountQueuedSequence({
            fields: trailingFields,
            steps: trailingSteps,
            offlineQueue: { key: 'seq-deferred-mutex' },
            respond: (_key, method, args) => {
                if (method === 'completeQueuedSequence') {
                    calls++;
                    scanIds.push(args.scanId);
                    if (calls === 1) {
                        return Promise.reject({ status: 503 });
                    }

                    return Promise.resolve({
                        passes: true,
                        code: '',
                        source: 'manual',
                        message: null,
                        step: 'note',
                        skipped: ['note'],
                        next_step: null,
                        completed: true,
                        invalid_step: null,
                        submitted: true,
                        reset: false,
                        finished: false,
                        values: { po: 'PO-1' },
                    });
                }

                return {
                    passes: true,
                    code: args.code,
                    source: args.source,
                    message: null,
                    step: args.step,
                    skipped: [],
                    next_step: 'note',
                    completed: false,
                    invalid_step: null,
                    submitted: null,
                    reset: false,
                    finished: false,
                    values: { po: args.code },
                };
            },
        });
        await settle();

        setOnline(false);
        await sequence.processScan('PO-1', 'hardware');
        // Non-empty queue prevents premature finishDeferredSequence().
        expect(await sequence.finishDeferredSequence()).toBeUndefined();
        expect(calls).toBe(0);

        sequence.skipOptionalStep('note');
        setOnline(true);
        await pause(100);
        // Transient 503 scheduled retry timer and kept deferredCompletionPending = true.
        expect(calls).toBe(1);
        expect(sequence.deferredCompletionPending).toBe(true);
        expect(sequence.deferredCompletionTimer).not.toBeNull();

        // While a call is in-flight, a second call is blocked by the re-entrancy mutex.
        sequence.finishingDeferredSequence = true;
        expect(await sequence.finishDeferredSequence()).toBeUndefined();
        sequence.finishingDeferredSequence = false;

        // Retry fires after 1500ms and preserves the exact same scanId.
        await pause(1600);
        expect(calls).toBe(2);
        expect(scanIds[1]).toBe(scanIds[0]);
        expect(sequence.deferredCompletionPending).toBe(false);
        expect(sequence.isCompleted).toBe(true);
    });

    it('persists skippedOptionalSteps and deferredCompletionPending across remounts and clears on discard/reset', async () => {
        const key = `seq-meta-persist-${Date.now()}`;
        const local = resolveStorage('local');
        const trailingFields = [
            { key: 'po', label: 'PO' },
            { key: 'note', label: 'Note' },
        ];
        const trailingSteps = [
            { key: 'po', optional: false, sticky: false, repeating: false, repeat: null, advance: false, active: true },
            {
                key: 'note',
                optional: true,
                sticky: false,
                repeating: false,
                repeat: null,
                advance: false,
                active: true,
            },
        ];

        let queueStorageKey = key;
        let metaKey = `${key}:meta`;
        try {
            setOnline(false);
            const first = mountQueuedSequence({
                fields: trailingFields,
                steps: trailingSteps,
                offlineQueue: { key, storage: 'local' },
                respond: linearServer(),
            });
            await settle();
            queueStorageKey = first.sequence.offlineQueue.queue.key;
            metaKey = first.sequence.sequenceQueueMetaKey();

            await first.sequence.processScan('PO-1', 'hardware');
            first.sequence.skipOptionalStep('note');
            expect(first.sequence.skippedOptionalSteps).toEqual({ note: true });
            expect(first.sequence.deferredCompletionPending).toBe(true);
            purgeExpiredQueues(local, { skip: queueStorageKey });
            expect(local.getItem(metaKey)).not.toBeNull();
            first.sequence.destroy();

            // Remount with the same local storage key restores :meta state.
            const second = mountQueuedSequence({
                fields: trailingFields,
                steps: trailingSteps,
                offlineQueue: { key, storage: 'local' },
                respond: linearServer(),
            });
            await settle();
            expect(second.sequence.skippedOptionalSteps).toEqual({ note: true });
            expect(second.sequence.deferredCompletionPending).toBe(true);

            // Reset removes persisted metadata.
            second.sequence.resetSequence();
            expect(local.getItem(metaKey)).toBeNull();
            second.sequence.destroy();

            // Corrupt metadata JSON is ignored without throwing.
            local.setItem(metaKey, '{bad-json');
            const third = mountQueuedSequence({
                fields: trailingFields,
                steps: trailingSteps,
                offlineQueue: { key, storage: 'local' },
                respond: linearServer(),
            });
            await settle();
            expect(third.sequence.skippedOptionalSteps).toEqual({});
            expect(third.sequence.deferredCompletionPending).toBe(false);
        } finally {
            local.removeItem(queueStorageKey);
            local.removeItem(metaKey);
        }
    });
});
