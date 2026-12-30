<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Support;

use Illuminate\Support\Carbon;
use Throwable;

/**
 * Who a scan was sent as: the client's scan id, and when the scan happened if
 * the browser held it back (queued) and sent it later. Events and onScanned()
 * callbacks receive it as $replay when the browser sent a scan id.
 */
final readonly class ScanReplayContext
{
    private const UuidPattern = '/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\z/i';

    /** Create replay context from a validated scan UUID and optional ISO 8601 UTC queue timestamp. */
    public function __construct(
        /** The UUID the browser generated when the code was scanned. */
        public string $scanId,
        /** When the code was scanned (ISO 8601, UTC), as claimed by the browser; null for a scan sent straight away. */
        public ?string $queuedAt = null,
    ) {}

    /** Null when there is no valid scan id: the scan is then processed like any other, with no deduplication. */
    public static function fromClient(?string $scanId, ?string $queuedAt = null): ?self
    {
        if ($scanId === null || preg_match(self::UuidPattern, $scanId) !== 1) {
            return null;
        }

        return new self(strtolower($scanId), self::normalizeTime($queuedAt));
    }

    /** True when the browser held the scan back and sent it later. */
    public function replayed(): bool
    {
        return $this->queuedAt !== null;
    }

    /**
     * Keys added to QrCodeScanned::$context, and so to the audit log.
     *
     * @return array{scan_id: string, queued_at: ?string, replayed: bool}
     */
    public function toContext(): array
    {
        return ['scan_id' => $this->scanId, 'queued_at' => $this->queuedAt, 'replayed' => $this->replayed()];
    }

    /** @internal The claimed scan time as a date, for the replay-window check. */
    public function queuedAtTime(): ?Carbon
    {
        return $this->queuedAt === null ? null : Carbon::parse($this->queuedAt);
    }

    private static function normalizeTime(?string $value): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }

        try {
            $time = Carbon::parse($value)->utc();
        } catch (Throwable) {
            return null;
        }

        // The browser's clock can run ahead of the server's; never claim a future scan.
        $now = Carbon::now()->utc();

        return ($time->greaterThan($now) ? $now : $time)->toIso8601ZuluString();
    }
}
