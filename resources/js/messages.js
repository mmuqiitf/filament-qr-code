/**
 * English fallbacks for every user-facing string, keyed by scan-payload
 * option name. The server sends the translated `filament-qr-code::ui.*`
 * strings in the payload (Support\ScanMessages); these apply only when a
 * component mounts without one. A Pest test keeps them equal to the en file.
 */
export const fallbackMessages = Object.freeze({
    insecureMessage:
        'Camera needs a secure context: serve this page over https or open it on localhost, then allow camera access.',
    fileScanFailedMessage: 'No barcode or QR code found in the selected image.',
    decoderFailedMessage: 'Failed to load the camera decoder.',
    cameraUnavailableMessage: 'Camera access denied or unavailable.',
    noCamerasMessage: 'No camera devices detected on this system.',
    cameraStartFailedMessage: 'Failed to start the camera.',
    offlineBlockedMessage: 'Scanning is blocked while this page is offline.',
    duplicateMessage: 'Duplicate codes are not allowed.',
    addedAnnouncement: 'Added :code (:count items)',
    batchAddedAnnouncement: 'Added :added items (:count total)',
    stepAddedAnnouncement: 'Added :code to :step',
    fieldAddedAnnouncement: 'Added :code to :field',
    completedAnnouncement: 'Sequence complete.',
    rejectedAnnouncement: 'Rejected: :reason',
    scanRejectedMessage: 'This code was rejected.',
    scanFailedMessage: 'The scan could not be checked. Please try again.',
    queueHeldMessage: 'Waiting to send',
    queueHeldSingleMessage: 'Held, will send automatically',
    queueOfflineMessage: 'Offline. Scans are saved and sent later.',
    queueRetryingMessage: 'Retrying shortly',
    queueSyncingMessage: 'Sending :current of :total',
    queueSyncedMessage: 'All sent',
    queueSentMessage: 'Sent',
    queueFailedTitle: 'Scans not applied: :count',
    queueFailedLabel: 'Failed',
    queueExpiredMessage: 'Not sent in time, so it was dropped.',
    queueSessionExpiredMessage: 'Session expired. Waiting scans are kept.',
    queueUnauthorizedMessage: 'Not allowed to send right now. Waiting scans are kept.',
    queueRetryAria: 'Retry scan :code',
    queueSkipAria: 'Skip scan :code',
    queueDiscardAria: 'Discard scan :code',
    queueHaltedMessage: 'Paused on :step. Retry, skip, or discard.',
    queueHeldAnnouncement: 'Held :code. It will be sent automatically.',
    queueHaltedAnnouncement: 'Stopped on :step: :reason',
    queueSentAnnouncement: 'Held scans sent: :count.',
    queueSentFailedAnnouncement: 'Held scans sent: :count. Not applied: :failed. Review them below the field.',
    queueSubmitBlockedMessage: 'Scans are still waiting to be sent (:count). Wait until they are sent, then save.',
    queueSubmitWarnMessage: 'Scans are still waiting to be sent (:count). Saving now leaves them out. Save anyway?',
    queueCloseBlockedMessage: 'Scans are still waiting to be sent (:count). Keep this open until they are sent.',
    queueCloseWarnMessage:
        'Scans are still waiting to be sent (:count). Closing now stops sending them until you open this again. Close anyway?',
    repeatFullMessage: 'This step already has :count codes.',
    repeatNeedsCodesMessage: 'Scan at least :count code(s) before finishing this step.',
    maxItemsMessage: 'Maximum of :max items reached.',
    csvImportSummary: 'Imported :added row(s), :rejected rejected.',
    csvImportSuccess: 'Imported :added row(s).',
    csvRejectedRow: 'Row :row (:code): :reason',
});

/** The payload's messages over the fallbacks; undefined or empty values fall back. */
export function messagesFrom(options = {}) {
    return Object.fromEntries(
        Object.entries(fallbackMessages).map(([name, fallback]) => {
            const value = options[name];

            return [name, typeof value === 'string' && value !== '' ? value : fallback];
        }),
    );
}
