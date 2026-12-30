import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('html5-qrcode', () => ({
    Html5Qrcode: class FakeHtml5Qrcode {},
    Html5QrcodeSupportedFormats: { QR_CODE: 0 },
    marker: 'html5-qrcode',
}));

const createZxingWasmDecoderModuleMock = vi.fn(({ wasmUrl }) => ({
    Html5Qrcode: class FakeZxingHtml5Qrcode {},
    Html5QrcodeSupportedFormats: { QR_CODE: 'QRCode', DATA_MATRIX: 'DataMatrix' },
    marker: 'zxing-wasm',
    wasmUrl,
}));

vi.mock('filament-qr-code-zxing', () => ({
    createZxingWasmDecoderModule: createZxingWasmDecoderModuleMock,
}));

import {
    applyTorch,
    applyZoom,
    cameraCapabilitiesFor,
    createNativeDecoderModule,
    nativeFormatFor,
    resolveDecoderModule,
    setDecoder,
} from '../camera/qr-camera-core.js';

function fakeDetector(supported = ['qr_code', 'code_128'], detections = [{ rawValue: 'NATIVE-1' }]) {
    const detect = vi.fn(async () => detections);

    class FakeBarcodeDetector {
        constructor(options) {
            this.options = options;
        }

        detect(source) {
            return detect(source);
        }

        static async getSupportedFormats() {
            return supported;
        }
    }

    return { FakeBarcodeDetector, detect };
}

afterEach(() => {
    setDecoder(null);
    createZxingWasmDecoderModuleMock.mockClear();
    vi.unstubAllGlobals();
});

describe('default decoder loader', () => {
    it('uses BarcodeDetector when available, else html5-qrcode', async () => {
        const withoutNative = await resolveDecoderModule(['QR_CODE']);
        expect(withoutNative.marker).toBe('html5-qrcode');

        setDecoder(null);
        vi.stubGlobal('BarcodeDetector', fakeDetector().FakeBarcodeDetector);

        const withNative = await resolveDecoderModule(['QR_CODE']);
        expect(withNative.native).toBe(true);
        expect(typeof withNative.Html5Qrcode).toBe('function');
    });

    it('falls back to html5-qrcode when the native detector lacks a requested format', async () => {
        vi.stubGlobal('BarcodeDetector', fakeDetector(['qr_code']).FakeBarcodeDetector);

        const decoder = await resolveDecoderModule(['QR_CODE', 'MAXICODE']);

        expect(decoder.marker).toBe('html5-qrcode');
    });

    it('caches per format set', async () => {
        vi.stubGlobal('BarcodeDetector', fakeDetector(['qr_code']).FakeBarcodeDetector);

        const qr = await resolveDecoderModule(['QR_CODE']);
        const again = await resolveDecoderModule(['QR_CODE']);
        const other = await resolveDecoderModule(['AZTEC']);

        expect(again).toBe(qr);
        expect(other.marker).toBe('html5-qrcode');
    });

    it('resolves zxing-wasm fallback when opted in, keeps native fast path, and isolates cache keys across surfaces', async () => {
        // Without native BarcodeDetector: zxing-wasm is loaded with the configured wasmUrl.
        const zxingA = await resolveDecoderModule(['DATA_MATRIX'], {
            decoder: 'zxing-wasm',
            wasmUrl: '/vendor/filament-qr-code/zxing_reader.wasm',
        });
        const zxingB = await resolveDecoderModule(['DATA_MATRIX'], {
            decoder: 'zxing-wasm',
            wasmUrl: '/custom/zxing_reader.wasm',
        });
        const auto = await resolveDecoderModule(['DATA_MATRIX'], { decoder: 'auto' });
        const explicitHtml5 = await resolveDecoderModule(['DATA_MATRIX'], { decoder: 'html5-qrcode' });

        expect(zxingA.marker).toBe('zxing-wasm');
        expect(zxingA.wasmUrl).toBe('/vendor/filament-qr-code/zxing_reader.wasm');
        expect(zxingB.wasmUrl).toBe('/custom/zxing_reader.wasm');
        expect(zxingB).not.toBe(zxingA);
        expect(auto.marker).toBe('html5-qrcode');
        expect(explicitHtml5.marker).toBe('html5-qrcode');
        expect(createZxingWasmDecoderModuleMock).toHaveBeenCalledTimes(2);

        // With native BarcodeDetector covering the format, native wins even when zxing-wasm is requested.
        setDecoder(null);
        vi.stubGlobal('BarcodeDetector', fakeDetector(['qr_code']).FakeBarcodeDetector);
        const nativeWins = await resolveDecoderModule(['QR_CODE'], {
            decoder: 'zxing-wasm',
            wasmUrl: '/vendor/filament-qr-code/zxing_reader.wasm',
        });
        expect(nativeWins.native).toBe(true);
        expect(createZxingWasmDecoderModuleMock).toHaveBeenCalledTimes(2);
    });

    it('gives setDecoder precedence even when a surface requests zxing-wasm', async () => {
        const custom = { Html5Qrcode: class {}, Html5QrcodeSupportedFormats: {}, marker: 'custom' };
        const loader = vi.fn(async () => custom);
        setDecoder(loader);

        const resolved = await resolveDecoderModule(['QR_CODE'], {
            decoder: 'zxing-wasm',
            wasmUrl: '/vendor/filament-qr-code/zxing_reader.wasm',
        });

        expect(resolved).toBe(custom);
        expect(loader).toHaveBeenCalledWith({
            formats: ['QR_CODE'],
            decoder: 'zxing-wasm',
            wasmUrl: '/vendor/filament-qr-code/zxing_reader.wasm',
        });
        expect(createZxingWasmDecoderModuleMock).not.toHaveBeenCalled();
    });
});

describe('setDecoder', () => {
    it('replaces the loader and receives the requested formats', async () => {
        const custom = { Html5Qrcode: class {}, Html5QrcodeSupportedFormats: {} };
        const loader = vi.fn(async () => custom);

        setDecoder(loader);

        expect(await resolveDecoderModule(['CODE_128'])).toBe(custom);
        expect(loader).toHaveBeenCalledWith({ formats: ['CODE_128'] });
    });

    it('restores the default loader with null', async () => {
        setDecoder(() => ({ custom: true }));
        setDecoder(null);

        expect((await resolveDecoderModule([])).marker).toBe('html5-qrcode');
    });

    it('rejects a non-function loader', () => {
        expect(() => setDecoder('nope')).toThrow(TypeError);
    });
});

describe('native decoder module', () => {
    it('maps PHP format names to BarcodeDetector names', () => {
        expect(nativeFormatFor('QR_CODE')).toBe('qr_code');
        expect(nativeFormatFor('PDF_417')).toBe('pdf417');
        expect(nativeFormatFor('ITF')).toBe('itf');
    });

    it('lists cameras through enumerateDevices', async () => {
        vi.stubGlobal('navigator', {
            mediaDevices: {
                getUserMedia: vi.fn(async () => ({ getTracks: () => [{ stop: vi.fn() }] })),
                enumerateDevices: vi.fn(async () => [
                    { kind: 'videoinput', deviceId: 'cam-1', label: 'Back camera' },
                    { kind: 'audioinput', deviceId: 'mic', label: 'Mic' },
                ]),
            },
        });
        const { FakeBarcodeDetector } = fakeDetector();
        const module = createNativeDecoderModule(FakeBarcodeDetector);

        expect(await module.Html5Qrcode.getCameras()).toEqual([{ id: 'cam-1', label: 'Back camera' }]);
    });

    it('decodes a file with scanFile', async () => {
        vi.stubGlobal(
            'createImageBitmap',
            vi.fn(async () => ({ close: vi.fn() })),
        );
        const { FakeBarcodeDetector } = fakeDetector();
        const module = createNativeDecoderModule(FakeBarcodeDetector);
        const instance = new module.Html5Qrcode('reader', { formatsToSupport: ['QR_CODE'] });

        expect(await instance.scanFile(new Blob(['x']), false)).toBe('NATIVE-1');
    });

    it('rejects scanFile when nothing is detected', async () => {
        vi.stubGlobal(
            'createImageBitmap',
            vi.fn(async () => ({ close: vi.fn() })),
        );
        const { FakeBarcodeDetector } = fakeDetector(['qr_code'], []);
        const module = createNativeDecoderModule(FakeBarcodeDetector);
        const instance = new module.Html5Qrcode('reader', {});

        await expect(instance.scanFile(new Blob(['x']), false)).rejects.toThrow();
    });

    it('emits all sorted unique hits via onResults when multiCode is enabled, and picks largest hit otherwise', async () => {
        const hits = [
            { rawValue: 'BOTTOM', boundingBox: { x: 10, y: 200, width: 40, height: 40 } },
            { rawValue: 'TOP-RIGHT', boundingBox: { x: 180, y: 20, width: 80, height: 80 } },
            { rawValue: 'TOP-LEFT', boundingBox: { x: 20, y: 20, width: 30, height: 30 } },
            { rawValue: 'TOP-LEFT', boundingBox: { x: 25, y: 25, width: 30, height: 30 } },
            { rawValue: '', boundingBox: { x: 0, y: 0, width: 10, height: 10 } },
        ];
        const { FakeBarcodeDetector } = fakeDetector(['qr_code'], hits);
        const module = createNativeDecoderModule(FakeBarcodeDetector);

        // Minimal DOM/media/RAF stubs for NativeScanner.start()
        const appended = [];
        vi.stubGlobal('document', {
            getElementById: () => ({ appendChild: (el) => appended.push(el) }),
            createElement: () => ({
                setAttribute: vi.fn(),
                style: {},
                play: vi.fn(async () => {}),
                remove: vi.fn(),
                readyState: 4,
            }),
        });
        vi.stubGlobal('navigator', {
            mediaDevices: {
                getUserMedia: vi.fn(async () => ({ getTracks: () => [{ stop: vi.fn() }] })),
            },
        });
        let rafCallback = null;
        vi.stubGlobal('requestAnimationFrame', (fn) => {
            rafCallback = fn;
            return 1;
        });
        vi.stubGlobal('cancelAnimationFrame', vi.fn());

        // Single-code mode picks the largest area hit (TOP-RIGHT).
        const singleScanner = new module.Html5Qrcode('reader', {});
        const singleSuccess = vi.fn();
        await singleScanner.start('cam-1', { fps: 10 }, singleSuccess, vi.fn());
        await rafCallback(100);
        expect(singleSuccess).toHaveBeenCalledTimes(1);
        expect(singleSuccess.mock.calls[0][0]).toBe('TOP-RIGHT');
        await singleScanner.stop();

        // Multi-code mode emits sorted unique hits via config.onResults.
        const multiScanner = new module.Html5Qrcode('reader', {});
        const onResults = vi.fn();
        await multiScanner.start('cam-1', { fps: 10, multiCode: true, onResults }, vi.fn(), vi.fn());
        await rafCallback(200);
        expect(onResults).toHaveBeenCalledTimes(1);
        expect(onResults.mock.calls[0][0].map((item) => item.decodedText)).toEqual(['TOP-LEFT', 'TOP-RIGHT', 'BOTTOM']);

        // Empty frames still fire onResults([]) in multiCode so callers can clear in-view state.
        const originalDetect = FakeBarcodeDetector.prototype.detect;
        FakeBarcodeDetector.prototype.detect = vi.fn(async () => []);
        await rafCallback(300);
        expect(onResults).toHaveBeenCalledTimes(2);
        expect(onResults.mock.calls[1][0]).toEqual([]);
        await multiScanner.stop();

        // scanFileAll returns all unique sorted values.
        FakeBarcodeDetector.prototype.detect = originalDetect;
        vi.stubGlobal(
            'createImageBitmap',
            vi.fn(async () => ({ close: vi.fn() })),
        );
        expect(await multiScanner.scanFileAll(new Blob(['x']))).toEqual(['TOP-LEFT', 'TOP-RIGHT', 'BOTTOM']);
    });

    it('stops camera tracks when video.play() rejects', async () => {
        const stopTrack = vi.fn();
        const removeVideo = vi.fn();
        const { FakeBarcodeDetector } = fakeDetector();
        const module = createNativeDecoderModule(FakeBarcodeDetector);

        vi.stubGlobal('document', {
            getElementById: () => ({ appendChild: vi.fn() }),
            createElement: () => ({
                setAttribute: vi.fn(),
                style: {},
                play: vi.fn().mockRejectedValue(new Error('NotAllowedError')),
                remove: removeVideo,
            }),
        });
        vi.stubGlobal('navigator', {
            mediaDevices: {
                getUserMedia: vi.fn(async () => ({ getTracks: () => [{ stop: stopTrack }] })),
            },
        });

        const scanner = new module.Html5Qrcode('reader', {});
        await expect(scanner.start('cam-1', { fps: 10 }, vi.fn(), vi.fn())).rejects.toThrow('NotAllowedError');
        expect(stopTrack).toHaveBeenCalledTimes(1);
        expect(removeVideo).toHaveBeenCalledTimes(1);
    });
});

describe('camera capabilities', () => {
    it('reports torch and zoom from the running track', () => {
        const instance = {
            getRunningTrackCapabilities: () => ({ torch: true, zoom: { min: 1, max: 5, step: 0.5 } }),
        };

        expect(cameraCapabilitiesFor(instance)).toEqual({ torch: true, zoom: { min: 1, max: 5, step: 0.5 } });
    });

    it('reports nothing when capabilities are missing or throw', () => {
        expect(cameraCapabilitiesFor(null)).toEqual({ torch: false, zoom: null });
        expect(cameraCapabilitiesFor({})).toEqual({ torch: false, zoom: null });
        expect(
            cameraCapabilitiesFor({
                getRunningTrackCapabilities: () => {
                    throw new Error('idle');
                },
            }),
        ).toEqual({ torch: false, zoom: null });
        expect(cameraCapabilitiesFor({ getRunningTrackCapabilities: () => ({ zoom: { min: 1, max: 1 } }) })).toEqual({
            torch: false,
            zoom: null,
        });
    });

    it('applies torch and zoom as advanced constraints', async () => {
        const applyVideoConstraints = vi.fn(async () => undefined);
        const instance = { applyVideoConstraints };

        expect(await applyTorch(instance, true)).toBe(true);
        expect(await applyZoom(instance, 2)).toBe(true);

        expect(applyVideoConstraints).toHaveBeenNthCalledWith(1, { advanced: [{ torch: true }] });
        expect(applyVideoConstraints).toHaveBeenNthCalledWith(2, { advanced: [{ zoom: 2 }] });
    });

    it('returns false when constraints are rejected', async () => {
        const instance = {
            applyVideoConstraints: vi.fn(async () => {
                throw new Error('nope');
            }),
        };

        expect(await applyTorch(instance, true)).toBe(false);
        expect(await applyZoom({}, 2)).toBe(false);
    });
});

describe('refreshCameraControls', () => {
    it('hides controls when the field disables them', async () => {
        const { refreshCameraControls } = await import('../camera/qr-camera-core.js');
        const component = {
            options: { cameraControls: false },
            html5Qrcode: { getRunningTrackCapabilities: () => ({ torch: true }) },
        };

        refreshCameraControls(component);
        expect(component.cameraCaps).toEqual({ torch: false, zoom: null });

        component.options.cameraControls = true;
        refreshCameraControls(component);
        expect(component.cameraCaps.torch).toBe(true);
    });
});

describe('zxing-wasm decoder adapter contract', () => {
    it('maps PHP BarcodeFormat names, configures self-hosted wasmUrl once, and preserves Plain textMode for GS1', async () => {
        const { createZxingWasmDecoderModule, ZXING_WASM_FORMATS } = await import('../zxing-wasm-decoder.js');
        const prepareZXingModule = vi.fn(async () => undefined);
        const readBarcodes = vi.fn(async () => [
            {
                isValid: true,
                format: 'DataMatrix',
                text: '010950110153000310LOT1\x1d21SER9',
                position: {
                    topLeft: { x: 10, y: 10 },
                    topRight: { x: 90, y: 10 },
                    bottomRight: { x: 90, y: 90 },
                    bottomLeft: { x: 10, y: 90 },
                },
            },
        ]);

        const mod = createZxingWasmDecoderModule({
            readBarcodes,
            prepareZXingModule,
            wasmUrl: '/assets/zxing_reader.wasm',
        });

        setDecoder(() => mod);
        const resolved = await resolveDecoderModule(['DATA_MATRIX']);
        expect(resolved.zxingWasm).toBe(true);
        expect(resolved.Html5QrcodeSupportedFormats).toEqual(ZXING_WASM_FORMATS);

        const scanner = new resolved.Html5Qrcode('reader', {
            formatsToSupport: [resolved.Html5QrcodeSupportedFormats.DATA_MATRIX],
        });

        expect(await scanner.scanFile(new Blob(['img']))).toBe('010950110153000310LOT1\x1d21SER9');
        expect(prepareZXingModule).toHaveBeenCalledTimes(1);
        const locate = prepareZXingModule.mock.calls[0][0].overrides.locateFile;
        expect(locate('zxing_reader.wasm', 'https://cdn.jsdelivr.net/')).toBe('/assets/zxing_reader.wasm');
        expect(locate('other.js', '/base/')).toBe('/base/other.js');
        expect(readBarcodes).toHaveBeenCalledWith(
            expect.any(Blob),
            expect.objectContaining({
                formats: ['DataMatrix'],
                textMode: 'Plain',
                tryHarder: true,
                tryRotate: true,
            }),
        );
    });

    it('normalizes 13-digit leading-zero UPCA or UPC_A-only EAN13 results back to 12-digit UPC-A', async () => {
        const { createZxingWasmDecoderModule } = await import('../zxing-wasm-decoder.js');
        const readBarcodes = vi.fn(async () => [{ isValid: true, format: 'EAN13', text: '0012345678905' }]);

        const modUpcOnly = createZxingWasmDecoderModule({ readBarcodes });
        const upcScanner = new modUpcOnly.Html5Qrcode('reader', {
            formatsToSupport: [modUpcOnly.Html5QrcodeSupportedFormats.UPC_A],
        });
        expect(await upcScanner.scanFile(new Blob(['upc']))).toBe('012345678905');

        const bothScanner = new modUpcOnly.Html5Qrcode('reader', {
            formatsToSupport: [
                modUpcOnly.Html5QrcodeSupportedFormats.UPC_A,
                modUpcOnly.Html5QrcodeSupportedFormats.EAN_13,
            ],
        });
        expect(await bothScanner.scanFile(new Blob(['ean']))).toBe('0012345678905');

        readBarcodes.mockResolvedValueOnce([{ isValid: true, format: 'UPCA', text: '0012345678905' }]);
        expect(await bothScanner.scanFile(new Blob(['upca-explicit']))).toBe('012345678905');
    });

    it('crops video frames to qrbox, emits sorted unique multiCode hits via onResults, and supports torch/zoom', async () => {
        const { createZxingWasmDecoderModule } = await import('../zxing-wasm-decoder.js');
        const hits = [
            {
                isValid: true,
                format: 'QRCode',
                text: 'BOTTOM',
                position: {
                    topLeft: { x: 20, y: 200 },
                    topRight: { x: 60, y: 200 },
                    bottomRight: { x: 60, y: 240 },
                    bottomLeft: { x: 20, y: 240 },
                },
            },
            {
                isValid: true,
                format: 'DataMatrix',
                text: 'TOP-RIGHT',
                position: {
                    topLeft: { x: 180, y: 20 },
                    topRight: { x: 260, y: 20 },
                    bottomRight: { x: 260, y: 100 },
                    bottomLeft: { x: 180, y: 100 },
                },
            },
            {
                isValid: true,
                format: 'Code128',
                text: 'TOP-LEFT',
                position: {
                    topLeft: { x: 15, y: 18 },
                    topRight: { x: 55, y: 18 },
                    bottomRight: { x: 55, y: 48 },
                    bottomLeft: { x: 15, y: 48 },
                },
            },
            {
                isValid: true,
                format: 'Code128',
                text: 'TOP-LEFT',
                position: {
                    topLeft: { x: 16, y: 19 },
                    topRight: { x: 56, y: 19 },
                    bottomRight: { x: 56, y: 49 },
                    bottomLeft: { x: 16, y: 49 },
                },
            },
            { isValid: false, format: 'QRCode', text: 'INVALID' },
        ];
        const readBarcodes = vi.fn(async () => hits);
        const mod = createZxingWasmDecoderModule({ readBarcodes });

        const drawImage = vi.fn();
        const getImageData = vi.fn((_x, _y, width, height) => ({
            width,
            height,
            data: new Uint8ClampedArray(width * height * 4),
        }));
        const stopTrack = vi.fn();
        const applyConstraints = vi.fn(async () => undefined);

        vi.stubGlobal('document', {
            getElementById: () => ({ appendChild: vi.fn() }),
            createElement: (tag) => {
                if (tag === 'canvas') {
                    return {
                        width: 0,
                        height: 0,
                        getContext: () => ({ drawImage, getImageData }),
                    };
                }

                return {
                    setAttribute: vi.fn(),
                    style: {},
                    play: vi.fn(async () => {}),
                    remove: vi.fn(),
                    readyState: 4,
                    videoWidth: 640,
                    videoHeight: 480,
                    clientWidth: 320,
                    clientHeight: 240,
                };
            },
        });
        vi.stubGlobal('navigator', {
            mediaDevices: {
                getUserMedia: vi.fn(async () => {
                    const track = {
                        stop: stopTrack,
                        getCapabilities: () => ({ torch: true, zoom: { min: 1, max: 4, step: 0.5 } }),
                        applyConstraints,
                    };

                    return {
                        getTracks: () => [track],
                        getVideoTracks: () => [track],
                    };
                }),
            },
        });
        let rafCallback = null;
        vi.stubGlobal('requestAnimationFrame', (fn) => {
            rafCallback = fn;
            return 1;
        });
        vi.stubGlobal('cancelAnimationFrame', vi.fn());

        // Multi-code mode crops qrbox (160x120 -> 320x240 intrinsic centered at 160,120) and sorts hits.
        const onResults = vi.fn();
        const scanner = new mod.Html5Qrcode('reader', {});
        await scanner.start(
            'cam-1',
            { fps: 10, qrbox: { width: 160, height: 120 }, multiCode: true, onResults },
            vi.fn(),
            vi.fn(),
        );
        expect(cameraCapabilitiesFor(scanner)).toEqual({ torch: true, zoom: { min: 1, max: 4, step: 0.5 } });
        expect(await applyTorch(scanner, true)).toBe(true);
        expect(applyConstraints).toHaveBeenCalledWith({ advanced: [{ torch: true }] });

        await rafCallback(100);
        expect(drawImage).toHaveBeenCalledWith(expect.anything(), 160, 120, 320, 240, 0, 0, 320, 240);
        expect(onResults).toHaveBeenCalledTimes(1);
        expect(onResults.mock.calls[0][0].map((item) => item.decodedText)).toEqual(['TOP-LEFT', 'TOP-RIGHT', 'BOTTOM']);

        // Single-code mode picks largest polygon hit (TOP-RIGHT) and scanFileAll returns sorted unique list.
        const singleScanner = new mod.Html5Qrcode('reader', {});
        const onSuccess = vi.fn();
        await singleScanner.start('cam-1', { fps: 10 }, onSuccess, vi.fn());
        await rafCallback(250);
        expect(onSuccess).toHaveBeenCalledTimes(1);
        expect(onSuccess.mock.calls[0][0]).toBe('TOP-RIGHT');
        expect(await singleScanner.scanFileAll(new Blob(['img']))).toEqual(['TOP-LEFT', 'TOP-RIGHT', 'BOTTOM']);

        await scanner.stop();
        await singleScanner.stop();
        expect(stopTrack).toHaveBeenCalledTimes(2);
    });

    it('uses uniform object-fit: cover scaling for mismatched video and viewfinder aspect ratios', async () => {
        const { createZxingWasmDecoderModule } = await import('../zxing-wasm-decoder.js');
        const readBarcodes = vi.fn(async () => []);
        const mod = createZxingWasmDecoderModule({ readBarcodes });
        const drawImage = vi.fn();
        const getImageData = vi.fn((_x, _y, width, height) => ({
            width,
            height,
            data: new Uint8ClampedArray(width * height * 4),
        }));

        const makeVideo = (videoWidth, videoHeight, clientWidth, clientHeight) => ({
            setAttribute: vi.fn(),
            style: {},
            play: vi.fn(async () => {}),
            remove: vi.fn(),
            readyState: 4,
            videoWidth,
            videoHeight,
            clientWidth,
            clientHeight,
        });

        let video = makeVideo(1280, 720, 320, 320);
        let rafCallback = null;
        vi.stubGlobal('document', {
            getElementById: () => ({ appendChild: vi.fn() }),
            createElement: (tag) =>
                tag === 'canvas' ? { width: 0, height: 0, getContext: () => ({ drawImage, getImageData }) } : video,
        });
        vi.stubGlobal('navigator', {
            mediaDevices: {
                getUserMedia: vi.fn(async () => {
                    const track = { stop: vi.fn() };

                    return { getTracks: () => [track], getVideoTracks: () => [track] };
                }),
            },
        });
        vi.stubGlobal('requestAnimationFrame', (fn) => {
            rafCallback = fn;

            return 1;
        });
        vi.stubGlobal('cancelAnimationFrame', vi.fn());

        // 1280x720 displayed cover-fitted in 320x320 -> scale = min(4, 2.25) = 2.25; 160x160 box -> 360x360 centered at (460, 180).
        const landscape = new mod.Html5Qrcode('reader', {});
        await landscape.start('cam-1', { fps: 10, qrbox: { width: 160, height: 160 } }, vi.fn(), vi.fn());
        await rafCallback(100);
        expect(drawImage).toHaveBeenLastCalledWith(expect.anything(), 460, 180, 360, 360, 0, 0, 360, 360);
        await landscape.stop();

        // Portrait 720x1280 in 320x320 -> scale = min(2.25, 4) = 2.25; 160x160 box -> 360x360 centered at (180, 460).
        video = makeVideo(720, 1280, 320, 320);
        const portrait = new mod.Html5Qrcode('reader', {});
        await portrait.start('cam-1', { fps: 10, qrbox: { width: 160, height: 160 } }, vi.fn(), vi.fn());
        await rafCallback(250);
        expect(drawImage).toHaveBeenLastCalledWith(expect.anything(), 180, 460, 360, 360, 0, 0, 360, 360);
        await portrait.stop();
    });

    it('clears the cached prepareZXingModule promise after a transient failure so retries succeed', async () => {
        const { createZxingWasmDecoderModule } = await import('../zxing-wasm-decoder.js');
        const prepareZXingModule = vi
            .fn()
            .mockRejectedValueOnce(new Error('network blip'))
            .mockResolvedValueOnce(undefined);
        const purgeZXingModule = vi.fn();
        const readBarcodes = vi.fn(async () => []);

        const mod = createZxingWasmDecoderModule({
            readBarcodes,
            prepareZXingModule,
            purgeZXingModule,
            wasmUrl: '/assets/zxing_reader.wasm',
        });

        const scanner = new mod.Html5Qrcode('reader', {});

        await expect(scanner.scanFile(new Blob(['img']))).rejects.toThrow('network blip');
        expect(purgeZXingModule).toHaveBeenCalledTimes(1);
        expect(prepareZXingModule).toHaveBeenNthCalledWith(1, expect.objectContaining({ fireImmediately: true }));
        await expect(scanner.scanFile(new Blob(['img']))).rejects.toThrow();
        expect(prepareZXingModule).toHaveBeenCalledTimes(2);
    });
});
