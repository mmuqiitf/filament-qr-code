<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Forms\Components;

use Closure;
use Filament\Schemas\Components\Component;
use Filament\Support\Components\Attributes\ExposedLivewireMethod;
use InvalidArgumentException;
use Mmuqiitf\FilamentQrCode\Concerns\HasFeedback;
use Mmuqiitf\FilamentQrCode\Concerns\HasGs1Scan;
use Mmuqiitf\FilamentQrCode\Concerns\HasHardwareScanner;
use Mmuqiitf\FilamentQrCode\Concerns\HasScanPayload;
use Mmuqiitf\FilamentQrCode\Enums\ScanInput;
use Mmuqiitf\FilamentQrCode\Events\QrCodeScanned;
use Mmuqiitf\FilamentQrCode\Events\ScanReplayDeduplicated;
use Mmuqiitf\FilamentQrCode\Exceptions\ScanLedgerUnavailableException;
use Mmuqiitf\FilamentQrCode\Gs1\ElementString;
use Mmuqiitf\FilamentQrCode\Support\Gs1ScanCheck;
use Mmuqiitf\FilamentQrCode\Support\OfflineQueueOptions;
use Mmuqiitf\FilamentQrCode\Support\ScanMessages;
use Mmuqiitf\FilamentQrCode\Support\ScanReplayAttempt;
use Mmuqiitf\FilamentQrCode\Support\ScanReplayContext;
use Mmuqiitf\FilamentQrCode\Support\ScanReplayGuard;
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
    #[ExposedLivewireMethod]
    public function handleGs1Scan(string $code, ?string $scanId = null, ?string $queuedAt = null): array
    {
        $code = self::sanitizeScannedValue($code);

        if (! $this->isGs1()) {
            return ['passes' => false, 'code' => $code, 'message' => (string) __('filament-qr-code::ui.scan_rejected')];
        }

        $replay = ScanReplayContext::fromClient($scanId, $queuedAt);

        if (! $replay instanceof ScanReplayContext) {
            return $this->checkGs1Burst($code);
        }

        $guard = app(ScanReplayGuard::class);

        $livewire = $this->getLivewire();
        $scope = $guard->scope($livewire::class, (string) $this->getKey());

        try {
            /** @var array{passes: bool, code: string, message: ?string, duplicate?: bool, in_flight?: bool, ledger_unavailable?: bool} */
            return $guard->run(
                $replay,
                $scope,
                function (ScanReplayAttempt $attempt) use ($code, $replay, $guard): array {
                    if ($guard->isStale($replay)) {
                        $attempt->dontRemember();

                        return ['passes' => false, 'code' => $code, 'message' => (string) __('filament-qr-code::ui.scan_replay_expired')];
                    }

                    return $this->checkGs1Burst($code, $replay);
                },
                function (array $outcome) use ($replay, $livewire): void {
                    if (($outcome['passes'] ?? false) === true && is_string($outcome['code'] ?? null)) {
                        $check = $this->getGs1ScanCheck();
                        $elements = $check->inspect($outcome['code']);

                        if ($elements instanceof ElementString) {
                            $this->applyGs1Elements($elements, $check);
                        }
                    }

                    event(new ScanReplayDeduplicated($replay->scanId, $outcome, null, null, $livewire::class, $livewire->getId()));
                },
                fn (): array => ['passes' => false, 'code' => $code, 'message' => null, 'in_flight' => true],
            );
        } catch (ScanLedgerUnavailableException $exception) {
            report($exception);

            return ['passes' => false, 'code' => $code, 'message' => (string) __('filament-qr-code::ui.scan_ledger_unavailable'), 'ledger_unavailable' => true];
        }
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

            $payload['offline'] = 'queue';
            $payload['offlineQueue'] = OfflineQueueOptions::payload(null, null, $livewireClass, (string) $key);
            $payload = [...$payload, ...ScanMessages::forQueue()];
        }

        return $payload;
    }
}
