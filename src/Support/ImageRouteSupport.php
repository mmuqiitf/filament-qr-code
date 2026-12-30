<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Support;

use Illuminate\Http\Response;

/**
 * Shared strict-colour enforcement, Cache-Control TTL, and security headers
 * for the signed QR and barcode image endpoints.
 *
 * @internal Not covered by semver; may change in any release.
 */
final class ImageRouteSupport
{
    /**
     * Enforce strict six-digit `#rrggbb` colours when opted in by config.
     *
     * @param  array<string, mixed>  $validated
     */
    public static function assertStrictColors(array $validated): void
    {
        if (! (bool) config('qr-code.image_route.strict_colors', false)) {
            return;
        }

        foreach (['foreground', 'background'] as $key) {
            $color = $validated[$key] ?? null;

            if (is_string($color) && ! preg_match('/^#[0-9a-fA-F]{6}$/', $color)) {
                abort(422, "The {$key} colour must be #rrggbb.");
            }
        }
    }

    /**
     * Extract the validated `data` string parameter or abort with 422.
     *
     * @param  array<string, mixed>  $validated
     */
    public static function requireData(array $validated): string
    {
        $data = $validated['data'] ?? null;

        if (! is_string($data)) {
            abort(422, 'The data field is required.');
        }

        return $data;
    }

    /**
     * Build the immutable private image response with Cache-Control and MIME headers.
     */
    public static function response(string $content, string $mimeType): Response
    {
        $headers = [
            'Content-Type' => $mimeType,
            'Cache-Control' => 'private, max-age='.self::maxAge().', immutable',
            'X-Content-Type-Options' => 'nosniff',
        ];

        if ($mimeType === 'image/svg+xml') {
            $headers['Content-Security-Policy'] = "default-src 'none'; sandbox";
        }

        return new Response($content, 200, $headers);
    }

    public static function ttlSeconds(): ?int
    {
        $ttl = config('qr-code.image_route.ttl');

        if (! is_numeric($ttl) || (float) $ttl <= 0) {
            return null;
        }

        return max(1, (int) round((float) $ttl * 60));
    }

    private static function maxAge(): int
    {
        $seconds = self::ttlSeconds();

        return $seconds !== null ? min(86400, $seconds) : 86400;
    }
}
