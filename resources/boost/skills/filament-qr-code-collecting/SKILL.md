---
name: filament-qr-code-collecting
description: Collect many scanned codes in a Filament v5 form or table action with mmuqiitf/filament-qr-code. Use for QrCollector, QrCollectAction, quantity, CSV import, and maxItems.
---

# Collecting

Read `vendor/mmuqiitf/filament-qr-code/docs/collecting.md`.

- `QrCollector` stores a list on the form. `QrCollectAction` opens the same camera in an action modal and shares `normalizeWith()`, `gs1()`, `itemRules()`, `validateItemUsing()`, `keepInvalid()`, `delayBetweenScans()`, and `maxItems()` (client-only on `QrCollectAction`).
- `->validateItemUsing(?Closure)` runs custom item validation after normalization, `gs1()`, and `itemRules()`. Add `->keepInvalid()` to keep failing live scans flagged in the list while still rejecting on submit and CSV import. Add `->reportAllInvalid()` on `QrCollector` to join all invalid codes into one submit error message.
- `->onItemAccepted(?Closure)` runs on accepted collected items (takes precedence over a host `handleCollectorScan()` method when both exist).
- `->quantity()` switches state to `{code, qty}`. `->maxItems()` caps the list in the browser and on submit.
- `->csv()` imports and exports rows through the same normalizer, GS1 check, and item validation as a scan.
- `->gs1(require: [...])` stores the bracketed label. There is no `fill` on the collector.
- `->multiCode()` collects multiple distinct codes from a single camera frame with per-code cooldowns and one batch announcement.
- `->queueWhenOffline()` queues collector scans that wait for the server (`itemRules()`, `gs1()`, `validateItemUsing()`, or a host `handleCollectorScan()` hook). Queued `handleCollectorScan()` calls are deduplicated in `ScanLedger` automatically; use `ScanReplay::once($scanId, ...)` when sharing custom host scopes. See `docs/offline.md`.
