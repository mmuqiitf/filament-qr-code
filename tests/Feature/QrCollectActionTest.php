<?php

declare(strict_types=1);

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;
use Livewire\Component;
use Livewire\Livewire;
use Mmuqiitf\FilamentQrCode\Enums\BarcodeFormat;
use Mmuqiitf\FilamentQrCode\Tables\Actions\QrCollectAction;

it('configures QrCollectAction camera and format options', function () {
    $action = QrCollectAction::make()
        ->formats([BarcodeFormat::QrCode, BarcodeFormat::Code128])
        ->fps(30)
        ->qrbox(280);

    expect($action->getSupportedFormats())->toBe(['QR_CODE', 'CODE_128'])
        ->and($action->getFps())->toBe(30)
        ->and($action->getQrbox())->toBe(280)
        ->and($action->isDuplicatesAllowed())->toBeFalse();
});

it('invokes the onScan callback through handleScan', function () {
    $seen = [];

    $action = QrCollectAction::make()
        ->onScan(function ($code) use (&$seen) {
            $seen[] = $code;

            return "handled-{$code}";
        });

    $result = $action->handleScan('PRD-1001');

    expect($result)->toBe('handled-PRD-1001')
        ->and($seen)->toBe(['PRD-1001']);
});

it('returns null from handleScan when no callback is registered', function () {
    expect(QrCollectAction::make()->handleScan('PRD-1001'))->toBeNull();
});

it('tells the browser whether the host defines handleCollectorScan (#35)', function () {
    $withHook = new class extends Component
    {
        public function handleCollectorScan(string $code): void {}
    };

    $withoutHook = new class extends Component {};

    expect(QrCollectAction::make()->getScanPayload()['wireScanHandler'])->toBeFalse()
        ->and(QrCollectAction::make()->livewire($withoutHook)->getScanPayload()['wireScanHandler'])->toBeFalse()
        ->and(QrCollectAction::make()->livewire($withHook)->getScanPayload()['wireScanHandler'])->toBeTrue();
});

it('queues offline scans only when the host has handleCollectorScan to replay', function () {
    $withHook = new class extends Component
    {
        public function handleCollectorScan(string $code, ?string $scanId = null): void {}
    };

    $queued = QrCollectAction::make()->livewire($withHook)->queueWhenOffline()->getScanPayload();

    expect($queued['offline'])->toBe('queue')
        ->and($queued['offlineQueue']['key'])->toBeString()
        ->and($queued['queueCloseBlockedMessage'])->toBe(__('filament-qr-code::ui.queue_close_blocked'))
        ->and(QrCollectAction::make()->livewire(new class extends Component {})->queueWhenOffline()->getScanPayload()['offline'])->toBe('banner')
        ->and(QrCollectAction::make()->queueWhenOffline()->getScanPayload()['offline'])->toBe('banner');
});

it('scopes a collect action queue to the row so another row does not replay it', function () {
    $host = new class extends Component
    {
        public function handleCollectorScan(string $code, ?string $scanId = null): void {}
    };

    $key = function (int $id) use ($host): string {
        $record = new CollectActionQueueRecord;
        $record->forceFill(['id' => $id]);
        $record->exists = true;

        return QrCollectAction::make('collect')
            ->livewire($host)
            ->record($record)
            ->queueWhenOffline()
            ->getScanPayload()['offlineQueue']['key'];
    };

    $withoutRecord = QrCollectAction::make('collect')->livewire($host)->queueWhenOffline()->getScanPayload()['offlineQueue']['key'];

    expect($key(1))->toBeString()->not->toBe($key(2))
        ->and($key(1))->toBe($key(1))
        ->and($withoutRecord)->not->toBe($key(1));
});

it('asks the collector before Done closes the modal', function () {
    expect(QrCollectAction::make()->getModalCancelAction()?->getAlpineClickHandler())
        ->toContain("'qr-collect-close'")
        ->toContain('close()');
});

class CollectActionHookHost extends Component
{
    /** @var list<string> */
    public array $handled = [];

    public function handleCollectorScan(string $code, ?string $scanId = null): void
    {
        $this->handled[] = $code;
    }

    public function render(): string
    {
        return '<div></div>';
    }
}

class CollectActionQueueRecord extends Model
{
    protected $table = 'collect_action_queue_records';

    public $timestamps = false;

    protected $guarded = [];
}

it('does not run the collect action host hook for a scan queued longer ago than the replay window', function () {
    $test = Livewire::test(CollectActionHookHost::class)
        ->call('handleCollectorScan', 'ACT-1', (string) Str::uuid(), now()->subDays(3)->toIso8601String());

    expect($test->effects['returns'][0] ?? null)
        ->toBe(['passes' => false, 'message' => __('filament-qr-code::ui.scan_replay_expired')])
        ->and($test->get('handled'))->toBe([]);
});
