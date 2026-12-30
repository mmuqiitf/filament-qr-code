# Recipe: use `zxing-wasm` as an opt-in camera decoder

By default in `1.x`, the package uses the browser's native `BarcodeDetector` when it covers every format a field requests, and falls back to the bundled `html5-qrcode` module (`resources/dist/filament-qr-code-decoder.js`, `496.0 KiB` raw / `117.5 KiB` gzip).

If you want faster Data Matrix, PDF417, 1D barcode, or multi-code-per-frame decoding on browsers without `BarcodeDetector` (especially **iOS Safari**, Firefox, and Linux Chromium), publish the bundled `zxing_reader.wasm` binary and opt into `CameraDecoder::ZxingWasm`. The companion JS bundle (`resources/dist/filament-qr-code-zxing.js`, `62.5 KiB` raw / `17.0 KiB` gzip) is registered with `loadedOnRequest()`, so pages that do not opt in download zero extra bytes.

## Built-in opt-in (recommended, zero npm setup)

Publish the WebAssembly binary to `public/vendor/filament-qr-code/zxing_reader.wasm`:

```bash
php artisan filament:assets
php artisan vendor:publish --tag=filament-qr-code-wasm
```

Then opt in per component (`QrScanner`, `QrCollector`, `QrCollectAction`, or `QrScanSequence`) or globally in `config/qr-code.php`:

```php
use Mmuqiitf\FilamentQrCode\Enums\CameraDecoder;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanner;

QrScanner::make('sku')
    ->decoder(CameraDecoder::ZxingWasm);
```

```php
// config/qr-code.php
'camera' => [
    'decoder' => 'zxing-wasm', // 'auto' (1.x default), 'zxing-wasm', or 'html5-qrcode'
    'zxing_wasm_url' => null,  // defaults to asset('vendor/filament-qr-code/zxing_reader.wasm')
],
```

Native `BarcodeDetector` remains the zero-download fast path whenever it covers every requested format; `CameraDecoder::ZxingWasm` replaces `html5-qrcode` only when native coverage is missing. To pin a specific field back to `html5-qrcode` when the global config is `'zxing-wasm'`, call `->decoder(CameraDecoder::Html5Qrcode)`. Use `->wasmUrl('/custom/zxing_reader.wasm')` if you serve the binary from a custom path or CDN.

After upgrading the package, re-publish with `--force` and run `php artisan qr-code:doctor` to verify the binary hash and CSP reminder.

## Manual adapter setup (custom `zxing-wasm` build via Vite)

If you prefer managing your own `zxing-wasm` version in your app's Vite build instead of publishing the package copy, install it directly:

```bash
npm install zxing-wasm
```

By default, `zxing-wasm` fetches `zxing_reader.wasm` from `fastly.jsdelivr.net`. In Laravel + Vite apps, import the `.wasm` URL with Vite's `?url` suffix so Vite copies it into your app's `public/build/assets/` with no CDN dependency and full offline support:

```js
import { prepareZXingModule, readBarcodes } from 'zxing-wasm/reader';
import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url';
import { createZxingWasmDecoderModule } from '../../vendor/mmuqiitf/filament-qr-code/resources/js/zxing-wasm-decoder.js';

window.FilamentQrCode.qrCameraCore.setDecoder(() =>
    createZxingWasmDecoderModule({
        readBarcodes,
        prepareZXingModule,
        wasmUrl,
    }),
);
```

### Opt in only when native `BarcodeDetector` is missing

On Android Chrome and macOS, native `BarcodeDetector` adds zero extra download weight and is hardware/OS-accelerated. You can keep the native fast path and load `zxing-wasm` only as the fallback (for iOS Safari, Firefox, or `multiCode` frames):

```js
const { qrCameraCore } = window.FilamentQrCode;

qrCameraCore.setDecoder(async ({ formats }) => {
    const loader = await qrCameraCore.defaultDecoderLoader({ formats });
    if (loader.native) {
        return loader;
    }

    const [{ prepareZXingModule, readBarcodes }, { default: wasmUrl }, { createZxingWasmDecoderModule }] = await Promise.all([
        import('zxing-wasm/reader'),
        import('zxing-wasm/reader/zxing_reader.wasm?url'),
        import('../../vendor/mmuqiitf/filament-qr-code/resources/js/zxing-wasm-decoder.js'),
    ]);

    return createZxingWasmDecoderModule({ readBarcodes, prepareZXingModule, wasmUrl });
});
```

Call `setDecoder(null)` to restore the package default.

## What the adapter handles for you

- **GS1 group separators (`textMode: 'Plain'`):** `zxing-wasm` defaults to `textMode: 'HRI'`, which turns FNC1 into literal `"<GS>"`. The adapter forces `textMode: 'Plain'` so ASCII `\x1D` survives for `Gs1::parse()` on GS1 DataMatrix and GS1-128 labels.
- **UPC-A normalization:** ZXing-C++ reports 12-digit UPC-A codes as 13-digit values with a leading `0` (for example `0012345678905`). When `UPC_A` is selected without `EAN_13` (or the hit reports format `UPCA`), the adapter strips the leading `0` back to 12 digits so `lookup()` matches stored UPC-A columns.
- **`qrbox` cropping & `multiCode`:** Crops frames from `<video>` to the active reticle box, emits sorted unique hits via `config.onResults` (including `[]` on empty frames), and supports `scanFile()`, `scanFileAll()`, torch, and zoom.

## Asset publishing & Content Security Policy (CSP)

- **`php artisan filament:assets` limitation:** Filament's `AssetsCommand` publishes `Js`, `Css`, `AlpineComponent`, `Font`, and `Theme` assets, and `Filament\Support\Assets\Js` hardcodes a `.js` public extension. Because Filament cannot publish a `.wasm` file directly through `Js::make()`, this package publishes `zxing_reader.wasm` through the dedicated `vendor:publish --tag=filament-qr-code-wasm` tag (`public/vendor/filament-qr-code/zxing_reader.wasm`), or you can self-host via Vite (`?url`) and pass `->wasmUrl(...)`.
- **CSP requirement (`'wasm-unsafe-eval'`):** Verified in Chromium: a strict policy like `default-src 'self'; script-src 'self'` rejects `WebAssembly.instantiate()` with a `CompileError`. Apps using `zxing-wasm` must allow `'wasm-unsafe-eval'` in `script-src`:

```http
Content-Security-Policy: default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'
```

(`connect-src 'self'` works when self-hosting `zxing_reader.wasm` via Vite; using the default jsDelivr fallback would additionally require `https://cdn.jsdelivr.net` in `connect-src`.)

## Benchmark & evaluation (v1.5 spike)

Measured with `zxing-wasm@3.1.9` vs bundled `html5-qrcode@2.3.9` in headless Chromium (`640×480` frames generated by `QrCodeService` and `BarcodeService`):

### Asset weight (built `resources/dist/` bundles, gzip level 9)

| Artifact | Raw | Gzip (lvl 9) |
| --- | ---: | ---: |
| `filament-qr-code-decoder.js` (`html5-qrcode`) | `496.0 KiB` (`507,870 B`) | `115.9 KiB` |
| `filament-qr-code-zxing.js` (`zxing-wasm/reader`) | `62.5 KiB` (`64,038 B`) | `17.0 KiB` |
| `zxing_reader.wasm` | `936.3 KiB` (`958,792 B`) | `405.9 KiB` |
| **`zxing-wasm` total (`JS + .wasm`)** | **`998.9 KiB` (`1,022,830 B`)** | **`422.9 KiB`** |

- WASM initialization on localhost: `~12.3 ms`.

### Decode latency & accuracy (`640×480` canvas fixtures)

| Symbology | `zxing-wasm` median | `html5-qrcode` median | Notes |
| --- | --- | --- | --- |
| `QR_CODE` | `2.3 ms` | `9.6 ms` | Both pass clean & `12°` / `0.65` low-contrast frames |
| `DATA_MATRIX` | `2.2 ms` | `9.0 ms` | Both pass clean & `12°` / `0.65` contrast; `zxing-wasm` preserves `]d1` GS1 `\x1D` via `textMode: 'Plain'` |
| `PDF_417` | `3.4 ms` | `10.3 ms` | Both pass clean & Compact PDF417; both miss severely rotated/low-contrast `12°` / `0.65` PDF417 |
| `CODE_128` | `3.2 ms` | `6.8 ms` | Both pass clean & `12°` / `0.65` contrast; GS1-128 preserved |
| `CODE_39` | `3.1 ms` | `6.3 ms` | Both pass |
| `EAN_13` | `3.2 ms` | `6.6 ms` | Both pass |
| `UPC_A` | `3.3 ms` | `6.6 ms` | `zxing-wasm` emits 13-digit `0` + UPC-A unless normalized (handled by adapter) |
| `ITF` (ITF-14) | `3.6 ms` | `7.0 ms` | Both pass cleanly (`barWidth: 2` fits inside `640×480` with quiet zone) |
| **Multi-code** (`QR` + `DataMatrix` + `Code128` in one frame) | **`6.5 ms` (all 3 decoded)** | Not supported (1 hit/frame) | `BarcodeDetector` is `[]` on Linux Chromium & absent on iOS Safari |

### Mobile notes (iOS Safari vs Android Chrome)

- **Android Chrome:** Native `BarcodeDetector` handles QR, Data Matrix, Aztec, PDF417, and 1D barcodes with zero JS/WASM bundle download. Keeping `defaultDecoderLoader()` for Android Chrome remains ideal.
- **iOS Safari:** `BarcodeDetector` is unavailable, so cameras fall back to JS decoding. On iOS Safari, `html5-qrcode` is single-symbol per frame and ~2–4× slower per frame on Data Matrix, PDF417, and 1D symbologies. The opt-in `zxing-wasm` adapter unlocks true `multiCode` frames and faster `ZXing-C++` decoding on iOS Safari (check iOS Safari `<video>` + `getUserMedia` on HTTPS and allow `'wasm-unsafe-eval'` if your app sends a CSP). Note: iOS Safari still does not expose `torch` or `zoom` track capabilities regardless of decoder.

## 2.0 Go / No-Go recommendation

- **1.x decision:** **Stay opt-in (do not replace the default `html5-qrcode` fallback in 1.x).** Shipping `zxing_reader.wasm` as the default fallback would more than triple the gzipped decoder payload (`422.9 KiB` vs `115.9 KiB`), require `'wasm-unsafe-eval'` CSP changes on existing apps, and run into `php artisan filament:assets` having no `.wasm` asset publisher.
- **2.0 decision:** **Default non-native fallback (keeping `html5-qrcode` selectable via `CameraDecoder::Html5Qrcode`)**, keeping native `BarcodeDetector` as the primary zero-payload path:
  1. *(Done in 1.6)* The package ships a documented `.wasm` publish path (`vendor:publish --tag=filament-qr-code-wasm`) alongside `filament:assets`,
  2. `2.0` release/upgrade notes explicitly document `script-src 'wasm-unsafe-eval'`, and
  3. *(Done in 1.6)* `zxing-wasm-decoder.js` (including `textMode: 'Plain'` and `UPC_A` normalization) serves as the built-in opt-in adapter.
