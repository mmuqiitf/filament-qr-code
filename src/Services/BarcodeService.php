<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Services;

use Illuminate\Support\Facades\Response;
use Mmuqiitf\FilamentQrCode\Enums\BarcodeType;
use Mmuqiitf\FilamentQrCode\Enums\QrFormat;
use Mmuqiitf\FilamentQrCode\Exceptions\InvalidBarcodeException;
use Mmuqiitf\FilamentQrCode\Rendering\BarcodeRenderer;
use Mmuqiitf\FilamentQrCode\Rendering\BarcodeRenderOptions;
use Mmuqiitf\FilamentQrCode\Rendering\BarcodeSymbol;
use Mmuqiitf\FilamentQrCode\Rendering\QrRenderCache;
use RuntimeException;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Fluent builder for barcodes (Code 128, EAN-13, EAN-8, UPC-A, Code 39,
 * ITF-14, GS1-128, Data Matrix, GS1 DataMatrix, PDF417 and compact
 * PDF417), the barcode counterpart of QrCodeService.
 */
class BarcodeService
{
    private const CACHE_ENVELOPE_PREFIX = "\0fqc-bc1\0";

    protected BarcodeType $type = BarcodeType::Code128;

    protected QrFormat $format = QrFormat::Svg;

    protected int $barWidth = 2;

    protected int $height = 60;

    protected ?int $margin = null;

    protected string $foregroundColor = '#000000';

    protected string $backgroundColor = '#ffffff';

    protected ?bool $showText = null;

    protected int $fontSize = 14;

    protected ?string $fontPath = null;

    protected string $fileName = 'barcode';

    protected string $rawResult = '';

    protected string $text = '';

    /** Start a fresh barcode render. */
    public static function make(): self
    {
        return new self;
    }

    /** Symbology to draw; Code 128 by default. */
    public function type(BarcodeType|string $type): self
    {
        $this->type = $type instanceof BarcodeType ? $type : BarcodeType::from(strtolower($type));

        return $this;
    }

    /** Output SVG (default) or PNG. */
    public function format(QrFormat|string $format): self
    {
        $this->format = is_string($format) ? (QrFormat::tryFrom(strtolower($format)) ?? QrFormat::Svg) : $format;

        return $this;
    }

    /** Width in pixels of the narrowest bar (one module). For 2D types this is the module size. */
    public function barWidth(int $pixels): self
    {
        $this->barWidth = max(1, $pixels);

        return $this;
    }

    /** Bar height in pixels, not counting the text line. Ignored for 2D types, which size themselves from barWidth() and the symbol rows. */
    public function height(int $pixels): self
    {
        $this->height = max(10, $pixels);

        return $this;
    }

    /** Quiet zone in modules; null uses the type default. 2D types apply it on all four sides. */
    public function margin(?int $modules): self
    {
        $this->margin = $modules === null ? null : max(0, $modules);

        return $this;
    }

    /** Bar and text colour as hex. */
    public function color(string $hexColor): self
    {
        $this->foregroundColor = $hexColor;

        return $this;
    }

    /** Background colour as hex. */
    public function backgroundColor(string $hexColor): self
    {
        $this->backgroundColor = $hexColor;

        return $this;
    }

    /** Print the human-readable value under the symbol. On by default for 1D types, off for 2D. */
    public function showText(bool $condition = true): self
    {
        $this->showText = $condition;

        return $this;
    }

    /** Font size in pixels of the human-readable text. */
    public function fontSize(int $pixels): self
    {
        $this->fontSize = max(6, $pixels);

        return $this;
    }

    /** TrueType font file for the PNG text line (Imagick only; GD uses a bitmap font). */
    public function font(?string $fontPath): self
    {
        $this->fontPath = $fontPath;

        return $this;
    }

    /** File name used by download() and stream(). */
    public function fileName(string $fileName): self
    {
        $this->fileName = $fileName;

        return $this;
    }

    /**
     * Encode and render the value.
     *
     * @throws InvalidBarcodeException when the value doesn't fit the type
     */
    public function generate(string $data): self
    {
        $options = $this->toRenderOptions($data);

        $cached = QrRenderCache::resolve()->remember(
            $options->cacheKey(),
            static function () use ($options): string {
                $symbol = BarcodeSymbol::encode($options->type, $options->data);
                $raw = (new BarcodeRenderer)->renderSymbol($symbol, $options);

                return self::encodeCacheEnvelope($symbol->text, $raw);
            },
        );

        [$raw, $text] = self::decodeCacheEnvelope($cached);
        $this->text = $text ?? BarcodeSymbol::encode($this->type, $data)->text;
        $this->rawResult = $raw;

        return $this;
    }

    private static function encodeCacheEnvelope(string $text, string $raw): string
    {
        return self::CACHE_ENVELOPE_PREFIX.strlen($text).':'.$text.':'.$raw;
    }

    /**
     * @return array{0: string, 1: ?string}
     */
    private static function decodeCacheEnvelope(string $cached): array
    {
        if (! str_starts_with($cached, self::CACHE_ENVELOPE_PREFIX)) {
            return [$cached, null];
        }

        $rest = substr($cached, strlen(self::CACHE_ENVELOPE_PREFIX));
        $colon = strpos($rest, ':');

        if ($colon === false) {
            return [$cached, null];
        }

        $lengthString = substr($rest, 0, $colon);

        if ($lengthString === '' || ! ctype_digit($lengthString)) {
            return [$cached, null];
        }

        $length = (int) $lengthString;
        $textStart = $colon + 1;
        $separatorOffset = $textStart + $length;

        if (strlen($rest) <= $separatorOffset || $rest[$separatorOffset] !== ':') {
            return [$cached, null];
        }

        return [
            substr($rest, $separatorOffset + 1),
            substr($rest, $textStart, $length),
        ];
    }

    /**
     * Check a value without rendering it.
     *
     * @throws InvalidBarcodeException
     */
    public static function validate(BarcodeType $type, string $data): void
    {
        BarcodeSymbol::encode($type, $data);
    }

    /** Check whether a value fits the symbology without throwing. */
    public static function isValid(BarcodeType $type, string $data): bool
    {
        try {
            self::validate($type, $data);

            return true;
        } catch (InvalidBarcodeException) {
            return false;
        }
    }

    public function getType(): BarcodeType
    {
        return $this->type;
    }

    public function getFormat(): QrFormat
    {
        return $this->format;
    }

    /** The human-readable value, check digit included (after generate()). */
    public function getText(): string
    {
        return $this->text;
    }

    /** Accessible name, e.g. "EAN-13 barcode: 4006381333931" (after generate()). */
    public function getAccessibleName(): string
    {
        return "{$this->type->getLabel()} barcode: {$this->text}";
    }

    /** The raw SVG or PNG bytes. */
    public function getRaw(): string
    {
        if ($this->rawResult === '') {
            throw new RuntimeException('Barcode has not been generated yet. Call generate() first.');
        }

        return $this->rawResult;
    }

    /** Render the barcode as a `data:` URI for `<img src>`. */
    public function toDataUri(): string
    {
        return 'data:'.$this->format->getMimeType().';base64,'.base64_encode($this->getRaw());
    }

    /** Render the barcode as a download response. */
    public function download(?string $fileName = null): StreamedResponse
    {
        return $this->respond($fileName, 'attachment');
    }

    /** Render the barcode as an inline image response. */
    public function stream(?string $fileName = null): StreamedResponse
    {
        return $this->respond($fileName, 'inline');
    }

    /** Clear the in-process render cache (shared with QR codes). */
    public static function flushRenderCache(): void
    {
        QrRenderCache::resolve()->flushMemory();
    }

    protected function toRenderOptions(string $data): BarcodeRenderOptions
    {
        return new BarcodeRenderOptions(
            data: $data,
            type: $this->type,
            format: $this->format,
            barWidth: $this->barWidth,
            height: $this->height,
            margin: $this->margin ?? $this->type->getDefaultMargin(),
            foregroundColor: $this->foregroundColor,
            backgroundColor: $this->backgroundColor,
            showText: $this->showText ?? $this->type->showsTextByDefault(),
            fontSize: $this->fontSize,
            fontPath: $this->fontPath,
        );
    }

    protected function respond(?string $fileName, string $disposition): StreamedResponse
    {
        $content = $this->getRaw();
        $name = $this->safeFileName($fileName);

        return Response::streamDownload(
            callback: static function () use ($content): void {
                echo $content;
            },
            name: $name.'.'.$this->format->getExtension(),
            headers: ['Content-Type' => $this->format->getMimeType()],
            disposition: $disposition,
        );
    }

    private function safeFileName(?string $fileName): string
    {
        $name = $fileName ?? $this->fileName;
        $name = (string) preg_replace('/[\/\\\\\x00-\x1f\x7f]+/', '-', $name);
        $name = trim($name, " \t.-");

        return $name !== '' ? $name : 'barcode';
    }
}
