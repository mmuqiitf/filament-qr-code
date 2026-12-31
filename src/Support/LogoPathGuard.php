<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Support;

use Illuminate\Container\Container;

/**
 * Restricts logo files to the directories listed in
 * `qr-code.generator.logo_base_paths`. With no base paths configured every
 * path is allowed (1.0.0 behaviour).
 *
 * @internal Not covered by semver; may change in any release.
 */
class LogoPathGuard
{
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

        if ($path === '') {
            return false;
        }

        $real = realpath($path);

        if ($real === false || ! is_file($real) || ! self::isImage($real)) {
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
            ? config('qr-code.generator.logo_base_paths')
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

        return array_values(array_filter($value, fn ($path) => is_string($path) && $path !== ''));
    }

    public static function encodeToken(string $path): ?string
    {
        $key = self::primaryKey();

        if ($path === '' || $key === null) {
            return null;
        }

        $encKey = hash_hmac('sha256', 'filament-qr-code:logo-enc', $key, true);
        $macKey = hash_hmac('sha256', 'filament-qr-code:logo-mac', $key, true);
        $iv = substr(hash_hmac('sha256', 'filament-qr-code:logo-iv:'.$path, $encKey, true), 0, 16);
        $ciphertext = openssl_encrypt($path, 'aes-256-cbc', $encKey, OPENSSL_RAW_DATA, $iv);

        if ($ciphertext === false) {
            return null;
        }

        $mac = hash_hmac('sha256', $iv.$ciphertext, $macKey, true);

        return rtrim(strtr(base64_encode($mac.$iv.$ciphertext), '+/', '-_'), '=');
    }

    public static function decodeToken(string $token): ?string
    {
        if ($token === '' || preg_match('/^[A-Za-z0-9\-_]+$/', $token) !== 1) {
            return null;
        }

        $padded = strtr($token, '-_', '+/');
        $remainder = strlen($padded) % 4;
        if ($remainder > 0) {
            $padded .= str_repeat('=', 4 - $remainder);
        }

        $raw = base64_decode($padded, true);

        if ($raw === false || strlen($raw) <= 48) {
            return null;
        }

        $mac = substr($raw, 0, 32);
        $iv = substr($raw, 32, 16);
        $ciphertext = substr($raw, 48);

        foreach (self::allKeys() as $key) {
            $encKey = hash_hmac('sha256', 'filament-qr-code:logo-enc', $key, true);
            $macKey = hash_hmac('sha256', 'filament-qr-code:logo-mac', $key, true);
            $expectedMac = hash_hmac('sha256', $iv.$ciphertext, $macKey, true);

            if (! hash_equals($expectedMac, $mac)) {
                continue;
            }

            $plain = openssl_decrypt($ciphertext, 'aes-256-cbc', $encKey, OPENSSL_RAW_DATA, $iv);

            if ($plain !== false && $plain !== '') {
                return $plain;
            }
        }

        return null;
    }

    private static function primaryKey(): ?string
    {
        $raw = function_exists('config') && Container::getInstance()->bound('config')
            ? config('app.key')
            : null;

        return self::normalizeAppKey($raw);
    }

    /** @return list<string> */
    private static function allKeys(): array
    {
        if (! function_exists('config') || ! Container::getInstance()->bound('config')) {
            return [];
        }

        $keys = [];
        $current = self::normalizeAppKey(config('app.key'));

        if ($current !== null) {
            $keys[] = $current;
        }

        $previous = config('app.previous_keys', []);

        if (is_array($previous)) {
            foreach ($previous as $candidate) {
                $normalized = self::normalizeAppKey($candidate);
                if ($normalized !== null) {
                    $keys[] = $normalized;
                }
            }
        }

        return $keys;
    }

    private static function normalizeAppKey(mixed $key): ?string
    {
        if (! is_string($key) || $key === '') {
            return null;
        }

        if (str_starts_with($key, 'base64:')) {
            $decoded = base64_decode(substr($key, 7), true);

            return $decoded !== false && $decoded !== '' ? $decoded : null;
        }

        return $key;
    }

    private static function isImage(string $path): bool
    {
        $info = @getimagesize($path);

        return $info !== false && in_array($info[2], [IMAGETYPE_PNG, IMAGETYPE_JPEG, IMAGETYPE_GIF, IMAGETYPE_WEBP], true);
    }
}
