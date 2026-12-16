<?php

declare(strict_types=1);

namespace Workbench\App\Filament\Pages;

use Filament\Pages\Page;
use Filament\Schemas\Schema;
use Mmuqiitf\FilamentQrCode\Enums\BarcodeFormat;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrCollector;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanSequence;
use Mmuqiitf\FilamentQrCode\Support\ScanStep;

/**
 * @property Schema $form
 */
class MultiCodeSmoke extends Page
{
    protected string $view = 'workbench::scan-smoke';

    protected static ?string $slug = 'multi-code-smoke';

    protected static ?string $title = 'Multi-code smoke';

    /** @var array<string, mixed>|null */
    public ?array $data = [];

    public function mount(): void
    {
        $this->form->fill();
    }

    public function form(Schema $schema): Schema
    {
        return $schema
            ->statePath('data')
            ->components([
                QrCollector::make('codes')
                    ->label('Codes')
                    ->multiCode()
                    ->allowDuplicates(false)
                    ->formats([BarcodeFormat::QrCode]),
                QrScanSequence::make()
                    ->statePath('receipt')
                    ->multiCode()
                    ->formats([BarcodeFormat::QrCode])
                    ->steps([
                        ScanStep::make('po')->label('PO')->validateUsing(['regex:/^PO-\d+$/']),
                        ScanStep::make('sku')->label('SKU')->validateUsing(['regex:/^SKU-\d+$/']),
                    ]),
            ]);
    }
}
