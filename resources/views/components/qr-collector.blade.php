@php
    $statePath = $getStatePath();
    $scanPayload = $getScanPayload();
    $extraAttributes = $getExtraAttributeBag();
    $renderHookScopes = $getRenderHookScopes();
    $hasQuantity = $hasQuantity();
    $maxItems = $getMaxItems();
    $csvImport = $isCsvImportEnabled();
    $csvExport = $isCsvExportEnabled();
@endphp

<x-dynamic-component
    :component="$getFieldWrapperView()"
    :field="$field"
>

    <div
        x-data="qrCollector({
            state: $wire.entangle('{{ $statePath }}'),
            ...@js($scanPayload)
        })"
        @if (($scanPayload['offline'] ?? null) === 'queue')
            x-bind:data-qr-queue-pending="queuedCount > 0 ? 'true' : null"
        @endif
        {{ $extraAttributes->except('class') }}
        @class(['fi-qr-collector space-y-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4', $extraAttributes->get('class')])
        wire:ignore
    >
        {{ \Filament\Support\Facades\FilamentView::renderHook(\Mmuqiitf\FilamentQrCode\View\QrCodeRenderHook::COLLECTOR_START, scopes: $renderHookScopes) }}
        @include('filament-qr-code::components.offline-banner')
        @include('filament-qr-code::components.collector.header')
        @if (($scanPayload['offline'] ?? null) === 'queue')
            @include('filament-qr-code::components.offline-queue-status')
        @endif
        @include('filament-qr-code::components.rejection-reasons')
        @include('filament-qr-code::components.announcer')

        <div class="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
            @include('filament-qr-code::components.collector.camera')

            @include('filament-qr-code::components.collector.items')
        </div>
        {{ \Filament\Support\Facades\FilamentView::renderHook(\Mmuqiitf\FilamentQrCode\View\QrCodeRenderHook::COLLECTOR_END, scopes: $renderHookScopes) }}
    </div>
</x-dynamic-component>
