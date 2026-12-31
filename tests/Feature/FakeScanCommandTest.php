<?php

declare(strict_types=1);

it('accepts a GS1 label and prints the bracketed string', function (): void {
    $this->artisan('qr-code:fake-scan', [
        'code' => '(01)09506000134352(17)261231(10)ABC',
        '--gs1' => true,
    ])
        ->expectsOutputToContain('Accepted: (01)09506000134352(17)261231(10)ABC')
        ->assertSuccessful();
});

it('rejects a plain barcode in GS1 mode with the scan reason', function (): void {
    $this->artisan('qr-code:fake-scan', [
        'code' => '4006381333931',
        '--gs1' => true,
    ])
        ->expectsOutputToContain('Rejected: Plain product barcode, not a GS1 label')
        ->assertFailed();
});

it('rejects an empty code', function (): void {
    $this->artisan('qr-code:fake-scan', ['code' => '   '])
        ->expectsOutputToContain('The scanned code is empty.')
        ->assertFailed();
});

it('rejects a GS1 label that is missing a required AI', function (): void {
    $this->artisan('qr-code:fake-scan', [
        'code' => '(01)09506000134352',
        '--gs1' => true,
        '--require' => ['17'],
    ])
        ->expectsOutputToContain('Rejected: Missing AI (17)')
        ->assertFailed();
});

it('enforces strict GS1 checks when --strict is passed', function (): void {
    $this->artisan('qr-code:fake-scan', [
        'code' => '(10)ABC',
        '--strict' => true,
    ])
        ->expectsOutputToContain('Rejected:')
        ->assertFailed();
});

it('validates barcode symbologies with --barcode and refuses combining with --gs1', function (): void {
    $this->artisan('qr-code:fake-scan', [
        'code' => '4006381333931',
        '--barcode' => 'ean13',
    ])
        ->expectsOutputToContain('Accepted: 4006381333931')
        ->assertSuccessful();

    $this->artisan('qr-code:fake-scan', [
        'code' => '4006381333932',
        '--barcode' => 'ean13',
    ])
        ->expectsOutputToContain('Rejected:')
        ->assertFailed();

    $this->artisan('qr-code:fake-scan', [
        'code' => '4006381333931',
        '--barcode' => 'unknown',
    ])
        ->expectsOutputToContain('Unknown barcode type')
        ->assertFailed();

    $this->artisan('qr-code:fake-scan', [
        'code' => '4006381333931',
        '--barcode' => 'ean13',
        '--gs1' => true,
    ])
        ->expectsOutputToContain('Cannot combine --barcode')
        ->assertFailed();
});
