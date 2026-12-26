# Opt-in offline queue and idempotent replay

With `queueWhenOffline()`, scans made while the server cannot be reached are held in the browser and sent in order, one at a time, once it can. Each scan carries an id, and the server's **scan ledger** makes sure a scan sent twice, because its answer was lost or it waited in the queue, is applied once. Everything is opt-in: without `queueWhenOffline()` (or `offline(OfflineMode::Queue)`), `1.3` behaviour is unchanged.

## Turn it on

```php
use Mmuqiitf\FilamentQrCode\Forms\Components\QrHardwareScannerListener;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanner;

QrScanner::make('sku')
    ->lookup(Product::class, 'sku')   // a server check: the scan waits for the server
    ->queueWhenOffline();

QrHardwareScannerListener::make()
    ->gs1(store: 'label')
    ->queueWhenOffline();            // GS1 mode only
```

`offlineQueue(maxItems: 50, ttlMinutes: 60)` sets one field's limits. To make queue mode the default for every surface that supports it, set `qr-code.scan.offline` to `queue`.

## Which surfaces queue

| Surface | Queues when | Replay goes through |
| --- | --- | --- |
| `QrScanner` | it has a server check (`lookup()`, `validateUsing()`, `rejectWhen()`, `gs1()`, `onScanned()`...). A scanner without one has no server round trip to wait for | `handleScan()` with `scanId` and `queuedAt`, deduplicated by the ledger |
| GS1 station listener (`QrHardwareScannerListener::make()->gs1()`) | `queueWhenOffline()` is set. Without `gs1()` it does not queue | `handleGs1Scan()` with `scanId` and `queuedAt`, deduplicated by the ledger |
| `QrCollector` | it has `itemRules()`, `gs1()`, or `validateItemUsing()`, or the host Livewire component defines `handleCollectorScan()`. Otherwise it accepts in the browser and queue mode shows the banner | `checkCollectorItem()` (no side effects), then `handleCollectorScan($code, $scanId, $queuedAt)` deduplicated in the scan ledger |
| `QrCollectAction` | it has `itemRules()`, `gs1()`, or `validateItemUsing()`, or the host Livewire component defines `handleCollectorScan()`. Otherwise queue mode shows the banner | `checkCollectActionItem` on the mounted action (when checked), then `handleCollectorScan($code, $scanId, $queuedAt)` deduplicated in the scan ledger |
| `QrScanSequence` | statically linear, static `optional()`, bounded `repeat(n)`, or open-ended `repeat()` server-checked sequences (no `when()`, `optional(Closure)`, `continuous()`, or closure-counted `repeat(fn ...)`); unsupported dynamic/continuous server sequences become `block`, client-only fall back to `banner` | full replay via the scan ledger (`ScanReplay::once()`, step hooks, `onCompleted()`, `finishStep()`, and events run once) |

Details per surface: [Scanning](scanning.md) (the `queueWhenOffline()` entry) and [Collector offline queue](collecting.md#offline-queue--queuewhenoffline). A worked example is in the [offline queue recipe](recipes/offline-queue.md).

## What the operator sees

Held scans are **pending**, not applied: nothing changes in the field, the sequence values or the list until the server answers. One quiet text line under the field shows the state with a coloured dot: "Offline. Scans are saved and sent later." with a count, "Sending 2 of 3", "Paused on SKU. Retry, skip, or discard.", "All sent", or "Sent" when some were refused. A collector shows held scans as warning "Waiting to send" rows above the list, and its header adds a waiting count. A queued `QrScanSequence` shows pending steps with a "Waiting to send" badge (or amber pending item chips and local `k / n` or `k` progress on `repeat()` steps), offers **Skip** on empty static `optional()` steps, advances the cursor so you can scan all steps (and `finishWith()` / **Done** when `RepeatComplete::Wait` or open-ended `repeat()` is used) offline, and holds completion (`onCompleted()`, `ScanSequenceCompleted`, `autoSubmit()`) until the queued batch drains. A single field keeps only its newest held scan.

A scan the server refuses on replay is not beeped at and does not pause a continuous field. On a scanner, collector or station listener, it goes behind a red **Failed** link, which opens a list with **Retry** and **Discard**. On a queued `QrScanSequence`, a failing or rejected step **halts at the head** of the queue (`Paused on <Step>. Retry, skip, or discard.`) without advancing to later queued steps behind it: the step shows **Retry**, **Skip** (drops only that halted step and resumes replaying later queued steps), and **Discard** (drops the halted step and all queued scans behind it), or you can scan or type a replacement directly on that step. A 419 (session expired) or 401/403 pauses sending and keeps the held scans; the line offers **Reload page** or **Retry**.

![A scanner field offline with three held scans: the status line reads "Offline. Scans are saved and sent later. 3", and a single field shows "Held, will send automatically"](images/offline-queue-held.png)

![Two collectors offline: held scans are "Waiting to send" rows above the saved list](images/offline-queue-collector-held.png)

![A scanner that came back online: "All sent · 2", with the red "Failed · 1" list open showing the refused code BAD-2 "Bad label" and Retry and Discard links](images/offline-queue-failed.png)

Saving the form while scans are still held would save without them, so the submit guard stops it (`queueSubmitGuard()`; `Block` by default, `Warn` asks, `Off` does nothing). To guard non-submit `wire:click` / Alpine buttons as well, add `data-qr-guard-submit` (or `data-qr-guard-submit="page"` outside a `<form>`). For scripted `$wire` calls, use `window.FilamentQrCode.submitGuard.canSubmit(scope)` or `window.FilamentQrCode.submitGuard.guardActions({ actions: ['save'] })` (backed by Livewire v4's `interceptAction`). In the collect action modal, closing the modal is guarded the same way, and a closed modal stops sending until it opens again.

## Scan ids and the replay ledger

The browser gives every queued scan a UUID. The server records the outcome of each id in the **scan ledger** (`Contracts\ScanLedger`, cache-backed by default, no migration). When the same id arrives again:

- the recorded outcome is returned with `duplicate: true`, and the field state and GS1 fill are restored so the browser converges;
- `onScanned()`, `onRejected()`, `ScanAccepted`, `ScanRejected`, `QrCodeScanned` and the audit log do not run again, and a `ScanReplayDeduplicated` event is fired.

For extra custom side effects outside standard funnels or host scopes, wrap them in `ScanReplay::once($scanId, ...)`. `handleCollectorScan($code, $scanId, $queuedAt)` is already deduplicated in the ledger automatically. See [Scan ids and exactly-once side effects](customizing.md#scan-ids-and-exactly-once-side-effects).

A scan carries `queuedAt`, the time it was scanned, as the browser claims. A scan queued longer ago than `ledger.max_age_minutes` (the replay window) is rejected with `scan_replay_expired`, unless that id was already processed in the ledger.

## Config and doctor

`qr-code.scan.queue.*` (defaults in brackets):

| Key | Default | Meaning |
| --- | --- | --- |
| `max_items` | `200` | most held scans per field; a full queue rejects the new scan |
| `ttl_minutes` | `720` | a held scan older than this is dropped in the browser and shown in the failed list |
| `storage` | `'local'` | `local` (localStorage, survives a reload) or `memory` (this page only) |
| `submit_guard` | `'block'` | form submit while scans are held: `block`, `warn`, `off` |
| `ledger.store` | `null` | cache store for processed ids; `null` uses the default store. It must be shared by every web worker and support locks |
| `ledger.ttl_minutes` | `1440` | how long a processed id is remembered |
| `ledger.max_age_minutes` | `1440` | the replay window |
| `ledger.lock_seconds` | `120` | how long one request may hold an id |

Full table: [Reference](reference.md#configuration).

`php artisan qr-code:doctor` checks the ledger store (not `array`/`null`, has lock support) and the TTLs: it warns when `queue.ttl_minutes` is not below `ledger.max_age_minutes` or `ledger.ttl_minutes`, and when `max_age_minutes` is longer than `ledger.ttl_minutes`. The store and client-TTL warnings are `[WARN]` when `scan.offline` is `queue` and `[INFO]` otherwise, because a per-field `queueWhenOffline()` cannot be seen from the command line. The doctor reads only the config value of `queue.ttl_minutes`, not a per-field `offlineQueue(ttlMinutes: ...)`. The `max_age_minutes` longer than `ledger.ttl_minutes` warning is always `[WARN]`. A ledger store without lock support is `[FAIL]` (the doctor exits 1) in queue mode and `[WARN]` otherwise.

## Known caveats

- **Conditional, dynamic optional, closure-counted, and continuous sequences do not queue.** A `QrScanSequence` with `when()`, `optional(Closure)`, `continuous()`, or dynamic `repeat(Closure)` degrades to `block` in queue mode; client-only sequences fall back to `banner`. Offline queueing supports statically linear, static `optional()`, bounded `repeat(int $n)`, and open-ended `repeat()` server-checked sequences.
- **Retry semantics on the Failed list depend on the failure reason.** A confirmed server rejection (`rejected`) retries with a **new** scan id so the server re-checks the code instead of returning the cached rejection (so a host hook runs again for it). Ambiguous or unapplied failures preserve the original scan id to avoid double-applying: `error` preserves both `id` and `queuedAt`, while `ledger_unavailable` and `expired` preserve `id` with a fresh `queuedAt`.
- **The `qr-collector-item-added` window event is browser-only.** Nothing is queued for it; a host that forwards it to the server should use the hook instead.
- **Unmarked scripted Livewire actions are only guarded if you opt in.** Native form submits are guarded automatically; add `data-qr-guard-submit` to `wire:click` buttons or call `FilamentQrCode.submitGuard.canSubmit()` / `guardActions({ actions: [...] })` for scripted `$wire` calls.
- **Held scans live in the browser.** They are tied to the signed-in user, the field and the record, and are lost if the browser storage is cleared. `memory` storage loses them on reload.
- **The ledger is only as good as its cache store.** An `array` or `null` driver forgets ids between requests, so a retry could apply a scan twice.

## Events

Browser: `qr-scan-queued`, `qr-scan-replayed`, `qr-scan-queue-dropped`, `qr-scan-queue-paused`. Laravel: `ScanReplayDeduplicated`. Payloads: [Events](events.md).
