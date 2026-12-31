# Changelog

All notable changes to `filament-qr-code` will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.7.0] - 2026-12-31

### Added

- Testing helper `Mmuqiitf\FilamentQrCode\Testing\ScanTestHelper` (`1.7-01`) and `BarcodeService::isValid()` (`1.7-05`) for non-throwing symbology checks and cleaner Pest/PHPUnit scan assertions (#157).
- `BarcodeFormat::Pdf417` camera scanning support (`WIDE_FORMATS` decode box) (`1.7-10`) (#157).
- `QrHardwareScannerListener::offlineQueue()` and `queueSubmitGuard()` parity with `QrScanner` and `QrCollector` (`1.7-11`), plus headless server lookup APIs (`lookup()`, `lookupUsing()`, `validateUsing()`, `pipe()`, `onScanned()`, `onRejected()`, `hasLookup()`, `checkScan()`, and single round-trip `#[Exposed] handleLookupScan()` with `ScanReplayRunner` deduplication) (`1.7-06`) (#157, #158).
- `QrCollectAction::delayBetweenScans()` and client-only `maxItems()`, plus replay arguments (`$scanId`, `$queuedAt`) on `handleScan()` (`1.7-12`) (#157).
- Fluent `QrCollector::onItemAccepted()` (`#[Exposed] acceptCollectorItem()`, taking precedence over host `handleCollectorScan()` when both exist) (`1.7-02`) and opt-in `QrCollector::reportAllInvalid()` joining all invalid submit failures into one summary message (`1.7-07`) (#157, #158).
- `QrScanSequence::resetOnEvent($event, keepSticky: false)` and sticky step visual indicator (`sticky_step` translation across all 7 locales) (`1.7-04`) (#157).
- GS1 downstream ergonomics (`1.7-03`): `ScanCheckContext::$gs1`, named/typed `ElementString` injection across `validateUsing()`, `lookupUsing()`, `onScanned()`, and `onRejected()` (passing `null` on invalid GS1 rejections to avoid container resolution errors), per-`(code, strict)` parse caching across `QrScanner` and `StepEvaluator`, and opt-in `QrScanner::clearGs1FieldsOnReject()` / `gs1(clearMappedOnReject:)` (default `false`; distinct from `clearOnReject()`) (#158).
- Opt-in hardening and polish (`1.7-08a–d`): `qr-code:fake-scan --strict`, `QrEntry::caption(string|Closure|null)`, expanded `2.0` `zxing-wasm` migration checklist in `UPGRADE.md`, cache-safe `qr-code.audit.redactor` invokable class-string plus `LogQrCodeScanListener::redactUsing(?Closure)`, `FontPathGuard` with `qr-code.generator.font_base_paths` enforced before `is_file()` in `QrCaptionCompositor`, and deterministic AES-256-CBC + HMAC-SHA256 `logoToken` on signed image URLs with `app.previous_keys` rotation (keeping legacy `logo=` compatibility in `1.x`) (#158).
- Bulk **Retry all** and **Discard all** controls in `offline-queue-status.blade.php` and `queue-ui.js` when more than one failed offline scan is listed (`1.7-13`), preserving FIFO order, single-kick replay, `maxItems` stop handling, reason-aware retry IDs, and per-item `qr-scan-queue-dropped` events (#158).
- Fluent styling setters on `Label` (`qrMargin()`, `qrErrorCorrection()`, `barcodeBarWidth()`, `barcodeHeight()`, `barcodeMargin()`, `showBarcodeText()`, `color()`, `backgroundColor()`), flex-shrink overflow guards in `qr-code.css`, named `route('filamentQrCode.labels')` and `digitalLink($elements, $domain)` in `HasLabelSheet`, and CSP-safe popup-blocked fallback notification (`popup.opener = null`) in `PrintLabelsAction` / `PrintLabelsBulkAction` (`1.7-14`) (#158).
- `qr-code:fake-scan --barcode=<type>` (mutually exclusive with `--gs1`/`--strict`/`--require`), non-fatal `LabelSheetStore` default-cache check in `qr-code:doctor`, and updated `docs/ai.md`, `docs/reference.md`, and `resources/boost/` skills (`1.7-15`) (#158).

### Fixed

- Fixed `StepEvaluator::inspectGs1Standalone()` ignoring `strict: $check->strict` and failing to cache `$lastGs1Elements` in standalone mode, and guarded `StepEvaluator::runPreparedStep()` so stale GS1 state never leaks across steps (#158).
- Preserved `expired: true` flags in `requestCollectorAccept()` and `requestCollectorNotify()`, coerced `passes` to `bool` in `QrCollector::runItemAcceptedCallback()`, ensured `resetOnEvent` defaults reset cleanly in `replaceRenderedOptions()`, guarded `hasStatePath()` in `ScanTestHelper::scanSequenceStep()`, and switched `resetOnEvent` branches to `resetTo(kept, { writeState: false })` (#157).

## [1.6.3] - 2026-12-31

### Fixed

- Fixed a `1.6.1` regression in `QrScanner::scanFile()` (`resources/js/scanner/modal.js`) where returning early on `result?.passes === false` left the scanner modal open with a stopped viewfinder after a rejected file upload, prevented the queued `fi-qr-flash-danger` field flash from playing, and aborted multi-code offline-queued uploads; rejected uploads now break and close the modal when `keepCameraOpen` is `false` (unless paused by `pauseOnReject`), queued uploads continue through all decoded codes and close the modal, and `keepCameraOpen: true` restarts the stopped camera stream and clears `pendingFlash` unless paused or closed mid-request (#155).

## [1.6.2] - 2026-12-30

### Fixed

- Backfilled `v1.6.1` regression tests and fixed residual edge cases found while testing: guarded `currentCameraRun` after `resolveDecoderModule()` (including catch) and `waitForViewfinderLayout()` in `qr-collector.js`, forwarded `kick` through `queueScan()` / `queueIt()` and returned the real `holdForQueue()` result on full queue in `qr-scanner.js` and `qr-hardware-scanner.js`, initialized `finishingDeferredSequence` / `deferredCompletionScanId`, preserved `deferredCompletionScanId` across retries and `:meta` persistence, called `persistSequenceQueueMeta()` in `skipHaltedStep()`, `discardHaltedStep()`, and `settleServerResult()`, exposed `storage` from `createOfflineQueue()` so sequence metadata persists properly, skipped `:meta` keys in `purgeExpiredQueues()`, tightened `DigitalLink::domain()` to reject whitespace/newlines (`[^/?#\s]`), and matched Laravel 12/13 `Js::from()` output in `ViewsOutputTest` (#149).
- Restored accessible keyboard step selection in `QrScanSequence` with a non-nesting `<button type="button" data-qr-part="sequence.step-select">` wrapping only the chip and label (`aria-hidden="true"` on `step-chip.blade.php`, `:aria-current` and `:aria-disabled` on the button, light/dark `:focus-visible` ring), avoiding axe `nested-interactive` violations (#150).
- Preserved fractional `image_route.ttl` minutes via shared `ImageRouteSupport::ttlSeconds()` across `maxAge()`, `BarcodeColumn`, and `QrColumn`, blended RGBA logo alpha on palette QR PNGs and preserved transparent canvases in `QrLogoCompositor::applyGd()`, logged a warning when GD bitmap fallback renders non-ASCII UTF-8 captions, replaced inline `onclick="window.print()"` with `data-fq-print` and a same-origin `/filament-qr-code/labels-print.js` route injected only by `LabelSheetController` (keeping `dompdf` output clean), updated stale `"1D barcode"` / `QrCodeService` / `QrEntry` / `FilamentQrCodePlugin` docblocks, updated `README.md` (`1.5` → `1.6`), `docs/ai.md`, `docs/recipes/generator-page.md`, and `docs/recipes/zxing-wasm-decoder.md` measured bundle sizes and `2.0` decision, and regenerated `docs/api.md` and `llms-full.txt` (#153).

### Performance

- Skipped redundant `BarcodeSymbol::encode()` calls in `BarcodeService::generate()` by adding `BarcodeRenderer::renderSymbol()` (cache miss `2 -> 1`) and storing normalized `$text` alongside raw SVG/PNG bytes in a binary-safe single-entry cache envelope with legacy raw-string fallback (L1/L2 hit `1 -> 0`, preserving `QrRenderCache::L1_LIMIT = 200`) (#151).

### Changed

- Hardened `qr-code:doctor`, bundle budgets, and CI: budgeted `resources/dist/zxing_reader.wasm` (`1024 KiB` raw / `450 KiB` gzip) in `check-bundle-size.mjs`, checked `zxing_reader.wasm` presence and `zxing_wasm_url` scheme / mixed-content warnings in `AssetChecks`, checked `filamentQrCode.labels` and extended config values in `RouteAndConfigChecks`, aligned `phpstan.neon.dist` `phpVersion` to `80400`, included `src/Http/` in `infection.json5` / `mutation.yml` (non-gating `minMsi: 0`), added `permissions: contents: read` to `build-assets.yml`, `phpstan.yml`, `pint.yml`, `run-tests.yml`, and `vitest.yml`, and fixed the stale `P8.4` → `P8.5` comment in `run-tests.yml` (#152).
- Added Firefox and WebKit Playwright projects and a scheduled/`workflow_dispatch` non-blocking `cross-browser-smoke` job (`continue-on-error: true`) in `browser-tests.yml` covering the 7 engine-divergent smoke specs, derived `zxing-wasm.spec.js` origin from `baseURL`, and guarded `navigator.mediaDevices` in `fake-camera.js` (#154).

## [1.6.1] - 2026-12-30

### Fixed

- Hardened security and validation integrity: prefixed spreadsheet formula triggers (`=`, `+`, `-`, `@`, `\t`, `\r`) with `'` on CSV export in PHP (`CollectorCsv`) and JS (`collector/csv.js`), capped CSV imports (`2 MiB` / `10,000` rows), deferred `URL.revokeObjectURL()` on export, failed `CollectorItemRules` and `DistinctCodes` on malformed non-scalar items instead of silently returning, anchored `ScanReplayContext::UuidPattern` and `CollectorQuantity` with `\z`, sanitized `BarcodeService::download()` / `stream()` filenames, guarded `LogoPathGuard::basePaths()` outside a booted Laravel container, tightened `QrCaptionCompositor` / `QrRenderOptions` to `is_file()` without stream wrappers, changed image-route colour regex from `#*` to `#?`, added `Content-Security-Policy: default-src 'none'; sandbox` for SVG image responses, added `Cache-Control: private, no-store` / `X-Content-Type-Options: nosniff` / `Referrer-Policy: no-referrer` to `LabelSheetController` with lowercase `[a-z0-9]+` token routing, added availability/authorization guards across `#[Exposed]` entry points, and bounded `SequenceRepeatTransitions::removeCode()` indices (#148).
- Fixed offline queue and idempotent replay correctness: rethrew `ScanReplayInFlightException` in `ScanCheckPipeline`, released `CacheScanLedger` locks in `finally`, returned `'expired' => true` from `ScanReplayRunner`, `CollectorHookReplayWindow`, and `HasCollectorChecks` (mapped in `replayer.js` for reason-aware retry IDs), treated `false` returns from `handleCollectorScan()` as rejections, included the record token in `QrHardwareScannerListener` offline queue keys, skipped GS1 sibling refill on `reset: true` replays, guarded `Gs1::parse()` against `InvalidGs1Exception` on replay paths, threaded `deferCompletion` through `handleFrameScans()`, counted multi-code entries accurately in `repeatLocalCount()`, guarded and retried `finishDeferredSequence()`, persisted `skippedOptionalSteps` and `deferredCompletionPending`, fixed live `401`/`403`/`419` pause handling in `QrScanner` and `QrHardwareScannerListener` (plus `qr-scan-replayed` on GS1 replay), preserved auth pauses on new scans, reset counters in `detachQueue()`, enforced `navigator.onLine` and cleared `queuedKick` in `replayer.js`, fixed mixed `warn`/`block` guard messages and `confirmedCloseOnce` timing in `submit-guard.js`, wrapped `removeFailed()` in `try/catch`, and suppressed collector held announcements after a `419` pause (#148).
- Fixed camera, sequence, and hardware scanner edge cases: preserved `cameraRun` across stop/load awaits in `QrScanner`, `QrCollector`, and `QrScanSequence`, cleared `rejectedFrameCodes` on stop, treated open-ended `repeat: null` properly in `isFilled()`, marked `SequenceSetRule` `$implicit = true`, checked `isRequiredStep()` in `SequenceEngine::missingKeys()`, applied `normalizeStepCode()` and duplicate checks in `SequenceStepRule`, normalized with the target step's normalizer in `landPastOptionalSteps()`, allowed forward skip on `optional()->repeat()`, normalized `finishCode`, filtered blank/boolean repeat entries, registered `ScanChecksRule` in `QrScanner::rejectWhen()`, included `onStepAccepted()` / `onStepRejected()` / `when()` in `hasServerSequenceWork()`, improved `input-router.js` origin tracking and busy open-modal holding, tightened `qr-hardware-scanner.js` writable/bare-input/empty-next handling and router `emitUnrouted` ownership, fixed `zxing-wasm-decoder.js` `object-fit: cover` cropping and enforced `textMode: 'Plain'`, added `finally` camera probe cleanup and `['qr_code']` default in `native-decoder.js`, guarded modal close without `serverCheck`, cancelled announcer timers and bumped ticket on plain `announce()`, caught rejected `ctx.resume()` audio promises, and forced reflow to restart CSS flash animations (#148).
- Fixed `qr-code:doctor`, GS1, printing, rendering, Blade, CSS, and stub bugs: failed/warned on unreachable scan ledger stores instead of printing `[PASS]`, parsed URL host strictly in `EnvironmentChecks::secureContext()`, rejected `60,0` throttle intervals, checked all four dist bundles in `AssetChecks::distFreshness()`, validated `zxing_wasm_url` scheme, updated `--2.0` checks to fail missing `logo_base_paths` directories and off `image_route.strict_colors`, rejected `?`/`#` in `DigitalLink::domain()` and non-`digitalLinkAttribute` query AIs in `DigitalLink::parse()`, made `Label::barcode()` case-insensitive, added Imagick-to-GD fallback and allocation guards in `BarcodeRenderer::png()`, removed double `Gs1::parse()` in `BarcodeSymbol`, clamped `QrCodeService::withText()` font size and `logo()` size, fixed `threeAcross()` print CSS (`grid-auto-rows`, `overflow: hidden`, `break-inside: avoid`), added `prefers-reduced-motion` for `.filament-qr-laser` and `:focus-visible`/`cursor: pointer` on pending remove buttons, teleported `QrColumn`'s preview modal with `<button>` trigger, inner `@click.outside`, `x-trap.noscroll`, and accessible close label, replaced `sr-only` with `fi-qr-sr-only` and escaped Alpine translation strings with `@js(__('...'))` in sequence views, skipped blank values in captured count, fixed `stubs/qr-scan-field.stub` (`->mode(ScanMode::Continuous)`), and synced stale comments in `config/qr-code.php`, `OfflineMode`, and `offline-queue-status.blade.php` (#148).

## [1.6.0] - 2026-12-26

### Added

- Opt-in self-hosted `zxing-wasm` camera decoder path: publish `vendor/filament-qr-code/zxing_reader.wasm` via `php artisan vendor:publish --tag=filament-qr-code-wasm`, select `camera.decoder = 'zxing-wasm'` or `->decoder(CameraDecoder::ZxingWasm)`, and optionally override the URL with `camera.zxing_wasm_url` or `->wasmUrl(...)`. `html5-qrcode` remains the default fallback (`auto`), and `qr-code:doctor` verifies publishing and reminds about `'wasm-unsafe-eval'` in `script-src` CSP (#140).
- Offline queue support for static `optional()` and open-ended `repeat()` steps on server-checked `QrScanSequence` components, including an inline **Skip** action for empty static `optional()` steps in queue mode (#141). Conditional (`when()`), `optional(Closure)`, `repeat(Closure)`, and `continuous()` sequences remain `OfflineMode::Block`.
- Livewire-action submit guard for non-form actions: declarative `[data-qr-guard-submit]` interception plus `window.FilamentQrCode.submitGuard.canSubmit(scope)` and `guardActions({ actions, scope })` (Livewire v4 `interceptAction`), along with reason-aware retry IDs that preserve the original `scanId` for `error`, `ledger_unavailable`, and `expired` retries and mint a new `scanId` only for confirmed `rejected` scans (#142).
- Thermal shipping/barcode roll presets on `LabelSheet`: `thermal4x6()` (101.6 × 152.4 mm), `thermal100x150()` (100 × 150 mm), and `thermal50x25()` (50 × 25 mm) (#146).
- Opt-in `qr-code:doctor --2.0` strict mode covering every item in `UPGRADE.md` (*Preparing for 2.0*): fails on unhardened `hardware_scanner.fallback_to_any_input`, `generator.logo_base_paths`, and `image_route.ttl`/`throttle` and prints migration notes for `zxing-wasm`, `QrCollector`, and `Support\QrZipArchive` (#146).
- Minimal ESLint flat config (`eslint.config.js`, wired into `vitest.yml`) (#143) and zero-dependency raw + gzip bundle-size budget check (`.github/scripts/check-bundle-size.mjs`, `npm run check:size`, wired into `build-assets.yml`) (#145).

### Changed

- Raised minimum requirements to PHP `^8.4`, Filament `^5.12.1`, and `tecnickcom/tc-lib-barcode` `^2.18` (dropping PHP `8.3` from the matrix, replacing deprecated `#[ExposedLivewireMethod]` with `#[Exposed]` and icon strings with `Heroicon`), formatted JS/CSS with Prettier, and rebuilt `resources/dist/*` with `vite 8.4.6` (#139).
- Internal: modularized oversized JS modules under feature directories (`resources/js/{camera,collector,hardware,offline,scanner,sequence,tests}/`) with zero public behavior change (#143).
- Internal: modularized the largest and highest-churn PHP modules with zero public API breaks — `HasSequenceSteps` (`HasSequenceConfig`, `HasSequenceActions`), `SequenceEngine` (`SequenceCompletion`, `SequenceRepeatTransitions`, `SequenceFrameMatcher`), `QrCollector` (`CollectorCsv`), `HasCameraScanning` (`HasOfflineQueue`), `InteractsWithScans` (`HasScanChecks`), shared `ScanReplayRunner` across scanner/sequence/listener replay surfaces, and `QrCodeDoctorCommand` (`src/Console/Doctor/`) — with updated `mutation.yml` shards (#144).
- Verified vendored `resources/gs1/gs1-syntax-dictionary.txt` (`2026-01-27`) matches the latest official `gs1/gs1-syntax-dictionary` release.

### Deprecated

- `Support\QrZipArchive::fromFiles()` (`@internal`, `@deprecated`) now emits a runtime `E_USER_DEPRECATED` notice pointing to `Rendering\QrZipArchiver::pack()` ahead of removal in `2.0` (#146).

## [1.5.2] - 2026-12-25

### Fixed

- Re-released the `QrScanSequence` `preserveStepFocus()` fix from `1.5.1` on a fresh tag so Packagist indexes the merged commit cleanly (after Packagist cached the initial `v1.5.1` tag on `6d6e137`).

## [1.5.1] - 2026-12-25

### Fixed

- `QrScanSequence` `preserveStepFocus()` now falls back to focusing the sequence root (`[data-qr-sequence]`) whenever the active target step has no `<input>` (such as advancing offline from a pending input step into a `repeat()` step or halting on a `repeat()` step), preventing focus from dropping to `document.body` and leaking the next wedge burst to another scanner or collector on the page.

## [1.5.0] - 2026-12-25

### Added

- `QrCollector` and `QrCollectAction` validation parity: shared `HasCollectorChecks` trait with `validateItemUsing(?Closure $callback)` and opt-in `keepInvalid(bool|Closure $condition = true)` (defaults to `false` until `2.0`), plus `normalizeWith()`, `gs1()`, and `itemRules()` parity on `QrCollectAction` routed through the single `$wire` funnel.
- Offline queue support for bounded `repeat(int $n)` steps in `QrScanSequence`: queues item scans with local `k / n` progress and pending chips, supports `finishWith()` / **Done** on `RepeatComplete::Wait`, defers completion/`autoSubmit()` until queue drain, and halts at the head on failing items for Retry, Rescan/Edit, Skip, or Discard. Conditional (`when()`), `optional()`, `continuous()`, open-ended `repeat()`, and dynamic `repeat(Closure)` sequences remain `OfflineMode::Block`.
- Opt-in `zxing-wasm` camera decoder adapter (`resources/js/zxing-wasm-decoder.js`) with `textMode: 'Plain'` (preserving GS1 `\x1D`), 12-digit UPC-A normalization, `qrbox` cropping, `multiCode` support, Vite `.wasm?url` self-hosting recipe, CSP `'wasm-unsafe-eval'` notes, headless Chromium benchmark, and 2.0 go/no-go evaluation (`docs/recipes/zxing-wasm-decoder.md`). `html5-qrcode` remains the default fallback in `1.x`.
- Station Listener `fallbackExcludeSearchAndPassword()` (config `hardware_scanner.fallback_exclude_search_and_password`, default `false`) to skip `search` and `password` inputs during `fallbackToAnyInput()` matching.
- Opt-in strict GS1 syntax linters (`strict: true` on `Gs1::parse()`, `Gs1::build()`, `DigitalLink::parse()`, and `->gs1()` across scanner, listener, collector, collect action, sequence, and step): enforces time linters (`hh`, `mi`, `ss`, `hhmi`), ISO codes (`iso3166`, `iso3166999`, `iso3166alpha2`, `iso4217`, `iso5218`), and AI `req=`/`ex=` pairing rules from the vendored GS1 Barcode Syntax Dictionary while keeping default `strict: false` non-breaking. Adds `InvalidGs1Exception` constants (`TIME`, `ISO_CODE`, `MISSING_REQUIRED_AI`, `EXCLUSIVE_AI`) and translated `gs1_invalid_time`, `gs1_invalid_iso_code`, `gs1_missing_required_ai`, and `gs1_exclusive_ai` strings across all 7 locales.
- 2.0 readiness: `qr-code:doctor` now notes planned `2.0` defaults for `hardware_scanner.fallback_to_any_input`, `generator.logo_base_paths`, and `image_route.ttl`/`throttle` (and warns when only one of `ttl` or `throttle` is unset). Marked the `@internal` backwards-compatibility shim `Support\QrZipArchive` as `@deprecated` in favor of `Rendering\QrZipArchiver::pack()`.

### Changed

- Moved `Rendering\QrRenderCache` state into a container-bound singleton with `qr-code.generator.cache_store` config fallback, O(1) FIFO L1 eviction on L2 hits, atomic version bumps, zero/negative TTL guarding, per-container `WeakMap` fallback, and lazy Octane memory flushes (`RequestReceived`, `TaskReceived`, `TickReceived`). Public `1.x` static cache helpers remain unchanged.
- `handleCollectorScan($code, $scanId, $queuedAt)` on `QrCollector` and `QrCollectAction` is now automatically deduplicated in `ScanLedger` via `ScanReplayGuard`: retrying a lost hook response past `max_age_minutes` returns `duplicate: true` without re-running the hook (firing `ScanReplayDeduplicated`), while unseen stale scans still reject with `scan_replay_expired`.
- Rebuilt `resources/dist/*` with `vite 8.4.4`.
- Included `docs/offline.md` in `llms-full.txt` and added the 1.3.2–1.4.x public offline-queue and preset symbols to `docs/api.md`.

### Fixed

- Station Listener `fallbackToAnyInput()` now skips `[data-qr-ignore]` inputs and containers and preserves pre-burst `origin.value` so focused fallback writes are not wiped by `restoreOrigin()`.
- Station Listener `advanceToNextEmpty()` now scopes lookups to `currentInput.closest('form')` and skips `[data-qr-ignore]` inputs instead of jumping across sibling forms.
- Hardened `QrCollectAction` authorization checks, offline queue head-skip/follow-up drain, and modal close-guard deduplication.
- `QrScanSequence::normalizeStepValue()` now maps element-wise over `repeat()` step arrays instead of passing the array directly to `normalizeStepUsing()` closures.
- `SequenceStepRule` now skips inactive `when()` steps and applies step normalization instead of only `trim()`.
- `DigitalLink::parse()` now rejects duplicate AIs inside the URL path itself with `InvalidGs1Exception::DUPLICATE_AI`.
- Stopped emitting a duplicate `qr-hardware-scanned` event when a Station Listener hands a burst off to a server-checked `QrScanner`.
- Prevented `QrScanner::normalizeUsing()` from invoking the normalizer twice on accepted live and typed GS1 scans.
- `QrScanSequence::focusCurrentStepInput()` now matches `[data-qr-step]` via `getAttribute()` instead of unescaped CSS selector interpolation.
- Hardened `qr-sequence.js` `applyPendingOptions()` against options arriving mid-apply and guarded `loadCameras()`, `retryCamera()`, and `startScanner()` with `cameraRun` across async decoder/device loads.
- `QrColumn::getModalExtension()` now returns `'png'` when a logo forces PNG rasterization.
- `QrCodeService::withText()` now preserves a prior `font()` path when `$fontPath` is omitted (`null`).
- `QrCaptionCompositor::withImagick()` now normalizes bare/short hex colors via `HexColor::normalize()` instead of silently degrading to GD bitmap fonts.
- `QrCodeService::download()` and `stream()` (covering `DownloadQrAction`) now sanitize slashes and control characters in filenames, falling back to `qrcode` when empty.
- `QrImageController` now accepts lowercase `ec` levels (`l`/`m`/`q`/`h`) and returns `422` instead of `500` on `BaconQrCode\Exception\WriterException`.
- `zxing-wasm-decoder.js` now clears a rejected `ensurePrepared()` promise so transient `.wasm` fetch failures can be retried.

## [1.4.3] - 2026-12-17

### Fixed

- `QrScanSequence` offline queue focus & halted editing: kept focus anchored to the cached `sequenceRoot` element across pending `<template x-if>` step unmounts and halted Retry/Skip/Discard actions so subsequent keyboard-wedge bursts never drop to `document.body` or jump to an earlier scanner/collector on the same page; restored the editable replacement `<input>` instead of the `"Waiting to send"` badge on halted steps with direct Enter submission; and cleared unconfirmed in-progress input values before `queueStepScan()` or `replaceHaltedScan()` enqueues a step.

## [1.4.2] - 2026-12-17

### Added

- Offline queue and idempotent replay for statically linear, server-checked `QrScanSequence` components (`queueWhenOffline()` / `offline(OfflineMode::Queue)` / `qr-code.scan.offline = 'queue'`): queues per-step scans and multi-code frame scans while offline or on transport failures, shows pending badges/chips and halts at the queue head on a rejected/failing step with **Retry**, **Skip**, **Discard**, or direct rescan/edit recovery, defers completion/`autoSubmit()` until queue drain (completing via `completeQueuedSequence` when trailing steps are skipped after deferral), injects `$scanId`/`$replay` into sequence step and completion hooks and attaches `?ScanReplayContext $replay` to `ScanSequenceCompleted`, and adds `queue_skip`, `queue_skip_aria`, `queue_halted`, and `queue_announce_halted` translations across all 7 locales. Non-linear server sequences (`when()`, `optional()`, `repeat()`, `continuous()`) continue to block in queue mode, and client-only sequences fall back to `banner`.

### Changed

- Updated bundled `html5-qrcode` dependency from `2.3.8` to `2.3.9` and rebuilt package assets (`resources/dist/*`).

## [1.4.1] - 2026-12-16

### Added

- Multi-code per frame (`->multiCode()`, config `qr-code.camera.multi_code`, default `false`): opt-in decoding of multiple barcodes/QR codes from a single camera frame on native `BarcodeDetector` and custom multi-hit `setDecoder()` adapters (`html5-qrcode` falls back to one hit per frame). `QrCollector` / `QrCollectAction` process all new frame hits with per-code cooldowns and a single batched beep and announcement (`announce_batch_added` across all 7 locales); `QrScanner` supports multi-code frames in `ScanMode::Continuous`; `QrScanSequence` batches frame hits through `handleFrameScans` and matches the current step first so out-of-order labels on one package fill multiple steps cleanly.

### Changed

- Native `BarcodeDetector` now selects the detection with the largest bounding-box area when `multiCode` is disabled, instead of taking whichever code the browser returns first.
- Internal: consolidated server/client scan settlement (`QrScanSequence`), queued/item-rule dispatch (`QrCollector`), GS1 result application (`QrHardwareScanner`), and shared image-route guards/headers (`ImageRouteSupport`); removed unused internal/undocumented methods (`QrCodeService::hexToRgb()`, `HasQrRendering::renderQrDataUri()`, `AiRule::rejectReason()`, and dead JS `scannerFormatsConfig()` helpers) and redundant tests.

### Fixed

- `QrScanSequence`: added a camera cooldown (`1500 ms` by default) so holding a label in view no longer fills multiple consecutive steps at once; repeating GS1 steps now compare against the normalized bracketed form to catch raw/FNC1 duplicates.
- `QrCollector` / `QrCollectAction`: stopped dropping rapid hardware-wedge bursts during the camera `delayBetweenScansMs` window (with router `accept`/`hold` replay during async checks), throttled repeated single-code camera rejections and `announceUsing()` server calls per frame, merged CSV imports with concurrent live scans instead of overwriting them, and switched server CSV parsing to `fgetcsv()` so quoted multiline cells re-import cleanly.
- Native `BarcodeDetector`: stops camera tracks and removes the video element if `video.play()` rejects during startup.

## [1.4.0] - 2026-12-09

### Opt-in offline queue and idempotent replay

- `queueWhenOffline()` holds scans made while the server cannot be reached in the browser and sends them in order once it can, on a server-checked `QrScanner`, the GS1 station listener, `QrCollector` and `QrCollectAction`. Each scan carries an id, and the server's scan ledger (`Contracts\ScanLedger`, cache-backed, no migration) applies a scan sent twice only once. The queue UI shows a status line, a failed list with Retry and Discard, and a submit guard. `qr-code:doctor` checks the ledger store and the queue TTLs. Scan sequences do not queue yet: queue mode blocks them. It is opt-in: the default `qr-code.scan.offline` is still `banner`.
- Overview, config and doctor checks: [Offline queue and idempotent replay](https://github.com/mmuqiitf/filament-qr-code/blob/v1.4.0/docs/offline.md). Known caveats: [docs/offline.md#known-caveats](https://github.com/mmuqiitf/filament-qr-code/blob/v1.4.0/docs/offline.md#known-caveats). Upgrade notes: [From 1.3.3 to 1.4.0](https://github.com/mmuqiitf/filament-qr-code/blob/v1.4.0/UPGRADE.md#from-133-to-140). Run `php artisan filament:assets` after upgrading.

### Added

- `qr-code:doctor` warns when the browser queue TTL (`qr-code.scan.queue.ttl_minutes`) is not below the server replay window (`ledger.max_age_minutes`) or the ledger TTL (`ledger.ttl_minutes`): the browser could still hold a scan that the server rejects as expired, even one whose collector hook already ran, or that the ledger has forgotten. `[INFO]` instead of `[WARN]` when `scan.offline` is not `queue`.
- Scan ids: `handleScan()` and the station listener's `handleGs1Scan()` take optional `scanId` and `queuedAt` arguments. A scan id the server already processed is not applied twice, even after the replay window: it returns the recorded outcome with `duplicate: true`, restores the field state, and skips `onScanned()`, `onRejected()`, the events and the audit log. A queued scan that was never applied and is past the window is rejected without changing the field. A retry after a callback threw is processed for real.
- `Contracts\ScanLedger` with a cache-backed default (`CacheScanLedger`, no migration), `ScanReplayContext` (the new `$replay` property on `ScanAccepted` and `ScanRejected`, and `scan_id` / `queued_at` / `replayed` in the `QrCodeScanned` context), the `ScanReplayDeduplicated` event, and `ScanReplay::once()` for exactly-once host side effects. `once()` throws `ScanReplayInFlightException` when another request still holds the id.
- `qr-code.scan.queue.ledger.*` config, the `scan_replay_expired` message in every language, and `qr-code:doctor` checks for the ledger store and replay window.
- Offline queue for `QrCollector` and `QrCollectAction`: `queueWhenOffline()` holds scans that wait for the server (item rules, `gs1()` or a host `handleCollectorScan()` hook) and replays them in order. Held scans show as warning "Waiting to send" rows (with a count per code in quantity mode), and the header adds a waiting count so the saved-item badge does not read as empty. They join the list when the check passes and the hook answers. `checkCollectorItem()` takes optional `scanId` / `queuedAt` (a stale queued scan is rejected), and the hook gets the scan id as a second argument (`handleCollectorScan($code, $scanId)`) for `ScanReplay::once()`; a lost hook answer is retried under the same id without re-checking the item. Duplicates and `maxItems()` count waiting scans when scanned and are checked again on replay; a replayed rejection goes to the failed list. The field state is written locally while scans wait and committed once the queue is empty. The collect action modal guards closing (Done, close button, Escape, click outside) like the submit guard, with new `queue_close_blocked` / `queue_close_warn` messages in every language. A collector with nothing to check falls back to the banner instead of blocking.
- Offline queue keys (`QrScanner`, `QrCollector` and `QrCollectAction`) include the record id when the page or action row has one, so scans held while editing record A are not replayed into record B. A live collector scan is stored before its first request, so closing the collect-action modal mid-request keeps the scan instead of dropping it. A lost final list commit is retried with a backoff, and again on `online`, page show and Retry, without running the hook again. A hidden collect-action modal does not replay until it opens: not from a retry timer, and not for scans stored before the page loaded.
- Offline queue: the host `handleCollectorScan()` hook is not run for a collector or collect-action scan queued longer ago than `qr-code.scan.queue.ledger.max_age_minutes`. The browser sends the queue time as a third argument, and the server checks it before the hook and answers `scan_replay_expired`, so the scan goes to the Failed list. Before, only collectors with item rules or `gs1()` rejected stale scans.
- Offline queue UI: one quiet text line under the field, with a coloured state dot (waiting to send with a count, sending N of M, all sent, or sent when some were refused, offline, paused). A single field shows a small "Held, will send automatically" hint. A scan the server refuses when it is replayed goes behind a red "Failed" link that opens a list with Retry and Discard, instead of a beep or a pause, and is announced once in the live region. A 419 or 401/403 shows one line with a Reload page or Retry link; the scans are kept. Held and failed scans are announced, the controls are keyboard-reachable and labelled per scan, and the colours follow Filament light and dark. The form-submit guard blocks (default), warns about, or ignores a submit while scans are pending: `queueSubmitGuard()`, `offlineQueue(submitGuard: QueueSubmitGuard::Warn)` and `qr-code.scan.queue.submit_guard`. New `QueueSubmitGuard` enum, `queue_*` messages in every language, and the `queue*` parts. The scanner root carries `data-qr-queue-pending` while scans wait. A failed scan is kept in browser storage (50 at most) until retried or discarded; discarding fires `qr-scan-queue-dropped` with `reason: 'discarded'`, and a scan that expires while waiting moves to the failed list instead of vanishing.
- Offline queue: `queueWhenOffline()`, `offlineQueue(maxItems, ttlMinutes)` and `OfflineMode::Queue` on `QrScanner` (other camera surfaces block instead), and `queueWhenOffline()` on the GS1 station listener. Scans made while the server cannot be reached, or lost on the way (network error, timeout, 5xx), are held in the browser as pending and sent in order, one at a time, each with its scan id. They are kept in `localStorage` per tab under a user- and field-scoped HMAC key, and survive a reload. Web Locks keep one replayer per queue. Defaults: 200 scans, 12 hours; a full queue rejects the new scan. New browser events `qr-scan-queued`, `qr-scan-replayed`, `qr-scan-queue-dropped` and `qr-scan-queue-paused`. New `qr-code.scan.queue.{max_items,ttl_minutes,storage}` config and the `offline_queue_full` and `scan_ledger_unavailable` messages in every language.

### Changed

- A scan sent with an id to a ledger store without lock support gets a final `ledger_unavailable: true` answer (`ScanLedgerUnavailableException`, a `RuntimeException`) instead of an exception. A `ScanReplayInFlightException` thrown from `onScanned()` restores the field and answers `in_flight: true` instead of a rejection.
- `qr-code:doctor`: `queue` is a valid `qr-code.scan.offline`. A ledger store without lock support warns, and fails when `scan.offline` is `queue`. The `array`/`null` ledger store is a warning only when `scan.offline` is `queue`, otherwise a note, because per-field `queueWhenOffline()` cannot be seen from the command line.
- Server-checked scan requests now tell a failed request (network, 419, 5xx) apart from a decided rejection in the browser. Outside queue mode the visible behavior is unchanged.

## [1.3.3] - 2026-11-30

### Added

- `qr-code:doctor` warns when `qr-code.scan.offline` is not `banner`, `block`, or `off`.

### Changed

- Internal: extracted pure `StepEvaluator` and `SequenceEngine` (`src/Support/`) from `HasSequenceSteps` with no Filament or Livewire dependency, while keeping the public API, payloads, and events unchanged.
- Internal: scoped package asset registration to the Laravel application container instead of a process-static flag, removing `FilamentQrCodeServiceProvider::resetAssetsRegistration()`.
- CI: enabled `pest --parallel`. Pull requests run six PHP jobs, including one PHP 8.4 / Laravel 13 `pcov` coverage job. Pushes to `main` keep the full matrix, the GD-only job, and a standalone coverage job. Coverage writes a summary to the GitHub job summary.

### Fixed

- Playwright print-label smoke no longer 404s. `artisan serve` was dropping `FILAMENT_QR_CODE_SMOKE`, so the print token stayed in the per-request array cache.
- `QrScanner` image upload (`scanFile()`) now waits for any in-flight camera start to settle and discards a wedged decoder instance when `stop()` fails mid-startup, preventing `Cannot start file scan - ongoing camera scan` races when picking an image right after opening the scanner modal.
- Pressing `Escape` inside an open `QrScanner` modal now intercepts in the `window` capture phase so it closes only the scanner without also closing a parent Filament action modal or slide-over.

## [1.3.2] - 2026-11-27

### Scanner presets & scan region

### Added

- UI translations for German, French, Spanish, Dutch, and Malay (`de`, `fr`, `es`, `nl`, `ms`), with the same keys and placeholders as English.
- [Components](docs/components.md) maps each surface to its guide and screenshot. Boost skills `filament-qr-code-scanning`, `filament-qr-code-collecting`, `filament-qr-code-generating`, and `filament-qr-code-printing` sit beside the umbrella skill.
- Weekly Infection report (`.github/workflows/mutation.yml`). It does not gate pull requests. The workbench `product-edit` page shows a live barcode of the SKU being typed.
- `qr-code:fake-scan {code} {--gs1} {--require=*}` prints the same accept or reject reason a GS1 scan would show, without a camera.
- Camera surfaces keep the latest rejection reasons (`data-qr-part="scanner.reasons"`) and show an offline banner. `->offline(OfflineMode::Block)` or `->blockWhenOffline()` rejects new scans until the browser is online. `qr-code.scan.offline` defaults to `banner` (`block` or `off` are the other modes).
- Scanner presets and scan region across every camera surface (`QrScanner`, `QrCollector`, `QrScanSequence`, `QrCollectAction`): `->preset(ScannerPreset::...)` (`Retail`, `Warehouse`, `Inventory`, `Ticketing`, `Gs1`) bundles camera defaults (`formats`, `fps`, `scanRegion`, `preferRearCamera`, `cameraControls`), and `->scanRegion(width, height)` sets explicit viewfinder ratios (`<= 1.0`) or pixel maxima (`> 1`) with matching reticle sizing and `qr-code.camera.preset` / `qr-code.camera.scan_region` config defaults. A preset replaces those camera config keys; explicit setters always override it regardless of call order. A re-render that drops `scanRegion` clears the previous box. `qr-code:doctor` warns when `camera.scan_region` cannot be used. `ScannerPreset::Gs1` tunes the camera only; `->gs1()` still parses labels.

## [1.3.1] - 2026-11-26

### Dark mode & collector quantity/CSV

### Added

- Batch collector quantity, CSV import/export, and item cap (`QrCollector`): opt-in `->quantity()` tracks `array{code: string, qty: int}` items so rescans increment counts instead of rejecting duplicates and operators can edit quantities inline (off by default, keeping plain `list<string>` state); `->maxItems(?int $max)` caps collected items in both the browser and submit-time validation; `->csvImport()`, `->csvExport()`, and `->csv()` add CSV upload/download respecting `normalizeWith()`, `gs1()`, `itemRules()`, and `maxItems()` with a per-row rejection report.

### Fixed

- Dark mode: Start, Pause and Stop on the collector, sequence and collect-action modal use Filament's `<x-filament::button>`, so their contrast follows the panel palette. Unpaired hover and placeholder colors, idle status dots, focus rings and the QR column close control gain `dark:` variants. QR and barcode images keep a light quiet-zone pad (`fi-qr-quiet-zone`) so they stay scannable on a dark panel. Print sheets stay light; the on-screen print toolbar follows `prefers-color-scheme`. The sequence title is a styled paragraph instead of an `h4`, which skipped a heading level on Filament pages.

## [1.3.0] - 2026-11-25

### Print & GS1 Digital Link

- Label printing: `PrintLabelsAction` and `PrintLabelsBulkAction` open a printable HTML grid of per-record labels (QR and/or barcode) in a new tab. Sheets include Avery 5160, 5163, L7160 and a flowing three-across layout, or a custom `LabelSheet::make()`. A label can encode a GS1 Digital Link QR and a 2D barcode (Data Matrix, GS1 DataMatrix, PDF417) side by side. There is no required PDF library; the same HTML can be rasterized as PNG and passed to dompdf. See [Label printing](docs/printing.md) and the [PDF recipe](docs/recipes/print-pdf.md).
- GS1 Digital Link: `DigitalLink::parse()` and `DigitalLink::build()` read and write uncompressed Digital Link URIs (path and query) into the same `ElementString` model as `Gs1::parse()`. `Gs1::parse()` accepts an http(s) Digital Link URI, so `QrScanner::gs1()` and `QrHardwareScannerListener::gs1()` store the bracketed string and fill mapped fields from a Digital Link scan. `QrCodeService::digitalLink()` (and the facade) encodes a URI as a QR. The default domain is `qr-code.gs1.digital_link.domain` (`https://id.gs1.org`), overridable per call. Primary keys and qualifier order come from the Syntax Dictionary (`dlpkey`); remaining data attributes go in a stable query string. A short GTIN is padded to 14 digits; check digits and dates are enforced like `Gs1::parse()`. URI compression and a resolver are not included. See [GS1 Digital Link](docs/gs1.md#digital-link).

### Added

- 2D barcode generation: `BarcodeType::DataMatrix`, `Gs1DataMatrix`, `Pdf417` and `Pdf417Compact` (`type('datamatrix')`, `type('gs1-datamatrix')`, `type('pdf417')`, `type('pdf417-compact')`) on `BarcodeDisplay`, `BarcodeEntry`, `BarcodeColumn` and `BarcodeService`. Data Matrix modules are square; `height()` is ignored and the size comes from `barWidth()` (the module size) plus the type's quiet zone on all four sides (1 module for Data Matrix, 2 for PDF417). PDF417 rows are 3 modules tall (ISO 15438). Human-readable text is off by default for 2D types (`->showText()` turns it on). GS1 DataMatrix accepts the same bracketed, raw and AIM-prefixed (`]d2`) element strings as GS1-128, has no 48-character cap, and prints the bracketed form as its text. Invalid values still throw `InvalidBarcodeException` from the service and show the same inline component error. See [Barcodes](docs/barcodes.md) and [UPGRADE](UPGRADE.md).
- `QrCollector::gs1(require: [...])` and `ScanStep::gs1(fill:, require:, keepMissing:)` (with `QrScanSequence::gs1()` as a default for steps that do not set their own) read collected codes and sequence steps as GS1 labels, matching the 1.2 scanner helpers: the stored value is the normalized bracketed string, an invalid or incomplete label is rejected before any state is written, with the same translated reason, and sequence `fill` maps AIs onto sibling fields. The collector has no `fill` — each item is a GS1 string in the list. `itemRules` and later step checks see the bracketed string. `QrCollectAction` does not run `gs1()`, just as it does not run `itemRules()`. See [Scanning GS1 labels](docs/gs1.md#scanning-gs1-labels).
- CI tests PHP 8.6 on Laravel 13. `composer.json` already allows `php: ^8.2`. PHP 8.6 jobs use `--ignore-platform-req=php+`, like PHP 8.5, until dependencies declare 8.6 support. Laravel 12 is omitted from the PHP 8.6 matrix: it still uses deprecated `spl_object_hash()` and an `ArraySessionHandler` without `create_sid()`, which PHP 8.6 promotes to an error.
- `BarcodeColumn::embedded()` opts a column out of the signed `filamentQrCode.barcode` route and embeds a data URI, matching `BarcodeDisplay` and `BarcodeEntry`. The signed URL stays the default. This is not Filament's `Column::inline()` layout flag (`fi-inline`). Signing still falls back to a data URI when the route cannot be signed.
- `QrCollector::normalizeWith()` uses the same presets as the scanner and sequence (`trim`, `uppercase`, `stripPrefix`). They run in the browser before duplicate detection and again on the server before `itemRules()`. A collector with no presets sends no `normalize` payload.

### Fixed

- Primary actions (camera Retry, scanner and sequence Resume, sequence Done, and the QR column Download link) use Filament's `<x-filament::button>`, so the label contrast follows the panel palette. White text on `bg-primary-600` failed WCAG AA with Filament's default amber primary. The current-step number chip uses the same tinted primary pair as the collector badge (`bg-primary-100 text-primary-700`, and in dark mode `primary-950` / `primary-300`) instead of a solid `bg-primary-600 text-white` disc.

## [1.2.0] - 2026-11-24

### Fixed

- `QrScanSequence`: a `repeat()` count that reads live state (a quantity input) is checked again on the Done button and on submit, not only on each scan, so the server agrees with the browser's `k / n` when the quantity changes mid-sequence. Submit fails a counted step with fewer codes than the live count ("Scan at least n code(s)") or more ("This step has more than n code(s)", new key `repeat_too_many`), and `getMissingSequenceKeys()` / `isSequenceComplete()` list a step that is short. When the count drops to the codes already scanned, an `'advance'` step finishes in the browser, so the sequence completes and auto-submits. The step payload gains `advance`.
- Filament 5.12: an `afterStateUpdated()` hook added after `QrScanner::gs1()` or `rejectWhen()` no longer replaces the typed-value hook those methods put first. Filament 5.12 stores hooks under its own counter, and the package's prepended hook was renumbered into the slot the next hook took. Pasted GS1 labels then stayed raw and did not fill mapped fields, and a typed `rejectWhen()` value was not cleared. Each `rejectWhen()` keeps its own hook. `normalizeUsing()` also skips an empty value, so a `fn (string $code)` normalizer no longer gets `null` when a field is cleared or a typed value is rejected.

- `QrScanSequence` shows step validation errors under the sequence (`data-qr-part="sequence.errors"`, view `filament-qr-code::components.sequence.errors`). Before this, a failed submit ("Scan at least n code(s)") showed nothing, because the error sat in no rendered element. A step's error clears when that step accepts a scan and when the sequence resets. A `repeat()` step with no other checks is now checked on submit as well.
- `QrScanSequence` and `QrCollector` (without `autoStart()`) no longer ask for the camera when the page loads. The device list is read up front only when camera permission is already granted. Otherwise it is read when Start is pressed, so "Camera access denied or unavailable." no longer shows before Start.
- `QrScanner` with server checks (`gs1()`, `rejectWhen()`, `rules()`): pressing Enter on a typed or pasted value sends the value first and submits the form only when the value was accepted. A rejected value keeps its reason and no longer submits the form, where required-field errors used to replace it. An accepted value still submits on the same Enter.

- Hardware bursts: keys typed into a textarea or a contenteditable editor are no longer read as a scan (unless a scan target owns the element). Fast typing in a notes field used to be cut off and sent to a page-scope scanner or sequence step.
- Hardware burst detection counts the gaps between keystrokes on average instead of totting up quick pairs. A burst needs `min_fast_keys` gaps that average `burst_threshold_ms` or less, and no gap over three times the threshold. A few quick pairs in fast human typing no longer pass, and a short code such as `DONE` with one slow gap from a Bluetooth gun is no longer dropped.
- `QrScanner` in continuous mode: a code typed into the field and sent with Enter is handled as a scan (source `manual`). It used to do nothing.
- `QrCollector`: the empty-list text no longer mentions only the camera ("Scan a code with the camera or a handheld scanner.").

### Changed

- A live scan on an optional sequence step walks past later optional steps that also reject the code, and lands on the first later step that accepts it. `skipped` lists every optional step it walked past. A required step that rejects the code stops the walk. Typed corrections still do not skip.

- A typed or pasted value rejected by `rejectWhen()` is cleared before the field's other `afterStateUpdated()` hooks run, so those hooks do not see the rejected value. Camera and gun scans are unchanged: they are still rejected in `handleScan()` before the field accepts them.

- Station Listener fallback (`fallbackToAnyInput()`, config `hardware_scanner.fallback_to_any_input`) fills the first empty text, search, number or textarea in the form that contains the listener. An empty input in another form is left alone, and a listener that is not inside a form dispatches `qr-scan-unrouted`. Registered fields are still found by name anywhere on the page. The default stays `true`.

- `BarcodeType` has a new case, `Gs1128`. Code that maps every `BarcodeType` case through a fixed lookup (a `match` without `default`, or an array indexed by `$type->value`) fails on it; see [UPGRADE](UPGRADE.md).

- Render cache keys are `filament-qr-code:render:vN:` instead of an index of entries. `flushPersistentCache()` bumps that generation and clears the in-process map. Other keys in the store stay. Retired renders are not deleted: they expire with `generator.cache_ttl`, and a null TTL leaves them until that store is flushed. Octane clears the in-process map when a request, task, or tick starts.

- QR PNGs use GD when `gd` is loaded, and Imagick only when GD is absent. Logos, captions and 1D barcode PNGs still prefer Imagick. Installs with both extensions can see different QR pixels.

- Primary-coloured text in the package views (download links on `QrCodeDisplay`, `QrEntry`, `BarcodeDisplay` and `BarcodeEntry`, the scanner camera icon and upload label, and the sequence progress and "Ready to scan" labels) uses `text-primary-700` in light mode instead of `text-primary-600`, which fell below WCAG AA contrast on white with an amber primary. Dark mode keeps `primary-400`. Rebuild the panel theme to pick up the class.

### Added

- `QrCollector::itemRules()` checks each code with Laravel validation rules before the browser adds it, and again on submit. The first failing code fails the field. An empty list accepts every code. The collect action modal does not run these rules.

- `qr-code.image_route.middleware`: a list of extra middleware class names or aliases for the signed QR and barcode image routes. They run after `signed` and the image throttle. The default is `[]`, and the routes stay off the `web` group. Non-strings are ignored at registration. `qr-code:doctor` fails the config when the list is not strings.

- `Gs1::parse()` and `Gs1::build()` read and write GS1 element strings (bracketed, raw scan data with group separators, or an AIM symbology prefix). Length and character set follow the GS1 Barcode Syntax Dictionary (2026-01-27). Check digits are always enforced on SSCC, GTIN, GLN and the other `csum` fields, dates must be on the calendar (day `00` is the last day of the month where allowed), and unknown AIs are rejected. See [GS1 element strings](docs/gs1.md).
- `date()` and `decimal()` on `Element` and `ElementString` (`$gs1->date('17')`, `$gs1->decimal('3103')`). `date()` returns a `CarbonImmutable` with the GS1 two-digit-year window. `decimal()` returns an exact decimal string such as `'1.250'`, never a float. Values themselves stay strings.
- `CheckDigit::calculate()` and `CheckDigit::validate()` compute the GS1 mod-10 check digit (GTIN, SSCC, GLN, and the EAN-13, EAN-8, UPC-A and ITF-14 digit). `ValidCheckDigit` is the matching validation rule.
- GS1-128 barcodes: `BarcodeType::Gs1128` (`type('gs1-128')`) on `BarcodeDisplay`, `BarcodeEntry`, `BarcodeColumn` and `BarcodeService`. Pass a bracketed element string, raw scan data, or an AIM prefix such as `]C1`. The human-readable text is the bracketed form. Check digits are not added, and one symbol holds at most 48 data characters.
- Scanning GS1 labels: `QrScanner::gs1(fill: [...], require: [...])` and `QrHardwareScannerListener::gs1(...)`. The field stores the normalized bracketed string (`(01)…(17)…`) whether the scan was raw, prefixed (`]C1`, `]d2`, `]Q3`) or bracketed. `fill` writes AIs into sibling fields by relative path (dates as `Y-m-d`, measures and amounts as exact decimal strings). A plain EAN/UPC/ITF-14 number, a bad check digit or date, an unknown AI, or a missing `require` AI is rejected before any state is written, with a translated reason under the field (for example "Invalid check digit in AI (01)" or "Missing AI (17) USE BY or EXPIRY"). The GS1 check runs before the other server checks and again on submit. When a label is accepted, mapped fields whose AI it lacks are emptied (`keepMissing: true` keeps them); a rejection leaves them alone. Typed and pasted values are checked like scans (source `manual`): every check runs, `onRejected()` and `onScanned()` run, and mapped fields are filled. The listener's `store: 'label'` writes the bracketed label into a field. `fill` keys are typed `array<int|string, string>`, so `['10' => 'batch']` passes PHPStan. Keyboard-wedge bursts keep the group separator when the gun sends it as ASCII 29 or `Ctrl+]`. See [Scanning GS1 labels](docs/gs1.md#scanning-gs1-labels).
- A rejected scan in single mode goes into the form's error bag under the field, so the server-rendered field shows the reason and `assertHasErrors()` sees it; the next accepted scan clears it. Continuous mode keeps its status line.
- `InvalidGs1Exception` has `kind` (`InvalidGs1Exception::CHECK_DIGIT`, `::DATE`, `::UNKNOWN_AI`, …) and `ai`, so callers can word their own message.
- Signed barcode images: `BarcodeColumn` loads `/filament-qr-code/barcode-image` (`filamentQrCode.barcode`) instead of embedding a data URI. `BarcodeDisplay` and `BarcodeEntry` still embed the image. The route shares the QR preview route's signature, `image_route` ttl, throttle and strict colours. Invalid input, and a value the symbology rejects, returns 422.

## [1.1.2] - 2026-11-04

### Fixed

- `flushPersistentCache()` forgets only `filament-qr-code` render entries and clears the in-process map. It no longer flushes the whole Laravel cache store.
- Render cache keys are a JSON payload, and logo and font files contribute their mtime and size. A `|` inside a caption or a path can no longer make two different renders share an entry, and replacing a logo or font file misses the cache.
- The signed image route is no longer on the `web` middleware group, so a preview request does not start a session. Responses send `Cache-Control: private` and `X-Content-Type-Options: nosniff`.
- Bulk ZIP export stores the basename of each entry, suffixes a name that would otherwise overwrite another file, and deletes its temp file when packing fails.
- The GD logo pass keeps the logo's aspect ratio and frees its image resources.

### Changed

- `qr-code:doctor` warns when `hardware_scanner.fallback_to_any_input` is on, and when the image route has neither `ttl` nor `throttle`. The command still exits successfully for those warnings.

## [1.1.1] - 2026-11-04

### Fixed

- Camera scanning: fields that allow QR (or Data Matrix / Aztec) together with 1D formats now use a square decode box, so a frame-filling QR code decodes. 1D-only fields keep the wide band.
- Announcements: a camera or gun scan rejected by `rejectWhen()` was announced as added before the rejection. `rejectWhen()` now also runs as a server scan check, so the field only announces once the outcome is known (the rejection only). Typed values are still checked after the state update.

## [1.1.0] - 2026-11-04

### Added

- 1D barcode generation: `BarcodeDisplay` (forms), `BarcodeEntry` (infolists) and `BarcodeColumn` (tables), each with `->type(BarcodeType::...)` for Code 128, EAN-13, EAN-8, UPC-A, Code 39 and ITF-14. SVG by default, PNG via `->format('png')` on Imagick or GD, human-readable text on by default (`->showText(false)` hides it). See [Barcodes](docs/barcodes.md).
- `BarcodeService` for PHP use (`generate()`, `getRaw()`, `toDataUri()`, `download()`, `stream()`, `validate()`), sharing the QR render cache. `FilamentQrCode::barcode()` starts one from the facade.
- `InvalidBarcodeException` with the type, value and reason. Components catch it and show a translated inline error (`role="alert"`) instead of a broken image. New translation keys `barcode_invalid` and `barcode_no_data` (en, id).
- Barcode images carry alt text and an SVG `aria-label`/`<title>` such as `EAN-13 barcode: 4006381333931`. Golden output tests cover every type, and the workbench has a barcode page with browser and axe checks.
- README credits for BaconQR (BSD-2-Clause) and tc-lib-barcode (LGPL-3.0-or-later), with a note on the LGPL.

### Changed

- New required dependency `tecnickcom/tc-lib-barcode` `^2.17`. QR codes still use `bacon/bacon-qr-code`.

## [1.0.3] - 2026-10-31

### Added

- `qr-code:doctor` now reports which PNG backends are loaded (imagick and GD). It fails when the Filament assets are not published and warns when the published copies are out of date. It also validates `qr-code.image_route` (`ttl`, `throttle`, `strict_colors`) and confirms when every logo base path exists. Unpublished assets now make the doctor exit non-zero.
- A release workflow: pushing a `v*` tag publishes the GitHub release, using that version's CHANGELOG section as the notes (`.github/scripts/changelog-section.sh`). It fails rather than publish empty notes, and leaves an existing release alone.

### Changed

- The `qr-code:doctor` command description uses the name Filament QR & Barcode.
- The minimum for every `filament/*` requirement is now `^5.8.3` (was `^5.0`). Releases up to 5.8.2 carry security advisories, so Composer already refused to install them and `^5.0` resolved to 5.8.3 or newer in practice. No installable setup is dropped.
- Documented the `FilamentQrCode` facade: why every code starts with `make()`, the global cache helpers, and testing with `swap()`/`partialMock()`. Every `QrCodeService` method is now declared on the facade for IDE and PHPStan autocomplete.
- The docs now use the name **Filament QR & Barcode** (README, `llms-full.txt`, Boost guidelines and skill, composer description and keywords). The Composer package name `mmuqiitf/filament-qr-code`, the namespaces and the routes are unchanged.
- `SECURITY.md`: 1.x is supported and 0.x is not (no grace period). Reports are acknowledged within 7 days. A new scope section covers the signed image route, logo paths and scanned input.
- CI: a GD-only test job (no Imagick) checks the GD fallback and its PNG goldens. A test-only flake in the image route cache header assertion is fixed (a Livewire static flag leaked between randomly ordered tests).

## [1.0.2] - 2026-10-30

### Added

- Playwright accessibility checks: axe (WCAG 2.1 A/AA plus best practices) runs on every workbench page, the open scanner modal, the denied-camera state and the collect action modal.
- Browser tests for keyboard-only scanning: opening the scanner, the focus trap, Escape, the close button, scanning from an image and typed wedge input.
- Browser tests for the full scan lifecycle: a rejected then accepted wedge scan, a camera scan that fills the field, closes the modal and releases the camera, and scanning from an uploaded image.
- Browser tests that the collector and scan sequence screen-reader announcements fire: added codes, rejected duplicates, rejected and accepted steps, and sequence completion.
- The `QrScanner` field now has a polite screen-reader live region. It announces accepted scans ("Added SKU-1 to SKU", using the field label) and rejected ones ("Rejected: " plus the validation message, or a generic one), worded like the collector and sequence. New translation key: `announce_field_added`.
- `announcements(bool|Closure $enabled = true)` and `announceUsing(?Closure $callback)` on `QrScanner`, `QrCollector` and `QrScanSequence`: turn screen-reader announcements off, or return custom text per scan (null keeps the default). Announcements stay on by default.
- Rapid scans are coalesced in the live region: the first message is read at once, and within 500 ms only the newest is written, replacing the text instead of queueing it.

### Fixed

- Scanner modal: the close button has an accessible name ("Close scanner"), and the dialog is labelled by its title, now an `h2` (was an `h3`, which skipped a heading level).
- The scanner modal now moves focus into the dialog when it opens, keeps Tab and Shift+Tab inside it, and returns focus to the camera button when it closes.
- Escape in a scanner opened inside a Filament action modal now closes only the scanner, not the action modal too.
- "Scan from image" can now be reached and used with the keyboard, and shows a visible focus outline.

## [1.0.1] - 2026-10-29

### Added

- Golden-output tests lock QR SVG bytes and per-backend PNG pixels across error-correction levels, sizes, margins, colours and logos, plus the signed image route's bytes and headers. Regenerate deliberately with `QR_GOLDEN_UPDATE=1`.
- Opt-in image route hardening, all off by default: `image_route.ttl` (expiring signed preview URLs; `max-age` capped at the TTL), `image_route.throttle` (e.g. `'60,1'`, 429 when exceeded), `image_route.strict_colors` (`#rrggbb` only, else 422).
- `generator.logo_base_paths`: logos must resolve (realpath, symlinks followed) to an image inside a listed directory. Inline renders skip a rejected logo and log a warning; the image route returns 422.
- `qr-code:doctor` reports logo restriction and image route hardening state.

### Fixed

- Image route: invalid query input now returns 422 instead of a 302 redirect (an `<img>` can't follow it), and unparseable colours such as `red` or `#12` return 422 instead of a 500. Colours accept `#rgb`, `#rrggbb` or bare hex; `strict_colors` still narrows that to `#rrggbb`.

### Removed

- Laravel 11 support (Laravel 11 is end-of-life and every release now carries security advisories). Requires Laravel 12 or 13; Laravel 11 apps stay on 1.0.0.

## [1.0.0] - 2026-10-27

### Fixed
- `QrCollector`: an inline collector now calls `$wire.handleCollectorScan($code)` when the host Livewire component defines it, as documented and as `QrCollectAction` does. It always fell back to the `qr-collector-item-added` window event before. A collector outside a Livewire component still falls back without erroring.
- `QrColumn`: a previewable column is no longer wrapped in the row's `recordUrl()` link, so clicking the thumbnail opens the preview instead of navigating, and the preview's download link is no longer a nested anchor. Other cells still link to the record.
- `QrScanSequence`: when `validateAllUsing()` rejects the scan that filled a repeat step, that code is dropped so the step can be rescanned (it used to stay and block the step as full).
- `QrScanSequence`: `normalizeStepUsing()` and `ScanStep::normalizeUsing()` now route scans through the server, so the step list shows the normalized code instead of the raw one.
- `QrScanSequence`: no step stays highlighted as active once the sequence is complete.
- `generator.cache_ttl => false` now turns the persistent (Laravel cache) render cache off, as documented; it used to cache forever like `null`. `QrCodeService::cacheTtl(false)` does the same at runtime.

### Added
- `QrScanSequence`: a "Scanning paused." banner with a Resume button while the sequence is paused.
- Public API boundary: internal classes and methods are tagged `@internal` and excluded from semver; `recordsToFiles()`, `QrColumn::flushDataUriCache()`, `normalizeScannedCode()`, `runScanChecks()` and `QrCodeService::effectiveCacheTtl()` are documented as public API.
- Swappable camera decoder: `FilamentQrCode.qrCameraCore.setDecoder(loader)`; `setDecoder(null)` restores the default.
- Native `BarcodeDetector` decoding when the browser supports every requested format, with html5-qrcode as the fallback.
- Torch and zoom controls in every viewfinder when the camera supports them; `->cameraControls(false)` / `qr-code.camera.controls` hides them.
- Recipe: ZXing decoder adapter (`docs/recipes/zxing-decoder.md`), not bundled.
- Browser smoke tests (Playwright + Testbench workbench) with a fake camera and a synthetic keyboard-wedge burst, run in CI, plus a scanner-modal test.
- The camera stops while the page is hidden (locked phone, background tab) and starts again when it is visible, unless the operator stopped it meanwhile.
- Docs: events reference (`docs/events.md`), extension points (`docs/extending.md`), a documentation table in the README, an intro to the sequence config, and Pest tests that every fired event is documented and every PHP snippet in the docs parses.
- CI runs on pushes to `main`, `0.*.x` and `1.*.x` release branches and on pull requests.
- CI tests Laravel 11, 12 and 13 with both lowest and latest dependencies (Laravel 13 from PHP 8.3).
- Screen-reader announcements: a polite live region in the collector, the collect-action modal and the scan sequence reads accepted ("Added ABC-1 (3 items)") and rejected ("Rejected: …") scans once each.
- Translations for camera errors and announcements (`camera_decoder_failed`, `camera_unavailable`, `camera_none_found`, `camera_start_failed`, `camera_device`, `announce_added`, `announce_step_added`, `announce_completed`, `announce_rejected`) in English and Indonesian.

### Changed
- Internal: `QrCodeService` is now a thin facade over `Rendering\QrRenderer`, `QrRenderCache`, `QrLogoCompositor`, `QrCaptionCompositor`, `QrRenderOptions` and `HexColor`; ZIP packing moved to `Rendering\QrZipArchiver` (`Support\QrZipArchive` still works). Output is byte-identical and the public API is unchanged. The new `Rendering\*` classes are `@internal`.
- Breaking for subclasses of `QrCodeService` only: the protected `applyLogo()`, `applyTextOverlay()`, `readPersistentCache()` and `writePersistentCache()` methods and the protected static `$renderCache` property were removed (no shims). Override `generate()` or wrap the service instead.
- Breaking: `hardware_scanner.min_fast_keys` defaults to 3 (was 1), so fast typing is not taken for a scan. `->minFastKeys(1)` restores the old behaviour.
- Camera errors are translated in every component; the raw browser error is logged with `console.debug` instead of being shown.
- The sequence rejection text is no longer `role="alert"`; the polite announcer reads it. The collector remove buttons have an `aria-label`.
- Requires `bacon/bacon-qr-code` `^3.0.4` (was `^3.0`): older 3.0.x releases write SVG numbers differently, found by the prefer-lowest CI jobs.
- Dev dependencies: `orchestra/testbench` `^9.0|^10.0|^11.0`, `pestphp/pest` and `pestphp/pest-plugin-laravel` `^3.0|^4.0`, and `mockery/mockery` `^1.6.10` (older releases break `Log::spy()` assertions).
- Tests: `phpunit.xml.dist` no longer configures coverage reports; with PHPUnit 12 and `failOnWarning` the "no coverage driver" warning failed the run. Pass `--coverage` to get a report.
- Tests: the scan payload characterization compares plain JSON fixtures (`tests/Fixtures/payloads`) instead of Pest snapshots, which Pest 3 and 4 name differently.
- Tests: Pest pins the array cache store, so a Testbench skeleton `.env` left by `workbench:build` no longer breaks the suite.

### Removed
- Breaking: the `filament-qr-code.image` route alias; use `filamentQrCode.image`.
- Breaking: `suppressWhenGlobalListener()` / `isSuppressedWhenGlobalListenerActive()`, the `suppressWhenGlobalListenerActive` argument of `hardwareScanner()`, and `FilamentQrCode.isGlobalHardwareListenerActive()`; the input router already gives each burst one owner.
- Breaking: `QrScanSequence::statePathPrefix()`, its mismatch warning and the `ui.sequence_prefix_mismatch` translation; flat step paths follow the schema `statePath()`.
- Breaking: the `LogQrCodeScan` listener alias; use `LogQrCodeScanListener`.
- Breaking: `QrCodeDisplay::getQrSvgOrDataUri()`; use `getQrDataUri()` (also in published `qr-code-display` views).
- The unused `ui.loading_camera` translation and the duplicate `ui.done` entry.

### Fixed
- `repeat(n)` finished early with `finishWith()` now runs `validateAllUsing()`, rejecting an invalid set like completion does.
- `pipe()` stages and step checks see the same `$values` on submit as live (the steps before, plus earlier codes in a repeat step).
- Scanner modal: the overlay is positioned by the package stylesheet, so it covers the viewport even when the theme does not `@source` the package views.

## [0.6.1] - 2026-10-24

### Fixed
- `QrCollectAction` (#35): every scan called `$wire.handleCollectorScan()` even when the host Livewire component had no such method (Livewire's `$wire` proxy answers every name), raising `MethodNotFoundException` and never firing `qr-collector-item-added`. The server now tells the browser whether the hook exists. Same fix for the `QrCollector` field.
- `QrCollectAction` (#35): the modal now starts the camera on open like the `QrScanner` modal, waits for the viewfinder to be laid out (an opening modal left a zero-sized feed), and shows the shared loading / error overlay with Retry instead of a silent black viewfinder. Start no longer does nothing before the camera list loads.
- The `QrCollector` field shows the same loading / error overlay. The overlay is one shared partial, `components/camera-status.blade.php`.
- Camera left running after close: closing the `QrScanner` modal, the `QrCollectAction` modal, or removing a collector / scan sequence (Livewire re-render or navigation) while the camera was still opening left the stream (and the camera light) on. Every stop now cancels an in-flight start, which stops its own stream when it resolves.
- `QrScanSequence`: Start no longer does nothing before the camera list loads, and camera errors show the shared loading / error overlay with Retry (they were set but never displayed).
- Docs: README section on adding the package views to the panel theme's Tailwind `@source` list; without it the scan UI renders unstyled.

## [0.6.0] - 2026-10-22

### Upgrading from 0.5
See [UPGRADE.md](UPGRADE.md). In short: run `php artisan filament:assets`, republish customised views,
use `ScanResult::recordKey()` instead of `$record->getKey()`, and move off the deprecated `filament-qr-code.image`
route name (removed in 1.0).

### Added
- **Runtime control (P2.1, #33).** Scanners and sequences pick up server-side option changes on every Livewire re-render
  without being re-created; the scan in progress finishes first. Config `scan.sync_options` (`'morph'`) and
  `syncOptions(OptionsSync::Refresh)` switch to explicit `qr-scanner-refresh` / `qr-sequence-refresh` events.
- Per-element API `element.qrScanner` / `element.qrScanSequence` (`feed`, `pause`, `resume`, `reset`, `setOptions`,
  `refresh`, `getOptions`, `getState`, plus `goToStep` on sequences) and window events aimed at one field
  (`qr-scanner-feed|pause|resume|reset|refresh|set-options`, `qr-sequence-feed|go-to|reset|pause|resume|refresh|set-options|set-repeat`).
- The sequence browser state follows the server: repeat `k / n`, labels, active steps and values.
- `QrScanSequence::goToStep()`, `resetSequence()` and `setRepeatCount()` for page code.
- `ScanStep::when(fn (array $values) => ...)`: conditional steps are skipped, not required, and their value is dropped.
- `window.FilamentQrCode.router` (the shared hardware input router) and `createInputRouter` are public and documented.

- **Extension points (P2.2, #34).** See `docs/customizing.md`.
  - `lookupUsing(fn ($code) => ...)` on scanners and steps replaces the model lookup (`fallback: true` runs it after a miss). `lookup()` model and column accept closures.
  - `normalizeWith(trim, uppercase, stripPrefix)` presets apply in the browser and on the server. `normalizeUsing()` now runs on the server before rules and lookup. `ScanStep::normalizeUsing()` added.
  - `->pipe(Stage::class)` with the `ScanCheckStage` contract runs custom checks after the built-in ones (container-resolved; also on submit).
  - `ScanStep` closures get `$get`/`$livewire`, `$step` and `$values`. `ScanStep` is macroable.
  - `onStepAccepted()` / `onStepRejected()` side-effect hooks on sequences.
  - `ScanAccepted` / `ScanRejected` gain `statePath`, `livewireClass`, `livewireId`, `sequence` and `values`. `ScanSequenceCompleted` gains `livewireClass` and `livewireId`. The `QrCodeScanned` context gains `state_path`.
  - Views are split into publishable sub-views. They add `fi-qr-*` classes, `data-qr-part` markers, `extraAttributes()` on the roots, `QrCodeRenderHook` render hooks and `--fi-qr-*` CSS variables. The rendered output is otherwise unchanged.
  - `php artisan make:qr-scan-field Name [--sequence] [--force]`, with stubs published via `--tag=filament-qr-code-stubs`.

### Docs
- **Examples and recipes (P2.3, #36).** Recipes in `docs/recipes`: `pos` (updated: no `wire:key` re-mount, `normalizeWith()`,
  pause/resume buttons), `warehouse`, `manufacturing`, `generator-page`, `custom-input` and `styling`. Every PHP block is
  linted and checked against the real API by `tests/Feature/RecipesTest.php`.
- `UPGRADE.md` with the 0.5 to 0.6 steps.
- `filament-qr-code.image` is documented as a deprecated alias of `filamentQrCode.image`, removed in 1.0.

### Changed
- `ScanResult::$record` is typed `mixed` (lookups may return arrays or objects). Use `recordKey()` for the key.
- `normalizeUsing()` on a scanner now also normalizes server-checked scans before the checks, not only the stored state.
- An optional step whose check fails now also gives way to a following repeat step, so `po, sku, lot?, serials` works.
- `QrScanSequence::make()` runs `setUp()` and `configureUsing()` callbacks; sequences with a state path now fill to `[]`.
- The scanner's `x-data` no longer embeds the options (they're on `data-qr-options`), and the sequence view gained a
  wrapper `<div data-qr-options>`. Re-publish customised views. Run `php artisan filament:assets` after updating.

## [0.5.0] - 2026-10-19

### Upgrading from 0.4
- Run `php artisan filament:assets` after updating: the scanner and sequence JS changed (input router,
  continuous mode, sequence server path).
- No breaking API changes. Fields and sequences that don't use the new options behave as before: plain
  `fields()` sequences make no request, and `hardwareInput()` defaults to `'focus'`, today's behaviour.
- Replace the deprecated `filament-qr-code.image` route name with `filamentQrCode.image`.

### Added
- **Input router (P1 part 2).** One page-wide hardware input router: every keyboard-wedge burst gets exactly one
  owner (open camera modal, then the focused scan field, then the first listening field on the page). A field that
  can't take a burst (busy, too short) passes it on to the next one (#28, #29).
  - `QrScanner::hardwareInput(scope: HardwareInputScope::Focus|Page)` and config `hardware_scanner.default_scope`
    (`'focus'`).
  - `qr-scan-routed` browser event; `data-qr-ignore` keeps wedge text in an input.
- **Continuous mode (P1 part 2).** `QrScanner::mode(ScanMode::Continuous)`,
  `continuousDisplay(ContinuousDisplay::Empty|LastCode)`, `pauseOnReject()` and `keepCameraOpen()`, with defaults in
  config `scan.continuous` (`display` `'empty'`, `pause_on_reject` `false`, `keep_camera_open` `false`,
  `cooldown_ms` `300`). `onScanned()` runs once per accepted code (#30).
  - One-slot queue for scans that arrive while a continuous field is checking; extra scans fire `qr-scan-dropped`.
    New `qr-scan-paused` and `qr-scan-resumed` events, and a `queued` reason on `qr-scan-routed`.
  - `mode` (`'single'` or `'continuous'`) in `qr-scanned`, `qr-scan-accepted`, `qr-scan-rejected` and
    `qr-scan-duplicate`.
  - `required()` on a continuous field logs a warning once in the local environment.
  - POS recipe: `docs/recipes/pos.md`.
- **Sequence steps (P1 part 3).** `ScanStep` and `QrScanSequence::steps()` with per-step `validateUsing()`,
  `lookup()` and `optional()` (an optional step gives way when the code fits the next step). Checked sequences make
  one `handleStepScan` request per scan (#31).
  - Whole-set check `validateAllUsing()` and `onInvalidSequence(InvalidSequenceBehavior::JumpToStep|Restart)`;
    `onCompleted()`, `autoSubmit()`, `resetAfterSubmit()` and `continuous()`, with defaults in config `sequence`.
  - New `ScanSequenceCompleted` event and `qr-sequence-rejected` / `qr-sequence-invalid` browser events.
  - Form submits re-run step checks and `validateAllUsing()`. Typed corrections are checked as `ScanInput::Manual`
    (new `'manual'` source). A checked sequence without `statePath()`/`key()` gets an automatic key.
- **Wedge-driven sequences (P1 part 3).** Hardware bursts fill and advance sequence steps without focus; a focused
  step input takes the burst for that step; one burst waits during a server check. `qr-sequence-step` gains
  `source` (#32).
  - `ScanStep::sticky()` keeps a value across `resetAfterSubmit()`, `continuous()` and `Restart` rounds, with a Clear
    button.
  - `ScanStep::repeat(?n)`, `onRepeatComplete(RepeatComplete::Advance|Wait)`, `finishWith()` and
    `allowDuplicates()`, with config `sequence.repeat_complete` (`'advance'`) and `sequence.finish_code` (`null`),
    a Done control and remove buttons on collected codes. A failing `repeat()` count closure falls back to an
    open-ended step.
- Delivered in #26–#32 (P1b and P1c specs, plans and PRs).

### Changed
- The signed QR image route is now named `filamentQrCode.image` (camelCase) (#27).

### Fixed
- A burst is no longer handled twice when several hardware consumers share a page (for example two collectors, or a
  `QrScanner` with `suppressWhenGlobalListener(false)` next to a listener).

### Deprecated
- The `filament-qr-code.image` route name still resolves to the same URL but is deprecated and will be removed in
  1.0. Replace `route('filament-qr-code.image')` / `URL::signedRoute('filament-qr-code.image', ...)` with
  `filamentQrCode.image`.
- `suppressWhenGlobalListener()`, `isSuppressedWhenGlobalListenerActive()` and the JS
  `isGlobalHardwareListenerActive()` no longer affect routing; removal planned for 1.0.

## [0.4.0] - 2026-10-17

### Upgrading from 0.3
- Run `php artisan filament:assets` after updating: the scanner JS and CSS
  changed (scan pipeline, outcome feedback, flash styles).
- No breaking API changes. `QrScanner` fields without server checks behave as
  before; `vibrate()` keeps its signature and gains optional `success:` /
  `error:` patterns.

### Added
- Server-side checks for live `QrScanner` scans (P1a). Each scan makes one
  Livewire call to a new `handleScan()` hook (Filament's
  `callSchemaComponentMethod`) and gets a pass/fail result back.
  - `validateUsing()` accepts Laravel rule arrays, rule objects and closures;
    `lookup(Model::class, column, modifyQueryUsing:)` finds a record. Checks
    run in order (rules, lookup, closures) and stop at the first failure, with
    translated messages (`record_not_found`, `scan_failed`). The same checks
    re-run on form submit (`ScanChecksRule`).
  - `onScanned()` / `onRejected()` callbacks with `ScanResult`, `Get` and `Set`
    (live scans only); `clearOnReject()`; events `ScanAccepted` and
    `ScanRejected`. Accepted live scans now fire `QrCodeScanned` (audited when
    `qr-code.audit.enabled`).
  - Browser pipeline: duplicate suppression within `cooldown()` (event
    `qr-scan-duplicate`), the camera pauses while a check runs, the field
    clears on reject and `qr-scan-rejected` / `qr-scan-accepted` fire once.
    Page-level hardware bursts are checked too.
  - Outcome feedback: success and error tones, vibration patterns and a
    green/red flash, configurable in `qr-code.feedback.success` / `.error` and
    per field with `beep()`, `vibrate(success:, error:)` and `flash()`.
  - Delivered in #14–#22 (spec, plans and P1a PRs 1–5).
- Config: `qr-code.scan.cooldown_ms`, `qr-code.scan.clear_on_reject`,
  `qr-code.feedback.success`, `qr-code.feedback.error`.

### Fixed
- Upload scans flashed (and named the field in `qr-scan-*` events as) the
  hidden file input instead of the field: Alpine's `$el` is the calling
  element, so `QrScanner` now resolves the field wrapper via `$root` (#24).
- The outcome flash ring was never visible: it played behind the open
  scanner modal and faded in 300 ms. It now runs on the field after the modal
  closes (on the modal panel while it stays open) and lasts 900 ms (#23).

### Changed
- `QrScanner` fields without any server check behave exactly as before
  (no extra request, no cooldown, single success beep).

## [0.3.1] - 2026-10-16

### Fixed
- `QrHardwareScannerListener` routed bursts into whichever text input had
  focus (e.g. a POS member/search box) even when fields were registered.
  A focused input now only receives the scan if it is a registered field;
  otherwise the scan goes to the registered field and the focused input is
  restored to its pre-burst value (with `input`/`change` events so
  Livewire state is corrected too). Without registered fields the focused
  input still receives the scan.

## [0.3.0] - 2026-10-15

### Upgrading from 0.2
- Run `php artisan filament:assets` after updating: the camera decoder is
  now a separate published file (`filament-qr-code-decoder.js`).
- `QrScanner` no longer sends a Livewire request per keystroke. If you rely
  on `rejectWhen()` / `normalizeUsing()` for typed (not scanned) input, add
  `->live(onBlur: true)` to the field.

### Security
- Add `SECURITY.md` with private reporting through GitHub Security Advisories.
- Add Dependabot for Composer, npm, and GitHub Actions (weekly, 7-day
  cooldown); it also keeps the SHA-pinned actions current.
- Exclude development-only files (tests, CI, tooling configs, agent files)
  from the Composer dist archive via `.gitattributes`.
- Pin every third-party GitHub Action in CI to a full commit SHA
  (`actions/checkout` v4.4.0, `actions/setup-node` v4.4.0,
  `shivammathur/setup-php` 2.40.0), so a moved tag cannot change what
  runs in CI. A test now fails on any unpinned `uses:` reference.

### Added
- `hardware_scanner.min_fast_keys` config, `->minFastKeys()` and
  `hardwareScanner(minFastKeys:)`: consecutive fast gaps required before a
  terminator counts as a scan (default `1` keeps 0.2 behaviour).
- `hardware_scanner.fallback_to_any_input` config and
  `QrHardwareScannerListener::fallbackToAnyInput()` (default `true`).
- `qr-scan-unrouted` window event when a page-global burst finds no target.
- `getComponentScanPayload()` extension point and `Support\ConfigValue`.
- `QrCodeDisplay::caption()` accepts a Closure.
- `getDownloadDataUri()` on QrCodeDisplay/QrEntry (download with caption).

### Changed
- Vite 8: the camera decoder is built as a self-contained sibling
  (`filament-qr-code-decoder.js`) and registered with Filament as
  `loadedOnRequest`, so `filament:assets` publishes it next to the main
  script.
- QrCodeDisplay/QrEntry show the caption once, as HTML under the preview:
  `getQrDataUri()` no longer draws it into the image (an SVG preview stays
  SVG). The download link uses `getDownloadDataUri()`, which still
  includes the caption.
- Field lookup is now exact (name, id, `data-field-name`, or a
  `wire:model` path equal to / ending in `.<name>`); substring fallbacks
  and Livewire 2 `wire:model.defer` lookups were removed.
- Keyboard auto-repeat (held-down keys) is always ignored by hardware-scanner
  detection.

### Fixed
- `filament:assets` did not publish the lazy decoder chunk, so camera
  scanning and image upload could fail with "Failed to load camera decoder"
  (404) on fresh installs.
- Scan from image file failed on every device with a camera: html5-qrcode
  refuses a file scan while the camera streams. The camera now pauses for
  the decode and resumes if the image has no code; the same file can be
  picked again, and the failure message is translated (`ui.file_scan_failed`).
- Long QrCodeDisplay/QrEntry captions were cut off in the rendered image
  (GD and Imagick); the canvas now widens to fit and centres the code.
- `QrScanner` sent a Livewire request on every typed character and wrote
  each scan twice; it now writes once per scan and leaves typing to
  `wire:model`.
- Held-down keys (auto-repeat) followed by Enter were routed as scans.
- Field lookup matched substrings (`sku` focused `parent_sku`), failed on
  nested paths (`items.0.sku`), and ignored `wire:model.blur` /
  `.live.debounce.*` modifiers.
- `QrCollector::distinctItems()` evaluated its Closure before the form was
  mounted; it is now evaluated at validation time.

## [0.2.0] - 2026-10-11

### Added
- `HasScanPayload::getScanPayload()`: one browser payload behind every scan
  surface (`QrScanner`, `QrScanSequence`, `QrCollector`,
  `QrHardwareScannerListener`, `QrCollectAction`).
- `Support\QrRenderSpec`: one render spec behind Display, Entry, table
  column (thumbnail, eager and lazy signed preview), and both download
  actions — signed previews now reproduce logo and caption exactly.
- Download options `qrColor()`, `qrBackgroundColor()`,
  `qrErrorCorrection()`, `qrLogo()`, `qrCaption()` on single and bulk
  actions (defaults stay black on white).
- Vitest suite (`npm test`) for interceptor routing, sanitize parity, the
  single-beep invariant, and the single collector notify channel.

### Fixed
- `config/qr-code.php` `camera.*`, `hardware_scanner.*`, and
  `feedback.sound`/`feedback.vibrate` values now reach the browser;
  explicit component setters still win.
- A handheld-scanner hit on a field no longer beeps twice: the
  interceptor routes without feedback and each delivery point beeps once
  (the Station Listener beeps only when a target field is filled).
- Batch Collector scans notify through exactly one channel (Livewire hook
  when defined, else the `qr-collector-item-added` event) instead of both.
- Bulk ZIP filenames use `.png` when a logo or caption forces
  rasterization, matching the file bytes.

### Changed
- Upgraded Vite 6 to 7 (Vitest stays at the registry-newest 5.0.3).

## [0.1.1] - 2026-10-10

### Fixed
- README banner is wrapped in an `<img class="filament-hidden">` tag so the
  filamentphp.com plugin page no longer duplicates the uploaded cover image,
  while GitHub still renders it.

### Security
- Bumped npm dev dependencies flagged by Dependabot: `vite` 6.4.4,
  `esbuild` 0.25.12, and `source-map-js` 1.2.2. Rebuilt `resources/dist`
  assets.

## [0.1.0] - 2026-10-10

First tagged release for Filament v5. Previous `1.0.0` heading was never
tagged or published; version history starts here.

### Added
- `QrScanner` form field with camera scan modal, rear-camera preference,
  image upload fallback, and handheld-scanner integration.
- `QrScanSequence` container: one shared camera feed walking multiple fields
  in order, with editable steps and `statePath()`-bound state readable via
  `mergeSequenceState()`, `isSequenceComplete()`, and `getMissingSequenceKeys()`.
- `QrHardwareScannerListener` page-global interceptor plus field-level burst
  handling (burst detection, terminator-less flush via `scanTimeoutMs`,
  STX/ETX/CR/LF sanitization, stand-down beside a global listener).
- Live value normalization (`normalizeUsing()`, `normalizeStepUsing()`),
  kept separate from the programmatic-only `scanFormat()` / `onScan()` hooks.
- Submit-time `scanRules()` with instant `rejectWhen()` feedback through the
  `qr-scan-rejected` event.
- Batch collection (`QrCollector`, `QrCollectAction`) with a `distinctItems()`
  server-side duplicate guard.
- Full QR generator suite (`QrCodeService`, `QrCodeDisplay`, `QrColumn`,
  `QrEntry`, `DownloadQrAction`, `DownloadQrBulkAction` ZIP export with a
  print stylesheet).
- `QrPayload` builders for WiFi, vCard, mailto, SMS, and geo strings.
- `QrCodeScanned` audit event with an opt-in log listener (`audit` config).
- `qr-code:doctor` Artisan command and troubleshooting guide.
- Lazy decoder chunk: ~20K global bundle, `html5-qrcode` downloads once on
  first camera use; lazy signed-route table previews backed by a persistent
  render cache.
- English and Indonesian (`id`) translations.
- Sensory feedback (Web Audio tone and haptic vibration) with
  assistive-tech labels on scanner modals.
- PHPStan level 9 and Pest test suite.

### Changed
- Handheld-scanner vocabulary unified as "Hardware Scanner".
- Unrestricted symbologies auto-degrade effective fps 25 → 12 unless `fps()`
  is set explicitly.

### Removed
- Torch toggle and zoom controls from the camera modal.

### Fixed
- Assets re-register on every application boot (later boots in test suites
  and Octane workers previously served pages without the package bundle).
- Missing font files fall back to GD bitmap fonts instead of throwing.

[Unreleased]: https://github.com/mmuqiitf/filament-qr-code/compare/v1.6.0...HEAD
[1.6.0]: https://github.com/mmuqiitf/filament-qr-code/compare/v1.5.2...v1.6.0
[1.5.2]: https://github.com/mmuqiitf/filament-qr-code/compare/v1.5.1...v1.5.2
[1.5.1]: https://github.com/mmuqiitf/filament-qr-code/compare/v1.5.0...v1.5.1
[1.5.0]: https://github.com/mmuqiitf/filament-qr-code/compare/v1.4.3...v1.5.0
[1.4.3]: https://github.com/mmuqiitf/filament-qr-code/compare/v1.4.2...v1.4.3
[1.4.2]: https://github.com/mmuqiitf/filament-qr-code/compare/v1.4.1...v1.4.2
[1.4.1]: https://github.com/mmuqiitf/filament-qr-code/compare/v1.4.0...v1.4.1
[1.4.0]: https://github.com/mmuqiitf/filament-qr-code/compare/v1.3.3...v1.4.0
[1.3.3]: https://github.com/mmuqiitf/filament-qr-code/compare/v1.3.2...v1.3.3
[1.3.2]: https://github.com/mmuqiitf/filament-qr-code/compare/v1.3.1...v1.3.2
[1.3.1]: https://github.com/mmuqiitf/filament-qr-code/compare/v1.3.0...v1.3.1
[1.3.0]: https://github.com/mmuqiitf/filament-qr-code/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/mmuqiitf/filament-qr-code/compare/v1.1.2...v1.2.0
[1.1.2]: https://github.com/mmuqiitf/filament-qr-code/compare/v1.1.1...v1.1.2
[1.1.1]: https://github.com/mmuqiitf/filament-qr-code/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/mmuqiitf/filament-qr-code/compare/v1.0.3...v1.1.0
[1.0.3]: https://github.com/mmuqiitf/filament-qr-code/compare/v1.0.2...v1.0.3
[1.0.2]: https://github.com/mmuqiitf/filament-qr-code/compare/v1.0.1...v1.0.2
[1.0.1]: https://github.com/mmuqiitf/filament-qr-code/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/mmuqiitf/filament-qr-code/compare/v0.6.1...v1.0.0
[0.6.1]: https://github.com/mmuqiitf/filament-qr-code/compare/v0.6.0...v0.6.1
[0.6.0]: https://github.com/mmuqiitf/filament-qr-code/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/mmuqiitf/filament-qr-code/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/mmuqiitf/filament-qr-code/compare/v0.3.1...v0.4.0
[0.3.1]: https://github.com/mmuqiitf/filament-qr-code/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/mmuqiitf/filament-qr-code/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/mmuqiitf/filament-qr-code/compare/v0.1.1...v0.2.0
[0.1.1]: https://github.com/mmuqiitf/filament-qr-code/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/mmuqiitf/filament-qr-code/releases/tag/v0.1.0
