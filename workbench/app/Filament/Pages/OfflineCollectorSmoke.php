<?php

declare(strict_types=1);

namespace Workbench\App\Filament\Pages;

use Filament\Pages\Page;
use Filament\Schemas\Schema;
use Illuminate\Support\Facades\Cache;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrCollector;
use Mmuqiitf\FilamentQrCode\Support\ScanReplay;
use Mmuqiitf\FilamentQrCode\Tables\Actions\QrCollectAction;

/**
 * queueWhenOffline() on QrCollector and QrCollectAction: scans made offline
 * wait for the item check and the host hook, then join the list in order.
 *
 * @property Schema $form
 */
class OfflineCollectorSmoke extends Page
{
    protected string $view = 'workbench::offline-collector-smoke';

    protected static ?string $slug = 'offline-collector-smoke';

    protected static ?string $title = 'Offline collector smoke';

    /** @var array<string, mixed>|null */
    public ?array $data = [];

    public int $saves = 0;

    public function mount(): void
    {
        Cache::forget($this->notifiedKey());
        $this->form->fill();
    }

    /**
     * Codes the host hook handled, once per scan id. Kept outside the component
     * state, like a database row: a request whose answer was lost still counts.
     *
     * @return list<string>
     */
    public function notifiedCodes(): array
    {
        /** @var list<string> */
        return Cache::get($this->notifiedKey(), []);
    }

    public function save(): void
    {
        $this->saves++;
    }

    /** Per browser session, so parallel test runs do not share one list. */
    private function notifiedKey(): string
    {
        return 'workbench:offline-collector-smoke:notified:'.session()->getId();
    }

    public function handleCollectorScan(string $code, ?string $scanId = null): void
    {
        ScanReplay::once($scanId, function () use ($code): void {
            Cache::forever($this->notifiedKey(), [...$this->notifiedCodes(), $code]);
        }, 'offline-collector-smoke');
    }

    protected function getHeaderActions(): array
    {
        return [
            QrCollectAction::make()->queueWhenOffline()->sound(false)->vibrate(false),
        ];
    }

    public function form(Schema $schema): Schema
    {
        return $schema
            ->statePath('data')
            ->components([
                QrCollector::make('codes')
                    ->label('Codes')
                    ->itemRules(['not_regex:/^BAD/'])
                    ->maxItems(4)
                    ->hardwareScanner(false)
                    ->queueWhenOffline()
                    ->sound(false)
                    ->vibrate(false),
                QrCollector::make('stock')
                    ->label('Stock')
                    ->quantity()
                    ->itemRules(['not_regex:/^BAD/'])
                    ->hardwareScanner(false)
                    ->queueWhenOffline()
                    ->sound(false)
                    ->vibrate(false),
            ]);
    }
}
