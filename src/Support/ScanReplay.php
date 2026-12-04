<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Support;

use Closure;

/**
 * Makes your own side effect exactly-once per scan id: inserting a row,
 * decrementing stock, calling an API. The scan funnels already skip
 * onScanned() and the events for a scan id they have seen; use this in
 * code they do not cover (a collector's host handler, a Collect Action).
 */
final class ScanReplay
{
    /**
     * Run $callback unless $scanId was already finished in $scope. Returns true
     * when it ran, false when that id was already finished. A null or malformed
     * id always runs, so the same code works for scans sent without an id. If
     * another request still holds the id, throws ScanReplayInFlightException
     * instead of returning false: false does not mean "still running". If
     * $callback throws, the id is released and a retry runs it again.
     *
     * Take $scanId from the $scanId or $replay argument of onScanned(), or
     * from ScanAccepted::$replay. $scope names what the callback does, so two
     * different side effects for one scan do not block each other.
     */
    public static function once(?string $scanId, Closure $callback, string $scope = 'default'): bool
    {
        return app(ScanReplayGuard::class)->once($scanId, $callback, $scope);
    }
}
