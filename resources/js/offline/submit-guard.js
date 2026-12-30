/**
 * Submit guard for fields that hold scans in the offline queue. Capture
 * listeners on the document guard native form submits (including Livewire's
 * wire:submit) and any click on `[data-qr-guard-submit]` (such as wire:click
 * or Filament header actions). Programmatic callers can use `canSubmit(scope)`
 * or `guardActions({ actions, scope })` (backed by Livewire v4's
 * `Livewire.interceptAction`).
 */
const guards = new Set();
let installed = false;

function activeGuardsIn(scope) {
    const container = scope && typeof scope.contains === 'function' ? scope : document;

    return [...guards].filter(
        (guard) =>
            guard.mode !== 'off' &&
            (container === document || container.contains(guard.element)) &&
            guard.pending() > 0,
    );
}

function evaluateGuards(scope = document) {
    const active = activeGuardsIn(scope);

    if (active.length === 0) return true;

    const total = active.reduce((sum, guard) => sum + guard.pending(), 0);
    const blocking = active.find((guard) => guard.mode === 'block');

    if (blocking) {
        const message = blocking.message(total);
        active.forEach((guard) => guard.onBlocked(message));

        return false;
    }

    return Boolean(window.confirm(active[0].message(total)));
}

function onSubmit(event) {
    const form = event.target;

    if (!form || typeof form.contains !== 'function') return;

    if (!evaluateGuards(form)) {
        event.preventDefault();
        event.stopImmediatePropagation();
    }
}

function onClick(event) {
    const trigger = event.target?.closest?.('[data-qr-guard-submit]');

    if (!trigger) return;

    const scope =
        trigger.getAttribute('data-qr-guard-submit') === 'page' ? document : (trigger.closest('form') ?? document);

    if (!evaluateGuards(scope)) {
        event.preventDefault();
        event.stopImmediatePropagation();
    }
}

/**
 * Synchronously check whether submitting within `scope` (a `<form>`, container
 * element, or `document`) is allowed. Triggers `onBlocked(message)` in `block`
 * mode or `window.confirm(message)` in `warn` mode.
 */
export function canSubmit(scope = document) {
    return evaluateGuards(scope);
}

/**
 * Opt-in Livewire v4 action interceptor: cancels matching actions (e.g.
 * `['save', 'publish']`) while scans wait in `scope`. Package replay calls
 * (`callSchemaComponentMethod`) are never cancelled when matching by name.
 *
 * @param {{ actions?: string[]|((action: any) => boolean), scope?: Element|Document|null, livewire?: any }} options
 * @returns {() => void} unregister
 */
export function guardActions({ actions = [], scope = null, livewire = undefined } = {}) {
    const lw = livewire ?? (typeof window !== 'undefined' ? window.Livewire : undefined);

    if (typeof lw?.interceptAction !== 'function') {
        return () => {};
    }

    const matches =
        typeof actions === 'function'
            ? actions
            : (action) =>
                  Array.isArray(actions) &&
                  action?.name !== 'callSchemaComponentMethod' &&
                  actions.includes(action?.name);

    return lw.interceptAction(({ action }) => {
        if (!matches(action)) return;

        const targetScope = scope ?? action?.component?.el ?? document;

        if (!evaluateGuards(targetScope)) {
            action.cancel?.();
        }
    });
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
        document.addEventListener('click', onClick, true);
        installed = true;
    }

    return () => {
        guards.delete(guard);

        if (guards.size === 0 && installed) {
            document.removeEventListener('submit', onSubmit, true);
            document.removeEventListener('click', onClick, true);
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
        const ours = event.type === CLOSE_REQUEST_EVENT ? modal.contains(event.target) : event.detail?.id === modalId;

        if (ours && event.type === 'close-modal' && confirmedCloseOnce) {
            confirmedCloseOnce = false;

            return;
        }

        const count = ours ? pending() : 0;

        if (count === 0) return;

        if (mode === 'warn' && window.confirm(message(count))) {
            if (event.type === CLOSE_REQUEST_EVENT) {
                confirmedCloseOnce = true;
                setTimeout(() => {
                    confirmedCloseOnce = false;
                }, 500);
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
