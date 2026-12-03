<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Support;

/**
 * Handed to the scan handler run by ScanReplayGuard. A handler whose outcome
 * came from a transient failure calls dontRemember(), so the same scan id can
 * be sent again and processed for real.
 *
 * @internal Not covered by semver.
 */
final class ScanReplayAttempt
{
    private bool $remember = true;

    public function dontRemember(): void
    {
        $this->remember = false;
    }

    public function shouldRemember(): bool
    {
        return $this->remember;
    }
}
