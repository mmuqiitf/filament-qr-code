<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Enums;

/** What happens when a form is submitted while the offline queue still holds scans. */
enum QueueSubmitGuard: string
{
    /** Stop the submit and say why. The default: the held scans would be left out of the saved record. */
    case Block = 'block';

    /** Ask the operator to confirm, then submit without the held scans. */
    case Warn = 'warn';

    /** Submit as usual. */
    case Off = 'off';
}
