<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Forms\Components;

use Closure;
use Filament\Schemas\Components\Component;
use Filament\Support\Components\Attributes\Exposed;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Database\Eloquent\Model;
use InvalidArgumentException;
use Mmuqiitf\FilamentQrCode\Concerns\HasFeedback;
use Mmuqiitf\FilamentQrCode\Concerns\HasGs1Scan;
use Mmuqiitf\FilamentQrCode\Concerns\HasHardwareScanner;
use Mmuqiitf\FilamentQrCode\Concerns\HasScanPayload;
use Mmuqiitf\FilamentQrCode\Contracts\ScanCheckStage;
use Mmuqiitf\FilamentQrCode\Enums\QueueSubmitGuard;
use Mmuqiitf\FilamentQrCode\Enums\ScanInput;
use Mmuqiitf\FilamentQrCode\Events\QrCodeScanned;
use Mmuqiitf\FilamentQrCode\Events\ScanAccepted;
use Mmuqiitf\FilamentQrCode\Events\ScanRejected;
use Mmuqiitf\FilamentQrCode\Events\ScanReplayDeduplicated;
use Mmuqiitf\FilamentQrCode\Gs1\ElementString;
use Mmuqiitf\FilamentQrCode\Support\Gs1ScanCheck;
use Mmuqiitf\FilamentQrCode\Support\OfflineQueueOptions;
use Mmuqiitf\FilamentQrCode\Support\ScanCheckPipeline;
use Mmuqiitf\FilamentQrCode\Support\ScanMessages;
use Mmuqiitf\FilamentQrCode\Support\ScanReplayContext;
use Mmuqiitf\FilamentQrCode\Support\ScanReplayRunner;
use Mmuqiitf\FilamentQrCode\Support\ScanResult;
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

    /** @var class-string<Model>|Closure|null */
    protected string|Closure|null $lookupModel = null;

    protected string|Closure $lookupColumn = 'code';

    protected ?Closure $modifyLookupQueryUsing = null;

    protected ?Closure $lookupResolver = null;

    protected bool $lookupFallback = false;

    /** @var array<int, mixed> */
    protected array $scanRules = [];

    /** @var array<int, Closure> */
    protected array $scanCheckClosures = [];

    /** @var array<int, ScanCheckStage|class-string<ScanCheckStage>> */
    protected array $scanStages = [];

    protected ?Closure $onScannedCallback = null;

    protected ?Closure $onRejectedCallback = null;

    protected ?ElementString $lastBurstGs1 = null;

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

    /**
     * Find a model by the scanned hardware burst; unmatched scans are rejected.
     * Reuses ScanCheckPipeline and handles the burst in a single Livewire call.
     *
     * @param  class-string<Model>|Closure  $model
     */
    public function lookup(string|Closure $model, string|Closure $column = 'code', ?Closure $modifyQueryUsing = null): static
    {
        $this->lookupModel = $model;
        $this->lookupColumn = $column;
        $this->modifyLookupQueryUsing = $modifyQueryUsing;
        $this->ensureServerComponentKey('qrLookupListener');

        return $this;
    }

    /**
     * Resolve a hardware burst with a custom lookup closure (replaces lookup()
     * unless $fallback is true). Return null or false for "not found".
     */
    public function lookupUsing(?Closure $resolver, bool $fallback = false): static
    {
        $this->lookupResolver = $resolver;
        $this->lookupFallback = $fallback;
        $this->ensureServerComponentKey('qrLookupListener');

        return $this;
    }

    /**
     * Laravel validation rules or a closure each server-checked hardware burst must pass.
     *
     * @param  array<int, mixed>|ValidationRule|Closure  $rules
     */
    public function validateUsing(array|ValidationRule|Closure $rules): static
    {
        if ($rules instanceof Closure) {
            $this->scanCheckClosures[] = $rules;
        } else {
            $this->scanRules = [...$this->scanRules, ...(is_array($rules) ? $rules : [$rules])];
        }

        $this->ensureServerComponentKey('qrLookupListener');

        return $this;
    }

    /**
     * Add custom scan check stages that run after rules, lookup, and closures.
     *
     * @param  ScanCheckStage|class-string<ScanCheckStage>  ...$stages
     */
    public function pipe(ScanCheckStage|string ...$stages): static
    {
        foreach ($stages as $stage) {
            $this->scanStages[] = ScanCheckPipeline::ensureStage($stage);
        }

        $this->ensureServerComponentKey('qrLookupListener');

        return $this;
    }

    /** Callback run when a server-checked listener scan passes. */
    public function onScanned(?Closure $callback): static
    {
        $this->onScannedCallback = $callback;
        $this->ensureServerComponentKey('qrLookupListener');

        return $this;
    }

    /** Callback run when a server-checked listener scan is rejected. */
    public function onRejected(?Closure $callback): static
    {
        $this->onRejectedCallback = $callback;
        $this->ensureServerComponentKey('qrLookupListener');

        return $this;
    }

    /** Whether headless lookup / server scan checks are configured on this listener. */
    public function hasLookup(): bool
    {
        return $this->lookupModel !== null
            || $this->lookupResolver !== null
            || $this->scanRules !== []
            || $this->scanCheckClosures !== []
            || $this->scanStages !== []
            || $this->onScannedCallback !== null
            || $this->onRejectedCallback !== null;
    }

    /**
     * Build the shared ScanCheckPipeline for headless listener checks.
     */
    public function getScanCheckPipeline(): ScanCheckPipeline
    {
        /** @var class-string<Model>|null $model */
        $model = $this->evaluate($this->lookupModel);

        return new ScanCheckPipeline(
            rules: $this->scanRules,
            closures: $this->scanCheckClosures,
            lookupModel: $model,
            lookupColumn: (string) $this->evaluate($this->lookupColumn),
            modifyLookupQueryUsing: $this->modifyLookupQueryUsing,
            lookupResolver: $this->lookupResolver,
            lookupFallback: $this->lookupFallback,
            stages: $this->scanStages,
            component: $this,
        );
    }

    /**
     * Run a code through this listener's GS1 (when enabled) and ScanCheckPipeline
     * checks without needing a throwaway QrScanner instance.
     */
    public function checkScan(string $code, ScanInput $source = ScanInput::Hardware): ScanResult
    {
        $this->lastBurstGs1 = null;
        $code = self::sanitizeScannedValue($code);
        $context = [];

        if ($this->isGs1()) {
            $elements = $this->getGs1ScanCheck()->inspect($code);

            if (! $elements instanceof ElementString) {
                return ScanResult::reject($code, $source, $elements);
            }

            $this->lastBurstGs1 = $elements;
            $code = $elements->bracketed();
            $context['gs1'] = $elements;
        }

        return $this->getScanCheckPipeline()->run(
            $code,
            $source,
            fn (Closure $closure, array $named = [], array $typed = []): mixed => $this->evaluate($closure, $named, $typed),
            (string) __('filament-qr-code::ui.scan'),
            $context,
        );
    }

    /**
     * Run a server-checked lookup burst in a single Livewire round-trip; called
     * by the listener JS and usable directly in tests. Supports ScanReplayRunner
     * deduplication when `$scanId` is provided.
     *
     * @return array{passes: bool, code: string, source: ?string, message: ?string, record_key: mixed, duplicate?: bool, in_flight?: bool, ledger_unavailable?: bool}
     */
    #[Exposed]
    public function handleLookupScan(string $code, ?string $scanId = null, ?string $queuedAt = null): array
    {
        $code = self::sanitizeScannedValue($code);

        if (
            ! $this->hasLookup()
            || (isset($this->container) && ($this->isDisabled() || $this->isHidden() || (method_exists($this, 'isAuthorized') && ! $this->isAuthorized())))
        ) {
            return ScanResult::reject($code, ScanInput::Hardware, (string) __('filament-qr-code::ui.scan_rejected'))->toClient();
        }

        $replay = ScanReplayContext::fromClient($scanId, $queuedAt);

        if (! $replay instanceof ScanReplayContext) {
            return $this->executeLookupScan($code);
        }

        $livewire = $this->getLivewire();

        /** @var array{passes: bool, code: string, source: ?string, message: ?string, record_key: mixed, duplicate?: bool, in_flight?: bool, ledger_unavailable?: bool} */
        return ScanReplayRunner::run(
            replay: $replay,
            livewireClass: $livewire::class,
            slot: (string) $this->getKey(),
            run: fn (): array => $this->executeLookupScan($code, $replay),
            stale: static fn (string $message): array => ScanResult::reject($code, ScanInput::Hardware, $message)->toClient(),
            reapply: static function (): void {},
            inFlight: static fn (): array => [...(new ScanResult(passes: false, code: $code, source: ScanInput::Hardware))->toClient(), 'in_flight' => true],
            ledgerUnavailable: static fn (string $message): array => [
                ...ScanResult::reject($code, ScanInput::Hardware, $message)->toClient(),
                'ledger_unavailable' => true,
            ],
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

    /** @return array{passes: bool, code: string, source: ?string, message: ?string, record_key: mixed} */
    private function executeLookupScan(string $code, ?ScanReplayContext $replay = null): array
    {
        $result = $this->checkScan($code, ScanInput::Hardware);
        $gs1 = $this->lastBurstGs1;
        $field = $this->listenerEventField();
        $eventContext = $this->scanEventContext();

        if (! $result->passes) {
            $this->evaluateListenerCallback($this->onRejectedCallback, $result, $replay, $gs1);
            event(new ScanRejected($result, $field, ...$eventContext, replay: $replay));

            return $result->toClient();
        }

        $this->evaluateListenerCallback($this->onScannedCallback, $result, $replay, $gs1);
        event(new ScanAccepted($result, $field, ...$eventContext, replay: $replay));
        event(new QrCodeScanned(
            code: $result->code,
            source: ScanInput::Hardware->value,
            context: [
                'record_key' => $result->recordKey(),
                ...($gs1 instanceof ElementString ? ['gs1' => $gs1->toArray()] : []),
                ...($replay?->toContext() ?? []),
            ],
        ));

        return $result->toClient();
    }

    private function evaluateListenerCallback(?Closure $callback, ScanResult $result, ?ScanReplayContext $replay, ?ElementString $gs1): void
    {
        if (! $callback instanceof Closure) {
            return;
        }

        $named = [
            'result' => $result,
            'code' => $result->code,
            'record' => $result->record,
            'source' => $result->source,
            'scanId' => $replay?->scanId,
            'replay' => $replay,
        ];
        $typed = [
            ScanResult::class => $result,
            ScanInput::class => $result->source,
        ];

        if ($this->isGs1() || $gs1 instanceof ElementString) {
            $named['gs1'] = $gs1;
            $typed[ElementString::class] = $gs1;
        }

        $this->evaluate($callback, $named, $typed);
    }

    /** @return array{statePath: ?string, livewireClass: ?string, livewireId: ?string} */
    private function scanEventContext(): array
    {
        try {
            $livewire = $this->getLivewire();

            return ['statePath' => null, 'livewireClass' => $livewire::class, 'livewireId' => $livewire->getId()];
        } catch (Throwable) {
            return ['statePath' => null, 'livewireClass' => null, 'livewireId' => null];
        }
    }

    private function listenerEventField(): string
    {
        try {
            $key = $this->getKey();

            return is_string($key) && $key !== '' ? $key : 'listener';
        } catch (Throwable) {
            return 'listener';
        }
    }

    private function ensureServerComponentKey(string $default): void
    {
        if ($this->key === null) {
            $this->key($default);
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

        if ($this->hasLookup()) {
            $result = $this->getScanCheckPipeline()->run(
                $elements->bracketed(),
                ScanInput::Hardware,
                fn (Closure $closure, array $named = [], array $typed = []): mixed => $this->evaluate($closure, $named, $typed),
                (string) __('filament-qr-code::ui.scan'),
                ['gs1' => $elements],
            );
            $field = $this->listenerEventField();
            $eventContext = $this->scanEventContext();

            if (! $result->passes) {
                $this->evaluateListenerCallback($this->onRejectedCallback, $result, $replay, $elements);
                event(new ScanRejected($result, $field, ...$eventContext, replay: $replay));

                return ['passes' => false, 'code' => $result->code, 'message' => $result->message];
            }

            $this->applyGs1Elements($elements, $check);
            $this->evaluateListenerCallback($this->onScannedCallback, $result, $replay, $elements);
            event(new ScanAccepted($result, $field, ...$eventContext, replay: $replay));
            event(new QrCodeScanned(
                code: $elements->bracketed(),
                source: ScanInput::Hardware->value,
                context: [
                    'gs1' => $elements->toArray(),
                    'record_key' => $result->recordKey(),
                    ...($replay?->toContext() ?? []),
                ],
            ));

            return ['passes' => true, 'code' => $elements->bracketed(), 'message' => null];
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
        return ($this->isGs1() || $this->hasLookup()) && (bool) $this->evaluate($this->queueWhenOffline);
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

        if (! $this->isGs1() && ! $this->hasLookup()) {
            return $payload;
        }

        if (! $this->isGs1()) {
            $payload['lookup'] = true;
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
