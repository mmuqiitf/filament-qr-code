<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Concerns;

use Closure;
use Filament\Support\Components\Attributes\ExposedLivewireMethod;
use Illuminate\Contracts\Support\Htmlable;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Database\Eloquent\Model;
use Mmuqiitf\FilamentQrCode\Contracts\ScanCheckStage;
use Mmuqiitf\FilamentQrCode\Enums\ScanInput;
use Mmuqiitf\FilamentQrCode\Events\QrCodeScanned;
use Mmuqiitf\FilamentQrCode\Events\ScanAccepted;
use Mmuqiitf\FilamentQrCode\Events\ScanRejected;
use Mmuqiitf\FilamentQrCode\Events\ScanReplayDeduplicated;
use Mmuqiitf\FilamentQrCode\Exceptions\ScanLedgerUnavailableException;
use Mmuqiitf\FilamentQrCode\Exceptions\ScanReplayInFlightException;
use Mmuqiitf\FilamentQrCode\Support\ConfigValue;
use Mmuqiitf\FilamentQrCode\Support\ScanCheckPipeline;
use Mmuqiitf\FilamentQrCode\Support\ScanMessages;
use Mmuqiitf\FilamentQrCode\Support\ScanReplayAttempt;
use Mmuqiitf\FilamentQrCode\Support\ScanReplayContext;
use Mmuqiitf\FilamentQrCode\Support\ScanReplayGuard;
use Mmuqiitf\FilamentQrCode\Support\ScanResult;
use Mmuqiitf\FilamentQrCode\Validation\ScanChecksRule;
use Throwable;

trait InteractsWithScans
{
    /** @var array<int, mixed> */
    protected array $scanRules = [];

    /** @var array<int, Closure> */
    protected array $scanCheckClosures = [];

    /** @var class-string<Model>|Closure|null */
    protected string|Closure|null $lookupModel = null;

    protected string|Closure $lookupColumn = 'code';

    protected ?Closure $lookupResolver = null;

    protected bool $lookupFallback = false;

    /** @var array<int, ScanCheckStage|class-string<ScanCheckStage>> */
    protected array $scanStages = [];

    protected ?Closure $scanNormalizer = null;

    protected ?Closure $modifyLookupQueryUsing = null;

    protected int|Closure|null $cooldownMs = null;

    protected bool $hasRegisteredScanChecksRule = false;

    protected ?Closure $onScannedCallback = null;

    protected ?Closure $onRejectedCallback = null;

    /** The scan id (and queue time) of the scan being handled, when the browser sent one. */
    protected ?ScanReplayContext $scanReplay = null;

    /** True while a scan id the server already processed is re-applied: state only, no callbacks or events. */
    protected bool $isReplayingDuplicate = false;

    protected bool|Closure|null $clearOnReject = null;

    /**
     * Laravel rules or a closure each live scan must pass on the server.
     *
     * @param  array<int, mixed>|ValidationRule|Closure  $rules
     */
    public function validateUsing(array|ValidationRule|Closure $rules): static
    {
        $this->registerScanChecksRule();

        if ($rules instanceof Closure) {
            $this->scanCheckClosures[] = $rules;

            return $this;
        }

        $this->scanRules = [...$this->scanRules, ...(is_array($rules) ? $rules : [$rules])];

        return $this;
    }

    /**
     * Run the server checks for a scan; called by the field JS, usable from tests.
     *
     * $scanId is the UUID the browser made for this scan and $queuedAt when it
     * was scanned, if the browser held it back. With a scan id, a scan the server
     * already processed is not run again: the recorded outcome comes back with
     * `duplicate: true`, the state is restored, and onScanned(), the events and
     * the audit log are skipped. `in_flight: true` means another request is still
     * processing the id (or a ScanReplay::once() in a callback is); send it again
     * shortly. `ledger_unavailable: true` means the scan ledger cannot record ids
     * (a cache store without locks): final, not worth retrying.
     *
     * @return array{passes: bool, code: string, source: ?string, message: ?string, record_key: mixed, duplicate?: bool, in_flight?: bool, ledger_unavailable?: bool}
     */
    #[ExposedLivewireMethod]
    public function handleScan(string $code, string $source, ?string $scanId = null, ?string $queuedAt = null): array
    {
        $input = ScanInput::fromClient($source);
        $code = $this->normalizeScannedCode($code);

        if ($this->isDisabled() || $this->isReadOnly()) {
            return ScanResult::reject($code, $input, __('filament-qr-code::ui.scan_rejected'))->toClient();
        }

        $replay = ScanReplayContext::fromClient($scanId, $queuedAt);

        if (! $replay instanceof ScanReplayContext) {
            return $this->handleCheckedScan($code, $input);
        }

        $this->scanReplay = $replay;

        try {
            return $this->handleReplayedScan($code, $input, $replay);
        } finally {
            $this->scanReplay = null;
        }
    }

    /**
     * @return array{passes: bool, code: string, source: ?string, message: ?string, record_key: mixed, duplicate?: bool, in_flight?: bool, ledger_unavailable?: bool}
     */
    private function handleReplayedScan(string $code, ScanInput $input, ScanReplayContext $replay): array
    {
        $guard = app(ScanReplayGuard::class);

        $context = $this->scanEventContext();

        try {
            /** @var array{passes: bool, code: string, source: ?string, message: ?string, record_key: mixed, duplicate?: bool, in_flight?: bool, ledger_unavailable?: bool} */
            return $guard->run(
                $replay,
                $guard->scope($context['livewireClass'] ?? static::class, $context['statePath'] ?? $this->getName()),
                function (ScanReplayAttempt $attempt) use ($code, $input, $guard, $replay): array {
                    if ($guard->isStale($replay)) {
                        $attempt->dontRemember();

                        return ScanResult::reject($code, $input, __('filament-qr-code::ui.scan_replay_expired'))->toClient();
                    }

                    return $this->handleCheckedScan($code, $input, $attempt);
                },
                function (array $outcome) use ($input, $replay, $context): void {
                    $this->reapplyRecordedScan($outcome, $input);

                    event(new ScanReplayDeduplicated($replay->scanId, $outcome, $this->getName(), ...$context));
                },
                fn (): array => [...(new ScanResult(passes: false, code: $code, source: $input))->toClient(), 'in_flight' => true],
            );
        } catch (ScanLedgerUnavailableException $exception) {
            report($exception);

            // Final: retrying cannot help until the ledger store is fixed.
            return [
                ...ScanResult::reject($code, $input, __('filament-qr-code::ui.scan_ledger_unavailable'))->toClient(),
                'ledger_unavailable' => true,
            ];
        }
    }

    /**
     * @return array{passes: bool, code: string, source: ?string, message: ?string, record_key: mixed, in_flight?: bool}
     */
    private function handleCheckedScan(string $code, ScanInput $input, ?ScanReplayAttempt $attempt = null): array
    {
        $result = $this->runScanChecks($code, $input);

        if (! $result->passes) {
            $this->rejectScan($result);

            return $result->toClient();
        }

        $previousState = $this->getState();

        try {
            $this->acceptScan($result);
        } catch (ScanReplayInFlightException) {
            // ScanReplay::once() in a callback: another request still runs that side
            // effect. Not a rejection; the browser sends the scan again shortly.
            $this->state($previousState);
            $attempt?->dontRemember();

            return [...(new ScanResult(passes: false, code: $result->code, source: $result->source))->toClient(), 'in_flight' => true];
        } catch (Throwable $exception) {
            report($exception);

            $this->state($previousState);

            // A callback that threw may work next time; let the same scan id try again.
            $attempt?->dontRemember();

            $failure = ScanResult::reject($result->code, $result->source, __('filament-qr-code::ui.scan_failed'));

            event(new ScanRejected($failure, $this->getName(), ...$this->scanEventContext(), replay: $this->scanReplay));

            return $failure->toClient();
        }

        return $result->toClient();
    }

    /**
     * A scan id the server already processed: write the recorded outcome to the
     * field again (state, GS1 fill, afterStateUpdated, the continuous reset) so
     * the browser converges after a lost response, without onScanned(),
     * onRejected(), the events or the audit log.
     *
     * @param  array<string, mixed>  $outcome
     */
    private function reapplyRecordedScan(array $outcome, ScanInput $input): void
    {
        $message = $outcome['message'] ?? null;
        $source = ScanInput::fromClient(is_string($outcome['source'] ?? null) ? $outcome['source'] : $input->value);
        $code = is_string($outcome['code'] ?? null) ? $outcome['code'] : '';
        $passes = ($outcome['passes'] ?? false) === true;
        $result = new ScanResult(
            passes: $passes,
            code: $code,
            source: $source,
            record: $passes ? $this->lookupRecordForReplay($code, $source) : null,
            message: is_string($message) ? $message : null,
        );

        $this->isReplayingDuplicate = true;

        try {
            $result->passes ? $this->acceptScan($result) : $this->rejectScan($result);
        } finally {
            $this->isReplayingDuplicate = false;
        }
    }

    /** The record the lookup would attach, so a replayed acceptScan still sees it. A miss stays null. */
    private function lookupRecordForReplay(string $code, ScanInput $source): mixed
    {
        if ($code === '') {
            return null;
        }

        return $this->getScanCheckPipeline()->lookupRecord(
            $code,
            $source,
            fn (Closure $closure, array $named = [], array $typed = []): mixed => $this->evaluate($closure, $named, $typed),
        );
    }

    protected function acceptScan(ScanResult $result): void
    {
        $this->state($result->code);
        $this->callAfterStateUpdated();
        $this->completeAcceptedScan($result);
    }

    /** The accepted-scan tail once state is written: onScanned(), the events and the continuous-mode reset. */
    protected function completeAcceptedScan(ScanResult $result): void
    {
        if (! $this->isReplayingDuplicate) {
            $this->evaluateScanCallback($this->onScannedCallback, $result);

            event(new ScanAccepted($result, $this->getName(), ...$this->scanEventContext(), replay: $this->scanReplay));
            event(new QrCodeScanned(
                code: $result->code,
                source: ($result->source ?? ScanInput::Camera)->value,
                field: $this->getName(),
                context: [
                    'record_key' => $result->recordKey(),
                    'state_path' => $this->scanEventContext()['statePath'],
                    ...($this->scanReplay?->toContext() ?? []),
                ],
            ));
        }

        // Continuous mode: the field is ready for the next scan straight away.
        if ($this->usesContinuousScanMode() && $this->shouldEmptyStateAfterAccept()) {
            $this->state(null);
        }
    }

    /** Provided by HasCodeNormalization. */
    abstract protected function applyCodeNormalizer(string $code): string;

    /** Provided by HasScanMode. */
    abstract public function isContinuous(): bool;

    /** Provided by HasScanMode. */
    abstract protected function shouldEmptyStateAfterAccept(): bool;

    /** Provided by HasScanMode. */
    abstract protected function getContinuousCooldownMs(): int;

    protected function usesContinuousScanMode(): bool
    {
        return $this->isContinuous();
    }

    /** Callback run on an accepted server-checked scan (injects $code, $record, $source, $result, and $scanId or $replay when the browser sent a scan id). */
    public function onScanned(?Closure $callback): static
    {
        $this->onScannedCallback = $callback;

        return $this;
    }

    protected function evaluateScanCallback(?Closure $callback, ScanResult $result): void
    {
        if (! $callback instanceof Closure) {
            return;
        }

        $this->evaluate($callback, [
            'result' => $result,
            'code' => $result->code,
            'record' => $result->record,
            'source' => $result->source,
            'scanId' => $this->scanReplay?->scanId,
            'replay' => $this->scanReplay,
        ], [
            ScanResult::class => $result,
            ScanInput::class => $result->source,
        ]);
    }

    /** Callback run on a rejected server-checked scan (injects $code, $record, $source, $result, and $scanId or $replay when the browser sent a scan id). */
    public function onRejected(?Closure $callback): static
    {
        $this->onRejectedCallback = $callback;

        return $this;
    }

    /** Clear the field when a live scan is rejected (config `scan.clear_on_reject`). */
    public function clearOnReject(bool|Closure $condition = true): static
    {
        $this->clearOnReject = $condition;

        return $this;
    }

    public function shouldClearOnReject(): bool
    {
        if ($this->clearOnReject === null) {
            return ConfigValue::bool('qr-code.scan.clear_on_reject', true);
        }

        return (bool) $this->evaluate($this->clearOnReject);
    }

    protected function rejectScan(ScanResult $result): void
    {
        if ($this->shouldClearOnReject()) {
            $this->state(null);
        }

        if ($this->isReplayingDuplicate) {
            return;
        }

        $this->evaluateScanCallback($this->onRejectedCallback, $result);

        event(new ScanRejected($result, $this->getName(), ...$this->scanEventContext(), replay: $this->scanReplay));
    }

    /**
     * Where a scan happened, for event listeners. Strings only, so queued
     * listeners can serialize the events.
     *
     * @return array{statePath: ?string, livewireClass: ?string, livewireId: ?string}
     */
    protected function scanEventContext(): array
    {
        try {
            $livewire = $this->getLivewire();
            $statePath = $this->getStatePath();
        } catch (Throwable) {
            return ['statePath' => null, 'livewireClass' => null, 'livewireId' => null];
        }

        return ['statePath' => $statePath, 'livewireClass' => $livewire::class, 'livewireId' => $livewire->getId()];
    }

    /**
     * The code every check sees: the normalizeWith() presets (or a trim), then
     * the normalizeUsing() closure.
     *
     * Public API: custom inputs can call it to get the value the checks will see.
     */
    public function normalizeScannedCode(string $code): string
    {
        $code = $this->applyCodeNormalizer($code);

        if (! $this->scanNormalizer instanceof Closure) {
            return $code;
        }

        $normalized = $this->evaluate($this->scanNormalizer, ['code' => $code, 'rawValue' => $code, 'state' => $code]);

        return is_scalar($normalized) ? trim((string) $normalized) : $code;
    }

    /**
     * Find the record yourself (an API, a composite key, a non-Eloquent store).
     * Replaces lookup() on this field unless $fallback, when it runs only after
     * the model lookup found nothing. Return null or false for "not found".
     */
    public function lookupUsing(?Closure $resolver, bool $fallback = false): static
    {
        $this->registerScanChecksRule();

        $this->lookupResolver = $resolver;
        $this->lookupFallback = $fallback;

        return $this;
    }

    /**
     * Add custom checks that run after the rules, lookup and closures.
     *
     * @param  ScanCheckStage|class-string<ScanCheckStage>  ...$stages
     */
    public function pipe(ScanCheckStage|string ...$stages): static
    {
        $this->registerScanChecksRule();

        foreach ($stages as $stage) {
            $this->scanStages[] = ScanCheckPipeline::ensureStage($stage);
        }

        return $this;
    }

    /**
     * Run the field's live-scan checks (rules, lookup, closures, piped stages)
     * on an already normalized code. The first failure stops the run.
     */
    public function runScanChecks(string $code, ?ScanInput $source): ScanResult
    {
        $prepared = $this->prepareScanCode($code, $source);

        if ($prepared instanceof ScanResult) {
            return $prepared;
        }

        return $this->getScanCheckPipeline()->run(
            $prepared,
            $source,
            fn (Closure $closure, array $named = [], array $typed = []): mixed => $this->evaluate($closure, $named, $typed),
            $this->getScanAttributeLabel(),
        );
    }

    /**
     * Rewrite or reject a code before the pipeline runs (QrScanner::gs1()
     * normalizes GS1 strings here). A ScanResult is a rejection.
     */
    protected function prepareScanCode(string $code, ?ScanInput $source): ScanResult|string
    {
        return $code;
    }

    /** Whether prepareScanCode() does anything, which needs the server check. */
    protected function hasScanCodePreparation(): bool
    {
        return false;
    }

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
     * Find a model by the scanned code; the scan is rejected when none matches.
     *
     * @param  class-string<Model>|Closure  $model
     */
    public function lookup(string|Closure $model, string|Closure $column = 'code', ?Closure $modifyQueryUsing = null): static
    {
        $this->registerScanChecksRule();

        $this->lookupModel = $model;
        $this->lookupColumn = $column;
        $this->modifyLookupQueryUsing = $modifyQueryUsing;

        return $this;
    }

    protected function getScanAttributeLabel(): string
    {
        $label = $this->getLabel();

        if ($label instanceof Htmlable) {
            return strip_tags($label->toHtml());
        }

        return (string) $label;
    }

    public function hasServerScanChecks(): bool
    {
        return $this->scanRules !== []
            || $this->scanCheckClosures !== []
            || $this->lookupModel !== null
            || $this->lookupResolver !== null
            || $this->scanStages !== []
            || $this->onScannedCallback !== null
            || $this->onRejectedCallback !== null
            || $this->hasScanCodePreparation()
            || $this->usesContinuousScanMode();
    }

    protected function registerScanChecksRule(): void
    {
        if ($this->hasRegisteredScanChecksRule) {
            return;
        }

        $this->hasRegisteredScanChecksRule = true;

        $this->rule(fn (): ScanChecksRule => new ScanChecksRule($this));
    }

    /** Ignore the same code scanned again within this many milliseconds. */
    public function cooldown(int|Closure $milliseconds): static
    {
        $this->cooldownMs = $milliseconds;

        return $this;
    }

    public function getCooldownMs(): int
    {
        if ($this->cooldownMs !== null) {
            return max(0, (int) $this->evaluate($this->cooldownMs));
        }

        if ($this->usesContinuousScanMode()) {
            return $this->getContinuousCooldownMs();
        }

        if (! $this->hasServerScanChecks()) {
            return 0;
        }

        return ConfigValue::int('qr-code.scan.cooldown_ms', 1500, minimum: 0);
    }

    /** @return array{serverCheck: bool, cooldownMs: int, clearOnReject: bool, scanFailedMessage: string, componentKey?: string} */
    public function getScanChecksScanPayload(): array
    {
        $payload = [
            'serverCheck' => $this->hasServerScanChecks(),
            'cooldownMs' => $this->getCooldownMs(),
            'clearOnReject' => $this->shouldClearOnReject(),
            'scanFailedMessage' => ScanMessages::scanFailed(),
        ];

        try {
            $key = $this->getKey();
        } catch (Throwable) {
            return $payload;
        }

        if (blank($key)) {
            return $payload;
        }

        return [...$payload, 'componentKey' => $key];
    }
}
