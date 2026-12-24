<?php

declare(strict_types=1);

namespace Workbench\App\Filament\Pages;

use Filament\Forms\Components\TextInput;
use Filament\Pages\Page;
use Filament\Schemas\Schema;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrHardwareScannerListener;

/**
 * @property Schema $form
 */
class ListenerMultiFormSmoke extends Page
{
    protected string $view = 'workbench::listener-multi-form-smoke';

    protected static ?string $slug = 'listener-multi-form-smoke';

    protected static ?string $title = 'Listener multi-form smoke';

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
                TextInput::make('search')->label('Form search')->type('search'),
                TextInput::make('sku')->label('SKU'),
                TextInput::make('ignored')->label('Ignored note')->extraInputAttributes(['data-qr-ignore' => '']),
                TextInput::make('note')->label('Note'),
                QrHardwareScannerListener::make(['missing'])
                    ->fallbackExcludeSearchAndPassword()
                    ->autoFocusNext(true)
                    ->sound(false)
                    ->vibrate(false),
            ]);
    }
}
