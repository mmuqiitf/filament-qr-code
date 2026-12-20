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

/** The bubbling event a guarded modal's Done button sends before it closes (QrCollectAction). */
export const CLOSE_REQUEST_EVENT = 'qr-collect-close';

/**
 * Close guard for a field inside a Filament modal: closing the modal ends the
 * field, so its held scans stop sending until it opens again. With scans still
 * pending, a close (the X, Escape, a click outside, or a Done button that sends
 * CLOSE_REQUEST_EVENT) is blocked or asks to confirm, like the submit guard.
 * Returns a no-op outside a modal.
 *
 * @param {{ element: Element, pending: () => number, mode: 'block'|'warn'|'off', message: (count: number) => string, onBlocked?: (message: string) => void }} guard
 * @returns {() => void} unregister
 */
export function registerCloseGuard({ element, pending, mode = 'block', message, onBlocked = () => {} }) {
    const modal = element?.closest?.('[data-fi-modal-id]');

    if (!modal || mode === 'off') return () => {};

    const modalId = modal.getAttribute('data-fi-modal-id');
    let confirmedCloseOnce = false;

    const onClose = (event) => {
        const ours = event.type === CLOSE_REQUEST_EVENT
            ? modal.contains(event.target)
            : event.detail?.id === modalId;

        if (ours && event.type === 'close-modal' && confirmedCloseOnce) {
            confirmedCloseOnce = false;

            return;
        }

        const count = ours ? pending() : 0;

        if (count === 0) return;

        if (mode === 'warn' && window.confirm(message(count))) {
            if (event.type === CLOSE_REQUEST_EVENT) {
                confirmedCloseOnce = true;
                queueMicrotask(() => {
                    confirmedCloseOnce = false;
                });
            }

            return;
        }

        event.preventDefault();
        event.stopImmediatePropagation();

        if (mode === 'block') onBlocked(message(count));
    };

    window.addEventListener('close-modal', onClose, true);
    window.addEventListener(CLOSE_REQUEST_EVENT, onClose, true);

    return () => {
        window.removeEventListener('close-modal', onClose, true);
        window.removeEventListener(CLOSE_REQUEST_EVENT, onClose, true);
    };
}
