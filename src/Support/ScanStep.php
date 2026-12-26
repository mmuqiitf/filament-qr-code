<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Support;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Traits\Macroable;
use Mmuqiitf\FilamentQrCode\Contracts\ScanCheckStage;
use Mmuqiitf\FilamentQrCode\Enums\RepeatComplete;

/**
 * One step of a QrScanSequence: a state key, a label and the checks a scanned
 * code must pass (rules, then a lookup, then closures).
 */
final class ScanStep
{
    use Macroable;

    private string|Closure|null $label = null;

    /** @var array<int, mixed> */
    private array $rules = [];

    /** @var array<int, Closure> */
    private array $closures = [];

    /** @var class-string<Model>|Closure|null */
    private string|Closure|null $lookupModel = null;

    private string|Closure $lookupColumn = 'code';

    private ?Closure $lookupResolver = null;

    private bool $lookupFallback = false;

    /** @var array<int, ScanCheckStage|class-string<ScanCheckStage>> */
    private array $stages = [];

    private ?Closure $normalizer = null;

    /** Set by the owning sequence: evaluates step closures with $get, $livewire, $values and $step. */
    private ?Closure $evaluator = null;

    private ?Closure $modifyLookupQueryUsing = null;

    private bool|Closure $isOptional = false;

    private bool|Closure $isSticky = false;

    private bool $isRepeating = false;

    private int|Closure|null $repeatTimes = null;

    private RepeatComplete|Closure|null $repeatComplete = null;

    private string|Closure|null $finishCode = null;

    private bool|Closure $allowsDuplicates = false;

    private ?Closure $activeWhen = null;

    private bool $isGs1 = false;

    /** @var array<int|string, mixed>|Closure */
    private array|Closure $gs1Fill = [];

    /** @var array<int|string, mixed>|Closure */
    private array|Closure $gs1Require = [];

    private bool|Closure $gs1KeepMissing = false;

    private bool|Closure $gs1Strict = false;

    private function __construct(private readonly string $key) {}

    /** Create a sequence step bound to a field key. */
    public static function make(string $key): self
    {
        return new self($key);
    }

    /**
     * Adapter for the legacy fields() shapes: 'key', 'key' => 'Label' and ['key' => ..., 'label' => ...].
     */
    public static function fromField(int|string $index, mixed $field): ?self
    {
        if (is_string($field)) {
            $step = self::make(is_string($index) ? $index : $field);

            return $step->label(self::headline($field));
        }

        if (! is_array($field)) {
            return null;
        }

        $key = isset($field['key']) && is_string($field['key']) ? $field['key'] : (string) $index;
        $label = isset($field['label']) && is_string($field['label']) ? $field['label'] : null;

        return self::make($key)->label($label);
    }

    /** Step label shown in the progress list. */
    public function label(string|Closure|null $label): self
    {
        $this->label = $label;

        return $this;
    }

    /**
     * Laravel rules or a closure each scan for this step must pass.
     *
     * @param  array<int, mixed>|ValidationRule|Closure  $rules
     */
    public function validateUsing(array|ValidationRule|Closure $rules): self
    {
        if ($rules instanceof Closure) {
            $this->closures[] = $rules;

            return $this;
        }

        $this->rules = [...$this->rules, ...(is_array($rules) ? $rules : [$rules])];

        return $this;
    }

    /**
     * Find a model by the scanned code; the scan is rejected when none matches.
     *
     * @param  class-string<Model>|Closure  $model
     */
    public function lookup(string|Closure $model, string|Closure $column = 'code', ?Closure $modifyQueryUsing = null): self
    {
        $this->lookupModel = $model;
        $this->lookupColumn = $column;
        $this->modifyLookupQueryUsing = $modifyQueryUsing;

        return $this;
    }

    /**
     * Find the step's record yourself. Replaces lookup() unless $fallback,
     * when it runs only after the model lookup found nothing.
     */
    public function lookupUsing(?Closure $resolver, bool $fallback = false): self
    {
        $this->lookupResolver = $resolver;
        $this->lookupFallback = $fallback;

        return $this;
    }

    /**
     * Custom checks that run after the rules, lookup and closures.
     *
     * @param  ScanCheckStage|class-string<ScanCheckStage>  ...$stages
     */
    public function pipe(ScanCheckStage|string ...$stages): self
    {
        foreach ($stages as $stage) {
            $this->stages[] = ScanCheckPipeline::ensureStage($stage);
        }

        return $this;
    }

    /** Clean this step's codes before its checks (after the sequence's own normalizers). */
    public function normalizeUsing(?Closure $normalizer): self
    {
        $this->normalizer = $normalizer;

        return $this;
    }

    public function getNormalizeUsing(): ?Closure
    {
        return $this->normalizer;
    }

    /**
     * Read this step's scan as a GS1 element string. The step stores the
     * normalized bracketed form. `$fill` maps AIs to sibling fields by
     * path relative to the sequence, like `$set`. `$require` lists AIs
     * every scan must carry. A label that is not valid GS1, or misses a
     * required AI, is rejected before any state is written.
     *
     * @param  array<int|string, string>|Closure  $fill  AI => field, e.g. `['01' => 'gtin', '17' => 'expires_at']`
     * @param  list<int|string>|Closure  $require  AIs every scan must carry, e.g. `['01', '17']`
     * @param  bool|Closure  $keepMissing  keep a mapped field's value when an accepted label lacks its AI (default: empty it)
     * @param  bool|Closure  $strict  enforce time linters, ISO codes, and AI `req=`/`ex=` pairing rules
     */
    public function gs1(array|Closure $fill = [], array|Closure $require = [], bool|Closure $keepMissing = false, bool|Closure $strict = false): self
    {
        if (is_array($fill) && is_array($require)) {
            Gs1ScanCheck::from($fill, $require);
        }

        $this->isGs1 = true;
        $this->gs1Fill = $fill;
        $this->gs1Require = $require;
        $this->gs1KeepMissing = $keepMissing;
        $this->gs1Strict = $strict;

        return $this;
    }

    public function isGs1(): bool
    {
        return $this->isGs1;
    }

    /**
     * @internal
     *
     * @return array<int|string, mixed>|Closure
     */
    public function getGs1Fill(): array|Closure
    {
        return $this->gs1Fill;
    }

    /**
     * @internal
     *
     * @return array<int|string, mixed>|Closure
     */
    public function getGs1Require(): array|Closure
    {
        return $this->gs1Require;
    }

    /** @internal */
    public function getGs1KeepMissing(): bool|Closure
    {
        return $this->gs1KeepMissing;
    }

    /** @internal */
    public function getGs1Strict(): bool|Closure
    {
        return $this->gs1Strict;
    }

    /** @internal Called by QrScanSequence so step closures get its injections. */
    public function evaluateUsing(?Closure $evaluator): self
    {
        $this->evaluator = $evaluator;

        return $this;
    }

    private function resolve(mixed $value): mixed
    {
        if (! $value instanceof Closure) {
            return $value;
        }

        return $this->evaluator instanceof Closure ? ($this->evaluator)($value, $this) : value($value);
    }

    /** Allow the sequence to complete without this step. */
    public function optional(bool|Closure $condition = true): self
    {
        $this->isOptional = $condition;

        return $this;
    }

    /** Keep the value across resetAfterSubmit(), continuous() and Restart rounds. */
    public function sticky(bool|Closure $condition = true): self
    {
        $this->isSticky = $condition;

        return $this;
    }

    public function isSticky(): bool
    {
        return (bool) $this->resolve($this->isSticky);
    }

    /**
     * Collect several codes into a list. With a count (or a closure receiving
     * $values) the step fills up; without one it stays open until finished.
     */
    public function repeat(int|Closure|null $times = null): self
    {
        $this->isRepeating = true;
        $this->repeatTimes = $times;

        return $this;
    }

    /** What a full repeat(n) step does next: advance or wait for a finish scan. */
    public function onRepeatComplete(RepeatComplete|Closure|null $behavior): self
    {
        $this->repeatComplete = $behavior;

        return $this;
    }

    /** A scan that finishes this repeat step instead of being stored. */
    public function finishWith(string|Closure|null $code): self
    {
        $this->finishCode = $code;

        return $this;
    }

    /** Accept the same code more than once in a repeat step. */
    public function allowDuplicates(bool|Closure $condition = true): self
    {
        $this->allowsDuplicates = $condition;

        return $this;
    }

    /**
     * Make the step conditional. The sequence evaluates the closure with
     * $values and $step; while it returns false the step is skipped, not
     * required, and its value is dropped.
     */
    public function when(?Closure $condition): self
    {
        $this->activeWhen = $condition;

        return $this;
    }

    public function getWhenUsing(): ?Closure
    {
        return $this->activeWhen;
    }

    public function isRepeating(): bool
    {
        return $this->isRepeating;
    }

    public function getRepeatTimesUsing(): int|Closure|null
    {
        return $this->repeatTimes;
    }

    public function getRepeatCompleteUsing(): RepeatComplete|Closure|null
    {
        return $this->repeatComplete;
    }

    public function getFinishCodeUsing(): string|Closure|null
    {
        return $this->finishCode;
    }

    /** Whether this repeat step accepts duplicate codes. */
    public function allowsDuplicates(): bool
    {
        return (bool) $this->resolve($this->allowsDuplicates);
    }

    public function getKey(): string
    {
        return $this->key;
    }

    public function getLabel(): string
    {
        $label = $this->resolve($this->label);

        return is_string($label) && $label !== '' ? $label : self::headline($this->key);
    }

    public function isOptional(): bool
    {
        return (bool) $this->resolve($this->isOptional);
    }

    /** @internal Whether the step can skip dynamically (true or a Closure). */
    public function canBeOptional(): bool
    {
        return $this->isOptional === true || $this->isOptional instanceof Closure;
    }

    /** @internal */
    public function hasDynamicOptional(): bool
    {
        return $this->isOptional instanceof Closure;
    }

    public function hasChecks(): bool
    {
        return $this->isGs1
            || $this->rules !== []
            || $this->closures !== []
            || $this->lookupModel !== null
            || $this->lookupResolver !== null
            || $this->stages !== [];
    }

    /** @internal Called by QrScanSequence; returns an internal pipeline. */
    public function checkPipeline(?object $component = null): ScanCheckPipeline
    {
        /** @var class-string<Model>|null $model */
        $model = $this->resolve($this->lookupModel);
        $column = $this->resolve($this->lookupColumn);

        return new ScanCheckPipeline(
            rules: $this->rules,
            closures: $this->closures,
            lookupModel: $model,
            lookupColumn: is_string($column) && $column !== '' ? $column : 'code',
            modifyLookupQueryUsing: $this->modifyLookupQueryUsing,
            lookupResolver: $this->lookupResolver,
            lookupFallback: $this->lookupFallback,
            stages: $this->stages,
            component: $component,
        );
    }

    /**
     * The step as a plain array for the browser.
     *
     * @return array{key: string, label: string}
     */
    public function toField(): array
    {
        return ['key' => $this->key, 'label' => $this->getLabel()];
    }

    private static function headline(string $value): string
    {
        return ucwords(str_replace(['_', '-'], ' ', $value));
    }
}
