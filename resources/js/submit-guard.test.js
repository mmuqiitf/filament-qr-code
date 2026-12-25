// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CLOSE_REQUEST_EVENT, registerCloseGuard, registerSubmitGuard } from './submit-guard.js';

const unregister = [];

function mountForm(guards) {
    document.body.innerHTML = '<form id="f"><div id="a"></div><div id="b"></div></form><div id="outside"></div>';
    const form = document.getElementById('f');
    const submitted = vi.fn((event) => event.preventDefault());
    form.addEventListener('submit', submitted);
    guards.forEach((guard) =>
        unregister.push(
            registerSubmitGuard({
                element: document.getElementById(guard.at ?? 'a'),
                pending: () => guard.pending,
                mode: guard.mode,
                message: (count) => `${count} waiting`,
                onBlocked: guard.onBlocked ?? (() => {}),
            }),
        ),
    );

    const submit = () => {
        const event = new Event('submit', { bubbles: true, cancelable: true });
        form.dispatchEvent(event);

        return event;
    };

    return { submit, submitted };
}

afterEach(() => {
    unregister.splice(0).forEach((stop) => stop());
    document.body.innerHTML = '';
    vi.restoreAllMocks();
});

describe('submit guard', () => {
    it('blocks the submit before the form handler runs while scans are pending, and says why', () => {
        const onBlocked = vi.fn();
        const { submit, submitted } = mountForm([{ mode: 'block', pending: 3, onBlocked }]);

        const event = submit();

        expect(event.defaultPrevented).toBe(true);
        expect(submitted).not.toHaveBeenCalled();
        expect(onBlocked).toHaveBeenCalledWith('3 waiting');
    });

    it('lets the submit through when nothing is pending or the guard is off', () => {
        const { submit, submitted } = mountForm([
            { mode: 'block', pending: 0 },
            { at: 'b', mode: 'off', pending: 4 },
        ]);

        submit();

        expect(submitted).toHaveBeenCalledTimes(1);
    });

    it('asks once for several fields in warn mode, and submits only when confirmed', () => {
        const confirm = vi.fn().mockReturnValueOnce(false).mockReturnValueOnce(true);
        window.confirm = confirm;
        const { submit, submitted } = mountForm([
            { mode: 'warn', pending: 2 },
            { at: 'b', mode: 'warn', pending: 1 },
        ]);

        expect(submit().defaultPrevented).toBe(true);
        expect(confirm).toHaveBeenCalledWith('3 waiting');
        expect(submitted).not.toHaveBeenCalled();

        submit();

        expect(confirm).toHaveBeenCalledTimes(2);
        expect(submitted).toHaveBeenCalledTimes(1);
    });

    it('ignores forms that do not contain the field and stops listening once unregistered', () => {
        const { submit, submitted } = mountForm([{ mode: 'block', pending: 1 }]);
        unregister.pop()();

        submit();

        expect(submitted).toHaveBeenCalledTimes(1);
    });
});

describe('modal close guard', () => {
    function mountModal({ mode = 'block', pending = 2 } = {}) {
        document.body.innerHTML =
            '<div data-fi-modal-id="m1"><div id="field"></div><button id="done"></button></div><div data-fi-modal-id="m2"><button id="other"></button></div>';
        const state = { pending, blocked: [] };
        const closed = vi.fn();
        window.addEventListener('close-modal', closed);
        unregister.push(() => window.removeEventListener('close-modal', closed));
        unregister.push(
            registerCloseGuard({
                element: document.getElementById('field'),
                pending: () => state.pending,
                mode,
                message: (count) => `${count} waiting`,
                onBlocked: (message) => state.blocked.push(message),
            }),
        );

        const closeModal = (id, from = document.getElementById('done')) =>
            from.dispatchEvent(new CustomEvent('close-modal', { bubbles: true, cancelable: true, detail: { id } }));
        const pressDone = () =>
            document
                .getElementById('done')
                .dispatchEvent(new CustomEvent(CLOSE_REQUEST_EVENT, { bubbles: true, cancelable: true }));

        return { state, closed, closeModal, pressDone };
    }

    it('keeps its own modal open while scans wait, and lets it close once they are sent', () => {
        const { state, closed, closeModal, pressDone } = mountModal();

        closeModal('m1');
        expect(pressDone()).toBe(false);
        expect(closed).not.toHaveBeenCalled();
        expect(state.blocked).toEqual(['2 waiting', '2 waiting']);

        closeModal('m2', document.getElementById('other'));
        expect(closed).toHaveBeenCalledTimes(1);

        state.pending = 0;
        expect(pressDone()).toBe(true);
        closeModal('m1');
        expect(closed).toHaveBeenCalledTimes(2);
    });

    it('asks first in warn mode', () => {
        const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
        const { closed, closeModal, state } = mountModal({ mode: 'warn' });

        closeModal('m1');
        closeModal('m1');

        expect(confirm).toHaveBeenCalledWith('2 waiting');
        expect(closed).toHaveBeenCalledTimes(1);
        expect(state.blocked).toEqual([]);
    });

    it('asks only once in warn mode when Done confirms qr-collect-close before close-modal', () => {
        const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
        const { closed, closeModal, pressDone } = mountModal({ mode: 'warn' });

        // First press cancels: Done aborts and close-modal does not run.
        expect(pressDone()).toBe(false);
        expect(confirm).toHaveBeenCalledTimes(1);

        // Second press confirms: qr-collect-close allows close(), which dispatches close-modal immediately.
        expect(pressDone()).toBe(true);
        closeModal('m2', document.getElementById('other'));
        closeModal('m1');

        expect(confirm).toHaveBeenCalledTimes(2);
        expect(closed).toHaveBeenCalledTimes(2);
    });
});
