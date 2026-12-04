<?php

declare(strict_types=1);

use Mmuqiitf\FilamentQrCode\Enums\OfflineMode;
use Mmuqiitf\FilamentQrCode\Enums\QueueSubmitGuard;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrCollector;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanner;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanSequence;

it('defaults every camera surface to the offline banner', function (object $component): void {
    expect($component->getOfflineMode())->toBe(OfflineMode::Banner)
        ->and($component->getScanPayload()['offline'])->toBe('banner')
        ->and($component->getScanPayload()['offlineBlockedMessage'])->toBe('Scanning is blocked while this page is offline.');
})->with([
    'scanner' => fn () => QrScanner::make('sku'),
    'collector' => fn () => QrCollector::make('codes'),
    'sequence' => fn () => QrScanSequence::make(['po']),
]);

it('blocks while offline when asked, and can turn the banner off', function (): void {
    expect(QrScanner::make('sku')->blockWhenOffline()->getOfflineMode())->toBe(OfflineMode::Block)
        ->and(QrScanner::make('sku')->offline(OfflineMode::Off)->getScanPayload()['offline'])->toBe('off')
        ->and(QrScanner::make('sku')->offline('block')->getOfflineMode())->toBe(OfflineMode::Block);
});

it('lets blockWhenOffline win after offline(), and treats offline(null) as the config', function (): void {
    config(['qr-code.scan.offline' => 'off']);

    expect(QrScanner::make('sku')->offline(OfflineMode::Banner)->blockWhenOffline()->getOfflineMode())->toBe(OfflineMode::Block)
        ->and(QrScanner::make('sku')->offline(null)->getOfflineMode())->toBe(OfflineMode::Off)
        ->and(QrScanner::make('sku')->offline(OfflineMode::Off)->blockWhenOffline(false)->getOfflineMode())->toBe(OfflineMode::Off);
});

it('reads qr-code.scan.offline and ignores an unknown value', function (): void {
    config(['qr-code.scan.offline' => 'block']);

    expect(QrScanner::make('sku')->getOfflineMode())->toBe(OfflineMode::Block);

    config(['qr-code.scan.offline' => 'nope']);

    expect(QrScanner::make('sku')->getOfflineMode())->toBe(OfflineMode::Banner);
});

it('queues server-checked scanner scans when asked, with config defaults and per-field limits', function (): void {
    $field = QrScanner::make('sku')->queueWhenOffline();

    expect($field->getOfflineMode())->toBe(OfflineMode::Queue)
        ->and($field->getScanPayload()['offline'])->toBe('queue')
        ->and($field->getScanPayload()['offlineQueue'])->toMatchArray(['maxItems' => 200, 'ttlMinutes' => 720, 'lockSeconds' => 120, 'storage' => 'local'])
        ->and(QrScanner::make('sku')->offlineQueue(maxItems: 50, ttlMinutes: 60)->getScanPayload()['offlineQueue'])->toMatchArray(['maxItems' => 50, 'ttlMinutes' => 60])
        ->and(QrScanner::make('sku')->offline(OfflineMode::Queue)->getOfflineMode())->toBe(OfflineMode::Queue)
        ->and(QrScanner::make('sku')->queueWhenOffline()->blockWhenOffline()->getOfflineMode())->toBe(OfflineMode::Block)
        ->and(QrScanner::make('sku')->getScanPayload())->not->toHaveKey('offlineQueue');
});

it('blocks instead of queueing on surfaces that cannot queue yet', function (object $component): void {
    config(['qr-code.scan.offline' => 'queue']);

    expect($component->getOfflineMode())->toBe(OfflineMode::Block)
        ->and($component->queueWhenOffline()->getOfflineMode())->toBe(OfflineMode::Block)
        ->and(QrScanner::make('sku')->getOfflineMode())->toBe(OfflineMode::Queue);
})->with([
    'collector' => fn () => QrCollector::make('codes'),
    'sequence' => fn () => QrScanSequence::make(['po']),
]);

it('guards form submits while scans are held: block by default, configurable per field and in config', function (): void {
    $guard = fn ($field): string => $field->getScanPayload()['offlineQueue']['submitGuard'];

    expect($guard(QrScanner::make('sku')->queueWhenOffline()))->toBe('block')
        ->and($guard(QrScanner::make('sku')->offlineQueue(submitGuard: QueueSubmitGuard::Warn)))->toBe('warn')
        ->and($guard(QrScanner::make('sku')->queueWhenOffline()->queueSubmitGuard(QueueSubmitGuard::Off)))->toBe('off');

    config(['qr-code.scan.queue.submit_guard' => 'warn']);
    expect($guard(QrScanner::make('sku')->queueWhenOffline()))->toBe('warn');

    config(['qr-code.scan.queue.submit_guard' => 'nonsense']);
    expect($guard(QrScanner::make('sku')->queueWhenOffline()))->toBe('block');
});

it('sends the translated queue messages only when a surface queues', function (): void {
    $queued = QrScanner::make('sku')->queueWhenOffline()->getScanPayload();

    expect($queued['queueSubmitBlockedMessage'])->toBe(__('filament-qr-code::ui.queue_submit_blocked'))
        ->and($queued['queueRetryAria'])->toBe(__('filament-qr-code::ui.queue_retry_aria'))
        ->and(QrScanner::make('sku')->getScanPayload())->not->toHaveKey('queueSubmitBlockedMessage');
});
