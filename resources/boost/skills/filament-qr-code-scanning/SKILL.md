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
- `php artisan qr-code:fake-scan {code} --gs1` prints the accept or reject reason without a camera.
- `->queueWhenOffline()` holds scans made while the server cannot be reached and sends them in order later, each with a scan id so a scan sent twice is applied once by the scan ledger. It works on a server-checked `QrScanner`, `QrHardwareScannerListener::make()->gs1()`, `QrCollector` / `QrCollectAction`, and linear or bounded `repeat(n)` server-checked `QrScanSequence` components (sequences with `when()`, `optional()`, `continuous()`, open-ended `repeat()`, or dynamic `repeat(Closure)` block instead). See `docs/offline.md`.
