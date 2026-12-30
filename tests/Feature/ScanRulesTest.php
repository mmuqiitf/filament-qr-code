<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Tests\Feature;

use Filament\Forms\Components\Toggle;
use Filament\Forms\Contracts\HasForms;
use Filament\Forms\Form;
use Filament\Schemas\Components\Utilities\Get;
use Filament\Schemas\Schema;
use Livewire\Component;
use Livewire\Livewire;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrCollector;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanner;
use Mmuqiitf\FilamentQrCode\Tests\Fixtures\Concerns\InteractsWithTestForm;
use Mmuqiitf\FilamentQrCode\Validation\CollectorQuantity;

class ScanRulesLivewireComponent extends Component implements HasForms
{
    use InteractsWithTestForm;

    /**
     * @var array<string, mixed>|null
     */
    public function form(Form|Schema $form): Form|Schema
    {
        return $form
            ->schema([
                QrScanner::make('sku')
                    ->scanRules(['min:3'])
                    ->rejectWhen(
                        fn ($state) => str_starts_with((string) $state, 'BAD'),
                        'Bad code rejected.',
                    ),
                QrCollector::make('codes')->distinctItems(),
            ])
            ->statePath('data');
    }

    public function render(): string
    {
        return <<<'BLADE'
        <div>{{ $this->form }}</div>
        BLADE;
    }
}

class RejectWhenOrderLivewireComponent extends Component implements HasForms
{
    use InteractsWithTestForm;

    /**
     * @var array<string, mixed>|null
     */
    /**
     * @var list<mixed>
     */
    public array $seen = [];

    public function form(Form|Schema $form): Form|Schema
    {
        return $form
            ->schema([
                QrScanner::make('sku')
                    ->afterStateUpdated(function (mixed $state, RejectWhenOrderLivewireComponent $livewire): void {
                        $livewire->seen[] = $state;
                    })
                    ->rejectWhen(
                        fn ($state) => str_starts_with((string) $state, 'BAD'),
                        'Bad code rejected.',
                    ),
            ])
            ->statePath('data');
    }

    public function render(): string
    {
        return <<<'BLADE'
        <div>{{ $this->form }}</div>
        BLADE;
    }
}

it('rejects matching live scans immediately with a browser event', function () {
    Livewire::test(ScanRulesLivewireComponent::class)
        ->set('data.sku', 'BAD-001')
        ->assertDispatched('qr-scan-rejected')
        ->assertSet('data.sku', null)
        ->set('data.sku', 'GOOD-001')
        ->assertSet('data.sku', 'GOOD-001');
});

it('validates scanned values and distinct collector items on submit', function () {
    Livewire::test(ScanRulesLivewireComponent::class)
        ->set('data.sku', 'AB')
        ->set('data.codes', ['X-1', 'X-1'])
        ->call('submit')
        ->assertHasErrors(['data.sku', 'data.codes'])
        ->set('data.sku', 'ABC-1')
        ->set('data.codes', ['X-1', 'X-2'])
        ->call('submit')
        ->assertHasNoErrors();
});

it('routes rejectWhen scans through the server check so the client never accepts them first', function () {
    expect(QrScanner::make('sku')->rejectWhen(fn () => false, 'No.')->getScanChecksScanPayload()['serverCheck'])->toBeTrue();
});

it('rejects a matching live scan in handleScan with the rejectWhen message', function () {
    $test = Livewire::test(ScanRulesLivewireComponent::class);
    $key = $test->instance()->keyOf('sku');

    $test->call('callSchemaComponentMethod', $key, 'handleScan', ['code' => 'BAD-9', 'source' => 'hardware'])
        ->assertReturned(fn (array $result): bool => $result['passes'] === false && $result['message'] === 'Bad code rejected.')
        ->assertSet('data.sku', null);

    $test->call('callSchemaComponentMethod', $key, 'handleScan', ['code' => 'GOOD-9', 'source' => 'hardware'])
        ->assertReturned(fn (array $result): bool => $result['passes'] === true)
        ->assertSet('data.sku', 'GOOD-9')
        ->assertNotDispatched('qr-scan-rejected');
});

it('clears a typed rejectWhen value before other afterStateUpdated hooks see it', function () {
    Livewire::test(RejectWhenOrderLivewireComponent::class)
        ->set('data.sku', 'BAD-001')
        ->assertSet('data.sku', null)
        ->assertSet('seen', [null])
        ->assertDispatched('qr-scan-rejected')
        ->set('data.sku', 'GOOD-001')
        ->assertSet('data.sku', 'GOOD-001')
        ->assertSet('seen', [null, 'GOOD-001']);
});

class DistinctItemsFormComponent extends Component implements HasForms
{
    use InteractsWithTestForm;

    public function form(Schema $schema): Schema
    {
        return $schema
            ->components([
                Toggle::make('strict'),
                QrCollector::make('codes')
                    ->distinctItems(fn (Get $get): bool => (bool) $get('strict')),
            ])
            ->statePath('data');
    }
}

it('evaluates the distinctItems closure against live form state', function () {
    Livewire::test(DistinctItemsFormComponent::class)
        ->set('data.codes', ['A-1', 'A-1'])
        ->set('data.strict', false)
        ->call('submit')
        ->assertHasNoErrors()
        ->set('data.strict', true)
        ->call('submit')
        ->assertHasErrors(['data.codes']);
});

it('fails DistinctCodes when items contain malformed non-scalar entries', function () {
    Livewire::test(DistinctItemsFormComponent::class)
        ->set('data.strict', true)
        ->set('data.codes', [['bad' => 1], 'A-1', 'A-1'])
        ->call('submit')
        ->assertHasErrors(['data.codes']);
});

it('rejects trailing newlines in CollectorQuantity string quantities', function () {
    $rule = new CollectorQuantity(QrCollector::make('codes')->quantity());
    $failed = false;

    $rule->validate('codes', [['code' => 'PRD-1', 'qty' => "1\n"]], function () use (&$failed): void {
        $failed = true;
    });

    expect($failed)->toBeTrue();
});
