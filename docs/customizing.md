# Extending and customizing scan fields

Everything here is opt-in. A field that uses none of it behaves and renders exactly as before.

Worked examples: [POS checkout](recipes/pos.md) · [Goods receiving](recipes/warehouse.md) · [Work-order station](recipes/manufacturing.md) · [Label generator page](recipes/generator-page.md) · [Custom inputs](recipes/custom-input.md) · [Styling](recipes/styling.md).

## Find records yourself: `lookupUsing()`

```php
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanner;

QrScanner::make('sku')
    ->lookupUsing(fn (string $code) => Http::get("https://erp.test/items/{$code}")->json() ?: null);
```

The resolver replaces `lookup()` on that field. Return the record as a model, an array or an object. Return `null` or `false` to reject the scan with the usual "no record" message. The record then reaches `onScanned()`, `validateUsing()` and your stages. `ScanResult::$record` is typed `mixed`, and `recordKey()` reads `getKey()`, `id` or `key`.

To run the resolver only when the model lookup finds nothing, pass `fallback: true`:

```php
->lookup(Product::class, 'sku')
->lookupUsing(fn (string $code) => LegacyProduct::firstWhere('code', $code), fallback: true)
```

`lookup()` also takes closures for its model and column, for example `->lookup(fn (Get $get) => $get('type') === 'box' ? Box::class : Product::class)`.

Sequence steps work the same way. The resolver gets `$code`, `$values` (the other steps' values) and `$step`:

```php
use Mmuqiitf\FilamentQrCode\Support\ScanStep;

ScanStep::make('serial')->lookupUsing(fn (string $code, array $values) => Serial::forPo($values['po'])->firstWhere('number', $code))
```

## Clean codes: `normalizeWith()` and `normalizeUsing()`

```php
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanner;

QrScanner::make('sku')
    ->normalizeWith(uppercase: true, stripPrefix: [']C1', 'SKU:'])   // trim is on by default
    ->normalizeUsing(fn (string $code) => str_replace(' ', '-', $code));
```

- `normalizeWith(trim: true, uppercase: false, stripPrefix: ...)` presets run in the browser too, so duplicate detection and step matching see the cleaned code. They run trim first, then strip the first matching prefix, then uppercase.
- `normalizeUsing()` runs on the server after the presets, before rules, lookup, closures and stages.
- On sequences, `normalizeWith()` applies to every step. Then `normalizeStepUsing()` runs, then the step's own `ScanStep::normalizeUsing(fn (string $code, array $values) => ...)`.
- On collectors (`QrCollector` and `QrCollectAction`), `normalizeWith()` is the same preset API. It runs in the browser before duplicate detection and again on the server before `gs1()`, `itemRules()`, and `validateItemUsing()`. `normalizeUsing()` is still a scanner and sequence API.

## Custom check stages: `pipe()`

```php
use Mmuqiitf\FilamentQrCode\Contracts\ScanCheckStage;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanner;
use Mmuqiitf\FilamentQrCode\Support\ScanCheckContext;
use Mmuqiitf\FilamentQrCode\Support\ScanStep;

final class RejectOutOfStock implements ScanCheckStage
{
    public function __construct(private Inventory $inventory) {}   // resolved from the container

    public function check(ScanCheckContext $context): bool|string|null
    {
        return $this->inventory->has($context->record) ?: 'No stock left.';
    }
}

QrScanner::make('sku')->lookup(Product::class, 'sku')->pipe(RejectOutOfStock::class);
ScanStep::make('sku')->pipe(new RejectOutOfStock(app(Inventory::class)));
```

Stages run after the built-in rules, the lookup and the `validateUsing()` closures, in the order you add them. The first failing stage stops the scan. `true`/`null` passes, `false` rejects with the default message, and a string rejects with that message. A stage that throws rejects the scan as "could not be checked" and is reported. `ScanCheckContext` carries `code`, `source`, `record`, `component`, and for sequences also `step` and `values`. Stages also re-run when the form is submitted.

There is no config list of global stages. Use Filament's `configureUsing()` instead:

```php
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanner;

// AppServiceProvider::boot()
QrScanner::configureUsing(fn (QrScanner $scanner) => $scanner->pipe(RejectOutOfStock::class));
```

## Normalize live scans

`scanFormat()` / `onScan()` / `onStepScanned()` never run on live camera or hardware scans — they are programmatic-only. Normalize live values instead:

```php
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanSequence;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanner;

QrScanner::make('sku')
    ->normalizeUsing(fn ($rawValue) => strtoupper(trim((string) $rawValue)));

QrScanSequence::make([...])
    ->normalizeStepUsing(fn ($rawValue) => strtoupper(trim((string) $rawValue)));
```

Filament's `afterStateUpdated()` works too. Reject bad live scans with `->rejectWhen(fn ($state) => ..., 'message')`, which clears the value before the field's other `afterStateUpdated()` hooks see it and dispatches `qr-scan-rejected`.

## Drive scans programmatically

Pair the programmatic-only hooks with their triggers in custom flows and tests:

```php
$scanner->formatScannedValue($raw); // runs scanFormat()
$scanner->triggerOnScan($value);    // runs onScan()
$sequence->formatScannedValue($raw);
$sequence->triggerOnStep($fieldKey, $value); // runs onStepScanned()
```

Every `handleScan()` / `triggerOnScan()` call also fires a `QrCodeScanned` event.

## Audit scans

Live scans stay client-side until they reach the server. Flip `audit.enabled` on to log server-observed scans through your log stack (`audit.channel`, default stack), or listen yourself:

```php
use Illuminate\Support\Facades\Event;
use Mmuqiitf\FilamentQrCode\Events\QrCodeScanned;

Event::listen(QrCodeScanned::class, function (QrCodeScanned $event): void {
    logger()->info("Scanned {$event->code} via {$event->source}");
});
```

The event carries `code`, `source`, `field`, and `context`. When the scan came with a scan id, `context` also has `scan_id`, `queued_at` and `replayed`, and the audit log includes them.

## Scan ids and exactly-once side effects

A scan the browser sends twice must not be applied twice: a response can be lost after the server already handled the scan, and a held-back scan is sent again later. Give `handleScan()`, the station listener's `handleGs1Scan()`, or the collector's `handleCollectorScan()` a `scanId` (a UUID) and the server remembers its outcome:

```php
$field->handleScan(code: 'SKU-1', source: 'hardware', scanId: (string) Str::uuid());
```

Send the same id again and the server skips `onScanned()`, `onRejected()`, `ScanAccepted`, `ScanRejected`, `QrCodeScanned` and the audit log, writes the recorded result to the field again (state, GS1 fill, `afterStateUpdated()`, and the looked-up record on `acceptScan()`) so the browser converges, and returns the recorded payload with `duplicate: true` plus a `ScanReplayDeduplicated` event. The replay uses the source from the first request, not the retry. Keep `afterStateUpdated()` free of external side effects and put them in `onScanned()`. If a callback throws, the id is not remembered and a retry is processed. `in_flight: true` means another request is still processing the id.

Pass `queuedAt` (ISO 8601) for a scan held back before it was sent. One older than `scan.queue.ledger.max_age_minutes` is rejected with a translated message and does not change the field, unless that scan id was already processed: a later retry is still a duplicate, even after the window. The window is the time the browser claims; omitting `queuedAt` skips it. A missing or malformed id means no deduplication. Ids are scoped to the signed-in user (guard and model) or, for a guest, the session, plus the component. A request with neither does not share a ledger with other anonymous requests. Ids are deduplicated through the cache, so set `scan.queue.ledger.store` to a store all your web workers share (`null` uses the default store), or bind your own `Contracts\ScanLedger`. `php artisan qr-code:doctor` checks this. The store needs lock support (redis, database, memcached, dynamodb, file): on one without it, a scan sent with an id gets a final `ledger_unavailable: true` answer with a translated message, and the doctor warns (fails when `scan.offline` is `queue`). A `ScanReplay::once()` that throws `ScanReplayInFlightException` inside `onScanned()` restores the field and answers `in_flight: true`; the browser queue sends the scan again later.

For side effects the funnels do not cover, wrap them in `ScanReplay::once()`. It takes the id from the `$scanId` or `$replay` argument that `onScanned()`, `onRejected()`, `onStepAccepted()`, `onStepRejected()`, and `onCompleted()` can ask for:

```php
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanner;
use Mmuqiitf\FilamentQrCode\Support\ScanReplay;

QrScanner::make('sku')
    ->onScanned(function (string $code, ?string $scanId): void {
        ScanReplay::once($scanId, fn () => StockMovement::create(['sku' => $code]), scope: 'stock-movement');
    });
```

It returns `true` when the callback ran and `false` when that id was already finished for that `scope`. If another request still holds the id, it throws `ScanReplayInFlightException` so you can retry: `false` does not mean the callback is still running. A `null` id always runs.

## Step closures get `$get`, `$values` and `$step`

`label()`, `optional()`, `sticky()`, `allowDuplicates()` and lookup model/column closures on a `ScanStep` are evaluated by the sequence. That gives them Filament's usual injections (`$get`, `$set`, `$livewire`, `$record`) plus `$step` and, if they ask for it, `$values`:

```php
use Mmuqiitf\FilamentQrCode\Support\ScanStep;

ScanStep::make('lot')->optional(fn (array $values) => ! Product::find($values['sku'] ?? null)?->tracksLots)
ScanStep::make('box')->label(fn (Get $get) => $get('mode') === 'inbound' ? 'Inbound box' : 'Box')
```

While `$values` are being read, a closure that asks for them again gets `[]`, so labels that read values can't recurse.

## Step hooks: `onStepAccepted()` / `onStepRejected()`

```php
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanSequence;
use Mmuqiitf\FilamentQrCode\Support\ScanResult;

QrScanSequence::make([...])
    ->onStepAccepted(fn (string $step, ScanResult $result, array $values) => Log::info("{$step}: {$result->code}"))
    ->onStepRejected(fn (string $step, ScanResult $result) => Notification::make()->danger()->title($result->message)->send());
```

Hooks are for side effects only. Their return value is ignored, and they can't change whether a scan passes or its message. An exception thrown in a hook is reported and doesn't affect the scan. They get `$step`, `$result`, `$code`, `$record`, `$source` and `$values`.

## Richer events

`ScanAccepted` and `ScanRejected` carry `statePath`, `livewireClass` and `livewireId`. Sequence step events also carry `sequence` (the sequence state path) and `values`. Their `statePath` is the step's own path, for example `data.receipt.sku`. `ScanSequenceCompleted` carries `livewireClass`, `livewireId` and nullable `replay` (`ScanReplayContext`). The `QrCodeScanned` context gains `state_path`. All new fields are optional constructor arguments, so existing listeners keep working.

## Macros

`QrScanner`, `QrScanSequence`, `QrCollector` and `ScanStep` are macroable:

```php
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanner;
use Mmuqiitf\FilamentQrCode\Support\ScanStep;

QrScanner::macro('sku', fn () => $this->lookup(Product::class, 'sku')->normalizeWith(uppercase: true));
ScanStep::macro('serial', fn () => $this->repeat()->allowDuplicates(false));
```

## Reusable field classes: `make:qr-scan-field`

```bash
php artisan make:qr-scan-field SkuScanner              # extends QrScanner
php artisan make:qr-scan-field ReceivingSequence --sequence
php artisan vendor:publish --tag=filament-qr-code-stubs  # customise the stubs
```

This creates `app/Filament/Forms/Components/{Name}.php` with a `setUp()` stub. It refuses to overwrite an existing file unless you pass `--force`. Published stubs in `stubs/filament-qr-code/` take precedence over the package's.

## Print sheets

For table-driven Avery-style sheets (QR + barcode, Digital Link, presets), see [Label printing](printing.md). The CSS classes `.filament-qr-label-sheet` / `.filament-qr-label` still layout a hand-built three-per-row sheet, and `.filament-qr-no-print` plus the camera UI hide themselves in print. Generator look (`size()`, `margin()`, `color()`, `backgroundColor()`, `errorCorrection()`, `caption()`, `withText()`, `logo()`) is in [generating.md](generating.md#qr-generator-components); `withText()` / `logo()` force PNG output.

## Styling

- **Extra attributes**: `->extraAttributes(['class' => 'my-scanner', 'data-test' => 'sku'])` merges onto the root of the scanner, sequence and collector.
- **Offline queue parts** (`queueWhenOffline()`): `queue`, `queue.status`, `queue.headline`, `queue.badge`, `queue.failed-toggle`, `queue.failed`, `queue.failed-item` and `queue.submit-notice`, with `fi-qr-queue*` classes. The state-dot colours come from Filament's `--warning-*`, `--primary-*`, `--success-*`, `--danger-*` and `--gray-*` variables. The scanner, collector and sequence roots have `data-qr-queue-pending="true"` while scans are held. Collector rows still waiting are `collector.pending-item` (`fi-qr-collector-pending`); sequence steps show `sequence.step-pending` (`fi-qr-sequence-step-pending`) and `sequence.step-halted` (`fi-qr-sequence-step-halted`), plus `fi-qr-sequence-chip-pending` / `fi-qr-sequence-chip-halted` on the step chips.
- **Classes**: every part has a stable class, for example `fi-qr-scanner`, `fi-qr-scanner-input`, `fi-qr-scanner-modal`, `fi-qr-sequence-step`, `fi-qr-sequence-step-chip` and `fi-qr-collector-items`, plus a `data-qr-part` attribute such as `sequence.step-chip`.
- **CSS variables** (each defaults to the old value):

  | Variable | Default |
  |---|---|
  | `--fi-qr-viewfinder-bg` | `#000` |
  | `--fi-qr-viewfinder-radius` | `0.75rem` |
  | `--fi-qr-reticle-color` | `#22c55e` |
  | `--fi-qr-reticle-size` | `220px` (resized at runtime to the decoder crop) |
  | `--fi-qr-laser-color` | `#22c55e` |
  | `--fi-qr-flash-success` | `rgb(34 197 94)` |
  | `--fi-qr-flash-danger` | `rgb(239 68 68)` |

- **Dark mode**: package views follow the Filament panel theme (`dark` on `<html>`). Start, pause, retry and resume actions use `<x-filament::button>` so their contrast follows the panel palette. Camera overlays (loading, error, torch and zoom) stay dark on the viewfinder; they use `fi-qr-overlay` and do not flip with the theme.
- **Quiet zone**: QR and barcode images keep a light pad (`fi-qr-quiet-zone bg-white`) even in dark mode, so the symbol remains scannable against a dark panel or table. Do not add `dark:bg-gray-*` to that pad. The surrounding card or modal chrome can still be dark.

## Render hooks

```php
use Filament\Support\Facades\FilamentView;
use Mmuqiitf\FilamentQrCode\View\QrCodeRenderHook;

FilamentView::registerRenderHook(QrCodeRenderHook::SEQUENCE_STEPS_AFTER, fn () => view('receiving.legend'), scopes: 'data.receipt');
```

Available hooks: `SCANNER_START`, `SCANNER_END`, `SCANNER_MODAL_START`, `SCANNER_MODAL_END`, `SEQUENCE_START`, `SEQUENCE_END`, `SEQUENCE_STEPS_BEFORE`, `SEQUENCE_STEPS_AFTER`, `SEQUENCE_STEP_HEADER`, `COLLECTOR_START` and `COLLECTOR_END`. Scopes are the Livewire component class and the field state path. `SEQUENCE_STEP_HEADER` renders once into the Alpine step template, so it repeats on every step. Keep it static, or use Alpine expressions such as `x-text="f.label"`.

## Overriding parts of a view

The views are split into one file per part. Publish them with `php artisan vendor:publish --tag=filament-qr-code-views`, then keep only the files you change under `resources/views/vendor/filament-qr-code/components/`:

- `scanner/`: `input`, `camera-button`, `status`, `modal`, `modal-camera`, `modal-actions`
- `sequence/`: `header`, `camera-select`, `status`, `camera`, `steps`, `step`, `step-chip`, `step-value`
- `collector/`: `header`, `camera`, `items`

Parts share the parent view's variables (`$scanPayload`, `$statePath`, ...) and the Alpine scope. Keep `x-` bindings and `data-qr-*` attributes the JavaScript relies on.
