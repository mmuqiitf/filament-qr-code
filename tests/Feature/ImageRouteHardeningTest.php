<?php

declare(strict_types=1);

use Illuminate\Routing\Middleware\SubstituteBindings;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\URL;
use Mmuqiitf\FilamentQrCode\FilamentQrCodeServiceProvider;
use Mmuqiitf\FilamentQrCode\Http\Middleware\ThrottleQrImage;
use Mmuqiitf\FilamentQrCode\Services\QrCodeService;
use Mmuqiitf\FilamentQrCode\Tables\Columns\QrColumn;

beforeEach(function () {
    QrCodeService::flushRenderCache();
    QrColumn::flushDataUriCache();
});

function hardenedLogo(string $dir = 'inside'): string
{
    return (string) realpath(__DIR__.'/../Fixtures/logos/'.$dir.'/logo.png');
}

it('does not start a session or mark the image publicly cacheable', function () {
    $response = $this->get(URL::signedRoute('filamentQrCode.image', ['data' => 'COOKIE']));

    $response->assertOk()
        ->assertHeader('X-Content-Type-Options', 'nosniff')
        ->assertHeader('Cache-Control', 'immutable, max-age=86400, private')
        ->assertHeader('Content-Security-Policy', "default-src 'none'; sandbox");

    expect($response->headers->getCookies())->toBe([]);
});

it('rejects colours with multiple leading hashes', function () {
    $this->get(URL::signedRoute('filamentQrCode.image', ['data' => 'C', 'foreground' => '####fff']))->assertStatus(422);
    $this->get(URL::signedRoute('filamentQrCode.barcode', ['data' => '12345', 'foreground' => '####fff']))->assertStatus(422);
});

it('keeps 1.0.0 behaviour when no hardening is configured', function () {
    $url = QrColumn::make('qr')->data('DEFAULTS')->getModalUrl();

    expect($url)->not->toContain('expires=');

    $this->get($url)
        ->assertOk()
        ->assertHeader('Cache-Control', 'immutable, max-age=86400, private')
        ->assertHeaderMissing('X-RateLimit-Limit');

    foreach (range(1, 3) as $_) {
        $this->get($url)->assertOk();
    }

    $this->get(URL::signedRoute('filamentQrCode.image', ['data' => 'X', 'foreground' => '#fff']))->assertOk();
    $this->get(URL::signedRoute('filamentQrCode.image', ['data' => 'X', 'logo' => hardenedLogo('outside')]))->assertOk();
});

it('signs expiring URLs and caps max-age when a ttl is set', function () {
    config()->set('qr-code.image_route.ttl', 10);

    $url = QrColumn::make('qr')->data('TTL')->getModalUrl();

    expect($url)->toContain('expires=');
    $this->get($url)->assertOk()->assertHeader('Cache-Control', 'immutable, max-age=600, private');

    $this->travel(11)->minutes();
    $this->get($url)->assertForbidden();
});

it('handles fractional minute ttls instead of truncating to non-expiring URLs', function () {
    config()->set('qr-code.image_route.ttl', 0.5);

    $url = QrColumn::make('qr')->data('TTL-HALF')->getModalUrl();

    expect($url)->toContain('expires=');
    $this->get($url)->assertOk()->assertHeader('Cache-Control', 'immutable, max-age=30, private');

    $this->travel(31)->seconds();
    $this->get($url)->assertForbidden();

    config()->set('qr-code.image_route.ttl', 1.5);
    $url90 = QrColumn::make('qr')->data('TTL-90')->getModalUrl();
    $this->get($url90)->assertOk()->assertHeader('Cache-Control', 'immutable, max-age=90, private');
});

it('never raises max-age above a day for long ttls', function () {
    config()->set('qr-code.image_route.ttl', 60 * 24 * 7);

    $this->get(QrColumn::make('qr')->data('TTL')->getModalUrl())
        ->assertHeader('Cache-Control', 'immutable, max-age=86400, private');
});

it('throttles the image route when configured', function () {
    config()->set('qr-code.image_route.throttle', '2,1');
    $url = URL::signedRoute('filamentQrCode.image', ['data' => 'THROTTLE']);

    foreach (range(1, 2) as $_) {
        $this->get($url)->assertOk();
    }

    $this->get($url)->assertStatus(429);
});

it('rejects non #rrggbb colours when strict colours are on', function (array $params) {
    config()->set('qr-code.image_route.strict_colors', true);

    $this->get(URL::signedRoute('filamentQrCode.image', ['data' => 'C', ...$params]))->assertStatus(422);
})->with([
    'named' => [['foreground' => 'red']],
    'short hex' => [['background' => '#fff']],
    'no hash' => [['foreground' => '000000']],
    'bad digits' => [['foreground' => '#zzzzzz']],
]);

it('accepts #rrggbb colours when strict colours are on', function () {
    config()->set('qr-code.image_route.strict_colors', true);

    $this->get(URL::signedRoute('filamentQrCode.image', ['data' => 'C', 'foreground' => '#0F172A', 'background' => '#ffffff']))
        ->assertOk();
});

it('returns 422 for a logo outside the base paths on the image route', function () {
    config()->set('qr-code.generator.logo_base_paths', [dirname(hardenedLogo())]);

    $this->get(URL::signedRoute('filamentQrCode.image', ['data' => 'L', 'logo' => hardenedLogo('outside')]))->assertStatus(422);
    $this->get(URL::signedRoute('filamentQrCode.image', ['data' => 'L', 'logo' => hardenedLogo()]))
        ->assertOk()->assertHeader('Content-Type', 'image/png');
});

it('skips a disallowed logo in inline renders and logs a warning', function () {
    config()->set('qr-code.generator.logo_base_paths', [dirname(hardenedLogo())]);
    Log::spy();

    $guarded = QrCodeService::make()->logo(hardenedLogo('outside'))->generate('INLINE')->getRaw();
    QrCodeService::flushRenderCache();
    $plain = QrCodeService::make()->format('png')->errorCorrection('H')->generate('INLINE')->getRaw();

    $pixels = function (string $png): string {
        ob_start();
        imagepng(imagecreatefromstring($png));

        return md5((string) ob_get_clean());
    };

    expect($pixels($guarded))->toBe($pixels($plain));
    Log::shouldHaveReceived('warning')->withArgs(fn (string $message) => str_contains($message, 'logo_base_paths'))->once();
});

it('reports hardening state in the doctor', function () {
    $this->withoutMockingConsoleOutput();

    Artisan::call('qr-code:doctor');
    expect(Artisan::output())->toContain('[INFO] qr-code.generator.logo_base_paths is not set');

    config()->set('qr-code.generator.logo_base_paths', ['/definitely/missing/dir']);

    Artisan::call('qr-code:doctor');
    expect(Artisan::output())->toContain('[WARN] Logo base path does not exist: /definitely/missing/dir');
});

it('answers 422 for an unparseable colour by default instead of a 500', function (string $color) {
    $this->get(URL::signedRoute('filamentQrCode.image', ['data' => 'C', 'foreground' => $color]))->assertStatus(422);
})->with(['red', '#12', '#gggggg', '#1234']);

it('still accepts short and long hex colours by default', function (string $color) {
    $this->get(URL::signedRoute('filamentQrCode.image', ['data' => 'C', 'foreground' => $color]))->assertOk();
})->with(['#fff', '#0f172a', '0f172a']);

it('accepts lowercase ec levels and turns WriterException into 422', function () {
    $this->get(URL::signedRoute('filamentQrCode.image', ['data' => 'LOWER-EC', 'ec' => 'q']))->assertOk();

    // High EC byte-mode QR capacity is 1273 bytes; 2000 bytes passes max:2000 validation and throws WriterException.
    $this->get(URL::signedRoute('filamentQrCode.image', ['data' => str_repeat('A', 2000), 'ec' => 'H']))
        ->assertStatus(422);
});

it('answers 422 instead of redirecting for any invalid input', function (array $params) {
    $this->get(URL::signedRoute('filamentQrCode.image', $params))
        ->assertStatus(422);
})->with([
    'missing data' => [['size' => 200]],
    'size too big' => [['data' => 'X', 'size' => 5000]],
    'bad format' => [['data' => 'X', 'format' => 'gif']],
    'bad ec' => [['data' => 'X', 'ec' => 'Z']],
    'long colour' => [['data' => 'X', 'background' => '#ffffffff']],
]);

it('signs and throttles both image routes by default and filters invalid config middleware', function () {
    $expected = ['signed', ThrottleQrImage::class];

    expect(Route::getRoutes()->getByName('filamentQrCode.image')->gatherMiddleware())->toBe($expected)
        ->and(Route::getRoutes()->getByName('filamentQrCode.barcode')->gatherMiddleware())->toBe($expected);

    config()->set('qr-code.image_route.middleware', [SubstituteBindings::class, 5, '']);

    $provider = new class(app()) extends FilamentQrCodeServiceProvider
    {
        /** @return list<string> */
        public function extraImageRouteMiddleware(): array
        {
            return $this->imageRouteMiddleware();
        }
    };

    expect($provider->extraImageRouteMiddleware())->toBe([SubstituteBindings::class]);
});

it('serves locked SVG bytes and rejects unsigned or tampered image URLs', function () {
    $url = URL::signedRoute('filamentQrCode.image', [
        'data' => 'GOLDEN-1.0.0', 'size' => 240, 'margin' => 1,
        'format' => 'svg', 'foreground' => '#0f172a', 'background' => '#f8fafc', 'ec' => 'Q',
    ]);

    $response = $this->get($url);
    $fixture = __DIR__.'/../Fixtures/golden/http/image-route-svg.svg';

    if (getenv('QR_GOLDEN_UPDATE') === '1') {
        @mkdir(dirname($fixture), 0777, true);
        file_put_contents($fixture, $response->getContent());
    }

    $response->assertOk()
        ->assertHeader('Content-Type', 'image/svg+xml')
        ->assertHeader('Cache-Control', 'immutable, max-age=86400, private');

    expect($response->getContent())->toBe(file_get_contents($fixture));

    $unsigned = URL::signedRoute('filamentQrCode.image', ['data' => 'GOLDEN-1.0.0']);
    $this->get(str_replace('GOLDEN', 'TAMPER', $unsigned))->assertForbidden();
    $this->get(route('filamentQrCode.image', ['data' => 'GOLDEN-1.0.0']))->assertForbidden();
});
