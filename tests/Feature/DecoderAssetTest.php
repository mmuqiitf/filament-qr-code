<?php

declare(strict_types=1);

use Filament\Support\Assets\Js;
use Illuminate\Support\ServiceProvider;
use Mmuqiitf\FilamentQrCode\FilamentQrCodeServiceProvider;

$dist = dirname(__DIR__, 2).'/resources/dist';

it('registers the camera decoder so filament:assets publishes it next to the scripts', function () use ($dist) {
    $decoder = collect(FilamentQrCodeServiceProvider::assets())
        ->first(fn ($asset): bool => $asset instanceof Js && $asset->getId() === 'filament-qr-code-decoder');

    expect($decoder)->not->toBeNull()
        ->and($decoder->isLoadedOnRequest())->toBeTrue()
        ->and($decoder->isModule())->toBeTrue()
        ->and(realpath((string) $decoder->getPath()))->toBe(realpath($dist.'/filament-qr-code-decoder.js'));
});

it('registers the opt-in zxing-wasm decoder and wasm publish tag', function () use ($dist) {
    $zxing = collect(FilamentQrCodeServiceProvider::assets())
        ->first(fn ($asset): bool => $asset instanceof Js && $asset->getId() === 'filament-qr-code-zxing');

    expect($zxing)->not->toBeNull()
        ->and($zxing->isLoadedOnRequest())->toBeTrue()
        ->and($zxing->isModule())->toBeTrue()
        ->and(realpath((string) $zxing->getPath()))->toBe(realpath($dist.'/filament-qr-code-zxing.js'))
        ->and(is_file($dist.'/zxing_reader.wasm'))->toBeTrue();

    $publishGroups = ServiceProvider::pathsToPublish(FilamentQrCodeServiceProvider::class, 'filament-qr-code-wasm');
    $expectedTarget = public_path('vendor/filament-qr-code/zxing_reader.wasm');

    expect($publishGroups)->toHaveCount(1)
        ->and(realpath((string) array_key_first($publishGroups)))->toBe(realpath($dist.'/zxing_reader.wasm'))
        ->and(array_values($publishGroups))->toBe([$expectedTarget]);
});

it('loads both decoders from the published sibling files', function () use ($dist) {
    $entry = file_get_contents($dist.'/filament-qr-code.js');

    expect($entry)->toMatch('/import\(\s*[`"\']\.\/filament-qr-code-decoder\.js[`"\']\s*\)/')
        ->and($entry)->toMatch('/import\(\s*[`"\']\.\/filament-qr-code-zxing\.js[`"\']\s*\)/')
        ->and($entry)->not->toContain('./chunks/');
});

it('ships self-contained decoder bundles that import nothing from the entry', function () use ($dist) {
    $decoder = file_get_contents($dist.'/filament-qr-code-decoder.js');
    $zxing = file_get_contents($dist.'/filament-qr-code-zxing.js');

    expect($decoder)->not->toMatch('/\bfrom\s*["\'`]/')
        ->and($decoder)->not->toMatch('/(^|[;}])\s*import\s*[{*\w]/')
        ->and($decoder)->toContain('Html5Qrcode')
        ->and($zxing)->not->toMatch('/\bfrom\s*["\'`]/')
        ->and($zxing)->not->toMatch('/(^|[;}])\s*import\s*[{*\w]/')
        ->and($zxing)->toContain('createZxingWasmDecoderModule')
        ->and(is_dir($dist.'/chunks'))->toBeFalse();
});
