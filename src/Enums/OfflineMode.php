<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Enums;

/** What a camera surface does when the browser is offline. */
enum OfflineMode: string
{
    /** Show a banner. Local scans still update state; server checks still run and can fail. */
    case Banner = 'banner';

    /** Show the banner and reject new scans until the browser is online again. */
    case Block = 'block';

    /**
     * Show the banner and keep server-checked scans in the browser while the
     * server cannot be reached, then send them in order once it can. Each scan
     * carries an id, so a scan the server already applied is not applied twice.
     * Supports QrScanner, collectors, GS1 listeners, and statically linear,
     * static optional(), bounded repeat(n), or open-ended repeat() scan
     * sequences; dynamic/continuous sequences block, and collectors with no
     * item check and no handleCollectorScan() hook show the banner.
     */
    case Queue = 'queue';

    /** No banner and no extra rejection. */
    case Off = 'off';
}
