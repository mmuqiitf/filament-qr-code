// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { inputRouter } from '../hardware/input-router.js';
import { qrHardwareScannerListenerComponent } from '../hardware/qr-hardware-scanner.js';
import qrCollectorComponent from '../collector/qr-collector.js';
import qrScanSequenceComponent from '../sequence/qr-sequence.js';
import qrScannerComponent from '../scanner/qr-scanner.js';
import { createWireSpy, mountComponent } from './alpine-test-harness.js';
import '../index.js';

vi.mock('../camera/qr-camera-core.js', async (importOriginal) => ({
    ...(await importOriginal()),
    resolveDecoderModule: () => Promise.reject(new Error('no decoder in tests')),
}));

function mountInto(id, component) {
    return mountComponent(component, { element: document.getElementById(id) });
}

function typeBurst(code) {
    for (const key of [...code, 'Enter']) {
        const target = document.activeElement ?? document.body;
        target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
        vi.advanceTimersByTime(10);
    }
}

beforeEach(() => {
    vi.useFakeTimers({ now: 1_000_000 });
});

afterEach(() => {
    inputRouter().destroy();
    vi.useRealTimers();
    document.body.innerHTML = '';
});

describe('router migration', () => {
    it('listener and collector on one page deliver a burst exactly once', () => {
        document.body.innerHTML =
            '<form><input type="text" name="sku"></form><div id="listener"></div><div id="collector"></div>';
        mountInto(
            'listener',
            qrHardwareScannerListenerComponent({
                fields: ['sku'],
                sound: false,
                vibrate: false,
                autoFocusNext: false,
            }),
        );
        const collector = mountInto(
            'collector',
            qrCollectorComponent({ sound: false, vibrate: false, delayBetweenScansMs: 0 }),
        );

        typeBurst('PRD-1001');

        expect(document.querySelector('[name="sku"]').value).toBe('PRD-1001');
        expect(collector.items).toEqual([]);
    });

    it('sequence receives a burst through the router', () => {
        document.body.innerHTML = '<div id="sequence"></div>';
        const sequence = mountInto(
            'sequence',
            qrScanSequenceComponent({
                fields: [
                    { key: 'po', label: 'PO' },
                    { key: 'sku', label: 'SKU' },
                ],
                sound: false,
                vibrate: false,
            }),
        );

        typeBurst('PO-77');

        expect(sequence.results).toEqual({ po: 'PO-77' });
        expect(inputRouter().hasTargetOfKind('sequence')).toBe(true);
    });

    it('collector receives rapid gun bursts and holds one burst while busy without dropping it', async () => {
        document.body.innerHTML = '<div id="collector"></div>';
        const collector = mountInto(
            'collector',
            qrCollectorComponent({ sound: false, vibrate: false, delayBetweenScansMs: 1200 }),
        );

        // Rapid hardware bursts skip the camera delay and are all collected immediately.
        typeBurst('GUN-1');
        typeBurst('GUN-2');
        typeBurst('GUN-3');
        expect(collector.items.map(({ code }) => code)).toEqual(['GUN-3', 'GUN-2', 'GUN-1']);
        collector.destroy();

        // While an async check/delay locks processing, router holds one burst (`queued`) and replays it on release.
        const routed = captureEvents('qr-scan-routed');
        let releaseItemCheck;
        const wire = createWireSpy({
            respond: () =>
                new Promise((resolve) => {
                    releaseItemCheck = resolve;
                }),
        });
        document.body.innerHTML = '<div id="async-collector"></div>';
        const checked = mountComponent(
            qrCollectorComponent({
                sound: false,
                vibrate: false,
                delayBetweenScansMs: 1200,
                hasItemRules: true,
                componentKey: 'form.codes',
            }),
            { element: document.getElementById('async-collector'), wire },
        );

        typeBurst('ASYNC-1');
        typeBurst('ASYNC-2');
        expect(routed.map((detail) => [detail.value, detail.reason])).toEqual([
            ['ASYNC-1', 'first-listening'],
            ['ASYNC-2', 'queued'],
        ]);

        releaseItemCheck({ passes: true, message: null });
        await Promise.resolve();
        await Promise.resolve();
        vi.useRealTimers();
        await new Promise((resolve) => setTimeout(resolve, 10));
        releaseItemCheck({ passes: true, message: null });
        await new Promise((resolve) => setTimeout(resolve, 10));

        expect(checked.items.map(({ code }) => code)).toEqual(['ASYNC-2', 'ASYNC-1']);
    });

    it('listener no longer adds its own window keydown listener', () => {
        document.body.innerHTML = '<div id="listener"></div><div id="collector"></div>';
        const add = vi.spyOn(window, 'addEventListener');

        mountInto('listener', qrHardwareScannerListenerComponent({ sound: false, vibrate: false }));
        mountInto('collector', qrCollectorComponent({ sound: false, vibrate: false }));

        expect(add.mock.calls.filter(([type]) => type === 'keydown')).toHaveLength(1);
        add.mockRestore();
    });

    it('listener fallback and auto-advance stay inside the listener form and skip data-qr-ignore', async () => {
        document.body.innerHTML = `
            <form id="station">
                <input type="search" name="search">
                <input type="text" name="ignored" data-qr-ignore>
                <input type="text" name="note">
                <div id="listener"></div>
            </form>
            <form id="other">
                <input type="text" name="sibling">
            </form>`;
        mountInto(
            'listener',
            qrHardwareScannerListenerComponent({
                fields: ['missing'],
                fallbackExcludeSearchAndPassword: true,
                autoFocusNext: true,
                sound: false,
                vibrate: false,
            }),
        );

        typeBurst('PRD-777');
        await Promise.resolve();

        expect(document.querySelector('[name="search"]').value).toBe('');
        expect(document.querySelector('[name="ignored"]').value).toBe('');
        expect(document.querySelector('[name="sibling"]').value).toBe('');
        expect(document.querySelector('[name="note"]').value).toBe('PRD-777');
        expect(document.activeElement).not.toBe(document.querySelector('[name="sibling"]'));

        // Scanning again after a burst gap while that same non-registered empty field is focused
        // must still recognize its pre-burst empty state and not wipe the fallback write.
        vi.advanceTimersByTime(200);
        const note = document.querySelector('[name="note"]');
        note.value = '';
        note.focus();
        for (const key of ['F', 'B', '-', '2']) {
            note.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
            note.value += key;
            vi.advanceTimersByTime(10);
        }
        note.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
        await Promise.resolve();

        expect(note.value).toBe('FB-2');
    });
});

function mountScanner(id, options = {}, wire = createWireSpy()) {
    const scanner = mountComponent(
        qrScannerComponent({
            statePath: `data.${id}`,
            sound: false,
            vibrate: false,
            ...options,
        }),
        { element: document.querySelector(`[data-field-name="${id}"]`), wire },
    );

    return { scanner, wire };
}

function captureEvents(name) {
    const seen = [];
    const record = (event) => seen.push(event.detail);
    window.addEventListener(name, record);
    cleanups.push(() => window.removeEventListener(name, record));

    return seen;
}

const cleanups = [];

afterEach(() => {
    cleanups.splice(0).forEach((cleanup) => cleanup());
});

const scannerMarkup = (name) =>
    `<div data-field-name="${name}"><input type="text" name="${name}" wire:model="data.${name}"></div>`;

describe('QrScanner on the router', () => {
    it('focused scanner field wins over a listener that registers it', () => {
        document.body.innerHTML = `<form>${scannerMarkup('sku')}<input type="text" name="other"></form><div id="listener"></div>`;
        mountInto(
            'listener',
            qrHardwareScannerListenerComponent({
                fields: ['other', 'sku'],
                sound: false,
                vibrate: false,
                autoFocusNext: false,
            }),
        );
        const { scanner, wire } = mountScanner('sku');
        const hardware = captureEvents('qr-hardware-scanned');
        document.querySelector('[name="sku"]').focus();

        typeBurst('PRD-1001');

        expect(scanner.value).toBe('PRD-1001');
        expect(wire.calls).toEqual([['data.sku', 'PRD-1001']]);
        expect(document.querySelector('[name="other"]').value).toBe('');
        expect(hardware).toEqual([{ value: 'PRD-1001', field: 'sku' }]);
    });

    it('emits qr-hardware-scanned once when a listener hands off to a server-checked QrScanner', async () => {
        document.body.innerHTML = `${scannerMarkup('sku')}<div id="listener"></div>`;
        mountInto(
            'listener',
            qrHardwareScannerListenerComponent({
                fields: ['sku'],
                sound: false,
                vibrate: false,
                autoFocusNext: false,
            }),
        );
        const wire = createWireSpy();
        wire.callSchemaComponentMethod = vi.fn(() =>
            Promise.resolve({
                passes: true,
                code: 'PRD-2002',
                source: 'hardware',
                message: null,
                record_key: 1,
            }),
        );
        mountScanner('sku', { serverCheck: true, componentKey: 'form.sku' }, wire);
        const hardware = captureEvents('qr-hardware-scanned');

        typeBurst('PRD-2002');
        await Promise.resolve();
        await Promise.resolve();

        expect(wire.callSchemaComponentMethod).toHaveBeenCalledTimes(1);
        expect(hardware).toEqual([{ value: 'PRD-2002', field: 'sku' }]);
    });

    it('a checking scanner refuses the burst so it falls through', () => {
        document.body.innerHTML = `${scannerMarkup('sku')}<div id="collector"></div>`;
        const { scanner } = mountScanner('sku');
        const collector = mountInto(
            'collector',
            qrCollectorComponent({ sound: false, vibrate: false, delayBetweenScansMs: 0 }),
        );
        scanner.isChecking = true;
        document.querySelector('[name="sku"]').focus();

        typeBurst('PRD-1001');

        expect(collector.items.map(({ code }) => code)).toEqual(['PRD-1001']);
    });

    it('scanner events carry mode single', () => {
        document.body.innerHTML = scannerMarkup('sku');
        mountScanner('sku');
        const scanned = captureEvents('qr-scanned');
        document.querySelector('[name="sku"]').focus();

        typeBurst('PRD-1001');

        expect(scanned).toEqual([expect.objectContaining({ value: 'PRD-1001', source: 'hardware', mode: 'single' })]);
    });

    it('open camera modal owns hardware bursts', () => {
        document.body.innerHTML = `${scannerMarkup('first')}${scannerMarkup('second')}`;
        const { scanner: first } = mountScanner('first');
        const { scanner: second } = mountScanner('second');
        second.isModalOpen = true;
        document.querySelector('[name="first"]').focus();

        typeBurst('PRD-1001');

        expect(second.value).toBe('PRD-1001');
        expect(first.value).toBeNull();
    });

    it('does not register when the hardware scanner is disabled', () => {
        document.body.innerHTML = scannerMarkup('sku');
        mountScanner('sku', { hardwareScanner: false });

        expect(inputRouter().isActive()).toBe(false);
    });
});

describe('QrScanner hardware scope', () => {
    it('page-scope scanner receives a burst when nothing is focused', () => {
        document.body.innerHTML = `${scannerMarkup('first')}${scannerMarkup('sku')}`;
        const { scanner: focusOnly } = mountScanner('first');
        const { scanner: page } = mountScanner('sku', { hardwareScope: 'page' });

        typeBurst('PRD-1001');

        expect(page.value).toBe('PRD-1001');
        expect(focusOnly.value).toBeNull();
    });
});

describe('public input router', () => {
    it('exposes the shared page router on window.FilamentQrCode', () => {
        expect(window.FilamentQrCode.router).toBe(inputRouter());
        expect(typeof window.FilamentQrCode.createInputRouter).toBe('function');
    });

    it('routes a burst to a custom target registered through it', () => {
        document.body.innerHTML = '<div id="keypad"><input id="pin"></div>';
        const input = document.getElementById('pin');
        const delivered = [];

        const unregister = window.FilamentQrCode.router.register({
            id: 'keypad',
            element: document.getElementById('keypad'),
            kind: 'custom',
            scope: 'focus',
            deliver: (code) => delivered.push(code),
        });

        input.focus();
        typeBurst('RFID-42');

        expect(delivered).toEqual(['RFID-42']);
        unregister();
        expect(inputRouter().targetCount()).toBe(0);
    });
});
