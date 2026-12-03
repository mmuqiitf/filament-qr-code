<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Tests\Feature;

use Filament\Forms\Components\TextInput;
use Filament\Forms\Contracts\HasForms;
use Filament\Schemas\Schema;
use Illuminate\Auth\GenericUser;
use Illuminate\Support\Facades\Event;
use Livewire\Component;
use Livewire\Livewire;
use Mmuqiitf\FilamentQrCode\Contracts\ScanLedger;
use Mmuqiitf\FilamentQrCode\Events\QrCodeScanned;
use Mmuqiitf\FilamentQrCode\Events\ScanAccepted;
use Mmuqiitf\FilamentQrCode\Events\ScanRejected;
use Mmuqiitf\FilamentQrCode\Events\ScanReplayDeduplicated;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrHardwareScannerListener;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanner;
use Mmuqiitf\FilamentQrCode\Support\ScanReplay;
use Mmuqiitf\FilamentQrCode\Support\ScanReplayGuard;
use Mmuqiitf\FilamentQrCode\Tests\Fixtures\Concerns\InteractsWithTestForm;
use RuntimeException;

class ScanReplayTestComponent extends Component implements HasForms
{
    use InteractsWithTestForm;

    /** @var list<string> */
    public array $scanned = [];

    /** @var list<string> */
    public array $rejected = [];

    public bool $failNext = false;

    public function form(Schema $form): Schema
    {
        return $form
            ->schema([
                QrScanner::make('sku')
                    ->validateUsing(['not_in:BAD'])
                    ->onScanned(function (string $code): void {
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
