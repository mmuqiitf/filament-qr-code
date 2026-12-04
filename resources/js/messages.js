/**
 * English fallbacks for every user-facing string, keyed by scan-payload
 * option name. The server sends the translated `filament-qr-code::ui.*`
 * strings in the payload (Support\ScanMessages); these apply only when a
 * component mounts without one. A Pest test keeps them equal to the en file.
 */
export const fallbackMessages = Object.freeze({
    insecureMessage: 'Camera needs a secure context: serve this page over https or open it on localhost, then allow camera access.',
    fileScanFailedMessage: 'No barcode or QR code found in the selected image.',
    decoderFailedMessage: 'Failed to load the camera decoder.',
    cameraUnavailableMessage: 'Camera access denied or unavailable.',
    noCamerasMessage: 'No camera devices detected on this system.',
    cameraStartFailedMessage: 'Failed to start the camera.',
    offlineBlockedMessage: 'Scanning is blocked while this page is offline.',
    duplicateMessage: 'Duplicate codes are not allowed.',
    addedAnnouncement: 'Added :code (:count items)',
    stepAddedAnnouncement: 'Added :code to :step',
    fieldAddedAnnouncement: 'Added :code to :field',
    completedAnnouncement: 'Sequence complete.',
    rejectedAnnouncement: 'Rejected: :reason',
    scanRejectedMessage: 'This code was rejected.',
    scanFailedMessage: 'The scan could not be checked. Please try again.',
    queueHeldMessage: 'Scans waiting to send: :count',
    queueHeldSingleMessage: 'Held, waiting to send: :code',
    queueOfflineDetail: 'Saved on this device. They are sent automatically when the connection returns.',
    queueRetryingDetail: 'The server could not be reached. Trying again shortly.',
    queueSyncingMessage: 'Sending :current of :total',
    queueSyncedMessage: 'Held scans sent: :count',
    queueFailedTitle: 'Scans not applied: :count',
    queueExpiredMessage: 'Not sent in time, so it was dropped.',
    queueSessionExpiredMessage: 'Your session has expired. Reload the page to sign in again. Waiting scans are kept.',
    queueUnauthorizedMessage: 'You are not allowed to send these scans right now. Waiting scans are kept.',
    queueRetryAria: 'Retry scan :code',
    queueDiscardAria: 'Discard scan :code',
    queueHeldAnnouncement: 'Held :code. It will be sent automatically.',
    queueSentAnnouncement: 'Held scans sent: :count.',
    queueSentFailedAnnouncement: 'Held scans sent: :count. Not applied: :failed. Review them below the field.',
    queueSubmitBlockedMessage: 'Scans are still waiting to be sent (:count). Wait until they are sent, then save.',
    queueSubmitWarnMessage: 'Scans are still waiting to be sent (:count). Saving now leaves them out. Save anyway?',
    maxItemsMessage: 'Maximum of :max items reached.',
    csvImportSummary: 'Imported :added row(s), :rejected rejected.',
    csvImportSuccess: 'Imported :added row(s).',
    csvRejectedRow: 'Row :row (:code): :reason',
});

/** The payload's messages over the fallbacks; undefined or empty values fall back. */
export function messagesFrom(options = {}) {
    return Object.fromEntries(Object.entries(fallbackMessages).map(([name, fallback]) => {
        const value = options[name];

        return [name, typeof value === 'string' && value !== '' ? value : fallback];
    }));
}
