<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Support;

/**
 * The translated strings the browser shows or announces, keyed by their
 * scan-payload option name. resources/js/messages.js holds the en fallbacks
 * for components mounted without a payload.
 *
 * @internal
 */
final class ScanMessages
{
    private const Camera = [
        'insecureMessage' => 'filament-qr-code::ui.camera_needs_secure_context',
        'fileScanFailedMessage' => 'filament-qr-code::ui.file_scan_failed',
        'decoderFailedMessage' => 'filament-qr-code::ui.camera_decoder_failed',
        'cameraUnavailableMessage' => 'filament-qr-code::ui.camera_unavailable',
        'noCamerasMessage' => 'filament-qr-code::ui.camera_none_found',
        'cameraStartFailedMessage' => 'filament-qr-code::ui.camera_start_failed',
        'offlineBlockedMessage' => 'filament-qr-code::ui.offline_blocked',
    ];

    private const Announcements = [
        'duplicateMessage' => 'filament-qr-code::ui.duplicate_codes',
        'addedAnnouncement' => 'filament-qr-code::ui.announce_added',
        'stepAddedAnnouncement' => 'filament-qr-code::ui.announce_step_added',
        'completedAnnouncement' => 'filament-qr-code::ui.announce_completed',
        'rejectedAnnouncement' => 'filament-qr-code::ui.announce_rejected',
    ];

    private const ScannerAnnouncements = [
        'fieldAddedAnnouncement' => 'filament-qr-code::ui.announce_field_added',
        'rejectedAnnouncement' => 'filament-qr-code::ui.announce_rejected',
        'scanRejectedMessage' => 'filament-qr-code::ui.scan_rejected',
    ];

    private const Checks = [
        'scanFailedMessage' => 'filament-qr-code::ui.scan_failed',
    ];

    private const Queue = [
        'queueHeldMessage' => 'filament-qr-code::ui.queue_held',
        'queueHeldSingleMessage' => 'filament-qr-code::ui.queue_held_single',
        'queueOfflineMessage' => 'filament-qr-code::ui.queue_offline',
        'queueRetryingMessage' => 'filament-qr-code::ui.queue_retrying',
        'queueSyncingMessage' => 'filament-qr-code::ui.queue_syncing',
        'queueSyncedMessage' => 'filament-qr-code::ui.queue_synced',
        'queueSentMessage' => 'filament-qr-code::ui.queue_sent',
        'queueFailedTitle' => 'filament-qr-code::ui.queue_failed_title',
        'queueFailedLabel' => 'filament-qr-code::ui.queue_failed',
        'queueExpiredMessage' => 'filament-qr-code::ui.queue_expired',
        'queueSessionExpiredMessage' => 'filament-qr-code::ui.queue_session_expired',
        'queueUnauthorizedMessage' => 'filament-qr-code::ui.queue_unauthorized',
        'queueRetryAria' => 'filament-qr-code::ui.queue_retry_aria',
        'queueSkipAria' => 'filament-qr-code::ui.queue_skip_aria',
        'queueDiscardAria' => 'filament-qr-code::ui.queue_discard_aria',
        'queueHaltedMessage' => 'filament-qr-code::ui.queue_halted',
        'queueHeldAnnouncement' => 'filament-qr-code::ui.queue_announce_held',
        'queueHaltedAnnouncement' => 'filament-qr-code::ui.queue_announce_halted',
        'queueSentAnnouncement' => 'filament-qr-code::ui.queue_announce_sent',
        'queueSentFailedAnnouncement' => 'filament-qr-code::ui.queue_announce_sent_failed',
        'queueSubmitBlockedMessage' => 'filament-qr-code::ui.queue_submit_blocked',
        'queueSubmitWarnMessage' => 'filament-qr-code::ui.queue_submit_warn',
        'queueCloseBlockedMessage' => 'filament-qr-code::ui.queue_close_blocked',
        'queueCloseWarnMessage' => 'filament-qr-code::ui.queue_close_warn',
        'repeatFullMessage' => 'filament-qr-code::ui.repeat_full',
        'repeatNeedsCodesMessage' => 'filament-qr-code::ui.repeat_needs_codes',
    ];

    private const Collector = [
        'maxItemsMessage' => 'filament-qr-code::ui.collector_max_items',
        'csvImportSummary' => 'filament-qr-code::ui.csv_import_summary',
        'csvImportSuccess' => 'filament-qr-code::ui.csv_import_success',
        'csvRejectedRow' => 'filament-qr-code::ui.csv_rejected_row',
    ];

    private const MultiCode = [
        'batchAddedAnnouncement' => 'filament-qr-code::ui.announce_batch_added',
    ];

    /** @return array<string, string> */
    public static function forCamera(): array
    {
        return self::translate(self::Camera);
    }

    /** @return array<string, string> */
    public static function forAnnouncements(): array
    {
        return self::translate(self::Announcements);
    }

    /** @return array<string, string> */
    public static function forScannerAnnouncements(): array
    {
        return self::translate(self::ScannerAnnouncements);
    }

    public static function scanFailed(): string
    {
        return self::translate(self::Checks)['scanFailedMessage'];
    }

    /** @return array<string, string> */
    public static function forQueue(): array
    {
        return self::translate(self::Queue);
    }

    /** @return array<string, string> */
    public static function forCollector(): array
    {
        return self::translate(self::Collector);
    }

    /** @return array<string, string> */
    public static function forMultiCode(): array
    {
        return self::translate(self::MultiCode);
    }

    /**
     * Option name => ui key (without the namespace) of every message.
     *
     * @return array<string, string>
     */
    public static function keys(): array
    {
        return array_map(
            fn (string $key): string => substr($key, strlen('filament-qr-code::ui.')),
            [...self::Camera, ...self::Announcements, ...self::ScannerAnnouncements, ...self::Checks, ...self::Queue, ...self::Collector, ...self::MultiCode],
        );
    }

    /**
     * @param  array<string, string>  $keys
     * @return array<string, string>
     */
    private static function translate(array $keys): array
    {
        return array_map(fn (string $key): string => (string) __($key), $keys);
    }
}
