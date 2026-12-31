import { changedKeys, readOptionsAttribute } from '../hardware/runtime-control.js';

export const ROUTER_OPTIONS = [
    'hardwareScanner',
    'burstThresholdMs',
    'minFastKeys',
    'minBarcodeLength',
    'terminators',
    'scanTimeoutMs',
];

export function definedOnly(options) {
    return Object.fromEntries(Object.entries(options ?? {}).filter(([, value]) => value !== undefined));
}

// PHP sends an empty array for "no values".
export function normalizeValues(values) {
    return values && typeof values === 'object' && !Array.isArray(values) ? { ...values } : {};
}

/**
 * Options syncing, deferred step-list updates, and value/completion predicates for QrScanSequence.
 */
export function sequenceOptionsMixin() {
    return {
        setRepeatCount(key, count) {
            this.options = {
                ...this.options,
                steps: this.options.steps.map((step) => (step.key === key ? { ...step, repeat: count ?? null } : step)),
            };

            if (this.offlineQueue) {
                this.syncQueueCursor();
            }
        },

        refreshOptions() {
            this.replaceRenderedOptions(readOptionsAttribute(this.$root ?? this.$el));
        },

        // scanRegion is omitted from the payload when empty, so a full replace must clear it.
        replaceRenderedOptions(rendered) {
            if (!rendered) {
                return;
            }

            this.setOptions({
                scanRegion: null,
                multiCode: false,
                decoder: 'auto',
                wasmUrl: null,
                resetOnEvent: null,
                resetOnEventKeepSticky: false,
                ...rendered,
            });
        },

        // Options wait for a running check; the step list waits for the round to end.
        setOptions(changes = {}) {
            this.pendingOptions = { ...(this.pendingOptions ?? {}), ...definedOnly(changes) };

            if (!this.isChecking) this.applyPendingOptions();
        },

        applyPendingOptions() {
            while (this.pendingOptions && !this.isChecking) {
                const changes = this.pendingOptions;
                this.pendingOptions = null;

                const countWatch = this.watchCurrentRepeatCount();
                const { fields: nextFields, values: nextValues, editable: nextEditable, ...rest } = changes;
                const changed = changedKeys(this.options, rest);
                this.options = { ...this.options, ...rest };
                if (changed.includes('offline')) this.offlineMode = this.options.offline ?? 'banner';

                if (changed.some((key) => ['offline', 'offlineQueue', 'serverCheck', 'componentKey'].includes(key))) {
                    this.tearDownOfflineQueue();
                    this.setUpOfflineQueue();
                }

                if (changed.some((key) => ['formats', 'decoder', 'wasmUrl'].includes(key))) this.markDecoderStale();
                if (changed.some((key) => ROUTER_OPTIONS.includes(key))) this.registerWithRouter();
                if (changed.some((key) => ['resetOnEvent', 'resetOnEventKeepSticky'].includes(key))) {
                    this.bindResetEvent?.();
                }

                // Only a server-side change of editable() wins over a qr-sequence-editable toggle.
                if (nextEditable !== undefined && nextEditable !== this.renderedEditable) {
                    this.renderedEditable = nextEditable;
                    this.editable = nextEditable;
                }

                if (nextFields !== undefined) this.applyFields(nextFields);
                if (nextValues !== undefined && this.options.serverCheck) this.applyValues(nextValues);

                countWatch();
            }
        },

        /**
         * A live repeat() count (say a quantity input) can drop to the codes
         * already scanned. The k / n then reads full, so finish the step on the
         * server, which re-reads the count, like the scan that filled it would.
         */
        watchCurrentRepeatCount() {
            const key = this.isCompleted ? null : this.getCurrentField()?.key;

            if (!key || !this.isRepeating(key) || this.isFilled(key)) return () => {};

            const before = this.stepOptions(key)?.repeat;

            return () => {
                const options = this.stepOptions(key);

                if (!options?.advance || !options.repeat || options.repeat === before) return;
                if (!this.options.serverCheck || this.isCompleted || !this.isFilled(key)) return;

                this.finishStep(key);
            };
        },

        applyFields(nextFields) {
            const keysOf = (list) => list.map(({ key }) => key).join('\u0000');

            if (keysOf(nextFields) === keysOf(this.fields)) {
                this.fields = nextFields;

                return;
            }

            if (this.isRoundInProgress()) {
                this.deferredFields = nextFields;

                return;
            }

            this.fields = nextFields;
            this.deferredFields = null;
            this.currentFieldIndex = this.firstEmptyActiveIndex();
        },

        applyDeferredFields() {
            if (!this.deferredFields) return;

            this.fields = this.deferredFields;
            this.deferredFields = null;
        },

        // A round is in progress once any non-sticky step holds a value.
        isRoundInProgress() {
            return Object.keys(this.results).some((key) => !this.isSticky(key));
        },

        applyValues(nextValues) {
            const normalized = normalizeValues(nextValues);
            this.confirmedResults = normalizeValues(normalized);

            if (JSON.stringify(normalized) === JSON.stringify(this.results)) return;

            this.results = normalized;

            if (this.offlineQueue && this.queuedCount > 0) {
                this.syncQueueCursor();

                return;
            }

            const current = this.getCurrentField();

            if (!current || !this.isActive(current.key) || this.isFilled(current.key)) {
                this.currentFieldIndex = this.firstEmptyActiveIndex();
            }
        },

        isFilled(key) {
            const value = this.results[key];

            if (!this.isRepeating(key)) return value !== undefined && value !== null && value !== '';

            const repeat = this.stepOptions(key)?.repeat;
            if (repeat === null || repeat === undefined) {
                return false;
            }

            const count = Array.isArray(value) ? value.length : 0;

            return count >= repeat;
        },

        isActive(key) {
            return this.stepOptions(key)?.active !== false;
        },

        isStepCompleteLocally(key) {
            if (!this.isFilled(key)) return false;

            const options = this.stepOptions(key);
            if (!options?.repeating || options.advance) return true;

            return Boolean(this.finishedRepeatSteps[key]);
        },

        syncFinishedRepeatStepsFromSeeded() {
            const next = {};
            this.fields.forEach(({ key }) => {
                if (this.isRepeating(key) && this.isFilled(key)) {
                    next[key] = true;
                }
            });
            this.finishedRepeatSteps = next;
        },

        firstEmptyActiveIndex() {
            const index = this.fields.findIndex(({ key }) => this.isActive(key) && !this.isStepCompleteLocally(key));

            return index >= 0 ? index : 0;
        },
    };
}
