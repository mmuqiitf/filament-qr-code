<?php

declare(strict_types=1);

use Filament\Forms\Components\TextInput;
use Filament\Forms\Contracts\HasForms;
use Filament\Schemas\Schema;
use Illuminate\Support\Str;
use Livewire\Component;
use Livewire\Livewire;
use Mmuqiitf\FilamentQrCode\Enums\ScanInput;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrCollector;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrHardwareScannerListener;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanner;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanSequence;
use Mmuqiitf\FilamentQrCode\Support\ScanStep;
use Mmuqiitf\FilamentQrCode\Testing\ScanTestHelper;
use Mmuqiitf\FilamentQrCode\Tests\Fixtures\Concerns\InteractsWithTestForm;

class ScanTestHelperHost extends Component implements HasForms
{
    use InteractsWithTestForm;

    /** @var list<string> */
    public array $accepted = [];

    public function form(Schema $form): Schema
    {
        return $form
            ->schema([
                QrScanner::make('sku')
                    ->validateUsing(['regex:/^SKU-\d+$/']),
                QrScanSequence::make()
                    ->statePath('receipt')
                    ->steps([
                        ScanStep::make('po')->validateUsing(['regex:/^PO-\d+$/']),
                        ScanStep::make('item')->validateUsing(['regex:/^SKU-\d+$/']),
                    ]),
                QrCollector::make('items')
                    ->normalizeWith(uppercase: true)
                    ->itemRules(['regex:/^SKU-\d+$/'])
                    ->onItemAccepted(function (string $code): void {
                        $this->accepted[] = $code;
                    }),
                QrHardwareScannerListener::make()
                    ->gs1(fill: ['01' => 'gtin', '17' => 'expires_at'], require: ['01', '17']),
                TextInput::make('gtin'),
                TextInput::make('expires_at'),
            ])
            ->statePath('data');
    }
}

it('drives QrScanner, QrScanSequence, QrCollector, and GS1 listener via ScanTestHelper', function (): void {
    $test = Livewire::test(ScanTestHelperHost::class);

    ScanTestHelper::scanField($test, 'sku', 'SKU-10', ScanInput::Hardware)
        ->assertReturned(fn (array $result): bool => $result['passes'] === true && $result['code'] === 'SKU-10');

    ScanTestHelper::scanField($test, 'sku', 'BAD')
        ->assertReturned(fn (array $result): bool => $result['passes'] === false);

    ScanTestHelper::scanSequenceStep($test, 'po', 'PO-42', ScanInput::Manual)
        ->assertReturned(fn (array $result): bool => $result['passes'] === true && $result['next_step'] === 'item');

    ScanTestHelper::checkCollectorItem($test, 'items', 'sku-7')
        ->assertReturned(fn (array $result): bool => $result['passes'] === true);

    ScanTestHelper::checkCollectorItem($test, 'items', 'bad')
        ->assertReturned(fn (array $result): bool => $result['passes'] === false);

    ScanTestHelper::acceptCollectorItem($test, 'items', 'SKU-7', (string) Str::uuid(), now()->toIso8601String())
        ->assertReturned(fn (array $result): bool => $result['passes'] === true)
        ->assertSet('accepted', ['SKU-7']);

    ScanTestHelper::scanGs1Listener($test, '(01)09506000134352(17)261231')
        ->assertReturned(fn (array $result): bool => $result['passes'] === true)
        ->assertSet('data.gtin', '09506000134352')
        ->assertSet('data.expires_at', '2026-12-31');
});

it('throws a clear exception when a requested scan surface does not exist', function (): void {
    $test = Livewire::test(ScanTestHelperHost::class);

    expect(fn () => ScanTestHelper::scanField($test, 'missing', 'SKU-1'))
        ->toThrow(InvalidArgumentException::class, 'QrScanner field [missing] not found');

    expect(fn () => ScanTestHelper::checkCollectorItem($test, 'missing', 'SKU-1'))
        ->toThrow(InvalidArgumentException::class, 'QrCollector field [missing] not found');

    expect(fn () => ScanTestHelper::scanSequenceStep($test, 'po', 'PO-1', key: 'missing'))
        ->toThrow(InvalidArgumentException::class, 'QrScanSequence [missing] not found');
});
