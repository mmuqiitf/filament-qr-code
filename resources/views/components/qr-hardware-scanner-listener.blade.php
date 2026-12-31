@php
    $scanPayload = $getScanPayload();
    $usesServerChecks = $isGs1() || $hasLookup();
@endphp

<div
    x-data="qrHardwareScannerListener({
        ...@js($scanPayload)
    })"
    @class(['hidden' => ! $usesServerChecks])
>
    @if ($usesServerChecks)
        {{-- GS1 / lookup mode: why the last burst was refused --}}
        <p
            data-qr-part="listener.status"
            x-show="rejectionMessage !== ''"
            x-cloak
            x-text="rejectionMessage"
            role="status"
            aria-live="polite"
            class="fi-qr-listener-status text-sm text-danger-600 dark:text-danger-400"
        ></p>
    @endif

    @if (($scanPayload['offline'] ?? null) === 'queue')
        @include('filament-qr-code::components.offline-queue-status')
        @include('filament-qr-code::components.announcer')
    @endif
</div>
