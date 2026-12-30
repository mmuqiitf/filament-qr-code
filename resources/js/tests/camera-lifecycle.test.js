// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import qrScannerComponent from '../scanner/qr-scanner.js';
import qrCollectorComponent from '../collector/qr-collector.js';
import qrScanSequenceComponent from '../sequence/qr-sequence.js';
import { mountComponent } from './alpine-test-harness.js';

const camera = vi.hoisted(() => ({
    cameras: [{ id: 'cam-1', label: 'Back camera' }],
    getCameras: null,
    resolveDecoder: null,
    starts: 0,
    instant: true,
    pending: null,
    startSpy: null,
    stop: null,
}));

vi.mock('../camera/qr-camera-core.js', async (importOriginal) => ({
    ...(await importOriginal()),
    resolveDecoderModule: async () => {
        if (camera.resolveDecoder) {
            await camera.resolveDecoder();
        }

        return {
            Html5Qrcode: {
                getCameras: async () => {
                    camera.getCameras?.();

                    return camera.cameras;
                },
            },
            Html5QrcodeSupportedFormats: {},
        };
    },
    ensureScannerInstance: (component) => {
        component.html5Qrcode = {
            start: (...args) => {
                camera.starts++;
                camera.startSpy?.(...args);
                if (camera.instant) {
                    return Promise.resolve();
                }

                return new Promise((resolve) => {
                    camera.pending = resolve;
                });
            },
            stop: (...args) => camera.stop?.(...args) ?? Promise.resolve(),
            clear: () => {},
            isScanning: false,
        };
    },
    refreshCameraControls: () => {},
}));

const flush = async (rounds = 10) => {
    for (let i = 0; i < rounds; i++) {
        await new Promise((resolve) => setTimeout(resolve, 0));
    }
};

let hidden = false;
let mounted = [];

const element = () => document.body.appendChild(document.createElement('div'));

const mountTracked = (component, options = {}) => {
    const instance = mountComponent(component, { element: element(), ...options });
    mounted.push(instance);

    return instance;
};

const setHidden = async (value) => {
    hidden = value;
    document.dispatchEvent(new Event('visibilitychange'));
    await flush();
};

const setPermissions = (state) =>
    Object.defineProperty(navigator, 'permissions', {
        configurable: true,
        value: state === undefined ? undefined : { query: async () => ({ state }) },
    });

beforeEach(() => {
    hidden = false;
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden });
    setPermissions(undefined);
    Object.assign(camera, {
        cameras: [{ id: 'cam-1', label: 'Back camera' }],
        getCameras: null,
        resolveDecoder: null,
        starts: 0,
        instant: true,
        pending: null,
        startSpy: vi.fn(async () => {}),
        stop: vi.fn(async () => {}),
    });
});

afterEach(async () => {
    mounted.splice(0).forEach((instance) => instance.destroy());
    hidden = false;
    setPermissions(undefined);
    document.body.innerHTML = '';
    await flush();
});

describe('camera stopped while start() is pending', () => {
    beforeEach(() => {
        camera.instant = false;
    });

    it('qrScanner: closing the modal mid-start stops the stream once it opens', async () => {
        const scanner = mountTracked(qrScannerComponent({}));
        scanner.openScannerModal();
        await flush();
        expect(camera.pending).toBeTypeOf('function');

        scanner.closeScannerModal();
        await flush();
        camera.pending();
        await flush();

        expect(camera.stop).toHaveBeenCalled();
        expect(scanner.isScanning).toBe(false);
    });

    it('qrScanner: a modal closed before the devices load never starts the camera', async () => {
        const scanner = mountTracked(qrScannerComponent({}));
        scanner.openScannerModal();
        scanner.closeScannerModal();
        await flush();

        expect(camera.pending).toBeNull();
        expect(scanner.isScanning).toBe(false);
    });

    it('qrCollector: destroy mid-start stops the stream once it opens', async () => {
        const collector = mountTracked(
            qrCollectorComponent({ sound: false, vibrate: false, hardwareScanner: false, autoStart: true }),
        );
        await flush();
        expect(camera.pending).toBeTypeOf('function');

        collector.destroy();
        await flush();
        camera.pending();
        await flush();

        expect(camera.stop).toHaveBeenCalled();
        expect(collector.isScanning).toBe(false);
    });

    it('qrScanSequence: destroy mid-start stops the stream once it opens', async () => {
        const sequence = mountTracked(qrScanSequenceComponent({ fields: [{ key: 'a', label: 'A' }] }));
        await flush();
        sequence.startScanner();
        await flush();
        expect(camera.pending).toBeTypeOf('function');

        sequence.destroy();
        await flush();
        camera.pending();
        await flush();

        expect(camera.stop).toHaveBeenCalled();
        expect(sequence.isScanning).toBe(false);
    });

    it('qrScanner: closing while stopScan() is pending during restart cancels the new start', async () => {
        camera.instant = true;
        let finishStop;
        const scanner = mountTracked(qrScannerComponent({}));
        scanner.openScannerModal();
        await flush();
        expect(camera.starts).toBe(1);

        camera.stop = vi.fn(
            () =>
                new Promise((resolve) => {
                    finishStop = resolve;
                }),
        );
        scanner.startScan();
        await flush();
        scanner.closeScannerModal();
        finishStop();
        await flush();

        expect(camera.starts).toBe(1);
        expect(scanner.isScanning).toBe(false);
    });

    it('qrCollector: destroy during resolveDecoderModule() prevents starting the camera', async () => {
        camera.instant = true;
        let finishDecoder;
        camera.resolveDecoder = () =>
            new Promise((resolve) => {
                finishDecoder = resolve;
            });

        const collector = mountTracked(
            qrCollectorComponent({ sound: false, vibrate: false, hardwareScanner: false, autoStart: true }),
        );
        await flush();
        collector.destroy();
        finishDecoder();
        await flush();

        expect(camera.starts).toBe(0);
        expect(collector.isScanning).toBe(false);
    });

    it('qrScanSequence: destroy during stopScanner() restart cancels the new start and clears rejected frame cache', async () => {
        camera.instant = true;
        let finishStop;
        const sequence = mountTracked(
            qrScanSequenceComponent({
                fields: [{ key: 'a', label: 'A' }],
                serverCheck: true,
                componentKey: 'form.seq',
                cooldownMs: 0,
            }),
        );
        await flush();
        sequence.startScanner();
        await flush();
        expect(camera.starts).toBe(1);

        let finishDecoder;
        camera.stop = vi.fn(
            () =>
                new Promise((resolve) => {
                    finishStop = resolve;
                }),
        );
        camera.resolveDecoder = () =>
            new Promise((resolve) => {
                finishDecoder = resolve;
            });

        sequence.startScanner();
        await flush();
        sequence.destroy();
        finishStop();
        finishDecoder?.();
        await flush();

        expect(camera.starts).toBe(1);
        expect(sequence.isScanning).toBe(false);
    });

    it('qrScanSequence: stopScanner() clears rejected frame cache so the same code re-checks immediately', async () => {
        let calls = 0;
        const wire = {
            callSchemaComponentMethod: vi.fn(async () => {
                calls++;

                return {
                    passes: false,
                    code: 'BAD-1',
                    source: 'camera',
                    message: 'Bad',
                    step: 'a',
                    skipped: [],
                    next_step: 'a',
                    completed: false,
                    values: {},
                };
            }),
        };
        const sequence = mountTracked(
            qrScanSequenceComponent({
                fields: [{ key: 'a', label: 'A' }],
                serverCheck: true,
                componentKey: 'form.seq',
                multiCode: true,
                cooldownMs: 0,
            }),
            { wire },
        );
        await flush();

        await sequence.processFrame([{ decodedText: 'BAD-1' }], 'camera');
        expect(calls).toBe(1);

        // Suppressed during cooldown before stopScanner().
        await sequence.processFrame([{ decodedText: 'BAD-1' }], 'camera');
        expect(calls).toBe(1);

        await sequence.stopScanner();
        await sequence.processFrame([{ decodedText: 'BAD-1' }], 'camera');
        expect(calls).toBe(2);
    });
});

const visibilitySubjects = {
    qrScanner: async () => {
        const c = mountTracked(qrScannerComponent({}));
        c.openScannerModal();
        await flush();

        return { c, close: () => c.closeScannerModal() };
    },
    qrCollector: async () => {
        const c = mountTracked(
            qrCollectorComponent({ sound: false, vibrate: false, hardwareScanner: false, autoStart: true }),
        );
        await flush();

        return { c, close: () => c.stopCollector() };
    },
    qrScanSequence: async () => {
        const c = mountTracked(qrScanSequenceComponent({ fields: [{ key: 'a', label: 'A' }] }));
        await flush();
        c.startScanner();
        await flush();

        return { c, close: () => c.stopScanner() };
    },
};

describe.each(Object.keys(visibilitySubjects))('%s pauses the camera while the page is hidden', (name) => {
    it('stops when hidden and starts again when visible', async () => {
        const { c } = await visibilitySubjects[name]();
        expect(c.isScanning).toBe(true);
        expect(camera.starts).toBe(1);

        await setHidden(true);
        expect(camera.stop).toHaveBeenCalled();
        expect(c.isScanning).toBe(false);

        await setHidden(false);
        expect(camera.starts).toBe(2);
        expect(c.isScanning).toBe(true);
    });

    it('does not start a camera the user stopped while hidden', async () => {
        const { c, close } = await visibilitySubjects[name]();
        await setHidden(true);
        await close();
        await flush();

        await setHidden(false);
        expect(camera.starts).toBe(1);
        expect(c.isScanning).toBe(false);
    });

    it('does not start a camera that was off when the page was hidden', async () => {
        const { c, close } = await visibilitySubjects[name]();
        await close();
        await flush();

        await setHidden(true);
        await setHidden(false);
        expect(camera.starts).toBe(1);
        expect(c.isScanning).toBe(false);
    });

    it('hidden mid-start stops the stream once it opens, then resumes on visible', async () => {
        camera.instant = false;
        const { c } = await visibilitySubjects[name]();
        expect(camera.pending).toBeTypeOf('function');

        await setHidden(true);
        camera.pending();
        await flush();
        expect(camera.stop).toHaveBeenCalled();
        expect(c.isScanning).toBe(false);

        camera.instant = true;
        await setHidden(false);
        expect(camera.starts).toBe(2);
        expect(c.isScanning).toBe(true);
    });

    it('stops listening after destroy', async () => {
        const { c } = await visibilitySubjects[name]();
        c.destroy();
        await flush();

        await setHidden(true);
        await setHidden(false);
        expect(camera.starts).toBe(1);
    });
});

describe('qrCollector camera start (#35)', () => {
    const mountCollector = (options = {}) =>
        mountTracked(qrCollectorComponent({ sound: false, vibrate: false, hardwareScanner: false, ...options }));

    it('starts the camera once devices load when autoStart is on', async () => {
        const collector = mountCollector({ autoStart: true });
        await flush(5);

        expect(camera.startSpy).toHaveBeenCalledTimes(1);
        expect(collector.isScanning).toBe(true);
    });

    it('waits for an explicit start when autoStart is off', async () => {
        const collector = mountCollector();
        await flush(5);

        expect(camera.startSpy).not.toHaveBeenCalled();
        expect(collector.isScanning).toBe(false);
    });

    it('does not ask for the camera before Start when access is not granted yet', async () => {
        setPermissions('prompt');
        camera.getCameras = vi.fn();
        const collector = mountCollector();
        await flush(5);

        expect(camera.getCameras).not.toHaveBeenCalled();
        expect(collector.hasError).toBe(false);
    });

    it('loads cameras on demand when Start is pressed before devices resolved', async () => {
        const collector = mountCollector();
        collector.selectedDeviceId = null;
        await collector.startCollector();
        await flush(5);

        expect(camera.startSpy).toHaveBeenCalled();
        expect(collector.isScanning).toBe(true);
    });

    it('shows an error instead of doing nothing when no camera exists', async () => {
        camera.cameras = [];
        const collector = mountCollector();
        await flush(5);
        await collector.startCollector();

        expect(camera.startSpy).not.toHaveBeenCalled();
        expect(collector.hasError).toBe(true);
        expect(collector.errorMessage).not.toBe('');
    });

    it('retryCamera clears the error and starts', async () => {
        camera.cameras = [];
        const collector = mountCollector({ autoStart: true });
        await flush(5);
        expect(collector.hasError).toBe(true);

        camera.cameras = [{ id: 'cam-1', label: 'Back camera' }];
        await collector.retryCamera();
        await flush(5);

        expect(collector.hasError).toBe(false);
        expect(collector.isScanning).toBe(true);
    });
});

describe('qrScanSequence camera start', () => {
    const mountSequence = () =>
        mountTracked(
            qrScanSequenceComponent({
                fields: [{ key: 'a', label: 'A' }],
                sound: false,
                vibrate: false,
                hardwareScanner: false,
            }),
        );

    it('loads cameras on demand when Start is pressed before devices resolved', async () => {
        const sequence = mountSequence();
        sequence.selectedDeviceId = null;
        await sequence.startScanner();
        await flush(5);

        expect(camera.startSpy).toHaveBeenCalled();
        expect(sequence.isScanning).toBe(true);
    });

    it('shows an error instead of doing nothing when no camera exists', async () => {
        camera.cameras = [];
        const sequence = mountSequence();
        await flush(5);
        await sequence.startScanner();

        expect(camera.startSpy).not.toHaveBeenCalled();
        expect(sequence.hasError).toBe(true);
        expect(sequence.errorMessage).not.toBe('');
    });

    it('retryCamera clears the error and starts', async () => {
        camera.cameras = [];
        const sequence = mountSequence();
        await flush(5);
        await sequence.startScanner();
        expect(sequence.hasError).toBe(true);

        camera.cameras = [{ id: 'cam-1', label: 'Back camera' }];
        await sequence.retryCamera();
        await flush(5);

        expect(sequence.hasError).toBe(false);
        expect(sequence.isScanning).toBe(true);
    });

    describe('before Start is pressed', () => {
        beforeEach(() => {
            camera.getCameras = vi.fn();
        });

        it.each([['prompt'], ['denied'], [undefined]])(
            'does not ask for the camera when access is %s',
            async (state) => {
                setPermissions(state);
                const sequence = mountSequence();
                await flush(5);

                expect(camera.getCameras).not.toHaveBeenCalled();
                expect(sequence.hasError).toBe(false);
                expect(sequence.errorMessage).toBe('');
            },
        );

        it('lists the cameras up front when access was already granted', async () => {
            setPermissions('granted');
            const sequence = mountSequence();
            await flush(5);

            expect(camera.getCameras).toHaveBeenCalledTimes(1);
            expect(sequence.selectedDeviceId).toBe('cam-1');
        });

        it('still asks for the camera when Start is pressed', async () => {
            setPermissions('prompt');
            const sequence = mountSequence();
            await flush(5);
            await sequence.startScanner();
            await flush(5);

            expect(camera.getCameras).toHaveBeenCalledTimes(1);
            expect(sequence.isScanning).toBe(true);
        });
    });
});
