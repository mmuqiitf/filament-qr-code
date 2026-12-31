<?php

declare(strict_types=1);

use Filament\Support\Assets\Asset;
use Filament\Support\Facades\FilamentAsset;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\File;
use Mmuqiitf\FilamentQrCode\Tests\Fixtures\NoLockTestStore;

/** @return list<Asset> */
function doctorPackageAssets(): array
{
    $package = ['mmuqiitf/filament-qr-code'];

    return [...FilamentAsset::getScripts($package, withCore: false), ...FilamentAsset::getStyles($package)];
}

function publishDoctorAssets(): void
{
    foreach (doctorPackageAssets() as $asset) {
        File::ensureDirectoryExists(dirname($asset->getPublicPath()));
        File::copy((string) $asset->getPath(), $asset->getPublicPath());
    }
}

beforeEach(function () {
    $this->originalPublicPath = public_path();
    $this->publicPath = sys_get_temp_dir().'/qr-doctor-public-'.uniqid();
    File::ensureDirectoryExists($this->publicPath);
    app()->usePublicPath($this->publicPath);

    // git checkout can write sources after the bundles; keep the
    // unrelated dist freshness check out of these assertions.
    $this->distMtimes = [];
    foreach ([
        'resources/dist/filament-qr-code.js',
        'resources/dist/filament-qr-code-decoder.js',
        'resources/dist/filament-qr-code-zxing.js',
        'resources/dist/filament-qr-code.css',
    ] as $bundle) {
        $path = __DIR__.'/../../'.$bundle;
        $this->distMtimes[$path] = (int) filemtime($path);
        touch($path, time() + 60);
    }
});

afterEach(function () {
    foreach ($this->distMtimes as $path => $mtime) {
        touch($path, $mtime);
    }
    app()->usePublicPath($this->originalPublicPath);
    File::deleteDirectory($this->publicPath);
});

it('reports install health through the doctor command', function () {
    publishDoctorAssets();

    $this->artisan('qr-code:doctor')
        ->assertSuccessful()
        ->expectsOutputToContain('PNG backend available')
        ->expectsOutputToContain('Compiled assets are newer than sources')
        ->expectsOutputToContain('Signed preview route registered')
        ->expectsOutputToContain('qr-code:doctor passed');
});

it('reports which PNG backends are loaded', function () {
    publishDoctorAssets();

    $imagick = extension_loaded('imagick') ? 'yes' : 'no';
    $gd = extension_loaded('gd') ? 'yes' : 'no';

    $backend = extension_loaded('gd') ? 'gd' : (extension_loaded('imagick') ? 'imagick' : 'none');

    $this->artisan('qr-code:doctor')
        ->assertSuccessful()
        ->expectsOutputToContain("PNG backend available ({$backend}; imagick: {$imagick}, gd: {$gd})");
});

it('fails when the Filament assets are not published', function () {
    $this->artisan('qr-code:doctor')
        ->assertFailed()
        ->expectsOutputToContain('[FAIL] Filament assets are not published (js/mmuqiitf/filament-qr-code/filament-qr-code-scripts.js, js/mmuqiitf/filament-qr-code/filament-qr-code-decoder.js, js/mmuqiitf/filament-qr-code/filament-qr-code-zxing.js, css/mmuqiitf/filament-qr-code/filament-qr-code-styles.css): run php artisan filament:assets.');
});

it('warns when the published assets are out of date', function () {
    publishDoctorAssets();
    file_put_contents(doctorPackageAssets()[0]->getPublicPath(), '// stale');

    $this->artisan('qr-code:doctor')
        ->assertSuccessful()
        ->expectsOutputToContain('[WARN] Published assets are out of date (js/mmuqiitf/filament-qr-code/filament-qr-code-scripts.js): run php artisan filament:assets after upgrading.');
});

it('passes when the published assets match the package build', function () {
    publishDoctorAssets();

    $this->artisan('qr-code:doctor')
        ->assertSuccessful()
        ->expectsOutputToContain('[PASS] Published Filament assets match the package build.');
});

it('summarises a valid image route config', function () {
    publishDoctorAssets();
    config()->set('qr-code.image_route', ['ttl' => 10, 'throttle' => '60,1', 'strict_colors' => true]);

    $this->artisan('qr-code:doctor')
        ->assertSuccessful()
        ->expectsOutputToContain('[PASS] Image route config: URLs expire after 10 minutes, throttle 60,1, strict colours on.');
});

it('fails on an invalid image route config', function (string $key, mixed $value, string $message) {
    publishDoctorAssets();
    config()->set("qr-code.image_route.{$key}", $value);

    $this->artisan('qr-code:doctor')
        ->assertFailed()
        ->expectsOutputToContain("[FAIL] qr-code.image_route.{$key} {$message}");
})->with([
    'zero ttl' => ['ttl', 0, 'must be a positive number of minutes, or null'],
    'negative ttl' => ['ttl', -5, 'must be a positive number of minutes, or null'],
    'text ttl' => ['ttl', 'soon', 'must be a positive number of minutes, or null'],
    'text throttle' => ['throttle', 'sixty', "must look like '60,1' (requests,minutes), or null"],
    'zero throttle' => ['throttle', '0,1', "must look like '60,1' (requests,minutes), or null"],
    'non-bool strict colours' => ['strict_colors', 'yes', 'must be true or false'],
    'string middleware' => ['middleware', 'auth', 'must be a list of middleware class names or aliases'],
    'blank middleware entry' => ['middleware', [''], 'must be a list of middleware class names or aliases'],
]);

it('passes when every logo base path exists', function () {
    publishDoctorAssets();
    config()->set('qr-code.generator.logo_base_paths', [$this->publicPath]);

    $this->artisan('qr-code:doctor')
        ->assertSuccessful()
        ->expectsOutputToContain('[PASS] Logos restricted to qr-code.generator.logo_base_paths.');
});

it('warns when the station listener may fill any empty field and the image route is open', function () {
    publishDoctorAssets();

    $this->artisan('qr-code:doctor')
        ->assertSuccessful()
        ->expectsOutputToContain('[WARN] hardware_scanner.fallback_to_any_input is on: an unmatched scan can fill the first empty text field in the listener\'s form. Set it to false (planned default in 2.0)')
        ->expectsOutputToContain('[INFO] qr-code.generator.logo_base_paths is not set: any readable image path can be embedded as a logo. Set it if logo paths can come from user input (2.0 plans to default to storage/app/qr-logos).')
        ->expectsOutputToContain('[WARN] Image route has no ttl or throttle');
});

it('warns when only one of image_route.ttl or image_route.throttle is unset', function (array $config, string $message) {
    publishDoctorAssets();
    config()->set($config);

    $this->artisan('qr-code:doctor')
        ->assertSuccessful()
        ->expectsOutputToContain("[WARN] {$message}");
})->with([
    'missing ttl only' => [['qr-code.image_route.ttl' => null, 'qr-code.image_route.throttle' => '60,1'], 'Image route has no ttl (qr-code.image_route.ttl'],
    'missing throttle only' => [['qr-code.image_route.ttl' => 10, 'qr-code.image_route.throttle' => null], 'Image route has no throttle (qr-code.image_route.throttle'],
]);

it('stays quiet about the station listener when fallback is off and the image route is limited', function () {
    publishDoctorAssets();
    config()->set('qr-code.hardware_scanner.fallback_to_any_input', false);
    config()->set('qr-code.image_route.ttl', 10);
    config()->set('qr-code.image_route.throttle', '60,1');

    $this->artisan('qr-code:doctor')
        ->assertSuccessful()
        ->doesntExpectOutputToContain('[WARN] hardware_scanner.fallback_to_any_input is on')
        ->doesntExpectOutputToContain('[WARN] Image route has no ttl')
        ->doesntExpectOutputToContain('[WARN] Image route has no throttle');
});

it('warns when the configured scan region cannot be used', function (mixed $region) {
    publishDoctorAssets();
    config()->set('qr-code.camera.scan_region', $region);

    $this->artisan('qr-code:doctor')
        ->assertSuccessful()
        ->expectsOutputToContain('[WARN] qr-code.camera.scan_region must set width and height as ratios <= 1.0 or integer pixel maxima.');
})->with([
    'string ratio' => ['0.85'],
    'float pixels' => [['width' => 320.0, 'height' => 140.0]],
    'one axis' => [['width' => 0.8]],
]);

it('stays quiet about a usable scan region', function () {
    publishDoctorAssets();
    config()->set('qr-code.camera.scan_region', ['width' => 0.85, 'height' => 0.35]);

    $this->artisan('qr-code:doctor')
        ->assertSuccessful()
        ->doesntExpectOutputToContain('[WARN] qr-code.camera.scan_region');
});

it('describes itself with the product name', function () {
    expect(Artisan::all()['qr-code:doctor']->getDescription())
        ->toBe('Check the Filament QR & Barcode install: image backends, fonts, assets, config, and routes.');
});

it('warns when the configured offline mode cannot be used', function (mixed $mode) {
    publishDoctorAssets();
    config()->set('qr-code.scan.offline', $mode);

    $this->artisan('qr-code:doctor')
        ->assertSuccessful()
        ->expectsOutputToContain('[WARN] qr-code.scan.offline must be banner, block, queue, or off.');
})->with([
    'unknown string' => ['airplane'],
    'boolean' => [true],
]);

it('stays quiet about a usable offline mode', function () {
    publishDoctorAssets();
    config()->set('qr-code.scan.offline', 'block');

    $this->artisan('qr-code:doctor')
        ->assertSuccessful()
        ->doesntExpectOutputToContain('[WARN] qr-code.scan.offline');
});

it('warns when the scan ledger cannot remember scan ids or outlives its window', function (array $config, string $message) {
    publishDoctorAssets();
    config()->set($config);

    $this->artisan('qr-code:doctor')
        ->assertSuccessful()
        ->expectsOutputToContain("[WARN] {$message}");
})->with([
    'array store in queue mode' => [['cache.stores.array.driver' => 'array', 'qr-code.scan.queue.ledger.store' => 'array', 'qr-code.scan.offline' => 'queue'], 'The scan ledger uses the [array] cache store (array driver)'],
    'window longer than ttl' => [['cache.stores.file.driver' => 'file', 'qr-code.scan.queue.ledger.store' => 'file', 'qr-code.scan.queue.ledger.max_age_minutes' => 2000], 'qr-code.scan.queue.ledger.max_age_minutes is longer than ttl_minutes'],
]);

it('passes the scan ledger check on a persistent store', function () {
    publishDoctorAssets();
    config()->set(['cache.stores.file.driver' => 'file', 'qr-code.scan.queue.ledger.store' => 'file']);

    $this->artisan('qr-code:doctor')
        ->assertSuccessful()
        ->expectsOutputToContain('[PASS] Scan ledger store [file] persists scan ids');
});

it('only notes a forgetful scan ledger store when queue mode is not the default', function () {
    publishDoctorAssets();
    config()->set(['cache.stores.array.driver' => 'array', 'qr-code.scan.queue.ledger.store' => 'array']);

    $this->artisan('qr-code:doctor')
        ->assertSuccessful()
        ->expectsOutputToContain('[INFO] The scan ledger uses the [array] cache store')
        ->doesntExpectOutputToContain('[WARN] The scan ledger uses');
});

it('flags a scan ledger store without lock support, failing in queue mode', function (?string $offline, string $level, bool $fails) {
    publishDoctorAssets();
    Cache::extend('fqc-nolock', fn () => Cache::repository(new NoLockTestStore));
    config()->set([
        'cache.stores.fqc-nolock' => ['driver' => 'fqc-nolock'],
        'qr-code.scan.queue.ledger.store' => 'fqc-nolock',
        'qr-code.scan.offline' => $offline,
    ]);

    $command = $this->artisan('qr-code:doctor')
        ->expectsOutputToContain("[{$level}] The scan ledger cache store [fqc-nolock] has no lock support");

    $fails ? $command->assertFailed() : $command->assertSuccessful();
})->with([
    'banner default' => [null, 'WARN', false],
    'queue default' => ['queue', 'FAIL', true],
]);

it('warns when the browser keeps queued scans as long as the server accepts or remembers them, in queue mode', function (array $config, string $message) {
    publishDoctorAssets();
    config()->set(['cache.stores.file.driver' => 'file', 'qr-code.scan.queue.ledger.store' => 'file', 'qr-code.scan.offline' => 'queue', ...$config]);

    $this->artisan('qr-code:doctor')
        ->assertSuccessful()
        ->expectsOutputToContain("[WARN] {$message}");
})->with([
    'client ttl equals replay window' => [
        ['qr-code.scan.queue.ttl_minutes' => 1440],
        'qr-code.scan.queue.ttl_minutes (1440) is not below qr-code.scan.queue.ledger.max_age_minutes (1440)',
    ],
    'client ttl above ledger ttl' => [
        ['qr-code.scan.queue.ledger.ttl_minutes' => 600, 'qr-code.scan.queue.ledger.max_age_minutes' => 600, 'qr-code.scan.queue.ttl_minutes' => 720],
        'qr-code.scan.queue.ttl_minutes (720) is not below qr-code.scan.queue.ledger.ttl_minutes (600)',
    ],
]);

it('explains the replay-window warning: an unseen queued scan past max_age_minutes is rejected as expired', function () {
    publishDoctorAssets();
    config()->set(['qr-code.scan.offline' => 'queue', 'qr-code.scan.queue.ttl_minutes' => 2880]);

    $this->artisan('qr-code:doctor')
        ->assertSuccessful()
        ->expectsOutputToContain('an unseen queued scan could be rejected as expired when sent');
});

it('only notes a long client queue ttl when queue mode is not the default, and passes on the defaults', function () {
    publishDoctorAssets();
    config()->set(['qr-code.scan.queue.ttl_minutes' => 2880]);

    $this->artisan('qr-code:doctor')
        ->assertSuccessful()
        ->expectsOutputToContain('[INFO] qr-code.scan.queue.ttl_minutes (2880) is not below')
        ->doesntExpectOutputToContain('[WARN] qr-code.scan.queue.ttl_minutes');

    config()->set(['qr-code.scan.queue.ttl_minutes' => 720]);

    $this->artisan('qr-code:doctor')
        ->assertSuccessful()
        ->doesntExpectOutputToContain('qr-code.scan.queue.ttl_minutes (720) is not below');
});

it('warns on an invalid camera decoder config', function (mixed $decoder) {
    publishDoctorAssets();
    config()->set('qr-code.camera.decoder', $decoder);

    $this->artisan('qr-code:doctor')
        ->assertSuccessful()
        ->expectsOutputToContain('[WARN] qr-code.camera.decoder must be auto, zxing-wasm, or html5-qrcode.');
})->with([
    'unknown string' => ['quagga'],
    'boolean' => [true],
]);

it('checks zxing_reader.wasm publishing and CSP hints based on camera.decoder', function () {
    publishDoctorAssets();
    $packageWasm = dirname(__DIR__, 2).'/resources/dist/zxing_reader.wasm';
    $publishedWasm = public_path('vendor/filament-qr-code/zxing_reader.wasm');

    // Default auto mode stays quiet when the wasm file is not published.
    $this->artisan('qr-code:doctor')
        ->assertSuccessful()
        ->doesntExpectOutputToContain('zxing_reader.wasm');

    // Default auto mode warns if a stale published wasm exists.
    File::ensureDirectoryExists(dirname($publishedWasm));
    file_put_contents($publishedWasm, 'stale-wasm');

    $this->artisan('qr-code:doctor')
        ->assertSuccessful()
        ->expectsOutputToContain('[WARN] Published zxing_reader.wasm is out of date (vendor/filament-qr-code/zxing_reader.wasm): run php artisan vendor:publish --tag=filament-qr-code-wasm --force.');

    // Opt-in zxing-wasm fails when missing.
    File::delete($publishedWasm);
    config()->set('qr-code.camera.decoder', 'zxing-wasm');

    $this->artisan('qr-code:doctor')
        ->assertFailed()
        ->expectsOutputToContain('[FAIL] zxing_reader.wasm is not published (vendor/filament-qr-code/zxing_reader.wasm): run php artisan vendor:publish --tag=filament-qr-code-wasm.');

    // Opt-in zxing-wasm warns when stale.
    file_put_contents($publishedWasm, 'stale-wasm');

    $this->artisan('qr-code:doctor')
        ->assertSuccessful()
        ->expectsOutputToContain('[WARN] Published zxing_reader.wasm is out of date (vendor/filament-qr-code/zxing_reader.wasm): run php artisan vendor:publish --tag=filament-qr-code-wasm --force.');

    // Opt-in zxing-wasm passes when matching and prints the CSP reminder.
    File::copy($packageWasm, $publishedWasm);

    $this->artisan('qr-code:doctor')
        ->assertSuccessful()
        ->expectsOutputToContain("[PASS] Published zxing_reader.wasm matches the package build. Allow 'wasm-unsafe-eval' in your script-src CSP.");

    // Custom URL passes without requiring the local file.
    File::delete($publishedWasm);
    config()->set('qr-code.camera.zxing_wasm_url', 'https://assets.example.test/zxing_reader.wasm');

    $this->artisan('qr-code:doctor')
        ->assertSuccessful()
        ->expectsOutputToContain("[PASS] zxing-wasm decoder configured with custom URL (https://assets.example.test/zxing_reader.wasm). Allow 'wasm-unsafe-eval' in your script-src CSP.");

    // Invalid URL scheme fails even when camera.decoder is back on auto.
    config()->set('qr-code.camera.decoder', 'auto');
    config()->set('qr-code.camera.zxing_wasm_url', 'javascript:alert(1)');

    $this->artisan('qr-code:doctor')
        ->assertFailed()
        ->expectsOutputToContain("qr-code.camera.zxing_wasm_url must be a relative path or http(s) URL (got scheme 'javascript').");

    // http:// URL warns when APP_URL is https://.
    config()->set('app.url', 'https://app.example.test');
    config()->set('qr-code.camera.zxing_wasm_url', 'http://cdn.example.test/zxing_reader.wasm');

    $this->artisan('qr-code:doctor')
        ->assertSuccessful()
        ->expectsOutputToContain('mixed content');
});

it('warns on invalid extended config values and verifies filamentQrCode.labels route', function () {
    publishDoctorAssets();
    config()->set('qr-code.hardware_scanner.min_fast_keys', 0);
    config()->set('qr-code.hardware_scanner.default_scope', 'global');
    config()->set('qr-code.scan.queue.storage', 'cookie');
    config()->set('qr-code.generator.format', 'webp');
    config()->set('qr-code.generator.error_correction', 'Z');
    config()->set('qr-code.sequence.on_invalid', 'ignore');
    config()->set('qr-code.gs1.digital_link.domain', 'https://id.gs1.org?x=1');

    $this->artisan('qr-code:doctor')
        ->assertSuccessful()
        ->expectsOutputToContain('[PASS] Signed preview route registered with an app key (QR, barcode, and labels).')
        ->expectsOutputToContain('[WARN] qr-code.hardware_scanner.min_fast_keys should be at least 1.')
        ->expectsOutputToContain('[WARN] qr-code.hardware_scanner.default_scope must be focus or page.')
        ->expectsOutputToContain('[WARN] qr-code.scan.queue.storage must be local or memory.')
        ->expectsOutputToContain('[WARN] qr-code.generator.format must be svg or png.')
        ->expectsOutputToContain('[WARN] qr-code.generator.error_correction must be L, M, Q, or H.')
        ->expectsOutputToContain('[WARN] qr-code.sequence.on_invalid must be jump_to_step or restart.')
        ->expectsOutputToContain('[WARN] qr-code.gs1.digital_link.domain must be an http or https URL without query or fragment.');
});

it('fails in --2.0 strict mode on unhardened defaults and prints 2.0 migration notes', function () {
    publishDoctorAssets();

    $this->artisan('qr-code:doctor', ['--2.0' => true])
        ->assertFailed()
        ->expectsOutputToContain('[FAIL] hardware_scanner.fallback_to_any_input is on')
        ->expectsOutputToContain('[FAIL] qr-code.generator.logo_base_paths is not set')
        ->expectsOutputToContain('[FAIL] Image route has no ttl or throttle')
        ->expectsOutputToContain('[INFO] 2.0 note: zxing-wasm will replace html5-qrcode as the default')
        ->expectsOutputToContain('[INFO] 2.0 note: QrCollector will reject invalid codes by default')
        ->expectsOutputToContain('[INFO] 2.0 note: Support\\QrZipArchive is deprecated');
});

it('passes in --2.0 strict mode when 2.0 hardening config keys are set', function () {
    publishDoctorAssets();
    config()->set('qr-code.hardware_scanner.fallback_to_any_input', false);
    config()->set('qr-code.generator.logo_base_paths', [$this->publicPath]);
    config()->set('qr-code.image_route.ttl', 60);
    config()->set('qr-code.image_route.throttle', '60,1');
    config()->set('qr-code.image_route.strict_colors', true);
    config()->set('qr-code.camera.decoder', 'zxing-wasm');
    config()->set('qr-code.camera.zxing_wasm_url', 'https://assets.example.test/zxing_reader.wasm');

    $this->artisan('qr-code:doctor', ['--2.0' => true])
        ->assertSuccessful()
        ->doesntExpectOutputToContain('2.0 note: zxing-wasm will replace html5-qrcode')
        ->expectsOutputToContain('[INFO] 2.0 note: QrCollector will reject invalid codes by default')
        ->expectsOutputToContain('[INFO] 2.0 note: Support\\QrZipArchive is deprecated');
});

it('warns on non-persistent default cache store for label sheets, invalid audit redactor, and checks font_base_paths', function () {
    publishDoctorAssets();
    config()->set('cache.default', 'array');
    config()->set('qr-code.audit.redactor', 'App\\Missing\\Redactor');
    config()->set('qr-code.generator.font_base_paths', [$this->publicPath]);

    $this->artisan('qr-code:doctor')
        ->assertSuccessful()
        ->expectsOutputToContain('[WARN] Label print sheets use the default cache store [array]')
        ->expectsOutputToContain('[WARN] qr-code.audit.redactor must be an invokable class-string or null.')
        ->expectsOutputToContain('[PASS] Custom fonts restricted to qr-code.generator.font_base_paths.');

    config()->set('qr-code.generator.font_base_paths', ['/definitely/missing/fonts']);

    $this->artisan('qr-code:doctor')
        ->assertSuccessful()
        ->expectsOutputToContain('[WARN] Font base path does not exist: /definitely/missing/fonts');
});
