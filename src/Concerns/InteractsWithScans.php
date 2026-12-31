<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Concerns;

use Closure;
use Filament\Support\Components\Attributes\Exposed;
use Mmuqiitf\FilamentQrCode\Enums\ScanInput;
use Mmuqiitf\FilamentQrCode\Events\QrCodeScanned;
use Mmuqiitf\FilamentQrCode\Events\ScanAccepted;
use Mmuqiitf\FilamentQrCode\Events\ScanRejected;
use Mmuqiitf\FilamentQrCode\Events\ScanReplayDeduplicated;
use Mmuqiitf\FilamentQrCode\Exceptions\ScanReplayInFlightException;
use Mmuqiitf\FilamentQrCode\Gs1\ElementString;
use Mmuqiitf\FilamentQrCode\Support\ScanReplayAttempt;
use Mmuqiitf\FilamentQrCode\Support\ScanReplayContext;
use Mmuqiitf\FilamentQrCode\Support\ScanReplayRunner;
use Mmuqiitf\FilamentQrCode\Support\ScanResult;
use Throwable;

trait InteractsWithScans
{
    use HasScanChecks;

    protected ?Closure $onScannedCallback = null;

    protected ?Closure $onRejectedCallback = null;

    /** The scan id (and queue time) of the scan being handled, when the browser sent one. */
    protected ?ScanReplayContext $scanReplay = null;

    /** True while a scan id the server already processed is re-applied: state only, no callbacks or events. */
    protected bool $isReplayingDuplicate = false;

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
    #[Exposed]
    public function handleScan(string $code, string $source, ?string $scanId = null, ?string $queuedAt = null): array
    {
        $input = ScanInput::fromClient($source);
        $code = $this->normalizeScannedCode($code);

        if (
            $this->isDisabled()
            || $this->isReadOnly()
            || (isset($this->container) && ($this->isHidden() || (method_exists($this, 'isAuthorized') && ! $this->isAuthorized())))
        ) {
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
        $context = $this->scanEventContext();

        /** @var array{passes: bool, code: string, source: ?string, message: ?string, record_key: mixed, duplicate?: bool, in_flight?: bool, ledger_unavailable?: bool} */
        return ScanReplayRunner::run(
            replay: $replay,
            livewireClass: $context['livewireClass'] ?? static::class,
            slot: $context['statePath'] ?? $this->getName(),
            run: fn (ScanReplayAttempt $attempt): array => $this->handleCheckedScan($code, $input, $attempt),
            stale: fn (string $message): array => ScanResult::reject($code, $input, $message)->toClient(),
            reapply: function (array $outcome) use ($input): void {
                $this->reapplyRecordedScan($outcome, $input);
            },
            inFlight: fn (): array => [...(new ScanResult(passes: false, code: $code, source: $input))->toClient(), 'in_flight' => true],
            ledgerUnavailable: fn (string $message): array => [
                ...ScanResult::reject($code, $input, $message)->toClient(),
                'ledger_unavailable' => true,
            ],
            deduplicatedEvent: fn (array $outcome, ScanReplayContext $replay): ScanReplayDeduplicated => new ScanReplayDeduplicated(
                $replay->scanId,
                $outcome,
                $this->getName(),
                ...$context,
            ),
        );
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

        $named = [
            'result' => $result,
            'code' => $result->code,
            'record' => $result->record,
            'source' => $result->source,
            'scanId' => $this->scanReplay?->scanId,
            'replay' => $this->scanReplay,
        ];
        $typed = [
            ScanResult::class => $result,
            ScanInput::class => $result->source,
        ];

        $extra = $this->scanCheckContext();

        if (array_key_exists('gs1', $extra)) {
            $gs1 = $extra['gs1'] instanceof ElementString ? $extra['gs1'] : null;
            $named['gs1'] = $gs1;
            $typed[ElementString::class] = $gs1;
        }

        $this->evaluate($callback, $named, $typed);
    }

    /** Callback run on a rejected server-checked scan (injects $code, $record, $source, $result, and $scanId or $replay when the browser sent a scan id). */
    public function onRejected(?Closure $callback): static
    {
        $this->onRejectedCallback = $callback;

        return $this;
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
}
