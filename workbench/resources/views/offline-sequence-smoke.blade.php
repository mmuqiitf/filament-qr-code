<x-filament-panels::page>
    <form wire:submit="save" class="space-y-4">
        {{ $this->form }}

        <x-filament::button type="submit">Save</x-filament::button>
    </form>

    <output data-testid="receipt" x-data x-text="JSON.stringify($wire.data.linear)"></output>
    <output data-testid="completed" x-data x-text="JSON.stringify($wire.completed)"></output>
    <output data-testid="submissions" x-data x-text="$wire.submissions"></output>
    <output data-testid="repeat-receipt" x-data x-text="JSON.stringify($wire.data.repeat)"></output>
    <output data-testid="repeat-completed" x-data x-text="JSON.stringify($wire.repeatCompleted)"></output>
    <output data-testid="repeat-submissions" x-data x-text="$wire.repeatSubmissions"></output>
    <output data-testid="optional-open-receipt" x-data x-text="JSON.stringify($wire.data.optionalOpen)"></output>
    <output data-testid="optional-open-completed" x-data x-text="JSON.stringify($wire.optionalOpenCompleted)"></output>
    <output data-testid="optional-open-submissions" x-data x-text="$wire.optionalOpenSubmissions"></output>
    <output data-testid="saves" x-data x-text="$wire.saves"></output>
</x-filament-panels::page>
