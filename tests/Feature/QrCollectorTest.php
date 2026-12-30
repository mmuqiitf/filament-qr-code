<?php

declare(strict_types=1);

use Filament\Forms\Concerns\InteractsWithForms;
use Filament\Forms\Contracts\HasForms;
use Filament\Schemas\Schema;
use Illuminate\Support\Str;
use Livewire\Component;
use Livewire\Livewire;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrCollector;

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
