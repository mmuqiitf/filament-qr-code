<?php

declare(strict_types=1);

use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanSequence;
use Mmuqiitf\FilamentQrCode\Support\ScanStep;
use Mmuqiitf\FilamentQrCode\Validation\SequenceStepRule;

it("fields(['a','b']) yields the same payload as steps([ScanStep::make('a'), …])", function () {
    $fromFields = QrScanSequence::make(['a', 'b'])->getScanPayload();
    $fromSteps = QrScanSequence::make()->steps([ScanStep::make('a'), ScanStep::make('b')])->getScanPayload();

    expect($fromSteps)->toBe($fromFields)
        ->and($fromSteps['fields'])->toBe([
            ['key' => 'a', 'label' => 'A'],
            ['key' => 'b', 'label' => 'B'],
        ]);
});

it('adapts keyed labels and key/label arrays into steps', function () {
    $sequence = QrScanSequence::make([
        'purchase_order',
        'sku' => 'Product SKU',
        ['key' => 'lot', 'label' => 'Lot number'],
    ]);

    expect(array_map(fn (ScanStep $step): array => [$step->getKey(), $step->getLabel()], $sequence->getScanSteps()))->toBe([
        ['purchase_order', 'Purchase Order'],
        ['sku', 'Product SKU'],
        ['lot', 'Lot number'],
    ])
        ->and($sequence->getScanFields())->toBe(
            QrScanSequence::make()->steps([
                ScanStep::make('purchase_order'),
                ScanStep::make('sku')->label('Product SKU'),
                ScanStep::make('lot')->label('Lot number'),
            ])->getScanFields(),
        );
});

it('accepts a closure for steps', function () {
    $sequence = QrScanSequence::make()->steps(fn (): array => [ScanStep::make('a')]);

    expect($sequence->getScanFields())->toBe([['key' => 'a', 'label' => 'A']]);
});

it('describes a step', function () {
    $step = ScanStep::make('lot')->optional()->validateUsing(['min:3']);

    expect($step->isOptional())->toBeTrue()
        ->and($step->hasChecks())->toBeTrue()
        ->and(ScanStep::make('a')->hasChecks())->toBeFalse()
        ->and(ScanStep::make('a')->isOptional())->toBeFalse()
        ->and($step->toField())->toBe(['key' => 'lot', 'label' => 'Lot']);
});

it('normalizes each code in a repeat() step array instead of passing the array to normalizeStepUsing()', function () {
    $sequence = QrScanSequence::make()
        ->steps([ScanStep::make('serials')->repeat(2)])
        ->normalizeStepUsing(fn (string $rawValue): string => strtoupper(trim($rawValue)));

    expect($sequence->normalizeStepValue('serials', ['  a-1 ', 'b-2']))->toBe(['A-1', 'B-2']);
});

it('normalizes values and skips inactive when() steps in SequenceStepRule', function () {
    $normalizedStep = ScanStep::make('sku')->validateUsing(['regex:/^SKU-\d+$/']);
    $normalizedSequence = QrScanSequence::make()
        ->steps([$normalizedStep])
        ->normalizeStepUsing(fn (string $rawValue): string => strtoupper(trim($rawValue)));

    $normalizedErrors = [];
    (new SequenceStepRule($normalizedSequence, $normalizedStep))
        ->validate('data.sku', '  sku-42  ', function (string $message) use (&$normalizedErrors): void {
            $normalizedErrors[] = $message;
        });

    expect($normalizedErrors)->toBe([]);

    $inactiveStep = ScanStep::make('lot')
        ->when(fn (): bool => false)
        ->validateUsing(['regex:/^LOT-\d+$/']);
    $inactiveSequence = QrScanSequence::make()->steps([$inactiveStep]);

    $inactiveErrors = [];
    (new SequenceStepRule($inactiveSequence, $inactiveStep))
        ->validate('data.lot', 'BAD-VALUE', function (string $message) use (&$inactiveErrors): void {
            $inactiveErrors[] = $message;
        });

    expect($inactiveErrors)->toBe([]);
});

it('includes resetOnEvent and resetOnEventKeepSticky in the scan payload when configured', function () {
    $default = QrScanSequence::make(['po', 'sku'])->getScanPayload();
    expect($default)->not->toHaveKey('resetOnEvent');

    $configured = QrScanSequence::make(['po', 'sku'])
        ->resetOnEvent('order-saved', keepSticky: true)
        ->getScanPayload();

    expect($configured['resetOnEvent'])->toBe('order-saved')
        ->and($configured['resetOnEventKeepSticky'])->toBeTrue();
});
