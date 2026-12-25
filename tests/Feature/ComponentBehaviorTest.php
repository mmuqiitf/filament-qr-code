<?php

declare(strict_types=1);

use Filament\Support\Facades\FilamentAsset;
use Illuminate\Support\Facades\URL;
use Mmuqiitf\FilamentQrCode\Concerns\HasHardwareScanner;
use Mmuqiitf\FilamentQrCode\Enums\BarcodeFormat;
use Mmuqiitf\FilamentQrCode\FilamentQrCodeServiceProvider;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanner;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanSequence;
use Mmuqiitf\FilamentQrCode\Tables\Columns\QrColumn;

it('sanitizes hardware scanner framing like the JS interceptor', function () {
    expect(HasHardwareScanner::sanitizeScannedValue("\x02PROD-9988234-XYZ\r\n\x03"))->toBe('PROD-9988234-XYZ')
        ->and(HasHardwareScanner::sanitizeScannedValue('  ABC-123  '))->toBe('ABC-123');
});

it('defaults the scan timeout, with an opt-out', function () {
    $field = QrScanner::make('sku');

    expect($field->getScanTimeoutMs())->toBe(150);

    $field->scanTimeout(0);

    expect($field->getScanTimeoutMs())->toBe(0);
});

it('auto-degrades fps only when unrestricted and not customized', function () {
    $default = QrScanner::make('a');

    expect($default->getFps())->toBe(25)
        ->and($default->getEffectiveFps())->toBe(12)
        ->and($default->shouldWarnUnrestrictedPerformance())->toBeTrue();

    $filtered = QrScanner::make('b')->formats([BarcodeFormat::QrCode]);

    expect($filtered->getEffectiveFps())->toBe(25)
        ->and($filtered->shouldWarnUnrestrictedPerformance())->toBeFalse();

    $explicit = QrScanner::make('c')->fps(30);

    expect($explicit->getEffectiveFps())->toBe(30)
        ->and($explicit->shouldWarnUnrestrictedPerformance())->toBeFalse();
});

it('merges sequence state without hand-rolled array_merge', function () {
    $sequence = QrScanSequence::make(['step', 'employee']);

    expect($sequence->getComponentStatePath())->toBeNull()
        ->and($sequence->mergeSequenceState(['other' => 'x']))->toBe(['other' => 'x'])
        ->and($sequence->getMissingSequenceKeys(['other' => 'x']))->toBe(['step', 'employee'])
        ->and($sequence->isSequenceComplete(['step' => 'S1', 'employee' => 'E1']))->toBeTrue();
});

it('normalizes sequence steps on merge', function () {
    $sequence = QrScanSequence::make(['step'])
        ->normalizeStepUsing(fn ($rawValue) => strtoupper(trim((string) $rawValue)));

    expect($sequence->normalizeStepValue('step', '  abc-1  '))->toBe('ABC-1');
});

it('supports programmatic scanFormat, onScan, and onStepScanned callbacks', function () {
    $scanner = QrScanner::make('sku')
        ->scanFormat(fn ($rawValue) => strtoupper(trim((string) $rawValue)));
    expect($scanner->formatScannedValue('  item-1234  '))->toBe('ITEM-1234');

    $scanned = '';
    $scanner->onScan(function ($scannedValue) use (&$scanned): void {
        $scanned = $scannedValue;
    });
    $scanner->triggerOnScan('SCANNED_CODE_XYZ');
    expect($scanned)->toBe('SCANNED_CODE_XYZ');

    $seen = [];
    $sequence = QrScanSequence::make(['step'])
        ->scanFormat(fn ($rawValue) => strtoupper(trim((string) $rawValue)))
        ->onStepScanned(function ($field, $scannedValue) use (&$seen): void {
            $seen = [$field, $scannedValue];
        });

    expect($sequence->formatScannedValue('  abc-123  '))->toBe('ABC-123');
    $sequence->triggerOnStep('step', 'ABC-123');
    expect($seen)->toBe(['step', 'ABC-123']);
});

it('exposes a signed lazy modal URL for table columns', function () {
    $column = QrColumn::make('barcode')->data('LAZY-ITEM-1');

    expect($column->isLazyModal())->toBeTrue()
        ->and($column->getModalUrl())->toContain('filament-qr-code/qr-image')
        ->and(URL::signedRoute('filamentQrCode.image', ['data' => 'x']))->toContain('signature');

    expect($column->lazyModal(false)->isLazyModal())->toBeFalse();
});

it('returns png from QrColumn::getModalExtension() when a logo forces PNG rasterization', function () {
    $column = QrColumn::make('qr')->format('svg')->logo('/tmp/logo.png');

    expect($column->getModalExtension())->toBe('png')
        ->and(QrColumn::make('qr')->format('svg')->getModalExtension())->toBe('svg');
});

it('registers package assets exactly once per application container', function () {
    $countScripts = fn (): int => count(array_filter(
        FilamentAsset::getScripts(['mmuqiitf/filament-qr-code']),
        fn ($script): bool => $script->getId() === 'filament-qr-code-scripts',
    ));

    $before = $countScripts();

    FilamentQrCodeServiceProvider::registerAssetsOnce();
    FilamentQrCodeServiceProvider::registerAssetsOnce();

    expect($countScripts())->toBe($before);
});

it('re-registers assets on every application boot', function () {
    FilamentQrCodeServiceProvider::registerAssetsOnce();

    $countScripts = fn (): int => count(FilamentAsset::getScripts(['mmuqiitf/filament-qr-code']));
    $before = $countScripts();

    // Simulate a fresh app boot (feature suites reboot providers per test,
    // Octane per worker): the process-static once-guard must not stick
    // across boots, or later boots serve pages without the package bundle.
    app()->register(FilamentQrCodeServiceProvider::class, true);

    FilamentQrCodeServiceProvider::registerAssetsOnce();

    expect($countScripts())->toBeGreaterThan($before);
});
