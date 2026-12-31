<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Concerns;

use Closure;
use Mmuqiitf\FilamentQrCode\Gs1\ElementString;
use Mmuqiitf\FilamentQrCode\Gs1\Gs1;
use Mmuqiitf\FilamentQrCode\Support\Gs1ScanCheck;

/**
 * Shared `->gs1()` configuration for the scanner field, the Station
 * Listener, the collector, and a scan sequence: which AIs fill which fields
 * and which AIs a scan must carry.
 */
trait HasGs1Scan
{
    protected bool $isGs1 = false;

    /** @var array<int|string, mixed>|Closure */
    protected array|Closure $gs1Fill = [];

    /** @var array<int|string, mixed>|Closure */
    protected array|Closure $gs1Require = [];

    protected bool|Closure $gs1KeepMissing = false;

    protected bool|Closure $gs1Strict = false;

    protected ?string $lastParsedGs1Key = null;

    protected ?ElementString $lastParsedGs1 = null;

    /**
     * @param  array<int|string, mixed>|Closure  $fill
     * @param  array<int|string, mixed>|Closure  $require
     */
    protected function configureGs1(array|Closure $fill, array|Closure $require, bool|Closure $keepMissing = false, bool|Closure $strict = false): void
    {
        // Arrays are checked now, so a typo in an AI fails at boot, not at the first scan.
        if (is_array($fill) && is_array($require)) {
            Gs1ScanCheck::from($fill, $require);
        }

        $this->isGs1 = true;
        $this->gs1Fill = $fill;
        $this->gs1Require = $require;
        $this->gs1KeepMissing = $keepMissing;
        $this->gs1Strict = $strict;
    }

    protected function rememberParsedGs1(ElementString $elements, bool $strict): ElementString
    {
        $this->lastParsedGs1Key = ($strict ? '1' : '0').'|'.$elements->bracketed();
        $this->lastParsedGs1 = $elements;

        return $elements;
    }

    protected function parseGs1Cached(string $bracketed, bool $strict): ElementString
    {
        $key = ($strict ? '1' : '0').'|'.$bracketed;

        if ($this->lastParsedGs1Key === $key && $this->lastParsedGs1 instanceof ElementString) {
            return $this->lastParsedGs1;
        }

        return $this->rememberParsedGs1(Gs1::parse($bracketed, strict: $strict), $strict);
    }

    /** Whether mapped fields keep their value when an accepted label lacks their AI. */
    public function shouldKeepMissingGs1Fields(): bool
    {
        return (bool) $this->evaluate($this->gs1KeepMissing);
    }

    /** Whether `->gs1()` is on. */
    public function isGs1(): bool
    {
        return $this->isGs1;
    }

    /** @internal The resolved fill map and require list. */
    public function getGs1ScanCheck(): Gs1ScanCheck
    {
        $fill = $this->evaluate($this->gs1Fill);
        $require = $this->evaluate($this->gs1Require);
        $strict = (bool) $this->evaluate($this->gs1Strict);

        return Gs1ScanCheck::from(is_array($fill) ? $fill : [], is_array($require) ? $require : [], $strict);
    }

    /**
     * Write the mapped AIs into their fields, by path relative to this
     * component like `$set`. A mapped AI the label does not carry empties
     * its field, so nothing from an earlier label is kept, unless
     * `keepMissing` is on.
     */
    protected function fillGs1Fields(ElementString $elements, Gs1ScanCheck $check, ?bool $keepMissing = null): void
    {
        if (! method_exists($this, 'makeSetUtility')) {
            return;
        }

        $set = $this->makeSetUtility();
        $values = $check->fillValues($elements);
        $keepMissing ??= $this->shouldKeepMissingGs1Fields();

        foreach ($check->fill as $path) {
            if (array_key_exists($path, $values)) {
                $set($path, $values[$path]);
            } elseif (! $keepMissing) {
                $set($path, null);
            }
        }
    }
}
