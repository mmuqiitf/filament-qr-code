<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Console\Doctor;

use Illuminate\Support\Facades\Cache;
use Throwable;

/**
 * Runtime environment checks (image extensions, fonts, secure context, cache store).
 *
 * @internal Not covered by semver; may change in any release.
 */
final class EnvironmentChecks
{
    public function run(DoctorReport $report): void
    {
        $this->imageBackend($report);
        $this->systemFonts($report);
        $this->secureContext($report);
        $this->cacheStore($report);
        $this->labelSheetStore($report);
    }

    public function imageBackend(DoctorReport $report): void
    {
        $loaded = sprintf(
            'imagick: %s, gd: %s',
            extension_loaded('imagick') ? 'yes' : 'no',
            extension_loaded('gd') ? 'yes' : 'no',
        );

        if (extension_loaded('gd') || extension_loaded('imagick')) {
            $backend = extension_loaded('gd') ? 'gd' : 'imagick';
            $report->pass("PNG backend available ({$backend}; {$loaded}).");

            return;
        }

        $report->fail("Neither imagick nor gd is installed ({$loaded}): PNG generation needs one of them.");
    }

    public function systemFonts(DoctorReport $report): void
    {
        $candidates = [
            '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
            '/usr/share/fonts/dejavu/DejaVuSans.ttf',
            '/usr/share/fonts/TTF/DejaVuSans.ttf',
        ];

        foreach ($candidates as $path) {
            if (file_exists($path)) {
                $report->pass('System font found for text overlays.');

                return;
            }
        }

        $report->warn('No DejaVu system font found: text overlays fall back to GD bitmap fonts (install fonts-dejavu-core).');
    }

    public function secureContext(DoctorReport $report): void
    {
        $value = config('app.url');
        $url = is_string($value) ? trim($value) : '';
        $parts = $url !== '' ? parse_url($url) : false;
        $scheme = is_array($parts) && isset($parts['scheme']) ? strtolower($parts['scheme']) : '';
        $host = is_array($parts) && isset($parts['host']) ? strtolower($parts['host']) : '';

        if ($scheme === 'https' || in_array($host, ['localhost', '127.0.0.1', '[::1]', '::1'], true)) {
            $report->pass('APP_URL looks camera-capable (https or localhost).');

            return;
        }

        $report->warn('APP_URL is not https/localhost: browsers block camera access outside secure contexts.');
    }

    public function cacheStore(DoctorReport $report): void
    {
        $configured = config('qr-code.generator.cache_store');
        $store = is_string($configured) && $configured !== '' ? $configured : null;

        try {
            Cache::store($store)->get('filament-qr-code:doctor-probe');
            $report->pass('Persistent QR cache store is reachable. flushPersistentCache() retires the render-cache generation and leaves other keys.');
        } catch (Throwable) {
            $report->warn('Persistent QR cache store is unreachable: renders fall back to per-request caching.');
        }
    }

    public function labelSheetStore(DoctorReport $report): void
    {
        $defaultStore = config('cache.default');
        $storeName = is_string($defaultStore) && $defaultStore !== '' ? $defaultStore : 'default';
        $driver = config("cache.stores.{$storeName}.driver");

        if (in_array($driver, ['array', 'null'], true)) {
            $report->warn("Label print sheets use the default cache store [{$storeName}] ({$driver} driver), which forgets sheets between requests; configure a shared persistent default cache store for PrintLabelsAction.");

            return;
        }

        $report->pass("Label print sheet cache store [{$storeName}] persists across requests.");
    }
}
