<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Support;

use Closure;
use Mmuqiitf\FilamentQrCode\Enums\RepeatComplete;
use Mmuqiitf\FilamentQrCode\Enums\ScanInput;

/**
 * Repeat-step transitions (accepting codes, finish codes, undercount/overlimit
 * checks, and removing a collected code) for SequenceEngine.
 *
 * @internal Not covered by semver; may change in any release.
 */
final class SequenceRepeatTransitions
{
    /**
     * @param  array<int, ScanStep>  $steps
     * @param  Closure(string): ?int  $repeatOverride
     * @param  Closure(): ?Gs1ScanCheck  $resolveDefaultGs1
     * @param  Closure(array<string, mixed>): void  $writeValues
     * @param  Closure(ScanStep, string): void  $fillGs1ForStep
     * @param  Closure(ScanResult, string, array<string, mixed>): void  $acceptStep
     * @param  Closure(ScanResult, string, array<string, mixed>): void  $rejectStep
     */
    public function __construct(
        private readonly array $steps,
        private readonly StepEvaluator $evaluator,
        private readonly SequenceCompletion $completion,
        private readonly mixed $defaultRepeatComplete,
        private readonly mixed $defaultFinishCode,
        private readonly Closure $repeatOverride,
        private readonly Closure $resolveDefaultGs1,
        private readonly Closure $writeValues,
        private readonly Closure $fillGs1ForStep,
        private readonly Closure $acceptStep,
        private readonly Closure $rejectStep,
        private readonly ?object $component = null,
        private readonly ?Closure $normalizeComponentCode = null,
    ) {}

    /** @param  array<string, mixed>  $values */
    public function handleRepeatScan(
        int $index,
        string $code,
        ScanInput $input,
        array $values,
        bool $deferCompletion = false,
        bool $deferReject = false,
    ): SequenceScanResult {
        $step = $this->steps[$index];
        $key = $step->getKey();
        $finishCode = $this->evaluator->getFinishCode($step, $this->defaultFinishCode);

        if ($code !== '' && $finishCode !== null && $code === $this->evaluator->normalizeStepCode($step, $finishCode, $values, $this->normalizeComponentCode)) {
            return $this->finishRepeatStep($index, $code, $input, $values, $deferCompletion);
        }

        $result = $this->evaluator->checkRepeatScan(
            $step,
            $code,
            $input,
            $values,
            ($this->repeatOverride)($key),
            ($this->resolveDefaultGs1)(),
            $this->component,
        );

        if (! $result->passes) {
            if (! $deferReject) {
                ($this->rejectStep)($result, $key, $values);
            }

            return new SequenceScanResult(scan: $result, step: $key, nextStep: $key, values: $values);
        }

        return $this->acceptRepeatScan($index, $result, $values, deferCompletion: $deferCompletion);
    }

    /**
     * @param  array<string, mixed>  $values
     * @param  list<string>  $skipped
     */
    public function acceptRepeatScan(
        int $index,
        ScanResult $result,
        array $values,
        array $skipped = [],
        bool $deferCompletion = false,
    ): SequenceScanResult {
        $step = $this->steps[$index];
        $key = $step->getKey();

        $values[$key] = [...$this->evaluator->repeatCodes($values, $key), $result->code];
        ($this->writeValues)($values);
        ($this->fillGs1ForStep)($step, $result->code);
        ($this->acceptStep)($result, $key, $values);

        $limit = $this->evaluator->getRepeatLimit($step, $values, ($this->repeatOverride)($key));
        $isFull = $limit !== null && count($values[$key]) >= $limit;

        if (! $isFull || $this->evaluator->getRepeatComplete($step, $this->defaultRepeatComplete) === RepeatComplete::Wait) {
            return new SequenceScanResult(scan: $result, step: $key, nextStep: $key, values: $values, skipped: $skipped);
        }

        return $this->completion->advanceFrom($index, $result, $key, $values, $skipped, $deferCompletion);
    }

    /** @param  array<string, mixed>  $values */
    public function finishRepeatStep(
        int $index,
        string $code,
        ScanInput $input,
        array $values,
        bool $deferCompletion = false,
    ): SequenceScanResult {
        $step = $this->steps[$index];
        $key = $step->getKey();
        $limit = $this->evaluator->getRepeatLimit($step, $values, ($this->repeatOverride)($key));
        $needed = $limit ?? 1;
        $count = count($this->evaluator->repeatCodes($values, $key));

        if ($limit !== null && $count > $limit) {
            $result = ScanResult::reject($code, $input, $this->evaluator->translate('filament-qr-code::ui.repeat_too_many', ['count' => $limit]));
            ($this->rejectStep)($result, $key, $values);

            return new SequenceScanResult(scan: $result, step: $key, nextStep: $key, values: $values);
        }

        if ($count < $needed && ! ($step->isOptional() && $count === 0)) {
            if ($limit !== null && ($failure = $this->completion->findInvalidStep($values)) !== null) {
                return $this->completion->rejectInvalidSet(ScanResult::accept($code, $input), $key, $values, $failure);
            }

            $result = ScanResult::reject($code, $input, $this->evaluator->translate('filament-qr-code::ui.repeat_needs_codes', ['count' => $needed]));
            ($this->rejectStep)($result, $key, $values);

            return new SequenceScanResult(scan: $result, step: $key, nextStep: $key, values: $values);
        }

        $sequenceResult = $this->completion->advanceFrom($index, ScanResult::accept($code, $input), $key, $values, deferCompletion: $deferCompletion);

        return new SequenceScanResult(
            scan: $sequenceResult->scan,
            step: $sequenceResult->step,
            nextStep: $sequenceResult->nextStep,
            values: $sequenceResult->values,
            skipped: $sequenceResult->skipped,
            completed: $sequenceResult->completed,
            invalidStep: $sequenceResult->invalidStep,
            submitted: $sequenceResult->submitted,
            reset: $sequenceResult->reset,
            finished: true,
            deferredCompletion: $sequenceResult->deferredCompletion,
        );
    }

    /** @param  array<string, mixed>  $currentState */
    public function removeCode(string $step, int $index, array $currentState): SequenceScanResult
    {
        $codes = $this->evaluator->repeatCodes($currentState, $step);

        if ($index < 0 || ! array_key_exists($index, $codes)) {
            return new SequenceScanResult(
                scan: ScanResult::reject('', ScanInput::Manual, $this->evaluator->translate('filament-qr-code::ui.scan_rejected')),
                step: $step,
                nextStep: $step,
                values: $currentState,
            );
        }

        $removed = $codes[$index];
        unset($codes[$index]);
        $currentState[$step] = array_values($codes);

        if ($currentState[$step] === []) {
            unset($currentState[$step]);
        }

        ($this->writeValues)($currentState);

        return new SequenceScanResult(scan: ScanResult::accept($removed, ScanInput::Manual), step: $step, nextStep: $step, values: $currentState);
    }
}
