<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Concerns;

use Closure;
use Mmuqiitf\FilamentQrCode\Enums\InvalidSequenceBehavior;
use Mmuqiitf\FilamentQrCode\Support\ConfigValue;

/**
 * Fluent configuration setters and config-backed getters for QrScanSequence.
 *
 * @internal Composed by {@see HasSequenceSteps}; not a standalone public API.
 */
trait HasSequenceConfig
{
    protected ?Closure $onCompletedCallback = null;

    protected bool|Closure|null $shouldAutoSubmit = null;

    protected string|Closure|null $autoSubmitMethod = null;

    /** @var array<int|string, mixed>|Closure|null */
    protected array|Closure|null $validateAllUsing = null;

    protected InvalidSequenceBehavior|Closure|null $invalidSequenceBehavior = null;

    protected bool|Closure|null $shouldResetAfterSubmit = null;

    protected bool|Closure|null $isContinuousSequence = null;

    protected ?Closure $onStepAcceptedCallback = null;

    protected ?Closure $onStepRejectedCallback = null;

    protected string|Closure|null $resetOnEvent = null;

    protected bool|Closure $resetOnEventKeepSticky = false;

    /**
     * Side effect after a step accepts a live scan (log, notify). Receives
     * $step, $result, $code, $record, $values; its return value is ignored.
     */
    public function onStepAccepted(?Closure $callback): static
    {
        $this->onStepAcceptedCallback = $callback;

        return $this;
    }

    /** Side effect after a step rejects a scan. It can't change the result or the message. */
    public function onStepRejected(?Closure $callback): static
    {
        $this->onStepRejectedCallback = $callback;

        return $this;
    }

    /** Callback run with every step value once the whole sequence is complete. */
    public function onCompleted(?Closure $callback): static
    {
        $this->onCompletedCallback = $callback;

        return $this;
    }

    /**
     * Check the whole set once every required step has a value. Rules are keyed
     * by step; unkeyed rules apply to the last step. A closure receives
     * $values and returns null or [] to pass, a message (last step) or [step => message].
     *
     * @param  array<int|string, mixed>|Closure|null  $rules
     */
    public function validateAllUsing(array|Closure|null $rules): static
    {
        $this->validateAllUsing = $rules;

        return $this;
    }

    /** What a failed validateAllUsing() check does: jump back to the failing step or restart. */
    public function onInvalidSequence(InvalidSequenceBehavior|Closure|null $behavior): static
    {
        $this->invalidSequenceBehavior = $behavior;

        return $this;
    }

    public function getInvalidSequenceBehavior(): InvalidSequenceBehavior
    {
        $behavior = $this->evaluate($this->invalidSequenceBehavior)
            ?? (function_exists('config') ? config('qr-code.sequence.on_invalid') : null);

        if ($behavior instanceof InvalidSequenceBehavior) {
            return $behavior;
        }

        return is_string($behavior)
            ? (InvalidSequenceBehavior::tryFrom($behavior) ?? InvalidSequenceBehavior::JumpToStep)
            : InvalidSequenceBehavior::JumpToStep;
    }

    /** Clear the non-sticky steps after a successful submit. */
    public function resetAfterSubmit(bool|Closure|null $condition = true): static
    {
        $this->shouldResetAfterSubmit = $condition;

        return $this;
    }

    public function shouldResetAfterSubmit(): bool
    {
        if ($this->shouldResetAfterSubmit === null) {
            return ConfigValue::bool('qr-code.sequence.reset_after_submit', false);
        }

        return (bool) $this->evaluate($this->shouldResetAfterSubmit);
    }

    /** Start over after every completed sequence, ready for the next item. */
    public function continuous(bool|Closure|null $condition = true): static
    {
        $this->isContinuousSequence = $condition;

        return $this;
    }

    public function isContinuous(): bool
    {
        if ($this->isContinuousSequence === null) {
            return ConfigValue::bool('qr-code.sequence.continuous', false);
        }

        return (bool) $this->evaluate($this->isContinuousSequence);
    }

    /** Call the Livewire submit method once the sequence completes. */
    public function autoSubmit(bool|Closure|null $condition = true, string|Closure|null $method = null): static
    {
        $this->shouldAutoSubmit = $condition;
        $this->autoSubmitMethod = $method;

        return $this;
    }

    public function shouldAutoSubmit(): bool
    {
        if ($this->shouldAutoSubmit === null) {
            return ConfigValue::bool('qr-code.sequence.auto_submit', false);
        }

        return (bool) $this->evaluate($this->shouldAutoSubmit);
    }

    public function getAutoSubmitMethod(): string
    {
        $method = $this->autoSubmitMethod === null
            ? (function_exists('config') ? config('qr-code.sequence.submit_method', 'submit') : 'submit')
            : $this->evaluate($this->autoSubmitMethod);

        return is_string($method) && $method !== '' ? $method : 'submit';
    }

    /**
     * Reset the client-side sequence state when this browser window event fires
     * (for example after a manual `submit()` dispatches a finished event).
     * Set `$keepSticky` to `true` to retain sticky step values.
     */
    public function resetOnEvent(string|Closure|null $event, bool|Closure $keepSticky = false): static
    {
        $this->resetOnEvent = $event;
        $this->resetOnEventKeepSticky = $keepSticky;

        return $this;
    }

    public function getResetOnEvent(): ?string
    {
        $event = $this->evaluate($this->resetOnEvent);

        if (! is_string($event)) {
            return null;
        }

        $trimmed = trim($event);

        return $trimmed !== '' ? $trimmed : null;
    }

    public function shouldResetOnEventKeepSticky(): bool
    {
        return (bool) $this->evaluate($this->resetOnEventKeepSticky);
    }
}
