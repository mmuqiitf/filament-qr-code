{{--
    Offline queue (queueWhenOffline()): scans held in the browser, replay
    progress, the paused prompt, the scans the server refused (Retry / Discard)
    and the submit-guard notice. Alpine state comes from resources/js/queue-ui.js.
    Parts: queue, queue.status, queue.headline, queue.held, queue.progress,
    queue.failed, queue.failed-item, queue.submit-notice.
--}}
<div
    data-qr-part="queue"
    class="fi-qr-queue"
    x-show="queueView() !== 'idle' || failedScans.length > 0 || submitNotice !== ''"
    x-cloak
>
    <div
        data-qr-part="queue.status"
        x-show="queueView() !== 'idle'"
        x-cloak
        class="fi-qr-queue-status"
        x-bind:data-tone="queueView() === 'syncing' ? 'primary' : (queueView() === 'synced' ? 'success' : 'warning')"
    >
        <span class="fi-qr-queue-icon" aria-hidden="true">
            <x-filament::loading-indicator x-show="queueView() === 'syncing'" x-cloak />
            <x-filament::icon icon="heroicon-m-check-circle" x-show="queueView() === 'synced'" x-cloak />
            <x-filament::icon icon="heroicon-m-clock" x-show="['offline', 'retrying', 'waiting'].includes(queueView())" x-cloak />
            <x-filament::icon icon="heroicon-m-exclamation-triangle" x-show="queueView() === 'paused'" x-cloak />
        </span>

        <div class="fi-qr-queue-body">
            <p data-qr-part="queue.headline" class="fi-qr-queue-headline" x-text="queueHeadline()"></p>
            <p class="fi-qr-queue-detail" x-show="queueDetail() !== ''" x-cloak x-text="queueDetail()"></p>

            <progress
                data-qr-part="queue.progress"
                class="fi-qr-queue-progress"
                x-show="queueView() === 'syncing'"
                x-cloak
                x-bind:value="queueProgress().value"
                x-bind:max="queueProgress().max"
                x-bind:aria-label="queueHeadline()"
            ></progress>

            <ul data-qr-part="queue.held" class="fi-qr-queue-held" x-show="queuePreview().length > 0" x-cloak>
                <template x-for="scan in queuePreview()" :key="scan.id">
                    <li x-text="scan.code"></li>
                </template>
                <li x-show="queuedCount > queuePreview().length" x-cloak aria-hidden="true">…</li>
            </ul>
        </div>

        <div class="fi-qr-queue-actions" x-show="queueView() === 'paused'" x-cloak>
            <x-filament::button type="button" size="sm" color="warning" x-show="queuePaused === 'session_expired'" x-cloak @click="reloadPage()">
                {{ __('filament-qr-code::ui.queue_reload') }}
            </x-filament::button>
            <x-filament::button type="button" size="sm" color="gray" x-show="queuePaused === 'unauthorized'" x-cloak @click="resumeQueue()">
                {{ __('filament-qr-code::ui.queue_retry') }}
            </x-filament::button>
        </div>
    </div>

    <div
        data-qr-part="queue.failed"
        x-show="failedScans.length > 0"
        x-cloak
        role="group"
        x-bind:aria-label="queueText('queueFailedTitle', { count: failedScans.length })"
        class="fi-qr-queue-failed"
    >
        <div class="fi-qr-queue-failed-head">
            <p class="fi-qr-queue-headline" x-text="queueText('queueFailedTitle', { count: failedScans.length })"></p>
            <x-filament::button type="button" size="xs" color="gray" x-show="failedScans.length > 1" x-cloak @click="discardAllFailed()">
                {{ __('filament-qr-code::ui.queue_discard_all') }}
            </x-filament::button>
        </div>

        <ul class="fi-qr-queue-failed-list">
            <template x-for="entry in failedScans" :key="entry.id">
                <li data-qr-part="queue.failed-item" x-bind:data-scan-id="entry.id">
                    <div class="fi-qr-queue-failed-text">
                        <span class="fi-qr-queue-code" x-text="entry.code"></span>
                        <span class="fi-qr-queue-detail" x-text="entry.text"></span>
                    </div>
                    <div class="fi-qr-queue-actions">
                        <x-filament::button type="button" size="xs" color="gray" x-bind:aria-label="queueText('queueRetryAria', { code: entry.code })" @click="retryFailed(entry.id)">
                            {{ __('filament-qr-code::ui.queue_retry') }}
                        </x-filament::button>
                        <x-filament::button type="button" size="xs" color="danger" x-bind:aria-label="queueText('queueDiscardAria', { code: entry.code })" @click="discardFailed(entry.id)">
                            {{ __('filament-qr-code::ui.queue_discard') }}
                        </x-filament::button>
                    </div>
                </li>
            </template>
        </ul>
    </div>

    <p
        data-qr-part="queue.submit-notice"
        role="alert"
        x-show="submitNotice !== ''"
        x-cloak
        x-text="submitNotice"
        class="fi-qr-queue-notice"
    ></p>
</div>
