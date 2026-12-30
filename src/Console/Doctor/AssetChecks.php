<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Console\Doctor;

use Filament\Support\Facades\FilamentAsset;
use Mmuqiitf\FilamentQrCode\Enums\CameraDecoder;
use RecursiveDirectoryIterator;
use RecursiveIteratorIterator;
use SplFileInfo;

/**
 * Package build and published asset checks for qr-code:doctor.
 *
 * @internal Not covered by semver; may change in any release.
 */
final class AssetChecks
{
    public function __construct(
        private readonly string $packageRoot,
    ) {}

    public function run(DoctorReport $report): void
    {
        $this->distFreshness($report);
        $this->publishedAssets($report);
        $this->zxingWasmAsset($report);
    }

    public function distFreshness(DoctorReport $report): void
    {
        $bundles = [
            'resources/dist/filament-qr-code.js',
            'resources/dist/filament-qr-code-decoder.js',
            'resources/dist/filament-qr-code-zxing.js',
            'resources/dist/filament-qr-code.css',
        ];
        $oldestDist = PHP_INT_MAX;

        foreach ($bundles as $bundle) {
            $path = $this->packageRoot.'/'.$bundle;

            if (! file_exists($path)) {
                $report->fail("{$bundle} is missing: run npm run build.");

                return;
            }

            $oldestDist = min($oldestDist, (int) filemtime($path));
        }

        $newestSource = 0;

        foreach (['resources/js', 'resources/css'] as $dir) {
            $full = $this->packageRoot.'/'.$dir;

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

        if ($newestSource > $oldestDist) {
            $report->fail('resources/js or resources/css is newer than resources/dist: run npm run build and php artisan filament:assets.');

            return;
        }

        if (! file_exists($this->packageRoot.'/resources/dist/zxing_reader.wasm')) {
            $report->warn('resources/dist/zxing_reader.wasm is missing from the package build.');

            return;
        }

        $report->pass('Compiled assets are newer than sources.');
    }

    public function publishedAssets(DoctorReport $report): void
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
            $report->fail('Filament assets are not published ('.implode(', ', $missing).'): run php artisan filament:assets.');

            return;
        }

        if ($stale !== []) {
            $report->warn('Published assets are out of date ('.implode(', ', $stale).'): run php artisan filament:assets after upgrading.');

            return;
        }

        $report->pass('Published Filament assets match the package build.');
    }

    public function zxingWasmAsset(DoctorReport $report): void
    {
        $packageWasm = $this->packageRoot.'/resources/dist/zxing_reader.wasm';
        $publishedWasm = public_path('vendor/filament-qr-code/zxing_reader.wasm');
        $decoder = config('qr-code.camera.decoder', CameraDecoder::Auto->value);
        $usesZxing = $decoder === CameraDecoder::ZxingWasm || $decoder === CameraDecoder::ZxingWasm->value;
        $configuredUrl = config('qr-code.camera.zxing_wasm_url');
        $customUrl = is_string($configuredUrl) && trim($configuredUrl) !== '' ? trim($configuredUrl) : null;

        if ($customUrl !== null) {
            $scheme = strtolower((string) parse_url($customUrl, PHP_URL_SCHEME));
            if ($scheme !== '' && ! in_array($scheme, ['http', 'https'], true)) {
                $report->fail("qr-code.camera.zxing_wasm_url must be a relative path or http(s) URL (got scheme '{$scheme}').");

                return;
            }

            $appUrl = config('app.url');
            $appScheme = is_string($appUrl) ? strtolower((string) parse_url($appUrl, PHP_URL_SCHEME)) : '';
            if ($scheme === 'http' && $appScheme === 'https') {
                $report->warn("qr-code.camera.zxing_wasm_url uses http:// ({$customUrl}) while APP_URL is https:// (browsers will block mixed content).");
            }
        }

        if (! $usesZxing) {
            if (is_file($publishedWasm) && is_file($packageWasm) && md5_file($publishedWasm) !== md5_file($packageWasm)) {
                $report->warn('Published zxing_reader.wasm is out of date (vendor/filament-qr-code/zxing_reader.wasm): run php artisan vendor:publish --tag=filament-qr-code-wasm --force.');
            }

            return;
        }

        if ($customUrl !== null) {
            $report->pass("zxing-wasm decoder configured with custom URL ({$customUrl}). Allow 'wasm-unsafe-eval' in your script-src CSP.");

            return;
        }

        if (! is_file($publishedWasm)) {
            $report->fail('zxing_reader.wasm is not published (vendor/filament-qr-code/zxing_reader.wasm): run php artisan vendor:publish --tag=filament-qr-code-wasm.');

            return;
        }

        if (! is_file($packageWasm)) {
            $report->warn('resources/dist/zxing_reader.wasm is missing; cannot verify published checksum.');

            return;
        }

        if (md5_file($publishedWasm) !== md5_file($packageWasm)) {
            $report->warn('Published zxing_reader.wasm is out of date (vendor/filament-qr-code/zxing_reader.wasm): run php artisan vendor:publish --tag=filament-qr-code-wasm --force.');

            return;
        }

        $report->pass("Published zxing_reader.wasm matches the package build. Allow 'wasm-unsafe-eval' in your script-src CSP.");
    }
}
