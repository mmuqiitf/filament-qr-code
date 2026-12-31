<?php

declare(strict_types=1);

use Filament\Support\Facades\FilamentView;
use Illuminate\Support\Facades\Lang;
use Illuminate\Support\Js;
use Livewire\Livewire;
use Mmuqiitf\FilamentQrCode\Tests\Fixtures\ViewsRenderComponent;
use Mmuqiitf\FilamentQrCode\View\QrCodeRenderHook;

beforeEach(function (): void {
    ViewsRenderComponent::$configure = null;
});

it('marks every part with an fi-qr-* class and a data-qr-part marker', function (): void {
    $html = Livewire::test(ViewsRenderComponent::class)->html();

    foreach (['scanner', 'scanner-input', 'scanner-camera-button', 'scanner-status', 'scanner-modal', 'scanner-modal-camera',
        'scanner-modal-actions', 'sequence', 'sequence-header', 'sequence-camera', 'sequence-status', 'sequence-steps',
        'sequence-step', 'sequence-step-chip', 'sequence-step-value', 'collector', 'collector-header', 'collector-items'] as $part) {
        expect($html)->toContain('fi-qr-'.$part);
    }

    expect($html)->toContain('data-qr-part="sequence.step-chip"')
        ->and($html)->toContain('data-qr-part="sequence.sticky-pin"')
        ->and($html)->toContain('fi-qr-sr-only');
});

it('merges extraAttributes onto each root', function (): void {
    ViewsRenderComponent::$configure = fn (array $components): array => array_map(
        fn ($component) => $component->extraAttributes(['class' => 'my-extra', 'data-test' => 'x']),
        $components,
    );

    $html = Livewire::test(ViewsRenderComponent::class)->html();

    expect(substr_count($html, 'my-extra'))->toBe(3)
        ->and(substr_count($html, 'data-test="x"'))->toBe(3)
        ->and($html)->toMatch('/class="fi-qr-scanner relative rounded-lg my-extra"/');
});

it('renders hook content, scoped to the Livewire class and the field state path', function (): void {
    FilamentView::registerRenderHook(QrCodeRenderHook::SEQUENCE_STEP_HEADER, fn (): string => '<i>step-hook</i>', scopes: 'data.receipt');
    FilamentView::registerRenderHook(QrCodeRenderHook::SCANNER_START, fn (): string => '<i>scanner-hook</i>', scopes: ViewsRenderComponent::class);
    FilamentView::registerRenderHook(QrCodeRenderHook::COLLECTOR_END, fn (): string => '<i>other-scope</i>', scopes: 'data.nope');

    $html = Livewire::test(ViewsRenderComponent::class)->html();

    expect($html)->toContain('<i>step-hook</i>')
        ->and($html)->toContain('<i>scanner-hook</i>')
        ->and($html)->not->toContain('other-scope');
});

it('themes the scan UI through CSS variables with the old values as fallbacks', function (): void {
    $css = (string) file_get_contents(__DIR__.'/../../resources/css/qr-code.css');

    foreach (['--fi-qr-viewfinder-bg, #000', '--fi-qr-viewfinder-radius, 0.75rem', '--fi-qr-reticle-color, #22c55e',
        '--fi-qr-reticle-size, 220px', '--fi-qr-laser-color, #22c55e', '--fi-qr-flash-success, rgb(34 197 94)',
        '--fi-qr-flash-danger, rgb(239 68 68)'] as $declaration) {
        expect($css)->toContain('var('.$declaration.')');
    }
});

it('gives every camera viewfinder a loading and error overlay with retry', function (): void {
    $html = Livewire::test(ViewsRenderComponent::class)->html();

    // scanner modal, scan sequence and inline collector
    expect(substr_count($html, 'data-qr-part="camera.status"'))->toBe(3)
        ->and($html)->toContain('@click="retryCamera()"');

    $sequenceCamera = (string) str($html)->after('data-qr-part="sequence.camera"')->before('data-qr-part="sequence.status"');
    expect($sequenceCamera)->toContain('data-qr-part="camera.status"');
});

it('shows a paused banner with a resume button on the scan sequence', function (): void {
    $html = Livewire::test(ViewsRenderComponent::class)->html();
    $paused = (string) str($html)->after('data-qr-part="sequence.paused"')->before('</div>');

    expect($html)->toContain('data-qr-part="sequence.paused"')
        ->and($paused)->toContain('Scanning paused.')
        ->and($paused)->toContain('@click="resume()"')
        ->and($paused)->toContain('Resume scanning');
});

it('keeps wire:ignore on every camera DOM surface and exposes accessible modal attributes', function (): void {
    $pageHtml = Livewire::test(ViewsRenderComponent::class)->html();
    $collectModalHtml = view('filament-qr-code::components.qr-collector-modal', [
        'scanPayload' => [],
        'actionName' => 'collect',
    ])->render();

    $scannerModalBody = (string) str($pageHtml)->after('data-qr-part="scanner.modal"')->before('data-qr-sequence');
    $collectorTag = (string) str($pageHtml)->after('class="fi-qr-collector ')->before('>');
    $sequenceTag = (string) str($pageHtml)->after('data-qr-sequence')->before('>');

    expect(substr_count($pageHtml, 'wire:ignore'))->toBe(3)
        ->and($scannerModalBody)->toContain('wire:ignore')
        ->and($sequenceTag)->toContain('wire:ignore')
        ->and($collectorTag)->toContain('wire:ignore')
        ->and(substr_count($collectModalHtml, 'wire:ignore'))->toBe(1)
        ->and((string) str($collectModalHtml)->after('data-qr-part="collector.modal"')->before('>'))->toContain('wire:ignore')
        ->and($pageHtml)->toContain('data-field-name="sku"')
        ->and($pageHtml)->toContain('role="dialog"')
        ->and($pageHtml)->toContain('aria-modal="true"')
        ->and($pageHtml)->toContain('aria-hidden="true"');
});

it('escapes apostrophes safely inside sequence @js() attributes under fr locale', function (): void {
    $previousLocale = app()->getLocale();
    app()->setLocale('fr');
    Lang::addLines([
        'ui.queue_skip' => "Passer l'étape",
        'ui.remove_code' => "Retirer l'article",
        'ui.done' => "C'est fini",
    ], 'fr', 'filament-qr-code');

    try {
        $stepHtml = view('filament-qr-code::components.sequence.step', [
            'scanPayload' => ['offline' => 'queue'],
            'statePath' => 'data.receipt',
            'renderHookScopes' => [],
        ])->render();
        $valueHtml = view('filament-qr-code::components.sequence.step-value', [
            'scanPayload' => ['offline' => 'queue'],
        ])->render();
    } finally {
        app()->setLocale($previousLocale);
    }

    expect($stepHtml)->toContain(Js::from("Passer l'étape")->toHtml())
        ->and($valueHtml)->toContain(Js::from("Retirer l'article")->toHtml())
        ->and($valueHtml)->toContain(Js::from("C'est fini")->toHtml())
        ->and($stepHtml)->not->toContain("Passer l'étape")
        ->and($valueHtml)->not->toContain("Retirer l'article")
        ->and($valueHtml)->not->toContain("C'est fini");
});
