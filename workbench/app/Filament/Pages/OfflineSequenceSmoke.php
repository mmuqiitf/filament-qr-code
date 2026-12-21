<?php

declare(strict_types=1);

namespace Workbench\App\Filament\Pages;

use Filament\Pages\Page;
use Filament\Schemas\Schema;
use Mmuqiitf\FilamentQrCode\Enums\RepeatComplete;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanSequence;
use Mmuqiitf\FilamentQrCode\Support\ScanStep;

/**
 * queueWhenOffline() on QrScanSequence: linear and counted repeat(n) sequences
 * queue offline and halt on a rejected step until retried, skipped, or discarded;
 * dynamic/optional non-linear sequences block.
 *
 * @property Schema $form
 */
class OfflineSequenceSmoke extends Page
{
    protected string $view = 'workbench::offline-sequence-smoke';

    protected static ?string $slug = 'offline-sequence-smoke';

    protected static ?string $title = 'Offline sequence smoke';

    /** @var array<string, mixed>|null */
    public ?array $data = [];

    public int $submissions = 0;

    public int $repeatSubmissions = 0;

    public int $saves = 0;

    /** @var list<array<string, mixed>> */
    public array $completed = [];

    /** @var list<array<string, mixed>> */
    public array $repeatCompleted = [];

    public function mount(): void
    {
        $this->form->fill();
    }

    public function submit(): void
    {
        $this->submissions++;
    }

    public function submitRepeat(): void
    {
        $this->repeatSubmissions++;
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
                QrScanSequence::make()
                    ->statePath('linear')
                    ->steps([
                        ScanStep::make('po')->label('PO')->validateUsing(['regex:/^PO-\d+$/']),
                        ScanStep::make('sku')->label('SKU')->validateUsing(['regex:/^SKU-\d+$/']),
                        ScanStep::make('serial')->label('Serial')->validateUsing(['regex:/^SN-\d+$/']),
                    ])
                    ->queueWhenOffline()
                    ->autoSubmit()
                    ->onCompleted(function (array $values): void {
                        $this->completed[] = $values;
                    })
                    ->sound(false)
                    ->vibrate(false),
                QrScanSequence::make()
                    ->statePath('nonlinear')
                    ->steps([
                        ScanStep::make('po')->label('PO')->validateUsing(['regex:/^PO-\d+$/']),
                        ScanStep::make('lot')->label('Lot')->optional(),
                        ScanStep::make('serial')->label('Serial'),
                    ])
                    ->queueWhenOffline()
                    ->sound(false)
                    ->vibrate(false),
                QrScanSequence::make()
                    ->statePath('repeat')
                    ->steps([
                        ScanStep::make('po')->label('PO')->validateUsing(['regex:/^PO-\d+$/']),
                        ScanStep::make('serials')
                            ->label('Serials')
                            ->repeat(2)
                            ->onRepeatComplete(RepeatComplete::Wait)
                            ->finishWith('DONE')
                            ->validateUsing(['regex:/^SN-\d+$/']),
                        ScanStep::make('box')->label('Box')->validateUsing(['regex:/^BOX-\d+$/']),
                    ])
                    ->queueWhenOffline()
                    ->autoSubmit(method: 'submitRepeat')
                    ->onCompleted(function (array $values): void {
                        $this->repeatCompleted[] = $values;
                    })
                    ->sound(false)
                    ->vibrate(false),
            ]);
    }
}
