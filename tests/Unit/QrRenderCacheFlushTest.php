<?php

declare(strict_types=1);

use BaconQrCode\Common\ErrorCorrectionLevel;
use Illuminate\Container\Container;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Schema;
use Mmuqiitf\FilamentQrCode\Enums\QrFormat;
use Mmuqiitf\FilamentQrCode\Rendering\QrRenderCache;
use Mmuqiitf\FilamentQrCode\Rendering\QrRenderOptions;
use Mmuqiitf\FilamentQrCode\Services\QrCodeService;

it('retires a render generation on the file and database stores', function (string $driver) {
    [$store, $cleanup] = isolatedRenderStore($driver);
    $renders = 0;
    $render = function () use (&$renders): string {
        $renders++;

        return 'render-'.$renders;
    };

    try {
        app(QrRenderCache::class)->remember('k', $render);
        app(QrRenderCache::class)->remember('k', $render);
        Cache::store($store)->forever('app-setting', 'keep');

        expect($renders)->toBe(1)
            ->and(Cache::store($store)->get('filament-qr-code:render:v1:k'))->toBe('render-1');

        QrCodeService::flushPersistentCache();
        app(QrRenderCache::class)->remember('k', $render);

        expect($renders)->toBe(2)
            ->and(Cache::store($store)->get('filament-qr-code:render-version'))->toBe(2)
            ->and(Cache::store($store)->get('filament-qr-code:render:v1:k'))->toBe('render-1')
            ->and(Cache::store($store)->get('filament-qr-code:render:v2:k'))->toBe('render-2')
            ->and(Cache::store($store)->get('filament-qr-code:render-index'))->toBeNull()
            ->and(Cache::store($store)->get('app-setting'))->toBe('keep');

        QrCodeService::flushPersistentCache();
        app(QrRenderCache::class)->remember('k', $render);

        expect($renders)->toBe(3)
            ->and(Cache::store($store)->get('filament-qr-code:render-version'))->toBe(3)
            ->and(Cache::store($store)->get('filament-qr-code:render:v2:k'))->toBe('render-2')
            ->and(Cache::store($store)->get('app-setting'))->toBe('keep');
    } finally {
        $cleanup();
    }
})->with(['file', 'database']);

it('clears the in-process cache when an Octane operation starts', function (string $event) {
    QrCodeService::persistentCache(false);
    QrCodeService::cacheTtl(30);
    $renders = 0;
    $render = function () use (&$renders): string {
        $renders++;

        return 'v';
    };

    app(QrRenderCache::class)->remember('k', $render);
    event($event);
    app(QrRenderCache::class)->remember('k', $render);

    expect($renders)->toBe(2)
        ->and(QrCodeService::effectiveCacheTtl())->toBe(30);
})->with([
    'request' => 'Laravel\\Octane\\Events\\RequestReceived',
    'task' => 'Laravel\\Octane\\Events\\TaskReceived',
    'tick' => 'Laravel\\Octane\\Events\\TickReceived',
]);

it('builds delimiter-safe render cache keys so pipe-separated values cannot collide', function (): void {
    $shared = [
        'data' => 'AB|10',
        'size' => 2,
        'margin' => 0,
        'format' => QrFormat::Svg,
        'foregroundColor' => '#000000',
        'backgroundColor' => '#ffffff',
        'errorCorrectionLevel' => ErrorCorrectionLevel::M(),
    ];

    $withPipe = new QrRenderOptions(...$shared, overlayText: 'Cap|20', fontSize: 14, fontColor: '#111111');
    $shifted = new QrRenderOptions(...$shared, overlayText: 'Cap', fontSize: 20, fontColor: '14|#111111');

    expect($withPipe->cacheKey())->not->toBe($shifted->cacheKey());
});

it('isolates render cache state and runtime overrides per container instance', function (): void {
    config()->set('qr-code.generator.cache_ttl', 60);

    expect(app()->bound(QrRenderCache::class))->toBeTrue()
        ->and(app(QrRenderCache::class))->toBe(app(QrRenderCache::class));

    QrCodeService::cacheTtl(false);
    expect(QrCodeService::effectiveCacheTtl())->toBeFalse();

    $renders = 0;
    $first = app(QrRenderCache::class)->remember('container-key', function () use (&$renders): string {
        $renders++;

        return 'first-render';
    });

    expect($first)->toBe('first-render')
        ->and($renders)->toBe(1);

    // A second container must not inherit runtime overrides or L1 memory from the first.
    $originalContainer = Container::getInstance();
    $secondContainer = new Container;
    $secondContainer->singleton(QrRenderCache::class, static fn (): QrRenderCache => new QrRenderCache);
    Container::setInstance($secondContainer);

    try {
        $second = app(QrRenderCache::class)->remember('container-key', function () use (&$renders): string {
            $renders++;

            return 'second-render';
        });

        expect($second)->toBe('second-render')
            ->and($renders)->toBe(2)
            ->and(QrCodeService::effectiveCacheTtl())->toBe(86400);
    } finally {
        Container::setInstance($originalContainer);
    }

    // Forgetting the singleton in the original container drops both L1 and runtime overrides.
    app()->forgetInstance(QrRenderCache::class);

    expect(QrCodeService::effectiveCacheTtl())->toBe(60);

    $afterForget = app(QrRenderCache::class)->remember('container-key', function () use (&$renders): string {
        $renders++;

        return 'after-forget';
    });

    expect($afterForget)->toBe('after-forget')
        ->and($renders)->toBe(3);
});

/** @return array{string, Closure(): void} */
function isolatedRenderStore(string $driver): array
{
    if ($driver === 'file') {
        $directory = sys_get_temp_dir().'/filament-qr-code-cache-'.uniqid('', true);
        config()->set('cache.stores.qrfile', [
            'driver' => 'file',
            'path' => $directory,
        ]);
        QrCodeService::cacheStore('qrfile');

        return ['qrfile', static function () use ($directory): void {
            File::deleteDirectory($directory);
        }];
    }

    $database = sys_get_temp_dir().'/filament-qr-code-cache-'.uniqid('', true).'.sqlite';
    touch($database);
    config()->set('database.connections.qr_cache', [
        'driver' => 'sqlite',
        'database' => $database,
        'prefix' => '',
    ]);
    Schema::connection('qr_cache')->create('cache', function (Blueprint $table): void {
        $table->string('key')->primary();
        $table->mediumText('value');
        $table->bigInteger('expiration')->index();
    });
    config()->set('cache.stores.qrdatabase', [
        'driver' => 'database',
        'connection' => 'qr_cache',
        'table' => 'cache',
        'lock_connection' => 'qr_cache',
        'lock_table' => 'cache_locks',
    ]);
    QrCodeService::cacheStore('qrdatabase');

    return ['qrdatabase', static function () use ($database): void {
        if (is_file($database)) {
            unlink($database);
        }
    }];
}
