<?php

declare(strict_types=1);

use Illuminate\Log\Events\MessageLogged;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Log;
use Mmuqiitf\FilamentQrCode\Events\QrCodeScanned;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanner;
use Mmuqiitf\FilamentQrCode\Listeners\LogQrCodeScanListener;
use Mmuqiitf\FilamentQrCode\Tables\Actions\QrCollectAction;

it('dispatches an audit event for server-observed scans', function () {
    Event::fake([QrCodeScanned::class]);

    QrScanner::make('sku')->triggerOnScan('SKU-1');
    QrCollectAction::make()->handleScan('SKU-2');

    Event::assertDispatched(QrCodeScanned::class, fn (QrCodeScanned $event) => $event->code === 'SKU-1'
        && $event->source === 'scanner-field'
        && $event->field === 'sku');
    Event::assertDispatched(QrCodeScanned::class, fn (QrCodeScanned $event) => $event->code === 'SKU-2'
        && $event->source === 'collect-action');
});

it('logs scans only when auditing is enabled', function () {
    $logged = [];

    Log::listen(function (MessageLogged $message) use (&$logged): void {
        if ($message->message !== 'filament-qr-code.scan') {
            return;
        }

        $logged[] = [$message->level, $message->message, $message->context];
    });

    config()->set('qr-code.audit.enabled', false);

    (new LogQrCodeScanListener)->handle(new QrCodeScanned('SKU-1', 'scanner-field', 'sku'));

    expect($logged)->toBe([]);

    config()->set('qr-code.audit.enabled', true);

    (new LogQrCodeScanListener)->handle(new QrCodeScanned('SKU-1', 'scanner-field', 'sku'));

    expect($logged)->toHaveCount(1)
        ->and($logged[0][1])->toBe('filament-qr-code.scan')
        ->and($logged[0][2]['code'])->toBe('SKU-1')
        ->and($logged[0][2]['source'])->toBe('scanner-field');

    config()->set('qr-code.audit.enabled', false);
});

class TestAuditRedactor
{
    /**
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    public function __invoke(array $payload): array
    {
        $payload['code'] = '[REDACTED]';

        return $payload;
    }
}

it('redacts audit log payloads via config class-string or redactUsing callback', function () {
    $logged = [];

    Log::listen(function (MessageLogged $message) use (&$logged): void {
        if ($message->message === 'filament-qr-code.scan') {
            $logged[] = $message->context;
        }
    });

    config()->set('qr-code.audit.enabled', true);
    config()->set('qr-code.audit.redactor', TestAuditRedactor::class);

    (new LogQrCodeScanListener)->handle(new QrCodeScanned('SECRET-1', 'scanner-field', 'sku'));
    expect($logged[0]['code'])->toBe('[REDACTED]');

    LogQrCodeScanListener::redactUsing(function (array $payload): array {
        $payload['code'] = 'MASKED:'.strlen((string) $payload['code']);

        return $payload;
    });

    try {
        (new LogQrCodeScanListener)->handle(new QrCodeScanned('SECRET-2', 'scanner-field', 'sku'));
        expect($logged[1]['code'])->toBe('MASKED:8');
    } finally {
        LogQrCodeScanListener::redactUsing(null);
        config()->set('qr-code.audit.enabled', false);
        config()->set('qr-code.audit.redactor', null);
    }
});
