# Scanning

> Back to [README](../README.md) · [Batch collecting](collecting.md) · [Generating](generating.md) · [Reference](reference.md)

QR Scanner Fields, the Station Listener, the Scan Sequence Container, Sequential Field Scanning with `nextField()`, and the cashier POS tutorial. Vocabulary follows [CONTEXT.md](https://github.com/mmuqiitf/filament-qr-code/blob/main/CONTEXT.md).

## QR Scanner Field (`QrScanner`)

![Scanner modal with the camera open](images/scanner-modal-camera.png)

*The scanner modal with a live camera feed (Chromium fake camera shown).* See the full example app: [`app/Filament/Pages/ScannerShowcase.php`](https://github.com/mmuqiitf/filament-qr-code-example/blob/main/app/Filament/Pages/ScannerShowcase.php).

Add a QR scanner field to your form schema with camera modal and hardware scanner integration:

```php
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanner;
use Mmuqiitf\FilamentQrCode\Enums\BarcodeFormat;

QrScanner::make('sku')
    ->label('Product SKU / Barcode')
    ->formats([
        BarcodeFormat::QrCode,
        BarcodeFormat::Code128,
        BarcodeFormat::Code39,
        BarcodeFormat::Ean13,
    ])
    ->sound(true)
    ->vibrate(true)
    ->hardwareScanner(enabled: true, burstThresholdMs: 50)
    ->afterStateUpdated(function ($component, ?string $state): void {
        // Live-scan normalization belongs here: scanFormat() below never
        // runs on live camera/hardware scans (server-side hook only).
        $normalized = filled($state) ? strtoupper(trim($state)) : $state;

        if ($normalized !== $state) {
            $component->state($normalized);
        }
    });
```

Option reference:

- `formats()` — symbologies the decoder attempts. Omit only when truly unknown. With no filter the effective `fps` auto-degrades 25 → 12 against main-thread lag (explicit `fps()` always wins).
- `scanFormat()` / `onScan()` — programmatic-only hooks; they do **not** run on live camera or hardware scans. Normalize live values with `normalizeUsing()` — see [Normalize live scans](customizing.md#normalize-live-scans).
- `hardwareScanner(terminators: [...], minBarcodeLength: 2)` — burst tuning. Buffers are sanitized (STX/ETX/CR/LF stripped, mirroring `HasHardwareScanner::sanitizeScannedValue()`), IME compositions never count, and terminator-less guns flush after `scanTimeoutMs` (default 150).
- `scanRules(['min:3'])` — submit-time validation for scanned values. `rejectWhen(fn ($state) => ..., 'message')` clears bad live scans immediately and dispatches a `qr-scan-rejected` window event (with `{ message }`) so the app can notify. Camera and gun scans are checked on the server before the field accepts them, so screen readers only hear the rejection. A typed or pasted value that matches is cleared before the field's other `afterStateUpdated()` hooks run, so those hooks do not see it.
- `gs1(fill: ['01' => 'gtin', '17' => 'expires_at'], require: ['01', '17'])` — read scans as GS1 labels (raw, bracketed, AIM-prefixed, or an uncompressed Digital Link URI): the field stores the bracketed string, mapped AIs fill sibling fields, and an invalid label or a missing AI is rejected before any state is written. The same helper is on `QrCollector` (`require` only; each item is a GS1 string) and on `QrScanSequence` / `ScanStep` (per-step `fill`, with a sequence-level default). See [Scanning GS1 labels](gs1.md#scanning-gs1-labels) and [GS1 Digital Link](gs1.md#digital-link).
- `hardwareInput(scope: HardwareInputScope::Page)` — also catch wedge scans when no scan field has focus (default `Focus`: only while focused; config `hardware_scanner.default_scope`). A focused scan field always wins.
- `nextField('other')` — focuses that field after a scan (field handoff, see §4).
- `preset(ScannerPreset::Warehouse)` — bundles `formats`, `fps`, `scanRegion`, `preferRearCamera`, and `cameraControls` for `Retail`, `Warehouse`, `Inventory`, `Ticketing`, or `Gs1`. The method or `camera.preset` replaces those camera config keys (`fps`, `scan_region`, `prefer_rear_camera`, `controls`). Explicit setters still win, in either call order. `ScannerPreset::Gs1` only tunes the camera; call `gs1()` as well to parse GS1 labels.
- `fps()` / `qrbox()` / `scanRegion()` — defaults 25 / 250 / `null`. `qrbox` is a _maximum_ square/band edge, used when no region is active. `scanRegion(width, height)` replaces that box and syncs the reticle (`<= 1.0` = viewfinder ratio such as `0.85, 0.35`; integers `> 1` = pixel maxima such as `320, 140`). `scanRegion()` or `scanRegion(null, null)` clears a preset or config region. `->qrbox()` does the same when `scanRegion()` was not called.
- `preferRearCamera()` — rear heuristic, but the operator's last camera choice (stored in `localStorage`) always wins.
- `multiCode()` — opt in to decoding and handling multiple barcodes or QR codes from a single camera frame (config `camera.multi_code`, default `false`). Native `BarcodeDetector` (and custom `setDecoder()` adapters that call `config.onResults`) emit every unique hit in the frame; bundled `html5-qrcode` falls back to one hit per frame. On `QrScanner`, `multiCode()` applies only in `ScanMode::Continuous` (`ScanMode::Single` keeps the primary hit); on `QrCollector` / `QrCollectAction`, all new hits in the frame are collected with per-code cooldowns and one batched announcement; on `QrScanSequence`, out-of-order label pairs match the current step first and advance across multiple steps in one round trip.
- `offline(OfflineMode::Banner)` — default. While `navigator.onLine` is false, the surface shows an offline banner. `offline(OfflineMode::Block)` or `blockWhenOffline()` also rejects new scans until the connection returns. `offline(OfflineMode::Off)` hides the banner. Config: `qr-code.scan.offline` (`banner`, `block`, `queue`, `off`). Recent rejection reasons stay listed under the field.
- `queueWhenOffline()` (or `offline(OfflineMode::Queue)`) — on a server-checked `QrScanner`, scans made while the server cannot be reached are held in the browser and sent in order, one at a time, once it can. That covers offline and a request that failed on the way (network error, timeout, 5xx). A held scan is pending, not applied: the field changes when the server answers. Each scan carries an id, so a scan whose answer was lost is not applied twice. `offlineQueue(maxItems: 50, ttlMinutes: 60)` sets this field's limits (`qr-code.scan.queue.*`: 200 scans, 12 hours). A full queue rejects the new scan. A single field keeps only its newest held scan. Held scans live in `localStorage` per browser tab, under a key tied to the signed-in user and the field, and survive a reload; a closed tab's scans are picked up by the next tab that opens the page. When the form has a record (an edit page), the key includes it, so scans held on record A are not replayed into record B; a create form keeps the class-and-field key. `QrCollector` and `QrCollectAction` queue too when a scan waits for the server (`itemRules()`, `gs1()`, `validateItemUsing()`, or a `handleCollectorScan()` hook); see [Collector offline queue](collecting.md#offline-queue--queuewhenoffline). Statically linear and bounded `repeat(n)` server-checked `QrScanSequence` components queue step scans offline in order too — updating local `k / n` progress, supporting `finishWith()` / **Done** on `RepeatComplete::Wait`, holding completion and `autoSubmit()` until the queue drains, and halting at the head on a failing step (Retry, Skip, Discard, or rescan) — while sequences with `when()`, `optional()`, `continuous()`, open-ended `repeat()`, or dynamic `repeat(Closure)` block instead and client-only sequences show the offline banner. `QrHardwareScannerListener::make()->gs1()->queueWhenOffline()` does the same for GS1 bursts. Overview of the 1.4 queue, the ledger, config and caveats: [Offline queue and idempotent replay](offline.md).

  What the operator sees: one quiet text line under the field, with a coloured state dot ("Waiting to send" with a count, "Sending 2 of 3", "All sent", or "Sent" when some were refused), and a quiet "Held, will send automatically" hint on a single field. A scan the server refuses once it is replayed is not beeped at and does not pause a continuous field, because the operator may be gone: it goes behind a red **Failed** link, which opens a list with **Retry** and **Discard**, and the live region announces the whole run once. A retry is sent as a new scan. The failed list is kept in the browser (50 at most) until it is retried or discarded. A 419 (page expired) or 401/403 pauses sending and the line says so, with a **Reload page** or **Retry** link; the held scans are kept. Everything is translated, reachable by keyboard and screen reader, and follows Filament's light and dark colors.

  Submitting the form while scans are still held would save without them. `queueSubmitGuard(QueueSubmitGuard::Block)` (default; or `offlineQueue(submitGuard: ...)`, config `qr-code.scan.queue.submit_guard`) stops that submit and says why, `Warn` asks for confirmation once, and `Off` leaves the form alone. Native form submits are guarded automatically; add `data-qr-guard-submit` (or `data-qr-guard-submit="page"`) to non-submit `wire:click` buttons, or call `window.FilamentQrCode.submitGuard.canSubmit()` / `guardActions({ actions: [...] })` for scripted Livewire calls. The ledger cache store needs lock support; see [Scan ids](customizing.md#scan-ids-and-exactly-once-side-effects).
- `allowUpload(false)` — hides the image-file fallback.
- `beepFrequency()` / `beepDuration()` / `vibrateDuration()` — feedback tuning.

The modal lists every detected camera (switching restarts the feed and is remembered) and closes automatically after a successful camera scan. Upload scans reuse the same decoder instance.

> Hardware scanner note: all hardware consumers share one page-wide input router, so a burst is never handled twice, even with a `QrScanner`, a `QrHardwareScannerListener` and a `QrCollector` on the same page. See [Hardware routing](reference.md#hardware-routing).

## Station Listener (`QrHardwareScannerListener`)

![Cashier page driven by the station listener](images/cashier-station-listener.png)

*A hardware scanner feeds the cart through the station listener.* See the full example app: [`app/Filament/Pages/CashierCheckout.php`](https://github.com/mmuqiitf/filament-qr-code-example/blob/main/app/Filament/Pages/CashierCheckout.php).

For manufacturing stations and warehouse counters where operators shoot barcodes without touching the mouse:

```php
use Mmuqiitf\FilamentQrCode\Forms\Components\QrHardwareScannerListener;

QrHardwareScannerListener::make([
    'step',
    'employee',
    'document',
    'equipment',
])
    ->autoFocusNext(true)
    ->sound(true);
```

Add `QrHardwareScannerListener` anywhere in your schema. It intercepts hardware scanner bursts across the entire page, syncs Livewire state, and auto-advances focus. Each burst is routed to:

1. the focused input or textarea, otherwise
2. the first empty registered field (in the order passed to `make([...])`), otherwise
3. the first empty `text`, `search`, `number` input or textarea in the form that contains the listener (skipping `[data-qr-ignore]` elements and containers) — only while `fallbackToAnyInput()` is enabled (default `true`, config `hardware_scanner.fallback_to_any_input`). Inputs in other forms are left alone. A listener that is not inside a form does not fall back. `autoFocusNext()` also stays inside the active form and skips `[data-qr-ignore]` fields.

Step 3 can still catch a search or filter box that lives in that same form. Opt in to skip `search` and `password` inputs with `->fallbackExcludeSearchAndPassword()` (config `hardware_scanner.fallback_exclude_search_and_password`), or turn fallback off completely so scans only land in the focused or registered fields:

```php
use Mmuqiitf\FilamentQrCode\Forms\Components\QrHardwareScannerListener;

QrHardwareScannerListener::make(['sku', 'quantity'])
    ->fallbackToAnyInput(false);
```

When no target is found, nothing is written and the listener dispatches a `qr-scan-unrouted` window event with `{ value }`, so the app can warn the operator:

```blade
<div x-on:qr-scan-unrouted.window="alert(`No field for ${$event.detail.value}`)"></div>
```

For GS1 pallet and case labels, `QrHardwareScannerListener::make()->gs1(fill: [...], require: [...], store: 'label')` sends every burst to the server instead of into an input, fills the mapped fields (and the bracketed label into `store`) and shows a rejection under the listener. See [Scanning GS1 labels](gs1.md#hardware-scanners).

Fields are matched by their exact name — `data-field-name`, `name`, `id`, or a `wire:model` path equal to the name or ending in `.<name>` — so `sku` never matches `parent_sku`, and nested names such as `items.0.sku` work in `make([...])` and `nextField()`.

The interceptor buffers keystrokes and treats a run whose gaps average `burstThresholdMs` (default 50) or less as a scanner burst. Keys typed into a textarea or a contenteditable editor are never read as a scan, unless a scan field owns that element. On a terminator key with a long-enough buffer, it `preventDefault()`s (no accidental submit), sanitizes, and routes the value — the delivery point (field, sequence, collector, or this listener) then plays the single confirmation beep, so one burst always yields one beep. Tune `terminators` and `minBarcodeLength` to your gun's suffix.

Held-down keys (keyboard auto-repeat) never count toward a burst, so holding a key and pressing Enter is not a scan. For keyboard-heavy forms, require more keystroke gaps (averaging `burstThresholdMs` or less) before a terminator counts with `minFastKeys()` (default `3`, config `hardware_scanner.min_fast_keys`; `1` accepts a single fast gap like 0.x did):

```php
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanner;

QrScanner::make('sku')
    ->minFastKeys(3);

// or together with the other interceptor options
QrScanner::make('sku')
    ->hardwareScanner(terminators: ['Enter'], minBarcodeLength: 4, minFastKeys: 3);
```

`hardwareScanner(...)` resets every interceptor option to its signature default, so pass all the options you care about in one call (or use the dedicated setters such as `minFastKeys()` and `scanTimeout()`).

## Scan Sequence Container (`QrScanSequence`)

Sequential scanning means **one scanner driving multiple fields**: a single shared camera feed (or one handheld gun) walks through a checklist. That is `QrScanSequence`:

```php
use Mmuqiitf\FilamentQrCode\Enums\BarcodeFormat;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanSequence;

QrScanSequence::make([
    'step' => 'Operation Step',
    'employee' => 'Employee ID',
    'document' => 'Document Number',
    'equipment' => 'Equipment Code',
])
    ->fps(25)
    ->qrbox(250)
    ->formats([BarcodeFormat::QrCode, BarcodeFormat::Code128])
    ->preferRearCamera()
    ->sound(true)
    ->vibrate(true);
```

One feed, one checklist: steps auto-advance, clicking a step re-targets it, and the camera dropdown matches the single-field scanner. It renders stacked on mobile and split-screen on desktop. When the last step lands, the feed stops by itself so the button never gets stuck on "Stop".

Each step value is also written to `{schema state path}.{step}` (for example `data.step`), so a form that reads the steps as separate fields keeps working; the prefix always follows your schema's `statePath()`. Live values are normalized with `normalizeStepUsing()` (applied on read/merge; a sequence with a step normalizer checks each scan on the server, so the step list shows the normalized code) — see [Normalize live scans](customizing.md#normalize-live-scans); `scanFormat()` / `onStepScanned()` are programmatic-only — see [Drive scans programmatically](customizing.md#drive-scans-programmatically).

### Reading sequence state

Give the container its own state and read it back through helpers:

```php
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanSequence;

QrScanSequence::make(['batch_number', 'serial_number'])
    ->statePath('sequence')
    ->normalizeStepUsing(fn ($rawValue) => strtoupper(trim((string) $rawValue)));

// In your submit handler:
$sequence = /* resolve the QrScanSequence component */;
$state = $sequence->mergeSequenceState($this->form->getState());

if (! $sequence->isSequenceComplete($state)) {
    Notification::make()->title('Incomplete sequence')->warning()->send();
    return;
}
```

The container writes via `$wire.set`, syncing both the component state and the legacy prefix paths — so read with `mergeSequenceState()` and validate with `isSequenceComplete()`, never a hand-rolled `array_merge` over `$this->data`. Without `->statePath()`, `getSequenceState()` falls back to the legacy paths. `getMissingSequenceKeys()` lists what's still empty.

### Correcting a scan (unedited vs edited values)

Every step is a plain input: scans fill it, and operators can type or fix any value by hand — handy for unreadable labels. Every change syncs to the bound Livewire state and dispatches `qr-sequence-edited`. Pass `->editable(false)` to render locked read-only values instead. To flip modes live without a re-render wiping the running feed, dispatch `qr-sequence-editable` with `{ enabled }` on `window`; the component listens for it (its DOM is `wire:ignore`d so scans survive Livewire morphs).

### Checked steps and auto-submit

Describe each step with `ScanStep` to check scans on the server and submit the form once the whole set is in:

```php
use Mmuqiitf\FilamentQrCode\Enums\InvalidSequenceBehavior;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanSequence;
use Mmuqiitf\FilamentQrCode\Support\ScanStep;

QrScanSequence::make()
    ->statePath('receipt') // recommended: the key server checks use (or ->key('receipt'))
    ->steps([
        ScanStep::make('po')->label('Purchase order')->validateUsing(['regex:/^PO-\d+$/']),
        ScanStep::make('sku')->lookup(Product::class, 'sku'),
        ScanStep::make('lot')->validateUsing(['regex:/^L\d{3}$/'])->optional(),
        ScanStep::make('serial')->validateUsing(fn (string $code): ?string => str_starts_with($code, 'SN') ? null : 'Not a serial.'),
    ])
    ->validateAllUsing(fn (array $values): array => $values['po'] === $values['serial'] ? ['serial' => 'Serial repeats the PO.'] : [])
    ->onInvalidSequence(InvalidSequenceBehavior::JumpToStep) // or Restart
    ->onCompleted(fn (array $values) => /* ... */)
    ->autoSubmit()          // calls the Livewire submit() method
    ->resetAfterSubmit();   // or ->continuous() to start over after every set
```

- **One request per scan.** Each scan calls `handleStepScan` once. The server checks the step (rules, then lookup, then closures, the same pipeline as `QrScanner`), writes the value, and answers with the step to show next. A rejected scan keeps the operator on that step and shows the message. With `->multiCode()`, a frame carrying several codes sends one `handleFrameScans` batch, matches the current step first (so out-of-order barcodes on one label do not falsely reject or skip optional steps), and advances across every matched step at once.
- **Optional steps.** An optional step whose check fails gives way when the code fits the next step: the next step takes the code and the optional one stays empty. An optional step without checks accepts everything, so it never gives way.
- **Whole-set checks.** `validateAllUsing()` runs once every required step has a value. Rules are keyed by step (`['po' => 'different:serial']`); unkeyed rules apply to the last step. A closure returns `null` or `[]` to pass, a message (last step) or `[step => message]`. On failure the default (`jump_to_step`) keeps every value and asks for the failing step again (when the failing step is a repeat step and the last scan filled it, that code is dropped so the operator can scan the right one); `Restart` clears the steps.
- **Completion.** `onCompleted($values)` runs and `ScanSequenceCompleted` fires, then `autoSubmit()` calls your submit method (`autoSubmit(method: 'save')` for another name). A `ValidationException` from it lands in the error bag and the values stay.
- **Defaults** live in config `sequence`: `on_invalid` `'jump_to_step'`, `auto_submit` `false`, `submit_method` `'submit'`, `reset_after_submit` `false`, `continuous` `false`.
- **Plain sequences don't change.** Without checks, `validateAllUsing()`, `onCompleted()`, `autoSubmit()` or `continuous()`, the browser writes state itself as before and makes no request. `fields([...])` is shorthand for steps without checks.
- **Browser events.** `qr-sequence-step` (now with `skipped` and `source`), `qr-sequence-completed` (now with `submitted`), plus `qr-sequence-rejected` `{ field, value, message, source }` and `qr-sequence-invalid` `{ field, message, values }`.

- **Normal submits check too.** `$this->form->getState()` re-runs every step check (on the step's state path) and `validateAllUsing()` (reported on the last step once every required step has a value). Empty steps pass; add `required` yourself if you need it.
- **Typed corrections.** In an editable sequence with server work, an edited step is checked like a scan with source `ScanInput::Manual` (`'manual'`). It never skips an optional step or moves the current step, and a rejected edit stays visible with its message.
- **Keys.** Server checks reach the component by its key. Give the sequence `statePath()` or `key()`; if it has neither, it gets an automatic key from its step keys (`qr-scan-sequence-po-sku`) and logs a warning in the local environment, so two identical sequences on one page need explicit keys.

### Handheld scanners, sticky and repeat steps

A keyboard-wedge scanner fills the sequence without any focus: every burst goes to the current step, then the sequence moves on. If an operator focuses a step's input, the next burst goes to that step instead. While a server check is running, one burst waits and replays; any more are dropped (`qr-scan-dropped`).

```php
use Mmuqiitf\FilamentQrCode\Enums\RepeatComplete;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanSequence;
use Mmuqiitf\FilamentQrCode\Support\ScanStep;

QrScanSequence::make()
    ->statePath('picking')
    ->steps([
        ScanStep::make('po')->sticky(),                      // kept for every item
        ScanStep::make('sku')->lookup(Product::class, 'sku'),
        ScanStep::make('serials')
            ->repeat(fn (array $values): int => Product::firstWhere('sku', $values['sku'] ?? null)?->serial_count ?? 1),
        ScanStep::make('extras')->repeat()->finishWith('DONE')->optional(), // open-ended
    ])
    ->continuous();
```

- **`sticky()`** keeps the step's value when the sequence resets (`resetAfterSubmit()`, `continuous()`, `onInvalidSequence(Restart)`). After a reset the sequence starts at the first empty step. To change a sticky value, press its **Clear** button (or select the step and scan again).
- **`repeat(n)`** collects `n` codes into a list (`['P1', 'P2', 'P3']`). Every code runs the step's checks, and a code already in the list is rejected unless the step has `allowDuplicates()`. The step shows `k / n`. Each code has a small remove button for mis-scans. `n` can be a closure that receives `$values`; if it throws (say, it reads a step that has no value yet), the step acts as open-ended until it can be counted, and a warning is logged in the local environment.
- **When a repeat step is full**, config `sequence.repeat_complete` decides what happens: `'advance'` (default) moves to the next step; `'wait'` stays on the step and rejects further codes until the operator finishes it. Override it per step with `onRepeatComplete(RepeatComplete::Wait)`.
- **A live count** (a closure that reads a quantity input, say) is re-read on every scan, on the **Done** button and on submit, so the server agrees with the `k / n` the operator sees. Raise the quantity after the step filled and the step needs the extra codes again: submit fails with "Scan at least n code(s)" until they are in. Lower it to the codes already scanned and, in `'advance'` mode, the browser finishes the step for you (the sequence completes and auto-submits as if the last code had just been scanned). Lower it below them and the step shows something like `3 / 2`: finishing and submitting fail with "This step has more than n code(s)" until the operator removes the extra codes.
- **`repeat()` without a count** is open-ended: it keeps collecting until the operator finishes it.
- **Finishing a step**: scan the finish code (config `sequence.finish_code` for every step, default `null` = none; `finishWith('DONE')` overrides it per step) or press the step's **Done** button. A step needs at least one code (or all `n` in `wait` mode) before it can finish. The finish code is never stored.
- Sticky and repeat steps go through the server like checked steps (one `handleStepScan` request per scan). Sequences without them are unchanged.

### Step order: optional skips and `when()`

- **An optional step gives way.** When a live scan (camera or hardware) fails an optional step's checks, the sequence tries each later active step. Optional steps that also reject the code are skipped. The code lands on the first step that accepts it, and every optional step it walked past is reported in `skipped`. A required step that rejects the code stops the walk, and the scan is rejected on the step the operator was on. Typed corrections do not skip. A later step can be a repeat step, so `lot (optional), note (optional), serials (repeat)` works: a serial scanned at the lot step goes straight into serials, with `skipped` of `lot` and `note`.
- **`when()` makes a step conditional.** The closure receives `$values` (the sequence so far) and `$step`, and returns a bool:

```php
use Mmuqiitf\FilamentQrCode\Support\ScanStep;

ScanStep::make('batch')
    ->when(fn (array $values): bool => str_starts_with($values['sku'] ?? '', 'BATCH-'))
    ->validateUsing(['regex:/^B-\d+$/']),
```

  While it returns `false`, the step is skipped and isn't required. Its value is dropped, and it's greyed out in the browser. A scan aimed straight at it is rejected (`step_inactive`) and the sequence moves to the next empty active step. Conditions run in step order, so a step's closure sees the values of the active steps before it. A closure that throws counts as active, and a warning is logged in the local environment.

### Driving a sequence from page code

Call these on the component from your page. Each one updates the browser on the next response.

```php
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanSequence;

$sequence = $this->form->getComponent(fn ($component) => $component instanceof QrScanSequence);

$sequence->goToStep('lot');                      // move the cursor
$sequence->resetSequence();                      // start over, keeping sticky steps
$sequence->resetSequence(keepSticky: false, values: ['po' => 'PO-7001']); // seed values
$sequence->setRepeatCount('serials', 5);         // override repeat() for this page; null clears it
```

`setRepeatCount()` is stored in the session, keyed by the Livewire component, so later server checks agree with the counter. Most pages don't need it: a `repeat()` closure that reads page state already updates the `k / n` counter on every re-render (see [Runtime control](#runtime-control)).

## Sequential Field Scanning (`nextField()`)

Move focus to the next field after each scan (a two-field handoff — distinct from sequential scanning above):

```php
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanner;

QrScanner::make('batch_number')
    ->nextField('serial_number'),

QrScanner::make('serial_number')
    ->nextField('location_code'),

QrScanner::make('location_code'),
```

---

## Tutorial: Cashier POS with a Handheld Scanner

Cashiers scan with a physical gun, so there is **no camera UI** — just an input box and the invisible hardware scanner interceptor catching bursts anywhere on the page.

### Step 1 — mount the hardware scanner listener

A Filament page needs a schema to host the component:

```php
use Mmuqiitf\FilamentQrCode\Forms\Components\QrHardwareScannerListener;

public ?array $data = [];

public function form(Schema $schema): Schema
{
    return $schema->statePath('data')->components([
        QrHardwareScannerListener::make(['scanInput'])
            ->autoFocusNext(false) // stay on the SKU box for rapid scans
            ->sound(true)
            ->fallbackToAnyInput(false) // never drop scans into search or filter boxes
            ->hardwareScanner(terminators: ['Enter', 'Tab'], minBarcodeLength: 2, minFastKeys: 3),
    ]);
}
```

Render `{{ $this->form }}` — it outputs nothing visible.

`fallbackToAnyInput(false)` is recommended for a till: a scan goes to the focused input or `scanInput`, and anything else raises `qr-scan-unrouted` instead of landing in an unrelated box. `minFastKeys: 3` keeps a cashier's fast typing from being taken for a scan.

### Step 2 — funnel every scan into one method

Gun bursts and typed input must converge, or quantities double-count:

```blade
<div x-on:qr-hardware-scanned.window="$wire.scanProduct($event.detail.value)">
```

```php
use Mmuqiitf\FilamentQrCode\Concerns\HasHardwareScanner;
use Mmuqiitf\FilamentQrCode\Enums\ScanInput;
use Mmuqiitf\FilamentQrCode\Events\QrCodeScanned;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanner;

public function scanProduct(string $code): void
{
    $cleaned = HasHardwareScanner::sanitizeScannedValue($code);

    if ($cleaned === '') {
        return;
    }

    // runScanChecks() does not fire QrCodeScanned, so the till records the attempt.
    event(new QrCodeScanned(code: $cleaned, source: 'cashier-pos', field: 'scanInput'));

    $result = QrScanner::make('scanInput')
        ->lookup(Product::class, 'sku')
        ->lookupUsing(
            fn (string $code): ?Product => Product::query()->where('barcode', $code)->first(),
            fallback: true,
        )
        ->runScanChecks($cleaned, ScanInput::Hardware);

    if (! $result->passes || ! $result->record instanceof Product) {
        Notification::make()->title('Product Not Found')->danger()->send();

        return;
    }

    // bump quantity if already in cart, else push a new line
}
```

Keep the manual input's Enter handler: scanner bursts swallow their terminator (`preventFormSubmit`), so Enter only fires for typed input — no double-adds.

## Server-side checks

![Server-side check accepting a scan](images/server-checks-accepted.png)

*A scan accepted by the server-side rules.* See the full example app: [`app/Filament/Pages/ServerSideChecks.php`](https://github.com/mmuqiitf/filament-qr-code-example/blob/main/app/Filament/Pages/ServerSideChecks.php).

![Server-side check rejecting an out-of-stock scan](images/server-checks-rejected.png)

*An out-of-stock scan rejected with an inline error.* See the full example app: [`app/Filament/Pages/ServerSideChecks.php`](https://github.com/mmuqiitf/filament-qr-code-example/blob/main/app/Filament/Pages/ServerSideChecks.php).

```php
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanner;

QrScanner::make('sku')
    ->validateUsing(['required', 'string', 'max:32'])
    ->lookup(Product::class, 'sku', modifyQueryUsing: fn (Builder $query) => $query->where('active', true))
    ->validateUsing(fn (string $code, ?Product $record): ?string => $record?->stock > 0 ? null : __('Out of stock'))
    ->cooldown(1500);
```

- Checks run on every live scan and again when the form is submitted, always in this order: rules, lookup, closures. The first failure stops the scan.
- A closure returns `null` or `true` to pass, a message to fail, or `false` to fail with the generic message.
- Name the closure parameter `$record` to receive the lookup result. A `Model`-typed parameter with another name receives the form's record instead.
- `cooldown()` sets how long the browser ignores a repeated code. Fields with checks default to `qr-code.scan.cooldown_ms` (1500 ms); fields without checks default to 0. Use `cooldown(0)` to turn it off. The browser enforces it: a repeat within the window fires `qr-scan-duplicate` and is not sent to the server.

### Reacting to scans

```php
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanner;
use Mmuqiitf\FilamentQrCode\Support\ScanResult;

QrScanner::make('sku')
    ->lookup(Product::class, 'sku')
    ->onScanned(function (ScanResult $result, Set $set): void {
        $set('price', $result->record->price);
    })
    ->onRejected(fn (ScanResult $result) => Notification::make()->danger()->title($result->message)->send())
    ->clearOnReject(); // default from qr-code.scan.clear_on_reject
```

- `onScanned` and `onRejected` run for live scans only, never when the form is submitted.
- Callbacks can ask for `ScanResult $result`, `Get $get`, `Set $set`, `string $code`, `$record` (named), `?ScanInput $source`, `$component` and `$livewire`.
- Accepted live scans fire `ScanAccepted` and `QrCodeScanned` (with `source` `camera`, `hardware` or `upload`); rejected ones fire `ScanRejected`. With `qr-code.audit.enabled`, accepted live scans are logged.
- If `onScanned` throws, the field keeps its previous value, the error is reported, and the scan is rejected with the generic message.
- Configuring `onScanned` or `onRejected` alone makes the field call the server on every scan and enables the default cooldown.
- In single mode a rejected scan's message goes into the form's error bag under the field (`data.sku`), so it shows as the field's error in the server-rendered HTML and `assertHasErrors(['data.sku'])` sees it. The next accepted scan clears it. Calling `addError()` in `onRejected` is no longer needed. Continuous mode shows rejections in its status line instead.

### In the browser

- A field with server checks sends each scan to the server once and waits for the answer. While it waits, the camera pauses and further scans are ignored.
- Accepted: the value stays, the success beep plays, and `qr-scan-accepted` and `qr-scanned` fire. Camera scans close the scanner.
- Rejected: the field clears (unless `clearOnReject(false)`), `qr-scan-rejected` fires once with the message, and the camera resumes so you can scan again.
- If the request fails, the scan is rejected with "The scan could not be checked. Please try again."
- The same code scanned again within the cooldown is ignored and fires `qr-scan-duplicate`.
- A page-level `QrHardwareScannerListener` hands bursts to a server-checked field, so wedge scans are checked too.

### Continuous mode

For POS line entry (scan, scan, scan) put the field in continuous mode. Every accepted code runs `onScanned()` once, and the field is ready for the next code straight away.

```php
use Mmuqiitf\FilamentQrCode\Enums\ContinuousDisplay;
use Mmuqiitf\FilamentQrCode\Enums\HardwareInputScope;
use Mmuqiitf\FilamentQrCode\Enums\ScanMode;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanner;

QrScanner::make('scan')
    ->mode(ScanMode::Continuous)
    ->hardwareInput(scope: HardwareInputScope::Page) // catch wedge scans anywhere on the page
    ->lookup(Product::class, 'sku')
    ->onScanned(fn (Product $record, Get $get, Set $set) => $set('lines', addLine($get('lines'), $record)))
    ->continuousDisplay(ContinuousDisplay::Empty) // default; LastCode keeps the code in the field
    ->pauseOnReject(false)                         // default: show the error and keep scanning
    ->keepCameraOpen(false)                        // default: close the camera after each scan
    ->dehydrated(false);
```

- Each code is one server call (`handleScan`), even without rules or a lookup, because that is where `onScanned()` runs.
- A code typed into the field and sent with Enter is handled like a scan, with source `manual`, and the form is not submitted. Merging lines (same SKU twice = quantity 2) is your job in `onScanned()`.
- After an accepted scan the server clears the field (`continuousDisplay(ContinuousDisplay::Empty)`, the default) or keeps the code (`LastCode`). A `$set()` on the field's own path inside `onScanned()` is overwritten by the clear.
- A rejected scan shows its message under the field. By default scanning carries on. With `pauseOnReject()` the field stops taking scans until the operator presses **Resume scanning** (or Escape); `qr-scan-paused` and `qr-scan-resumed` fire.
- The camera closes after each accepted scan by default; `keepCameraOpen()` keeps it running for the next code.
- A repeat of the same code within 300 ms is ignored (`qr-code.scan.continuous.cooldown_ms`; `cooldown()` overrides). Raise it if a camera re-reads codes; lower it if cashiers scan the same item twice very quickly.
- A wedge scan that arrives while the field is still checking the previous one is queued (one slot) and checked next. Any further scan in that window is dropped and fires `qr-scan-dropped`.
- A continuous field is usually empty at submit, so don't make it `required()`. If you do, a warning is logged once in the local environment.

See the [POS recipe](recipes/pos.md) for a full page.

### Feedback

Fields with server checks give a different cue for each outcome:

| Outcome | Sound | Vibration | Flash |
|---|---|---|---|
| Accepted | one tone (`beepFrequency`, `beepDuration`) | `[100]` | green |
| Rejected or check failed | two low tones | `[80, 60, 80]` | red |
| Duplicate (within cooldown) | none | none | none |

```php
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanner;

QrScanner::make('sku')
    ->lookup(Product::class, 'sku')
    ->beep(success: true, error: true)
    ->vibrate(success: [50], error: [200, 100, 200])
    ->flash(); // or flash(false)
```

Defaults live in `qr-code.feedback.success` and `qr-code.feedback.error`. `sound(false)` and `vibrate(false)` still turn everything off. Fields without checks keep the single success beep. The ring lasts about 0.9 s on the field; while the scanner modal is open it flashes the modal panel instead, and the field ring plays once the modal closes.

## Camera decoder, torch and zoom

The camera picks its decoder on first use: the browser's native `BarcodeDetector` when it supports every format the field asks for, otherwise the configured fallback (`html5-qrcode` by default in `1.x`). To opt into the self-hosted `zxing-wasm` fallback without writing custom JavaScript, publish the `.wasm` binary once and select `CameraDecoder::ZxingWasm`:

```bash
php artisan vendor:publish --tag=filament-qr-code-wasm
```

```php
use Mmuqiitf\FilamentQrCode\Enums\CameraDecoder;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanner;

QrScanner::make('sku')
    ->decoder(CameraDecoder::ZxingWasm);
```

Set `qr-code.camera.decoder` to `'zxing-wasm'` to make it the default across all camera surfaces, or use `->wasmUrl(...)` / `qr-code.camera.zxing_wasm_url` if you serve `zxing_reader.wasm` from a custom URL. If your app sends a Content Security Policy, allow `'wasm-unsafe-eval'` in `script-src`; `php artisan qr-code:doctor` verifies the published binary and prints the reminder.

You can also swap the loader manually from page JavaScript before any camera starts (`setDecoder()` overrides `->decoder()`):

```js
window.FilamentQrCode.qrCameraCore.setDecoder(({ formats }) => myDecoderModule);
```

The loader returns an html5-qrcode-shaped module; see the [ZXing recipe](recipes/zxing-decoder.md) or the [ZXing-WASM recipe](recipes/zxing-wasm-decoder.md) for complete adapters. `setDecoder(null)` restores the default.

Torch and zoom controls appear in the viewfinder when the running camera reports `torch` or `zoom` (typically Chrome on Android). Hide them with `->cameraControls(false)` or `qr-code.camera.controls`. iOS Safari reports neither, so the controls stay hidden there.

## Runtime control

Scanners and sequences follow the server after they're mounted. You can also drive them from page JavaScript.

### Options follow the server

When a re-render changes a field's options (say a `pauseOnReject(fn () => $this->pauseOnReject)` closure flips), the browser applies them **without re-creating the component**. The camera, the queued scan and the field state all survive. The options travel on a `data-qr-options` attribute that Livewire morphs. For a sequence, it sits on a wrapper outside the `wire:ignore`d UI, so repeat counts, labels, active steps and values follow the server too.

The current scan always finishes first:

- New options wait for a server check that's running.
- Camera options (`preset`, `fps`, `qrbox`, `scanRegion`, `formats`, `preferRearCamera`) apply on the next camera start.
- A sequence keeps its list of steps until the round completes or resets. Everything else (repeat counts, labels, active steps) applies right away.

To apply changes only when you ask, set config `scan.sync_options` to `'refresh'` or use a per-field override, then send a refresh event:

```php
use Mmuqiitf\FilamentQrCode\Enums\OptionsSync;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanner;

QrScanner::make('sku')->syncOptions(OptionsSync::Refresh);
// later, from PHP or JS:
$this->dispatch('qr-scanner-refresh', field: 'data.sku');
```

### Per-element API

```js
const scanner = document.querySelector('[data-field-name="sku"]').qrScanner; // root has data-qr-scanner
await scanner.feed('PRD-1001');            // runs the same path as a scan (source defaults to 'hardware')
scanner.pause(); scanner.resume();
scanner.reset();                           // clear value, error, queued scan and the duplicate cooldown
scanner.setOptions({ mode: 'continuous', pauseOnReject: true });
scanner.refresh();                         // re-read the rendered options now
scanner.getOptions(); scanner.getState();  // { value, isPaused, isChecking, isScanning }

const sequence = document.querySelector('[data-qr-sequence]').qrScanSequence;
await sequence.feed('PO-7001');            // into the current step
sequence.goToStep('lot');
sequence.reset({ values: { po: 'PO-7001' } }); // also writes the values to Livewire state
sequence.pause(); sequence.resume();
sequence.setOptions({ ... }); sequence.refresh();
sequence.getOptions(); sequence.getState();    // { currentStep, values, isPaused, isChecking, isScanning }
```

`feed()` accepts `camera`, `hardware`, `upload` or `manual` as its second argument. Typed (`manual`) codes never skip an optional step.

### Window events

Send these on `window` (or with `$this->dispatch(...)` from PHP). `field` picks the target. A scanner matches on its state path (`data.sku`), its field name (`sku`) or its component key (`form.sku`); a sequence matches on its key or its state path. Leave `field` out to reach every component of that kind.

| Event | `detail` |
| --- | --- |
| `qr-scanner-feed` | `{ field, code, source? }` |
| `qr-scanner-pause` / `-resume` / `-reset` / `-refresh` | `{ field }` |
| `qr-scanner-set-options` | `{ field, options }` |
| `qr-sequence-feed` | `{ field, code, source? }` |
| `qr-sequence-go-to` | `{ field, step }` |
| `qr-sequence-reset` | `{ field, values? }` |
| `qr-sequence-pause` / `-resume` / `-refresh` | `{ field }` (a paused sequence shows a "Scanning paused." banner with a Resume button) |
| `qr-sequence-set-options` | `{ field, options }` |
| `qr-sequence-set-repeat` | `{ field, step, count }` (display only; use `setRepeatCount()` in PHP to change the server check too) |

```blade
<x-filament::button x-on:click="$dispatch('qr-scanner-pause', { field: 'data.sku' })">Pause</x-filament::button>
```

### Your own inputs in the hardware router

Every keyboard-wedge burst on the page has exactly one owner. To let a custom input (a keypad, an RFID box, a third-party widget) take part, register it with the shared router:

```js
const unregister = window.FilamentQrCode.router.register({
    id: 'rfid-keypad',                      // unique
    element: document.querySelector('#rfid'), // focus inside this element makes it the owner
    kind: 'custom',
    scope: 'focus',                         // 'focus': only while focused; 'page': also when nothing else has focus
    detection: { minBarcodeLength: 4 },     // optional; burstThresholdMs, minFastKeys, terminators, scanTimeoutMs, preventSubmit
    accept: (code) => true,                 // optional; return false to pass the burst on
    deliver: (code) => console.log('scanned', code),
});
// later
unregister();
```

Optional hooks: `hold(code)` (return `true` to keep a burst while you're busy), `ownsFocus(element)` (claim focus outside `element`), and `candidates()`. The router emits `qr-scan-routed` for every delivery.

