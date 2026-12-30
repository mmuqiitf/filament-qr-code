<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Tables\Columns;

use Closure;
use Filament\Tables\Columns\Column;
use Illuminate\Support\Facades\URL;
use Mmuqiitf\FilamentQrCode\Concerns\HasQrRendering;
use Mmuqiitf\FilamentQrCode\Enums\QrFormat;
use Mmuqiitf\FilamentQrCode\Services\QrCodeService;
use Mmuqiitf\FilamentQrCode\Support\ImageRouteSupport;
use Mmuqiitf\FilamentQrCode\Support\QrRenderSpec;

class QrColumn extends Column
{
    use HasQrRendering;

    protected string $view = 'filament-qr-code::components.qr-column';

    protected string|Closure|null $qrData = null;

    protected int|Closure $thumbnailSize = 48;

    protected int|Closure $modalSize = 250;

    protected int|Closure $margin = 1;

    protected QrFormat|string|Closure $format = QrFormat::Svg;

    protected string|Closure $foregroundColor = '#000000';

    protected string|Closure $backgroundColor = '#ffffff';

    protected string|Closure|null $errorCorrectionLevel = null;

    protected string|Closure|null $logoPath = null;

    protected int|Closure $logoSize = 50;

    protected bool|Closure $canPreview = true;

    protected bool|Closure $canDownload = true;

    protected bool|Closure $lazyModal = true;

    /** Error-correction level: L, M, Q or H. */
    public function errorCorrection(string|Closure|null $level): static
    {
        $this->errorCorrectionLevel = $level;

        return $this;
    }

    /** Embed a logo image in the centre (forces PNG). */
    public function logo(string|Closure|null $path, int|Closure $size = 50): static
    {
        $this->logoPath = $path;
        $this->logoSize = $size;

        return $this;
    }

    /** Value to encode; a closure receives the record. Defaults to the column state. */
    public function data(string|Closure|null $data): static
    {
        $this->qrData = $data;

        return $this;
    }

    /** Thumbnail size in pixels inside the table cell. */
    public function thumbnailSize(int|Closure $size): static
    {
        $this->thumbnailSize = $size;

        return $this;
    }

    /** Alias of thumbnailSize(). */
    public function size(int|Closure $size): static
    {
        return $this->thumbnailSize($size);
    }

    /** Size in pixels of the click-to-enlarge preview. */
    public function modalSize(int|Closure $size): static
    {
        $this->modalSize = $size;

        return $this;
    }

    /** Quiet-zone margin in modules. */
    public function margin(int|Closure $margin): static
    {
        $this->margin = $margin;

        return $this;
    }

    /** Render as SVG or PNG. */
    public function format(QrFormat|string|Closure $format): static
    {
        $this->format = $format;

        return $this;
    }

    /** Foreground colour as hex. */
    public function color(string|Closure $hexColor): static
    {
        $this->foregroundColor = $hexColor;

        return $this;
    }

    /** Background colour as hex. */
    public function backgroundColor(string|Closure $hexColor): static
    {
        $this->backgroundColor = $hexColor;

        return $this;
    }

    /** Open a larger preview modal on click. */
    public function previewable(bool|Closure $condition = true): static
    {
        $this->canPreview = $condition;

        return $this;
    }

    /** Offer a download from the preview modal. */
    public function downloadable(bool|Closure $condition = true): static
    {
        $this->canDownload = $condition;

        return $this;
    }

    /**
     * Load the large preview on demand via a signed image URL instead of
     * inlining a second base64 data-URI per row. Disable with
     * ->lazyModal(false) to restore the eager (BC) behavior.
     */
    public function lazyModal(bool|Closure $condition = true): static
    {
        $this->lazyModal = $condition;

        return $this;
    }

    public function isLazyModal(): bool
    {
        return (bool) $this->evaluate($this->lazyModal);
    }

    public function getQrData(): ?string
    {
        $data = $this->evaluate($this->qrData);
        if ($data !== null) {
            return (string) $data;
        }

        $state = $this->getState();

        return is_scalar($state) ? (string) $state : null;
    }

    public function getThumbnailDataUri(): string
    {
        $data = $this->getQrData();
        if ($data === null || $data === '') {
            return '';
        }

        return $this->buildDataUri($data, (int) $this->evaluate($this->thumbnailSize), (int) $this->evaluate($this->margin));
    }

    public function getModalDataUri(): string
    {
        $data = $this->getQrData();
        if ($data === null || $data === '') {
            return '';
        }

        return $this->buildDataUri($data, (int) $this->evaluate($this->modalSize), (int) $this->evaluate($this->margin));
    }

    /**
     * Signed on-demand URL for the large preview. Tables render only the
     * small thumbnail inline; the modal image downloads when opened, so a
     * 25-row page encodes 25 small QRs instead of 50 mixed-size ones.
     *
     * The signed params carry the full render spec (logo included), so the
     * lazy preview matches the eager render exactly.
     */
    public function getModalUrl(): string
    {
        $data = $this->getQrData();
        if ($data === null || $data === '') {
            return '';
        }

        try {
            $params = $this->getRenderSpec((int) $this->evaluate($this->modalSize))->toSignedParams($data);
            $ttlSeconds = ImageRouteSupport::ttlSeconds();

            return $ttlSeconds !== null
                ? URL::temporarySignedRoute('filamentQrCode.image', now()->addSeconds($ttlSeconds), $params)
                : URL::signedRoute('filamentQrCode.image', $params);
        } catch (\Throwable) {
            return $this->getModalDataUri();
        }
    }

    /**
     * Clear the in-process data-URI cache shared by every QrColumn.
     * Octane already does this between requests, tasks, and ticks. Call it
     * in tests and in other long-running workers.
     */
    public static function flushDataUriCache(): void
    {
        QrCodeService::flushRenderCache();
    }

    /** @internal Returns an internal render spec; use the component setters. */
    public function getRenderSpec(int $size): QrRenderSpec
    {
        $format = $this->evaluate($this->format);

        return new QrRenderSpec(
            size: $size,
            margin: (int) $this->evaluate($this->margin),
            foreground: (string) $this->evaluate($this->foregroundColor),
            background: (string) $this->evaluate($this->backgroundColor),
            format: $format instanceof QrFormat || is_string($format) ? $format : null,
            errorCorrection: $this->errorCorrectionLevel === null ? null : (string) $this->evaluate($this->errorCorrectionLevel),
            logoPath: $this->logoPath === null ? null : (string) $this->evaluate($this->logoPath),
            logoSize: (int) $this->evaluate($this->logoSize),
        );
    }

    protected function buildDataUri(string $data, int $size, int $margin): string
    {
        return $this->getRenderSpec($size)->toDataUri($data);
    }

    public function isPreviewable(): bool
    {
        return (bool) $this->evaluate($this->canPreview);
    }

    /**
     * A previewable column owns its click (open the preview modal), so it must
     * not be wrapped in the row's record link: nested anchors break the modal
     * and the download link. The record URL still applies to other cells.
     */
    public function isClickDisabled(): bool
    {
        return $this->isPreviewable() || parent::isClickDisabled();
    }

    public function isDownloadable(): bool
    {
        return (bool) $this->evaluate($this->canDownload);
    }

    public function getThumbnailSize(): int
    {
        return (int) $this->evaluate($this->thumbnailSize);
    }

    public function getModalExtension(): string
    {
        $logo = $this->logoPath === null ? null : $this->evaluate($this->logoPath);

        if (is_string($logo) && $logo !== '') {
            return 'png';
        }

        $format = $this->evaluate($this->format);

        if ($format instanceof QrFormat) {
            return $format->getExtension();
        }

        if (is_string($format)) {
            return strtolower($format) === 'png' ? 'png' : 'svg';
        }

        return 'svg';
    }
}
