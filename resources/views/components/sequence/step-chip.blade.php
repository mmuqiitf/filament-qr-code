<div data-qr-part="sequence.step-chip"
    aria-hidden="true"
    class="fi-qr-sequence-step-chip w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold"
    :class="haltedForStep(f.key)
        ? 'fi-qr-sequence-chip-halted'
        : (isStepCompleteLocally(f.key)
            ? 'bg-success-500 text-white'
            : (pendingForStep(f.key)
                ? 'fi-qr-sequence-chip-pending'
                : (isStepCurrent(idx) ? 'bg-primary-100 text-primary-700 dark:bg-primary-950 dark:text-primary-300' : 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300')))"
>
    <span x-show="!isStepCompleteLocally(f.key)" x-text="idx + 1"></span>
    <svg x-show="isStepCompleteLocally(f.key)" class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3">
        <path stroke-linecap="round" stroke-linejoin="round" d="m4.5 12.75 6 6 9-13.5" />
    </svg>
    <span
        data-qr-part="sequence.sticky-pin"
        x-show="isSticky(f.key)"
        x-cloak
        class="fi-qr-sequence-sticky-pin"
    ></span>
</div>
