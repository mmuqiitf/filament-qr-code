/**
 * Torch / zoom capability helpers and Alpine mixin shared by the camera components.
 */

/**
 * Torch / zoom support read from the running camera track. Never throws.
 */
export function cameraCapabilitiesFor(instance) {
    const none = { torch: false, zoom: null };
    if (!instance || typeof instance.getRunningTrackCapabilities !== 'function') return none;

    let caps;
    try {
        caps = instance.getRunningTrackCapabilities() ?? {};
    } catch {
        return none;
    }

    const zoom = caps.zoom;
    const hasZoom = zoom && typeof zoom.min === 'number' && typeof zoom.max === 'number' && zoom.max > zoom.min;

    return {
        torch: caps.torch === true || (Array.isArray(caps.torch) && caps.torch.includes(true)),
        zoom: hasZoom ? { min: zoom.min, max: zoom.max, step: zoom.step || 0.1 } : null,
    };
}

async function applyAdvanced(instance, constraint) {
    if (!instance || typeof instance.applyVideoConstraints !== 'function') return false;
    try {
        await instance.applyVideoConstraints({ advanced: [constraint] });
        return true;
    } catch {
        return false;
    }
}

export function applyTorch(instance, on) {
    return applyAdvanced(instance, { torch: Boolean(on) });
}

export function applyZoom(instance, value) {
    return applyAdvanced(instance, { zoom: Number(value) });
}

/**
 * Alpine mixin state shared by the camera components.
 */
export function refreshCameraControls(component, enabled = component.options?.cameraControls !== false) {
    const caps = !enabled ? { torch: false, zoom: null } : cameraCapabilitiesFor(component.html5Qrcode);
    component.cameraCaps = caps;
    component.torchOn = false;
    component.zoomLevel = caps.zoom ? caps.zoom.min : 1;
}

export function resetCameraControls(component) {
    component.cameraCaps = { torch: false, zoom: null };
    component.torchOn = false;
}

export function cameraControlsMixin() {
    return {
        cameraCaps: { torch: false, zoom: null },
        torchOn: false,
        zoomLevel: 1,

        async toggleTorch() {
            const next = !this.torchOn;
            if (await applyTorch(this.html5Qrcode, next)) this.torchOn = next;
        },

        async setZoom(value) {
            if (await applyZoom(this.html5Qrcode, value)) this.zoomLevel = Number(value);
        },
    };
}
