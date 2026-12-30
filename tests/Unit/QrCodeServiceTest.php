<?php

declare(strict_types=1);

use Illuminate\Cache\ArrayStore;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Mmuqiitf\FilamentQrCode\Enums\QrFormat;
use Mmuqiitf\FilamentQrCode\Rendering\HexColor;
use Mmuqiitf\FilamentQrCode\Rendering\QrCaptionCompositor;
use Mmuqiitf\FilamentQrCode\Services\QrCodeService;

it('can generate an SVG QR code', function () {
    $service = QrCodeService::make()
        ->format(QrFormat::Svg)
        ->size(200)
        ->margin(2)
        ->color('#000000')
        ->backgroundColor('#ffffff')
        ->generate('https://filamentphp.com');

    $raw = $service->getRaw();
    expect($raw)
        ->toBeString()
        ->toContain('<svg')
        ->toContain('</svg>');

    $dataUri = $service->toDataUri();
    expect($dataUri)
        ->toStartWith('data:image/svg+xml;base64,');
});

it('can generate a PNG QR code', function () {
    $service = QrCodeService::make()
        ->format(QrFormat::Png)
        ->size(150)
        ->margin(1)
        ->generate('TEST-PAYLOAD-12345');

    $raw = $service->getRaw();
    expect($raw)->toBeString();

    // Check PNG signature header (\x89PNG)
    expect(str_starts_with($raw, "\x89PNG\r\n\x1a\n"))->toBeTrue();

    $dataUri = $service->toDataUri();
    expect($dataUri)->toStartWith('data:image/png;base64,');
});

it('can generate a PNG with text overlay', function () {
    $service = QrCodeService::make()
        ->size(200)
        ->withText('BATCH-9999', 14, '#111827')
        ->generate('BATCH-9999');

    $raw = $service->getRaw();
    expect(str_starts_with($raw, "\x89PNG\r\n\x1a\n"))->toBeTrue();
});

it('can create a streamed download response', function () {
    $response = QrCodeService::make()
        ->format(QrFormat::Svg)
        ->fileName('custom-qr')
        ->generate('DOWNLOAD_TEST')
        ->download();

    expect($response->headers->get('content-type'))->toBe('image/svg+xml')
        ->and($response->headers->get('content-disposition'))->toContain('attachment')
        ->and($response->headers->get('content-disposition'))->toContain('custom-qr.svg');
});

it('supports custom font path and graceful GD fallback for text overlay', function () {
    $service = QrCodeService::make()
        ->size(180)
        ->font('non-existent-font.ttf')
        ->withText('FALLBACK-TEST', 12)
        ->generate('FALLBACK-TEST');

    $raw = $service->getRaw();
    expect(str_starts_with($raw, "\x89PNG\r\n\x1a\n"))->toBeTrue();
});

it('logs a warning when GD bitmap fallback renders non-ASCII UTF-8 caption text', function () {
    Log::spy();

    $canvas = imagecreatetruecolor(80, 80);
    $white = imagecolorallocate($canvas, 255, 255, 255);
    imagefill($canvas, 0, 0, $white);
    ob_start();
    imagepng($canvas);
    $png = (string) ob_get_clean();
    $canvas = null;

    $compositor = new QrCaptionCompositor;
    $method = new ReflectionMethod($compositor, 'withGd');
    $rendered = $method->invoke($compositor, $png, 'Café', 12, '#000000', '#ffffff');

    expect(str_starts_with($rendered, "\x89PNG\r\n\x1a\n"))->toBeTrue();
    Log::shouldHaveReceived('warning')
        ->once()
        ->withArgs(fn (string $message): bool => str_contains($message, 'GD bitmap font') && str_contains($message, 'non-ASCII'));
});

it('keeps PNG output when format is set after withText', function () {
    $dataUri = QrCodeService::make()
        ->withText('LATE-FORMAT', 14, '#111827')
        ->format(QrFormat::Svg)
        ->generate('LATE-FORMAT')
        ->toDataUri();

    expect($dataUri)->toStartWith('data:image/png;base64,');
});

it('keeps PNG output when format is set after logo', function () {
    $dataUri = QrCodeService::make()
        ->logo('non-existent-logo.png')
        ->format(QrFormat::Svg)
        ->generate('LOGO-FORMAT-ORDER')
        ->toDataUri();

    expect($dataUri)->toStartWith('data:image/png;base64,');
});

it('rejects invalid hex colors instead of silently rendering black', function () {
    expect(fn () => QrCodeService::make()->color('not-a-color')->generate('X'))
        ->toThrow(InvalidArgumentException::class, "Invalid hex color [not-a-color]. Expected 3 or 6 hex digits, e.g. '#0f172a'.");

    expect(fn () => QrCodeService::make()->backgroundColor('#zzz')->generate('X'))
        ->toThrow(InvalidArgumentException::class, "Invalid hex color [zzzzzz]. Expected 3 or 6 hex digits, e.g. '#0f172a'.");
});

it('reads cached QR renders from L2 and L1 stores instead of re-rendering', function () {
    $spy = new class extends ArrayStore
    {
        /** @var list<string> */
        public array $writes = [];

        public function put($key, $value, $seconds): bool
        {
            $this->writes[] = (string) $key;

            return parent::put($key, $value, $seconds);
        }

        public function forever($key, $value): bool
        {
            $this->writes[] = (string) $key;

            return parent::forever($key, $value);
        }
    };

    Cache::extend('qr_render_spy', fn () => Cache::repository($spy));
    config()->set('cache.stores.qr_render_spy', ['driver' => 'qr_render_spy']);
    QrCodeService::cacheStore('qr_render_spy');
    QrCodeService::persistentCache(true);
    QrCodeService::flushRenderCache();

    try {
        QrCodeService::make()->size(200)->generate('CACHE-SENTINEL')->getRaw();
        $renderKey = collect($spy->writes)->first(fn (string $key): bool => str_contains($key, ':render:'));
        expect($renderKey)->not->toBeNull();

        // Replace L2 with a sentinel and drop L1 to prove generate() reads L2.
        $spy->forever((string) $renderKey, '<svg>CACHED-QR-SENTINEL</svg>');
        QrCodeService::flushRenderCache();
        expect(QrCodeService::make()->size(200)->generate('CACHE-SENTINEL')->getRaw())->toBe('<svg>CACHED-QR-SENTINEL</svg>');

        // Clear L2 to prove generate() now reads from L1.
        $spy->flush();
        expect(QrCodeService::make()->size(200)->generate('CACHE-SENTINEL')->getRaw())->toBe('<svg>CACHED-QR-SENTINEL</svg>');
    } finally {
        QrCodeService::cacheStore(null);
        QrCodeService::flushRenderCache();
    }
});

it('widens the caption canvas so long captions are not cut off', function () {
    $png = QrCodeService::make()
        ->size(180)
        ->withText('Official Product SKU Verification QR')
        ->generate('PRD-1001')
        ->getRaw();

    $image = imagecreatefromstring($png);
    $width = imagesx($image);
    $height = imagesy($image);

    // Clipped text touches the canvas edges; fitted text leaves them blank.
    $inkOnEdges = 0;
    for ($y = 180; $y < $height; $y++) {
        foreach ([0, $width - 1] as $x) {
            $pixel = imagecolorsforindex($image, imagecolorat($image, $x, $y));
            $inkOnEdges += $pixel['red'] < 200 ? 1 : 0;
        }
    }

    expect($width)->toBeGreaterThan(180)
        ->and($inkOnEdges)->toBe(0)
        ->and(imagecolorsforindex($image, imagecolorat($image, 0, 0)))->toMatchArray(['red' => 255, 'green' => 255, 'blue' => 255]);
});

it('keeps short-caption canvases at the QR width', function () {
    $png = QrCodeService::make()->size(180)->withText('OK')->generate('PRD-1001')->getRaw();

    expect(imagesx(imagecreatefromstring($png)))->toBe(180);
});

it('preserves a prior font() call when withText() omits fontPath', function () {
    $service = QrCodeService::make()->font('/tmp/custom.ttf')->withText('HELLO');
    $reflection = new ReflectionProperty($service, 'fontPath');

    expect($reflection->getValue($service))->toBe('/tmp/custom.ttf');
});

it('sanitizes slashes and control characters in download() and stream() filenames', function () {
    $service = QrCodeService::make()->generate('PRD-1001');

    expect($service->download("ACME/123\\456\n")->headers->get('Content-Disposition'))
        ->toContain('ACME-123-456.svg')
        ->and($service->stream('///')->headers->get('Content-Disposition'))
        ->toContain('qrcode.svg');
});

it('normalizes bare and short hex colors for ImagickPixel compatibility', function () {
    expect(HexColor::normalize('0f172a'))->toBe('#0f172a')
        ->and(HexColor::normalize('#fff'))->toBe('#ffffff')
        ->and(HexColor::normalize('0F172A'))->toBe('#0f172a');
});
