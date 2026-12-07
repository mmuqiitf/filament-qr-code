/**
 * Submit guard for fields that hold scans in the offline queue. One capture
 * listener on the document sees a form submit before the form's own handler
 * (Livewire's wire:submit included): with scans still pending it either blocks
 * the submit (`block`) or asks the operator to confirm (`warn`). It covers
 * native form submits, which is how Filament page and modal forms submit.
 * Calls made straight from script are not guarded.
 */
const guards = new Set();
let installed = false;

function onSubmit(event) {
    const form = event.target;

    if (!form || typeof form.contains !== 'function') return;

    const active = [...guards].filter((guard) => guard.mode !== 'off' && form.contains(guard.element) && guard.pending() > 0);

    if (active.length === 0) return;

    const total = active.reduce((sum, guard) => sum + guard.pending(), 0);
    const message = active[0].message(total);

    if (active.some((guard) => guard.mode === 'block')) {
        event.preventDefault();
        event.stopImmediatePropagation();
        active.forEach((guard) => guard.onBlocked(message));

        return;
    }

    if (!window.confirm(message)) {
        event.preventDefault();
        event.stopImmediatePropagation();
    }
}

/**
 * @param {{ element: Element, pending: () => number, mode: 'block'|'warn'|'off', message: (count: number) => string, onBlocked?: (message: string) => void }} guard
 * @returns {() => void} unregister
 */
export function registerSubmitGuard({ element, pending, mode = 'block', message, onBlocked = () => {} }) {
    const guard = { element, pending, mode, message, onBlocked };
    guards.add(guard);

    if (!installed) {
        document.addEventListener('submit', onSubmit, true);
        installed = true;
    }

    return () => {
        guards.delete(guard);

        if (guards.size === 0 && installed) {
            document.removeEventListener('submit', onSubmit, true);
            installed = false;
        }
    };
}
