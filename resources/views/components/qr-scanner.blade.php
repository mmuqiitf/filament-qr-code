@php
    $statePath = $getStatePath();
    $id = $getId();
    $isDisabled = $isDisabled();
    $allowUpload = $isUploadAllowed();
    $placeholder = $getPlaceholder();
    $scanPayload = $getScanPayload();
    $extraAttributes = $getExtraAttributeBag();
    $renderHookScopes = $getRenderHookScopes();
@endphp

<x-dynamic-component
    :component="$getFieldWrapperView()"
    :field="$field"
>
    <div
        x-data="qrScanner({ state: $wire.entangle('{{ $statePath }}') })"
        data-field-name="{{ $getName() }}"
        data-qr-scanner
        data-qr-options="{{ json_encode($scanPayload, JSON_THROW_ON_ERROR) }}"
        {{ $extraAttributes->except('class') }}
        @class(['fi-qr-scanner relative rounded-lg', $extraAttributes->get('class')])
    >
        {{ \Filament\Support\Facades\FilamentView::renderHook(\Mmuqiitf\FilamentQrCode\View\QrCodeRenderHook::SCANNER_START, scopes: $renderHookScopes) }}
        <div class="flex rounded-lg shadow-sm">
            @include('filament-qr-code::components.scanner.input')

            @include('filament-qr-code::components.scanner.camera-button')
        </div>

        @include('filament-qr-code::components.offline-banner')
        {{-- queueWhenOffline(): scans held in the browser, waiting for the server --}}
        <span
            data-qr-part="offline.queue-count"
            x-show="queuedCount > 0"
            x-cloak
            x-text="queuedCount"
            class="fi-qr-offline-queue-count mt-1 inline-flex min-w-6 justify-center rounded-full bg-warning-100 px-2 py-0.5 text-xs font-semibold text-warning-800 dark:bg-warning-900 dark:text-warning-100"
        ></span>
        @include('filament-qr-code::components.scanner.status')
        @include('filament-qr-code::components.rejection-reasons')
        @include('filament-qr-code::components.announcer')

        @include('filament-qr-code::components.scanner.modal')
        {{ \Filament\Support\Facades\FilamentView::renderHook(\Mmuqiitf\FilamentQrCode\View\QrCodeRenderHook::SCANNER_END, scopes: $renderHookScopes) }}
    </div>
</x-dynamic-component>
