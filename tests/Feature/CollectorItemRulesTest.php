<?php

declare(strict_types=1);

use Filament\Forms\Contracts\HasForms;
use Filament\Schemas\Schema;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Livewire\Component;
use Livewire\Livewire;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrCollector;
use Mmuqiitf\FilamentQrCode\Tests\Fixtures\Concerns\InteractsWithTestForm;

class ItemRulesFormComponent extends Component implements HasForms
{
    use InteractsWithTestForm;

    public function form(Schema $schema): Schema
    {
        return $schema
            ->components([
                QrCollector::make('codes')
                    ->itemRules(['regex:/^PRD-\d+$/']),
            ])
            ->statePath('data');
    }
}

it('passes a code when the collector has no item rules', function () {
    $collector = QrCollector::make('codes');

    expect($collector->checkCollectorItem('ANY'))->toBe(['passes' => true, 'message' => null])
        ->and($collector->getScanPayload()['hasItemRules'])->toBeFalse();
});

it('uses the latest itemRules list', function () {
    $collector = QrCollector::make('codes')
        ->itemRules(['regex:/^A/'])
        ->itemRules(fn (): array => ['regex:/^B/']);

    expect($collector->checkCollectorItem('B1')['passes'])->toBeTrue()
        ->and($collector->checkCollectorItem('A1')['passes'])->toBeFalse()
        ->and($collector->hasItemRules())->toBeTrue();
});

it('fails submit on the first collected code that breaks itemRules', function () {
    Livewire::test(ItemRulesFormComponent::class)
        ->set('data.codes', ['PRD-1', 'NOPE'])
        ->call('submit')
        ->assertHasErrors(['data.codes'])
        ->set('data.codes', ['PRD-1', 'PRD-2'])
        ->call('submit')
        ->assertHasNoErrors();
});

it('fails submit when collected items contain malformed non-scalar entries', function () {
    Livewire::test(ItemRulesFormComponent::class)
        ->set('data.codes', [['unexpected' => 'array'], 'NOPE'])
        ->call('submit')
        ->assertHasErrors(['data.codes']);
});

it('checks one code through the schema method', function () {
    $test = Livewire::test(ItemRulesFormComponent::class);
    $key = $test->instance()->form->getComponent('codes')->getKey();

    $test->call('callSchemaComponentMethod', $key, 'checkCollectorItem', ['code' => 'NOPE']);

    expect($test->effects['returns'][0])->toMatchArray(['passes' => false])
        ->and($test->effects['returns'][0]['message'])->not->toBeEmpty();

    $test->call('callSchemaComponentMethod', $key, 'checkCollectorItem', ['code' => 'PRD-4']);

    expect($test->effects['returns'][0])->toBe(['passes' => true, 'message' => null]);
});

it('takes a scan id and rejects a queued item scanned too long ago', function () {
    $collector = QrCollector::make('codes')->itemRules(['regex:/^PRD-\d+$/']);
    $scanId = (string) Str::uuid();

    expect($collector->checkCollectorItem('PRD-1', $scanId, now()->toIso8601String()))->toBe(['passes' => true, 'message' => null])
        ->and($collector->checkCollectorItem('NOPE', $scanId)['passes'])->toBeFalse()
        ->and($collector->checkCollectorItem('PRD-1', $scanId, now()->subDays(3)->toIso8601String()))
        ->toBe(['passes' => false, 'expired' => true, 'message' => __('filament-qr-code::ui.scan_replay_expired')]);
});

it('supports validateItemUsing closures across live checks, CSV import, and submit validation', function () {
    $collector = QrCollector::make('codes')
        ->normalizeWith(uppercase: true)
        ->validateItemUsing(function (string $code): bool|string {
            if ($code === 'DENY') {
                return false;
            }

            return str_starts_with($code, 'OK-') ? true : 'Must start with OK-.';
        });

    expect($collector->hasValidateItemUsing())->toBeTrue()
        ->and($collector->checkCollectorItem(' ok-1 '))->toBe(['passes' => true, 'message' => null])
        ->and($collector->checkCollectorItem('bad'))->toBe(['passes' => false, 'message' => 'Must start with OK-.'])
        ->and($collector->checkCollectorItem('deny'))->toBe(['passes' => false, 'message' => __('filament-qr-code::ui.scan_rejected')]);

    $imported = $collector->csvImport()->importCollectorCsv("ok-2\nbad-2\n");
    expect($imported['items'])->toBe(['OK-2'])
        ->and($imported['rejected'])->toHaveCount(1)
        ->and($imported['rejected'][0]['reason'])->toBe('Must start with OK-.');
});

class ValidateAndKeepInvalidFormComponent extends Component implements HasForms
{
    use InteractsWithTestForm;

    public bool $keepInvalid = true;

    public function form(Schema $schema): Schema
    {
        return $schema
            ->components([
                QrCollector::make('codes')
                    ->validateItemUsing(fn (string $code): bool|string => str_starts_with($code, 'SKU-') ? true : 'Unknown SKU.')
                    ->keepInvalid(fn (): bool => $this->keepInvalid),
            ])
            ->statePath('data');
    }
}

it('keeps invalid live scans flagged when keepInvalid() is enabled while still rejecting on submit', function () {
    $test = Livewire::test(ValidateAndKeepInvalidFormComponent::class);
    $collector = $test->instance()->form->getComponent('codes');
    $key = $collector->getKey();

    expect($collector->getScanPayload()['keepInvalid'])->toBeTrue();

    $test->call('callSchemaComponentMethod', $key, 'checkCollectorItem', ['code' => 'NOPE']);

    expect($test->effects['returns'][0])->toBe([
        'passes' => false,
        'message' => 'Unknown SKU.',
        'keep' => true,
        'code' => 'NOPE',
    ]);

    $test->set('data.codes', ['SKU-1', 'NOPE'])
        ->call('submit')
        ->assertHasErrors(['data.codes']);
});

it('catches ValidationException from validateItemUsing and still rejects invalid rows in CSV import when keepInvalid is enabled', function () {
    $called = false;

    $disabled = QrCollector::make('codes')
        ->disabled()
        ->validateItemUsing(function () use (&$called): true {
            $called = true;

            return true;
        });

    expect($disabled->checkCollectorItem('SKU-1'))->toBe([
        'passes' => false,
        'message' => __('filament-qr-code::ui.scan_rejected'),
    ])->and($called)->toBeFalse();

    $collector = QrCollector::make('codes')
        ->keepInvalid()
        ->csvImport()
        ->validateItemUsing(function (string $code): true {
            if (! str_starts_with($code, 'OK-')) {
                throw ValidationException::withMessages([
                    'code' => 'Custom bag rejection.',
                ]);
            }

            return true;
        });

    expect($collector->checkCollectorItem('BAD'))->toBe([
        'passes' => false,
        'message' => 'Custom bag rejection.',
        'keep' => true,
        'code' => 'BAD',
    ]);

    $imported = $collector->importCollectorCsv("OK-1\nBAD\n");
    expect($imported['items'])->toBe(['OK-1'])
        ->and($imported['rejected'])->toHaveCount(1)
        ->and($imported['rejected'][0]['reason'])->toBe('Custom bag rejection.');
});

class ReportAllInvalidFormComponent extends Component implements HasForms
{
    use InteractsWithTestForm;

    public bool $reportAll = false;

    public function form(Schema $schema): Schema
    {
        return $schema
            ->components([
                QrCollector::make('codes')
                    ->itemRules(['regex:/^PRD-\d+$/'])
                    ->reportAllInvalid(fn (): bool => $this->reportAll),
            ])
            ->statePath('data');
    }
}

it('reports only the first invalid code by default and joins every failure when reportAllInvalid is enabled', function () {
    $default = Livewire::test(ReportAllInvalidFormComponent::class)
        ->set('data.codes', ['BAD-1', 'PRD-2', 'BAD-2'])
        ->call('submit');

    $defaultMessage = $default->errors()->first('data.codes');
    expect($defaultMessage)->not->toBeEmpty()
        ->and($defaultMessage)->not->toContain('BAD-2');

    $reportAll = Livewire::test(ReportAllInvalidFormComponent::class)
        ->set('reportAll', true)
        ->set('data.codes', ['BAD-1', ['unexpected' => 'array'], 'PRD-2', 'BAD-2'])
        ->call('submit');

    $joinedMessage = $reportAll->errors()->first('data.codes');
    expect($joinedMessage)->toContain('BAD-1:')
        ->and($joinedMessage)->toContain(__('filament-qr-code::ui.scan_rejected'))
        ->and($joinedMessage)->toContain('BAD-2:');
});
