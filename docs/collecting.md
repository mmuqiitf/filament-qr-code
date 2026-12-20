# Batch Collecting

> Back to [README](../README.md) · [Scanning](scanning.md) · [Generating](generating.md) · [Reference](reference.md)

Continuous camera multi-scan for inventory and repeater flows. For cashier/POS gun flows, see the [POS tutorial](scanning.md#tutorial-cashier-pos-with-a-handheld-scanner).

## Batch Collector Scanning (`QrCollector`, `QrCollectAction`)

![Shelf audit page with three product labels collected and an unknown code flagged by the server-side lookup](images/shelf-audit-collector.png)

*A warehouse shelf audit: each wedge or camera scan is looked up against seeded products, repeats are ignored, and unknown codes are flagged so they can be removed (×) before submitting.*

![Shelf audit after recording a count, with the list cleared and the count listed under Recent counts](images/shelf-audit-recorded.png)

*After "Record count" the collector clears and the count shows which products were not seen.*

See the full example app: [`app/Filament/Pages/ShelfAudit.php`](https://github.com/mmuqiitf/filament-qr-code-example/blob/main/app/Filament/Pages/ShelfAudit.php).

### In Form Repeaters

```php
use Mmuqiitf\FilamentQrCode\Enums\BarcodeFormat;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrCollector;

QrCollector::make('scanned_items')
    ->allowDuplicates(false)
    ->delayBetweenScans(1200)
    ->formats([BarcodeFormat::QrCode, BarcodeFormat::Code128])
    ->preferRearCamera();
```

`QrCollector` and `QrCollectAction` also share `->preset(ScannerPreset::Warehouse)`, `->scanRegion(0.85, 0.35)`, and `->multiCode()` with `QrScanner` and `QrScanSequence`. With `->multiCode()`, every new code visible in the same camera frame is collected in one batch (with per-code `delayBetweenScans` cooldowns so stationary codes do not spam duplicate rejections, plus one feedback beep and batch announcement per frame).

### As a Table / Repeater Action

```php
use Mmuqiitf\FilamentQrCode\Enums\BarcodeFormat;
use Mmuqiitf\FilamentQrCode\Tables\Actions\QrCollectAction;

$table->headerActions([
    QrCollectAction::make()
        ->allowDuplicates(false)
        ->formats([BarcodeFormat::QrCode, BarcodeFormat::Code128])
        ->onScan(fn ($code) => logger()->info("Collected {$code}")),
]);
```

Each scan notifies the server through exactly one channel: `$wire.handleCollectorScan($code)` when the host Livewire component defines it, otherwise a `qr-collector-item-added` window event (with `{ code }`) that the host forwards — e.g. `x-on:qr-collector-item-added.window` calling your Livewire method, which can then invoke `$action->handleScan($code)` to run the `onScan` callback. The component picks deterministically, so a scan is never handled twice.

Every `handleScan()` call also fires a `QrCodeScanned` event — see [Audit scans](customizing.md#audit-scans).

Custom terminators and minimum lengths are configurable via `->hardwareScanner(terminators: [...], minBarcodeLength: 3)` and feedback pitch/duration via `->beepFrequency(660)`, `->beepDuration(120)`, `->vibrateDuration(200)`. Server-side, `->distinctItems()` rejects duplicate codes on submit to match `->allowDuplicates(false)` in the browser.

`->itemRules()` runs Laravel validation rules on each code before the browser adds it, and again on submit for `QrCollector`. Both `QrCollector` and `QrCollectAction` run live item checks (`checkCollectorItem` on the field, `checkCollectActionItem` on the mounted modal action). An empty list accepts every code.

```php
use Mmuqiitf\FilamentQrCode\Forms\Components\QrCollector;

QrCollector::make('scanned_items')
    ->itemRules(['regex:/^PRD-\d+$/']);
```

`->validateItemUsing(?Closure $callback)` runs custom validation logic after `normalizeWith()`, `gs1()`, and `itemRules()`. Return `true` to accept, `false` to reject with the default translated rejection message, or a custom error string. Add `->keepInvalid()` when live scans that fail item validation should stay in the UI list as flagged invalid entries instead of being discarded (submit validation and CSV import still reject invalid codes, and invalid entries do not fire `handleCollectorScan()` or `qr-collector-item-added`).

```php
use Mmuqiitf\FilamentQrCode\Forms\Components\QrCollector;

QrCollector::make('scanned_items')
    ->validateItemUsing(fn (string $code): bool|string => str_starts_with($code, 'PRD-') ? true : 'Unknown prefix.')
    ->keepInvalid();
```

`->normalizeWith()` is the same as on a scanner or sequence: trim (on by default), optional uppercase, and optional prefix stripping run in the browser before duplicate detection and again on the server before GS1 checks, `itemRules()`, and `validateItemUsing()`.

```php
use Mmuqiitf\FilamentQrCode\Forms\Components\QrCollector;

QrCollector::make('scanned_items')
    ->normalizeWith(uppercase: true, stripPrefix: [']C1', ']Q1'])
    ->itemRules(['regex:/^SKU-/']);
```

`->gs1(require: ['01', '17'])` treats every item as a GS1 label on both `QrCollector` and `QrCollectAction`: the list stores the normalized bracketed string, and an invalid or incomplete label is rejected before it is added. There is no `fill` — use `QrScanner` or a [sequence step](gs1.md#scanning-gs1-labels) to write AIs into sibling fields. `itemRules()` and `validateItemUsing()` run after the GS1 check and see the bracketed string. See [Scanning GS1 labels](gs1.md#scanning-gs1-labels).

### Offline queue (`->queueWhenOffline()`)

`queueWhenOffline()` (or `offline(OfflineMode::Queue)`) holds collector scans in the browser while the server cannot be reached, and sends them in order, one at a time, once it can. It applies when a scan waits for the server: `->itemRules()`, `->gs1()`, or `->validateItemUsing()`, or a `handleCollectorScan()` hook on the host Livewire component (`QrCollector` and `QrCollectAction`). A collector with neither accepts every scan in the browser anyway, so queue mode shows the usual offline banner there instead.

```php
use Mmuqiitf\FilamentQrCode\Forms\Components\QrCollector;
use Mmuqiitf\FilamentQrCode\Support\ScanReplay;

QrCollector::make('scanned_items')
    ->itemRules(['regex:/^PRD-\d+$/'])
    ->queueWhenOffline();

// On the host Livewire component (page, resource page or custom component):
public function handleCollectorScan(string $code, ?string $scanId = null): void
{
    // Automatically deduplicated in ScanLedger per scanId; ScanReplay::once() adds custom-scoped idempotency if needed.
    ScanReplay::once($scanId, fn () => StockMovement::create(['code' => $code]));
}
```

- A held scan is pending, not on the list: it shows as a warning row above the list (one row per code with its count in quantity mode) and is not in the field state yet. The header count stays the saved list and adds a waiting count, so a full list of held scans does not read as empty. It joins the list when its item check passes and the host hook has answered. The browser queue is scoped to the record when the page or the action row has one, so scans held on record A are not replayed into record B. A create form or a header action with no record keeps the class-and-field key.
- Each scan carries a UUID id. The item check has no side effects, and `handleCollectorScan($code, $scanId, $queuedAt)` is wrapped in `ScanLedger` automatically: when an id already ran and its answer was lost, a retry returns `['passes' => true, 'duplicate' => true]` and fires `ScanReplayDeduplicated` without invoking `handleCollectorScan()` again (and `qr-scan-replayed` carries `duplicate: true`), even if the retry arrives after `qr-code.scan.queue.ledger.max_age_minutes`. **Retry** on the Failed list sends the code as a new scan with a new id, so the hook runs for it again. A hook declared as `handleCollectorScan(string $code)` keeps working; it just does not receive `$scanId`.
- A queued scan with an unseen id held back longer than `qr-code.scan.queue.ledger.max_age_minutes` is rejected with `scan_replay_expired` and lands on the Failed list before running the item check or hook. Concurrent requests holding the same id answer `in_flight: true` for backoff retry, and non-locking ledger cache stores return `ledger_unavailable: true`. This applies to both `QrCollector` and `QrCollectAction`.
- Duplicates and `maxItems()` hold twice. When scanned, a code that is already listed or already waiting is a duplicate, and waiting rows count toward `maxItems()`. When replayed, the code is checked against the list as it is then. A replayed scan that fails the item check, is now a duplicate (two raw GS1 labels that normalize to the same item) or no longer fits goes behind the **Failed** link with its reason, for **Retry** or **Discard**, instead of the recent rejections list. See [the queue UI](scanning.md#qr-scanner-field-qrscanner) (the `queueWhenOffline()` entry) for the status line, the failed list and the limits (`offlineQueue(maxItems: ..., ttlMinutes: ...)`).
- The field state is written locally while scans wait or replay and reaches the server with the next request that gets through; it is committed once when the queue is empty.
- The form-submit guard blocks a save while scans wait (`queueSubmitGuard()`). In the collect action modal, closing the modal (**Done**, the close button, `Escape` or a click outside) is guarded the same way: `Block` keeps it open and says why, `Warn` asks first. A closed modal stops sending until it opens again in that tab; the scans stay in browser storage.
- The `qr-collector-item-added` window event is browser-only: it fires once when a held scan joins the list (with `replayed: true`). Nothing is queued for it, so a host that forwards it to the server should use the hook instead. Overview: [Offline queue and idempotent replay](offline.md).

### Quantity tracking (`->quantity()`)

Quantity tracking is opt-in and off by default (`QrCollector` stores a plain `list<string>` unless `->quantity()` is set). When enabled, rescanning an existing code increments its quantity instead of rejecting a duplicate, and operators can adjust quantities inline with `-`, `+`, or direct number entry.

```php
use Mmuqiitf\FilamentQrCode\Forms\Components\QrCollector;

QrCollector::make('items')
    ->quantity()
    ->normalizeWith(uppercase: true);
```

When `->quantity()` is enabled, the field state is `list<array{code: string, qty: int}>` (for example `[['code' => 'PRD-1', 'qty' => 3]]`), and submit-time validation verifies each row has a non-empty `code` and an integer `qty >= 1`.

### Maximum items (`->maxItems()`)

Cap how many collected entries the component accepts in both the browser and on form submit with `->maxItems(?int $max)`. Passing `0` or a negative integer throws `InvalidArgumentException`; pass `null` for unlimited.

```php
use Mmuqiitf\FilamentQrCode\Forms\Components\QrCollector;

QrCollector::make('items')
    ->quantity()
    ->maxItems(25);
```

In standard mode, `maxItems` caps the total number of scanned codes. In quantity mode, `maxItems` caps the number of distinct line items (`count($items)`), so operators can continue rescanning an already-listed code to increment its quantity even when the item limit is reached.

### CSV import and export (`->csvImport()`, `->csvExport()`, `->csv()`)

Enable CSV download and upload buttons in the collector toolbar:

```php
use Mmuqiitf\FilamentQrCode\Forms\Components\QrCollector;

QrCollector::make('items')
    ->quantity()
    ->maxItems(100)
    ->csv(fileName: 'shelf-audit.csv')
    ->itemRules(['regex:/^PRD-\d+$/']);
```

Or enable each direction individually with `->csvImport()` and `->csvExport(fileName: '...')`, and format items from PHP with `$collector->toCsv($items)`.

- **Export** writes RFC 4180 CSV (`code` header in standard mode, `code,qty` header in quantity mode).
- **Import** accepts UTF-8 BOM or plain UTF-8 CSV with an optional `code` / `qty` (or `quantity`) header, runs `normalizeWith()`, `gs1()`, `itemRules()`, duplicate rules, and `maxItems()` on every row on the server, merges quantities in quantity mode, and renders a dismissible summary listing any rejected rows with their row number and reason.
