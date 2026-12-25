<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Gs1;

use Carbon\CarbonImmutable;
use Mmuqiitf\FilamentQrCode\Exceptions\InvalidGs1Exception;

/**
 * One application identifier from the GS1 Barcode Syntax Dictionary.
 *
 * Length, character set, check digits (`csum`) and calendar dates (`yymmd0`,
 * `yymmdd`, `yyyymmdd`) are always checked. Opt-in strict mode additionally
 * checks times (`hh`, `hhmi`, `mi`, `ss`), ISO codes (`iso3166`,
 * `iso3166999`, `iso3166alpha2`, `iso4217`, `iso5218`), and AI `req`/`ex`
 * pairing rules.
 *
 * @internal Not an extension point. Use Gs1::parse() and Gs1::build().
 */
final readonly class AiRule
{
    private const DIGITS = '0123456789';

    /** GS1 AI encodable character set 82. */
    private const CSET82 = '!"%&\'()*+,-./0123456789:;<=>?ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz';

    /** GS1 AI encodable character set 39: `#`, `-`, `/`, digits and A-Z. */
    private const CSET39 = '#-/0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

    /** GS1 AI encodable character set 64 (URI-safe base64, no padding). */
    private const CSET64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

    /**
     * @param  list<array{optional: bool, kind: string, min: int, max: int, linters: list<string>}>  $components
     * @param  list<list<string>>|null  $digitalLinkQualifiers  null when this AI is not a Digital Link primary key; an empty list when it is a key with no qualifiers; otherwise alternative qualifier sequences in order
     * @param  list<list<list<string>>>  $requiredGroups  all `req=` tokens on this AI; each token is a list of OR alternatives made of AND AI patterns
     * @param  list<string>  $excludedPatterns  all `ex=` AI patterns that may not appear alongside this AI
     */
    public function __construct(
        public string $ai,
        public bool $fixed,
        public string $title,
        public string $format,
        public array $components,
        public int $minLength,
        public int $maxLength,
        public bool $digitalLinkAttribute = false,
        public ?array $digitalLinkQualifiers = null,
        public array $requiredGroups = [],
        public array $excludedPatterns = [],
    ) {}

    /**
     * Why `$value` cannot follow this AI, with the InvalidGs1Exception kind,
     * or null when it can.
     *
     * @return array{kind: string, reason: string}|null
     */
    public function rejection(string $value, bool $strict = false): ?array
    {
        $length = strlen($value);

        if ($length < $this->minLength || $length > $this->maxLength) {
            return ['kind' => InvalidGs1Exception::LENGTH, 'reason' => $this->lengthReason($length)];
        }

        $offset = 0;

        foreach ($this->components as $component) {
            $remaining = $length - $offset;

            if ($component['optional'] && $remaining === 0) {
                return null;
            }

            $take = $component['min'] === $component['max'] ? $component['min'] : $remaining;

            if ($take > $component['max'] || $remaining < $take) {
                return ['kind' => InvalidGs1Exception::FORMAT, 'reason' => $this->formatReason()];
            }

            $slice = substr($value, $offset, $take);

            if (! $this->inCharacterSet($component['kind'], $slice)) {
                return [
                    'kind' => InvalidGs1Exception::CHARACTER_SET,
                    'reason' => "AI {$this->ai} ({$this->title}) contains a character outside ".$this->characterSetName($component['kind']),
                ];
            }

            $lint = $this->lintRejection($component['linters'], $slice, $strict);

            if ($lint !== null) {
                return $lint;
            }

            $offset += $take;
        }

        return $offset === $length ? null : ['kind' => InvalidGs1Exception::FORMAT, 'reason' => $this->formatReason()];
    }

    /**
     * Why this AI cannot appear with `$presentAis` under strict GS1 `req=`/`ex=`
     * pairing rules, or null when satisfied.
     *
     * @param  list<string>  $presentAis
     * @return array{kind: string, reason: string}|null
     */
    public function pairingRejection(array $presentAis): ?array
    {
        foreach ($this->requiredGroups as $alternatives) {
            if (! $this->hasRequiredAlternative($alternatives, $presentAis)) {
                $expected = implode(', ', array_map(
                    fn (array $group): string => implode('+', $group),
                    $alternatives,
                ));

                return [
                    'kind' => InvalidGs1Exception::MISSING_REQUIRED_AI,
                    'reason' => "AI {$this->ai} ({$this->title}) requires one of {$expected}",
                ];
            }
        }

        foreach ($this->excludedPatterns as $pattern) {
            foreach ($presentAis as $otherAi) {
                if ($otherAi !== $this->ai && self::matchesAiPattern($pattern, $otherAi)) {
                    return [
                        'kind' => InvalidGs1Exception::EXCLUSIVE_AI,
                        'reason' => "AI {$this->ai} ({$this->title}) cannot be combined with AI {$otherAi}",
                    ];
                }
            }
        }

        return null;
    }

    /**
     * The first calendar date in `$value`, or null when this AI carries none.
     * Time components are ignored. `$value` must already be valid.
     */
    public function date(string $value): ?CarbonImmutable
    {
        foreach ($this->slices($value) as [$component, $slice]) {
            foreach ($component['linters'] as $linter) {
                if (in_array($linter, Gs1Date::LINTERS, true)) {
                    return Gs1Date::resolve($linter, $slice);
                }
            }
        }

        return null;
    }

    /**
     * The value of an implied-decimal AI (310n to 369n, 390n to 395n) as an
     * exact decimal string, or null for any other AI. The last AI digit is
     * the number of decimal places. For 391n and 393n the leading ISO 4217
     * currency code is not part of the amount.
     */
    public function decimal(string $value): ?string
    {
        if (preg_match('/^(?:3[1-6]\d|39[0-5])(\d)$/', $this->ai, $match) !== 1) {
            return null;
        }

        $slices = $this->slices($value);
        $last = end($slices);

        if ($last === false || ctype_digit($last[1]) !== true) {
            return null;
        }

        $places = (int) $match[1];
        $digits = str_pad($last[1], $places + 1, '0', STR_PAD_LEFT);
        $whole = ltrim(substr($digits, 0, strlen($digits) - $places), '0');
        $whole = $whole === '' ? '0' : $whole;

        if ($places === 0) {
            return $whole;
        }

        return $whole.'.'.substr($digits, -$places);
    }

    /**
     * @param  list<string>  $linters
     * @return array{kind: string, reason: string}|null
     */
    private function lintRejection(array $linters, string $slice, bool $strict): ?array
    {
        foreach ($linters as $linter) {
            if ($linter === 'csum' && ! CheckDigit::validate($slice)) {
                $expected = CheckDigit::calculate(substr($slice, 0, -1));

                return [
                    'kind' => InvalidGs1Exception::CHECK_DIGIT,
                    'reason' => "AI {$this->ai} ({$this->title}) has an invalid check digit, expected {$expected}",
                ];
            }

            if (in_array($linter, Gs1Date::LINTERS, true) && Gs1Date::resolve($linter, $slice) === null) {
                return ['kind' => InvalidGs1Exception::DATE, 'reason' => "AI {$this->ai} ({$this->title}) is not a valid date"];
            }

            if (! $strict) {
                continue;
            }

            $strictRejection = $this->strictLintRejection($linter, $slice);

            if ($strictRejection !== null) {
                return $strictRejection;
            }
        }

        return null;
    }

    /**
     * @return array{kind: string, reason: string}|null
     */
    private function strictLintRejection(string $linter, string $slice): ?array
    {
        return match ($linter) {
            'hh' => $this->validRange($slice, 2, 0, 23)
                ? null
                : ['kind' => InvalidGs1Exception::TIME, 'reason' => "AI {$this->ai} ({$this->title}) has an invalid hour"],
            'mi', 'ss' => $this->validRange($slice, 2, 0, 59)
                ? null
                : ['kind' => InvalidGs1Exception::TIME, 'reason' => "AI {$this->ai} ({$this->title}) has an invalid time"],
            'hhmi' => $this->validRange(substr($slice, 0, 2), 2, 0, 23) && $this->validRange(substr($slice, 2, 2), 2, 0, 59)
                ? null
                : ['kind' => InvalidGs1Exception::TIME, 'reason' => "AI {$this->ai} ({$this->title}) is not a valid time"],
            'iso3166' => Gs1IsoCodes::isIso3166Numeric($slice)
                ? null
                : ['kind' => InvalidGs1Exception::ISO_CODE, 'reason' => "AI {$this->ai} ({$this->title}) is not a valid ISO 3166-1 numeric country code"],
            'iso3166999' => Gs1IsoCodes::isIso3166NumericOr999($slice)
                ? null
                : ['kind' => InvalidGs1Exception::ISO_CODE, 'reason' => "AI {$this->ai} ({$this->title}) is not a valid ISO 3166-1 numeric country code or 999"],
            'iso3166alpha2' => Gs1IsoCodes::isIso3166Alpha2($slice)
                ? null
                : ['kind' => InvalidGs1Exception::ISO_CODE, 'reason' => "AI {$this->ai} ({$this->title}) is not a valid ISO 3166-1 alpha-2 country code"],
            'iso4217' => Gs1IsoCodes::isIso4217Numeric($slice)
                ? null
                : ['kind' => InvalidGs1Exception::ISO_CODE, 'reason' => "AI {$this->ai} ({$this->title}) is not a valid ISO 4217 numeric currency code"],
            'iso5218' => Gs1IsoCodes::isIso5218($slice)
                ? null
                : ['kind' => InvalidGs1Exception::ISO_CODE, 'reason' => "AI {$this->ai} ({$this->title}) is not a valid ISO/IEC 5218 code"],
            default => null,
        };
    }

    private function validRange(string $digits, int $length, int $min, int $max): bool
    {
        if (strlen($digits) !== $length || ctype_digit($digits) !== true) {
            return false;
        }

        $value = (int) $digits;

        return $value >= $min && $value <= $max;
    }

    /**
     * @param  list<list<string>>  $alternatives
     * @param  list<string>  $presentAis
     */
    private function hasRequiredAlternative(array $alternatives, array $presentAis): bool
    {
        foreach ($alternatives as $group) {
            $allMatched = true;

            foreach ($group as $pattern) {
                $matched = false;

                foreach ($presentAis as $presentAi) {
                    if (self::matchesAiPattern($pattern, $presentAi)) {
                        $matched = true;

                        break;
                    }
                }

                if (! $matched) {
                    $allMatched = false;

                    break;
                }
            }

            if ($allMatched) {
                return true;
            }
        }

        return false;
    }

    private static function matchesAiPattern(string $pattern, string $ai): bool
    {
        $length = strlen($pattern);

        if ($length !== strlen($ai)) {
            return false;
        }

        for ($i = 0; $i < $length; $i++) {
            $char = $pattern[$i];

            if ($char === 'n') {
                if (! ctype_digit($ai[$i])) {
                    return false;
                }

                continue;
            }

            if ($char !== $ai[$i]) {
                return false;
            }
        }

        return true;
    }

    /**
     * Each present component of `$value` with its slice.
     *
     * @return list<array{0: array{optional: bool, kind: string, min: int, max: int, linters: list<string>}, 1: string}>
     */
    private function slices(string $value): array
    {
        $slices = [];
        $offset = 0;
        $length = strlen($value);

        foreach ($this->components as $component) {
            $remaining = $length - $offset;

            if ($remaining <= 0) {
                break;
            }

            $take = $component['min'] === $component['max'] ? min($component['min'], $remaining) : $remaining;
            $slices[] = [$component, substr($value, $offset, $take)];
            $offset += $take;
        }

        return $slices;
    }

    private function lengthReason(int $length): string
    {
        $expected = $this->minLength === $this->maxLength
            ? (string) $this->minLength
            : "{$this->minLength} to {$this->maxLength}";

        return "AI {$this->ai} ({$this->title}) must be {$expected} characters, got {$length}";
    }

    private function formatReason(): string
    {
        return "AI {$this->ai} ({$this->title}) does not match format {$this->format}";
    }

    private function inCharacterSet(string $kind, string $slice): bool
    {
        $set = match ($kind) {
            'N' => self::DIGITS,
            'X' => self::CSET82,
            'Y' => self::CSET39,
            'Z' => self::CSET64,
            default => '',
        };

        return $slice !== '' && $set !== '' && strspn($slice, $set) === strlen($slice);
    }

    private function characterSetName(string $kind): string
    {
        return match ($kind) {
            'N' => 'digits',
            'X' => 'GS1 character set 82',
            'Y' => 'GS1 character set 39',
            'Z' => 'GS1 character set 64',
            default => 'its character set',
        };
    }
}
