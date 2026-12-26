/**
 * Focus and step-navigation helpers for QrScanSequence.
 */
export function sequenceFocusMixin() {
    return {
        goToStep(key) {
            const index = this.indexOfStep(key);

            if (index < 0) return;
            if (this.haltedScan && this.haltedScan.step !== key) return;

            this.currentFieldIndex = index;
            this.manualStepSelection = true;
            this.isCompleted = false;
            this.stepError = null;
        },

        getCurrentField() {
            return this.fields[this.currentFieldIndex] || null;
        },

        setCurrentField(index) {
            if (index >= 0 && index < this.fields.length) {
                const target = this.fields[index];
                if (this.haltedScan && target?.key !== this.haltedScan.step) return;

                this.currentFieldIndex = index;
                this.manualStepSelection = true;
                this.isCompleted = false;
            }
        },

        isStepCurrent(index) {
            if (this.isCompleted) return false;
            if (this.haltedScan) {
                return this.fields[index]?.key === this.haltedScan.step;
            }
            if (this.offlineQueue && this.allStepsCovered() && !this.manualStepSelection) {
                return false;
            }

            return this.currentFieldIndex === index;
        },

        focusStepFromInput() {
            const stepKey = document.activeElement?.closest?.('[data-qr-step]')?.getAttribute('data-qr-step');
            const index = stepKey ? this.indexOfStep(stepKey) : -1;

            if (index >= 0) {
                if (this.haltedScan && this.haltedScan.step !== stepKey) return;
                this.currentFieldIndex = index;
                this.manualStepSelection = true;
            }
        },

        hasFocusWithin() {
            const root = this.sequenceRoot ?? this.$root ?? this.$el;

            return typeof document !== 'undefined' && Boolean(root?.contains?.(document.activeElement));
        },

        hasFocusedTargetStep() {
            const root = this.sequenceRoot ?? this.$root ?? this.$el;
            const active = typeof document !== 'undefined' ? document.activeElement : null;
            const targetKey = this.haltedScan?.step || this.getCurrentField()?.key || null;

            return Boolean(
                targetKey &&
                active &&
                active.tagName === 'INPUT' &&
                active.getAttribute('data-qr-step') === targetKey &&
                root?.contains?.(active),
            );
        },

        focusCurrentStepInput({ fallbackToRoot = false } = {}) {
            const root = this.sequenceRoot ?? this.$root ?? this.$el;
            const targetKey = this.haltedScan?.step || this.getCurrentField()?.key || null;

            if (targetKey && (!this.offlineQueue || !this.allStepsCovered() || this.haltedScan?.step === targetKey)) {
                const input = Array.from(root?.querySelectorAll?.('[data-qr-step]') ?? []).find(
                    (element) => element.getAttribute('data-qr-step') === targetKey,
                );

                if (input && typeof input.focus === 'function') {
                    input.focus({ preventScroll: true });

                    return true;
                }
            }

            if (fallbackToRoot && typeof root?.focus === 'function') {
                root.focus({ preventScroll: true });

                return true;
            }

            return false;
        },

        preserveStepFocus(callback, { fallbackToRoot = true } = {}) {
            const hadFocus = this.hasFocusWithin();
            const result = callback();

            if (hadFocus && !this.isCompleted) {
                const apply = () => {
                    if (this.isCompleted || this.hasFocusedTargetStep()) {
                        return;
                    }

                    const active = typeof document !== 'undefined' ? document.activeElement : null;
                    const movedOutside = active && active !== document.body && !this.hasFocusWithin();

                    if (movedOutside) {
                        return;
                    }

                    this.focusCurrentStepInput({ fallbackToRoot });
                };

                this.$nextTick(() => {
                    apply();

                    if (typeof queueMicrotask === 'function') {
                        queueMicrotask(() => {
                            if (!this.isCompleted && !this.hasFocusWithin()) {
                                apply();
                            }
                        });
                    }
                });
            }

            return result;
        },
    };
}
