<x-filament-panels::page>
    <form wire:submit="save" class="space-y-4">
        {{ $this->form }}

        <x-filament::button type="submit">Save</x-filament::button>
    </form>

    <output data-testid="notified">{{ json_encode($this->notifiedCodes()) }}</output>
    <output data-testid="codes" x-data x-text="JSON.stringify($wire.data.codes)"></output>
    <output data-testid="stock" x-data x-text="JSON.stringify($wire.data.stock)"></output>
    <output data-testid="saves" x-data x-text="$wire.saves"></output>
</x-filament-panels::page>
