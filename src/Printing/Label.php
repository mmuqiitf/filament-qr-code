<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Printing;

use Mmuqiitf\FilamentQrCode\Enums\BarcodeType;
use Mmuqiitf\FilamentQrCode\Enums\QrFormat;
use Mmuqiitf\FilamentQrCode\Gs1\DigitalLink;
use Mmuqiitf\FilamentQrCode\Gs1\ElementString;
use Mmuqiitf\FilamentQrCode\Services\BarcodeService;
use Mmuqiitf\FilamentQrCode\Services\QrCodeService;

/**
 * One cell on a label sheet: an optional QR, an optional barcode, and text.
 */
final class Label
{
    protected ?string $qrPayload = null;

    protected ?string $barcodePayload = null;

    protected BarcodeType $barcodeType = BarcodeType::Code128;

    protected ?string $captionText = null;

    protected ?string $headingText = null;

    protected int $qrSize = 80;

    protected int $qrMargin = 0;

    protected ?string $qrErrorCorrection = null;

    protected ?int $barcodeBarWidth = null;

    protected ?int $barcodeHeight = null;

    protected ?int $barcodeMargin = null;

    protected ?bool $showBarcodeText = null;

    protected string $foregroundColor = '#000000';

    protected string $backgroundColor = '#ffffff';

    /** Start a blank label. */
    public static function make(): self
    {
        return new self;
    }

    /** Encode this string as a QR code. */
    public function qr(?string $data): self
    {
        $this->qrPayload = self::nullableString($data);

        return $this;
    }

    /**
     * Encode an uncompressed GS1 Digital Link URI as the QR payload.
     *
     * @param  ElementString|array<int|string, mixed>  $elements
     */
    public function digitalLink(ElementString|array $elements, ?string $domain = null): self
    {
        $this->qrPayload = DigitalLink::build($elements, $domain);

        return $this;
    }

    /** Draw a barcode of this symbology, including 2D types. */
    public function barcode(?string $data, BarcodeType|string $type = BarcodeType::Code128): self
    {
        $this->barcodePayload = self::nullableString($data);
        $this->barcodeType = $type instanceof BarcodeType ? $type : BarcodeType::from(strtolower($type));

        return $this;
    }

    /** Text under the symbols. */
    public function caption(?string $text): self
    {
        $this->captionText = self::nullableString($text);

        return $this;
    }

    /** Text above the symbols. */
    public function heading(?string $text): self
    {
        $this->headingText = self::nullableString($text);

        return $this;
    }

    /** QR module size in pixels (default 80). */
    public function qrSize(int $pixels): self
    {
        $this->qrSize = $pixels;

        return $this;
    }

    /** QR quiet-zone margin in modules (default 0). */
    public function qrMargin(int $modules): self
    {
        $this->qrMargin = max(0, $modules);

        return $this;
    }

    /** QR error-correction level: L, M, Q, or H (null uses generator default). */
    public function qrErrorCorrection(?string $level): self
    {
        $this->qrErrorCorrection = self::nullableString($level);

        return $this;
    }

    /** Narrowest barcode bar (or 2D module) width in pixels (null uses 2 for 2D, 1 for 1D). */
    public function barcodeBarWidth(?int $pixels): self
    {
        $this->barcodeBarWidth = $pixels === null ? null : max(1, $pixels);

        return $this;
    }

    /** 1D barcode height in pixels (null uses 24). */
    public function barcodeHeight(?int $pixels): self
    {
        $this->barcodeHeight = $pixels === null ? null : max(10, $pixels);

        return $this;
    }

    /** Barcode quiet-zone margin in modules (null uses the symbology default). */
    public function barcodeMargin(?int $modules): self
    {
        $this->barcodeMargin = $modules === null ? null : max(0, $modules);

        return $this;
    }

    /** Toggle human-readable text under the barcode (null uses BarcodeService default). */
    public function showBarcodeText(?bool $show = true): self
    {
        $this->showBarcodeText = $show;

        return $this;
    }

    /** Foreground colour as hex for QR and barcode symbols (default #000000). */
    public function color(string $hexColor): self
    {
        $this->foregroundColor = $hexColor;

        return $this;
    }

    /** Background colour as hex for QR and barcode symbols (default #ffffff). */
    public function backgroundColor(string $hexColor): self
    {
        $this->backgroundColor = $hexColor;

        return $this;
    }

    /** The string encoded in the QR, including a Digital Link URI. */
    public function qrPayload(): ?string
    {
        return $this->qrPayload;
    }

    public function getCaption(): ?string
    {
        return $this->captionText;
    }

    public function getHeading(): ?string
    {
        return $this->headingText;
    }

    public function isEmpty(): bool
    {
        return $this->qrPayload === null && $this->barcodePayload === null;
    }

    /** Data URI for the QR `<img>`, or null when there is no QR. */
    public function qrDataUri(?QrFormat $format = null): ?string
    {
        if ($this->qrPayload === null) {
            return null;
        }

        $service = (new QrCodeService)
            ->size($this->qrSize)
            ->margin($this->qrMargin)
            ->color($this->foregroundColor)
            ->backgroundColor($this->backgroundColor)
            ->format($format ?? QrFormat::Svg);

        if ($this->qrErrorCorrection !== null) {
            $service->errorCorrection($this->qrErrorCorrection);
        }

        return $service->generate($this->qrPayload)->toDataUri();
    }

    /** Data URI for the barcode `<img>`, or null when there is no barcode. */
    public function barcodeDataUri(?QrFormat $format = null): ?string
    {
        if ($this->barcodePayload === null) {
            return null;
        }

        $service = (new BarcodeService)
            ->type($this->barcodeType)
            ->color($this->foregroundColor)
            ->backgroundColor($this->backgroundColor)
            ->format($format ?? QrFormat::Svg);

        if ($this->barcodeType->isTwoDimensional()) {
            $service->barWidth($this->barcodeBarWidth ?? 2);
        } else {
            $service->height($this->barcodeHeight ?? 24)->barWidth($this->barcodeBarWidth ?? 1);
        }

        if ($this->barcodeMargin !== null) {
            $service->margin($this->barcodeMargin);
        }

        if ($this->showBarcodeText !== null) {
            $service->showText($this->showBarcodeText);
        }

        return $service->generate($this->barcodePayload)->toDataUri();
    }

    protected static function nullableString(?string $value): ?string
    {
        if ($value === null) {
            return null;
        }

        $value = trim($value);

        return $value === '' ? null : $value;
    }
}
