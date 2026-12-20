<div
    data-qr-part="collector.modal"
    x-data="qrCollector({
        ...@js($scanPayload ?? []),
        autoStart: true,
        cameraStorageKey: @js('filament-qr-code:camera:collect-action:' . ($actionName ?? 'default'))
    })"
    @if (($scanPayload['offline'] ?? null) === 'queue')
        x-bind:data-qr-queue-pending="queuedCount > 0 ? 'true' : null"
    @endif
    class="fi-qr-collector-modal space-y-4"
    wire:ignore
>
    @include('filament-qr-code::components.offline-banner')
    @if (($scanPayload['offline'] ?? null) === 'queue')
        @include('filament-qr-code::components.offline-queue-status')
    @endif
    @include('filament-qr-code::components.rejection-reasons')
    @include('filament-qr-code::components.announcer')

    <div x-show="devices.length > 1" class="flex items-center gap-2 text-xs">
        <label class="flex items-center gap-2 text-gray-500 dark:text-gray-400 shrink-0 w-full">{{ __('filament-qr-code::ui.camera') }}
        <select
            x-model="selectedDeviceId"
            @change="isScanning ? startCollector() : null"
            class="fi-select-input w-full rounded-md border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-xs text-gray-900 dark:text-white py-1 px-2"
        >
            <template x-for="dev in devices" :key="dev.id">
                <option :value="dev.id" x-text="dev.label || @js(__('filament-qr-code::ui.camera_device')).replace(':id', dev.id)"></option>
            </template>
        </select>
        </label>
    </div>

    <div class="filament-qr-viewfinder">
        <div :id="elementId" class="w-full h-full"></div>
        @include('filament-qr-code::components.camera-controls')
        <div x-show="isScanning" class="filament-qr-reticle" aria-hidden="true">
            <div class="filament-qr-reticle-box">
                <div class="filament-qr-reticle-corner top-left"></div>
                <div class="filament-qr-reticle-corner top-right"></div>
                <div class="filament-qr-reticle-corner bottom-left"></div>
                <div class="filament-qr-reticle-corner bottom-right"></div>
                <div class="filament-qr-laser"></div>
            </div>
        </div>
        @include('filament-qr-code::components.camera-status', ['retry' => 'retryCamera()'])
    </div>

    <div class="flex items-center gap-2">
        <x-filament::button
            type="button"
            size="sm"
            color="success"
            class="w-full"
            x-show="!isScanning"
            @click="startCollector()"
        >
            {{ __('filament-qr-code::ui.start_camera_scanner') }}
        </x-filament::button>
        <x-filament::button
            type="button"
            size="sm"
            color="danger"
            class="w-full"
            x-show="isScanning"
            @click="stopCollector()"
        >
            {{ __('filament-qr-code::ui.pause_scanner') }}
        </x-filament::button>
    </div>

    <div class="space-y-2">
        <div class="flex items-center justify-between">
            <span class="text-xs font-semibold text-gray-500 dark:text-gray-400">
                {{ __('filament-qr-code::ui.scanned_codes') }} (<span x-text="items.length"></span>)
                @if(($scanPayload['offline'] ?? null) === 'queue')
                    <span
                        class="fi-qr-collector-waiting-count"
                        x-show="heldScans.length > 0"
                        x-cloak
                        x-text="@js(__('filament-qr-code::ui.queue_waiting_count')).replace(':count', heldScans.length)"
                    ></span>
                @endif
            </span>
            <button
                x-show="items.length > 0"
                type="button"
                @click="clearAll()"
                class="text-xs text-danger-600 dark:text-danger-400 hover:underline"
            >
                {{ __('filament-qr-code::ui.clear_all') }}
            </button>
        </div>

        <div class="max-h-48 overflow-y-auto space-y-1">
            @if (($scanPayload['offline'] ?? null) === 'queue')
                @include('filament-qr-code::components.collector.pending')
            @endif
            <template x-for="(item, index) in items" :key="index">
                <div
                    class="fi-qr-collector-item flex items-center justify-between p-2 rounded-lg bg-gray-50 dark:bg-gray-800 text-xs font-mono border border-gray-100 dark:border-gray-700"
                    :class="{ 'is-invalid border-danger-300 dark:border-danger-700 bg-danger-50 dark:bg-danger-950/30': item.invalid }"
                    x-bind:data-qr-invalid="item.invalid ? 'true' : null"
                >
                    <div class="fi-qr-collector-item-main truncate mr-2">
                        <span class="fi-qr-collector-item-code font-bold text-gray-900 dark:text-white truncate" x-text="item.code"></span>
                        <span
                            x-show="item.invalid && item.error"
                            data-qr-part="collector.item-invalid"
                            class="fi-qr-collector-item-error text-[10px] text-danger-600 dark:text-danger-400 block"
                            x-text="item.error"
                        ></span>
                    </div>
                    <button type="button" @click="removeItem(index)" class="fi-qr-collector-remove text-gray-400 hover:text-danger-600 dark:text-gray-300 dark:hover:text-danger-400 ml-2" aria-label="{{ __('filament-qr-code::ui.remove_code') }}">
                        &times;
                    </button>
                </div>
            </template>
        </div>
    </div>
</div>
