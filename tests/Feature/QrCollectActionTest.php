<?php

declare(strict_types=1);

use Filament\Actions\Concerns\InteractsWithActions;
use Filament\Actions\Contracts\HasActions;
use Filament\Schemas\Concerns\InteractsWithSchemas;
use Filament\Schemas\Contracts\HasSchemas;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Concerns\InteractsWithTable;
use Filament\Tables\Contracts\HasTable;
use Filament\Tables\Table;
use Illuminate\Auth\GenericUser;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Str;
use Livewire\Component;
use Livewire\Livewire;
use Mmuqiitf\FilamentQrCode\Enums\BarcodeFormat;
use Mmuqiitf\FilamentQrCode\Events\QrCodeScanned;
use Mmuqiitf\FilamentQrCode\Events\ScanReplayDeduplicated;
use Mmuqiitf\FilamentQrCode\Exceptions\ScanReplayInFlightException;
use Mmuqiitf\FilamentQrCode\Support\CollectorHookReplayWindow;
use Mmuqiitf\FilamentQrCode\Support\ScanReplayContext;
use Mmuqiitf\FilamentQrCode\Tables\Actions\QrCollectAction;
use Mmuqiitf\FilamentQrCode\Tests\Fixtures\NoLockTestStore;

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

it('supports delayBetweenScans and maxItems on QrCollectAction', function () {
    $action = QrCollectAction::make()
        ->delayBetweenScans(fn (): int => 450)
        ->maxItems(fn (): int => 5);

    $payload = $action->getScanPayload();

    expect($action->getDelayBetweenScansMs())->toBe(450)
        ->and($action->getMaxItems())->toBe(5)
        ->and($payload['delayBetweenScansMs'])->toBe(450)
        ->and($payload['maxItems'])->toBe(5)
        ->and($payload['maxItemsMessage'])->toBe(__('filament-qr-code::ui.collector_max_items'));

    expect(fn () => QrCollectAction::make()->maxItems(0))->toThrow(InvalidArgumentException::class);
    expect(fn () => QrCollectAction::make()->maxItems(-2))->toThrow(InvalidArgumentException::class);
    expect(fn () => QrCollectAction::make()->maxItems(fn (): string => 'bad')->getMaxItems())->toThrow(InvalidArgumentException::class);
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

it('passes optional replay metadata through QrCollectAction::handleScan() without re-locking', function () {
    Event::fake([QrCodeScanned::class]);

    $scanId = (string) Str::uuid();
    $queuedAt = now()->toIso8601String();
    $expectedQueuedAt = ScanReplayContext::fromClient($scanId, $queuedAt)?->queuedAt;
    $seen = [];

    $action = QrCollectAction::make()
        ->onScan(function (string $code, ?string $scanId, ?string $queuedAt) use (&$seen): string {
            $seen[] = compact('code', 'scanId', 'queuedAt');

            return 'ok';
        });

    expect($action->handleScan('PRD-1001', null, $scanId, $queuedAt))->toBe('ok')
        ->and($seen)->toBe([['code' => 'PRD-1001', 'scanId' => $scanId, 'queuedAt' => $expectedQueuedAt]]);

    Event::assertDispatched(QrCodeScanned::class, fn (QrCodeScanned $event): bool => ($event->context['scan_id'] ?? null) === $scanId
        && ($event->context['queued_at'] ?? null) === $expectedQueuedAt);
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
        ->toBe(['passes' => false, 'expired' => true, 'message' => __('filament-qr-code::ui.scan_replay_expired')])
        ->and($test->get('handled'))->toBe([]);
});

class MountedCollectActionHost extends Component implements HasActions, HasSchemas
{
    use InteractsWithActions;
    use InteractsWithSchemas;

    /** @var list<string> */
    public array $handled = [];

    public bool $throwInFlight = false;

    public function collectAction(): QrCollectAction
    {
        return QrCollectAction::make('collect')
            ->normalizeWith(uppercase: true, stripPrefix: ['PRE:'])
            ->gs1(require: ['01'])
            ->itemRules(['regex:/^\(01\)09506000134352/'])
            ->validateItemUsing(fn (string $code): bool|string => str_contains($code, 'BLOCK') ? 'Blocked lot.' : true)
            ->queueWhenOffline();
    }

    public function handleCollectorScan(string $code, ?string $scanId = null): void
    {
        if ($this->throwInFlight) {
            throw new ScanReplayInFlightException((string) $scanId);
        }

        $this->handled[] = $code;
    }

    public function render(): string
    {
        return '<div>{{ $this->collectAction }}</div>';
    }
}

it('supports normalizeWith, gs1, itemRules, and validateItemUsing on QrCollectAction', function () {
    $action = QrCollectAction::make('collect')
        ->livewire(new class extends Component {})
        ->normalizeWith(uppercase: true, stripPrefix: ['PRE:'])
        ->itemRules(['regex:/^SKU-\d+$/'])
        ->validateItemUsing(fn (string $code): bool|string => $code === 'SKU-999' ? 'Reserved SKU.' : true)
        ->queueWhenOffline();

    $payload = $action->getScanPayload();

    expect($payload['hasItemRules'])->toBeTrue()
        ->and($payload['actionName'])->toBe('collect')
        ->and($payload['offline'])->toBe('queue')
        ->and($payload['normalize'])->toBe(['trim' => true, 'uppercase' => true, 'stripPrefixes' => ['PRE:']])
        ->and($action->checkCollectorItem('PRE:sku-12'))->toBe(['passes' => true, 'message' => null])
        ->and($action->checkCollectorItem('PRE:sku-999'))->toBe(['passes' => false, 'message' => 'Reserved SKU.'])
        ->and($action->checkCollectorItem('BAD'))->toMatchArray(['passes' => false]);
});

it('checks mounted QrCollectAction items through Livewire without closing the action', function () {
    $test = Livewire::test(MountedCollectActionHost::class)
        ->mountAction('collect');

    $test->call('checkCollectActionItem', 'collect', 'PRE:(01)09506000134352(10)lot-1');

    expect($test->effects['returns'][0])->toBe([
        'passes' => true,
        'message' => null,
        'code' => '(01)09506000134352(10)LOT-1',
    ]);

    $test->call('checkCollectActionItem', 'collect', '(01)09506000134352(10)BLOCK');

    expect($test->effects['returns'][0])->toBe([
        'passes' => false,
        'message' => 'Blocked lot.',
    ]);
});

it('deduplicates retried collector host hook calls in ScanLedger even past max_age_minutes', function () {
    $this->actingAs(new GenericUser(['id' => 1]));
    Event::fake([ScanReplayDeduplicated::class]);

    $scanId = (string) Str::uuid();
    $freshQueuedAt = now()->toIso8601String();
    $expiredQueuedAt = now()->subDays(3)->toIso8601String();

    $test = Livewire::test(MountedCollectActionHost::class);

    $test->call('handleCollectorScan', 'ACT-1', $scanId, $freshQueuedAt);
    expect($test->effects['returns'][0] ?? null)->toBe(['passes' => true])
        ->and($test->get('handled'))->toBe(['ACT-1']);

    // Simulate lost response followed by late retry past max_age_minutes.
    $test->call('handleCollectorScan', 'ACT-1', $scanId, $expiredQueuedAt);
    expect($test->effects['returns'][0] ?? null)->toBe(['passes' => true, 'duplicate' => true])
        ->and($test->get('handled'))->toBe(['ACT-1']);

    Event::assertDispatched(ScanReplayDeduplicated::class, fn (ScanReplayDeduplicated $event): bool => $event->scanId === $scanId
        && $event->field === 'collector-hook'
        && $event->outcome === ['passes' => true]);
});

it('reports in_flight and ledger_unavailable cleanly for collector host hook calls', function () {
    $this->actingAs(new GenericUser(['id' => 1]));
    $scanId = (string) Str::uuid();

    $inFlightHost = Livewire::test(MountedCollectActionHost::class)
        ->set('throwInFlight', true);
    $inFlightHost->call('handleCollectorScan', 'ACT-1', $scanId);
    expect($inFlightHost->effects['returns'][0] ?? null)->toBe(['passes' => false, 'in_flight' => true]);

    // After releasing the failed claim, the next attempt runs for real.
    $inFlightHost->set('throwInFlight', false);
    $inFlightHost->call('handleCollectorScan', 'ACT-1', $scanId);
    expect($inFlightHost->effects['returns'][0] ?? null)->toBe(['passes' => true])
        ->and($inFlightHost->get('handled'))->toBe(['ACT-1']);

    config()->set('cache.stores.nolock', ['driver' => 'nolock']);
    Cache::extend('nolock', fn () => Cache::repository(new NoLockTestStore));
    config()->set('qr-code.scan.queue.ledger.store', 'nolock');

    $noLockHost = Livewire::test(MountedCollectActionHost::class);
    $noLockHost->call('handleCollectorScan', 'ACT-2', (string) Str::uuid());
    expect($noLockHost->effects['returns'][0] ?? null)->toBe([
        'passes' => false,
        'ledger_unavailable' => true,
        'message' => __('filament-qr-code::ui.scan_ledger_unavailable'),
    ]);
});

class MountedTableCollectActionHost extends Component implements HasActions, HasSchemas, HasTable
{
    use InteractsWithActions;
    use InteractsWithSchemas;
    use InteractsWithTable;

    public function table(Table $table): Table
    {
        return $table
            ->records(fn (): array => [
                1 => ['id' => 1, 'name' => 'Allowed row'],
                2 => ['id' => 2, 'name' => 'Locked row'],
            ])
            ->columns([
                TextColumn::make('name'),
            ])
            ->recordActions([
                QrCollectAction::make('collect')
                    ->normalizeWith(uppercase: true)
                    ->itemRules(['regex:/^SKU-\d+$/'])
                    ->keepInvalid()
                    ->authorize(fn (array $record): bool => ($record['id'] ?? null) === 1),
            ]);
    }

    public function render(): string
    {
        return '<div>{{ $this->table }}</div>';
    }
}

it('checks mounted table QrCollectAction items and blocks unauthorized or unmounted calls cleanly', function () {
    $test = Livewire::test(MountedTableCollectActionHost::class);

    // Unmounted / mismatched checkCollectActionItem fails cleanly without throwing MethodNotFoundException.
    $test->call('checkCollectActionItem', 'collect', 'SKU-1');
    expect($test->effects['returns'][0] ?? null)->toBe([
        'passes' => false,
        'message' => __('filament-qr-code::ui.scan_failed'),
    ]);

    // Mount record 1 (authorized): passes valid code and keeps invalid flagged.
    $test->call('mountTableAction', 'collect', '1');
    $test->call('checkCollectActionItem', 'collect', 'sku-42');
    expect($test->effects['returns'][0] ?? null)->toBe(['passes' => true, 'message' => null]);

    $test->call('checkCollectActionItem', 'collect', 'bad-99');
    expect($test->effects['returns'][0] ?? null)->toBe([
        'passes' => false,
        'message' => 'The code field format is invalid.',
        'keep' => true,
        'code' => 'BAD-99',
    ]);

    // Craft mountedActions for unauthorized record 2: blocked across both Filament 5.11 (action auth guard) and 5.12+ (table resolver).
    $test->set('mountedActions', [[
        'name' => 'collect',
        'context' => ['table' => true, 'recordKey' => '2'],
        'arguments' => [],
    ]]);
    $test->call('checkCollectActionItem', 'collect', 'SKU-1');
    $response = $test->effects['returns'][0] ?? null;

    expect($response)->toBeArray()
        ->and($response['passes'] ?? null)->toBeFalse()
        ->and($response['message'] ?? null)->toBeIn([
            __('filament-qr-code::ui.scan_rejected'),
            __('filament-qr-code::ui.scan_failed'),
        ]);
});

it('rejects disabled or unauthorized mounted QrCollectAction instances without running validateItemUsing', function () {
    $host = new class extends Component implements HasActions
    {
        use InteractsWithActions;

        public bool $validated = false;

        public function resolveGuardedAction(bool $disabled, bool $authorized): QrCollectAction
        {
            return QrCollectAction::make('collect')
                ->disabled($disabled)
                ->authorize($authorized)
                ->validateItemUsing(function (): true {
                    $this->validated = true;

                    return true;
                });
        }
    };

    foreach ([[true, true], [false, false]] as [$disabled, $authorized]) {
        $action = $host->resolveGuardedAction($disabled, $authorized);
        $component = new class($action) extends Component implements HasActions
        {
            use InteractsWithActions;

            public function __construct(private readonly QrCollectAction $mountedAction) {}

            public function getMountedActions(): array
            {
                return [$this->mountedAction];
            }
        };

        $returned = null;
        CollectorHookReplayWindow::beforeCall(
            $component,
            CollectorHookReplayWindow::ACTION_ITEM_CHECK,
            ['collect', 'SKU-1'],
            null,
            function (mixed $value) use (&$returned): void {
                $returned = $value;
            },
        );

        expect($returned)->toBe([
            'passes' => false,
            'message' => __('filament-qr-code::ui.scan_rejected'),
        ])->and($host->validated)->toBeFalse();
    }
});
