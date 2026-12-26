<?php

declare(strict_types=1);

use Filament\Forms\Concerns\InteractsWithForms;
use Filament\Forms\Contracts\HasForms;
use Filament\Schemas\Schema;
use Illuminate\Database\Eloquent\Model;
use Livewire\Component;
use Mmuqiitf\FilamentQrCode\Enums\OfflineMode;
use Mmuqiitf\FilamentQrCode\Enums\QueueSubmitGuard;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrCollector;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanner;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanSequence;
use Mmuqiitf\FilamentQrCode\Support\ScanStep;

it('defaults every camera surface to the offline banner', function (object $component): void {
    expect($component->getOfflineMode())->toBe(OfflineMode::Banner)
        ->and($component->getScanPayload()['offline'])->toBe('banner')
        ->and($component->getScanPayload()['offlineBlockedMessage'])->toBe('Scanning is blocked while this page is offline.');
})->with([
    'scanner' => fn () => QrScanner::make('sku'),
    'collector' => fn () => QrCollector::make('codes'),
    'sequence' => fn () => QrScanSequence::make(['po']),
]);

it('blocks while offline when asked, and can turn the banner off', function (): void {
    expect(QrScanner::make('sku')->blockWhenOffline()->getOfflineMode())->toBe(OfflineMode::Block)
        ->and(QrScanner::make('sku')->offline(OfflineMode::Off)->getScanPayload()['offline'])->toBe('off')
        ->and(QrScanner::make('sku')->offline('block')->getOfflineMode())->toBe(OfflineMode::Block);
});

it('lets blockWhenOffline win after offline(), and treats offline(null) as the config', function (): void {
    config(['qr-code.scan.offline' => 'off']);

    expect(QrScanner::make('sku')->offline(OfflineMode::Banner)->blockWhenOffline()->getOfflineMode())->toBe(OfflineMode::Block)
        ->and(QrScanner::make('sku')->offline(null)->getOfflineMode())->toBe(OfflineMode::Off)
        ->and(QrScanner::make('sku')->offline(OfflineMode::Off)->blockWhenOffline(false)->getOfflineMode())->toBe(OfflineMode::Off);
});

it('reads qr-code.scan.offline and ignores an unknown value', function (): void {
    config(['qr-code.scan.offline' => 'block']);

    expect(QrScanner::make('sku')->getOfflineMode())->toBe(OfflineMode::Block);

    config(['qr-code.scan.offline' => 'nope']);

    expect(QrScanner::make('sku')->getOfflineMode())->toBe(OfflineMode::Banner);
});

it('queues server-checked scanner scans when asked, with config defaults and per-field limits', function (): void {
    $field = QrScanner::make('sku')->queueWhenOffline();

    expect($field->getOfflineMode())->toBe(OfflineMode::Queue)
        ->and($field->getScanPayload()['offline'])->toBe('queue')
        ->and($field->getScanPayload()['offlineQueue'])->toMatchArray(['maxItems' => 200, 'ttlMinutes' => 720, 'lockSeconds' => 120, 'storage' => 'local'])
        ->and(QrScanner::make('sku')->offlineQueue(maxItems: 50, ttlMinutes: 60)->getScanPayload()['offlineQueue'])->toMatchArray(['maxItems' => 50, 'ttlMinutes' => 60])
        ->and(QrScanner::make('sku')->offline(OfflineMode::Queue)->getOfflineMode())->toBe(OfflineMode::Queue)
        ->and(QrScanner::make('sku')->queueWhenOffline()->blockWhenOffline()->getOfflineMode())->toBe(OfflineMode::Block)
        ->and(QrScanner::make('sku')->getScanPayload())->not->toHaveKey('offlineQueue');
});

it('queues collector scans and linear server sequences, falls back to the banner when client-only, and blocks non-linear sequences', function (): void {
    config(['qr-code.scan.offline' => 'queue']);

    expect(QrCollector::make('codes')->itemRules(['starts_with:SKU'])->getOfflineMode())->toBe(OfflineMode::Queue)
        ->and(QrCollector::make('codes')->gs1()->getOfflineMode())->toBe(OfflineMode::Queue)
        // Nothing to wait for: client-only collector and client-only sequence accept locally, as in banner mode.
        ->and(QrCollector::make('codes')->getOfflineMode())->toBe(OfflineMode::Banner)
        ->and(QrCollector::make('codes')->blockWhenOffline()->getOfflineMode())->toBe(OfflineMode::Block)
        ->and(QrScanSequence::make(['po'])->getOfflineMode())->toBe(OfflineMode::Banner)
        ->and(QrScanSequence::make(['po'])->queueWhenOffline()->getOfflineMode())->toBe(OfflineMode::Banner)
        // Linear, static optional(), bounded repeat(n), and open-ended repeat() server-checked sequences queue offline; dynamic or continuous ones degrade to block.
        ->and(QrScanSequence::make()->steps([ScanStep::make('po')->validateUsing(['min:2']), ScanStep::make('sku')])->getOfflineMode())->toBe(OfflineMode::Queue)
        ->and(QrScanSequence::make()->steps([ScanStep::make('po')])->autoSubmit()->queueWhenOffline()->getOfflineMode())->toBe(OfflineMode::Queue)
        ->and(QrScanSequence::make()->steps([ScanStep::make('po')->validateUsing(['min:2']), ScanStep::make('serials')->repeat(2)])->queueWhenOffline()->getOfflineMode())->toBe(OfflineMode::Queue)
        ->and(QrScanSequence::make()->steps([ScanStep::make('po')->validateUsing(['min:2']), ScanStep::make('opt')->optional()])->queueWhenOffline()->getOfflineMode())->toBe(OfflineMode::Queue)
        ->and(QrScanSequence::make()->steps([ScanStep::make('po')->validateUsing(['min:2']), ScanStep::make('opt')->optional(false)])->queueWhenOffline()->getOfflineMode())->toBe(OfflineMode::Queue)
        ->and(QrScanSequence::make()->steps([ScanStep::make('po')->validateUsing(['min:2']), ScanStep::make('serials')->repeat()])->queueWhenOffline()->getOfflineMode())->toBe(OfflineMode::Queue)
        ->and(QrScanSequence::make()->steps([ScanStep::make('po')->validateUsing(['min:2']), ScanStep::make('serials')->repeat()->optional()])->queueWhenOffline()->getOfflineMode())->toBe(OfflineMode::Queue)
        ->and(QrScanSequence::make()->steps([ScanStep::make('po')->validateUsing(['min:2']), ScanStep::make('opt')->optional(fn (): bool => false)])->queueWhenOffline()->getOfflineMode())->toBe(OfflineMode::Block)
        ->and(QrScanSequence::make()->steps([ScanStep::make('po')->validateUsing(['min:2']), ScanStep::make('cond')->when(fn (): bool => true)])->queueWhenOffline()->getOfflineMode())->toBe(OfflineMode::Block)
        ->and(QrScanSequence::make()->steps([ScanStep::make('po')->validateUsing(['min:2']), ScanStep::make('serials')->repeat(fn (array $values): int => 2)])->queueWhenOffline()->getOfflineMode())->toBe(OfflineMode::Block)
        ->and(QrScanSequence::make()->steps([ScanStep::make('po')->validateUsing(['min:2'])])->continuous()->queueWhenOffline()->getOfflineMode())->toBe(OfflineMode::Block)
        ->and(QrScanSequence::make()->steps([ScanStep::make('po')->validateUsing(['min:2'])])->queueWhenOffline()->blockWhenOffline()->getOfflineMode())->toBe(OfflineMode::Block);
});

it('scopes a collector and scanner queue to the record so a later record does not replay the first', function (): void {
    $host = new class extends Component implements HasForms
    {
        use InteractsWithForms;

        public ?int $recordId = null;

        public function getRecord(): ?QueueScopeRecord
        {
            if ($this->recordId === null) {
                return null;
            }

            $record = new QueueScopeRecord;
            $record->forceFill(['id' => $this->recordId]);
            $record->exists = true;

            return $record;
        }

        public function handleCollectorScan(string $code, ?string $scanId = null): void {}
    };

    $key = function (?int $recordId) use ($host): string {
        $host->recordId = $recordId;

        return QrCollector::make('codes')
            ->queueWhenOffline()
            ->container(Schema::make($host)->statePath('data'))
            ->getScanPayload()['offlineQueue']['key'];
    };

    expect($key(1))->toBeString()->not->toBe($key(2))
        ->and($key(1))->toBe($key(1))
        ->and($key(null))->not->toBe($key(1));

    $scannerKey = function (?int $recordId) use ($host): string {
        $host->recordId = $recordId;

        return QrScanner::make('sku')
            ->queueWhenOffline()
            ->container(Schema::make($host)->statePath('data'))
            ->getScanPayload()['offlineQueue']['key'];
    };

    expect($scannerKey(1))->toBeString()->not->toBe($scannerKey(2))
        ->and($scannerKey(1))->toBe($scannerKey(1))
        ->and($scannerKey(null))->not->toBe($scannerKey(1));

    $sequenceKey = function (?int $recordId) use ($host): string {
        $host->recordId = $recordId;

        return QrScanSequence::make()
            ->statePath('receipt')
            ->steps([ScanStep::make('po')->validateUsing(['min:2'])])
            ->queueWhenOffline()
            ->container(Schema::make($host)->statePath('data'))
            ->getScanPayload()['offlineQueue']['key'];
    };

    expect($sequenceKey(1))->toBeString()->not->toBe($sequenceKey(2))
        ->and($sequenceKey(1))->toBe($sequenceKey(1))
        ->and($sequenceKey(null))->not->toBe($sequenceKey(1));
});

it('scopes a collector queue to its Livewire class and state path', function (): void {
    $livewire = new class extends Component implements HasForms
    {
        use InteractsWithForms;

        public function handleCollectorScan(string $code, ?string $scanId = null): void {}
    };

    $payload = fn (string $name): array => QrCollector::make($name)
        ->queueWhenOffline()
        ->container(Schema::make($livewire)->statePath('data'))
        ->getScanPayload();

    expect($payload('codes')['offline'])->toBe('queue')
        ->and($payload('codes')['offlineQueue']['key'])->toBeString()->not->toBe($payload('other')['offlineQueue']['key']);
});

it('guards form submits while scans are held: block by default, configurable per field and in config', function (): void {
    $guard = fn ($field): string => $field->getScanPayload()['offlineQueue']['submitGuard'];

    expect($guard(QrScanner::make('sku')->queueWhenOffline()))->toBe('block')
        ->and($guard(QrScanner::make('sku')->offlineQueue(submitGuard: QueueSubmitGuard::Warn)))->toBe('warn')
        ->and($guard(QrScanner::make('sku')->queueWhenOffline()->queueSubmitGuard(QueueSubmitGuard::Off)))->toBe('off');

    config(['qr-code.scan.queue.submit_guard' => 'warn']);
    expect($guard(QrScanner::make('sku')->queueWhenOffline()))->toBe('warn');

    config(['qr-code.scan.queue.submit_guard' => 'nonsense']);
    expect($guard(QrScanner::make('sku')->queueWhenOffline()))->toBe('block');
});

it('sends the translated queue messages only when a surface queues', function (): void {
    $queued = QrScanner::make('sku')->queueWhenOffline()->getScanPayload();

    expect($queued['queueSubmitBlockedMessage'])->toBe(__('filament-qr-code::ui.queue_submit_blocked'))
        ->and($queued['queueRetryAria'])->toBe(__('filament-qr-code::ui.queue_retry_aria'))
        ->and(QrScanner::make('sku')->getScanPayload())->not->toHaveKey('queueSubmitBlockedMessage');
});

class QueueScopeRecord extends Model
{
    protected $table = 'queue_scope_records';

    public $timestamps = false;

    protected $guarded = [];
}
