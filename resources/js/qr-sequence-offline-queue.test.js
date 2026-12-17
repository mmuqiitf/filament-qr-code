// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { qrFeedback } from './audio-feedback.js';
import { inputRouter } from './input-router.js';
import { resolveStorage } from './offline-queue.js';
import qrScanSequenceComponent from './qr-sequence.js';
import { createWireSpy, mountComponent } from './alpine-test-harness.js';

vi.mock('./qr-camera-core.js', async (importOriginal) => ({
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
    const sequence = mountComponent(qrScanSequenceComponent({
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
    }), { element: document.getElementById('seq'), wire });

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

        expect(wire.methodCalls.map(([, method, args]) => [method, args.step, args.code, Boolean(args.deferCompletion)])).toEqual([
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
        expect(completed).toEqual([{ results: { po: 'PO-1', sku: 'SKU-1', serial: 'SN-1' }, submitted: true, replayed: true }]);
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

        sequence.handleSequenceHalted(sequence.haltedScan, { passes: false, step: 'sku', message: 'Bad sku', checked: true, values: { po: 'PO-1' } });
        await settle();
        expect(document.activeElement).toBe(restoredSkuInput);

        sequence.results.sku = 'TYPED-IN-PROGRESS';
        sequence.replaceHaltedScan('SKU-1', 'hardware');
        expect(sequence.results).toEqual({ po: 'PO-1' });
        await pause(40);
        expect(sequence.results).toEqual({ po: 'PO-1', sku: 'SKU-1', serial: 'SN-1' });
    });
});
