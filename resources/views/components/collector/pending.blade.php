{{--
    Offline queue (queueWhenOffline()): scans waiting for the server. They are
    not on the list yet (not in the field state); quantity mode shows one row
    per code with its count. Part: collector.pending-item.
--}}
<template x-for="row in pendingRows()" :key="row.key">
    <div data-qr-part="collector.pending-item" class="fi-qr-collector-pending">
        <span class="fi-qr-collector-pending-code" x-text="row.code"></span>
        <span class="fi-qr-collector-pending-meta">
            @if($hasQuantity ?? false)
                <span class="fi-qr-collector-pending-qty" x-text="'×' + row.qty"></span>
            @endif
            <span class="fi-qr-collector-pending-state">
                <x-filament::icon :icon="\Filament\Support\Icons\Heroicon::Clock" :size="\Filament\Support\Enums\IconSize::Medium" class="fi-qr-collector-pending-icon" aria-hidden="true" />
                <span>{{ __('filament-qr-code::ui.queue_held') }}</span>
            </span>
        </span>
    </div>
</template>
