<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode;

use Filament\Support\Assets\Css;
use Filament\Support\Assets\Js;
use Filament\Support\Facades\FilamentAsset;
use Illuminate\Container\Container;
use Illuminate\Contracts\Cache\Factory as CacheFactory;
use Illuminate\Contracts\Config\Repository as ConfigRepository;
use Illuminate\Foundation\Console\ServeCommand;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Route;
use Mmuqiitf\FilamentQrCode\Console\Commands;
use Mmuqiitf\FilamentQrCode\Contracts\ScanLedger;
use Mmuqiitf\FilamentQrCode\Events\QrCodeScanned;
use Mmuqiitf\FilamentQrCode\Http\Controllers\BarcodeImageController;
use Mmuqiitf\FilamentQrCode\Http\Controllers\LabelSheetController;
use Mmuqiitf\FilamentQrCode\Http\Controllers\QrImageController;
use Mmuqiitf\FilamentQrCode\Http\Middleware\ThrottleQrImage;
use Mmuqiitf\FilamentQrCode\Listeners\LogQrCodeScanListener;
use Mmuqiitf\FilamentQrCode\Rendering\QrRenderCache;
use Mmuqiitf\FilamentQrCode\Services\BarcodeService;
use Mmuqiitf\FilamentQrCode\Services\QrCodeService;
use Mmuqiitf\FilamentQrCode\Support\CacheScanLedger;
use Mmuqiitf\FilamentQrCode\Support\CollectorHookReplayWindow;
use Spatie\LaravelPackageTools\Package;
use Spatie\LaravelPackageTools\PackageServiceProvider;

class FilamentQrCodeServiceProvider extends PackageServiceProvider
{
    public static string $name = 'filament-qr-code';

    private const ASSETS_REGISTERED_KEY = 'filament-qr-code.assets_registered';

    public function configurePackage(Package $package): void
    {
        $package
            ->name(static::$name)
            ->hasConfigFile('qr-code')
            ->hasTranslations()
            ->hasViews(static::$name)
            ->hasCommand(Commands\QrCodeDoctorCommand::class)
            ->hasCommand(Commands\MakeQrScanFieldCommand::class)
            ->hasCommand(Commands\FakeScanCommand::class);
    }

    public static function registerAssetsOnce(): void
    {
        if (app()->bound(self::ASSETS_REGISTERED_KEY)) {
            return;
        }

        app()->instance(self::ASSETS_REGISTERED_KEY, true);

        FilamentAsset::register(static::assets(), package: 'mmuqiitf/filament-qr-code');
    }

    /**
     * @return array<int, Css|Js>
     */
    public static function assets(): array
    {
        $dist = __DIR__.'/../resources/dist';

        return [
            Js::make('filament-qr-code-scripts', $dist.'/filament-qr-code.js')->module(),
            // Sibling of the main script: Vite 8/Rolldown lazy chunks import
            // helpers from the entry by its build name, which Filament renames
            // on publish. A self-contained decoder next to the scripts file
            // keeps camera pages lazy and `filament:assets`-friendly.
            Js::make('filament-qr-code-decoder', $dist.'/filament-qr-code-decoder.js')
                ->module()
                ->loadedOnRequest(),
            Js::make('filament-qr-code-zxing', $dist.'/filament-qr-code-zxing.js')
                ->module()
                ->loadedOnRequest(),
            Css::make('filament-qr-code-styles', $dist.'/filament-qr-code.css'),
        ];
    }

    public function packageRegistered(): void
    {
        // `php artisan serve` drops every env var that is not in this list once
        // a .env file exists. Playwright sets FILAMENT_QR_CODE_SMOKE on the
        // serve process; the request workers need it too, or the print-sheet
        // token stays in the array cache and the popup 404s.
        if (! in_array('FILAMENT_QR_CODE_SMOKE', ServeCommand::$passthroughVariables, true)) {
            ServeCommand::$passthroughVariables[] = 'FILAMENT_QR_CODE_SMOKE';
        }

        // Re-registering the provider on an existing container clears the
        // container-scoped guard so FilamentAsset receives the bundle again.
        $this->app->forgetInstance(self::ASSETS_REGISTERED_KEY);

        // Rebind ScanLedger to keep scan ids somewhere other than the cache.
        $this->app->bind(ScanLedger::class, CacheScanLedger::class);

        $this->app->singleton(QrRenderCache::class, static function (Container $app): QrRenderCache {
            return new QrRenderCache(
                cache: $app->make(CacheFactory::class),
                config: $app->make(ConfigRepository::class),
            );
        });

        $this->app->bind(QrCodeService::class, static function (): QrCodeService {
            return new QrCodeService;
        });

        $this->app->bind(BarcodeService::class, static function (): BarcodeService {
            return new BarcodeService;
        });
    }

    public function packageBooted(): void
    {
        if ($this->app->runningInConsole()) {
            $this->publishes([
                __DIR__.'/../stubs/qr-scan-field.stub' => base_path('stubs/filament-qr-code/qr-scan-field.stub'),
                __DIR__.'/../stubs/qr-scan-sequence-field.stub' => base_path('stubs/filament-qr-code/qr-scan-sequence-field.stub'),
            ], 'filament-qr-code-stubs');

            // Filament's Js asset publisher hardcodes a .js extension, so the
            // opt-in zxing-wasm binary uses its own publish tag.
            $this->publishes([
                __DIR__.'/../resources/dist/zxing_reader.wasm' => public_path('vendor/filament-qr-code/zxing_reader.wasm'),
            ], 'filament-qr-code-wasm');
        }

        static::registerAssetsOnce();

        Event::listen(QrCodeScanned::class, LogQrCodeScanListener::class);

        // Offline queue: a stale queued scan must not reach the host hook.
        \Livewire\on('call', CollectorHookReplayWindow::beforeCall(...));

        // Octane keeps the worker process, and L1 lives on the container singleton.
        // Clear it at the start of each operation so a flush in another worker is
        // visible and the map does not outlive the request.
        foreach ([
            'Laravel\\Octane\\Events\\RequestReceived',
            'Laravel\\Octane\\Events\\TaskReceived',
            'Laravel\\Octane\\Events\\TickReceived',
        ] as $event) {
            Event::listen($event, static function (): void {
                QrRenderCache::flushResolvedMemory();
            });
        }

        // Not the `web` group: a preview <img> must not start a session or
        // send a Set-Cookie that a shared cache could store. Extra middleware
        // from image_route.middleware is appended; non-strings are ignored.
        Route::middleware(['signed', ThrottleQrImage::class, ...$this->imageRouteMiddleware()])->group(function (): void {
            Route::get('filament-qr-code/qr-image', QrImageController::class)
                ->name('filamentQrCode.image');
            Route::get('filament-qr-code/barcode-image', BarcodeImageController::class)
                ->name('filamentQrCode.barcode');
        });

        Route::get('filament-qr-code/labels-print.js', static fn () => response(
            "document.addEventListener('click',function(e){if(e.target&&e.target.closest&&e.target.closest('[data-fq-print]')){window.print();}});",
            200,
            [
                'Content-Type' => 'application/javascript; charset=UTF-8',
                'Cache-Control' => 'public, max-age=86400',
                'X-Content-Type-Options' => 'nosniff',
            ],
        ))->name('filamentQrCode.labelsPrintScript');

        Route::middleware('web')->group(function (): void {
            Route::get('filament-qr-code/labels/{token}', LabelSheetController::class)
                ->where('token', '[a-z0-9]+')
                ->name('filamentQrCode.labels');
        });
    }

    /**
     * Extra middleware for both image routes. Only strings are kept, so a bad
     * config value cannot break route registration.
     *
     * @return list<string>
     */
    protected function imageRouteMiddleware(): array
    {
        $middleware = config('qr-code.image_route.middleware', []);

        if (! is_array($middleware)) {
            return [];
        }

        $strings = [];

        foreach ($middleware as $entry) {
            if (is_string($entry) && $entry !== '') {
                $strings[] = $entry;
            }
        }

        return $strings;
    }
}
