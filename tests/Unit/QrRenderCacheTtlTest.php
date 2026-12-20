<?php

declare(strict_types=1);

use Illuminate\Support\Facades\Cache;
use Mmuqiitf\FilamentQrCode\Rendering\QrRenderCache;
use Mmuqiitf\FilamentQrCode\Services\QrCodeService;

beforeEach(function (): void {
    Cache::flush();
});

function renderCacheKey(string $key): string
{
    return 'filament-qr-code:render:v1:'.$key;
}

it('turns the persistent cache off when generator.cache_ttl is false', function (): void {
    config()->set('qr-code.generator.cache_ttl', false);
    Cache::put(renderCacheKey('k'), 'stale');

    $value = app(QrRenderCache::class)->remember('k', fn (): string => 'fresh');

    expect($value)->toBe('fresh')
        ->and(Cache::get(renderCacheKey('k')))->toBe('stale')
        ->and(QrCodeService::effectiveCacheTtl())->toBeFalse();

    Cache::forget(renderCacheKey('k'));
    app(QrRenderCache::class)->remember('k2', fn (): string => 'other');
    expect(Cache::has(renderCacheKey('k2')))->toBeFalse();
});

it('keeps the in-process cache when generator.cache_ttl is false', function (): void {
    config()->set('qr-code.generator.cache_ttl', false);
    $renders = 0;

    app(QrRenderCache::class)->remember('k', function () use (&$renders): string {
        $renders++;

        return 'v';
    });
    app(QrRenderCache::class)->remember('k', function () use (&$renders): string {
        $renders++;

        return 'v';
    });

    expect($renders)->toBe(1);
});

it('caches forever when generator.cache_ttl is null', function (): void {
    config()->set('qr-code.generator.cache_ttl', null);

    app(QrRenderCache::class)->remember('k', fn (): string => 'v');

    expect(Cache::get(renderCacheKey('k')))->toBe('v')
        ->and(QrCodeService::effectiveCacheTtl())->toBeNull();
});

it('caches for the configured seconds when generator.cache_ttl is an int', function (): void {
    config()->set('qr-code.generator.cache_ttl', 60);

    app(QrRenderCache::class)->remember('k', fn (): string => 'v');

    expect(Cache::get(renderCacheKey('k')))->toBe('v')
        ->and(QrCodeService::effectiveCacheTtl())->toBe(60);

    $this->travel(61)->seconds();
    expect(Cache::has(renderCacheKey('k')))->toBeFalse();
});

it('lets cacheTtl(false) turn the persistent cache off at runtime', function (): void {
    config()->set('qr-code.generator.cache_ttl', 60);
    QrCodeService::cacheTtl(false);

    app(QrRenderCache::class)->remember('k', fn (): string => 'v');

    expect(Cache::has(renderCacheKey('k')))->toBeFalse()
        ->and(QrCodeService::effectiveCacheTtl())->toBeFalse();
});

it('falls back to the config when cacheTtl(null) clears the override', function (): void {
    config()->set('qr-code.generator.cache_ttl', 60);
    QrCodeService::cacheTtl(10);
    expect(QrCodeService::effectiveCacheTtl())->toBe(10);

    QrCodeService::cacheTtl(null);
    expect(QrCodeService::effectiveCacheTtl())->toBe(60);
});

it('treats zero and clamped negative TTLs as inactive for L2 reads and writes', function (): void {
    config()->set('qr-code.generator.cache_ttl', 0);
    Cache::put(renderCacheKey('k-zero'), 'stale');

    $zeroValue = app(QrRenderCache::class)->remember('k-zero', fn (): string => 'fresh-zero');

    expect($zeroValue)->toBe('fresh-zero')
        ->and(Cache::get(renderCacheKey('k-zero')))->toBe('stale')
        ->and(QrCodeService::effectiveCacheTtl())->toBe(0);

    QrCodeService::cacheTtl(-15);
    Cache::put(renderCacheKey('k-neg'), 'stale');

    $negValue = app(QrRenderCache::class)->remember('k-neg', fn (): string => 'fresh-neg');

    expect($negValue)->toBe('fresh-neg')
        ->and(Cache::get(renderCacheKey('k-neg')))->toBe('stale')
        ->and(QrCodeService::effectiveCacheTtl())->toBe(0);
});

it('uses qr-code.generator.cache_store from config until overridden at runtime', function (): void {
    config()->set('cache.stores.qr_configured', ['driver' => 'array']);
    config()->set('cache.stores.qr_override', ['driver' => 'array']);
    config()->set('qr-code.generator.cache_store', 'qr_configured');

    app(QrRenderCache::class)->remember('store-key', fn (): string => 'configured-value');

    expect(Cache::store('qr_configured')->get(renderCacheKey('store-key')))->toBe('configured-value')
        ->and(Cache::store('array')->has(renderCacheKey('store-key')))->toBeFalse();

    QrCodeService::cacheStore('qr_override');
    QrCodeService::flushRenderCache();
    app(QrRenderCache::class)->remember('override-key', fn (): string => 'override-value');

    expect(Cache::store('qr_override')->get(renderCacheKey('override-key')))->toBe('override-value')
        ->and(Cache::store('qr_configured')->has(renderCacheKey('override-key')))->toBeFalse();

    QrCodeService::cacheStore(null);
    QrCodeService::flushRenderCache();
    app(QrRenderCache::class)->remember('back-to-config', fn (): string => 'config-again');

    expect(Cache::store('qr_configured')->get(renderCacheKey('back-to-config')))->toBe('config-again');
});
