<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Console\Doctor;

use InvalidArgumentException;
use Mmuqiitf\FilamentQrCode\Enums\CameraDecoder;
use Mmuqiitf\FilamentQrCode\Enums\OfflineMode;
use Mmuqiitf\FilamentQrCode\Enums\ScannerPreset;
use Mmuqiitf\FilamentQrCode\Support\LogoPathGuard;
use Mmuqiitf\FilamentQrCode\Support\ScanRegion;
use Throwable;

/**
 * Signed preview route, image-route hardening, and config checks for qr-code:doctor.
 *
 * @internal Not covered by semver; may change in any release.
 */
final class RouteAndConfigChecks
{
    public function signedRoute(DoctorReport $report): void
    {
        try {
            $router = app('router');
            $hasQr = $router->has('filamentQrCode.image');
            $hasBarcode = $router->has('filamentQrCode.barcode');
        } catch (Throwable) {
            $hasQr = false;
            $hasBarcode = false;
        }

        if (! $hasQr || ! $hasBarcode) {
            if (! $hasQr) {
                $report->fail('Route filamentQrCode.image is not registered: lazy table previews will fall back to inline data-URIs.', countAsFailure: false);
            }

            if (! $hasBarcode) {
                $report->fail('Route filamentQrCode.barcode is not registered: barcode columns will fall back to inline data-URIs.', countAsFailure: false);
            }

            $report->addFailures(1);

            return;
        }

        $appKey = config('app.key');

        if (empty(is_string($appKey) ? $appKey : '')) {
            $report->fail('APP_KEY is empty: signed preview URLs cannot be generated.');

            return;
        }

        $report->pass('Signed preview route registered with an app key (QR and barcode).');
    }

    public function configValues(DoctorReport $report): void
    {
        $problems = 0;

        $burst = $this->intConfig('qr-code.hardware_scanner.burst_threshold_ms', 50);
        if ($burst <= 0) {
            $report->warn('qr-code.hardware_scanner.burst_threshold_ms should be positive.');
            $problems++;
        }

        $fps = $this->intConfig('qr-code.camera.fps', 25);
        if ($fps < 1 || $fps > 120) {
            $report->warn('qr-code.camera.fps should be between 1 and 120.');
            $problems++;
        }

        $offline = config('qr-code.scan.offline', OfflineMode::Banner->value);
        if (! $offline instanceof OfflineMode && (! is_string($offline) || OfflineMode::tryFrom($offline) === null)) {
            $report->warn('qr-code.scan.offline must be banner, block, queue, or off.');
            $problems++;
        }

        $preset = config('qr-code.camera.preset');
        if ($preset !== null && $preset !== '' && ! $preset instanceof ScannerPreset && (! is_string($preset) || ScannerPreset::tryFrom($preset) === null)) {
            $report->warn('qr-code.camera.preset is not a valid ScannerPreset.');
            $problems++;
        }

        $decoder = config('qr-code.camera.decoder', CameraDecoder::Auto->value);
        if ($decoder !== null && $decoder !== '' && ! $decoder instanceof CameraDecoder && (! is_string($decoder) || CameraDecoder::tryFrom($decoder) === null)) {
            $report->warn('qr-code.camera.decoder must be auto, zxing-wasm, or html5-qrcode.');
            $problems++;
        }

        $scanRegion = config('qr-code.camera.scan_region');
        if ($scanRegion !== null) {
            try {
                ScanRegion::fromConfig($scanRegion);
            } catch (InvalidArgumentException) {
                $report->warn('qr-code.camera.scan_region must set width and height as ratios <= 1.0 or integer pixel maxima.');
                $problems++;
            }
        }

        $beep = $this->intConfig('qr-code.feedback.beep_frequency', 880);
        if ($beep < 100) {
            $report->warn('qr-code.feedback.beep_frequency below 100Hz is inaudible on most devices.');
            $problems++;
        }

        if ($problems === 0) {
            $report->pass('Config values are sane.');
        }
    }

    public function hardwareFallback(DoctorReport $report, bool $strict20 = false): void
    {
        if (config('qr-code.hardware_scanner.fallback_to_any_input') !== false) {
            $message = 'hardware_scanner.fallback_to_any_input is on: an unmatched scan can fill the first empty text field in the listener\'s form. Set it to false (planned default in 2.0), call fallbackToAnyInput(false), or use fallbackExcludeSearchAndPassword() to skip search/password inputs.';
            $strict20 ? $report->fail($message) : $report->warn($message);
        }
    }

    public function imageRouteHardening(DoctorReport $report, bool $strict20 = false): void
    {
        $basePaths = LogoPathGuard::basePaths();

        if ($basePaths === null) {
            $message = 'qr-code.generator.logo_base_paths is not set: any readable image path can be embedded as a logo. Set it if logo paths can come from user input (2.0 plans to default to storage/app/qr-logos).';
            $strict20 ? $report->fail($message) : $report->info($message);
        } else {
            $missing = array_filter($basePaths, fn (string $path): bool => ! is_dir($path));

            foreach ($missing as $path) {
                $message = "Logo base path does not exist: {$path}";
                $strict20 ? $report->fail($message) : $report->warn($message);
            }

            if ($basePaths === []) {
                $message = 'qr-code.generator.logo_base_paths is empty: every logo will be rejected.';
                $strict20 ? $report->fail($message) : $report->warn($message);
            } elseif ($missing === []) {
                $report->pass('Logos restricted to qr-code.generator.logo_base_paths.');
            }
        }

        $ttl = config('qr-code.image_route.ttl');
        $throttle = config('qr-code.image_route.throttle');

        if ($ttl === null && $throttle === null) {
            $message = 'Image route has no ttl or throttle (opt-in hardening: qr-code.image_route; 2.0 plans finite ttl and default throttle).';
            $strict20 ? $report->fail($message) : $report->warn($message);
        } elseif ($ttl === null) {
            $message = 'Image route has no ttl (qr-code.image_route.ttl; 2.0 plans a finite default ttl).';
            $strict20 ? $report->fail($message) : $report->warn($message);
        } elseif ($throttle === null) {
            $message = 'Image route has no throttle (qr-code.image_route.throttle; 2.0 plans a default throttle).';
            $strict20 ? $report->fail($message) : $report->warn($message);
        }

        if ($strict20 && config('qr-code.image_route.strict_colors', false) !== true) {
            $report->fail('qr-code.image_route.strict_colors is off: 2.0 plans to default strict_colors to true (#rrggbb).');
        }
    }

    public function readiness20Notes(DoctorReport $report): void
    {
        $decoder = config('qr-code.camera.decoder', CameraDecoder::Auto->value);
        $usesZxing = $decoder === CameraDecoder::ZxingWasm || $decoder === CameraDecoder::ZxingWasm->value;

        if (! $usesZxing) {
            $report->info("2.0 note: zxing-wasm will replace html5-qrcode as the default non-native camera decoder fallback in 2.0 (html5-qrcode remains selectable via CameraDecoder::Html5Qrcode). Requires php artisan vendor:publish --tag=filament-qr-code-wasm and script-src 'wasm-unsafe-eval'.");
        }

        $report->info('2.0 note: QrCollector will reject invalid codes by default in 2.0 (keepInvalid() stays opt-in).');
        $report->info('2.0 note: Support\\QrZipArchive is deprecated and scheduled for removal in 2.0; use Rendering\\QrZipArchiver::pack() instead.');
    }

    public function imageRouteConfig(DoctorReport $report): void
    {
        $problems = 0;

        $ttl = config('qr-code.image_route.ttl');
        if ($ttl !== null && (! is_numeric($ttl) || (float) $ttl <= 0)) {
            $report->fail('qr-code.image_route.ttl must be a positive number of minutes, or null.');
            $problems++;
        }

        $throttle = config('qr-code.image_route.throttle');
        if ($throttle !== null && (! is_string($throttle) || preg_match('/^\s*[1-9]\d*\s*(,\s*(?:[1-9]\d*(?:\.\d+)?|0?\.[0-9]*[1-9]\d*)\s*)?\z/', $throttle) !== 1)) {
            $report->fail("qr-code.image_route.throttle must look like '60,1' (requests,minutes), or null.");
            $problems++;
        }

        $strictColors = config('qr-code.image_route.strict_colors', false);
        if (! is_bool($strictColors)) {
            $report->fail('qr-code.image_route.strict_colors must be true or false.');
            $problems++;
        }

        $middleware = config('qr-code.image_route.middleware', []);
        if (! is_array($middleware) || array_filter($middleware, fn (mixed $entry): bool => ! is_string($entry) || $entry === '') !== []) {
            $report->fail('qr-code.image_route.middleware must be a list of middleware class names or aliases.');
            $problems++;
        }

        if ($problems > 0) {
            return;
        }

        $report->pass(sprintf(
            'Image route config: %s, %s, strict colours %s.',
            $ttl === null ? 'URLs never expire' : "URLs expire after {$ttl} minutes",
            $throttle === null ? 'no throttle' : "throttle {$throttle}",
            $strictColors ? 'on' : 'off',
        ));
    }

    private function intConfig(string $key, int $default): int
    {
        $value = config($key);

        return is_numeric($value) ? (int) $value : $default;
    }
}
