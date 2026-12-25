# Events

Every event the package fires or listens for. Browser events are dispatched on `window` unless noted. Listen with Alpine (`x-on:qr-scanned.window="..."`), `window.addEventListener(...)`, or Livewire's `#[On('qr-scanned')]` (Livewire forwards browser events dispatched on `window`).

## Browser events the package fires

### Scanner (`QrScanner`)

| Event | `detail` | Fired when |
| --- | --- | --- |
| `qr-scanned` | `{ value, field, nextField, source, recordKey?, mode }` | any accepted scan; `recordKey` is set when a server check found a record |
| `qr-scan-accepted` | `{ value, field, source, recordKey, mode }` | a server-checked scan passed |
| `qr-scan-rejected` | `{ value, field, source, message, mode }` | a server-checked scan failed; `rejectWhen()` rejects camera and gun scans this way; a typed value it rejects is dispatched from PHP with `{ message }` |
| `qr-scan-duplicate` | `{ value, field, source, mode }` | the same code again within the field's cooldown |
| `qr-scan-dropped` | `{ value, field, source }` | a busy continuous field already held one queued scan |
| `qr-scan-paused` | `{ field }` | a continuous field with `pauseOnReject()` paused after a rejection, or the field was paused |
| `qr-scan-resumed` | `{ field }` | the operator or page code resumed a paused field |
| `qr-hardware-scanned` | `{ value, field }` | a keyboard-wedge burst was delivered to a field |
| `qr-scan-queued` | `{ value, field, source, scanId, queued, mode }` | `queueWhenOffline()`: the scan is held in the browser (pending, not applied); `queued` is how many are waiting |
| `qr-scan-replayed` | `{ value, field, source, scanId, queuedAt, passes, duplicate, message, queued, step? }` | a held scan got its answer (`field` is its state path, or `null` in the collect action; `step` is set on a sequence). On a scanner, `qr-scan-accepted` / `qr-scan-rejected` / `qr-scanned` fire for it too, with `replayed: true`; a GS1 station listener fires `qr-hardware-scanned` (passed) or `qr-scan-rejected` (refused) with `replayed: true`; a collector without a host hook sends `qr-collector-item-added` with `replayed: true`; a linear or bounded `repeat(n)` `QrScanSequence` fires `qr-sequence-step` (and `qr-sequence-completed` when the batch finishes) with `replayed: true`. `duplicate` is `true` when the scan ledger returned a cached outcome (scanner, station listener, linear or bounded `repeat(n)` sequence, or collector `handleCollectorScan()` hook) and `false` otherwise. A replayed rejection makes no sound, does not pause a continuous field and does not clear it: on a scanner, collector or listener it goes to the failed list for Retry or Discard, while on a sequence it halts at that step for Retry, Skip, Discard, or rescan |
| `qr-scan-queue-dropped` | `{ value, field, source, scanId, reason }` | a held scan was dropped: `expired` (older than `queue.ttl_minutes`; the scan also appears in the failed list), `superseded` (a single field got a newer scan), `skipped` (the operator skipped a halted sequence step, resuming scans queued behind it), or `discarded` (the operator discarded a failed scan or discarded a halted sequence batch) |
| `qr-scan-queue-paused` | `{ field, reason, queued }` | replay stopped: `session_expired` (419; reload the page, the scans are kept) or `unauthorized` (401/403). It resumes on the next scan, `online` event or page show |

`source` is `camera`, `hardware`, `upload` or `manual`. `mode` is `single` or `continuous` (see [Continuous mode](scanning.md#continuous-mode)).

### Sequence (`QrScanSequence`)

| Event | `detail` | Fired when |
| --- | --- | --- |
| `qr-sequence-step` | `{ field, value, index, source, skipped?, replayed? }` | a step accepted a code; `skipped` lists optional steps the code jumped over, and `replayed: true` marks a scan settled from the offline queue |
| `qr-sequence-completed` | `{ results, submitted?, replayed? }` | the last step landed and the whole-set check passed; `submitted` is the `autoSubmit()` outcome, and `replayed: true` marks completion settled from offline queue replay |
| `qr-sequence-edited` | `{ field, value }` | the operator typed or corrected a step value |
| `qr-sequence-rejected` | `{ field, value, message, source }` | a step check rejected a code |
| `qr-sequence-invalid` | `{ field, message, values }` | `validateAllUsing()` failed, on completion or on an early finish of a `repeat(n)` step |
| `qr-scan-dropped` | `{ value, field, source }` | a burst arrived while the sequence was busy and one was already queued |

### Collector (`QrCollector`, `QrCollectAction`)

| Event | `detail` | Fired when |
| --- | --- | --- |
| `qr-collector-item-added` | `{ code }` (or `{ code, qty }` when `->quantity()` is enabled) | each accepted batch scan, when the host has no `handleCollectorScan()`. A held scan that joins the list on replay adds `replayed: true`. Browser-only: nothing is queued for it |

### Hardware router (`QrHardwareScannerListener` and every wedge target)

| Event | `detail` | Fired when |
| --- | --- | --- |
| `qr-scan-routed` | `{ value, target, kind, reason, burstId }` | the router delivered a burst; `reason` is `modal`, `focus`, `first-listening`, `fallback` or `queued` |
| `qr-scan-unrouted` | `{ value }` | no target took the burst (see `fallback_to_any_input`) |
| `qr-hardware-scanned` | `{ value, field }` | the listener wrote a burst into a form input |
| `qr-scan-deliver` | `{ value }` | dispatched on the target input itself (bubbles, cancelable); a scanner field cancels it to take the code. Internal, but you can listen on your own inputs |

## Browser events you send

Send these on `window`, or with `$this->dispatch(...)` from PHP. `field` picks the target: a scanner matches its state path (`data.sku`), field name (`sku`) or component key (`form.sku`); a sequence matches its key or state path. Leave `field` out to reach every component of that kind. Details and examples: [Runtime control](scanning.md#window-events).

| Event | `detail` |
| --- | --- |
| `qr-scanner-feed` | `{ field, code, source? }` |
| `qr-scanner-pause` / `qr-scanner-resume` / `qr-scanner-reset` / `qr-scanner-refresh` | `{ field }` |
| `qr-scanner-set-options` | `{ field, options }` |
| `qr-sequence-feed` | `{ field, code, source? }` |
| `qr-sequence-go-to` | `{ field, step }` |
| `qr-sequence-reset` | `{ field, values? }` |
| `qr-sequence-pause` / `qr-sequence-resume` / `qr-sequence-refresh` | `{ field }` |
| `qr-sequence-set-options` | `{ field, options }` |
| `qr-sequence-set-repeat` | `{ field, step, count }` (display only; use `setRepeatCount()` in PHP to change the server check too) |
| `qr-sequence-editable` | `{ enabled }`: switch every sequence between editable and read-only step inputs |

The PHP helpers `goToStep()`, `resetSequence()` and `refreshSequence()` dispatch `qr-sequence-go-to`, `qr-sequence-reset` and `qr-sequence-refresh` for you.

## Laravel events

All live in `Mmuqiitf\FilamentQrCode\Events`. Listen with `Event::listen()` or a listener class.

| Event | Properties | Fired when |
| --- | --- | --- |
| `QrCodeScanned` | `string $code`, `string $source`, `?string $field`, `array $context` | every scan the server sees: `handleScan()`, `triggerOnScan()`, an accepted server check, an accepted sequence step, a `QrCollectAction` scan |
| `ScanAccepted` | `ScanResult $result`, `string $field`, `?string $statePath`, `?string $livewireClass`, `?string $livewireId`, `?string $sequence`, `array $values`, `?ScanReplayContext $replay` | a server check passed (a field, or a sequence step: then `$field` is the step key, `$sequence` the sequence's state path and `$values` the values at the time) |
| `ScanRejected` | same as `ScanAccepted` | a server check failed |
| `ScanReplayDeduplicated` | `string $scanId`, `array $outcome`, `?string $field`, `?string $statePath`, `?string $livewireClass`, `?string $livewireId` | a scan id the server already processed arrived again; its side effects and other events did not run again (see [Scan ids](customizing.md#scan-ids-and-exactly-once-side-effects)) |
| `ScanSequenceCompleted` | `array $values`, `?string $statePath`, `?string $livewireClass`, `?string $livewireId`, `?ScanReplayContext $replay = null` | a sequence completed on the server and the whole-set check passed (`$replay` is present when the completing scan carried a `scanId`) |

`$replay` is `null` unless the scan came with a scan id. Then it carries `$scanId`, `$queuedAt` (when a queued scan was scanned, as the browser claims) and `replayed()`; `QrCodeScanned::$context` gets the same as `scan_id`, `queued_at` and `replayed`.

With `audit.enabled`, the package's own `Listeners\LogQrCodeScanListener` logs every `QrCodeScanned` (see [Audit scans](customizing.md#audit-scans)).
