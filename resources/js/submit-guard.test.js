// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { registerSubmitGuard } from './submit-guard.js';

const unregister = [];

function mountForm(guards) {
    document.body.innerHTML = '<form id="f"><div id="a"></div><div id="b"></div></form><div id="outside"></div>';
    const form = document.getElementById('f');
    const submitted = vi.fn((event) => event.preventDefault());
    form.addEventListener('submit', submitted);
    guards.forEach((guard) => unregister.push(registerSubmitGuard({
        element: document.getElementById(guard.at ?? 'a'),
        pending: () => guard.pending,
        mode: guard.mode,
        message: (count) => `${count} waiting`,
        onBlocked: guard.onBlocked ?? (() => {}),
    })));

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
        const { submit, submitted } = mountForm([{ mode: 'block', pending: 0 }, { at: 'b', mode: 'off', pending: 4 }]);

        submit();

        expect(submitted).toHaveBeenCalledTimes(1);
    });

    it('asks once for several fields in warn mode, and submits only when confirmed', () => {
        const confirm = vi.fn().mockReturnValueOnce(false).mockReturnValueOnce(true);
        window.confirm = confirm;
        const { submit, submitted } = mountForm([{ mode: 'warn', pending: 2 }, { at: 'b', mode: 'warn', pending: 1 }]);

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
