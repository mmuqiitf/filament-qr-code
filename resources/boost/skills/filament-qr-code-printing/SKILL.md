---
name: filament-qr-code-printing
description: Print QR and barcode label sheets from a Filament v5 table with mmuqiitf/filament-qr-code. Use for PrintLabelsAction, Avery layouts, and GS1 Digital Link labels.
---

# Printing

Read `vendor/mmuqiitf/filament-qr-code/docs/printing.md`.

- `PrintLabelsAction` and `PrintLabelsBulkAction` open an HTML sheet (with a CSP-safe popup-blocked notification fallback). There is no required PDF library.
- `LabelSheet::avery5160()` is the default (plus `avery5163()`, `l7160()`, `thermal4x6()`, `thermal100x150()`, `thermal50x25()`). `digitalLink($elements, $domain)` fills the QR. `barcodeData()` adds a 2D or 1D symbol beside it.
- `Label` supports fluent `qrMargin()`, `qrErrorCorrection()`, `barcodeBarWidth()`, `barcodeHeight()`, `barcodeMargin()`, `showBarcodeText()`, `color()`, and `backgroundColor()`.
- Run `php artisan filament:assets` so the print stylesheet is published.
