<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Validation;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanSequence;
use Mmuqiitf\FilamentQrCode\Support\ScanStep;

final readonly class SequenceStepRule implements ValidationRule
{
    /** Submit-time rule that runs one sequence step's checks. */
    public function __construct(
        private QrScanSequence $component,
        private ScanStep $step,
    ) {}

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (blank($value)) {
            return;
        }

        $state = $this->component->getSequenceState();

        if (! $this->component->isStepActive($this->step, $state)) {
            return;
        }

        $codes = is_array($value) && $this->step->isRepeating() ? $value : [$value];

        // The count is re-read from live state, so it matches the browser's k / n.
        $limit = $this->step->isRepeating() ? $this->component->getRepeatLimit($this->step, $state) : null;

        if ($limit !== null && count($codes) !== $limit) {
            $fail(__(count($codes) > $limit ? 'filament-qr-code::ui.repeat_too_many' : 'filament-qr-code::ui.repeat_needs_codes', ['count' => $limit]));

            return;
        }

        $seen = [];

        foreach (array_values($codes) as $position => $code) {
            if (! is_scalar($code)) {
                $fail(__('filament-qr-code::ui.scan_rejected'));

                return;
            }

            $raw = (string) $code;
            $normalized = $this->component->normalizeStepCode($this->step, $raw, $state);

            if ($this->step->isRepeating() && ! $this->step->allowsDuplicates()) {
                if (in_array($normalized, $seen, true)) {
                    $fail(__('filament-qr-code::ui.duplicate_codes'));

                    return;
                }

                $seen[] = $normalized;
            }

            $result = $this->component->checkStep(
                $this->step,
                $normalized,
                null,
                $this->component->valuesBeforeStep($this->step, $state, $this->step->isRepeating() ? $position : null),
            );

            if (! $result->passes) {
                $fail((string) $result->message);

                return;
            }
        }
    }
}
