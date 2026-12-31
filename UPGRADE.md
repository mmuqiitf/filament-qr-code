# Upgrade guide

## From 1.6.x to 1.7.0

Run `php artisan filament:assets` to publish the updated JavaScript and CSS from `#157` and `#158`.

- **No breaking API changes.** All `1.7.0` additions are opt-in and preserve `1.6.x` defaults (`clearMappedOnReject = false`, `reportAllInvalid = false`, `generator.font_base_paths = null`, `audit.redactor = null`, legacy `logo=` query param accepted in `1.x`, default listener payload unchanged without `lookup()`).
- **Signed QR logo URLs.** `QrRenderSpec::toSignedParams()` now emits an opaque `logoToken` parameter instead of exposing raw filesystem `logo=` paths when `APP_KEY` is configured. Legacy signed `logo=` URLs continue working in `1.x`.
- **New config keys (optional).** Copy `generator.font_base_paths` (`null`) and `audit.redactor` (`null`, invokable class-string) into a published `config/qr-code.php` if you want to customize them.
- **New translations.** If you published `lang/vendor/filament-qr-code`, copy `sticky_step`, `queue_retry_all`, `queue_discard_all`, and `print_popup_blocked` into each locale.
- **Published views check.** If you published `components/offline-queue-status.blade.php`, `components/qr-hardware-scanner-listener.blade.php`, `components/sequence/step.blade.php`, or `components/sequence/step-chip.blade.php`, sync them with the package copies to pick up bulk **Retry all** / **Discard all**, lookup rejection status, and sticky step indicators.

## From 1.6.2 to 1.6.3

Run `php artisan filament:assets` to publish the updated JavaScript from `#155`.

- **No breaking API changes.** Restores pre-`1.6.1` modal-close behavior on rejected or offline-queued file uploads and keeps `keepCameraOpen` camera streams running after uploads (no config, migration, or Blade view changes).

## From 1.6.1 to 1.6.2

Run `php artisan filament:assets` to publish the updated JavaScript and CSS from `#149` and `#150`.

- **No breaking API changes.** Every fix is drop-in for `1.6.x` (no new required config keys or migrations).
- **Published views check.** If you published `components/sequence/step.blade.php`, `components/sequence/step-chip.blade.php`, or `print/document.blade.php`, sync them with the package copies to pick up the keyboard step-select `<button>` (`#150`) and CSP-safe `data-fq-print` trigger (`#153`).
- **CSP note for label printing.** `LabelSheetController` now injects same-origin `/filament-qr-code/labels-print.js` instead of inline `onclick="window.print()"`, so `script-src 'self'` works without `'unsafe-inline'`.

## From 1.6.0 to 1.6.1

Run `php artisan filament:assets` to publish the updated JavaScript, CSS, and Blade views from `#148`.

- **No breaking API changes.** All fixes are drop-in `1.6.x` security, replay, camera, sequence, GS1, print, doctor, and Blade hardening.
- **Notable behavior tightenings:** CSV exports prefix cells starting with `=`, `+`, `-`, `@`, `\t`, or `\r` with `'`; stale replay responses include `'expired' => true`; `qr-code:doctor --2.0` (opt-in) now also fails when `image_route.strict_colors` is off or a configured `logo_base_paths` directory is missing; `QrColumn` renders its modal inside `<template x-teleport="body">` + `<template x-if="isModalOpen">` with a `<button>` trigger (preserving `alt="QR Code"` and `role="dialog"`).
- **Published views check.** If you published `components/qr-column.blade.php`, `components/sequence/step.blade.php`, `components/sequence/step-value.blade.php`, or `components/sequence/steps.blade.php`, sync them with the package copies.

## From 1.5.2 to 1.6.0

- **PHP `^8.4` required.** PHP `8.2` and `8.3` are no longer supported. Local tooling and CI now default to PHP `8.5` (`.php-version`), and `composer.json` no longer pins `config.platform.php`.
- **Filament `^5.12.1` required.** Every `filament/*` constraint is now `^5.12.1` (was `^5.8.3`) to pick up the November 2026 security fixes; internal Livewire-exposed component methods now use Filament's `#[Exposed]` attribute instead of deprecated `#[ExposedLivewireMethod]`, and package actions/views use `Filament\Support\Icons\Heroicon`.
- **`tecnickcom/tc-lib-barcode` `^2.18`.** Barcode rendering now uses `^2.18` (and `openspout/openspout` resolves to `4.33.1+` without any CI advisory workaround).
- **Opt-in self-hosted `zxing-wasm` decoder.** `html5-qrcode` remains the default non-native fallback (`camera.decoder = 'auto'`), and non-opted-in pages load zero extra bytes. To opt into `zxing-wasm` without npm/Vite setup, run `php artisan vendor:publish --tag=filament-qr-code-wasm`, allow `'wasm-unsafe-eval'` in `script-src` CSP, and set `camera.decoder` to `'zxing-wasm'` or call `->decoder(CameraDecoder::ZxingWasm)` (override the binary URL with `camera.zxing_wasm_url` or `->wasmUrl(...)`). Run `php artisan qr-code:doctor` to verify the published binary.
- **Offline queue for static `optional()` and open-ended `repeat()` steps.** Server-checked `QrScanSequence` components with static `optional()` or open-ended `repeat()` steps now queue offline in `OfflineMode::Queue` (with an inline **Skip** button for empty static `optional()` steps in queue mode). Sequences with `when()`, `optional(Closure)`, `repeat(Closure)`, or `continuous()` remain in `OfflineMode::Block`.
- **Livewire-action submit guard & retry ID semantics.** Added declarative `[data-qr-guard-submit]` click interception plus `window.FilamentQrCode.submitGuard.canSubmit(scope)` / `guardActions({ actions, scope })` (Livewire v4 `interceptAction`) for non-form Livewire actions. `Failed`-list retries (and halted sequence retries) now preserve the original `scanId` for `error`, `ledger_unavailable`, and `expired` failures while minting a new `scanId` only for confirmed `rejected` scans.
- **Thermal `LabelSheet` presets.** Added single-label thermal roll presets `LabelSheet::thermal4x6()`, `LabelSheet::thermal100x150()`, and `LabelSheet::thermal50x25()`. No PDF dependency or CSS rebuild is required beyond standard asset publishing.
- **`qr-code:doctor --2.0` strict mode.** Added opt-in `--2.0` flag to fail on settings that tighten in `2.0` (`hardware_scanner.fallback_to_any_input`, `generator.logo_base_paths`, `image_route.ttl`/`throttle`) and print `2.0` migration notes. Default `qr-code:doctor` output is unchanged.
- **`Support\QrZipArchive::fromFiles()` runtime deprecation.** This already `@deprecated` / `@internal` shim now emits `E_USER_DEPRECATED` pointing to `Rendering\QrZipArchiver::pack()`.
- **Asset rebuild.** Run `php artisan filament:assets` after updating (`vite` `8.4.6` rebuilt `resources/dist/`, adding load-on-request `filament-qr-code-zxing.js` and `zxing_reader.wasm`).

## From 1.4.3 to 1.5.0

Run `php artisan filament:assets`. The updated JavaScript, CSS, and Blade views include collector validation parity, bounded `repeat(n)` sequence offline queueing, and Station Listener fallback/focus fixes.

- **New config key (non-breaking default).** `hardware_scanner.fallback_exclude_search_and_password` defaults to `false` (matching `1.x`). Copy it into a published `config/qr-code.php` if you want `fallbackToAnyInput()` to skip `search` and `password` inputs, or call `->fallbackExcludeSearchAndPassword()` per listener.
- **Collector parity & hook ledger deduplication.** `QrCollectAction` now shares `normalizeWith()`, `gs1()`, `itemRules()`, `validateItemUsing()`, and `keepInvalid()` with `QrCollector`. `handleCollectorScan($code, $scanId, $queuedAt)` is now automatically deduplicated in `ScanLedger` (no manual `ScanReplay::once()` required for the hook itself; keep `ScanReplay::once()` only for custom scopes shared outside the hook).
- **Bounded `repeat(n)` sequence offline queue.** Static `repeat(int $n)` steps on server-checked `QrScanSequence` components now queue offline in `OfflineMode::Queue`. Sequences with `when()`, `optional()`, `continuous()`, open-ended `repeat()`, or closure-counted `repeat(Closure)` still degrade to `OfflineMode::Block`.
- **Render cache container binding.** `QrRenderCache` is now container-bound and honors `qr-code.generator.cache_store` when set (previously ignored unless overridden via `QrCodeService::cacheStore()`). Verify your configured store is reachable if you set `generator.cache_store`.
- **Opt-in `zxing-wasm` decoder.** `html5-qrcode` remains the default non-native decoder in `1.x`. Apps that opt into `resources/js/zxing-wasm-decoder.js` must self-host or serve `zxing_reader.wasm` and allow `'wasm-unsafe-eval'` in `script-src` CSP; see [docs/recipes/zxing-wasm-decoder.md](docs/recipes/zxing-wasm-decoder.md).
- **Opt-in strict GS1 linters.** `Gs1::parse()`, `Gs1::build()`, `DigitalLink::parse()`, and `->gs1()` accept `strict: true` to enforce time linters, ISO codes, and AI `req=`/`ex=` pairing rules. Default `strict: false` is unchanged.
- **New translations.** If you published `lang/vendor/filament-qr-code`, copy `gs1_invalid_time`, `gs1_invalid_iso_code`, `gs1_missing_required_ai`, and `gs1_exclusive_ai` into each locale.
- **Published views check.** If you published `collector/items.blade.php`, `qr-collector-modal.blade.php`, `sequence/step.blade.php`, `sequence/step-chip.blade.php`, or `sequence/step-value.blade.php`, sync them with the package copies.

## Preparing for 2.0

These breaking defaults and changes are planned for `2.0` (none change in `1.7.x`). Run `php artisan qr-code:doctor --2.0` to spot settings that will tighten:

- `hardware_scanner.fallback_to_any_input` will default to `false` (use `fallbackToAnyInput(true)` to keep the old behavior, or `fallbackExcludeSearchAndPassword()` in `1.x`).
- `generator.logo_base_paths` will default to `[storage_path('app/qr-logos')]`.
- `image_route.ttl`, `image_route.throttle`, and `image_route.strict_colors` will default to finite expiration, rate limiting, and `#rrggbb` (`true`).
- `QrCollector` will reject invalid codes by default (`keepInvalid()` stays opt-in).
- `Support\QrZipArchive` (`@internal`, `@deprecated`) is scheduled for removal in favor of `Rendering\QrZipArchiver::pack()`.
- `zxing-wasm` will replace `html5-qrcode` as the default non-native camera decoder fallback in `2.0`, while `html5-qrcode` remains selectable via `CameraDecoder::Html5Qrcode`. `chillerlan/php-qrcode` was evaluated and remains a no-go for `1.x`.

### `zxing-wasm` migration checklist (opt-in in `1.6+`, default in `2.0`)

1. Publish the WebAssembly binary: `php artisan vendor:publish --tag=filament-qr-code-wasm` (or set `qr-code.camera.zxing_wasm_url` to a hosted URL).
2. Allow `'wasm-unsafe-eval'` in your `script-src` Content Security Policy header.
3. Opt in globally with `qr-code.camera.decoder => 'zxing-wasm'` or per component with `->decoder(CameraDecoder::ZxingWasm)`.
4. Run `php artisan qr-code:doctor --2.0` to verify asset freshness, MIME/CSP notes, and URL scheme safety.
5. See [docs/recipes/zxing-wasm-decoder.md](docs/recipes/zxing-wasm-decoder.md) for custom bundling and troubleshooting.

## From 1.4.2 to 1.4.3

Run `php artisan filament:assets`. The updated JavaScript and sequence views fix keyboard focus continuity across queued/halted `QrScanSequence` steps and show the editable replacement input (instead of the pending badge) when a step halts.

- **Published views check.** If you published `resources/views/vendor/filament-qr-code/components/qr-scan-sequence.blade.php` or `sequence/step-value.blade.php` (or `sequence/step-chip.blade.php` from 1.4.2), sync those changes so halted steps expose their replacement input and keyboard focus stays inside the sequence.

## From 1.4.1 to 1.4.2

Run `php artisan filament:assets`. The updated JavaScript and CSS add offline queue support for linear `QrScanSequence` components and update the bundled `html5-qrcode` decoder (`2.3.9`).

- **Sequence offline queue is opt-in and linear-only.** `OfflineMode::Queue` / `->queueWhenOffline()` now queues statically linear, server-checked `QrScanSequence` components (`haltOnFailure` policy with Retry, Skip, Discard, and deferred completion). Sequences with `when()`, `optional()`, `repeat()`, or `continuous()` still degrade to `block`, and client-only sequences fall back to `banner`.
- **New nullable `$replay` property on `ScanSequenceCompleted`.** Existing listeners keep working because `public ?ScanReplayContext $replay = null` is appended at the end of the constructor. `onStepAccepted()`, `onStepRejected()`, and `onCompleted()` hooks can also request `$scanId` or `$replay` (`?ScanReplayContext`).
- **New translations.** If you published `lang/vendor/filament-qr-code`, copy `queue_skip`, `queue_skip_aria`, `queue_halted`, and `queue_announce_halted` into each locale.

## From 1.4.0 to 1.4.1

Run `php artisan filament:assets`. The scanner, collector, and sequence JavaScript adds opt-in multi-code frame decoding, sequence camera cooldown, and collector hardware-burst and camera-cleanup fixes.

- **Multi-code per frame is opt-in.** Nothing changes on existing surfaces until you call `->multiCode()` or set `qr-code.camera.multi_code`. If you published `config/qr-code.php`, copy `camera.multi_code` (`false`) in if you want to customize it.
- **Largest barcode wins in single-code mode.** When using native `BarcodeDetector` without `multiCode()`, frames containing multiple codes now select the detection with the largest bounding-box area instead of the first detection returned by the browser.
- **New translation.** If you published `lang/vendor/filament-qr-code`, copy `announce_batch_added` into each locale.

## From 1.3.3 to 1.4.0

Run `php artisan filament:assets`. The scanner, collector and station listener JavaScript gains the offline queue.

- **Nothing changes unless you opt in.** The default `qr-code.scan.offline` is still `banner`. `queueWhenOffline()` or `offline(OfflineMode::Queue)` turns the queue on per field; `queue` is a new value for `scan.offline`.
- **New config keys.** `qr-code.scan.queue.max_items`, `ttl_minutes`, `storage`, `submit_guard`, and `ledger.store`, `ledger.ttl_minutes`, `ledger.max_age_minutes`, `ledger.lock_seconds`. If you published `config/qr-code.php`, copy the `scan.queue` block in if you want to change them.
- **The ledger cache store must be shared and support locks.** `ledger.store` (`null` uses the default store) keeps processed scan ids. Do not use an `array` or `null` driver: they forget ids between requests. A store without lock support refuses scans sent with an id (`ledger_unavailable: true`). `php artisan qr-code:doctor` checks this.
- **No migration.** The ledger is cache-backed. Held scans live in the browser.
- **New translations.** If you published `lang/vendor/filament-qr-code`, copy the new `queue_*`, `scan_replay_expired` and `scan_ledger_unavailable` keys.
- **Scan sequences do not queue.** Queue mode becomes `block` for `QrScanSequence`.

## From 1.3.2 to 1.3.3

Run `php artisan filament:assets`. The scanner JavaScript now waits for an in-flight camera start before an image upload, and Escape inside an open scanner modal no longer closes a parent Filament action modal or slide-over.

- **`FilamentQrCodeServiceProvider::resetAssetsRegistration()` is removed.** It was an internal test helper. Assets now register once per application container. Call nothing in its place.
- **Doctor warns on a bad offline mode.** `qr-code:doctor` warns when `qr-code.scan.offline` is not `banner`, `block`, or `off`. Valid installs are unchanged.

## From 1.3.1 to 1.3.2

Run `php artisan filament:assets`. The scanner JavaScript now sizes the reticle from a scan region, and a re-render that drops `scanRegion` clears the previous box.

- **Presets and scan region are opt-in.** `->preset()` and `->scanRegion()` change nothing until you set them. A published `config/qr-code.php` that omits `camera.preset` and `camera.scan_region` keeps the previous camera defaults. Copy those two keys in if you want to set them.
- **`ScannerPreset::Gs1` does not parse labels.** It only tunes the camera (`formats`, `fps`, `scanRegion`, `preferRearCamera`, `cameraControls`). Keep `->gs1()` for parsing.
- **Offline banner is on by default.** While the browser is offline, camera surfaces show a notice. Scans are not blocked unless you call `->blockWhenOffline()` or set `qr-code.scan.offline` to `block`. `off` hides the banner. If you published `config/qr-code.php`, copy `scan.offline`.
- **New translations.** German, French, Spanish, Dutch, and Malay sit beside English and Indonesian. If you published `lang/vendor/filament-qr-code`, copy the new locale files and the new `offline_banner`, `offline_blocked`, `rejection_reasons`, and `fake_scan_accepted` keys.

## From 1.2.0 to 1.3.0

- **Print stylesheet.** Run `php artisan filament:assets` so the Avery-style label sheet CSS is published. If you published the `ui` translations, copy the new `print_labels`, `print_labels_bulk`, `print_sheet`, `no_labels`, `print_qr_alt` and `print_barcode_alt` keys. Existing `.filament-qr-label-sheet` / `.filament-qr-label` / `.filament-qr-no-print` markup still works.

- **New barcode types.** `BarcodeType` gains `DataMatrix`, `Gs1DataMatrix`, `Pdf417` and `Pdf417Compact`. Code that covers every case with a fixed lookup breaks on them, the same way `Gs1128` did in 1.2: a `match ($type)` without `default` throws `UnhandledMatchError`, and an array keyed by `$type->value` has no `'datamatrix'`, `'gs1-datamatrix'`, `'pdf417'` or `'pdf417-compact'` entry. Add the cases, or skip the new ones with `array_filter()`.

## From 1.1.2 to 1.2.0

Run `php artisan filament:assets`: the scanner JavaScript changed.

- **Optional sequence steps.** A camera or gun scan that fails an optional step now keeps walking through later optional steps until one accepts the code, or a required step rejects it. A sequence with two optional steps in a row (`lot`, `note`, then `serial`) used to reject a serial scanned at `lot` when `note` did not accept it. That serial now lands on `serial`, and `skipped` is `['lot', 'note']`. Typed corrections still stay on the step that was edited.
- **Typed `rejectWhen()`.** A typed or pasted value that matches `rejectWhen()` is cleared before the field's other `afterStateUpdated()` hooks run. Those hooks used to see the rejected value and then the field was emptied. They now see an empty value. Camera and gun scans are unchanged.
- **Live `repeat()` counts.** A counted repeat step is now checked against its count on submit and on the Done button too. A form submitted with fewer codes than the count (because the quantity was raised after the step filled), or with more (because it was lowered), fails validation on that step with "Scan at least n code(s)" or the new "This step has more than n code(s)" (`repeat_too_many`; copy it if you published the translations). `isSequenceComplete()` is false while a counted step is short. If your submit handler compared `count($serials)` with the quantity itself, or your page froze the quantity while a sequence runs, you can drop that; keep it if you want the quantity locked anyway.
- **Station Listener fallback stays in its form.** With `fallbackToAnyInput()` left on (the default), an unmatched scan fills the first empty text, search, number or textarea in the form that contains the listener. It no longer fills an input in a different form, such as a table search beside the station. A listener rendered outside a form dispatches `qr-scan-unrouted` instead of searching the page. Registered fields in `make([...])` are unchanged and are still found by name anywhere on the page. To refuse every unmatched scan, call `fallbackToAnyInput(false)`.

- **New barcode type.** `BarcodeType` gains `Gs1128`. Code that covers every case with a fixed lookup breaks on it: a `match ($type)` without `default` throws `UnhandledMatchError`, and an array keyed by `$type->value` (for example sample values per symbology for `BarcodeType::cases()`) has no `'gs1-128'` entry. Add the case, or skip it with `array_filter(BarcodeType::cases(), fn ($type) => $type !== BarcodeType::Gs1128)`.
- **Scan rejections in the error bag.** A rejected scan on a single-mode `QrScanner` now adds its message to the form's error bag under the field, and the next accepted scan clears it. If your `onRejected()` already calls `resetErrorBag()` and `addError()` for the field, you can drop that; leaving it shows the message once, not twice. Tests that asserted `assertHasNoErrors()` after a rejected scan need `assertHasErrors()`.

- **Render cache.** Keys now include a generation (`filament-qr-code:render:vN:`). The first render after upgrading misses. `flushPersistentCache()` bumps the generation and clears the in-process map. It no longer deletes entries, and the 1.1.2 `filament-qr-code:render-index` is unused. Retired entries expire with `generator.cache_ttl` (86400 seconds by default). A `cache_ttl` of `null` leaves them until you flush that store yourself. Octane clears the in-process map at the start of each request, task, and tick.

- **QR PNG backend.** QR codes use GD when the `gd` extension is loaded, and Imagick only when GD is absent. They used to prefer Imagick, so a QR PNG can look slightly different on a machine that has both. Logos and captions still prefer Imagick. 1D barcode PNGs are unchanged and still prefer Imagick. `qr-code:doctor` names GD when it is loaded.

- **`BarcodeColumn` images are signed URLs.** Each cell's `<img>` now loads `/filament-qr-code/barcode-image` (route `filamentQrCode.barcode`) instead of embedding a data URI. `BarcodeDisplay` and `BarcodeEntry` still embed the image. Call `->embedded()` on a column to keep a data URI instead. That is not Filament's `Column::inline()` layout flag (`fi-inline`). The barcode route uses the QR preview route's `qr-code.image_route` settings, so check them:
  - With a `ttl`, a table left open longer than the TTL shows broken images until the page reloads (403).
  - `throttle` now also counts barcode cells, and both routes share one bucket. A long table can hit `429` where the data URIs never did. Raise the limit or paginate.
  - A Content Security Policy with `img-src data:` but not `'self'` blocks the cells. Allow `'self'`, or the host serving the app.
  - A test that asserted `data:image/svg+xml` in a table cell should look for the `filament-qr-code/barcode-image` URL instead.
  - When signing the URL throws (no app key, say), the column falls back to a data URI.
- **Image-route middleware.** A new key, `qr-code.image_route.middleware` (default `[]`), adds class names or aliases to both image routes, after `signed` and the throttle. Nothing changes until you set it. The routes stay off the `web` group, so middleware that needs a session (like `auth` with the session guard) has no session to read. Use a stateless check, such as a token guard or your own middleware. If you published `config/qr-code.php`, copy the key, and run `php artisan qr-code:doctor`, which fails when the list is not strings.
- **Primary text contrast.** Download links, the camera icon, the sequence progress label and "Ready to scan" now use `text-primary-700` instead of `text-primary-600`. With an amber primary (Filament's default), `primary-600` small text fell below 4.5:1 on white. Dark mode is unchanged (`primary-400`). Rebuild your panel theme (`npm run build`) so Tailwind generates the new class from the package views.

- **Hardware bursts.** A burst is `min_fast_keys` gaps (3 by default) whose average is `burst_threshold_ms` or less, and no gap may be longer than three times that threshold. The old counter tallied quick pairs, so a few fast pairs in human typing could pass and one slow gap in a short code such as `DONE` from a Bluetooth gun could drop the scan. Keys typed into a textarea or a contenteditable editor stay there, unless a scan target owns that element. `minFastKeys(1)` still accepts a single fast gap.
- **Camera on load.** `QrScanSequence` and `QrCollector` without `autoStart()` no longer read the camera list when the page loads. The browser asks for the camera when Start is pressed, unless permission was already granted, so "Camera access denied or unavailable." no longer appears before Start.
- **Enter on a checked field.** On a `QrScanner` that uses `gs1()`, `rejectWhen()` or `rules()`, Enter sends the typed or pasted value first. The form submits on that same Enter only when the value is accepted. A rejected value keeps its reason.
- **Continuous mode.** Typing a code into a continuous `QrScanner` and pressing Enter is a scan (source `manual`). It used to be ignored.
- **Sequence errors.** A failed submit shows the message under the sequence (`data-qr-part="sequence.errors"`). A published sequence view that omits `filament-qr-code::components.sequence.errors` still hides it. The message clears when that step accepts a scan and when the sequence resets.
- **Empty values.** `normalizeUsing()` skips an empty value, so a `fn (string $code)` normalizer no longer receives `null` when the field is cleared or a typed value is rejected.
- **Filament 5.12.** An `afterStateUpdated()` hook added after `QrScanner::gs1()` or `rejectWhen()` no longer replaces the typed-value hook those methods put first. On 5.12 that next hook used to take its slot, so a pasted GS1 label stayed raw and a typed `rejectWhen()` value was not cleared.

## From 1.1.1 to 1.1.2

Nothing to change in application code. No asset rebuild.

- **Render cache.** `FilamentQrCode::flushPersistentCache()` deletes render-cache entries and the in-process map. Other keys in that cache store stay. Cache keys changed, so the first render after upgrading misses. Entries written before this release are not in the new index: with the default `cache_ttl` of 86400 seconds they expire on their own. A `cache_ttl` of `null` (keep forever) leaves those old entries until you flush that store yourself.
- **Replacing a logo or font file** changes the cache key (mtime and size). You no longer need to flush just because the file changed.
- **Image route.** Preview responses are `Cache-Control: private` and do not set a session cookie. If a shared cache stored older `public` responses, purge those URLs. The route is no longer in the `web` group.
- **ZIP export.** Entry names are basenames. `labels/sku.svg` is stored as `sku.svg`. A second file that lands on the same name is `sku-2.svg`.
- **`qr-code:doctor`.** A default install now prints warnings for `fallback_to_any_input` and for an image route with no `ttl` and no `throttle`. Those warnings do not fail the command.

## From 1.1.0 to 1.1.1

Nothing to change in your code. Run `php artisan filament:assets` so the updated scanner JavaScript is published (camera fields that allow QR alongside 1D formats now use a square decode box).

- **`rejectWhen()` also runs as a server scan check.** Camera and gun scans it rejects are now rejected before they are accepted, so they are announced as rejected only and the state stays empty. Typed values are still checked after the state update, as before.

## From 1.0.3 to 1.1.0

Nothing to change in your code. 1.1.0 adds 1D barcodes (`BarcodeDisplay`, `BarcodeEntry`, `BarcodeColumn`, `BarcodeService` and `FilamentQrCode::barcode()`); see [Barcodes](docs/barcodes.md).

- **New dependency.** `tecnickcom/tc-lib-barcode` `^2.17` (LGPL-3.0-or-later) is installed with the package. Run `composer update mmuqiitf/filament-qr-code -W` if Composer needs to resolve it.
- **No new assets.** The published JavaScript and CSS are unchanged, so `php artisan filament:assets` is not required.

## From 1.0.2 to 1.0.3

Nothing to change in your code. 1.0.3 adds tooling and docs only.

- **Filament `^5.8.3`.** Every `filament/*` requirement is now `^5.8.3` (was `^5.0`). Composer already refused 5.0 to 5.8.2 because of security advisories, so any app that could install 1.0.2 resolves 1.0.3 the same way. If Composer reports a conflict, you had those advisories ignored and should run `composer update "filament/*"`.
- **`qr-code:doctor` exits non-zero when assets are not published.** It now compares the published `public/` copies with the package build: missing files are a `[FAIL]` and outdated copies are a `[WARN]`. It also fails on an invalid `qr-code.image_route` `ttl`, `throttle` or `strict_colors` value. If you run the doctor in CI or a deploy script, run `php artisan filament:assets` before it.

## From 1.0.1 to 1.0.2

Nothing to change in your code. Run `php artisan filament:assets` so the updated scanner JavaScript is published.

`QrScanner` fields now announce scans to screen readers through a visually hidden polite live region, as the collector and scan sequence already did. To keep a field silent, call `->announcements(false)`. If you published `lang/vendor/filament-qr-code`, copy the new `announce_field_added` key from the package's `ui.php`.

## From 1.0.0 to 1.0.1

1.0.1 drops Laravel 11. Upgrade your app to Laravel 12 or 13 first; Laravel 11 apps stay on 1.0.0 (Composer keeps resolving 1.0.0 for them).

Otherwise nothing to change: 1.0.1 only adds opt-in keys (`generator.logo_base_paths`, `image_route.ttl`, `image_route.throttle`, `image_route.strict_colors`). If you published `config/qr-code.php`, copy the new keys from the package config when you want them — see [Image route security](docs/generating.md#image-route-security).

One behaviour fix: the image route now answers invalid input (missing `data`, out-of-range `size`, unknown `format` or `ec`, unparseable colours like `red`) with 422 instead of a 302 redirect or, for colours, a 500. If you assert on those responses, expect 422.

## From 0.6 to 1.0

1.0 removes everything 0.5 and 0.6 deprecated and changes one default. Search your app for each name below; most apps only need steps 1 and 2.

### 1. Rebuild the assets

```bash
composer update mmuqiitf/filament-qr-code
php artisan filament:assets
```

### 2. `min_fast_keys` now defaults to 3

A keyboard-wedge burst now needs three consecutive fast keystrokes before a terminator counts as a scan (it was 1). This keeps fast human typing from being taken for a scan. Every handheld gun we know of types much faster than that. If a slow or Bluetooth gun's short codes are missed, go back to the old value:

```php
// config/qr-code.php
'hardware_scanner' => [
    'min_fast_keys' => 1,
],

// or per component
QrScanner::make('sku')->minFastKeys(1);
```

The JS defaults (`createHardwareScannerHandler()`, `FilamentQrCode.router`) changed the same way.

### 3. Route name `filament-qr-code.image` is removed

Use `filamentQrCode.image`:

```php
// Before
URL::signedRoute('filament-qr-code.image', $parameters);

// After
URL::signedRoute('filamentQrCode.image', $parameters);
```

### 4. `suppressWhenGlobalListener()` and `isGlobalHardwareListenerActive()` are removed

The input router has given every burst exactly one owner since 0.5, so these did nothing. Delete the calls:

- `->suppressWhenGlobalListener(...)` and `isSuppressedWhenGlobalListenerActive()` on every scan surface;
- the `suppressWhenGlobalListenerActive:` argument of `hardwareScanner(...)` (if you passed `minFastKeys` positionally, it is now the 7th argument; use the named argument);
- `window.FilamentQrCode.isGlobalHardwareListenerActive()` in your JS;
- the `suppressWhenGlobalListenerActive` / `suppressWhenGlobal` payload keys, if you read them.

### 5. `QrScanSequence::statePathPrefix()` is removed

The flat per-step paths (`data.step`, `data.employee`, …) now always follow the schema's `statePath()`, so they can no longer point outside the form. Remove `->statePathPrefix(...)`; the "scans will be lost on submit" warning (`prefixMismatchWarning()`, `ui.sequence_prefix_mismatch`) is gone with it. If you set a prefix different from the schema `statePath()`, give the sequence its own `->statePath()` and read it with `mergeSequenceState()`.

### 6. `LogQrCodeScan` is now `LogQrCodeScanListener`

```php
// Before
use Mmuqiitf\FilamentQrCode\Listeners\LogQrCodeScan;

// After
use Mmuqiitf\FilamentQrCode\Listeners\LogQrCodeScanListener;
```

Only code that references the class (to unregister it, or in an `Event::fake()` assertion) needs the change; the package registers it for you.

### 7. `QrCodeDisplay::getQrSvgOrDataUri()` is removed

It returned the same value as `getQrDataUri()`. Rename the call, including in published `qr-code-display` views (`$getQrSvgOrDataUri()` becomes `$getQrDataUri()`):

```php
// Before
$uri = $display->getQrSvgOrDataUri();

// After
$uri = $display->getQrDataUri();
```

### 8. `QrCodeService` subclasses

Only if you extend `QrCodeService`: the protected `applyLogo()`, `applyTextOverlay()`, `readPersistentCache()` and `writePersistentCache()` methods and the protected static `$renderCache` property are gone, with no shims. Override `generate()` or wrap the service instead.

### `@internal` members

Some classes and methods are now tagged `@internal` (see [Public API and `@internal`](docs/reference.md#public-api-and-internal)). They still work, but they are no longer covered by semver. If you call one from app code, move to the documented API.

### `bacon/bacon-qr-code` 3.0.4 or newer

The package now requires `bacon/bacon-qr-code` `^3.0.4`. If your lock file has an older 3.0.x, `composer update mmuqiitf/filament-qr-code --with-dependencies` updates it.

### Behaviour changes

- An inline `QrCollector` now calls `handleCollectorScan($code)` on the host Livewire component when it defines that method, as documented. Before 1.0 it always dispatched the `qr-collector-item-added` window event instead. The event is no longer dispatched when the hook exists, so code that forwarded it to the same method is now dead; remove it.

- `generator.cache_ttl => false` now really turns the persistent render cache off. Before 1.0 it cached forever, like `null`. If you set `false` and relied on that, set `null` instead.

- `validateAllUsing()` now also runs when a counted step (`repeat(n)`) is finished early with `finishWith()`. A failing whole-set check reports its own message and jumps to (or restarts from) the invalid step, like a failed completion, instead of the generic "needs n codes" message. When the whole set passes, the count message stays.
- `->pipe()` stages (and every step check) see the same `$values` live and on submit: the active steps before the step, plus the codes scanned before this one in a repeat step. On submit they used to see the whole form.
- The camera stops while the page is hidden (a locked phone, a background tab) and starts again when the page is visible, unless the operator stopped it in between.
- The scanner modal's overlay is now positioned by the package stylesheet, so it covers the viewport even when the panel theme does not `@source` the package views.
- Camera errors are translated and no longer show the raw browser error text. If you published `ui.php`, add the new keys (`camera_*`, `announce_*`; see the [changelog](CHANGELOG.md)); missing keys fall back to the key name. `ui.loading_camera` is gone.
- The collector, collect-action modal and scan sequence announce accepted and rejected scans to screen readers. If you override the `qr-collector`, `qr-collector-modal` or `qr-scan-sequence` views, include `filament-qr-code::components.announcer`. The sequence rejection text is no longer `role="alert"`.

## From 0.5 to 0.6

Most apps only need the first two steps.

### 1. Rebuild the assets

```bash
composer update mmuqiitf/filament-qr-code
php artisan filament:assets
```

The scanner and sequence scripts changed (runtime control, the shared input router). Stale assets in `public/` keep the old behaviour.

### 2. Republish customised views

If you published the package views, republish them and re-apply your changes:

```bash
php artisan vendor:publish --tag=filament-qr-code-views --force
```

The views are now split into one file per part (`components/scanner/*`, `components/sequence/*`). The scanner's `x-data` no longer embeds the options (they're on `data-qr-options`), and the sequence has a new wrapper `<div data-qr-options>`. An old full-view override keeps the old markup and will miss runtime control.

Keep only the files you changed under `resources/views/vendor/filament-qr-code/components/`. Before reaching for a view, check whether `extraAttributes()`, the `--fi-qr-*` CSS variables or a `QrCodeRenderHook` covers it: those survive upgrades. See [the styling recipe](docs/recipes/styling.md).

### 3. `ScanResult::$record` can be any value

`$record` is now typed `mixed`: `lookupUsing()` may return an array, a DTO or a model. If your code reads `$result->record->getKey()`, use `$result->recordKey()`: the model key, else `id` or `key` from an array or object record:

```php
// Before
$id = $result->record?->getKey();

// After
$id = $result->recordKey();
```

Code that only uses `lookup(Model::class, ...)` still gets a model.

### 4. `normalizeUsing()` runs before the checks

A scanner's `normalizeUsing()` used to clean only the stored value. It now also runs on the server before the rules, the lookup and stages, so a lookup sees the normalized code. If you relied on the raw code in a rule, normalize inside the rule instead, or use `normalizeWith()` presets, which run identically in the browser and on the server.

### 5. Route name `filament-qr-code.image` is deprecated

The signed image route is `filamentQrCode.image`. The kebab-case `filament-qr-code.image` still generates the same URL but is a deprecated alias and will be removed in 1.0:

```php
// Before
URL::signedRoute('filament-qr-code.image', $parameters);

// After
URL::signedRoute('filamentQrCode.image', $parameters);
```

### Smaller changes

- An optional step whose check fails now also gives way to a following repeat step (`po, sku, lot?, serials` works). Workarounds that put the optional step last can go.
- Scanner options (`continuousDisplay()`, `pauseOnReject()`, `repeat()` counts, …) now follow the server on every re-render. Workarounds that re-mount the field with a changing `wire:key` can go.
- `QrScanSequence::make()` runs `setUp()` and `configureUsing()` callbacks; sequences with a state path fill to `[]`.
- `ScanAccepted` / `ScanRejected` / `ScanSequenceCompleted` gained optional fields (`statePath`, `livewireClass`, `livewireId`, `sequence`, `values`). Listeners that build these events themselves (tests) keep working: the new constructor arguments are optional.
