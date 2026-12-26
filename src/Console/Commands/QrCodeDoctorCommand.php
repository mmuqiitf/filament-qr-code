<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Console\Commands;

use Filament\Support\Facades\FilamentAsset;
use Illuminate\Console\Command;
use Illuminate\Contracts\Cache\LockProvider;
use Illuminate\Support\Facades\Cache;
use InvalidArgumentException;
use Mmuqiitf\FilamentQrCode\Enums\CameraDecoder;
use Mmuqiitf\FilamentQrCode\Enums\OfflineMode;
use Mmuqiitf\FilamentQrCode\Enums\ScannerPreset;
use Mmuqiitf\FilamentQrCode\Support\LogoPathGuard;
use Mmuqiitf\FilamentQrCode\Support\ScanRegion;
use RecursiveDirectoryIterator;
use RecursiveIteratorIterator;
use SplFileInfo;
use Throwable;

class QrCodeDoctorCommand extends Command
{
    protected $signature = 'qr-code:doctor';

    protected $description = 'Check the Filament QR & Barcode install: image backends, fonts, assets, config, and routes.';

    public function handle(): int
    {
        $failures = 0;

        $failures += $this->checkImageBackend();
        $failures += $this->checkSystemFonts();
        $failures += $this->checkDistFreshness();
        $failures += $this->checkPublishedAssets();
        $failures += $this->checkZxingWasmAsset();
        $failures += $this->checkSignedRoute();
        $failures += $this->checkConfig();
        $failures += $this->checkSecureContext();
        $failures += $this->checkCacheStore();
        $failures += $this->checkScanLedger();
        $failures += $this->checkHardwareFallback();
        $failures += $this->checkImageRouteHardening();
        $failures += $this->checkImageRouteConfig();

        if ($failures > 0) {
            $this->error("qr-code:doctor found {$failures} problem(s). See the troubleshooting table in README.md.");

            return self::FAILURE;
        }

        $this->info('qr-code:doctor passed: QR generation and scanning are ready.');

        return self::SUCCESS;
    }

    private function checkImageBackend(): int
    {
        $loaded = sprintf(
            'imagick: %s, gd: %s',
            extension_loaded('imagick') ? 'yes' : 'no',
            extension_loaded('gd') ? 'yes' : 'no',
        );

        if (extension_loaded('gd') || extension_loaded('imagick')) {
            $backend = extension_loaded('gd') ? 'gd' : 'imagick';
            $this->line("  [PASS] PNG backend available ({$backend}; {$loaded}).");

            return 0;
        }

        $this->error("  [FAIL] Neither imagick nor gd is installed ({$loaded}): PNG generation needs one of them.");

        return 1;
    }

    private function checkSystemFonts(): int
    {
        $candidates = [
            '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
            '/usr/share/fonts/dejavu/DejaVuSans.ttf',
            '/usr/share/fonts/TTF/DejaVuSans.ttf',
        ];

        foreach ($candidates as $path) {
            if (file_exists($path)) {
                $this->line('  [PASS] System font found for text overlays.');

                return 0;
            }
        }

        $this->warn('  [WARN] No DejaVu system font found: text overlays fall back to GD bitmap fonts (install fonts-dejavu-core).');

        return 0;
    }

    private function checkDistFreshness(): int
    {
        $packageRoot = dirname(__DIR__, 3);
        $distJs = $packageRoot.'/resources/dist/filament-qr-code.js';

        if (! file_exists($distJs)) {
            $this->error('  [FAIL] resources/dist/filament-qr-code.js is missing: run npm run build.');

            return 1;
        }

        $newestSource = 0;
        foreach (['resources/js', 'resources/css'] as $dir) {
            $full = $packageRoot.'/'.$dir;
            if (! is_dir($full)) {
                continue;
            }

            foreach (new RecursiveIteratorIterator(new RecursiveDirectoryIterator($full)) as $file) {
                if (! $file instanceof SplFileInfo || ! $file->isFile()) {
                    continue;
                }

                // Vitest tests live under resources/js/tests and never ship in the bundle.
                if (str_ends_with($file->getFilename(), '.test.js')) {
                    continue;
                }

                $newestSource = max($newestSource, $file->getMTime());
            }
        }

        if ($newestSource > filemtime($distJs)) {
            $this->error('  [FAIL] resources/js or resources/css is newer than resources/dist: run npm run build and php artisan filament:assets.');

            return 1;
        }

        $this->line('  [PASS] Compiled assets are newer than sources.');

        return 0;
    }

    private function checkSignedRoute(): int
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
                $this->error('  [FAIL] Route filamentQrCode.image is not registered: lazy table previews will fall back to inline data-URIs.');
            }

            if (! $hasBarcode) {
                $this->error('  [FAIL] Route filamentQrCode.barcode is not registered: barcode columns will fall back to inline data-URIs.');
            }

            return 1;
        }

        if (empty($this->stringConfig('app.key'))) {
            $this->error('  [FAIL] APP_KEY is empty: signed preview URLs cannot be generated.');

            return 1;
        }

        $this->line('  [PASS] Signed preview route registered with an app key (QR and barcode).');

        return 0;
    }

    private function checkConfig(): int
    {
        $problems = 0;

        $burst = $this->intConfig('qr-code.hardware_scanner.burst_threshold_ms', 50);
        if ($burst <= 0) {
            $this->warn('  [WARN] qr-code.hardware_scanner.burst_threshold_ms should be positive.');
            $problems++;
        }

        $fps = $this->intConfig('qr-code.camera.fps', 25);
        if ($fps < 1 || $fps > 120) {
            $this->warn('  [WARN] qr-code.camera.fps should be between 1 and 120.');
            $problems++;
        }

        $offline = config('qr-code.scan.offline', OfflineMode::Banner->value);
        if (! $offline instanceof OfflineMode && (! is_string($offline) || OfflineMode::tryFrom($offline) === null)) {
            $this->warn('  [WARN] qr-code.scan.offline must be banner, block, queue, or off.');
            $problems++;
        }

        $preset = config('qr-code.camera.preset');
        if ($preset !== null && $preset !== '' && ! $preset instanceof ScannerPreset && (! is_string($preset) || ScannerPreset::tryFrom($preset) === null)) {
            $this->warn('  [WARN] qr-code.camera.preset is not a valid ScannerPreset.');
            $problems++;
        }

        $decoder = config('qr-code.camera.decoder', CameraDecoder::Auto->value);
        if ($decoder !== null && $decoder !== '' && ! $decoder instanceof CameraDecoder && (! is_string($decoder) || CameraDecoder::tryFrom($decoder) === null)) {
            $this->warn('  [WARN] qr-code.camera.decoder must be auto, zxing-wasm, or html5-qrcode.');
            $problems++;
        }

        $scanRegion = config('qr-code.camera.scan_region');
        if ($scanRegion !== null) {
            try {
                ScanRegion::fromConfig($scanRegion);
            } catch (InvalidArgumentException) {
                $this->warn('  [WARN] qr-code.camera.scan_region must set width and height as ratios <= 1.0 or integer pixel maxima.');
                $problems++;
            }
        }

        $beep = $this->intConfig('qr-code.feedback.beep_frequency', 880);
        if ($beep < 100) {
            $this->warn('  [WARN] qr-code.feedback.beep_frequency below 100Hz is inaudible on most devices.');
            $problems++;
        }

        if ($problems === 0) {
            $this->line('  [PASS] Config values are sane.');
        }

        return 0;
    }

    private function checkSecureContext(): int
    {
        $url = $this->stringConfig('app.url');

        if (str_starts_with($url, 'https://') || str_contains($url, 'localhost') || str_contains($url, '127.0.0.1')) {
            $this->line('  [PASS] APP_URL looks camera-capable (https or localhost).');

            return 0;
        }

        $this->warn('  [WARN] APP_URL is not https/localhost: browsers block camera access outside secure contexts.');

        return 0;
    }

    private function checkCacheStore(): int
    {
        try {
            Cache::store($this->cacheStoreName())->get('filament-qr-code:doctor-probe');
            $this->line('  [PASS] Persistent QR cache store is reachable. flushPersistentCache() retires the render-cache generation and leaves other keys.');

            return 0;
        } catch (Throwable) {
            $this->warn('  [WARN] Persistent QR cache store is unreachable: renders fall back to per-request caching.');

            return 0;
        }
    }

    private function checkScanLedger(): int
    {
        $ttl = $this->intConfig('qr-code.scan.queue.ledger.ttl_minutes', 1440);
        $maxAge = $this->intConfig('qr-code.scan.queue.ledger.max_age_minutes', 1440);
        $ok = true;

        if ($ttl < 1 || $maxAge < 1) {
            $this->warn('  [WARN] qr-code.scan.queue.ledger.ttl_minutes and max_age_minutes must be at least 1.');
            $ok = false;
        } elseif ($maxAge > $ttl) {
            $this->warn('  [WARN] qr-code.scan.queue.ledger.max_age_minutes is longer than ttl_minutes: a scan queued that long ago could be applied twice once its id is forgotten. Keep max_age_minutes at or below ttl_minutes.');
            $ok = false;
        }

        $configured = config('qr-code.scan.queue.ledger.store');
        $store = is_string($configured) && $configured !== '' ? $configured : $this->stringConfig('cache.default');
        $driver = $this->stringConfig("cache.stores.{$store}.driver");

        // Per-field queueWhenOffline() cannot be seen from here, so only the
        // config default makes these hard warnings; otherwise they are notes.
        $queueByDefault = $this->offlineModeIsQueue();

        if (in_array($driver, ['array', 'null'], true)) {
            $message = "The scan ledger uses the [{$store}] cache store ({$driver} driver), which forgets scan ids between requests: a scan sent again is applied twice. Set qr-code.scan.queue.ledger.store to a store every web worker shares.";
            $queueByDefault
                ? $this->warn("  [WARN] {$message}")
                : $this->line("  [INFO] {$message} Only matters for fields that use queueWhenOffline().");
            $ok = false;
        }

        try {
            $locks = Cache::store($store)->getStore() instanceof LockProvider;
        } catch (Throwable) {
            $locks = null;
        }

        if ($locks === false) {
            $message = "The scan ledger cache store [{$store}] has no lock support: scans sent with a scan id (queueWhenOffline()) are refused with scan_ledger_unavailable. Set qr-code.scan.queue.ledger.store to redis, database, memcached, dynamodb or file.";

            if ($queueByDefault) {
                $this->error("  [FAIL] {$message}");

                return 1;
            }

            $this->warn("  [WARN] {$message}");
            $ok = false;
        }

        if ($ok) {
            $this->line("  [PASS] Scan ledger store [{$store}] persists scan ids ({$ttl} min).");
        }

        $this->checkClientQueueTtl($ttl, $maxAge, $queueByDefault);

        return 0;
    }

    /**
     * The browser drops held scans after scan.queue.ttl_minutes. Past
     * ledger.max_age_minutes the server rejects a scan whose id has not been
     * processed yet; past ledger.ttl_minutes the ledger forgets the id, so a
     * retry could apply it again.
     */
    private function checkClientQueueTtl(int $ledgerTtl, int $maxAge, bool $queueByDefault): void
    {
        $clientTtl = $this->intConfig('qr-code.scan.queue.ttl_minutes', 720);
        $report = function (string $message) use ($queueByDefault): void {
            $queueByDefault
                ? $this->warn("  [WARN] {$message}")
                : $this->line("  [INFO] {$message} Only matters for fields that use queueWhenOffline().");
        };

        if ($maxAge >= 1 && $clientTtl >= $maxAge) {
            $report("qr-code.scan.queue.ttl_minutes ({$clientTtl}) is not below qr-code.scan.queue.ledger.max_age_minutes ({$maxAge}): the browser can still hold a scan after the replay window, so an unseen queued scan could be rejected as expired when sent. Keep the browser TTL below max_age_minutes.");
        }

        if ($ledgerTtl >= 1 && $clientTtl >= $ledgerTtl) {
            $report("qr-code.scan.queue.ttl_minutes ({$clientTtl}) is not below qr-code.scan.queue.ledger.ttl_minutes ({$ledgerTtl}): the browser can still hold a scan after the ledger forgot its id, so a retry could apply it twice. Keep the browser TTL below the ledger TTL.");
        }
    }

    private function offlineModeIsQueue(): bool
    {
        $offline = config('qr-code.scan.offline');

        return $offline === OfflineMode::Queue || $offline === OfflineMode::Queue->value;
    }

    private function stringConfig(string $key): string
    {
        $value = config($key);

        return is_string($value) ? $value : '';
    }

    private function intConfig(string $key, int $default): int
    {
        $value = config($key);

        return is_numeric($value) ? (int) $value : $default;
    }

    private function cacheStoreName(): ?string
    {
        $value = config('qr-code.generator.cache_store');

        return is_string($value) && $value !== '' ? $value : null;
    }

    private function checkHardwareFallback(): int
    {
        if (config('qr-code.hardware_scanner.fallback_to_any_input') !== false) {
            $this->warn('  [WARN] hardware_scanner.fallback_to_any_input is on: an unmatched scan can fill the first empty text field in the listener\'s form. Set it to false (planned default in 2.0), call fallbackToAnyInput(false), or use fallbackExcludeSearchAndPassword() to skip search/password inputs.');
        }

        return 0;
    }

    private function checkImageRouteHardening(): int
    {
        $basePaths = LogoPathGuard::basePaths();

        if ($basePaths === null) {
            $this->line('  [INFO] qr-code.generator.logo_base_paths is not set: any readable image path can be embedded as a logo. Set it if logo paths can come from user input (2.0 plans to default to storage/app/qr-logos).');
        } else {
            $missing = array_filter($basePaths, fn (string $path) => ! is_dir($path));

            foreach ($missing as $path) {
                $this->warn("  [WARN] Logo base path does not exist: {$path}");
            }

            if ($basePaths === []) {
                $this->warn('  [WARN] qr-code.generator.logo_base_paths is empty: every logo will be rejected.');
            } elseif ($missing === []) {
                $this->line('  [PASS] Logos restricted to qr-code.generator.logo_base_paths.');
            }
        }

        $ttl = config('qr-code.image_route.ttl');
        $throttle = config('qr-code.image_route.throttle');

        if ($ttl === null && $throttle === null) {
            $this->warn('  [WARN] Image route has no ttl or throttle (opt-in hardening: qr-code.image_route; 2.0 plans finite ttl and default throttle).');
        } elseif ($ttl === null) {
            $this->warn('  [WARN] Image route has no ttl (qr-code.image_route.ttl; 2.0 plans a finite default ttl).');
        } elseif ($throttle === null) {
            $this->warn('  [WARN] Image route has no throttle (qr-code.image_route.throttle; 2.0 plans a default throttle).');
        }

        return 0;
    }

    private function checkPublishedAssets(): int
    {
        $missing = [];
        $stale = [];

        $package = ['mmuqiitf/filament-qr-code'];

        foreach ([...FilamentAsset::getScripts($package, withCore: false), ...FilamentAsset::getStyles($package)] as $asset) {
            $source = $asset->getPath();

            if ($asset->isRemote() || $source === null || ! is_file($source)) {
                continue;
            }

            $published = $asset->getPublicPath();

            if (! is_file($published)) {
                $missing[] = $asset->getRelativePublicPath();
            } elseif (md5_file($published) !== md5_file($source)) {
                $stale[] = $asset->getRelativePublicPath();
            }
        }

        if ($missing !== []) {
            $this->error('  [FAIL] Filament assets are not published ('.implode(', ', $missing).'): run php artisan filament:assets.');

            return 1;
        }

        if ($stale !== []) {
            $this->warn('  [WARN] Published assets are out of date ('.implode(', ', $stale).'): run php artisan filament:assets after upgrading.');

            return 0;
        }

        $this->line('  [PASS] Published Filament assets match the package build.');

        return 0;
    }

    private function checkZxingWasmAsset(): int
    {
        $packageWasm = dirname(__DIR__, 3).'/resources/dist/zxing_reader.wasm';
        $publishedWasm = public_path('vendor/filament-qr-code/zxing_reader.wasm');
        $decoder = config('qr-code.camera.decoder', CameraDecoder::Auto->value);
        $usesZxing = $decoder === CameraDecoder::ZxingWasm || $decoder === CameraDecoder::ZxingWasm->value;
        $configuredUrl = config('qr-code.camera.zxing_wasm_url');
        $customUrl = is_string($configuredUrl) && trim($configuredUrl) !== '' ? trim($configuredUrl) : null;

        if (! $usesZxing) {
            if (is_file($publishedWasm) && is_file($packageWasm) && md5_file($publishedWasm) !== md5_file($packageWasm)) {
                $this->warn('  [WARN] Published zxing_reader.wasm is out of date (vendor/filament-qr-code/zxing_reader.wasm): run php artisan vendor:publish --tag=filament-qr-code-wasm --force.');
            }

            return 0;
        }

        if ($customUrl !== null) {
            $this->line("  [PASS] zxing-wasm decoder configured with custom URL ({$customUrl}). Allow 'wasm-unsafe-eval' in your script-src CSP.");

            return 0;
        }

        if (! is_file($publishedWasm)) {
            $this->error('  [FAIL] zxing_reader.wasm is not published (vendor/filament-qr-code/zxing_reader.wasm): run php artisan vendor:publish --tag=filament-qr-code-wasm.');

            return 1;
        }

        if (is_file($packageWasm) && md5_file($publishedWasm) !== md5_file($packageWasm)) {
            $this->warn('  [WARN] Published zxing_reader.wasm is out of date (vendor/filament-qr-code/zxing_reader.wasm): run php artisan vendor:publish --tag=filament-qr-code-wasm --force.');

            return 0;
        }

        $this->line("  [PASS] Published zxing_reader.wasm matches the package build. Allow 'wasm-unsafe-eval' in your script-src CSP.");

        return 0;
    }

    private function checkImageRouteConfig(): int
    {
        $problems = 0;

        $ttl = config('qr-code.image_route.ttl');
        if ($ttl !== null && (! is_numeric($ttl) || (float) $ttl <= 0)) {
            $this->error('  [FAIL] qr-code.image_route.ttl must be a positive number of minutes, or null.');
            $problems++;
        }

        $throttle = config('qr-code.image_route.throttle');
        if ($throttle !== null && (! is_string($throttle) || preg_match('/^\s*[1-9]\d*\s*(,\s*\d+(\.\d+)?\s*)?$/', $throttle) !== 1)) {
            $this->error("  [FAIL] qr-code.image_route.throttle must look like '60,1' (requests,minutes), or null.");
            $problems++;
        }

        $strictColors = config('qr-code.image_route.strict_colors', false);
        if (! is_bool($strictColors)) {
            $this->error('  [FAIL] qr-code.image_route.strict_colors must be true or false.');
            $problems++;
        }

        $middleware = config('qr-code.image_route.middleware', []);
        if (! is_array($middleware) || array_filter($middleware, fn (mixed $entry): bool => ! is_string($entry) || $entry === '') !== []) {
            $this->error('  [FAIL] qr-code.image_route.middleware must be a list of middleware class names or aliases.');
            $problems++;
        }

        if ($problems > 0) {
            return $problems;
        }

        $this->line(sprintf(
            '  [PASS] Image route config: %s, %s, strict colours %s.',
            $ttl === null ? 'URLs never expire' : "URLs expire after {$ttl} minutes",
            $throttle === null ? 'no throttle' : "throttle {$throttle}",
            $strictColors ? 'on' : 'off',
        ));

        return 0;
    }
}
