<x-filament-panels::page>
    <form wire:submit="save" class="space-y-4">
        {{ $this->form }}

        <div class="flex items-center gap-2">
            <x-filament::button type="submit">Save</x-filament::button>
            <x-filament::button type="button" color="gray" wire:click="save" data-qr-guard-submit>Publish</x-filament::button>
        </div>
    </form>

    <output data-testid="applied" x-data x-text="JSON.stringify($wire.applied)"></output>
    <output data-testid="saves" x-data x-text="$wire.saves"></output>
</x-filament-panels::page>
