<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Contracts;

/**
 * Remembers which scan ids the server has already processed, so a scan the
 * browser sends again (a retry after a lost response, or a queued scan replayed
 * after a reconnect) is not applied twice. The default is CacheScanLedger;
 * bind your own implementation to ScanLedger::class to store the ids elsewhere.
 *
 * Keys are opaque, already scoped to the signed-in user and the component, and
 * safe to use as a cache key or a unique column value.
 */
interface ScanLedger
{
    /**
     * Reserve $key for the caller while it processes the scan. Return false
     * when another request holds it. The reservation must expire on its own
     * if the holder dies, and it must remember which caller owns it.
     */
    public function claim(string $key): bool;

    /**
     * The stored outcome of a finished scan, or null when none is recorded.
     *
     * @return array<string, mixed>|null
     */
    public function outcome(string $key): ?array;

    /**
     * Record the outcome of a finished scan and drop this caller's reservation.
     * Do not drop a reservation another caller acquired after this one expired.
     *
     * @param  array<string, mixed>  $outcome
     */
    public function complete(string $key, array $outcome): void;

    /**
     * Drop this caller's reservation without recording an outcome, so the scan
     * can be retried. A caller that does not hold $key must leave it alone.
     */
    public function release(string $key): void;
}
