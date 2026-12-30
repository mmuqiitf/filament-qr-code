<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Support;

use Closure;
use Mmuqiitf\FilamentQrCode\Enums\ScanInput;

/**
 * Multi-code camera frame matching for SequenceEngine: normalizes/caps frame
 * candidates, matches the current step before allowing optional skips or finish
 * codes, and records only the first unmatched rejection.
 *
 * @internal Not covered by semver; may change in any release.
 */
final class SequenceFrameMatcher
{
    private const MAX_FRAME_CODES = 50;

    /**
     * @param  array<int, ScanStep>  $steps
     * @param  (Closure(string, string): string)|null  $normalizeComponentCode
     * @param  Closure(string): ?int  $findStepIndex
     * @param  Closure(string): ?int  $repeatOverride
     * @param  Closure(): ?Gs1ScanCheck  $resolveDefaultGs1
     * @param  Closure(string, string, ScanInput, array<string, mixed>, bool): SequenceScanResult  $handleFallbackScan
     * @param  Closure(int, ScanResult, array<string, mixed>, list<string>, bool): SequenceScanResult  $acceptSingleStep
     * @param  Closure(int, ScanResult, array<string, mixed>, list<string>, bool): SequenceScanResult  $acceptRepeatScan
     * @param  Closure(int, string, ScanInput, array<string, mixed>, bool): SequenceScanResult  $finishRepeatStep
     * @param  Closure(int, string, ScanInput, array<string, mixed>): ?array{index: int, result: ScanResult, skipped: list<string>}  $landPastOptionalSteps
     * @param  Closure(ScanResult, string, array<string, mixed>): void  $rejectStep
     */
    public function __construct(
        private readonly array $steps,
        private readonly StepEvaluator $evaluator,
        private readonly mixed $defaultFinishCode,
        private readonly ?Closure $normalizeComponentCode,
        private readonly Closure $findStepIndex,
        private readonly Closure $repeatOverride,
        private readonly Closure $resolveDefaultGs1,
        private readonly Closure $handleFallbackScan,
        private readonly Closure $acceptSingleStep,
        private readonly Closure $acceptRepeatScan,
        private readonly Closure $finishRepeatStep,
        private readonly Closure $landPastOptionalSteps,
        private readonly Closure $rejectStep,
        private readonly ?object $component = null,
    ) {}

    /**
     * Match a batch of codes decoded from a single camera frame across active
     * sequence steps, checking the current step first before allowing optional
     * skips or advancing to subsequent steps.
     *
     * @param  array<int, mixed>  $codes
     * @param  array<string, mixed>  $currentState
     * @return array<string, mixed>
     */
    public function handle(
        string $step,
        array $codes,
        string|ScanInput $source,
        array $currentState,
        bool $deferCompletion = false,
    ): array {
        $input = $source instanceof ScanInput ? $source : ScanInput::fromClient($source);
        $candidates = $this->normalizeCandidates($codes);

        if ($candidates === []) {
            return [...($this->handleFallbackScan)($step, '', $input, $currentState, $deferCompletion)->toClient(), 'accepted_steps' => []];
        }

        $values = $this->evaluator->withoutInactiveSteps($this->steps, $currentState);
        $entryIndex = ($this->findStepIndex)($step);

        if ($entryIndex === null || ! $this->evaluator->isStepActive($this->steps[$entryIndex], $values)) {
            return [...($this->handleFallbackScan)($step, $candidates[0], $input, $currentState, $deferCompletion)->toClient(), 'accepted_steps' => []];
        }

        $remaining = $candidates;
        $currentStepKey = $step;
        $acceptedSteps = [];
        $lastResult = null;
        $firstRejection = null;

        while ($remaining !== [] && $currentStepKey !== null) {
            $index = ($this->findStepIndex)($currentStepKey);

            if ($index === null || ! $this->evaluator->isStepActive($this->steps[$index], $values)) {
                break;
            }

            $captureRejection = ! $lastResult instanceof SequenceScanResult;
            $matched = $this->matchDirectStepCandidate($index, $remaining, $input, $values, $captureRejection, $firstRejection, $deferCompletion);

            if ($matched === null && $input !== ScanInput::Manual && $this->steps[$index]->isOptional()) {
                $matched = $this->matchOptionalFrameCandidate($index, $remaining, $input, $values, $deferCompletion);
            }

            if ($matched === null) {
                break;
            }

            unset($remaining[$matched['pos']]);
            $remaining = array_values($remaining);

            /** @var SequenceScanResult $stepResult */
            $stepResult = $matched['sequenceResult'];
            $lastResult = $stepResult;

            if (! $stepResult->scan->passes) {
                break;
            }

            if ($stepResult->step !== null && ! $stepResult->finished) {
                $acceptedSteps[] = [
                    'step' => $stepResult->step,
                    'code' => $stepResult->scan->code,
                    'skipped' => $stepResult->skipped,
                ];
            }

            $values = $stepResult->values;
            $currentStepKey = $stepResult->nextStep;

            if ($stepResult->completed) {
                break;
            }
        }

        if (! $lastResult instanceof SequenceScanResult) {
            $rejected = $firstRejection instanceof ScanResult
                ? $firstRejection
                : ScanResult::reject(trim($candidates[0]), $input, $this->evaluator->translate('filament-qr-code::ui.scan_rejected'));
            ($this->rejectStep)($rejected, $step, $values);

            return [
                ...(new SequenceScanResult(
                    scan: $rejected,
                    step: $step,
                    nextStep: $step,
                    values: $values,
                ))->toClient(),
                'accepted_steps' => [],
            ];
        }

        return [
            ...$lastResult->toClient(),
            'accepted_steps' => $acceptedSteps,
        ];
    }

    /**
     * @param  array<int, mixed>  $codes
     * @return list<string>
     */
    private function normalizeCandidates(array $codes): array
    {
        return array_slice(
            array_values(array_unique(array_filter(
                array_map(
                    static fn (mixed $code): string => is_scalar($code) ? (string) $code : '',
                    array_slice($codes, 0, self::MAX_FRAME_CODES * 4),
                ),
                static fn (string $code): bool => trim($code) !== '',
            ))),
            0,
            self::MAX_FRAME_CODES,
        );
    }

    /**
     * @param  array<int, string>  $remaining
     * @param  array<string, mixed>  $values
     * @return array{pos: int, sequenceResult: SequenceScanResult}|null
     */
    private function matchDirectStepCandidate(
        int $index,
        array $remaining,
        ScanInput $input,
        array $values,
        bool $captureRejection = false,
        ?ScanResult &$firstRejection = null,
        bool $deferCompletion = false,
    ): ?array {
        $stepObj = $this->steps[$index];
        $key = $stepObj->getKey();
        $defaultGs1 = ($this->resolveDefaultGs1)();
        $finishCandidate = null;

        foreach ($remaining as $pos => $rawCode) {
            $normalized = $this->evaluator->normalizeStepCode($stepObj, $rawCode, $values, $this->normalizeComponentCode);

            if ($stepObj->isRepeating()) {
                $finishCode = $this->evaluator->getFinishCode($stepObj, $this->defaultFinishCode);
                if ($normalized !== '' && $normalized === $finishCode) {
                    $finishCandidate ??= ['pos' => $pos, 'code' => $normalized];

                    continue;
                }

                $check = $this->evaluator->checkRepeatScan(
                    $stepObj,
                    $normalized,
                    $input,
                    $values,
                    ($this->repeatOverride)($key),
                    $defaultGs1,
                    $this->component,
                );

                if ($check->passes) {
                    return ['pos' => $pos, 'sequenceResult' => ($this->acceptRepeatScan)($index, $check, $values, [], $deferCompletion)];
                }

                if ($captureRejection && $pos === 0) {
                    $firstRejection = $check;
                }

                continue;
            }

            $check = $this->evaluator->checkStep($stepObj, $normalized, $input, $values, $defaultGs1, $this->component);

            if ($check->passes) {
                return ['pos' => $pos, 'sequenceResult' => ($this->acceptSingleStep)($index, $check, $values, [], $deferCompletion)];
            }

            if ($captureRejection && $pos === 0) {
                $firstRejection = $check;
            }
        }

        if ($finishCandidate !== null) {
            $finished = ($this->finishRepeatStep)($index, $finishCandidate['code'], $input, $values, $deferCompletion);

            return ['pos' => $finishCandidate['pos'], 'sequenceResult' => $finished];
        }

        return null;
    }

    /**
     * @param  array<int, string>  $remaining
     * @param  array<string, mixed>  $values
     * @return array{pos: int, sequenceResult: SequenceScanResult}|null
     */
    private function matchOptionalFrameCandidate(
        int $index,
        array $remaining,
        ScanInput $input,
        array $values,
        bool $deferCompletion = false,
    ): ?array {
        $stepObj = $this->steps[$index];

        foreach ($remaining as $pos => $rawCode) {
            $landed = ($this->landPastOptionalSteps)($index, $rawCode, $input, $values);

            if ($landed === null) {
                continue;
            }

            foreach ($landed['skipped'] as $skippedKey) {
                unset($values[$skippedKey]);
            }

            $sequenceResult = $this->steps[$landed['index']]->isRepeating()
                ? ($this->acceptRepeatScan)($landed['index'], $landed['result'], $values, $landed['skipped'], $deferCompletion)
                : ($this->acceptSingleStep)($landed['index'], $landed['result'], $values, $landed['skipped'], $deferCompletion);

            return ['pos' => $pos, 'sequenceResult' => $sequenceResult];
        }

        return null;
    }
}
