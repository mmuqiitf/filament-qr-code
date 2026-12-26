import qrScannerComponent from './scanner/qr-scanner.js';
import qrScanSequenceComponent from './sequence/qr-sequence.js';
import qrCollectorComponent from './collector/qr-collector.js';
import {
    createHardwareScannerHandler,
    qrHardwareScannerListenerComponent,
    sanitizeScannedValue,
} from './hardware/qr-hardware-scanner.js';
import { qrFeedback } from './camera/audio-feedback.js';
import * as qrCameraCore from './camera/qr-camera-core.js';
import { createInputRouter, inputRouter } from './hardware/input-router.js';
import { canSubmit, guardActions } from './offline/submit-guard.js';
import '../css/qr-code.css';

export {
    qrScannerComponent,
    qrScanSequenceComponent,
    qrCollectorComponent,
    qrHardwareScannerListenerComponent,
    createHardwareScannerHandler,
    sanitizeScannedValue,
    qrFeedback,
    qrCameraCore,
    createInputRouter,
    inputRouter,
    canSubmit,
    guardActions,
};

// Global registration for Alpine.js
if (typeof window !== 'undefined') {
    window.FilamentQrCode = {
        qrScannerComponent,
        qrScanSequenceComponent,
        qrCollectorComponent,
        qrHardwareScannerListenerComponent,
        createHardwareScannerHandler,
        sanitizeScannedValue,
        qrFeedback,
        qrCameraCore,
        createInputRouter,
        submitGuard: {
            canSubmit,
            guardActions,
        },
        // The shared page-wide wedge router: FilamentQrCode.router.register(target).
        get router() {
            return inputRouter();
        },
    };

    const registerComponents = () => {
        if (window.Alpine) {
            window.Alpine.data('qrScanner', qrScannerComponent);
            window.Alpine.data('qrScanSequence', qrScanSequenceComponent);
            window.Alpine.data('qrCollector', qrCollectorComponent);
            window.Alpine.data('qrHardwareScannerListener', qrHardwareScannerListenerComponent);
        }
    };

    if (window.Alpine) {
        registerComponents();
    } else {
        document.addEventListener('alpine:init', registerComponents);
    }
}
