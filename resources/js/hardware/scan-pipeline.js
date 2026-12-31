import { classifyError } from '../offline/queue.js';

export function createScanDeduper({ now = () => Date.now(), multi: defaultMulti = false } = {}) {
    let lastCode = null;
    let lastDeliveredAt = 0;
    const seen = new Map();

    const prune = (currentTime, cooldownMs) => {
        if (seen.size <= 64) {
            return;
        }

        for (const [code, timestamp] of seen.entries()) {
            if (currentTime - timestamp >= cooldownMs) {
                seen.delete(code);
            }
        }
    };

    return {
        isDuplicate(code, cooldownMs, { multi = defaultMulti } = {}) {
            const currentTime = now();

            if (!multi) {
                if (cooldownMs > 0 && code === lastCode && currentTime - lastDeliveredAt < cooldownMs) {
                    return true;
                }

                lastCode = code;
                lastDeliveredAt = currentTime;

                return false;
            }

            if (cooldownMs <= 0) {
                return false;
            }

            const lastSeenAt = seen.get(code);

            if (lastSeenAt !== undefined && currentTime - lastSeenAt < cooldownMs) {
                return true;
            }

            seen.set(code, currentTime);
            prune(currentTime, cooldownMs);

            return false;
        },

        reset() {
            lastCode = null;
            lastDeliveredAt = 0;
            seen.clear();
        },
    };
}

export const DEFAULT_IN_VIEW_GRACE_MS = 500;

export function createInViewTracker({ graceMs = DEFAULT_IN_VIEW_GRACE_MS, now = () => Date.now() } = {}) {
    const tracked = new Map();

    return {
        update(codes = []) {
            const currentTime = now();
            const present = new Set(codes);
            const expired = [];

            for (const [code, entry] of tracked.entries()) {
                if (entry.missingSince !== null && currentTime - entry.missingSince >= graceMs) {
                    tracked.delete(code);
                    expired.push(code);
                }
            }

            const previouslyInView = new Set(tracked.keys());

            for (const [code, entry] of tracked.entries()) {
                if (!present.has(code) && entry.missingSince === null) {
                    entry.missingSince = currentTime;
                }
            }

            for (const code of present) {
                tracked.set(code, { missingSince: null });
            }

            return { previouslyInView, expired };
        },

        clear() {
            tracked.clear();
        },
    };
}

export function normalizeScanResult(result, { code, source, scanFailedMessage, failure = 'transient' }) {
    if (result === null || typeof result !== 'object' || typeof result.passes !== 'boolean') {
        // The check never got a decision from the server (network, HTTP error, odd body).
        return { passes: false, code, source, message: scanFailedMessage, recordKey: null, checked: false, failure };
    }

    const normalized = {
        passes: result.passes,
        code: result.code ?? code,
        source: result.source ?? source,
        message: result.message ?? null,
        recordKey: result.record_key ?? null,
        // The server decided; in single mode it also put a rejection in the field's error bag.
        checked: true,
        failure: null,
    };

    // Scan-id answers (handleScan with scanId): see InteractsWithScans::handleScan().
    if (result.in_flight === true) normalized.inFlight = true;
    if (result.duplicate === true) normalized.duplicate = true;
    if (result.ledger_unavailable === true) normalized.ledgerUnavailable = true;
    if (result.keep === true) normalized.keep = true;

    return normalized;
}

async function callQueuedWireCall(wire, { method, quietWhen, invoke, scanId, errorLabel, normalize, fallback }) {
    const stopIntercepting = scanId ? quietTransientErrors(wire, method, quietWhen) : () => {};

    try {
        const result = await invoke();

        return normalize(result);
    } catch (error) {
        const failure = classifyError(error);

        if (!scanId) {
            console.error(errorLabel, error);
        }

        return fallback(failure);
    } finally {
        stopIntercepting();
    }
}

function callQueuedSchemaMethod(wire, { componentKey, method, args, scanId, errorLabel, normalize, fallback }) {
    return callQueuedWireCall(wire, {
        method: 'callSchemaComponentMethod',
        quietWhen: (params) => params?.[2]?.scanId === scanId,
        invoke: () => wire.callSchemaComponentMethod(componentKey, method, args),
        scanId,
        errorLabel,
        normalize,
        fallback,
    });
}

/**
 * Send one mounted collect-action item check through Livewire (`checkCollectActionItem`).
 */
export function requestActionItemCheck(
    wire,
    { actionName, code, source, scanFailedMessage, scanId = null, queuedAt = null },
) {
    const args = [actionName, code];

    if (scanId) args.push(scanId);
    if (scanId && queuedAt) args.push(queuedAt);

    return callQueuedWireCall(wire, {
        method: 'checkCollectActionItem',
        quietWhen: (params) => (scanId ? params?.[2] === scanId : false),
        invoke: () => wire.checkCollectActionItem(...args),
        scanId,
        errorLabel: 'QR action item check failed:',
        normalize: (result) => normalizeScanResult(result, { code, source, scanFailedMessage }),
        fallback: (failure) => normalizeScanResult(null, { code, source, scanFailedMessage, failure }),
    });
}

/**
 * Send one scan to the field's handleScan(). Never throws: a call that did
 * not reach a decision comes back with checked: false and `failure`
 * ('transient', 'session_expired', 'unauthorized' or 'fatal', see
 * classifyError()), so callers can tell a transport problem from a rejection.
 * With a scanId, Livewire's own error modal is skipped for transient
 * failures: the offline queue retries them.
 */
export function requestScanCheck(
    wire,
    { componentKey, code, source, scanFailedMessage, scanId = null, queuedAt = null, method = 'handleScan' },
) {
    const args = method === 'handleScan' ? { code, source } : { code };

    if (scanId) args.scanId = scanId;
    if (scanId && queuedAt) args.queuedAt = queuedAt;

    return callQueuedSchemaMethod(wire, {
        componentKey,
        method,
        args,
        scanId,
        errorLabel: 'QR scan check failed:',
        normalize: (result) => normalizeScanResult(result, { code, source, scanFailedMessage }),
        fallback: (failure) => normalizeScanResult(null, { code, source, scanFailedMessage, failure }),
    });
}

/**
 * Send one sequence check (handleStepScan, handleFrameScans, or completeQueuedSequence).
 * Preserves the SequenceScanResult payload alongside queue flags (`checked`, `failure`,
 * `inFlight`, `duplicate`, `ledgerUnavailable`).
 */
export function requestSequenceCheck(
    wire,
    { componentKey, method = 'handleStepScan', args = {}, scanId = null, queuedAt = null, scanFailedMessage },
) {
    const payload = { ...args };

    if (scanId) payload.scanId = scanId;
    if (scanId && queuedAt) payload.queuedAt = queuedAt;

    const failedSequenceResult = (failure) => ({
        passes: false,
        checked: false,
        failure,
        step: payload.step ?? null,
        next_step: payload.step ?? null,
        message: scanFailedMessage,
        values: {},
        accepted_steps: [],
    });

    return callQueuedSchemaMethod(wire, {
        componentKey,
        method,
        args: payload,
        scanId,
        errorLabel: 'QR sequence check failed:',
        normalize: (result) => {
            if (result === null || typeof result !== 'object' || typeof result.passes !== 'boolean') {
                return failedSequenceResult('transient');
            }

            return {
                ...result,
                checked: true,
                failure: null,
                inFlight: result.in_flight === true,
                duplicate: result.duplicate === true,
                ledgerUnavailable: result.ledger_unavailable === true,
            };
        },
        fallback: failedSequenceResult,
    });
}

/**
 * Invoke the collector's fluent `onItemAccepted()` callback (`acceptCollectorItem`).
 * Never throws: a transport failure comes back with `checked: false` and `failure`
 * so the offline queue can retry under the same scan id.
 */
export function requestCollectorAccept(wire, { componentKey, code, scanId = null, queuedAt = null }) {
    const args = { code };

    if (scanId) args.scanId = scanId;
    if (scanId && queuedAt) args.queuedAt = queuedAt;

    return callQueuedSchemaMethod(wire, {
        componentKey,
        method: 'acceptCollectorItem',
        args,
        scanId,
        errorLabel: 'QR collector accept failed:',
        normalize: (answer) => {
            if (answer && typeof answer === 'object' && answer.passes === false) {
                const rejected = {
                    passes: false,
                    code,
                    message: typeof answer.message === 'string' ? answer.message : null,
                    checked: true,
                    failure: null,
                    duplicate: answer.duplicate === true,
                    inFlight: answer.in_flight === true,
                    ledgerUnavailable: answer.ledger_unavailable === true,
                };

                if (answer.expired === true) rejected.expired = true;

                return rejected;
            }

            if (answer === null || typeof answer !== 'object' || typeof answer.passes !== 'boolean') {
                return { passes: false, code, message: null, checked: false, failure: 'transient' };
            }

            return {
                passes: true,
                code,
                message: null,
                checked: true,
                failure: null,
                duplicate: answer.duplicate === true,
            };
        },
        fallback: (failure) => ({ passes: false, code, message: null, checked: false, failure }),
    });
}

/**
 * Tell the host's handleCollectorScan($code, $scanId) about a collected item.
 * Never throws: a call that did not get through comes back with `failure`
 * (see classifyError()), so the offline queue can send it again under the
 * same scan id. `queuedAt` goes along as a third argument so the server can
 * reject a scan held back longer than the replay window before the hook runs;
 * that answer is `{ passes: false, message }`. Any other return is success.
 */
export async function requestCollectorNotify(wire, { code, scanId, queuedAt = null }) {
    const stopIntercepting = quietTransientErrors(wire, 'handleCollectorScan', (params) => params?.[1] === scanId);

    try {
        const answer = queuedAt
            ? await wire.handleCollectorScan(code, scanId, queuedAt)
            : await wire.handleCollectorScan(code, scanId);

        if (answer && typeof answer === 'object' && answer.passes === false) {
            const rejected = {
                passes: false,
                code,
                message: typeof answer.message === 'string' ? answer.message : null,
                checked: true,
                failure: null,
                duplicate: answer.duplicate === true,
                inFlight: answer.in_flight === true,
                ledgerUnavailable: answer.ledger_unavailable === true,
            };

            if (answer.expired === true) rejected.expired = true;

            return rejected;
        }

        return {
            passes: true,
            code,
            message: null,
            checked: true,
            failure: null,
            duplicate: answer?.duplicate === true,
        };
    } catch (error) {
        return { passes: false, code, message: null, checked: false, failure: classifyError(error) };
    } finally {
        stopIntercepting();
    }
}

/** Keep Livewire's error modal away from a queued scan's retryable failure (5xx, 429, empty body). */
function quietTransientErrors(wire, method, isQueuedCall) {
    if (typeof wire?.$intercept !== 'function') return () => {};

    const stop = wire.$intercept(method, ({ action, onError }) => {
        if (!isQueuedCall(action?.params)) return;

        onError(({ response, preventDefault }) => {
            if (classifyError({ status: response?.status ?? null }) === 'transient') {
                preventDefault();
            }
        });
    });

    return typeof stop === 'function' ? stop : () => {};
}

/**
 * Apply the field's normalizeWith() presets in the browser so duplicate
 * detection and step matching see the cleaned code. Mirrors PHP
 * CodeNormalizer::apply(): trim, strip the first matching prefix, uppercase.
 */
export function normalizeCode(code, presets) {
    if (!presets || typeof code !== 'string') return code;

    let normalized = presets.trim === false ? code : code.trim();
    const prefix = (presets.stripPrefixes || []).find((candidate) => candidate && normalized.startsWith(candidate));
    if (prefix) normalized = normalized.slice(prefix.length);

    return presets.uppercase ? normalized.toUpperCase() : normalized;
}
