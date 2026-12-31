{{--
    Offline queue (queueWhenOffline()): a quiet text line under the field.
    A coloured dot says the state, the words say the rest. Failed scans sit
    behind a "Failed" link. Alpine state comes from resources/js/offline/queue-ui.js.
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
    <p
        data-qr-part="queue.status"
        class="fi-qr-queue-line"
        x-show="queueView() !== 'idle'"
        x-cloak
        x-bind:data-tone="queueTone()"
        x-bind:data-view="queueView()"
    >
        <span class="fi-qr-queue-dot" aria-hidden="true"></span>
        <span data-qr-part="queue.headline" class="fi-qr-queue-headline" x-text="queueHeadline()"></span>
        <span data-qr-part="queue.badge" class="fi-qr-queue-count" x-show="queueBadge() !== ''" x-cloak x-text="queueBadge()"></span>
        <button type="button" class="fi-qr-queue-link" x-show="queueView() === 'paused' && queuePaused === 'session_expired'" x-cloak @click="reloadPage()">
            {{ __('filament-qr-code::ui.queue_reload') }}
        </button>
        <button type="button" class="fi-qr-queue-link" x-show="queueView() === 'paused' && queuePaused === 'unauthorized'" x-cloak @click="resumeQueue()">
            {{ __('filament-qr-code::ui.queue_retry') }}
        </button>
    </p>

    <button
        type="button"
        data-qr-part="queue.failed-toggle"
        class="fi-qr-queue-line fi-qr-queue-toggle"
        data-tone="danger"
        x-show="failedScans.length > 0"
        x-cloak
        x-bind:aria-expanded="failedOpen ? 'true' : 'false'"
        x-bind:aria-controls="$id('qr-queue-failed')"
        @click="toggleFailed()"
    >
        <span class="fi-qr-queue-dot" aria-hidden="true"></span>
        <span>{{ __('filament-qr-code::ui.queue_failed') }}</span>
        <span class="fi-qr-queue-count" x-text="failedScans.length"></span>
        <x-filament::icon :icon="\Filament\Support\Icons\Heroicon::ChevronDown" :size="\Filament\Support\Enums\IconSize::Medium" class="fi-qr-queue-chevron" aria-hidden="true" />
    </button>

    <div data-qr-part="queue.failed-bulk" class="fi-qr-queue-failed-actions fi-qr-queue-failed-bulk" x-show="failedOpen && failedScans.length > 1" x-cloak>
        <button type="button" class="fi-qr-queue-link" @click="retryAllFailed()">
            {{ __('filament-qr-code::ui.queue_retry_all') }}
        </button>
        <button type="button" class="fi-qr-queue-link fi-qr-queue-link-danger" @click="discardAllFailed()">
            {{ __('filament-qr-code::ui.queue_discard_all') }}
        </button>
    </div>

    <ul data-qr-part="queue.failed" class="fi-qr-queue-failed" x-bind:id="$id('qr-queue-failed')" x-show="failedOpen && failedScans.length > 0" x-cloak>
        <template x-for="entry in failedScans" :key="entry.id">
            <li data-qr-part="queue.failed-item" x-bind:data-scan-id="entry.id">
                <div class="fi-qr-queue-failed-main">
                    <span class="fi-qr-queue-code" x-text="entry.code"></span>
                    <span class="fi-qr-queue-reason" x-text="entry.text" x-bind:title="entry.text"></span>
                </div>
                <div class="fi-qr-queue-failed-actions">
                    <button type="button" class="fi-qr-queue-link" x-bind:aria-label="queueText('queueRetryAria', { code: entry.code })" @click="retryFailed(entry.id)">
                        {{ __('filament-qr-code::ui.queue_retry') }}
                    </button>
                    <button type="button" class="fi-qr-queue-link fi-qr-queue-link-danger" x-bind:aria-label="queueText('queueDiscardAria', { code: entry.code })" @click="discardFailed(entry.id)">
                        {{ __('filament-qr-code::ui.queue_discard') }}
                    </button>
                </div>
            </li>
        </template>
    </ul>

    <p data-qr-part="queue.submit-notice" class="fi-qr-queue-notice" role="alert" x-show="submitNotice !== ''" x-cloak>
        <x-filament::icon :icon="\Filament\Support\Icons\Heroicon::ExclamationCircle" :size="\Filament\Support\Enums\IconSize::Medium" aria-hidden="true" />
        <span x-text="submitNotice"></span>
    </p>
</div>
