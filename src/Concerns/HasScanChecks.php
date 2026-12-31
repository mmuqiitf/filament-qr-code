<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Concerns;

use Closure;
use Illuminate\Contracts\Support\Htmlable;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Database\Eloquent\Model;
use Mmuqiitf\FilamentQrCode\Contracts\ScanCheckStage;
use Mmuqiitf\FilamentQrCode\Enums\ScanInput;
use Mmuqiitf\FilamentQrCode\Support\ConfigValue;
use Mmuqiitf\FilamentQrCode\Support\ScanCheckPipeline;
use Mmuqiitf\FilamentQrCode\Support\ScanMessages;
use Mmuqiitf\FilamentQrCode\Support\ScanResult;
use Mmuqiitf\FilamentQrCode\Validation\ScanChecksRule;
use Throwable;

/**
 * Live-scan validation rules, lookup, piped stages, normalization, cooldown,
 * and client payload configuration for scanner fields.
 *
 * @internal Composed by {@see InteractsWithScans}; not a standalone public API.
 */
trait HasScanChecks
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
            $this->scanCheckContext(),
        );
    }

    /**
     * Extra context injections passed into scan check closures and stages.
     *
     * @return array<string, mixed>
     */
    protected function scanCheckContext(): array
    {
        return [];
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
