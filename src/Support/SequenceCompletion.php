<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Support;

use Closure;
use Mmuqiitf\FilamentQrCode\Enums\InvalidSequenceBehavior;
use Mmuqiitf\FilamentQrCode\Enums\ScanInput;

/**
 * Whole-set validation, step advancement, completion, and invalid-set recovery
 * for SequenceEngine. Has no dependency on Filament or Livewire.
 *
 * @internal Not covered by semver; may change in any release.
 */
final class SequenceCompletion
{
    /**
     * @param  array<int, ScanStep>  $steps
     * @param  array<int|string, mixed>|Closure|null  $validateAllUsing
     * @param  Closure(int, array<string, mixed>): ?string  $findNextStep
     * @param  Closure(array<string, mixed>): ?string  $firstEmptyStepKey
     * @param  Closure(array<string, mixed>): bool  $allRequiredFilled
     * @param  Closure(array<string, mixed>): array<string, mixed>  $stickyValues
     * @param  Closure(array<string, mixed>): void  $onWriteValues
     * @param  Closure(ScanResult, string, array<string, mixed>): void  $onStepRejected
     * @param  (Closure(array<string, mixed>): ?bool)|null  $onSequenceCompleted
     */
    public function __construct(
        private readonly array $steps,
        private readonly StepEvaluator $evaluator,
        private readonly InvalidSequenceBehavior $invalidBehavior,
        private readonly bool $shouldResetAfterSubmit,
        private readonly bool $isContinuous,
        private readonly array|Closure|null $validateAllUsing,
        private readonly Closure $findNextStep,
        private readonly Closure $firstEmptyStepKey,
        private readonly Closure $allRequiredFilled,
        private readonly Closure $stickyValues,
        private readonly Closure $onWriteValues,
        private readonly Closure $onStepRejected,
        private readonly ?Closure $onSequenceCompleted = null,
    ) {}

    /**
     * @param  array<string, mixed>  $values
     * @return array{0: string, 1: string}|null
     */
    public function findInvalidStep(array $values): ?array
    {
        return $this->evaluator->findInvalidStep($this->steps, $values, $this->validateAllUsing);
    }

    /**
     * @param  array<string, mixed>  $values
     * @param  list<string>  $skipped
     */
    public function advanceFrom(
        int $index,
        ScanResult $result,
        string $key,
        array $values,
        array $skipped = [],
        bool $deferCompletion = false,
    ): SequenceScanResult {
        $nextStep = ($this->findNextStep)($index, $values);

        if ($nextStep !== null) {
            return new SequenceScanResult(scan: $result, step: $key, nextStep: $nextStep, values: $values, skipped: $skipped);
        }

        if ($deferCompletion) {
            return new SequenceScanResult(
                scan: $result,
                step: $key,
                nextStep: null,
                values: $values,
                skipped: $skipped,
                deferredCompletion: true,
            );
        }

        return $this->completeSequence($result, $key, $values, $skipped);
    }

    /**
     * Run whole-set validation and completion once a queued sequence finishes
     * draining after an earlier step deferred completion.
     *
     * @param  array<string, mixed>  $values
     */
    public function completeDeferred(array $values): SequenceScanResult
    {
        $lastStep = StepEvaluator::lastStepKey($this->steps);

        if (! ($this->allRequiredFilled)($values)) {
            $missing = ($this->firstEmptyStepKey)($values);

            return new SequenceScanResult(
                scan: ScanResult::accept('', ScanInput::Manual),
                step: $missing,
                nextStep: $missing,
                values: $values,
            );
        }

        return $this->completeSequence(
            ScanResult::accept('', ScanInput::Manual),
            $lastStep !== '' ? $lastStep : 'sequence',
            $values,
        );
    }

    /**
     * @param  array<string, mixed>  $values
     * @param  list<string>  $skipped
     */
    public function completeSequence(ScanResult $result, string $step, array $values, array $skipped = []): SequenceScanResult
    {
        if (($failure = $this->findInvalidStep($values)) !== null) {
            return $this->rejectInvalidSet($result, $step, $values, $failure, $skipped);
        }

        $submitted = $this->onSequenceCompleted instanceof Closure
            ? ($this->onSequenceCompleted)($values)
            : null;

        $reset = ($submitted === true && $this->shouldResetAfterSubmit)
            || ($submitted !== false && $this->isContinuous);

        if ($reset) {
            $values = ($this->stickyValues)($values);
            ($this->onWriteValues)($values);
        }

        return new SequenceScanResult(
            scan: $result,
            step: $step,
            nextStep: $reset ? ($this->firstEmptyStepKey)($values) : null,
            values: $values,
            skipped: $skipped,
            completed: true,
            submitted: $submitted,
            reset: $reset,
        );
    }

    /**
     * @param  array<string, mixed>  $values
     * @param  array{0: string, 1: string}  $failure
     * @param  list<string>  $skipped
     */
    public function rejectInvalidSet(ScanResult $result, string $step, array $values, array $failure, array $skipped = []): SequenceScanResult
    {
        [$invalidStep, $message] = $failure;
        $restart = $this->invalidBehavior === InvalidSequenceBehavior::Restart;

        if ($restart) {
            $values = ($this->stickyValues)($values);
            ($this->onWriteValues)($values);
        } elseif ($invalidStep === $step && $result->code !== '' && $this->isRepeatingStep($step)) {
            $codes = $this->evaluator->repeatCodes($values, $step);
            $position = array_search($result->code, array_reverse($codes, true), true);

            if ($position !== false) {
                unset($codes[$position]);
                $values[$step] = array_values($codes);
                ($this->onWriteValues)($values);
            }
        }

        $rejected = ScanResult::reject($result->code, $result->source, $message);
        ($this->onStepRejected)($rejected, $invalidStep, $values);

        return new SequenceScanResult(
            scan: $rejected,
            step: $step,
            nextStep: $restart ? ($this->firstEmptyStepKey)($values) : $invalidStep,
            values: $values,
            skipped: $skipped,
            invalidStep: $invalidStep,
            reset: $restart,
        );
    }

    private function isRepeatingStep(string $step): bool
    {
        foreach ($this->steps as $candidate) {
            if ($candidate->getKey() === $step) {
                return $candidate->isRepeating();
            }
        }

        return false;
    }
}
