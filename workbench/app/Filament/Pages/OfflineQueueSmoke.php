<?php

declare(strict_types=1);

namespace Workbench\App\Filament\Pages;

use Filament\Pages\Page;
use Filament\Schemas\Schema;
use Mmuqiitf\FilamentQrCode\Enums\ScanMode;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanner;
use Mmuqiitf\FilamentQrCode\Support\ScanResult;

/**
 * queueWhenOffline(): scans made offline wait in the browser and are applied
 * once, in order, when the page is back online.
 *
 * @property Schema $form
 */
class OfflineQueueSmoke extends Page
{
    protected string $view = 'workbench::offline-queue-smoke';

    protected static ?string $slug = 'offline-queue-smoke';

    protected static ?string $title = 'Offline queue smoke';

    /** @var array<string, mixed>|null */
    public ?array $data = [];

    /** @var list<string> */
    public array $applied = [];

    public int $saves = 0;

    public function mount(): void
    {
        $this->form->fill();
    }

    public function save(): void
    {
        $this->saves++;
    }

    public function form(Schema $schema): Schema
    {
        return $schema
            ->statePath('data')
            ->components([
                QrScanner::make('queued')
                    ->label('Queued')
                    ->mode(ScanMode::Continuous)
                    ->queueWhenOffline()
                    ->rejectWhen(fn (?string $state): bool => str_starts_with((string) $state, 'BAD'), 'Bad label')
                    ->onScanned(function (ScanResult $result): void {
                        $this->applied[] = $result->code;
                    })
                    ->sound(false)
                    ->vibrate(false),
                QrScanner::make('single')
                    ->label('Single')
                    ->queueWhenOffline()
                    ->rejectWhen(fn (?string $state): bool => str_starts_with((string) $state, 'BAD'), 'Bad label')
                    ->onScanned(function (ScanResult $result): void {
                        $this->applied[] = $result->code;
                    })
                    ->sound(false)
                    ->vibrate(false),
            ]);
    }
}
