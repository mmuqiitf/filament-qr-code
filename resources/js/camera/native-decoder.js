/**
 * Native BarcodeDetector adapter exposing the html5-qrcode surface the
 * camera components use. Detects on the full frame (qrbox is visual only).
 */

const NATIVE_FORMATS = {
    AZTEC: 'aztec',
    CODABAR: 'codabar',
    CODE_39: 'code_39',
    CODE_93: 'code_93',
    CODE_128: 'code_128',
    DATA_MATRIX: 'data_matrix',
    EAN_8: 'ean_8',
    EAN_13: 'ean_13',
    ITF: 'itf',
    PDF_417: 'pdf417',
    QR_CODE: 'qr_code',
    UPC_A: 'upc_a',
    UPC_E: 'upc_e',
};

export function nativeFormatFor(format) {
    return NATIVE_FORMATS[format] ?? null;
}

export async function nativeDetectorCovers(formats) {
    const Detector = globalThis.BarcodeDetector;
    if (typeof Detector !== 'function' || typeof Detector.getSupportedFormats !== 'function') {
        return false;
    }

    try {
        const supported = new Set(await Detector.getSupportedFormats());
        const wanted = formats.length > 0 ? formats.map(nativeFormatFor) : ['qr_code'];

        return wanted.every((format) => format !== null && supported.has(format));
    } catch {
        return false;
    }
}

/**
 * Sort native BarcodeDetector hits deterministically (top-to-bottom,
 * left-to-right), filtering blank values and deduplicating within one frame.
 */
function sortUniqueDetections(hits) {
    if (!Array.isArray(hits)) {
        return [];
    }

    const valid = hits.filter((hit) => typeof hit?.rawValue === 'string' && hit.rawValue !== '');
    const sorted = [...valid].sort((left, right) => {
        const leftBox = left.boundingBox;
        const rightBox = right.boundingBox;

        if (!leftBox || !rightBox) {
            return 0;
        }

        const yDiff = (leftBox.y ?? 0) - (rightBox.y ?? 0);
        if (Math.abs(yDiff) > 4) {
            return yDiff;
        }

        return (leftBox.x ?? 0) - (rightBox.x ?? 0);
    });

    const unique = [];
    const seen = new Set();

    for (const hit of sorted) {
        if (seen.has(hit.rawValue)) {
            continue;
        }

        seen.add(hit.rawValue);
        unique.push(hit);
    }

    return unique;
}

function selectLargestDetection(hits) {
    let best = null;
    let maxArea = -1;

    for (const hit of hits) {
        if (typeof hit?.rawValue !== 'string' || hit.rawValue === '') {
            continue;
        }

        const box = hit.boundingBox;
        const area = box ? (Number(box.width) || 0) * (Number(box.height) || 0) : 0;

        if (best === null || area > maxArea) {
            best = hit;
            maxArea = area;
        }
    }

    return best;
}

export function createNativeDecoderModule(Detector) {
    class NativeScanner {
        constructor(elementId, config = {}) {
            this.elementId = elementId;
            const formats = (config.formatsToSupport ?? []).filter(Boolean);
            this.detector = new Detector({ formats: formats.length > 0 ? formats : ['qr_code'] });
            this.stream = null;
            this.video = null;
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

        async start(cameraId, config = {}, onSuccess = () => {}, onError = () => {}) {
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
                    const detected = await this.detector.detect(video);
                    if (!this.stream || this.paused) return;

                    if (config.multiCode) {
                        const hits = sortUniqueDetections(detected);

                        if (typeof config.onResults === 'function') {
                            config.onResults(hits.map((hit) => ({ decodedText: hit.rawValue, result: hit })));
                        } else if (hits.length > 0) {
                            hits.forEach((hit) => onSuccess(hit.rawValue, hit));
                        }

                        return;
                    }

                    const primary = selectLargestDetection(Array.isArray(detected) ? detected : []);
                    if (primary?.rawValue) onSuccess(primary.rawValue, primary);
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
        }

        pause() {
            this.paused = true;
        }

        resume() {
            this.paused = false;
        }

        async scanFile(file) {
            const bitmap = await createImageBitmap(file);
            try {
                const detected = await this.detector.detect(bitmap);
                const hit = selectLargestDetection(Array.isArray(detected) ? detected : []);
                if (!hit?.rawValue) throw new Error('No barcode found in the image.');

                return hit.rawValue;
            } finally {
                bitmap.close?.();
            }
        }

        async scanFileAll(file) {
            const bitmap = await createImageBitmap(file);
            try {
                const hits = sortUniqueDetections(await this.detector.detect(bitmap));
                if (hits.length === 0) throw new Error('No barcode found in the image.');

                return hits.map((hit) => hit.rawValue);
            } finally {
                bitmap.close?.();
            }
        }

        runningTrack() {
            const track = this.stream?.getVideoTracks?.()[0];
            if (!track) throw new Error('Camera is not running.');

            return track;
        }

        getRunningTrackCapabilities() {
            return this.runningTrack().getCapabilities?.() ?? {};
        }

        applyVideoConstraints(constraints) {
            return this.runningTrack().applyConstraints(constraints);
        }
    }

    return { Html5Qrcode: NativeScanner, Html5QrcodeSupportedFormats: { ...NATIVE_FORMATS }, native: true };
}
