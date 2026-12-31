/**
 * Shared camera helpers for all Filament QR Code Alpine components.
 *
 * Keeps the decoder crop (html5-qrcode `qrbox`) and the on-screen reticle
 * in sync, filters symbologies for faster decoding, and remembers the
 * operator's camera choice across visits.
 *
 * The heavy `html5-qrcode` decoder is never statically imported here: camera
 * components resolve it via dynamic `import()` on first use so the global
 * bundle stays light for pages that only render QR images.
 */

import { fallbackMessages } from '../messages.js';
import { createNativeDecoderModule, nativeDetectorCovers, nativeFormatFor } from './native-decoder.js';
import {
    applyTorch,
    applyZoom,
    cameraCapabilitiesFor,
    cameraControlsMixin,
    refreshCameraControls,
    resetCameraControls,
} from './controls.js';

export {
    applyTorch,
    applyZoom,
    cameraCapabilitiesFor,
    cameraControlsMixin,
    createNativeDecoderModule,
    nativeFormatFor,
    refreshCameraControls,
    resetCameraControls,
};

const ONE_DIMENSIONAL_FORMATS = new Set([
    'CODABAR',
    'CODE_39',
    'CODE_93',
    'CODE_128',
    'EAN_8',
    'EAN_13',
    'UPC_A',
    'UPC_E',
    'ITF',
]);

// PDF417 is a wide stacked 2D symbology, so keep it out of square 2D formats
// and give PDF417-only fields a wide rectangular decode box.
const WIDE_FORMATS = new Set([...ONE_DIMENSIONAL_FORMATS, 'PDF_417']);

const TWO_DIMENSIONAL_FORMATS = new Set(['QR_CODE', 'DATA_MATRIX', 'AZTEC', 'MAXICODE']);

const REAR_CAMERA_KEYWORDS = ['back', 'rear', 'environment', 'camera 0', 'facing back', 'main'];

/**
 * Map PHP BarcodeFormat values (or raw strings) to html5-qrcode format ids.
 * Unknown entries pass through untouched so future symbologies keep working.
 * Pass the dynamically-imported Html5QrcodeSupportedFormats enum when
 * available; without it values pass through as strings.
 */
export function mapFormats(formats, formatsEnum = null) {
    if (!Array.isArray(formats) || formats.length === 0) {
        return [];
    }

    return formats.map((format) => {
        if (typeof format !== 'string') {
            return format;
        }

        if (formatsEnum && formatsEnum[format] !== undefined) {
            return formatsEnum[format];
        }

        return format;
    });
}

export function hasOneDimensionalCode(formats) {
    return Array.isArray(formats) && formats.some((format) => ONE_DIMENSIONAL_FORMATS.has(format));
}

export function hasTwoDimensionalCode(formats) {
    return Array.isArray(formats) && formats.some((format) => TWO_DIMENSIONAL_FORMATS.has(format));
}

/**
 * Compute a responsive decode box for the given viewfinder element.
 *
 * Returns `{ width, height }` so the crop scales with the container instead
 * of using a fixed pixel square. Linear (1D) barcodes get a wide band,
 * which is what makes Code128 / EAN scans reliable without perfect alignment.
 * As soon as a square 2D symbology (QR, Data Matrix, Aztec) is allowed the
 * box stays square: html5-qrcode only decodes inside the crop, so a wide band
 * would cut off a frame-filling QR code.
 * Both axes are clamped to the measured container so the box (and its
 * reticle) never overflows a 4:3 or otherwise non-square viewfinder.
 */
function resolveScanRegionAxis(value, containerSize) {
    if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
        return null;
    }

    const raw = value <= 1 ? Math.round(containerSize * value) : Math.floor(value);
    const minEdge = Math.min(containerSize, 80);

    return Math.max(minEdge, Math.min(containerSize, raw));
}

export function computeQrboxForElement(element, maxBox = 250, formats = [], scanRegion = null) {
    const containerWidth = element?.clientWidth || 480;
    const containerHeight = element?.clientHeight || 0;

    if (scanRegion && typeof scanRegion === 'object') {
        const effectiveHeight = containerHeight > 0 ? containerHeight : Math.round((containerWidth * 3) / 4);
        const width = resolveScanRegionAxis(scanRegion.width, containerWidth);
        const height = resolveScanRegionAxis(scanRegion.height, effectiveHeight);

        if (width !== null && height !== null) {
            return { width, height };
        }
    }
    const hasWideFormat = Array.isArray(formats) && formats.some((format) => WIDE_FORMATS.has(format));
    const wide = hasWideFormat && !hasTwoDimensionalCode(formats);
    const target = Math.min(Math.max(maxBox, 120), 600);
    const maxWidth = Math.max(120, Math.min(target, Math.floor(containerWidth * 0.85)));

    if (wide) {
        let height = Math.max(110, Math.floor(maxWidth * 0.55));
        if (containerHeight > 0) {
            height = Math.min(height, Math.floor(containerHeight * 0.8));
        }

        return { width: maxWidth, height: Math.max(80, height) };
    }

    let side = maxWidth;
    if (containerHeight > 0) {
        side = Math.min(side, Math.floor(containerHeight * 0.85));
    }
    side = Math.max(120, side);

    return { width: side, height: side };
}

/**
 * Resize the decorative reticle overlay to match the active decode box.
 *
 * The reticle lives beside (not inside) the decoder host element, so scope
 * the lookup to the shared viewfinder; the library's own shaded overlay is
 * hidden in CSS, leaving exactly one rectangle.
 */
export function syncReticleToQrbox(viewfinderElement, qrbox) {
    if (!viewfinderElement || !qrbox) {
        return;
    }

    const scope = viewfinderElement.closest?.('.filament-qr-viewfinder') || viewfinderElement;
    const box = scope.querySelector('.filament-qr-reticle-box');
    if (!box) {
        return;
    }

    const width = typeof qrbox === 'number' ? qrbox : qrbox.width;
    const height = typeof qrbox === 'number' ? qrbox : qrbox.height || qrbox.width;

    if (width) {
        box.style.width = `${Math.round(width)}px`;
    }
    if (height) {
        box.style.height = `${Math.round(height)}px`;
    }
}

function readStoredCameraId(storageKey) {
    try {
        return window.localStorage?.getItem(storageKey) || null;
    } catch {
        return null;
    }
}

export function persistCameraId(storageKey, deviceId) {
    try {
        if (storageKey && deviceId) {
            window.localStorage?.setItem(storageKey, deviceId);
        }
    } catch {
        // Private browsing / disabled storage must never break scanning.
    }
}

export function storageKeyFor(scope) {
    return `filament-qr-code:camera:${scope || 'default'}`;
}

/**
 * Pick the camera to start with: remembered choice first, then a rear
 * heuristic, then the first device. Labels are empty until permission is
 * granted, so the stored id is the only reliable signal on first open.
 */
export function selectPreferredCamera(devices, { preferRear = true, storageKey = null } = {}) {
    if (!Array.isArray(devices) || devices.length === 0) {
        return null;
    }

    if (storageKey) {
        const storedId = readStoredCameraId(storageKey);
        if (storedId && devices.some((device) => device.id === storedId)) {
            return storedId;
        }
    }

    if (preferRear) {
        const rear = devices.find((device) => {
            const label = (device.label || '').toLowerCase();
            return REAR_CAMERA_KEYWORDS.some((keyword) => label.includes(keyword));
        });

        if (rear) {
            return rear.id;
        }

        // Plural-camera phones commonly expose rear as the last device.
        if (devices.length > 1 && !devices[0].label) {
            return devices[devices.length - 1].id;
        }
    }

    return devices[0].id;
}

export function triggerFeedback(
    feedback,
    { sound = true, vibrate = true, frequency = 880, duration = 80, vibrateDuration = 100 } = {},
) {
    feedback?.trigger?.({
        sound,
        vibrate,
        frequency,
        duration,
        vibrateDuration,
    });
}

/**
 * Shared decoder-format config for all camera Alpine modules.
 *
 * Deepens the camera scanning module: the three camera components
 * (QR Scanner Field, Scan Sequence Container, Batch Collector Scanning)
 * previously each carried a verbatim `scannerFormatsConfig()` copy.
 */
export function scannerFormatsConfigFor(formats, formatsEnum = null) {
    const mapped = mapFormats(formats, formatsEnum);
    return mapped.length > 0 ? { formatsToSupport: mapped } : {};
}

/**
 * Resolve the responsive decode box for a viewfinder element id and keep
 * the on-screen reticle in sync. Replaces the per-component `currentQrbox()`.
 */
export function resolveQrboxFor(elementId, maxBox = 250, formats = [], scanRegion = null) {
    const container = typeof document !== 'undefined' ? document.getElementById(elementId) : null;
    const box = computeQrboxForElement(container, maxBox, formats, scanRegion);
    syncReticleToQrbox(container, box);

    return box;
}

/**
 * Whether the page may already use the camera without a prompt. Listing
 * devices calls getUserMedia, so components only list them up front when
 * this is true and otherwise wait for Start; unsupported browsers say no.
 */
export async function cameraAccessGranted(nav = globalThis.navigator) {
    try {
        const status = await nav?.permissions?.query?.({ name: 'camera' });

        return status?.state === 'granted';
    } catch {
        return false;
    }
}

/**
 * Load camera devices into an Alpine component's state.
 *
 * Owns the `isLoading / devices / selectedDeviceId / hasError` triad so
 * callers keep only their empty-device policy (`requireDevices`) and
 * user-facing error strings.
 */
export async function loadCameraDevices(
    component,
    {
        Html5QrcodeClass,
        preferRearCamera = true,
        storageKey = null,
        requireDevices = false,
        emptyMessage = fallbackMessages.noCamerasMessage,
        deniedMessage = fallbackMessages.cameraUnavailableMessage,
        insecureMessage = fallbackMessages.insecureMessage,
        fixedMessage = false,
    } = {},
) {
    // Browsers block getUserMedia outside secure contexts with a generic
    // denial — explain the real requirement before the decoder even loads.
    if (typeof window !== 'undefined' && window.isSecureContext === false) {
        component.isLoading = false;
        component.hasError = true;
        component.errorMessage = insecureMessage;

        return;
    }

    component.isLoading = true;
    component.hasError = false;
    const noDevices = new Error(emptyMessage);

    try {
        const devices = await Html5QrcodeClass.getCameras();
        component.devices = devices || [];

        if (requireDevices && component.devices.length === 0) {
            throw noDevices;
        }

        if (component.devices.length > 0) {
            component.selectedDeviceId = selectPreferredCamera(component.devices, {
                preferRear: preferRearCamera,
                storageKey,
            });
        }

        component.isLoading = false;
    } catch (err) {
        component.isLoading = false;
        component.hasError = true;
        // Raw browser errors are English and technical: log them, show the translated text.
        console.debug('Camera devices unavailable:', err);
        component.errorMessage = !fixedMessage && err === noDevices ? emptyMessage : deniedMessage;
    }
}

/**
 * Lazily construct the Html5Qrcode instance for a viewfinder element.
 */
export function ensureScannerInstance(component, elementId, formats, Html5QrcodeClass, formatsEnum = null) {
    if (!component.html5Qrcode) {
        component.html5Qrcode = new Html5QrcodeClass(elementId, scannerFormatsConfigFor(formats, formatsEnum));
    }

    return component.html5Qrcode;
}

/**
 * Decoder resolution. Components receive an html5-qrcode-shaped module
 * (`{ Html5Qrcode, Html5QrcodeSupportedFormats }`). The default loader prefers
 * the browser's native BarcodeDetector when it covers every requested format
 * and falls back to the lazily imported html5-qrcode bundle otherwise.
 * `setDecoder(loader)` swaps the loader; results are cached per format set.
 */
let customDecoderLoader = null;
let decoderCache = new Map();

export function setDecoder(loader) {
    if (loader !== null && typeof loader !== 'function') {
        throw new TypeError('setDecoder expects a loader function or null.');
    }

    customDecoderLoader = loader;
    decoderCache = new Map();
}

export async function defaultDecoderLoader({ formats = [], decoder = 'auto', wasmUrl = null } = {}) {
    if (await nativeDetectorCovers(formats)) {
        return createNativeDecoderModule(globalThis.BarcodeDetector);
    }

    if (decoder === 'zxing-wasm') {
        const { createZxingWasmDecoderModule } = await import('filament-qr-code-zxing');

        return createZxingWasmDecoderModule({ wasmUrl });
    }

    return import('html5-qrcode');
}

export async function resolveDecoderModule(formats = [], options = {}) {
    const list = Array.isArray(formats) ? formats : [];
    const decoder = typeof options?.decoder === 'string' && options.decoder !== '' ? options.decoder : 'auto';
    const wasmUrl = typeof options?.wasmUrl === 'string' && options.wasmUrl !== '' ? options.wasmUrl : null;
    const key = `${decoder}|${wasmUrl ?? ''}|${[...list].sort().join(',')}`;

    if (!decoderCache.has(key)) {
        const loader = customDecoderLoader ?? defaultDecoderLoader;
        const loaderArgs =
            decoder === 'auto' && wasmUrl === null ? { formats: list } : { formats: list, decoder, wasmUrl };
        const pending = Promise.resolve(loader(loaderArgs));
        decoderCache.set(key, pending);
        pending.catch(() => decoderCache.delete(key));
    }

    return decoderCache.get(key);
}

/**
 * Normalize a single hit or a multi-hit frame array (from native
 * BarcodeDetector or a custom setDecoder adapter) into unique strings.
 */
export function extractFrameCodes(hits) {
    const list = Array.isArray(hits) ? hits : [hits];
    const codes = [];
    const seen = new Set();

    for (const item of list) {
        const text = typeof item === 'string' ? item : (item?.decodedText ?? item?.rawValue ?? item?.text ?? '');

        if (typeof text !== 'string' || text === '' || seen.has(text)) {
            continue;
        }

        seen.add(text);
        codes.push(text);
    }

    return codes;
}

/**
 * Shared camera stop: every camera module guards on the same
 * `html5Qrcode && isScanning` seam and clears `isScanning` in `finally`.
 */
export async function stopCameraFeed(component, logLabel = 'scanner') {
    // Cancel any start still in flight: it checks the run when it resolves.
    component.cameraRun = (component.cameraRun ?? 0) + 1;
    // An explicit stop wins over a pending resume (see watchPageVisibility).
    component.cameraPausedByVisibility = false;

    if (component.html5Qrcode && component.isScanning) {
        try {
            await component.html5Qrcode.stop();
        } catch (e) {
            console.debug(`Error stopping ${logLabel}:`, e);
            component.html5Qrcode = null;
        } finally {
            component.isScanning = false;
        }
    }

    resetCameraControls(component);
}

/**
 * Remap Alpine feedback options onto the Scan Feedback module's seam.
 * Replaces the identical `triggerFeedback(qrFeedback, {...})` block
 * previously copied into every decode handler.
 */
export function emitScanFeedback(
    feedback,
    { sound = true, vibrate = true, beepFrequency = 880, beepDurationMs = 80, vibrateDurationMs = 100 } = {},
) {
    triggerFeedback(feedback, {
        sound,
        vibrate,
        frequency: beepFrequency,
        duration: beepDurationMs,
        vibrateDuration: vibrateDurationMs,
    });
}

/**
 * The current camera run. Every stop bumps it, so a caller that awaited
 * device loading can tell the camera was closed in the meantime.
 */
export function currentCameraRun(component) {
    return component.cameraRun ?? 0;
}

/**
 * Shared camera start. html5Qrcode.start() takes a second or two on a real
 * camera; when the modal closes (or Livewire removes the component) during
 * that window the stop is a no-op, so a start that resolves for a cancelled
 * run stops its own stream instead of leaving the camera on. Pass the run
 * captured before any earlier await to also cancel across device loading.
 */
export async function startCameraFeed(component, start, run = currentCameraRun(component)) {
    if (currentCameraRun(component) !== run) {
        return false;
    }

    // Started while the page is hidden: wait for it to be visible again.
    if (typeof document !== 'undefined' && document.hidden) {
        component.cameraPausedByVisibility = true;

        return false;
    }

    let settleStart;
    const pendingStart = new Promise((resolve) => {
        settleStart = resolve;
    });
    component.cameraStartPromise = pendingStart;

    try {
        component.cameraStarting = true;

        try {
            await start();
        } finally {
            component.cameraStarting = false;
        }

        if (currentCameraRun(component) !== run) {
            try {
                await component.html5Qrcode?.stop();
            } catch (e) {
                console.debug('Error stopping a cancelled camera start:', e);
                component.html5Qrcode = null;
            }

            return false;
        }

        component.isScanning = true;

        return true;
    } finally {
        if (component.cameraStartPromise === pendingStart) {
            component.cameraStartPromise = null;
        }
        settleStart();
    }
}

/**
 * Stop the camera while the page is hidden (a locked phone, a background
 * tab) and start it again once the page is visible. `stop` bumps the camera
 * run, so a start still in flight stops its own stream when it resolves.
 * An explicit stop in between clears the pause, so a camera the user closed
 * stays closed. Returns the cleanup function.
 */
export function watchPageVisibility(component, { stop, resume }) {
    if (typeof document === 'undefined') {
        return () => {};
    }

    const onChange = () => {
        if (document.hidden) {
            if (component.isScanning || component.cameraStarting) {
                stop();
                component.cameraPausedByVisibility = true;
            }

            return;
        }

        if (component.cameraPausedByVisibility) {
            component.cameraPausedByVisibility = false;
            resume();
        }
    };

    document.addEventListener('visibilitychange', onChange);

    return () => document.removeEventListener('visibilitychange', onChange);
}
