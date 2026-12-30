<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Support;

use Closure;
use Mmuqiitf\FilamentQrCode\Enums\InvalidSequenceBehavior;
use Mmuqiitf\FilamentQrCode\Enums\ScanInput;
use Mmuqiitf\FilamentQrCode\Gs1\ElementString;

/**
 * Pure state-machine engine for QrScanSequence: step progression, optional
 * skipping, repeat steps, GS1 field plans, state merging, and whole-set
 * completion. Has no dependency on Filament or Livewire.
 *
 * @internal Not covered by semver; may change in any release.
 */
final class SequenceEngine
{
    private readonly SequenceCompletion $completion;

    private readonly SequenceRepeatTransitions $repeats;

    private readonly SequenceFrameMatcher $frameMatcher;

    /**
     * @param  array<int, ScanStep>  $steps
     * @param  array<int|string, mixed>|Closure|null  $validateAllUsing
     * @param  (Closure(string): ?int)|null  $repeatOverrideFor
     * @param  (Closure(string, string): string)|null  $normalizeComponentCode
     * @param  (Closure(array<string, mixed>): void)|null  $onWriteValues
     * @param  (Closure(ElementString, Gs1ScanCheck, bool): void)|null  $onFillGs1
     * @param  (Closure(ScanResult, string, array<string, mixed>): void)|null  $onStepAccepted
     * @param  (Closure(ScanResult, string, array<string, mixed>): void)|null  $onStepRejected
     * @param  (Closure(array<string, mixed>): ?bool)|null  $onSequenceCompleted
     */
    public function __construct(
        private readonly array $steps,
        private readonly StepEvaluator $evaluator = new StepEvaluator,
        private readonly Gs1ScanCheck|Closure|null $defaultGs1 = null,
        private readonly bool|Closure $defaultKeepMissingGs1 = false,
        private readonly mixed $defaultRepeatComplete = null,
        private readonly mixed $defaultFinishCode = null,
        private readonly InvalidSequenceBehavior $invalidBehavior = InvalidSequenceBehavior::JumpToStep,
        private readonly bool $shouldResetAfterSubmit = false,
        private readonly bool $isContinuous = false,
        private readonly array|Closure|null $validateAllUsing = null,
        private readonly ?Closure $repeatOverrideFor = null,
        private readonly ?Closure $normalizeComponentCode = null,
        private readonly ?Closure $onWriteValues = null,
        private readonly ?Closure $onFillGs1 = null,
        private readonly ?Closure $onStepAccepted = null,
        private readonly ?Closure $onStepRejected = null,
        private readonly ?Closure $onSequenceCompleted = null,
        private readonly ?object $component = null,
    ) {
        $this->completion = new SequenceCompletion(
            steps: $this->steps,
            evaluator: $this->evaluator,
            invalidBehavior: $this->invalidBehavior,
            shouldResetAfterSubmit: $this->shouldResetAfterSubmit,
            isContinuous: $this->isContinuous,
            validateAllUsing: $this->validateAllUsing,
            findNextStep: $this->findNextStep(...),
            firstEmptyStepKey: $this->getFirstEmptyStepKey(...),
            allRequiredFilled: $this->allRequiredFilled(...),
            stickyValues: $this->stickyValues(...),
            onWriteValues: $this->writeValues(...),
            onStepRejected: $this->rejectStep(...),
            onSequenceCompleted: $this->onSequenceCompleted,
        );

        $this->repeats = new SequenceRepeatTransitions(
            steps: $this->steps,
            evaluator: $this->evaluator,
            completion: $this->completion,
            defaultRepeatComplete: $this->defaultRepeatComplete,
            defaultFinishCode: $this->defaultFinishCode,
            repeatOverride: $this->repeatOverride(...),
            resolveDefaultGs1: $this->resolveDefaultGs1(...),
            writeValues: $this->writeValues(...),
            fillGs1ForStep: $this->fillGs1ForStep(...),
            acceptStep: $this->acceptStep(...),
            rejectStep: $this->rejectStep(...),
            component: $this->component,
            normalizeComponentCode: $this->normalizeComponentCode,
        );

        $this->frameMatcher = new SequenceFrameMatcher(
            steps: $this->steps,
            evaluator: $this->evaluator,
            defaultFinishCode: $this->defaultFinishCode,
            normalizeComponentCode: $this->normalizeComponentCode,
            findStepIndex: $this->findStepIndex(...),
            repeatOverride: $this->repeatOverride(...),
            resolveDefaultGs1: $this->resolveDefaultGs1(...),
            handleFallbackScan: fn (string $step, string $code, ScanInput $input, array $state, bool $deferCompletion = false): SequenceScanResult => $this->handleScan($step, $code, $input, $state, $deferCompletion),
            acceptSingleStep: fn (int $index, ScanResult $result, array $values, array $skipped, bool $deferCompletion = false): SequenceScanResult => $this->acceptSingleStep($index, $result, $values, $skipped, $deferCompletion),
            acceptRepeatScan: fn (int $index, ScanResult $result, array $values, array $skipped, bool $deferCompletion = false): SequenceScanResult => $this->repeats->acceptRepeatScan($index, $result, $values, $skipped, $deferCompletion),
            finishRepeatStep: fn (int $index, string $code, ScanInput $input, array $values, bool $deferCompletion = false): SequenceScanResult => $this->repeats->finishRepeatStep($index, $code, $input, $values, $deferCompletion),
            landPastOptionalSteps: $this->landPastOptionalSteps(...),
            rejectStep: $this->rejectStep(...),
            component: $this->component,
        );
    }

    public function evaluator(): StepEvaluator
    {
        return $this->evaluator;
    }

    public function isStaticallyLinear(): bool
    {
        if ($this->steps === [] || $this->isContinuous) {
            return false;
        }

        foreach ($this->steps as $step) {
            if (
                $step->getWhenUsing() !== null
                || $step->canBeOptional()
                || $step->isRepeating()
            ) {
                return false;
            }
        }

        return true;
    }

    /**
     * Statically linear sequences, static optional() steps, bounded repeat(n)
     * sequences, and open-ended repeat() sequences can queue offline;
     * conditional when(), optional(Closure), repeat(Closure), and continuous()
     * sequences degrade to OfflineMode::Block.
     */
    public function supportsOfflineQueue(): bool
    {
        if ($this->steps === [] || $this->isContinuous) {
            return false;
        }

        foreach ($this->steps as $step) {
            if ($step->getWhenUsing() !== null || $step->hasDynamicOptional()) {
                return false;
            }

            if ($step->isRepeating() && $step->getRepeatTimesUsing() instanceof Closure) {
                return false;
            }
        }

        return true;
    }

    /**
     * @param  array<string, mixed>  $currentState
     */
    public function handleScan(string $step, string $code, string|ScanInput $source, array $currentState, bool $deferCompletion = false): SequenceScanResult
    {
        $input = $source instanceof ScanInput ? $source : ScanInput::fromClient($source);
        $values = $this->withoutInactiveSteps($currentState);
        $index = $this->findStepIndex($step);

        if ($index === null) {
            return new SequenceScanResult(
                scan: ScanResult::reject(trim($code), $input, $this->evaluator->translate('filament-qr-code::ui.scan_rejected')),
                step: null,
                nextStep: null,
                values: $values,
            );
        }

        if (! $this->evaluator->isStepActive($this->steps[$index], $values)) {
            $result = ScanResult::reject(trim($code), $input, $this->evaluator->translate('filament-qr-code::ui.step_inactive'));
            $this->rejectStep($result, $step, $values);

            return new SequenceScanResult(
                scan: $result,
                step: $step,
                nextStep: $this->getFirstEmptyStepKey($values),
                values: $values,
            );
        }

        $rawCode = $code;
        $code = $this->evaluator->normalizeStepCode($this->steps[$index], $code, $values, $this->normalizeComponentCode);

        if ($this->steps[$index]->isRepeating()) {
            $canSkipOptional = $input !== ScanInput::Manual && $this->steps[$index]->isOptional();
            $repeatResult = $this->repeats->handleRepeatScan($index, $code, $input, $values, $deferCompletion, deferReject: $canSkipOptional);

            if (! $repeatResult->scan->passes && $canSkipOptional) {
                $landed = $this->landPastOptionalSteps($index, $rawCode, $input, $values);

                if ($landed !== null) {
                    foreach ($landed['skipped'] as $skippedKey) {
                        unset($values[$skippedKey]);
                    }

                    return $this->steps[$landed['index']]->isRepeating()
                        ? $this->repeats->acceptRepeatScan($landed['index'], $landed['result'], $values, $landed['skipped'], $deferCompletion)
                        : $this->acceptSingleStep($landed['index'], $landed['result'], $values, $landed['skipped'], $deferCompletion);
                }

                $this->rejectStep($repeatResult->scan, $step, $values);
            }

            return $repeatResult;
        }

        $result = $this->evaluator->checkStep(
            $this->steps[$index],
            $code,
            $input,
            $values,
            $this->resolveDefaultGs1(),
            $this->component,
        );
        $skipped = [];

        if (! $result->passes && $input !== ScanInput::Manual && $this->steps[$index]->isOptional()) {
            $landed = $this->landPastOptionalSteps($index, $rawCode, $input, $values);

            if ($landed !== null && $this->steps[$landed['index']]->isRepeating()) {
                foreach ($landed['skipped'] as $skippedKey) {
                    unset($values[$skippedKey]);
                }

                return $this->repeats->acceptRepeatScan($landed['index'], $landed['result'], $values, $landed['skipped'], $deferCompletion);
            }

            if ($landed !== null) {
                $skipped = $landed['skipped'];
                $result = $landed['result'];
                $index = $landed['index'];
                $step = $this->steps[$index]->getKey();
            }
        }

        if (! $result->passes) {
            $this->rejectStep($result, $step, $values);

            return new SequenceScanResult(scan: $result, step: $step, nextStep: $step, values: $values);
        }

        return $this->acceptSingleStep($index, $result, $values, $skipped, $deferCompletion);
    }

    /**
     * Run whole-set validation and completion once a queued linear sequence
     * finishes draining after an earlier step deferred completion.
     *
     * @param  array<string, mixed>  $currentState
     */
    public function completeDeferred(array $currentState): SequenceScanResult
    {
        return $this->completion->completeDeferred($this->withoutInactiveSteps($currentState));
    }

    /**
     * Match a batch of codes decoded from a single camera frame across active
     * sequence steps, checking the current step first before allowing optional
     * skips or advancing to subsequent steps.
     *
     * @param  array<int, mixed>  $codes
     * @param  array<string, mixed>  $currentState
     * @return array<string, mixed>
     */
    public function handleFrameScans(
        string $step,
        array $codes,
        string|ScanInput $source,
        array $currentState,
        bool $deferCompletion = false,
    ): array {
        return $this->frameMatcher->handle($step, $codes, $source, $currentState, $deferCompletion);
    }

    /**
     * @param  array<string, mixed>  $currentState
     */
    public function finishStep(string $step, array $currentState, bool $deferCompletion = false): SequenceScanResult
    {
        $values = $this->withoutInactiveSteps($currentState);
        $index = $this->findStepIndex($step);

        if ($index === null || ! $this->steps[$index]->isRepeating()) {
            return new SequenceScanResult(
                scan: ScanResult::reject('', ScanInput::Manual, $this->evaluator->translate('filament-qr-code::ui.scan_rejected')),
                step: $index === null ? null : $step,
                nextStep: $index === null ? null : $step,
                values: $values,
            );
        }

        return $this->repeats->finishRepeatStep($index, '', ScanInput::Manual, $values, $deferCompletion);
    }

    /**
     * @param  array<string, mixed>  $currentState
     */
    public function removeStepCode(string $step, int $index, array $currentState): SequenceScanResult
    {
        $stepIndex = $this->findStepIndex($step);

        if ($stepIndex === null || ! $this->steps[$stepIndex]->isRepeating()) {
            return $this->rejectStepAction($step, $currentState);
        }

        return $this->repeats->removeCode($step, $index, $currentState);
    }

    /**
     * @param  array<string, mixed>  $currentState
     */
    public function clearStep(string $step, array $currentState): SequenceScanResult
    {
        if ($this->findStepIndex($step) === null) {
            return $this->rejectStepAction($step, $currentState);
        }

        unset($currentState[$step]);
        $this->writeValues($currentState);

        return new SequenceScanResult(scan: ScanResult::accept('', ScanInput::Manual), step: $step, nextStep: $step, values: $currentState);
    }

    /**
     * @param  array<string, mixed>  $currentState
     * @param  array<string, mixed>  $seedValues
     * @return array<string, mixed>
     */
    public function resetValues(array $currentState, bool $keepSticky = true, array $seedValues = []): array
    {
        $kept = $keepSticky ? $this->stickyValues($currentState) : [];

        return [...$kept, ...$seedValues];
    }

    /**
     * Merge non-blank sequence values into form state without overwriting
     * values the form already holds.
     *
     * @param  array<string, mixed>  $formState
     * @param  array<string, mixed>  $sequenceState
     * @return array<string, mixed>
     */
    public function mergeState(array $formState, array $sequenceState): array
    {
        foreach ($sequenceState as $key => $value) {
            if (! array_key_exists($key, $formState) || StepEvaluator::isBlank($formState[$key])) {
                $formState[$key] = $value;
            }
        }

        return $formState;
    }

    /**
     * Active step keys that still lack a complete value in merged state.
     *
     * @param  array<string, mixed>  $mergedState
     * @return list<string>
     */
    public function missingKeys(array $mergedState): array
    {
        $missing = [];

        foreach ($this->steps as $step) {
            if (! $this->evaluator->isRequiredStep($step, $mergedState)) {
                continue;
            }

            $key = $step->getKey();

            if (
                StepEvaluator::isBlank($mergedState[$key] ?? null)
                || ($step->isRepeating() && ! $this->evaluator->isStepFilled($step, $mergedState, $this->repeatOverride($key)))
            ) {
                $missing[] = $key;
            }
        }

        return $missing;
    }

    /** @param  array<string, mixed>  $values */
    public function allRequiredFilled(array $values): bool
    {
        foreach ($this->steps as $step) {
            if (
                $this->evaluator->isRequiredStep($step, $values)
                && ! $this->evaluator->isStepFilled($step, $values, $this->repeatOverride($step->getKey()))
            ) {
                return false;
            }
        }

        return true;
    }

    /**
     * @param  array<string, mixed>  $values
     * @return array<string, mixed>
     */
    public function withoutInactiveSteps(array $values): array
    {
        return $this->evaluator->withoutInactiveSteps($this->steps, $values);
    }

    /**
     * @param  array<string, mixed>  $values
     * @return array<string, mixed>
     */
    public function stickyValues(array $values): array
    {
        $kept = [];

        foreach ($this->steps as $step) {
            if ($step->isSticky() && StepEvaluator::isFilled($values[$step->getKey()] ?? null)) {
                $kept[$step->getKey()] = $values[$step->getKey()];
            }
        }

        return $kept;
    }

    public function findStepIndex(string $key): ?int
    {
        foreach ($this->steps as $index => $step) {
            if ($step->getKey() === $key) {
                return $index;
            }
        }

        return null;
    }

    /** @param  array<string, mixed>  $values */
    public function getFirstEmptyStepKey(array $values): ?string
    {
        foreach ($this->steps as $step) {
            if (
                $this->evaluator->isStepActive($step, $values)
                && ! $this->evaluator->isStepFilled($step, $values, $this->repeatOverride($step->getKey()))
            ) {
                return $step->getKey();
            }
        }

        return $this->getFirstStepKey();
    }

    public function getFirstStepKey(): ?string
    {
        return isset($this->steps[0]) ? $this->steps[0]->getKey() : null;
    }

    public function getLastStepKey(): string
    {
        return StepEvaluator::lastStepKey($this->steps);
    }

    /**
     * The first empty step after $index; past the end, the first empty
     * required step. Null when every required step has a value.
     *
     * @param  array<string, mixed>  $values
     */
    public function findNextStep(int $index, array $values): ?string
    {
        foreach (array_slice($this->steps, $index + 1) as $step) {
            if (
                $this->evaluator->isStepActive($step, $values)
                && ! $this->evaluator->isStepFilled($step, $values, $this->repeatOverride($step->getKey()))
            ) {
                return $step->getKey();
            }
        }

        foreach ($this->steps as $step) {
            if (
                $this->evaluator->isRequiredStep($step, $values)
                && ! $this->evaluator->isStepFilled($step, $values, $this->repeatOverride($step->getKey()))
            ) {
                return $step->getKey();
            }
        }

        return null;
    }

    /**
     * @param  array<string, mixed>  $values
     * @return array{0: string, 1: string}|null
     */
    public function findInvalidStep(array $values): ?array
    {
        return $this->completion->findInvalidStep($values);
    }

    /**
     * @param  array<string, mixed>  $values
     * @param  list<string>  $skipped
     */
    private function acceptSingleStep(int $index, ScanResult $result, array $values, array $skipped = [], bool $deferCompletion = false): SequenceScanResult
    {
        foreach ($skipped as $skippedKey) {
            unset($values[$skippedKey]);
        }

        $step = $this->steps[$index]->getKey();
        $values[$step] = $result->code;
        $this->writeValues($values);
        $this->fillGs1ForStep($this->steps[$index], $result->code);
        $this->acceptStep($result, $step, $values);

        return $this->completion->advanceFrom($index, $result, $step, $values, $skipped, $deferCompletion);
    }

    /** @param  array<string, mixed>  $values */
    private function rejectStepAction(string $step, array $values): SequenceScanResult
    {
        $known = $this->findStepIndex($step) !== null;

        return new SequenceScanResult(
            scan: ScanResult::reject('', ScanInput::Manual, $this->evaluator->translate('filament-qr-code::ui.scan_rejected')),
            step: $known ? $step : null,
            nextStep: $known ? $step : null,
            values: $values,
        );
    }

    /**
     * @param  array<string, mixed>  $values
     * @return array{index: int, result: ScanResult, skipped: list<string>}|null
     */
    private function landPastOptionalSteps(int $index, string $code, ScanInput $input, array $values): ?array
    {
        $skipped = [$this->steps[$index]->getKey()];
        $walkIndex = $index;
        $defaultGs1 = $this->resolveDefaultGs1();

        while (true) {
            $nextIndex = $this->findNextActiveIndex($walkIndex, $values);

            if ($nextIndex === null) {
                return null;
            }

            $nextStep = $this->steps[$nextIndex];
            $nextCode = $this->evaluator->normalizeStepCode($nextStep, $code, $values, $this->normalizeComponentCode);
            $nextResult = $nextStep->isRepeating()
                ? $this->evaluator->checkRepeatScan($nextStep, $nextCode, $input, $values, $this->repeatOverride($nextStep->getKey()), $defaultGs1, $this->component)
                : $this->evaluator->checkStep($nextStep, $nextCode, $input, $values, $defaultGs1, $this->component);

            if ($nextResult->passes) {
                return ['index' => $nextIndex, 'result' => $nextResult, 'skipped' => $skipped];
            }

            if (! $nextStep->isOptional()) {
                return null;
            }

            $skipped[] = $nextStep->getKey();
            $walkIndex = $nextIndex;
        }
    }

    /** @param  array<string, mixed>  $values */
    private function findNextActiveIndex(int $index, array $values): ?int
    {
        foreach (array_slice($this->steps, $index + 1, preserve_keys: true) as $nextIndex => $step) {
            if ($this->evaluator->isStepActive($step, $values)) {
                return $nextIndex;
            }
        }

        return null;
    }

    private function repeatOverride(string $step): ?int
    {
        return $this->repeatOverrideFor instanceof Closure ? ($this->repeatOverrideFor)($step) : null;
    }

    private function resolveDefaultGs1(): ?Gs1ScanCheck
    {
        return $this->defaultGs1 instanceof Closure ? ($this->defaultGs1)() : $this->defaultGs1;
    }

    private function resolveDefaultKeepMissingGs1(): bool
    {
        return $this->defaultKeepMissingGs1 instanceof Closure
            ? (bool) ($this->defaultKeepMissingGs1)()
            : $this->defaultKeepMissingGs1;
    }

    /** @param  array<string, mixed>  $values */
    private function writeValues(array $values): void
    {
        if ($this->onWriteValues instanceof Closure) {
            ($this->onWriteValues)($values);
        }
    }

    private function fillGs1ForStep(ScanStep $step, string $bracketed): void
    {
        if (! $this->onFillGs1 instanceof Closure) {
            return;
        }

        $plan = $this->evaluator->gs1FillPlan(
            $step,
            $bracketed,
            $this->resolveDefaultGs1(),
            $this->resolveDefaultKeepMissingGs1(),
        );

        if ($plan !== null) {
            ($this->onFillGs1)($plan['elements'], $plan['check'], $plan['keepMissing']);
        }
    }

    /** @param  array<string, mixed>  $values */
    private function acceptStep(ScanResult $result, string $step, array $values): void
    {
        if ($this->onStepAccepted instanceof Closure) {
            ($this->onStepAccepted)($result, $step, $values);
        }
    }

    /** @param  array<string, mixed>  $values */
    private function rejectStep(ScanResult $result, string $step, array $values): void
    {
        if ($this->onStepRejected instanceof Closure) {
            ($this->onStepRejected)($result, $step, $values);
        }
    }
}
