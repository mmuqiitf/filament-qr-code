<?php

declare(strict_types=1);

namespace Workbench\App\Filament\Pages;

use Filament\Pages\Page;
use Filament\Schemas\Schema;
use Mmuqiitf\FilamentQrCode\Enums\BarcodeFormat;
use Mmuqiitf\FilamentQrCode\Enums\CameraDecoder;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanner;

/**
 * @property Schema $form
 */
class ZxingWasmSmoke extends Page
{
    protected string $view = 'workbench::scan-smoke';

    protected static ?string $slug = 'zxing-wasm-smoke';

    protected static ?string $title = 'ZXing WASM smoke';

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
                QrScanner::make('camera')
                    ->label('Camera')
                    ->decoder(CameraDecoder::ZxingWasm)
                    ->formats([BarcodeFormat::QrCode, BarcodeFormat::DataMatrix]),
            ]);
    }
}
