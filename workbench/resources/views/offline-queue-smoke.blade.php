<x-filament-panels::page>
    {{ $this->form }}

    <output data-testid="applied" x-data x-text="JSON.stringify($wire.applied)"></output>
</x-filament-panels::page>
