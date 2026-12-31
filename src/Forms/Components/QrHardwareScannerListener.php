<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Forms\Components;

use Closure;
use Filament\Schemas\Components\Component;
use Filament\Support\Components\Attributes\Exposed;
use Illuminate\Database\Eloquent\Model;
use InvalidArgumentException;
use Mmuqiitf\FilamentQrCode\Concerns\HasFeedback;
use Mmuqiitf\FilamentQrCode\Concerns\HasGs1Scan;
use Mmuqiitf\FilamentQrCode\Concerns\HasHardwareScanner;
use Mmuqiitf\FilamentQrCode\Concerns\HasScanPayload;
use Mmuqiitf\FilamentQrCode\Enums\QueueSubmitGuard;
use Mmuqiitf\FilamentQrCode\Enums\ScanInput;
use Mmuqiitf\FilamentQrCode\Events\QrCodeScanned;
use Mmuqiitf\FilamentQrCode\Events\ScanReplayDeduplicated;
use Mmuqiitf\FilamentQrCode\Gs1\ElementString;
use Mmuqiitf\FilamentQrCode\Support\Gs1ScanCheck;
use Mmuqiitf\FilamentQrCode\Support\OfflineQueueOptions;
use Mmuqiitf\FilamentQrCode\Support\ScanMessages;
use Mmuqiitf\FilamentQrCode\Support\ScanReplayContext;
use Mmuqiitf\FilamentQrCode\Support\ScanReplayRunner;
use Throwable;

class QrHardwareScannerListener extends Component
{
    use HasFeedback;
    use HasGs1Scan;
    use HasHardwareScanner;
    use HasScanPayload;

    protected string $view = 'filament-qr-code::components.qr-hardware-scanner-listener';

    /**
     * @var array<int, string>|Closure
     */
    protected array|Closure $fields = [];

    protected bool|Closure $autoFocusNext = true;

    protected bool|Closure|null $fallbackToAnyInput = null;

    protected bool|Closure|null $fallbackExcludeSearchAndPassword = null;

    protected string|Closure|null $gs1Store = null;

    protected bool|Closure $queueWhenOffline = false;

    protected ?int $offlineQueueMaxItems = null;

    protected ?int $offlineQueueTtlMinutes = null;

    protected QueueSubmitGuard|Closure|null $queueSubmitGuard = null;

    /**
     * Create a Station Listener routing gun scans into these fields.
     *
     * @param  array<int, string>|Closure  $fields
     */
    public static function make(array|Closure $fields = []): static
    {
        $static = app(static::class);
        $static->fields($fields);

        return $static;
    }

    /**
     * Field names (dot paths allowed) the listener routes scans into.
     *
     * @param  array<int, string>|Closure  $fields
     */
    public function fields(array|Closure $fields): static
    {
        $this->fields = $fields;

        return $this;
    }

    /**
     * Read every gun burst as a GS1 label (including an uncompressed Digital
     * Link URI) and fill the mapped fields on the server instead of typing
     * the burst into an input. Same `$fill` and `$require` rules as
     * QrScanner::gs1(); paths are relative to the listener's schema. A rejected label fills nothing and shows its reason
     * under the listener. Give each GS1 listener on one page its own key().
     *
     * @param  array<int|string, string>|Closure  $fill  AI => field, e.g. `['01' => 'gtin', '17' => 'expires_at']` (PHP turns keys such as '17' into ints; both work)
     * @param  list<int|string>|Closure  $require  AIs every scan must carry, e.g. `['01', '17', '10']`
     * @param  bool|Closure  $keepMissing  keep a mapped field's value when an accepted label lacks its AI (default: empty it)
     * @param  string|Closure|null  $store  field that receives the normalized bracketed label, by path relative to the listener like `$fill`
     * @param  bool|Closure  $strict  enforce time linters, ISO codes, and AI `req=`/`ex=` pairing rules
     */
    public function gs1(array|Closure $fill = [], array|Closure $require = [], bool|Closure $keepMissing = false, string|Closure|null $store = null, bool|Closure $strict = false): static
    {
        if ($store === '') {
            throw new InvalidArgumentException('gs1(store:) needs a field name.');
        }

        $this->configureGs1($fill, $require, $keepMissing, $strict);
        $this->gs1Store = $store;

        // The browser calls handleGs1Scan() by component key; a stateless component has none by default.
        if ($this->key === null) {
            $this->key('qrGs1Listener');
        }

        return $this;
    }

    /**
     * Check a gun burst as GS1 and fill the mapped fields; called by the
     * listener JS, usable from tests.
     *
     * $scanId and $queuedAt work as on QrScanner::handleScan(): a burst whose
     * scan id the server already processed refills the fields and returns the
     * recorded outcome with `duplicate: true`, without a second QrCodeScanned
     * event; `in_flight: true` means send it again shortly.
     *
     * @return array{passes: bool, code: string, message: ?string, duplicate?: bool, in_flight?: bool, ledger_unavailable?: bool}
     */
    #[Exposed]
    public function handleGs1Scan(string $code, ?string $scanId = null, ?string $queuedAt = null): array
    {
        $code = self::sanitizeScannedValue($code);

        if (
            ! $this->isGs1()
            || (isset($this->container) && ($this->isDisabled() || $this->isHidden() || (method_exists($this, 'isAuthorized') && ! $this->isAuthorized())))
        ) {
            return ['passes' => false, 'code' => $code, 'message' => (string) __('filament-qr-code::ui.scan_rejected')];
        }

        $replay = ScanReplayContext::fromClient($scanId, $queuedAt);

        if (! $replay instanceof ScanReplayContext) {
            return $this->checkGs1Burst($code);
        }

        $livewire = $this->getLivewire();

        /** @var array{passes: bool, code: string, message: ?string, duplicate?: bool, in_flight?: bool, ledger_unavailable?: bool} */
        return ScanReplayRunner::run(
            replay: $replay,
            livewireClass: $livewire::class,
            slot: (string) $this->getKey(),
            run: fn (): array => $this->checkGs1Burst($code, $replay),
            stale: static fn (string $message): array => ['passes' => false, 'code' => $code, 'message' => $message],
            reapply: function (array $outcome): void {
                if (($outcome['passes'] ?? false) === true && is_string($outcome['code'] ?? null)) {
                    $check = $this->getGs1ScanCheck();
                    $elements = $check->inspect($outcome['code']);

                    if ($elements instanceof ElementString) {
                        $this->applyGs1Elements($elements, $check);
                    }
                }
            },
            inFlight: static fn (): array => ['passes' => false, 'code' => $code, 'message' => null, 'in_flight' => true],
            ledgerUnavailable: static fn (string $message): array => ['passes' => false, 'code' => $code, 'message' => $message, 'ledger_unavailable' => true],
            deduplicatedEvent: static fn (array $outcome, ScanReplayContext $replay): ScanReplayDeduplicated => new ScanReplayDeduplicated(
                $replay->scanId,
                $outcome,
                null,
                null,
                $livewire::class,
                $livewire->getId(),
            ),
        );
    }

    /** @return array{passes: bool, code: string, message: ?string} */
    private function checkGs1Burst(string $code, ?ScanReplayContext $replay = null): array
    {
        $check = $this->getGs1ScanCheck();
        $elements = $check->inspect($code);

        if (! $elements instanceof ElementString) {
            return ['passes' => false, 'code' => $code, 'message' => $elements];
        }

        $this->applyGs1Elements($elements, $check);

        event(new QrCodeScanned(
            code: $elements->bracketed(),
            source: ScanInput::Hardware->value,
            context: ['gs1' => $elements->toArray(), ...($replay?->toContext() ?? [])],
        ));

        return ['passes' => true, 'code' => $elements->bracketed(), 'message' => null];
    }

    /** Fill the mapped fields and the store field from a checked GS1 string. */
    private function applyGs1Elements(ElementString $elements, Gs1ScanCheck $check): void
    {
        $this->fillGs1Fields($elements, $check);

        $store = $this->getGs1StorePath();

        if ($store !== null) {
            $this->makeSetUtility()($store, $elements->bracketed());
        }
    }

    /**
     * GS1 mode: keep bursts in the browser while the server cannot be reached
     * and send them in order once it can, each with a scan id so a burst the
     * server already applied is not applied twice.
     */
    public function queueWhenOffline(bool|Closure $condition = true): static
    {
        $this->queueWhenOffline = $condition;

        return $this;
    }

    /**
     * GS1 mode: queue while offline with this listener's own limits (`maxItems`,
     * `ttlMinutes`) and form submit guard (`submitGuard`). Null falls back to
     * `qr-code.scan.queue.*`.
     */
    public function offlineQueue(?int $maxItems = null, ?int $ttlMinutes = null, QueueSubmitGuard|Closure|null $submitGuard = null): static
    {
        $this->queueWhenOffline = true;
        $this->offlineQueueMaxItems = $maxItems;
        $this->offlineQueueTtlMinutes = $ttlMinutes;

        if ($submitGuard !== null) {
            $this->queueSubmitGuard = $submitGuard;
        }

        return $this;
    }

    /**
     * GS1 mode: what a form submit does while this listener holds queued bursts:
     * Block (default), Warn (confirm first), or Off. Config: `qr-code.scan.queue.submit_guard`.
     */
    public function queueSubmitGuard(QueueSubmitGuard|Closure|null $guard): static
    {
        $this->queueSubmitGuard = $guard;

        return $this;
    }

    public function shouldQueueWhenOffline(): bool
    {
        return $this->isGs1() && (bool) $this->evaluate($this->queueWhenOffline);
    }

    /** The field that receives the bracketed label, relative to the listener, or null. */
    public function getGs1StorePath(): ?string
    {
        $store = $this->evaluate($this->gs1Store);

        return is_string($store) && $store !== '' ? $store : null;
    }

    /** Focus the next registered field after each routed scan. */
    public function autoFocusNext(bool|Closure $condition = true): static
    {
        $this->autoFocusNext = $condition;

        return $this;
    }

    /**
     * @return array<int, string>
     */
    public function getFields(): array
    {
        $fields = $this->evaluate($this->fields);
        if (! is_array($fields)) {
            return [];
        }

        $result = [];
        foreach ($fields as $field) {
            if (is_string($field)) {
                $result[] = $field;
            }
        }

        return $result;
    }

    /** Fill the first empty input in this listener's form when no registered field is free; false dispatches `qr-scan-unrouted` (config `hardware_scanner.fallback_to_any_input`). */
    public function fallbackToAnyInput(bool|Closure $condition = true): static
    {
        $this->fallbackToAnyInput = $condition;

        return $this;
    }

    public function shouldFallbackToAnyInput(): bool
    {
        if ($this->fallbackToAnyInput === null) {
            return (bool) config('qr-code.hardware_scanner.fallback_to_any_input', true);
        }

        return (bool) $this->evaluate($this->fallbackToAnyInput);
    }

    /** Exclude `search` and `password` inputs from fallbackToAnyInput() matching (config `hardware_scanner.fallback_exclude_search_and_password`). */
    public function fallbackExcludeSearchAndPassword(bool|Closure $condition = true): static
    {
        $this->fallbackExcludeSearchAndPassword = $condition;

        return $this;
    }

    public function shouldFallbackExcludeSearchAndPassword(): bool
    {
        if ($this->fallbackExcludeSearchAndPassword === null) {
            return (bool) config('qr-code.hardware_scanner.fallback_exclude_search_and_password', false);
        }

        return (bool) $this->evaluate($this->fallbackExcludeSearchAndPassword);
    }

    public function isAutoFocusNext(): bool
    {
        return (bool) $this->evaluate($this->autoFocusNext);
    }

    /** @return array<string, mixed> */
    public function getComponentScanPayload(): array
    {
        $payload = [
            'fields' => $this->getFields(),
            'fallbackToAnyInput' => $this->shouldFallbackToAnyInput(),
            'autoFocusNext' => $this->isAutoFocusNext(),
            'gs1' => $this->isGs1(),
        ];

        if ($this->shouldFallbackExcludeSearchAndPassword()) {
            $payload['fallbackExcludeSearchAndPassword'] = true;
        }

        if (! $this->isGs1()) {
            return $payload;
        }

        $payload['scanFailedMessage'] = ScanMessages::scanFailed();

        try {
            $key = $this->getKey();
        } catch (Throwable) {
            return $payload;
        }

        if (blank($key)) {
            return $payload;
        }

        $payload['componentKey'] = $key;

        if ($this->shouldQueueWhenOffline()) {
            try {
                $livewireClass = $this->getLivewire()::class;
            } catch (Throwable) {
                $livewireClass = null;
            }

            $slot = (string) $key;

            try {
                $record = $this->getRecord(false);
            } catch (Throwable) {
                $record = null;
            }

            if ($record instanceof Model) {
                $recordKey = $record->getKey();
                if (is_scalar($recordKey) && $recordKey !== '') {
                    $slot .= '|'.$record::class.'#'.(string) $recordKey;
                }
            } elseif (is_array($record) && isset($record['id']) && is_scalar($record['id']) && $record['id'] !== '') {
                $slot .= '|array#'.(string) $record['id'];
            }

            $guard = $this->evaluate($this->queueSubmitGuard);

            $payload['offline'] = 'queue';
            $payload['offlineQueue'] = OfflineQueueOptions::payload(
                $this->offlineQueueMaxItems,
                $this->offlineQueueTtlMinutes,
                $livewireClass,
                $slot,
                $guard instanceof QueueSubmitGuard ? $guard : null,
            );
            $payload = [...$payload, ...ScanMessages::forQueue()];
        }

        return $payload;
    }
}
