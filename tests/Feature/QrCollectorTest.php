<?php

declare(strict_types=1);

use Filament\Forms\Concerns\InteractsWithForms;
use Filament\Forms\Contracts\HasForms;
use Filament\Schemas\Schema;
use Illuminate\Auth\GenericUser;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Str;
use Livewire\Component;
use Livewire\Livewire;
use Mmuqiitf\FilamentQrCode\Events\ScanReplayDeduplicated;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrCollector;
use Mmuqiitf\FilamentQrCode\Testing\ScanTestHelper;
use Mmuqiitf\FilamentQrCode\Tests\Fixtures\Concerns\InteractsWithTestForm;

class CollectorHookHost extends Component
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

class CollectorOneArgHookHost extends Component
{
    /** @var list<string> */
    public array $handled = [];

    public function handleCollectorScan(string $code): void
    {
        $this->handled[] = $code;
    }

    public function render(): string
    {
        return '<div></div>';
    }
}

it('does not assume a handleCollectorScan hook without a Livewire host (#35)', function () {
    expect(QrCollector::make('items')->getScanPayload()['wireScanHandler'])->toBeFalse();
});

it('tells the browser whether the hosting Livewire component defines handleCollectorScan', function () {
    $withHook = new class extends Component implements HasForms
    {
        use InteractsWithForms;

        public function handleCollectorScan(string $code): void {}
    };

    $withoutHook = new class extends Component implements HasForms
    {
        use InteractsWithForms;
    };

    $payloadFor = fn ($livewire): bool => QrCollector::make('items')
        ->container(Schema::make($livewire))
        ->getScanPayload()['wireScanHandler'];

    expect($payloadFor($withHook))->toBeTrue()
        ->and($payloadFor($withoutHook))->toBeFalse();
});

it('does not fail when its schema has no Livewire component', function () {
    expect(QrCollector::make('items')->container(Schema::make())->getScanPayload()['wireScanHandler'])->toBeFalse();
});

it('applies normalizeWith presets on the server and sends them to the browser', function (): void {
    $collector = QrCollector::make('items')
        ->normalizeWith(uppercase: true, stripPrefix: [']C1', ']Q1'])
        ->itemRules(['regex:/^SKU-/']);

    expect($collector->checkCollectorItem(' ]C1sku-1 ')['passes'])->toBeTrue()
        ->and($collector->checkCollectorItem('NOPE')['passes'])->toBeFalse()
        ->and($collector->getScanPayload()['normalize'])
        ->toBe(['trim' => true, 'uppercase' => true, 'stripPrefixes' => [']C1', ']Q1']])
        ->and(QrCollector::make('items')->getScanPayload())->not->toHaveKey('normalize');
});

it('does not run the host hook for a collector scan queued longer ago than the replay window', function () {
    $scanId = (string) Str::uuid();

    $test = Livewire::test(CollectorHookHost::class)
        ->call('handleCollectorScan', 'HOOK-1', $scanId, now()->subDays(3)->toIso8601String());

    expect($test->effects['returns'][0] ?? null)
        ->toBe(['passes' => false, 'expired' => true, 'message' => __('filament-qr-code::ui.scan_replay_expired')])
        ->and($test->get('handled'))->toBe([]);

    $test->call('handleCollectorScan', 'HOOK-2', $scanId, now()->toIso8601String())
        ->call('handleCollectorScan', 'HOOK-3');

    expect($test->get('handled'))->toBe(['HOOK-2', 'HOOK-3']);
});

it('keeps a one-argument handleCollectorScan(string $code) working when the queue passes the scan id and queue time', function () {
    Livewire::test(CollectorOneArgHookHost::class)
        ->call('handleCollectorScan', 'ONE-1', (string) Str::uuid(), now()->toIso8601String())
        ->assertSet('handled', ['ONE-1']);
});

class CollectorFluentAcceptHost extends Component implements HasForms
{
    use InteractsWithTestForm;

    /** @var list<string> */
    public array $accepted = [];

    /** @var list<string> */
    public array $hostHook = [];

    public function form(Schema $form): Schema
    {
        return $form
            ->schema([
                QrCollector::make('codes')
                    ->queueWhenOffline()
                    ->onItemAccepted(function (string $code): bool|array {
                        if ($code === 'REJECT') {
                            return ['passes' => false, 'message' => 'Denied by callback.'];
                        }

                        if ($code === 'TRUTHY') {
                            return ['passes' => 1];
                        }

                        $this->accepted[] = $code;

                        return true;
                    }),
            ])
            ->statePath('data');
    }

    public function handleCollectorScan(string $code): void
    {
        $this->hostHook[] = $code;
    }
}

it('prioritizes fluent onItemAccepted(), enables offline queue, and deduplicates replays', function () {
    $this->actingAs(new GenericUser(['id' => 1]));
    Event::fake([ScanReplayDeduplicated::class]);

    $test = Livewire::test(CollectorFluentAcceptHost::class);
    $collector = $test->instance()->form->getComponent(fn ($component): bool => $component instanceof QrCollector);
    $payload = $collector->getScanPayload();

    expect($payload['itemAcceptHandler'])->toBeTrue()
        ->and($payload['wireScanHandler'])->toBeFalse()
        ->and($payload['offline'])->toBe('queue')
        ->and($payload['componentKey'])->toBe($collector->getKey());

    $scanId = (string) Str::uuid();
    $freshQueuedAt = now()->toIso8601String();
    $expiredQueuedAt = now()->subDays(3)->toIso8601String();

    ScanTestHelper::acceptCollectorItem($test, 'codes', 'SKU-1', $scanId, $freshQueuedAt)
        ->assertReturned(['passes' => true, 'message' => null])
        ->assertSet('accepted', ['SKU-1'])
        ->assertSet('hostHook', []);

    // Retried scan id past max_age_minutes returns duplicate outcome without re-running callback.
    ScanTestHelper::acceptCollectorItem($test, 'codes', 'SKU-1', $scanId, $expiredQueuedAt)
        ->assertReturned(['passes' => true, 'message' => null, 'duplicate' => true])
        ->assertSet('accepted', ['SKU-1']);

    // Unseen stale scan is rejected as expired before invoking the callback.
    ScanTestHelper::acceptCollectorItem($test, 'codes', 'SKU-2', (string) Str::uuid(), $expiredQueuedAt)
        ->assertReturned(['passes' => false, 'message' => __('filament-qr-code::ui.scan_replay_expired'), 'expired' => true])
        ->assertSet('accepted', ['SKU-1']);

    // Callback rejection payload is preserved.
    ScanTestHelper::acceptCollectorItem($test, 'codes', 'REJECT')
        ->assertReturned(['passes' => false, 'message' => 'Denied by callback.'])
        ->assertSet('accepted', ['SKU-1']);

    // Non-boolean passes values are normalized to bool so the replayer never retries forever.
    ScanTestHelper::acceptCollectorItem($test, 'codes', 'TRUTHY')
        ->assertReturned(fn (array $result): bool => $result['passes'] === true && $result['message'] === null);

    Event::assertDispatched(ScanReplayDeduplicated::class, fn (ScanReplayDeduplicated $event): bool => $event->scanId === $scanId);
});
