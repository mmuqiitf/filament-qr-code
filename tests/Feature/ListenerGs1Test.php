<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Tests\Feature;

use Filament\Forms\Components\DatePicker;
use Filament\Forms\Components\TextInput;
use Filament\Forms\Contracts\HasForms;
use Filament\Schemas\Schema;
use Illuminate\Auth\GenericUser;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Str;
use Livewire\Component;
use Livewire\Livewire;
use Mmuqiitf\FilamentQrCode\Enums\QueueSubmitGuard;
use Mmuqiitf\FilamentQrCode\Events\QrCodeScanned;
use Mmuqiitf\FilamentQrCode\Events\ScanAccepted;
use Mmuqiitf\FilamentQrCode\Events\ScanRejected;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrHardwareScannerListener;
use Mmuqiitf\FilamentQrCode\Tests\Fixtures\Concerns\InteractsWithTestForm;

class ListenerGs1TestComponent extends Component implements HasForms
{
    use InteractsWithTestForm;

    public bool $queued = false;

    public function form(Schema $form): Schema
    {
        return $form
            ->schema([
                QrHardwareScannerListener::make()
                    ->gs1(fill: ['01' => 'gtin', '17' => 'expires_at', '10' => 'batch', '3922' => 'price'], require: ['01', '17'])
                    ->queueWhenOffline($this->queued),
                TextInput::make('gtin'),
                DatePicker::make('expires_at'),
                TextInput::make('batch'),
                TextInput::make('price'),
            ])
            ->statePath('data');
    }

    public function listenerKey(): string
    {
        return $this->form->getComponent(fn ($component): bool => $component instanceof QrHardwareScannerListener)->getKey();
    }
}

function listenerGs1Scan(mixed $test, string $code): mixed
{
    return $test->call('callSchemaComponentMethod', $test->instance()->listenerKey(), 'handleGs1Scan', ['code' => $code]);
}

it('fills mapped fields from a keyboard-wedge burst with group separators', function (): void {
    Event::fake([QrCodeScanned::class]);
    $test = Livewire::test(ListenerGs1TestComponent::class);

    listenerGs1Scan($test, ']C1'."\x1D".'0109506000134352'.'17261231'.'10LOT-7'."\x1D".'3922'.'01999')
        ->assertReturned(fn (array $result): bool => $result['passes'] === true
            && $result['code'] === '(01)09506000134352(17)261231(10)LOT-7(3922)01999'
            && $result['message'] === null)
        ->assertSet('data.gtin', '09506000134352')
        ->assertSet('data.expires_at', '2026-12-31')
        ->assertSet('data.batch', 'LOT-7')
        ->assertSet('data.price', '19.99');

    Event::assertDispatched(QrCodeScanned::class, fn (QrCodeScanned $event): bool => $event->code === '(01)09506000134352(17)261231(10)LOT-7(3922)01999'
        && $event->source === 'hardware');
});

it('fills mapped fields from a Digital Link URI', function (): void {
    Event::fake([QrCodeScanned::class]);
    $test = Livewire::test(ListenerGs1TestComponent::class);
    $expected = '(01)09506000134352(10)LOT-7(17)261231(3922)01999';

    listenerGs1Scan($test, 'https://id.gs1.org/01/09506000134352/10/LOT-7?17=261231&3922=01999')
        ->assertReturned(fn (array $result): bool => $result['passes'] === true
            && $result['code'] === $expected
            && $result['message'] === null)
        ->assertSet('data.gtin', '09506000134352')
        ->assertSet('data.expires_at', '2026-12-31')
        ->assertSet('data.batch', 'LOT-7')
        ->assertSet('data.price', '19.99');

    Event::assertDispatched(QrCodeScanned::class, fn (QrCodeScanned $event): bool => $event->code === $expected
        && $event->source === 'hardware');
});

it('rejects an invalid or incomplete label without filling anything', function (string $code, string $message): void {
    $test = Livewire::test(ListenerGs1TestComponent::class);

    listenerGs1Scan($test, $code)
        ->assertReturned(fn (array $result): bool => $result['passes'] === false && $result['message'] === $message)
        ->assertSet('data.gtin', null)
        ->assertSet('data.batch', null);
})->with([
    'bad check digit' => ['0109506000134353'.'17261231', 'Invalid check digit in AI (01)'],
    'missing expiry' => ['0109506000134352'.'10LOT-7', 'Missing AI (17) USE BY or EXPIRY'],
    'plain EAN-13' => ['4006381333931', 'Plain product barcode, not a GS1 label'],
]);

it('sends the gs1 flag and a component key to the browser', function (): void {
    $test = Livewire::test(ListenerGs1TestComponent::class);
    $listener = $test->instance()->form->getComponent(fn ($component): bool => $component instanceof QrHardwareScannerListener);

    expect($listener->getComponentScanPayload())
        ->toMatchArray(['gs1' => true, 'componentKey' => $test->instance()->listenerKey()])
        ->and(QrHardwareScannerListener::make()->getComponentScanPayload()['gs1'])->toBeFalse();
});

it('sends the queue options and messages to the browser only when the listener queues', function (): void {
    $payload = function (bool $queued): array {
        $test = Livewire::test(ListenerGs1TestComponent::class)->set('queued', $queued);

        return $test->instance()->form->getComponent(fn ($component): bool => $component instanceof QrHardwareScannerListener)->getComponentScanPayload();
    };

    expect($payload(true))->toMatchArray(['offline' => 'queue'])
        ->toHaveKeys(['offlineQueue', 'queueSyncedMessage'])
        ->and($payload(true)['offlineQueue'])->toMatchArray(['maxItems' => 200, 'submitGuard' => 'block'])
        ->and($payload(false))->not->toHaveKey('offlineQueue');
});

it('applies offlineQueue() and queueSubmitGuard() limits in GS1 queue mode', function (): void {
    $test = Livewire::test(ListenerGs1TestComponent::class);
    $listener = $test->instance()->form->getComponent(fn ($component): bool => $component instanceof QrHardwareScannerListener);

    $listener->offlineQueue(maxItems: 25, ttlMinutes: 60, submitGuard: QueueSubmitGuard::Warn);

    $payload = $listener->getComponentScanPayload();

    expect($payload['offline'])->toBe('queue')
        ->and($payload['offlineQueue'])->toMatchArray([
            'maxItems' => 25,
            'ttlMinutes' => 60,
            'submitGuard' => 'warn',
        ]);

    $listener->queueSubmitGuard(fn (): QueueSubmitGuard => QueueSubmitGuard::Off);

    expect($listener->getComponentScanPayload()['offlineQueue']['submitGuard'])->toBe('off');
});

it('renders the queue status and its live region only when the listener queues', function (): void {
    Livewire::test(ListenerGs1TestComponent::class)->assertDontSeeHtml('data-qr-part="queue.failed"');

    Livewire::test(ListenerGs1TestComponent::class)->set('queued', true)
        ->assertSeeHtml('data-qr-part="queue.failed"')
        ->assertSeeHtml('data-qr-part="announcer"');
});

it('refuses a GS1 scan when gs1() is off', function (): void {
    $listener = QrHardwareScannerListener::make();

    expect($listener->isGs1())->toBeFalse();
});

it('renders an inline status line for GS1 rejections', function (): void {
    Livewire::test(ListenerGs1TestComponent::class)
        ->assertSeeHtml('data-qr-part="listener.status"');
});

class ListenerLookupTestComponent extends Component implements HasForms
{
    use InteractsWithTestForm;

    /** @var list<string> */
    public array $events = [];

    public function form(Schema $form): Schema
    {
        return $form
            ->schema([
                QrHardwareScannerListener::make()
                    ->lookupUsing(fn (string $code): ?array => $code === 'SKU-1' ? ['id' => 7, 'name' => 'Widget'] : null)
                    ->validateUsing(fn (string $code): bool|string => $code !== 'BAD' ? true : 'Blocked SKU.')
                    ->onScanned(function (string $code, array $record): void {
                        $this->events[] = "accepted:{$code}:{$record['id']}";
                    })
                    ->onRejected(function (string $code): void {
                        $this->events[] = "rejected:{$code}";
                    }),
            ])
            ->statePath('data');
    }

    public function listenerKey(): string
    {
        return $this->form->getComponent(fn ($component): bool => $component instanceof QrHardwareScannerListener)->getKey();
    }
}

it('handles headless lookup bursts in one round-trip with replay deduplication', function (): void {
    $this->actingAs(new GenericUser(['id' => 1]));
    Event::fake([QrCodeScanned::class, ScanAccepted::class, ScanRejected::class]);
    $test = Livewire::test(ListenerLookupTestComponent::class);
    $listener = $test->instance()->form->getComponent(fn ($component): bool => $component instanceof QrHardwareScannerListener);
    $key = $test->instance()->listenerKey();

    expect($listener->hasLookup())->toBeTrue()
        ->and($listener->getComponentScanPayload())->toMatchArray(['lookup' => true, 'gs1' => false, 'componentKey' => $key]);

    $scanId = (string) Str::uuid();
    $queuedAt = now()->toIso8601String();

    $test->call('callSchemaComponentMethod', $key, 'handleLookupScan', ['code' => 'SKU-1', 'scanId' => $scanId, 'queuedAt' => $queuedAt])
        ->assertReturned(fn (array $result): bool => $result['passes'] === true && $result['record_key'] === 7)
        ->assertSet('events', ['accepted:SKU-1:7']);

    // Replaying the same scanId returns duplicate: true without firing callbacks or events a second time.
    $test->call('callSchemaComponentMethod', $key, 'handleLookupScan', ['code' => 'SKU-1', 'scanId' => $scanId, 'queuedAt' => $queuedAt])
        ->assertReturned(fn (array $result): bool => $result['passes'] === true && ($result['duplicate'] ?? false) === true)
        ->assertSet('events', ['accepted:SKU-1:7']);

    $test->call('callSchemaComponentMethod', $key, 'handleLookupScan', ['code' => 'MISSING'])
        ->assertReturned(fn (array $result): bool => $result['passes'] === false)
        ->assertSet('events', ['accepted:SKU-1:7', 'rejected:MISSING']);

    $test->assertSeeHtml('data-qr-part="listener.status"');
    Event::assertDispatchedTimes(ScanAccepted::class, 1);
    Event::assertDispatchedTimes(ScanRejected::class, 1);
    Event::assertDispatchedTimes(QrCodeScanned::class, 1);
});
