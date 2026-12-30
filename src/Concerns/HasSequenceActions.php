<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Concerns;

use Closure;
use Filament\Support\Components\Attributes\Exposed;
use Mmuqiitf\FilamentQrCode\Enums\ScanInput;
use Mmuqiitf\FilamentQrCode\Events\ScanReplayDeduplicated;
use Mmuqiitf\FilamentQrCode\Exceptions\ScanReplayInFlightException;
use Mmuqiitf\FilamentQrCode\Support\ScanReplayAttempt;
use Mmuqiitf\FilamentQrCode\Support\ScanReplayContext;
use Mmuqiitf\FilamentQrCode\Support\ScanReplayRunner;
use Mmuqiitf\FilamentQrCode\Support\ScanResult;
use Mmuqiitf\FilamentQrCode\Support\ScanStep;
use Mmuqiitf\FilamentQrCode\Support\SequenceScanResult;
use Throwable;

/**
 * Browser-invoked #[Exposed] sequence actions, idempotent replay guard, and
 * recorded-outcome reapplication for QrScanSequence.
 *
 * @internal Composed by {@see HasSequenceSteps}; requires the host class to use {@see HasGs1Scan}.
 */
trait HasSequenceActions
{
    /** The scan id (and queue time) of the scan being handled, when the browser sent one. */
    protected ?ScanReplayContext $scanReplay = null;

    /**
     * Run the server checks for one step scan; called by the sequence JS, usable from tests.
     *
     * @return array<string, mixed>
     */
    #[Exposed]
    public function handleStepScan(
        string $step,
        string $code,
        string $source,
        ?string $scanId = null,
        ?string $queuedAt = null,
        bool $deferCompletion = false,
    ): array {
        $input = ScanInput::fromClient($source);
        $trimmed = trim($code);

        if ($this->sequenceUnavailable()) {
            return (new SequenceScanResult(
                scan: ScanResult::reject($trimmed, $input, (string) __('filament-qr-code::ui.scan_rejected')),
                step: $step,
                nextStep: $step,
                values: $this->getSequenceState(),
            ))->toClient();
        }

        return $this->runStepReplay(
            $scanId,
            $queuedAt,
            $step,
            $trimmed,
            $input,
            fn (?ScanReplayAttempt $attempt): array => $this->sequenceEngine()
                ->handleScan($step, $code, $source, $this->getSequenceState(), $deferCompletion)
                ->toClient(),
        );
    }

    /**
     * Run the server checks for a multi-code camera frame; called by the sequence JS.
     *
     * @param  array<int, string>  $codes
     * @return array<string, mixed>
     *
     * @internal Public only because the sequence JS calls it through
     * #[Exposed]; not covered by semver.
     */
    #[Exposed]
    public function handleFrameScans(
        string $step,
        array $codes,
        string $source,
        ?string $scanId = null,
        ?string $queuedAt = null,
        bool $deferCompletion = false,
    ): array {
        $input = ScanInput::fromClient($source);
        $first = isset($codes[0]) ? trim($codes[0]) : '';

        if ($this->sequenceUnavailable()) {
            return [
                ...(new SequenceScanResult(
                    scan: ScanResult::reject($first, $input, (string) __('filament-qr-code::ui.scan_rejected')),
                    step: $step,
                    nextStep: $step,
                    values: $this->getSequenceState(),
                ))->toClient(),
                'accepted_steps' => [],
            ];
        }

        return $this->runStepReplay(
            $scanId,
            $queuedAt,
            $step,
            $first,
            $input,
            fn (?ScanReplayAttempt $attempt): array => $this->sequenceEngine()
                ->handleFrameScans($step, $codes, $source, $this->getSequenceState(), $deferCompletion),
            ['accepted_steps' => []],
        );
    }

    /**
     * Finish whole-set validation and completion once a queued sequence drains
     * after an earlier step deferred completion.
     *
     * @return array<string, mixed>
     *
     * @internal Public only because the sequence JS calls it through
     * #[Exposed]; not covered by semver.
     */
    #[Exposed]
    public function completeQueuedSequence(?string $scanId = null, ?string $queuedAt = null): array
    {
        $lastStep = $this->getLastStepKey();
        $step = $lastStep !== '' ? $lastStep : 'sequence';

        if ($this->sequenceUnavailable()) {
            return (new SequenceScanResult(
                scan: ScanResult::reject('', ScanInput::Manual, (string) __('filament-qr-code::ui.scan_rejected')),
                step: $step,
                nextStep: $step,
                values: $this->getSequenceState(),
            ))->toClient();
        }

        return $this->runStepReplay(
            $scanId,
            $queuedAt,
            $step,
            '',
            ScanInput::Manual,
            fn (?ScanReplayAttempt $attempt): array => $this->sequenceEngine()
                ->completeDeferred($this->getSequenceState())
                ->toClient(),
        );
    }

    /**
     * Finish a waiting or open-ended repeat step (the Done control).
     *
     * @return array<string, mixed>
     *
     * @internal Public only because the sequence JS calls it through
     * #[Exposed]; not covered by semver.
     */
    #[Exposed]
    public function finishStep(
        string $step,
        ?string $scanId = null,
        ?string $queuedAt = null,
        bool $deferCompletion = false,
    ): array {
        if ($this->sequenceUnavailable()) {
            return (new SequenceScanResult(
                scan: ScanResult::reject('', ScanInput::Manual, (string) __('filament-qr-code::ui.scan_rejected')),
                step: $step,
                nextStep: $step,
                values: $this->getSequenceState(),
            ))->toClient();
        }

        return $this->runStepReplay(
            $scanId,
            $queuedAt,
            $step,
            '',
            ScanInput::Manual,
            fn (?ScanReplayAttempt $attempt): array => $this->sequenceEngine()
                ->finishStep($step, $this->getSequenceState(), $deferCompletion)
                ->toClient(),
        );
    }

    /**
     * Remove one collected code from a repeat step (a mis-scan).
     *
     * @return array<string, mixed>
     *
     * @internal Public only because the sequence JS calls it through
     * #[Exposed]; not covered by semver.
     */
    #[Exposed]
    public function removeStepCode(string $step, int $index): array
    {
        if ($this->sequenceUnavailable()) {
            return (new SequenceScanResult(
                scan: ScanResult::reject('', ScanInput::Manual, (string) __('filament-qr-code::ui.scan_rejected')),
                step: $step,
                nextStep: $step,
                values: $this->getSequenceState(),
            ))->toClient();
        }

        return $this->sequenceEngine()
            ->removeStepCode($step, $index, $this->getSequenceState())
            ->toClient();
    }

    /**
     * Clear a step (the Clear control on sticky steps) and ask for it again.
     *
     * @return array<string, mixed>
     *
     * @internal Public only because the sequence JS calls it through
     * #[Exposed]; not covered by semver.
     */
    #[Exposed]
    public function clearStep(string $step): array
    {
        if ($this->sequenceUnavailable()) {
            return (new SequenceScanResult(
                scan: ScanResult::reject('', ScanInput::Manual, (string) __('filament-qr-code::ui.scan_rejected')),
                step: $step,
                nextStep: $step,
                values: $this->getSequenceState(),
            ))->toClient();
        }

        return $this->sequenceEngine()
            ->clearStep($step, $this->getSequenceState())
            ->toClient();
    }

    private function sequenceUnavailable(): bool
    {
        if (! isset($this->container)) {
            return false;
        }

        return $this->isDisabled()
            || $this->isHidden()
            || (method_exists($this, 'isAuthorized') && ! $this->isAuthorized());
    }

    /**
     * @param  Closure(?ScanReplayAttempt): array<string, mixed>  $run
     * @param  array<string, mixed>  $extra
     * @return array<string, mixed>
     */
    private function runStepReplay(
        ?string $scanId,
        ?string $queuedAt,
        string $step,
        string $code,
        ScanInput $input,
        Closure $run,
        array $extra = [],
    ): array {
        return $this->runWithScanReplay(
            $scanId,
            $queuedAt,
            $step,
            $run,
            fn (array $previousState, string $message): array => [
                ...(new SequenceScanResult(
                    scan: ScanResult::reject($code, $input, $message),
                    step: $step,
                    nextStep: $step,
                    values: $previousState,
                ))->toClient(),
                ...$extra,
            ],
            fn (array $previousState): array => [
                ...(new SequenceScanResult(
                    scan: new ScanResult(passes: false, code: $code, source: $input),
                    step: $step,
                    nextStep: $step,
                    values: $previousState,
                ))->toClient(),
                ...$extra,
                'in_flight' => true,
            ],
            fn (array $previousState, string $message): array => [
                ...(new SequenceScanResult(
                    scan: ScanResult::reject($code, $input, $message),
                    step: $step,
                    nextStep: $step,
                    values: $previousState,
                ))->toClient(),
                ...$extra,
                'ledger_unavailable' => true,
            ],
        );
    }

    /**
     * @param  Closure(?ScanReplayAttempt): array<string, mixed>  $run
     * @param  Closure(array<string, mixed>, string): array<string, mixed>  $stalePayload
     * @param  Closure(array<string, mixed>): array<string, mixed>  $inFlightPayload
     * @param  Closure(array<string, mixed>, string): array<string, mixed>  $ledgerUnavailablePayload
     * @return array<string, mixed>
     */
    private function runWithScanReplay(
        ?string $scanId,
        ?string $queuedAt,
        string $step,
        Closure $run,
        Closure $stalePayload,
        Closure $inFlightPayload,
        Closure $ledgerUnavailablePayload,
    ): array {
        $replay = ScanReplayContext::fromClient($scanId, $queuedAt);

        if (! $replay instanceof ScanReplayContext) {
            return $run(null);
        }

        $this->scanReplay = $replay;
        [$livewireClass, $livewireId] = $this->livewireIdentity();

        try {
            return ScanReplayRunner::run(
                replay: $replay,
                livewireClass: $livewireClass ?? static::class,
                slot: 'sequence:'.$this->getControlKey(),
                run: function (ScanReplayAttempt $attempt) use ($run, $inFlightPayload): array {
                    $previousState = $this->getSequenceState();

                    try {
                        return $run($attempt);
                    } catch (ScanReplayInFlightException) {
                        $this->writeSequenceValues($previousState);
                        $attempt->dontRemember();

                        return $inFlightPayload($previousState);
                    } catch (Throwable $exception) {
                        $this->writeSequenceValues($previousState);
                        $attempt->dontRemember();

                        throw $exception;
                    }
                },
                stale: fn (string $message): array => $stalePayload($this->getSequenceState(), $message),
                reapply: function (array $outcome): void {
                    $this->reapplyRecordedSequenceOutcome($outcome);
                },
                inFlight: fn (): array => $inFlightPayload($this->getSequenceState()),
                ledgerUnavailable: fn (string $message): array => $ledgerUnavailablePayload($this->getSequenceState(), $message),
                deduplicatedEvent: function (array $outcome, ScanReplayContext $replay) use ($step, $livewireClass, $livewireId): ScanReplayDeduplicated {
                    $eventStep = is_string($outcome['step'] ?? null) ? $outcome['step'] : $step;

                    return new ScanReplayDeduplicated(
                        $replay->scanId,
                        $outcome,
                        $eventStep,
                        $this->getStepValuePath($eventStep),
                        $livewireClass,
                        $livewireId,
                    );
                },
            );
        } finally {
            $this->scanReplay = null;
        }
    }

    /** @param  array<string, mixed>  $outcome */
    protected function reapplyRecordedSequenceOutcome(array $outcome): void
    {
        $values = is_array($outcome['values'] ?? null) ? $outcome['values'] : [];
        $this->writeSequenceValues($values);

        if (($outcome['passes'] ?? false) !== true) {
            return;
        }

        $defaultGs1 = $this->isGs1() ? $this->getGs1ScanCheck() : null;
        $keepMissing = $this->shouldKeepMissingGs1Fields();
        $stepsByKey = [];

        foreach ($this->getScanSteps() as $stepObj) {
            $stepsByKey[$stepObj->getKey()] = $stepObj;
        }

        $accepted = is_array($outcome['accepted_steps'] ?? null)
            ? $outcome['accepted_steps']
            : (is_string($outcome['step'] ?? null)
                && is_string($outcome['code'] ?? null)
                && ($outcome['finished'] ?? false) !== true
                && ($outcome['reset'] ?? false) !== true
                ? [['step' => $outcome['step'], 'code' => $outcome['code']]]
                : []);

        $evaluator = $this->stepEvaluator();

        foreach ($accepted as $entry) {
            if (! is_array($entry) || ! is_string($entry['step'] ?? null) || ! is_string($entry['code'] ?? null) || $entry['code'] === '') {
                continue;
            }

            $stepObj = $stepsByKey[$entry['step']] ?? null;

            if (! $stepObj instanceof ScanStep) {
                continue;
            }

            $plan = $evaluator->gs1FillPlan($stepObj, $entry['code'], $defaultGs1, $keepMissing);

            if ($plan !== null) {
                $this->fillGs1Fields($plan['elements'], $plan['check'], $plan['keepMissing']);
            }
        }
    }
}
