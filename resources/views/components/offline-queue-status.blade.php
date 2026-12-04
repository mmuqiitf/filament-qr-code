{{--
    Offline queue (queueWhenOffline()): one quiet status pill (waiting, sending,
    sent, paused), a "Failed" disclosure with Retry / Discard per scan, and the
    submit-guard notice. Alpine state comes from resources/js/queue-ui.js.
    Parts: queue, queue.status, queue.headline, queue.badge, queue.failed-toggle,
    queue.failed, queue.failed-item, queue.submit-notice.
--}}
<div
    data-qr-part="queue"
    class="fi-qr-queue"
    x-id="['qr-queue-failed']"
    x-show="queueView() !== 'idle' || failedScans.length > 0 || submitNotice !== ''"
    x-cloak
>
    <div class="fi-qr-queue-bar" x-show="queueView() !== 'idle' || failedScans.length > 0" x-cloak>
        <div
            data-qr-part="queue.status"
            class="fi-qr-queue-pill"
            x-show="queueView() !== 'idle'"
            x-cloak
            x-bind:data-tone="queueTone()"
            x-bind:data-view="queueView()"
        >
            <span class="fi-qr-queue-icon" aria-hidden="true">
                <x-filament::loading-indicator x-show="queueView() === 'syncing'" x-cloak />
                <x-filament::icon icon="heroicon-m-check-circle" x-show="queueView() === 'synced'" x-cloak />
                <x-filament::icon icon="heroicon-m-signal-slash" x-show="queueView() === 'offline'" x-cloak />
                <x-filament::icon icon="heroicon-m-clock" x-show="['retrying', 'waiting'].includes(queueView())" x-cloak />
                <x-filament::icon icon="heroicon-m-exclamation-triangle" x-show="queueView() === 'paused'" x-cloak />
            </span>

            <span data-qr-part="queue.headline" class="fi-qr-queue-text" x-text="queueHeadline()"></span>
            <span data-qr-part="queue.badge" class="fi-qr-queue-badge" x-show="queueBadge() !== ''" x-cloak x-text="queueBadge()"></span>

            <button type="button" class="fi-qr-queue-action" x-show="queueView() === 'paused' && queuePaused === 'session_expired'" x-cloak @click="reloadPage()">
                {{ __('filament-qr-code::ui.queue_reload') }}
            </button>
            <button type="button" class="fi-qr-queue-action" x-show="queueView() === 'paused' && queuePaused === 'unauthorized'" x-cloak @click="resumeQueue()">
                {{ __('filament-qr-code::ui.queue_retry') }}
            </button>
        </div>

        <button
            type="button"
            data-qr-part="queue.failed-toggle"
            class="fi-qr-queue-pill fi-qr-queue-toggle"
            data-tone="danger"
            x-show="failedScans.length > 0"
            x-cloak
            x-bind:aria-expanded="failedOpen ? 'true' : 'false'"
            x-bind:aria-controls="$id('qr-queue-failed')"
            @click="toggleFailed()"
        >
            <span class="fi-qr-queue-icon" aria-hidden="true">
                <x-filament::icon icon="heroicon-m-exclamation-circle" />
            </span>
            <span class="fi-qr-queue-text">{{ __('filament-qr-code::ui.queue_failed') }}</span>
            <span class="fi-qr-queue-badge" x-text="failedScans.length"></span>
            <span class="fi-qr-queue-chevron" aria-hidden="true">
                <x-filament::icon icon="heroicon-m-chevron-down" />
            </span>
        </button>
    </div>

    <ul
        data-qr-part="queue.failed"
        class="fi-qr-queue-failed"
        x-bind:id="$id('qr-queue-failed')"
        x-show="failedOpen && failedScans.length > 0"
        x-cloak
    >
        <template x-for="entry in failedScans" :key="entry.id">
            <li data-qr-part="queue.failed-item" x-bind:data-scan-id="entry.id">
                <span class="fi-qr-queue-code" x-text="entry.code"></span>
                <span class="fi-qr-queue-reason" x-text="entry.text"></span>
                <span class="fi-qr-queue-actions">
                    <x-filament::icon-button
                        icon="heroicon-m-arrow-path"
                        color="gray"
                        size="sm"
                        :label="__('filament-qr-code::ui.queue_retry')"
                        :tooltip="__('filament-qr-code::ui.queue_retry')"
                        x-bind:aria-label="queueText('queueRetryAria', { code: entry.code })"
                        @click="retryFailed(entry.id)"
                    />
                    <x-filament::icon-button
                        icon="heroicon-m-x-mark"
                        color="danger"
                        size="sm"
                        :label="__('filament-qr-code::ui.queue_discard')"
                        :tooltip="__('filament-qr-code::ui.queue_discard')"
                        x-bind:aria-label="queueText('queueDiscardAria', { code: entry.code })"
                        @click="discardFailed(entry.id)"
                    />
                </span>
            </li>
        </template>
    </ul>

    <p data-qr-part="queue.submit-notice" class="fi-qr-queue-notice" role="alert" x-show="submitNotice !== ''" x-cloak>
        <x-filament::icon icon="heroicon-m-exclamation-circle" aria-hidden="true" />
        <span x-text="submitNotice"></span>
    </p>
</div>
