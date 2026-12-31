<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Support;

use Illuminate\Container\Container;

/**
 * Restricts custom caption/barcode font files to the directories listed in
 * `qr-code.generator.font_base_paths`. With no base paths configured every
 * readable font path is allowed (1.x default).
 *
 * @internal Not covered by semver; may change in any release.
 */
final class FontPathGuard
{
    private const ALLOWED_EXTENSIONS = ['ttf', 'otf', 'ttc'];

    public static function configured(): bool
    {
        return self::basePaths() !== null;
    }

    public static function allows(string $path): bool
    {
        $basePaths = self::basePaths();

        if ($basePaths === null) {
            return true;
        }

        if ($path === '' || str_contains($path, '://')) {
            return false;
        }

        $real = realpath($path);

        if ($real === false || ! is_file($real) || ! self::hasAllowedExtension($real)) {
            return false;
        }

        foreach ($basePaths as $basePath) {
            $base = realpath($basePath);

            if ($base !== false && is_dir($base) && str_starts_with($real, rtrim($base, DIRECTORY_SEPARATOR).DIRECTORY_SEPARATOR)) {
                return true;
            }
        }

        return false;
    }

    /** @return list<string>|null */
    public static function basePaths(): ?array
    {
        $value = function_exists('config') && Container::getInstance()->bound('config')
            ? config('qr-code.generator.font_base_paths')
            : null;

        if ($value === null) {
            return null;
        }

        if (is_string($value)) {
            $value = [$value];
        }

        if (! is_array($value)) {
            return [];
        }

        return array_values(array_filter($value, static fn (mixed $path): bool => is_string($path) && $path !== ''));
    }

    private static function hasAllowedExtension(string $path): bool
    {
        $extension = strtolower(pathinfo($path, PATHINFO_EXTENSION));

        return in_array($extension, self::ALLOWED_EXTENSIONS, true);
    }
}
