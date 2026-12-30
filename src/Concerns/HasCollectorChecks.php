<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Concerns;

use Closure;
use Filament\Support\Components\Attributes\Exposed;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;
use InvalidArgumentException;
use Mmuqiitf\FilamentQrCode\Support\ScanReplayContext;
use Mmuqiitf\FilamentQrCode\Support\ScanReplayGuard;

/**
 * Shared item validation, GS1 element constraints, and live item checking for collectors.
 *
 * Requires the host class to use {@see HasCodeNormalization} and {@see HasGs1Scan}.
 */
trait HasCollectorChecks
{
    /** @var array<int, mixed>|Closure */
    protected array|Closure $itemRules = [];

    protected ?Closure $validateItemUsing = null;

    protected bool|Closure $keepInvalid = false;

    /**
     * Read every collected code as a GS1 element string. Each item in the
     * list is stored as the normalized bracketed form. An invalid label, or
     * one that misses a required AI, is rejected before it is added, with
     * the same translated reason as QrScanner::gs1().
     *
     * There is no `$fill`: a collector holds a list of labels, not a single
     * row of sibling fields. Use `require` for AIs every item must carry, or
     * QrScanner / a sequence step to write AIs into sibling fields.
     *
     * @param  array<int|string, string>|Closure  $fill  must be empty
     * @param  list<int|string>|Closure  $require  AIs every item must carry, e.g. `['01', '17']`
     * @param  bool|Closure  $keepMissing  unused: the collector has no fill map
     * @param  bool|Closure  $strict  enforce time linters, ISO codes, and AI `req=`/`ex=` pairing rules
     */
    public function gs1(array|Closure $fill = [], array|Closure $require = [], bool|Closure $keepMissing = false, bool|Closure $strict = false): static
    {
        $this->guardNoGs1Fill($fill);

        $this->configureGs1($fill, $require, $keepMissing, $strict);
        $this->onCollectorChecksConfigured();

        return $this;
    }

    /**
     * Laravel rules for one collected code. The browser asks before adding
     * the code; on QrCollector, form submit also fails on the first code that
     * does not pass. Calling this again replaces the rules. An empty list accepts every code.
     *
     * @param  array<int, mixed>|Closure  $rules
     */
    public function itemRules(array|Closure $rules): static
    {
        $this->itemRules = $rules;
        $this->onCollectorChecksConfigured();

        return $this;
    }

    /**
     * Custom per-item validator closure evaluated after normalization and GS1 parsing.
     *
     * Return `true` to accept, `false` to reject with `scan_rejected`, or a custom message string.
     */
    public function validateItemUsing(?Closure $callback): static
    {
        $this->validateItemUsing = $callback;
        $this->onCollectorChecksConfigured();

        return $this;
    }

    /** Whether a custom per-item validator closure has been registered. */
    public function hasValidateItemUsing(): bool
    {
        return $this->validateItemUsing !== null;
    }

    /**
     * Keep live scans that fail item validation in the list as flagged invalid entries instead of discarding them.
     *
     * Submit validation and CSV import still reject invalid codes. Defaults to `false` until `2.0`.
     */
    public function keepInvalid(bool|Closure $condition = true): static
    {
        $this->keepInvalid = $condition;

        return $this;
    }

    /** Whether invalid live scans remain in the list as flagged entries. */
    public function isKeepInvalid(): bool
    {
        return (bool) $this->evaluate($this->keepInvalid);
    }

    /** Whether any Laravel validation rules are configured on items. */
    public function hasItemRules(): bool
    {
        return $this->resolveItemRules() !== [];
    }

    /**
     * Live check used by the collector. Empty rules pass.
     *
     * `$scanId` and `$queuedAt` come from the offline queue (`queueWhenOffline()`):
     * a scan queued longer ago than `qr-code.scan.queue.ledger.max_age_minutes`
     * is rejected.
     *
     * @return array{passes: bool, message: ?string, code?: string, keep?: bool, expired?: bool}
     */
    #[Exposed]
    public function checkCollectorItem(string $code, ?string $scanId = null, ?string $queuedAt = null): array
    {
        if ($this->collectorUnavailableForChecks()) {
            return ['passes' => false, 'message' => (string) __('filament-qr-code::ui.scan_rejected')];
        }

        $replay = ScanReplayContext::fromClient($scanId, $queuedAt);

        if ($replay instanceof ScanReplayContext && app(ScanReplayGuard::class)->isStale($replay)) {
            return ['passes' => false, 'expired' => true, 'message' => (string) __('filament-qr-code::ui.scan_replay_expired')];
        }

        $code = $this->applyCodeNormalizer($code);

        $this->assertCollectorGs1HasNoFill();

        $normalized = $code;

        if ($this->isGs1()) {
            $elements = $this->getGs1ScanCheck()->inspect($code);

            if (is_string($elements)) {
                return $this->failedItemCheckResult($elements, $normalized);
            }

            $normalized = $elements->bracketed();
        }

        $rules = $this->resolveItemRules();

        if ($rules !== []) {
            $validator = Validator::make(
                ['code' => $normalized],
                ['code' => $rules],
            );

            if (! $validator->passes()) {
                $message = (string) $validator->errors()->first('code');

                return $this->failedItemCheckResult(
                    $message !== '' ? $message : (string) __('filament-qr-code::ui.scan_failed'),
                    $normalized,
                );
            }
        }

        if ($this->validateItemUsing !== null) {
            try {
                $outcome = $this->evaluate($this->validateItemUsing, ['code' => $normalized]);
            } catch (ValidationException $exception) {
                $message = (string) $exception->validator->errors()->first();

                return $this->failedItemCheckResult(
                    $message !== '' ? $message : (string) __('filament-qr-code::ui.scan_rejected'),
                    $normalized,
                );
            }

            if ($outcome !== true) {
                $message = is_string($outcome) && trim($outcome) !== ''
                    ? $outcome
                    : (string) __('filament-qr-code::ui.scan_rejected');

                return $this->failedItemCheckResult($message, $normalized);
            }
        }

        if ($this->isGs1()) {
            return ['passes' => true, 'message' => null, 'code' => $normalized];
        }

        return ['passes' => true, 'message' => null];
    }

    protected function collectorUnavailableForChecks(): bool
    {
        if (! property_exists($this, 'container') || isset($this->container)) {
            if ($this->isDisabled() || $this->isHidden()) {
                return true;
            }

            if (method_exists($this, 'isReadOnly') && $this->isReadOnly()) {
                return true;
            }

            if (method_exists($this, 'isAuthorized') && ! $this->isAuthorized()) {
                return true;
            }

            return false;
        }

        return (bool) $this->evaluate($this->isDisabled);
    }

    /**
     * @return array{passes: false, message: string, keep?: true, code?: string}
     */
    protected function failedItemCheckResult(string $message, string $normalizedCode): array
    {
        if (! $this->isKeepInvalid()) {
            return ['passes' => false, 'message' => $message];
        }

        return [
            'passes' => false,
            'message' => $message,
            'keep' => true,
            'code' => $normalizedCode,
        ];
    }

    /**
     * @return array<int, mixed>
     */
    protected function resolveItemRules(): array
    {
        $rules = $this->evaluate($this->itemRules);

        return is_array($rules) ? $rules : [];
    }

    protected function collectorNeedsItemCheck(): bool
    {
        return $this->hasItemRules() || $this->isGs1() || $this->hasValidateItemUsing();
    }

    protected function onCollectorChecksConfigured(): void {}

    protected function assertCollectorGs1HasNoFill(): void
    {
        if (! $this->isGs1()) {
            return;
        }

        $this->guardNoGs1Fill($this->getGs1ScanCheck()->fill);
    }

    /**
     * @param  array<int|string, mixed>|Closure  $fill
     */
    protected function guardNoGs1Fill(array|Closure $fill): void
    {
        if (is_array($fill) && $fill !== []) {
            throw new InvalidArgumentException(sprintf(
                '%s::gs1() does not take fill: each collected item is a GS1 string in the list. Pass require: for AIs every item must carry, or use QrScanner / QrScanSequence to write AIs into sibling fields.',
                class_basename(static::class),
            ));
        }
    }
}
