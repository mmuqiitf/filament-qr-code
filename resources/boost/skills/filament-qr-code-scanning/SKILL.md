---
name: filament-qr-code-scanning
description: Add a Filament v5 camera scanner, station listener, or scan sequence with mmuqiitf/filament-qr-code. Use for QrScanner, QrHardwareScannerListener, QrScanSequence, GS1 label scans, and offline or rejection behaviour.
---

# Scanning

Read `vendor/mmuqiitf/filament-qr-code/docs/scanning.md` and `docs/components.md`.

- `QrScanner` for one field. `QrHardwareScannerListener` for a gun station. `QrScanSequence` plus `ScanStep` for ordered fields.
- Set `->formats([...])` or `->preset(ScannerPreset::...)` when the symbology is known. `ScannerPreset::Gs1` does not parse labels; call `->gs1()`.
- Live checks (`gs1()`, `rejectWhen()`, `lookup()`, `validateUsing()`) reject a scan before state is written. `scanRules()` runs on submit, not on the live scan.
- `->blockWhenOffline()` rejects new scans while the browser is offline. The default is a banner only.
- `->multiCode()` opts camera surfaces into decoding multiple codes from a single frame (native `BarcodeDetector` or custom `onResults` adapters; `html5-qrcode` falls back to one hit per frame).
- `php artisan qr-code:fake-scan {code} --gs1 --strict` or `--barcode=<type>` prints the accept or reject reason without a camera.
- `->queueWhenOffline()` holds scans made while the server cannot be reached and sends them in order later, each with a scan id so a scan sent twice is applied once by the scan ledger. It works on a server-checked `QrScanner`, `QrHardwareScannerListener::make()->gs1()` or `->lookup()` (with `offlineQueue()` / `queueSubmitGuard()`), `QrCollector` / `QrCollectAction`, and linear, static `optional()`, bounded `repeat(n)`, or open-ended `repeat()` server-checked `QrScanSequence` components (sequences with `when()`, `optional(Closure)`, `repeat(Closure)`, or `continuous()` block instead). Failed-scan drawers expose **Retry all** and **Discard all** when more than one failure is listed. See `docs/offline.md`.
- On `QrHardwareScannerListener`, use `->lookup()` / `->lookupUsing()` / `->checkScan()` for single-call headless lookup, `->fallbackExcludeSearchAndPassword()` to skip `search` and `password` inputs during `fallbackToAnyInput()` matching, or `->fallbackToAnyInput(false)` to disable fallback (planned `2.0` default).
- Pass `strict: true` to `Gs1::parse()` or `->gs1()` to opt into time, ISO code, and AI `req=`/`ex=` pairing checks. Downstream GS1 hooks receive `$gs1` (`ElementString`) directly, and `QrScanner::clearGs1FieldsOnReject()` nulls mapped fields on rejection. For faster non-native `multiCode` decoding, see the opt-in `docs/recipes/zxing-wasm-decoder.md` adapter.
