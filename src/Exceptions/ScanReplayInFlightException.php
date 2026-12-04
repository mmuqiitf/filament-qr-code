<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Exceptions;

use RuntimeException;

/**
 * Another request still holds this scan id. The callback did not run.
 * Retry; a false return from ScanReplay::once() means the id was already finished, not this.
 */
class ScanReplayInFlightException extends RuntimeException
{
    public function __construct(public string $scanId)
    {
        parent::__construct("Scan id [{$scanId}] is still being processed.");
    }
}
