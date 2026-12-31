<div data-qr-part="sequence.step"
    @click="setCurrentField(idx)"
    :data-qr-step-active="isActive(f.key) ? 'true' : 'false'"
    :style="isActive(f.key) ? '' : 'opacity: 0.5'"
    class="fi-qr-sequence-step p-3 rounded-xl border transition cursor-pointer flex flex-col gap-2 text-sm"
    :class="haltedForStep(f.key)
        ? 'fi-qr-sequence-step-halted'
        : (pendingForStep(f.key) && (!isRepeating(f.key) || !isStepCurrent(idx))
            ? 'fi-qr-sequence-step-pending'
            : (isStepCurrent(idx)
                ? 'border-primary-500 bg-primary-50/50 dark:bg-primary-950/30 text-primary-900 dark:text-primary-100 ring-1 ring-primary-500 dark:border-primary-400 dark:ring-primary-400'
                : ((Array.isArray(results[f.key]) ? results[f.key].length > 0 : Boolean(results[f.key])) ? 'border-success-300 dark:border-success-800 bg-success-50/30 dark:bg-success-950/10' : 'border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900')))"
>
    <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2.5">
            <button
                type="button"
                data-qr-part="sequence.step-select"
                class="fi-qr-sequence-step-select"
                :aria-current="isStepCurrent(idx) ? 'step' : null"
                :aria-disabled="haltedScan && haltedScan.step !== f.key ? 'true' : null"
                @click.stop="setCurrentField(idx)"
            >
                @include('filament-qr-code::components.sequence.step-chip')
                <span class="font-medium" x-text="f.label"></span>
                <span x-show="isSticky(f.key)" x-cloak class="fi-qr-sr-only">{{ __('filament-qr-code::ui.sticky_step') }}</span>
            </button>
            {{ \Filament\Support\Facades\FilamentView::renderHook(\Mmuqiitf\FilamentQrCode\View\QrCodeRenderHook::SEQUENCE_STEP_HEADER, scopes: $renderHookScopes) }}
            <span
                x-show="stepProgress(f.key) !== null"
                x-text="stepProgress(f.key)"
                class="rounded-full bg-gray-100 px-2 py-0.5 font-mono text-[11px] text-gray-700 dark:bg-gray-800 dark:text-gray-300"
            ></span>
            <button
                x-show="isSticky(f.key) && results[f.key]"
                type="button"
                @click.stop="clearStep(f.key)"
                class="rounded-md border border-gray-300 px-2 py-0.5 text-[11px] font-semibold text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
            >
                {{ __('filament-qr-code::ui.clear') }}
            </button>
            <x-filament::button
                type="button"
                size="xs"
                color="primary"
                x-show="isRepeating(f.key) && isStepCurrent(idx) && stepProgress(f.key) !== null"
                @click.stop="finishStep(f.key)"
            >
                {{ __('filament-qr-code::ui.done') }}
            </x-filament::button>
            @if(($scanPayload['offline'] ?? null) === 'queue')
                <button
                    x-show="offlineQueue && stepOptions(f.key)?.optional && !isFilled(f.key) && !pendingForStep(f.key) && !haltedForStep(f.key) && !skippedOptionalSteps[f.key] && (!isRepeating(f.key) || repeatLocalCount(f.key) === 0)"
                    type="button"
                    x-bind:aria-label="@js(__('filament-qr-code::ui.queue_skip')) + ' ' + f.label"
                    @click.stop="skipOptionalStep(f.key)"
                    class="rounded-md border border-gray-300 px-2 py-0.5 text-[11px] font-semibold text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                >
                    {{ __('filament-qr-code::ui.queue_skip') }}
                </button>
            @endif
        </div>

        @include('filament-qr-code::components.sequence.step-value')
    </div>

    @if(($scanPayload['offline'] ?? null) === 'queue')
        <template x-if="haltedForStep(f.key)">
            <div
                data-qr-part="sequence.step-halted"
                class="fi-qr-sequence-step-halted-bar"
            >
                <div class="fi-qr-sequence-step-halted-info">
                    <span class="fi-qr-queue-code" x-text="haltedForStep(f.key)?.code ?? ''"></span>
                    <span class="fi-qr-sequence-step-halted-reason" x-text="haltedForStep(f.key)?.failure?.message || options.scanFailedMessage"></span>
                </div>
                <div class="fi-qr-sequence-step-halted-actions">
                    <button
                        type="button"
                        class="fi-qr-queue-link"
                        x-bind:aria-label="queueText('queueRetryAria', { code: haltedForStep(f.key)?.code ?? '' })"
                        @click.stop="retryHaltedStep(f.key)"
                    >
                        {{ __('filament-qr-code::ui.queue_retry') }}
                    </button>
                    <button
                        type="button"
                        class="fi-qr-queue-link"
                        x-bind:aria-label="queueText('queueSkipAria', { code: haltedForStep(f.key)?.code ?? '' })"
                        @click.stop="skipHaltedStep(f.key)"
                    >
                        {{ __('filament-qr-code::ui.queue_skip') }}
                    </button>
                    <button
                        type="button"
                        class="fi-qr-queue-link fi-qr-queue-link-danger"
                        x-bind:aria-label="queueText('queueDiscardAria', { code: haltedForStep(f.key)?.code ?? '' })"
                        @click.stop="discardHaltedStep(f.key)"
                    >
                        {{ __('filament-qr-code::ui.queue_discard') }}
                    </button>
                </div>
            </div>
        </template>
    @endif
</div>
