<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Support;

use Mmuqiitf\FilamentQrCode\Rendering\QrZipArchiver;

/**
 * Kept for backwards compatibility; delegates to QrZipArchiver.
 *
 * @deprecated Use {@see QrZipArchiver::pack()} instead. Scheduled for removal in 2.0.
 *
 * @internal Not covered by semver; may change in any release.
 */
class QrZipArchive
{
    /**
     * Pack pre-rendered QR binaries into a ZIP archive.
     *
     * @param  array<string, string>  $files  filename => raw image bytes
     */
    public static function fromFiles(array $files): string
    {
        @trigger_error(
            'Mmuqiitf\\FilamentQrCode\\Support\\QrZipArchive::fromFiles() is deprecated and will be removed in 2.0. Use Mmuqiitf\\FilamentQrCode\\Rendering\\QrZipArchiver::pack() instead.',
            E_USER_DEPRECATED,
        );

        return (new QrZipArchiver)->pack($files);
    }
}
