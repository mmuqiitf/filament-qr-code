<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Tables\Columns;

use Filament\Tables\Columns\Column;
use Illuminate\Support\Facades\URL;
use Mmuqiitf\FilamentQrCode\Concerns\HasBarcodeOptions;
use Mmuqiitf\FilamentQrCode\Exceptions\InvalidBarcodeException;
use Mmuqiitf\FilamentQrCode\Support\ImageRouteSupport;
use Throwable;

/**
 * Table column that shows a compact 1D or 2D barcode of its state or data()
 * through the signed filamentQrCode.barcode route. Defaults are bar
 * width 1, 32px high and no text line.
 */
class BarcodeColumn extends Column
{
    use HasBarcodeOptions {
        getBarcodeRender as protected renderInlineBarcode;
    }

    protected string $view = 'filament-qr-code::components.barcode-column';

    protected bool|\Closure $embedded = false;

    /**
     * Embed the barcode as a data URI instead of loading the signed
     * filamentQrCode.barcode route. The signed URL stays the default.
     * This is not Filament's Column::inline() layout flag (fi-inline).
     */
    public function embedded(bool|\Closure $condition = true): static
    {
        $this->embedded = $condition;

        return $this;
    }

    public function isEmbedded(): bool
    {
        return (bool) $this->evaluate($this->embedded);
    }

    /**
     * View data whose image is a signed URL. Falls back to a data URI when
     * the route cannot be signed, or when embedded() is on. Forms and
     * infolists stay inline.
     *
     * @internal Used by the package views.
     *
     * @return array{uri: string, alt: string, extension: string, error: ?string}
     */
    public function getBarcodeRender(): array
    {
        $data = $this->getBarcodeData();
        if ($data === null || $data === '') {
            return $this->emptyBarcodeRender();
        }

        $spec = $this->getBarcodeRenderSpec();

        try {
            $text = $spec->encodedText($data);
        } catch (InvalidBarcodeException $e) {
            return $this->invalidBarcodeRender($e);
        }

        if ($this->isEmbedded()) {
            return $this->renderInlineBarcode();
        }

        try {
            $params = $spec->toSignedParams($data);
            $ttlSeconds = ImageRouteSupport::ttlSeconds();
            $uri = $ttlSeconds !== null
                ? URL::temporarySignedRoute('filamentQrCode.barcode', now()->addSeconds($ttlSeconds), $params)
                : URL::signedRoute('filamentQrCode.barcode', $params);
        } catch (Throwable) {
            return $this->renderInlineBarcode();
        }

        return [
            'uri' => $uri,
            'alt' => $spec->type->getLabel().' barcode: '.$text,
            'extension' => $spec->format->getExtension(),
            'error' => null,
        ];
    }

    protected function getDefaultBarWidth(): int
    {
        return 1;
    }

    protected function getDefaultBarHeight(): int
    {
        return 32;
    }

    protected function getDefaultShowText(): bool
    {
        return false;
    }

    protected function getDefaultDownloadable(): bool
    {
        return false;
    }
}
