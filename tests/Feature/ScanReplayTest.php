<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Tests\Feature;

use Filament\Forms\Components\TextInput;
use Filament\Forms\Contracts\HasForms;
use Filament\Schemas\Schema;
use Illuminate\Auth\GenericUser;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Str;
use Livewire\Component;
use Livewire\Livewire;
use Mmuqiitf\FilamentQrCode\Contracts\ScanLedger;
use Mmuqiitf\FilamentQrCode\Enums\RepeatComplete;
use Mmuqiitf\FilamentQrCode\Enums\ScanInput;
use Mmuqiitf\FilamentQrCode\Events\QrCodeScanned;
use Mmuqiitf\FilamentQrCode\Events\ScanAccepted;
use Mmuqiitf\FilamentQrCode\Events\ScanRejected;
use Mmuqiitf\FilamentQrCode\Events\ScanReplayDeduplicated;
use Mmuqiitf\FilamentQrCode\Events\ScanSequenceCompleted;
use Mmuqiitf\FilamentQrCode\Exceptions\ScanReplayInFlightException;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrHardwareScannerListener;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanner;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanSequence;
use Mmuqiitf\FilamentQrCode\Support\ScanCheckPipeline;
use Mmuqiitf\FilamentQrCode\Support\ScanReplay;
use Mmuqiitf\FilamentQrCode\Support\ScanReplayContext;
use Mmuqiitf\FilamentQrCode\Support\ScanReplayGuard;
use Mmuqiitf\FilamentQrCode\Support\ScanResult;
use Mmuqiitf\FilamentQrCode\Support\ScanStep;
use Mmuqiitf\FilamentQrCode\Tests\Fixtures\Concerns\InteractsWithTestForm;
use Mmuqiitf\FilamentQrCode\Tests\Fixtures\NoLockTestStore;
use RuntimeException;

class ScanReplayTestComponent extends Component implements HasForms
{
    use InteractsWithTestForm;

    /** @var list<string> */
    public array $scanned = [];

    /** @var list<string> */
    public array $rejected = [];

    public bool $failNext = false;

    public bool $hostInFlight = false;

    public function form(Schema $form): Schema
    {
        return $form
            ->schema([
                QrScanner::make('sku')
                    ->validateUsing(['not_in:BAD'])
                    ->onScanned(function (string $code): void {
                        if ($this->hostInFlight) {
                            throw new ScanReplayInFlightException(REPLAY_ID);
                        }

                        if ($this->failNext) {
                            $this->failNext = false;

                            throw new RuntimeException('transient');
                        }

                        $this->scanned[] = $code;
                    })
                    ->onRejected(function (string $code): void {
                        $this->rejected[] = $code;
                    }),
                TextInput::make('note'),
            ])
            ->statePath('data');
    }
}

class OtherPanelUser extends GenericUser {}

class ReplayRecordScanner extends QrScanner
{
    protected function acceptScan(ScanResult $result): void
    {
        parent::acceptScan($result);

        $livewire = $this->getLivewire();

        if (! $livewire instanceof ReplayRecordComponent) {
            return;
        }

        $livewire->seenSources[] = $result->source?->value;
        $livewire->seenLabels[] = is_object($result->record) ? ($result->record->label ?? null) : null;
    }
}

class ReplayRecordComponent extends Component implements HasForms
{
    use InteractsWithTestForm;

    /** @var list<?string> */
    public array $seenSources = [];

    /** @var list<mixed> */
    public array $seenLabels = [];

    public function form(Schema $form): Schema
    {
        return $form
            ->schema([
                ReplayRecordScanner::make('sku')
                    ->lookupUsing(fn (): object => (object) ['label' => 'Widget']),
            ])
            ->statePath('data');
    }
}

class ScanReplayListenerComponent extends Component implements HasForms
{
    use InteractsWithTestForm;

    public function form(Schema $form): Schema
    {
        return $form
            ->schema([
                QrHardwareScannerListener::make()->gs1(fill: ['10' => 'batch']),
                TextInput::make('batch'),
            ])
            ->statePath('data');
    }

    public function listenerKey(): string
    {
        return $this->form->getComponent(fn ($component): bool => $component instanceof QrHardwareScannerListener)->getKey();
    }
}

const REPLAY_ID = '0b1d2c3e-4f50-4a61-8b72-93a4b5c6d7e8';

beforeEach(function (): void {
    $this->actingAs(new GenericUser(['id' => 1]));
});

/** @param array<string, mixed> $extra */
function replayScan(mixed $test, string $code, array $extra = []): mixed
{
    return $test->call('callSchemaComponentMethod', $test->instance()->keyOf('sku'), 'handleScan', [
        'code' => $code,
        'source' => 'hardware',
        ...$extra,
    ]);
}

it('applies a repeated scan id once: side effects run once, state and payload still converge', function (): void {
    Event::fake([ScanAccepted::class, QrCodeScanned::class, ScanReplayDeduplicated::class]);
    $test = Livewire::test(ScanReplayTestComponent::class);

    replayScan($test, 'SKU-1', ['scanId' => REPLAY_ID])
        ->assertSet('data.sku', 'SKU-1')
        ->assertSet('scanned', ['SKU-1'])
        ->assertReturned(fn (array $result): bool => $result['passes'] === true && ! isset($result['duplicate']));

    // The response was lost, so the client snapshot never saw the state write.
    $test->set('data.sku', null);

    replayScan($test, 'SKU-1', ['scanId' => REPLAY_ID])
        ->assertSet('data.sku', 'SKU-1')
        ->assertSet('scanned', ['SKU-1'])
        ->assertReturned(fn (array $result): bool => $result['passes'] === true
            && $result['code'] === 'SKU-1'
            && $result['duplicate'] === true);

    Event::assertDispatchedTimes(ScanAccepted::class, 1);
    Event::assertDispatchedTimes(QrCodeScanned::class, 1);
    Event::assertDispatched(ScanReplayDeduplicated::class, fn (ScanReplayDeduplicated $event): bool => $event->scanId === REPLAY_ID
        && $event->outcome['passes'] === true
        && $event->field === 'sku');
});

it('remembers a rejection too and does not run onRejected twice', function (): void {
    Event::fake([ScanRejected::class]);
    $test = Livewire::test(ScanReplayTestComponent::class);

    replayScan($test, 'BAD', ['scanId' => REPLAY_ID])->assertReturned(fn (array $result): bool => $result['passes'] === false);
    replayScan($test, 'BAD', ['scanId' => REPLAY_ID])
        ->assertSet('rejected', ['BAD'])
        ->assertReturned(fn (array $result): bool => $result['passes'] === false && $result['duplicate'] === true);

    Event::assertDispatchedTimes(ScanRejected::class, 1);
});

it('puts the replay context on events and the audit context, and flags queued scans as replayed', function (): void {
    Event::fake([ScanAccepted::class, QrCodeScanned::class]);
    $queuedAt = now()->subMinutes(30)->toIso8601ZuluString();

    replayScan(Livewire::test(ScanReplayTestComponent::class), 'SKU-9', ['scanId' => REPLAY_ID, 'queuedAt' => $queuedAt]);

    Event::assertDispatched(ScanAccepted::class, fn (ScanAccepted $event): bool => $event->replay?->scanId === REPLAY_ID
        && $event->replay->replayed()
        && $event->replay->queuedAt === $queuedAt);
    Event::assertDispatched(QrCodeScanned::class, fn (QrCodeScanned $event): bool => $event->context['scan_id'] === REPLAY_ID
        && $event->context['replayed'] === true
        && $event->context['queued_at'] === $queuedAt);
});

it('treats a missing or malformed scan id as an ordinary scan', function (): void {
    Event::fake([ScanAccepted::class]);
    $test = Livewire::test(ScanReplayTestComponent::class);

    replayScan($test, 'SKU-1');
    replayScan($test, 'SKU-1', ['scanId' => 'not-a-uuid']);
    replayScan($test, 'SKU-1', ['scanId' => 'not-a-uuid']);

    $test->assertSet('scanned', ['SKU-1', 'SKU-1', 'SKU-1']);
    Event::assertDispatched(ScanAccepted::class, fn (ScanAccepted $event): bool => $event->replay === null);
});

it('keeps ids apart per signed-in user', function (): void {
    $test = Livewire::test(ScanReplayTestComponent::class);

    $this->actingAs(new GenericUser(['id' => 1]));
    replayScan($test, 'SKU-1', ['scanId' => REPLAY_ID]);

    $this->actingAs(new GenericUser(['id' => 2]));
    replayScan($test, 'SKU-1', ['scanId' => REPLAY_ID])
        ->assertReturned(fn (array $result): bool => ! isset($result['duplicate']));

    $test->assertSet('scanned', ['SKU-1', 'SKU-1']);
});

it('rejects a scan queued longer ago than the replay window without recording it', function (): void {
    config(['qr-code.scan.queue.ledger.max_age_minutes' => 60]);
    $test = Livewire::test(ScanReplayTestComponent::class);

    replayScan($test, 'SKU-1', ['scanId' => REPLAY_ID, 'queuedAt' => now()->subMinutes(90)->toIso8601ZuluString()])
        ->assertSet('data.sku', null)
        ->assertSet('scanned', [])
        ->assertReturned(fn (array $result): bool => $result['passes'] === false
            && $result['message'] === __('filament-qr-code::ui.scan_replay_expired'));

    // The id was not consumed: a fresh attempt with the same id is processed.
    replayScan($test, 'SKU-1', ['scanId' => REPLAY_ID, 'queuedAt' => now()->subMinutes(5)->toIso8601ZuluString()])
        ->assertSet('scanned', ['SKU-1']);
});

it('does not remember a scan that failed with an exception, so a retry can succeed', function (): void {
    $test = Livewire::test(ScanReplayTestComponent::class)->set('failNext', true);

    replayScan($test, 'SKU-1', ['scanId' => REPLAY_ID])
        ->assertReturned(fn (array $result): bool => $result['passes'] === false
            && $result['message'] === __('filament-qr-code::ui.scan_failed'));

    replayScan($test, 'SKU-1', ['scanId' => REPLAY_ID])
        ->assertSet('scanned', ['SKU-1'])
        ->assertReturned(fn (array $result): bool => $result['passes'] === true && ! isset($result['duplicate']));
});

it('answers in_flight while another request holds the id and skips the handler', function (): void {
    $test = Livewire::test(ScanReplayTestComponent::class);
    $guard = app(ScanReplayGuard::class);
    $scope = $guard->scope(ScanReplayTestComponent::class, 'data.sku');

    // Another request has claimed this id and has not finished.
    app(ScanLedger::class)->claim($guard->key($scope, REPLAY_ID));

    replayScan($test, 'SKU-1', ['scanId' => REPLAY_ID])
        ->assertSet('scanned', [])
        ->assertReturned(fn (array $result): bool => $result['in_flight'] === true && $result['passes'] === false);
});

it('runs a host callback once per scan id and releases the id when it throws', function (): void {
    $runs = 0;

    expect(ScanReplay::once(REPLAY_ID, function () use (&$runs): void {
        $runs++;
    }))->toBeTrue()
        ->and(ScanReplay::once(REPLAY_ID, function () use (&$runs): void {
            $runs++;
        }))->toBeFalse()
        ->and(ScanReplay::once(null, function () use (&$runs): void {
            $runs++;
        }))->toBeTrue()
        ->and($runs)->toBe(2);

    $other = '11111111-2222-4333-8444-555555555555';

    expect(fn () => ScanReplay::once($other, fn () => throw new RuntimeException('boom')))->toThrow(RuntimeException::class)
        ->and(ScanReplay::once($other, fn () => null))->toBeTrue();
});

it('does not wipe the current field when a never-applied scan is past the replay window', function (): void {
    Event::fake([ScanRejected::class]);
    config(['qr-code.scan.queue.ledger.max_age_minutes' => 60]);
    $test = Livewire::test(ScanReplayTestComponent::class)->set('data.sku', 'CURRENT');

    replayScan($test, 'SKU-OLD', ['scanId' => REPLAY_ID, 'queuedAt' => now()->subMinutes(90)->toIso8601ZuluString()])
        ->assertSet('data.sku', 'CURRENT')
        ->assertSet('scanned', [])
        ->assertSet('rejected', [])
        ->assertReturned(fn (array $result): bool => $result['passes'] === false
            && $result['message'] === __('filament-qr-code::ui.scan_replay_expired')
            && ! isset($result['duplicate']));

    Event::assertNotDispatched(ScanRejected::class);
});

it('returns the recorded outcome when a processed scan id is retried after the replay window', function (): void {
    Event::fake([ScanRejected::class, ScanReplayDeduplicated::class]);
    config(['qr-code.scan.queue.ledger.max_age_minutes' => 60]);
    $queuedAt = now()->subMinutes(30)->toIso8601ZuluString();
    $test = Livewire::test(ScanReplayTestComponent::class);

    replayScan($test, 'SKU-1', ['scanId' => REPLAY_ID, 'queuedAt' => $queuedAt])
        ->assertSet('scanned', ['SKU-1']);

    $test->set('data.sku', 'NEWER');
    Carbon::setTestNow(now()->addHours(3));

    try {
        replayScan($test, 'SKU-1', ['scanId' => REPLAY_ID, 'queuedAt' => $queuedAt])
            ->assertSet('data.sku', 'SKU-1')
            ->assertSet('scanned', ['SKU-1'])
            ->assertSet('rejected', [])
            ->assertReturned(fn (array $result): bool => $result['passes'] === true && $result['duplicate'] === true);
    } finally {
        Carbon::setTestNow();
    }

    Event::assertNotDispatched(ScanRejected::class);
    Event::assertDispatched(ScanReplayDeduplicated::class);
});

it('refills a listener when a processed GS1 burst is retried after the replay window', function (): void {
    config(['qr-code.scan.queue.ledger.max_age_minutes' => 60]);
    $queuedAt = now()->subMinutes(30)->toIso8601ZuluString();
    $test = Livewire::test(ScanReplayListenerComponent::class);
    $payload = [
        'code' => '(10)LOT-7',
        'scanId' => REPLAY_ID,
        'queuedAt' => $queuedAt,
    ];

    $test->call('callSchemaComponentMethod', $test->instance()->listenerKey(), 'handleGs1Scan', $payload)
        ->assertSet('data.batch', 'LOT-7');

    $test->set('data.batch', 'OTHER');
    Carbon::setTestNow(now()->addHours(3));

    try {
        $test->call('callSchemaComponentMethod', $test->instance()->listenerKey(), 'handleGs1Scan', $payload)
            ->assertSet('data.batch', 'LOT-7')
            ->assertReturned(fn (array $result): bool => $result['passes'] === true && $result['duplicate'] === true);
    } finally {
        Carbon::setTestNow();
    }
});

it('restores the recorded source and looked-up record when a duplicate is reapplied', function (): void {
    $test = Livewire::test(ReplayRecordComponent::class);

    replayScan($test, 'SKU-1', ['scanId' => REPLAY_ID, 'source' => ScanInput::Hardware->value])
        ->assertSet('seenSources', [ScanInput::Hardware->value])
        ->assertSet('seenLabels', ['Widget']);

    $test->set('seenSources', [])->set('seenLabels', []);

    replayScan($test, 'SKU-1', ['scanId' => REPLAY_ID, 'source' => ScanInput::Camera->value])
        ->assertSet('seenSources', [ScanInput::Hardware->value])
        ->assertSet('seenLabels', ['Widget'])
        ->assertReturned(fn (array $result): bool => ($result['duplicate'] ?? false) === true
            && $result['source'] === ScanInput::Hardware->value);
});

it('keeps a claim when the request that first held it finishes after the lock expired', function (): void {
    config(['qr-code.scan.queue.ledger.lock_seconds' => 1]);
    $first = app(ScanLedger::class);
    $second = app(ScanLedger::class);

    expect($first->claim('scan-key'))->toBeTrue();

    Carbon::setTestNow(now()->addSeconds(2));

    try {
        expect($second->claim('scan-key'))->toBeTrue();

        $first->release('scan-key');
        $first->complete('scan-key', ['passes' => true]);

        expect($second->claim('scan-key'))->toBeFalse();
    } finally {
        Carbon::setTestNow();
    }
});

it('holds a scan id long enough for a slow handler to finish', function (): void {
    $ledger = app(ScanLedger::class);

    expect($ledger->claim('slow-scan'))->toBeTrue();

    Carbon::setTestNow(now()->addSeconds(30));

    try {
        expect(app(ScanLedger::class)->claim('slow-scan'))->toBeFalse();
    } finally {
        Carbon::setTestNow();
    }
});

it('does not treat an in-flight host callback as already done', function (): void {
    $guard = app(ScanReplayGuard::class);
    $key = $guard->key($guard->scope('host', 'stock-movement'), REPLAY_ID);
    $runs = 0;

    app(ScanLedger::class)->claim($key);

    expect(fn () => ScanReplay::once(REPLAY_ID, function () use (&$runs): void {
        $runs++;
    }, 'stock-movement'))->toThrow(ScanReplayInFlightException::class)
        ->and($runs)->toBe(0);
});

it('does not run a host callback when the scan id was finished by the time the claim landed', function (): void {
    $runs = 0;
    $ledger = new class implements ScanLedger
    {
        public int $reads = 0;

        public bool $released = false;

        public function claim(string $key): bool
        {
            return true;
        }

        public function outcome(string $key): ?array
        {
            $this->reads++;

            return $this->reads < 2 ? null : ['once' => true];
        }

        public function complete(string $key, array $outcome): void {}

        public function release(string $key): void
        {
            $this->released = true;
        }
    };
    app()->instance(ScanLedger::class, $ledger);

    expect(ScanReplay::once(REPLAY_ID, function () use (&$runs): void {
        $runs++;
    }))->toBeFalse()
        ->and($runs)->toBe(0)
        ->and($ledger->released)->toBeTrue();
});

it('does not treat the same numeric id on another user model as the same person', function (): void {
    $test = Livewire::test(ScanReplayTestComponent::class);

    $this->actingAs(new GenericUser(['id' => 7]));
    replayScan($test, 'SKU-1', ['scanId' => REPLAY_ID]);

    $this->actingAs(new OtherPanelUser(['id' => 7]));
    replayScan($test, 'SKU-1', ['scanId' => REPLAY_ID])
        ->assertReturned(fn (array $result): bool => ! isset($result['duplicate']));

    $test->assertSet('scanned', ['SKU-1', 'SKU-1']);
});

it('does not share scan ids across anonymous requests that have no session', function (): void {
    auth()->forgetGuards();
    $slot = 'data.sku';

    app()->instance('request', Request::create('/one'));
    $first = app(ScanReplayGuard::class)->scope(ScanReplayTestComponent::class, $slot);

    app()->instance('request', Request::create('/two'));
    $second = app(ScanReplayGuard::class)->scope(ScanReplayTestComponent::class, $slot);

    expect($first)->not->toBe($second);
});

it('dedupes a listener GS1 burst by scan id but still refills the mapped fields', function (): void {
    Event::fake([QrCodeScanned::class]);
    $test = Livewire::test(ScanReplayListenerComponent::class);
    $call = fn (): mixed => $test->call('callSchemaComponentMethod', $test->instance()->listenerKey(), 'handleGs1Scan', [
        'code' => '(10)LOT-7',
        'scanId' => REPLAY_ID,
    ]);

    $call()->assertSet('data.batch', 'LOT-7');
    $test->set('data.batch', null);

    $call()
        ->assertSet('data.batch', 'LOT-7')
        ->assertReturned(fn (array $result): bool => $result['passes'] === true && $result['duplicate'] === true);

    Event::assertDispatchedTimes(QrCodeScanned::class, 1);
});

it('answers in_flight, not a rejection, when the host side effect is still running elsewhere', function (): void {
    Event::fake([ScanRejected::class, ScanAccepted::class]);
    $test = Livewire::test(ScanReplayTestComponent::class)->set('data.sku', 'BEFORE')->set('hostInFlight', true);

    replayScan($test, 'SKU-1', ['scanId' => REPLAY_ID])
        ->assertSet('data.sku', 'BEFORE')
        ->assertReturned(fn (array $result): bool => $result['in_flight'] === true && $result['passes'] === false);

    Event::assertNotDispatched(ScanRejected::class);

    // Not remembered: once the other request is done, the same id is processed.
    $test->set('hostInFlight', false);
    replayScan($test, 'SKU-1', ['scanId' => REPLAY_ID])
        ->assertSet('scanned', ['SKU-1'])
        ->assertReturned(fn (array $result): bool => $result['passes'] === true && ! isset($result['duplicate']));
});

it('gives a final ledger_unavailable answer when the ledger store cannot lock, without running the scan', function (): void {
    Cache::extend('fqc-nolock', fn () => Cache::repository(new NoLockTestStore));
    config(['cache.stores.fqc-nolock' => ['driver' => 'fqc-nolock'], 'qr-code.scan.queue.ledger.store' => 'fqc-nolock']);
    $test = Livewire::test(ScanReplayTestComponent::class);

    replayScan($test, 'SKU-1', ['scanId' => REPLAY_ID])
        ->assertSet('scanned', [])
        ->assertSet('data.sku', null)
        ->assertReturned(fn (array $result): bool => $result['ledger_unavailable'] === true
            && $result['passes'] === false
            && $result['message'] === __('filament-qr-code::ui.scan_ledger_unavailable'));

    // Scans without an id never touch the ledger and keep working.
    replayScan($test, 'SKU-2')->assertSet('scanned', ['SKU-2']);
});

it('gives the listener the same ledger_unavailable answer', function (): void {
    Cache::extend('fqc-nolock', fn () => Cache::repository(new NoLockTestStore));
    config(['cache.stores.fqc-nolock' => ['driver' => 'fqc-nolock'], 'qr-code.scan.queue.ledger.store' => 'fqc-nolock']);
    $test = Livewire::test(ScanReplayListenerComponent::class);

    $test->call('callSchemaComponentMethod', $test->instance()->listenerKey(), 'handleGs1Scan', ['code' => '(10)LOT-7', 'scanId' => REPLAY_ID])
        ->assertSet('data.batch', null)
        ->assertReturned(fn (array $result): bool => $result['ledger_unavailable'] === true && $result['passes'] === false);
});

it('gives each signed-in user an opaque browser queue key for a component', function (): void {
    $guard = app(ScanReplayGuard::class);

    $this->actingAs(new GenericUser(['id' => 1]));
    $first = $guard->queueKey(ScanReplayTestComponent::class, 'data.sku');

    expect($guard->queueKey(ScanReplayTestComponent::class, 'data.sku'))->toBe($first)
        ->and($guard->queueKey(ScanReplayTestComponent::class, 'data.other'))->not->toBe($first)
        ->and($first)->toMatch('/^[0-9a-f]{40}$/');

    $this->actingAs(new GenericUser(['id' => 2]));

    expect($guard->queueKey(ScanReplayTestComponent::class, 'data.sku'))->not->toBe($first);
});

class ScanReplaySequenceComponent extends Component implements HasForms
{
    use InteractsWithTestForm;

    /** @var list<array{step: string, code: string, scanId: ?string}> */
    public array $acceptedSteps = [];

    /** @var list<array<string, mixed>> */
    public array $completed = [];

    public int $submissions = 0;

    public bool $hostInFlight = false;

    public function form(Schema $form): Schema
    {
        return $form
            ->schema([
                QrScanSequence::make()
                    ->statePath('receipt')
                    ->steps([
                        ScanStep::make('po')->validateUsing(['starts_with:PO-']),
                        ScanStep::make('label')->gs1(fill: ['10' => 'batch'], require: ['10']),
                    ])
                    ->queueWhenOffline()
                    ->onStepAccepted(function (string $step, string $code, ?string $scanId): void {
                        $this->acceptedSteps[] = ['step' => $step, 'code' => $code, 'scanId' => $scanId];
                    })
                    ->onCompleted(function (array $values, ?string $scanId): void {
                        if ($this->hostInFlight) {
                            throw new ScanReplayInFlightException($scanId ?? REPLAY_ID);
                        }

                        $this->completed[] = $values;
                    })
                    ->autoSubmit(),
                TextInput::make('batch'),
            ])
            ->statePath('data');
    }

    public function submit(): void
    {
        $this->submissions++;
    }
}

it('dedupes sequence step scans by scan id, attaches replay context to ScanSequenceCompleted, and refills GS1 fields', function (): void {
    Event::fake([ScanAccepted::class, ScanRejected::class, ScanReplayDeduplicated::class, ScanSequenceCompleted::class, QrCodeScanned::class]);

    $firstId = '11111111-1111-4111-8111-111111111111';
    $secondId = '22222222-2222-4222-8222-222222222222';
    $queuedAt = Carbon::now()->subMinutes(5)->utc()->toIso8601ZuluString();

    $test = Livewire::test(ScanReplaySequenceComponent::class);

    $test->call('callSchemaComponentMethod', 'form.receipt', 'handleStepScan', [
        'step' => 'po',
        'code' => 'PO-7',
        'source' => 'hardware',
        'scanId' => $firstId,
        'queuedAt' => $queuedAt,
    ])->assertReturned(fn (array $res): bool => $res['passes'] === true && $res['next_step'] === 'label');

    $test->call('callSchemaComponentMethod', 'form.receipt', 'handleStepScan', [
        'step' => 'label',
        'code' => '(10)LOT-9',
        'source' => 'camera',
        'scanId' => $secondId,
        'queuedAt' => $queuedAt,
    ])
        ->assertSet('data.batch', 'LOT-9')
        ->assertSet('submissions', 1)
        ->assertReturned(fn (array $res): bool => $res['passes'] === true && $res['completed'] === true && $res['submitted'] === true);

    // Clear state locally and replay the completing step with the same id: restores values & GS1 fill, no double submit/events.
    $test->set('data.receipt', [])->set('data.batch', null);

    $test->call('callSchemaComponentMethod', 'form.receipt', 'handleStepScan', [
        'step' => 'label',
        'code' => '(10)LOT-9',
        'source' => 'camera',
        'scanId' => $secondId,
        'queuedAt' => $queuedAt,
    ])
        ->assertSet('data.receipt', ['po' => 'PO-7', 'label' => '(10)LOT-9'])
        ->assertSet('data.batch', 'LOT-9')
        ->assertSet('submissions', 1)
        ->assertReturned(fn (array $res): bool => $res['passes'] === true && ($res['duplicate'] ?? false) === true && $res['submitted'] === true);

    $test->assertSet('acceptedSteps', [
        ['step' => 'po', 'code' => 'PO-7', 'scanId' => $firstId],
        ['step' => 'label', 'code' => '(10)LOT-9', 'scanId' => $secondId],
    ])->assertSet('completed', [
        ['po' => 'PO-7', 'label' => '(10)LOT-9'],
    ]);

    Event::assertDispatchedTimes(ScanAccepted::class, 2);
    Event::assertDispatchedTimes(QrCodeScanned::class, 2);
    Event::assertDispatchedTimes(ScanSequenceCompleted::class, 1);
    Event::assertDispatched(ScanSequenceCompleted::class, fn (ScanSequenceCompleted $event): bool => $event->replay instanceof ScanReplayContext
        && $event->replay->scanId === $secondId
        && $event->replay->replayed() === true);
    Event::assertDispatchedTimes(ScanReplayDeduplicated::class, 1);
});

it('rejects stale queued sequence scans without changing state and answers in_flight or ledger_unavailable cleanly', function (): void {
    config(['qr-code.scan.queue.ledger.max_age_minutes' => 10]);
    $staleAt = Carbon::now()->subMinutes(15)->utc()->toIso8601ZuluString();

    $test = Livewire::test(ScanReplaySequenceComponent::class);

    $test->call('callSchemaComponentMethod', 'form.receipt', 'handleStepScan', [
        'step' => 'po',
        'code' => 'PO-1',
        'source' => 'hardware',
        'scanId' => REPLAY_ID,
        'queuedAt' => $staleAt,
    ])
        ->assertSet('data.receipt', [])
        ->assertReturned(fn (array $res): bool => $res['passes'] === false && $res['message'] === __('filament-qr-code::ui.scan_replay_expired'));

    // In-flight completion rollback + retry recovery.
    $test->call('callSchemaComponentMethod', 'form.receipt', 'handleStepScan', [
        'step' => 'po',
        'code' => 'PO-1',
        'source' => 'hardware',
    ]);
    $test->set('hostInFlight', true);

    $inFlightId = '33333333-3333-4333-8333-333333333333';
    $test->call('callSchemaComponentMethod', 'form.receipt', 'handleStepScan', [
        'step' => 'label',
        'code' => '(10)LOT-2',
        'source' => 'hardware',
        'scanId' => $inFlightId,
    ])
        ->assertSet('data.receipt', ['po' => 'PO-1'])
        ->assertSet('submissions', 0)
        ->assertReturned(fn (array $res): bool => ($res['in_flight'] ?? false) === true && $res['passes'] === false);

    $test->set('hostInFlight', false);
    $test->call('callSchemaComponentMethod', 'form.receipt', 'handleStepScan', [
        'step' => 'label',
        'code' => '(10)LOT-2',
        'source' => 'hardware',
        'scanId' => $inFlightId,
    ])
        ->assertSet('submissions', 1)
        ->assertReturned(fn (array $res): bool => $res['passes'] === true && $res['completed'] === true && ! isset($res['duplicate']));

    // No-lock ledger store reports ledger_unavailable on sequence scans with an id.
    Cache::extend('fqc-nolock-seq', fn () => Cache::repository(new NoLockTestStore));
    config(['cache.stores.fqc-nolock-seq' => ['driver' => 'fqc-nolock-seq'], 'qr-code.scan.queue.ledger.store' => 'fqc-nolock-seq']);

    $test->call('callSchemaComponentMethod', 'form.receipt', 'handleStepScan', [
        'step' => 'po',
        'code' => 'PO-9',
        'source' => 'hardware',
        'scanId' => '44444444-4444-4444-8444-444444444444',
    ])->assertReturned(fn (array $res): bool => ($res['ledger_unavailable'] ?? false) === true
        && $res['passes'] === false
        && $res['message'] === __('filament-qr-code::ui.scan_ledger_unavailable'));
});

it('dedupes completeQueuedSequence by scan id', function (): void {
    $test = Livewire::test(ScanReplaySequenceComponent::class);
    $test->call('callSchemaComponentMethod', 'form.receipt', 'handleStepScan', [
        'step' => 'po',
        'code' => 'PO-5',
        'source' => 'hardware',
    ]);
    $test->call('callSchemaComponentMethod', 'form.receipt', 'handleStepScan', [
        'step' => 'label',
        'code' => '(10)LOT-5',
        'source' => 'hardware',
        'deferCompletion' => true,
    ])
        ->assertSet('submissions', 0)
        ->assertReturned(fn (array $res): bool => ($res['deferred_completion'] ?? false) === true && $res['completed'] === false);

    $completeId = '55555555-5555-4555-8555-555555555555';
    $test->call('callSchemaComponentMethod', 'form.receipt', 'completeQueuedSequence', [
        'scanId' => $completeId,
    ])
        ->assertSet('submissions', 1)
        ->assertReturned(fn (array $res): bool => $res['completed'] === true && $res['submitted'] === true);

    $test->call('callSchemaComponentMethod', 'form.receipt', 'completeQueuedSequence', [
        'scanId' => $completeId,
    ])
        ->assertSet('submissions', 1)
        ->assertReturned(fn (array $res): bool => ($res['duplicate'] ?? false) === true && $res['submitted'] === true);
});

class ScanReplayCollectorHookHost extends Component
{
    /** @var list<string> */
    public array $handled = [];

    public int $sideEffects = 0;

    public bool $throwInFlight = false;

    public function handleCollectorScan(string $code, ?string $scanId = null): void
    {
        if ($this->throwInFlight) {
            throw new ScanReplayInFlightException((string) $scanId);
        }

        $this->handled[] = $code;
        ScanReplay::once($scanId, function (): void {
            $this->sideEffects++;
        }, scope: 'collector-test');
    }

    public function render(): string
    {
        return '<div></div>';
    }
}

class ScanReplayFalseCollectorHookHost extends Component
{
    public function handleCollectorScan(string $code): bool
    {
        return false;
    }

    public function render(): string
    {
        return '<div></div>';
    }
}

it('dedupes collector handleCollectorScan calls in ScanLedger across ScanReplay::once and stale retries', function (): void {
    $this->actingAs(new GenericUser(['id' => 1]));
    Event::fake([ScanReplayDeduplicated::class]);

    $host = Livewire::test(ScanReplayCollectorHookHost::class);
    $scanId = '66666666-6666-4666-8666-666666666666';
    $staleId = '77777777-7777-4777-8777-777777777777';

    // Unseen stale scan rejects before reaching hook and releases claim.
    $host->call('handleCollectorScan', 'OLD-1', $staleId, now()->subDays(3)->toIso8601String())
        ->assertSet('handled', [])
        ->assertSet('sideEffects', 0)
        ->assertReturned(['passes' => false, 'expired' => true, 'message' => __('filament-qr-code::ui.scan_replay_expired')]);

    // First real call invokes hook and ScanReplay::once() once.
    $host->call('handleCollectorScan', 'COL-1', $scanId, now()->toIso8601String())
        ->assertSet('handled', ['COL-1'])
        ->assertSet('sideEffects', 1)
        ->assertReturned(['passes' => true]);

    // Late retry past max_age_minutes hits ScanLedger and skips hook + sideEffects.
    $host->call('handleCollectorScan', 'COL-1', $scanId, now()->subDays(3)->toIso8601String())
        ->assertSet('handled', ['COL-1'])
        ->assertSet('sideEffects', 1)
        ->assertReturned(['passes' => true, 'duplicate' => true]);

    Event::assertDispatched(ScanReplayDeduplicated::class, fn (ScanReplayDeduplicated $event): bool => $event->scanId === $scanId
        && $event->field === 'collector-hook'
        && $event->outcome === ['passes' => true]);
});

class ScanReplayRepeatSequenceComponent extends Component implements HasForms
{
    use InteractsWithTestForm;

    /** @var array<string, mixed>|null */
    public ?array $data = [];

    public int $submissions = 0;

    public function mount(): void
    {
        $this->form->fill();
    }

    public function form(Schema $schema): Schema
    {
        return $schema
            ->components([
                QrScanSequence::make()
                    ->statePath('receipt')
                    ->steps([
                        ScanStep::make('labels')
                            ->repeat(2)
                            ->onRepeatComplete(RepeatComplete::Wait)
                            ->finishWith('DONE')
                            ->gs1(fill: ['10' => 'batch'], require: ['10']),
                    ])
                    ->queueWhenOffline()
                    ->autoSubmit(),
                TextInput::make('batch'),
            ])
            ->statePath('data');
    }

    public function submit(): void
    {
        $this->submissions++;
    }
}

it('dedupes finishStep and finishWith replays on a GS1 repeat step without parsing the finish code as GS1', function (): void {
    Event::fake([ScanReplayDeduplicated::class, ScanSequenceCompleted::class]);

    $test = Livewire::test(ScanReplayRepeatSequenceComponent::class);

    foreach (['(10)LOT-1', '(10)LOT-2'] as $code) {
        $test->call('callSchemaComponentMethod', 'form.receipt', 'handleStepScan', [
            'step' => 'labels',
            'code' => $code,
            'source' => 'hardware',
        ])->assertReturned(fn (array $res): bool => $res['passes'] === true && $res['completed'] === false);
    }

    $finishScanId = '88888888-8888-4888-8888-888888888888';
    $test->call('callSchemaComponentMethod', 'form.receipt', 'handleStepScan', [
        'step' => 'labels',
        'code' => 'DONE',
        'source' => 'hardware',
        'scanId' => $finishScanId,
    ])
        ->assertSet('submissions', 1)
        ->assertReturned(fn (array $res): bool => $res['passes'] === true && $res['finished'] === true && $res['completed'] === true);

    // Duplicate replay of finishWith('DONE') restores values without failing GS1 parsing or double-submitting.
    $test->set('data.receipt', []);
    $test->call('callSchemaComponentMethod', 'form.receipt', 'handleStepScan', [
        'step' => 'labels',
        'code' => 'DONE',
        'source' => 'hardware',
        'scanId' => $finishScanId,
    ])
        ->assertSet('data.receipt', ['labels' => ['(10)LOT-1', '(10)LOT-2']])
        ->assertSet('submissions', 1)
        ->assertReturned(fn (array $res): bool => ($res['duplicate'] ?? false) === true && $res['finished'] === true);

    // Direct finishStep also dedupes by scanId.
    $buttonTest = Livewire::test(ScanReplayRepeatSequenceComponent::class);
    foreach (['(10)LOT-3', '(10)LOT-4'] as $code) {
        $buttonTest->call('callSchemaComponentMethod', 'form.receipt', 'handleStepScan', [
            'step' => 'labels',
            'code' => $code,
            'source' => 'hardware',
        ]);
    }

    $buttonScanId = '99999999-9999-4999-8999-999999999999';
    $buttonTest->call('callSchemaComponentMethod', 'form.receipt', 'finishStep', [
        'step' => 'labels',
        'scanId' => $buttonScanId,
    ])
        ->assertSet('submissions', 1)
        ->assertReturned(fn (array $res): bool => $res['passes'] === true && $res['finished'] === true && $res['completed'] === true);

    $buttonTest->call('callSchemaComponentMethod', 'form.receipt', 'finishStep', [
        'step' => 'labels',
        'scanId' => $buttonScanId,
    ])
        ->assertSet('submissions', 1)
        ->assertReturned(fn (array $res): bool => ($res['duplicate'] ?? false) === true && $res['finished'] === true);
});

it('rejects scan ids with a trailing newline', function (): void {
    expect(ScanReplayContext::fromClient("12345678-1234-1234-1234-1234567890ab\n"))->toBeNull()
        ->and(ScanReplayContext::fromClient('12345678-1234-1234-1234-1234567890ab'))->toBeInstanceOf(ScanReplayContext::class);
});

it('rethrows ScanReplayInFlightException from ScanCheckPipeline instead of caching a failure', function (): void {
    $pipeline = new ScanCheckPipeline(
        closures: [fn () => throw new ScanReplayInFlightException('12345678-1234-1234-1234-1234567890ab')],
    );

    expect(fn () => $pipeline->run('SKU-1', ScanInput::Hardware, fn ($c) => $c(), 'SKU'))
        ->toThrow(ScanReplayInFlightException::class);
});

it('treats a false return from handleCollectorScan as rejected', function (): void {
    $this->actingAs(new GenericUser(['id' => 1]));

    $test = Livewire::test(ScanReplayFalseCollectorHookHost::class)
        ->call('handleCollectorScan', 'BAD-1', (string) Str::uuid());

    expect($test->effects['returns'][0] ?? null)
        ->toMatchArray(['passes' => false]);
});
