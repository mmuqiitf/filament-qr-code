/**
 * Opt-in ZXing-C++ WebAssembly decoder adapter matching the html5-qrcode surface
 * consumed by QrScanner, QrScanSequence, and QrCollector.
 *
 * Keeps zero static dependency on `zxing-wasm` so host apps install it only
 * when opted in via `FilamentQrCode.qrCameraCore.setDecoder(...)`.
 */

export const ZXING_WASM_FORMATS = Object.freeze({
    QR_CODE: 'QRCode',
    AZTEC: 'Aztec',
    CODABAR: 'Codabar',
    CODE_39: 'Code39',
    CODE_93: 'Code93',
    CODE_128: 'Code128',
    DATA_MATRIX: 'DataMatrix',
    MAXICODE: 'MaxiCode',
    ITF: 'ITF',
    EAN_13: 'EAN13',
    EAN_8: 'EAN8',
    UPC_A: 'UPCA',
    UPC_E: 'UPCE',
    PDF_417: 'PDF417',
});

function hitBounds(position) {
    if (!position || typeof position !== 'object') {
        return null;
    }

    const corners = [position.topLeft, position.topRight, position.bottomRight, position.bottomLeft].filter(
        (point) => point && typeof point.x === 'number' && typeof point.y === 'number',
    );

    if (corners.length === 0) {
        return null;
    }

    const xs = corners.map((point) => point.x);
    const ys = corners.map((point) => point.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);

    return {
        x: minX,
        y: minY,
        width: Math.max(0, maxX - minX),
        height: Math.max(0, maxY - minY),
        area: Math.max(0, maxX - minX) * Math.max(0, maxY - minY),
    };
}

function normalizeText(hit, wantsUpcAOnly) {
    if (hit?.isValid === false || typeof hit?.text !== 'string' || hit.text === '') {
        return '';
    }

    // zxing-cpp emits UPC-A symbols as 13 digits with a leading '0' (reporting UPCA or EAN13 depending on reader options).
    if ((hit.format === 'UPCA' || (wantsUpcAOnly && hit.format === 'EAN13')) && /^0\d{12}$/.test(hit.text)) {
        return hit.text.slice(1);
    }

    return hit.text;
}

function normalizeHits(rawHits, wantsUpcAOnly) {
    if (!Array.isArray(rawHits)) {
        return [];
    }

    const valid = [];

    for (const hit of rawHits) {
        const text = normalizeText(hit, wantsUpcAOnly);

        if (text !== '') {
            valid.push({ ...hit, text, bounds: hitBounds(hit.position) });
        }
    }

    valid.sort((left, right) => {
        if (!left.bounds || !right.bounds) {
            return 0;
        }

        const yDiff = left.bounds.y - right.bounds.y;

        if (Math.abs(yDiff) > 4) {
            return yDiff;
        }

        return left.bounds.x - right.bounds.x;
    });

    const unique = [];
    const seen = new Set();

    for (const hit of valid) {
        if (seen.has(hit.text)) {
            continue;
        }

        seen.add(hit.text);
        unique.push(hit);
    }

    return unique;
}

function selectLargestHit(rawHits, wantsUpcAOnly) {
    let best = null;
    let maxArea = -1;

    for (const hit of Array.isArray(rawHits) ? rawHits : []) {
        const text = normalizeText(hit, wantsUpcAOnly);

        if (text === '') {
            continue;
        }

        const area = hitBounds(hit.position)?.area ?? 0;

        if (best === null || area > maxArea) {
            best = { ...hit, text };
            maxArea = area;
        }
    }

    return best;
}

function resolveCropRect(video, qrbox) {
    const videoWidth = video.videoWidth || 640;
    const videoHeight = video.videoHeight || 480;

    if (!qrbox) {
        return { sx: 0, sy: 0, sw: videoWidth, sh: videoHeight };
    }

    const boxWidth = typeof qrbox === 'number' ? qrbox : Number(qrbox.width);
    const boxHeight = typeof qrbox === 'number' ? qrbox : Number(qrbox.height || qrbox.width);

    if (!Number.isFinite(boxWidth) || !Number.isFinite(boxHeight) || boxWidth <= 0 || boxHeight <= 0) {
        return { sx: 0, sy: 0, sw: videoWidth, sh: videoHeight };
    }

    // object-fit: cover scales uniformly by the larger ratio (smaller source-per-CSS-px scale).
    const scale =
        video.clientWidth > 0 && video.clientHeight > 0
            ? Math.min(videoWidth / video.clientWidth, videoHeight / video.clientHeight)
            : 1;
    const sw = Math.max(1, Math.min(videoWidth, Math.round(boxWidth * scale)));
    const sh = Math.max(1, Math.min(videoHeight, Math.round(boxHeight * scale)));

    return {
        sx: Math.max(0, Math.floor((videoWidth - sw) / 2)),
        sy: Math.max(0, Math.floor((videoHeight - sh) / 2)),
        sw,
        sh,
    };
}

export function createZxingWasmDecoderModule({
    readBarcodes,
    prepareZXingModule = null,
    purgeZXingModule = null,
    wasmUrl = null,
    locateFile = null,
    readerOptions = {},
} = {}) {
    if (typeof readBarcodes !== 'function') {
        throw new TypeError('createZxingWasmDecoderModule expects a readBarcodes function from zxing-wasm/reader.');
    }

    let preparedPromise = null;

    const ensurePrepared = () => {
        if (!preparedPromise) {
            if (typeof prepareZXingModule === 'function' && (wasmUrl || locateFile)) {
                const resolver =
                    locateFile ?? ((file, prefix) => (file.endsWith('.wasm') ? wasmUrl : `${prefix}${file}`));
                const wrappedLocateFile = (file, prefix) => resolver(file, prefix);

                preparedPromise = Promise.resolve(
                    prepareZXingModule({
                        overrides: { locateFile: wrappedLocateFile },
                        fireImmediately: true,
                    }),
                ).catch((error) => {
                    preparedPromise = null;
                    if (typeof purgeZXingModule === 'function') {
                        purgeZXingModule();
                    }
                    throw error;
                });
            } else {
                preparedPromise = Promise.resolve();
            }
        }

        return preparedPromise;
    };

    class ZxingWasmScanner {
        constructor(elementId, config = {}) {
            this.elementId = elementId;
            const requested = Array.isArray(config.formatsToSupport)
                ? config.formatsToSupport.filter((format) => typeof format === 'string' && format !== '')
                : [];
            this.formats = requested.map((format) => ZXING_WASM_FORMATS[format] ?? format);
            this.wantsUpcAOnly = this.formats.includes('UPCA') && !this.formats.includes('EAN13');
            this.stream = null;
            this.video = null;
            this.canvas = null;
            this.context = null;
            this.frame = null;
            this.paused = false;
        }

        static async getCameras() {
            const media = navigator.mediaDevices;
            const probe = await media.getUserMedia({ video: true });
            let devices;
            try {
                devices = await media.enumerateDevices();
            } finally {
                probe.getTracks().forEach((track) => track.stop());
            }

            return devices
                .filter((device) => device.kind === 'videoinput')
                .map((device) => ({ id: device.deviceId, label: device.label }));
        }

        buildOptions({ multiCode = false } = {}) {
            return {
                tryHarder: true,
                tryRotate: true,
                ...readerOptions,
                // Plain preserves ASCII 0x1D (FNC1) instead of literal "<GS>" for Gs1::parse().
                textMode: 'Plain',
                ...(this.formats.length > 0 ? { formats: this.formats } : {}),
                maxNumberOfSymbols: multiCode ? 255 : 1,
            };
        }

        async start(cameraId, config = {}, onSuccess = () => {}, onError = () => {}) {
            await ensurePrepared();

            const deviceConstraint = typeof cameraId === 'string' ? { deviceId: { exact: cameraId } } : cameraId;
            const stream = await navigator.mediaDevices.getUserMedia({ video: deviceConstraint, audio: false });
            this.stream = stream;

            const video = document.createElement('video');
            video.muted = true;
            video.playsInline = true;
            video.setAttribute('playsinline', '');
            video.style.width = '100%';
            video.srcObject = stream;
            document.getElementById(this.elementId)?.appendChild(video);
            this.video = video;

            try {
                await video.play();
            } catch (error) {
                await this.stop();
                throw error;
            }

            const canvas = document.createElement('canvas');
            const context = canvas.getContext('2d', { willReadFrequently: true });
            this.canvas = canvas;
            this.context = context;

            const interval = 1000 / Math.max(1, config.fps ?? 10);
            let last = 0;
            let busy = false;

            const tick = async (now) => {
                if (!this.stream) return;
                this.frame = requestAnimationFrame(tick);
                if (this.paused || busy || now - last < interval || video.readyState < 2) return;
                last = now;
                busy = true;

                try {
                    const { sx, sy, sw, sh } = resolveCropRect(video, config.qrbox);

                    if (canvas.width !== sw || canvas.height !== sh) {
                        canvas.width = sw;
                        canvas.height = sh;
                    }

                    context.drawImage(video, sx, sy, sw, sh, 0, 0, sw, sh);
                    const imageData = context.getImageData(0, 0, sw, sh);
                    const detected = await readBarcodes(
                        imageData,
                        this.buildOptions({ multiCode: Boolean(config.multiCode) }),
                    );

                    if (!this.stream || this.paused) return;

                    if (config.multiCode) {
                        const hits = normalizeHits(detected, this.wantsUpcAOnly);

                        if (typeof config.onResults === 'function') {
                            config.onResults(hits.map((hit) => ({ decodedText: hit.text, result: hit })));
                        } else {
                            hits.forEach((hit) => onSuccess(hit.text, hit));
                        }

                        return;
                    }

                    const primary = selectLargestHit(detected, this.wantsUpcAOnly);
                    if (primary) {
                        onSuccess(primary.text, primary);
                    }
                } catch (error) {
                    onError(error?.message ?? String(error));
                } finally {
                    busy = false;
                }
            };

            this.frame = requestAnimationFrame(tick);
        }

        async stop() {
            if (this.frame !== null) cancelAnimationFrame(this.frame);
            this.frame = null;
            this.stream?.getTracks().forEach((track) => track.stop());
            this.stream = null;
            this.video?.remove();
            this.video = null;
            this.canvas = null;
            this.context = null;
        }

        pause() {
            this.paused = true;
        }

        resume() {
            this.paused = false;
        }

        async scanFile(file) {
            await ensurePrepared();
            const detected = await readBarcodes(file, this.buildOptions({ multiCode: false }));
            const primary = selectLargestHit(detected, this.wantsUpcAOnly);

            if (!primary) {
                throw new Error('No barcode found in the image.');
            }

            return primary.text;
        }

        async scanFileAll(file) {
            await ensurePrepared();
            const detected = await readBarcodes(file, this.buildOptions({ multiCode: true }));
            const hits = normalizeHits(detected, this.wantsUpcAOnly);

            if (hits.length === 0) {
                throw new Error('No barcode found in the image.');
            }

            return hits.map((hit) => hit.text);
        }

        runningTrack() {
            const track = this.stream?.getVideoTracks?.()[0];
            if (!track) {
                throw new Error('Camera is not running.');
            }

            return track;
        }

        getRunningTrackCapabilities() {
            return this.runningTrack().getCapabilities?.() ?? {};
        }

        applyVideoConstraints(constraints) {
            return this.runningTrack().applyConstraints(constraints);
        }
    }

    return {
        Html5Qrcode: ZxingWasmScanner,
        Html5QrcodeSupportedFormats: { ...ZXING_WASM_FORMATS },
        zxingWasm: true,
    };
}
