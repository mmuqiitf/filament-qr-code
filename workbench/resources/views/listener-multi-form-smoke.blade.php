<x-filament-panels::page>
    <form id="station-form">
        {{ $this->form }}
    </form>

    <form id="sibling-form" class="mt-6">
        <label for="sibling-input" class="block text-sm font-medium">Sibling input</label>
        <input id="sibling-input" name="sibling" type="text" class="mt-1 rounded border border-gray-300 px-3 py-2 dark:border-gray-700 dark:bg-gray-900">
    </form>

    <output data-testid="state" x-data x-text="JSON.stringify($wire.data)"></output>
</x-filament-panels::page>
