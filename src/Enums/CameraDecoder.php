<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Enums;

/**
 * Non-native camera decoder fallback selection.
 *
 * Native BarcodeDetector stays the zero-download fast path whenever it
 * covers every requested format; this enum controls the fallback decoder
 * used on browsers without full native coverage.
 */
enum CameraDecoder: string
{
    /** Default in 1.x: native BarcodeDetector, then html5-qrcode. */
    case Auto = 'auto';

    /** Native BarcodeDetector, then self-hosted zxing-wasm. */
    case ZxingWasm = 'zxing-wasm';

    /** Native BarcodeDetector, then explicitly html5-qrcode. */
    case Html5Qrcode = 'html5-qrcode';
}
