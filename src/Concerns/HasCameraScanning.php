<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Concerns;

use Closure;
use Illuminate\Database\Eloquent\Model;
use InvalidArgumentException;
use Mmuqiitf\FilamentQrCode\Enums\BarcodeFormat;
use Mmuqiitf\FilamentQrCode\Enums\CameraDecoder;
use Mmuqiitf\FilamentQrCode\Enums\OfflineMode;
use Mmuqiitf\FilamentQrCode\Enums\QueueSubmitGuard;
use Mmuqiitf\FilamentQrCode\Enums\ScannerPreset;
use Mmuqiitf\FilamentQrCode\Support\ConfigValue;
use Mmuqiitf\FilamentQrCode\Support\OfflineQueueOptions;
use Mmuqiitf\FilamentQrCode\Support\ScanMessages;
use Mmuqiitf\FilamentQrCode\Support\ScanRegion;
use Throwable;

trait HasCameraScanning
{
    protected ScannerPreset|string|Closure|null $preset = null;

    protected bool $presetCustomized = false;

    protected int|Closure|null $fps = null;

    protected bool $fpsCustomized = false;

    protected int|Closure|null $qrbox = null;

    protected bool $qrboxCustomized = false;

    protected int|float|Closure|null $scanRegionWidth = null;

    protected int|float|Closure|null $scanRegionHeight = null;

    protected bool $scanRegionCustomized = false;

    protected bool|Closure|null $preferRearCamera = null;

    protected bool|Closure|null $cameraControls = null;

    protected bool|Closure|null $multiCode = null;

    protected CameraDecoder|string|Closure|null $decoder = null;

    protected bool $decoderCustomized = false;

    protected string|Closure|null $wasmUrl = null;

    protected bool $wasmUrlCustomized = false;

    protected OfflineMode|string|Closure|null $offline = null;

    protected bool $offlineCustomized = false;

    protected bool|Closure|null $blockWhenOffline = null;

    protected bool|Closure|null $queueWhenOffline = null;

    protected ?int $offlineQueueMaxItems = null;

    protected ?int $offlineQueueTtlMinutes = null;

    protected QueueSubmitGuard|Closure|null $queueSubmitGuard = null;

    /**
     * @var array<int, BarcodeFormat|string>|Closure
     */
    protected array|Closure $supportedFormats = [];

    protected bool $formatsCustomized = false;

    /**
     * Bundle camera defaults (`formats`, `fps`, `scanRegion`, `preferRearCamera`, `cameraControls`)
     * for a common workflow; explicit setters always win regardless of call order.
     */
    public function preset(ScannerPreset|string|Closure|null $preset): static
    {
        if (is_string($preset) && ScannerPreset::tryFrom($preset) === null) {
            throw new InvalidArgumentException("Unknown scanner preset [{$preset}].");
        }

        $this->preset = $preset;
        $this->presetCustomized = true;

        return $this;
    }

    public function getPreset(): ?ScannerPreset
    {
        $raw = $this->presetCustomized
            ? $this->evaluate($this->preset)
            : (function_exists('config') ? config('qr-code.camera.preset') : null);

        if ($raw === null || $raw === '') {
            return null;
        }

        if ($raw instanceof ScannerPreset) {
            return $raw;
        }

        if (is_string($raw)) {
            $resolved = ScannerPreset::tryFrom($raw);
            if ($resolved === null && $this->presetCustomized) {
                throw new InvalidArgumentException("Unknown scanner preset [{$raw}].");
            }

            return $resolved;
        }

        if ($this->presetCustomized) {
            throw new InvalidArgumentException('Scanner preset must be a ScannerPreset case, preset string, or null.');
        }

        return null;
    }

    /** Camera decode attempts per second (config `camera.fps`); setting it turns off the automatic slow-device degrade. */
    public function fps(int|Closure $fps): static
    {
        $this->fps = $fps;
        $this->fpsCustomized = true;

        return $this;
    }

    /** Maximum decode-box edge in pixels; the real box scales to the viewfinder (config `camera.qrbox`). */
    public function qrbox(int|Closure $qrbox): static
    {
        $this->qrbox = $qrbox;
        $this->qrboxCustomized = true;

        return $this;
    }

    /**
     * Explicit decode box and reticle dimensions (config `camera.scan_region`).
     * Values <= 1.0 are viewfinder ratios (e.g. 0.85, 0.35); integers > 1 are pixel maxima.
     * Pass `scanRegion()` or `scanRegion(null, null)` to clear a preset or config region.
     */
    public function scanRegion(int|float|Closure|null $width = null, int|float|Closure|null $height = null): static
    {
        if (! $width instanceof Closure && ! $height instanceof Closure) {
            ScanRegion::pair($width, $height);
        }

        $this->scanRegionWidth = $width;
        $this->scanRegionHeight = $height;
        $this->scanRegionCustomized = true;

        return $this;
    }

    /**
     * @return array{width: int|float, height: int|float}|null
     */
    public function getScanRegion(): ?array
    {
        if ($this->scanRegionCustomized) {
            return ScanRegion::pair(
                $this->evaluate($this->scanRegionWidth),
                $this->evaluate($this->scanRegionHeight),
            );
        }

        if ($this->qrboxCustomized) {
            return null;
        }

        $preset = $this->getPreset();
        if ($preset !== null) {
            return $preset->scanRegion();
        }

        return $this->readConfiguredScanRegion();
    }

    /** Pick the rear camera first when no choice is remembered (config `camera.prefer_rear_camera`). */
    public function preferRearCamera(bool|Closure $condition = true): static
    {
        $this->preferRearCamera = $condition;

        return $this;
    }

    /**
     * Torch and zoom controls appear when the running camera supports them;
     * pass false to keep the viewfinder free of them.
     */
    public function cameraControls(bool|Closure $condition = true): static
    {
        $this->cameraControls = $condition;

        return $this;
    }

    public function hasCameraControls(): bool
    {
        if ($this->cameraControls !== null) {
            return (bool) $this->evaluate($this->cameraControls);
        }

        $preset = $this->getPreset();
        if ($preset !== null) {
            return $preset->cameraControls();
        }

        return ConfigValue::bool('qr-code.camera.controls', true);
    }

    /**
     * Decode and handle multiple codes from a single camera frame (config `camera.multi_code`).
     * Supported on native BarcodeDetector and custom multi-hit decoders; html5-qrcode falls back to one hit per frame.
     */
    public function multiCode(bool|Closure|null $condition = true): static
    {
        $this->multiCode = $condition;

        return $this;
    }

    public function isMultiCode(): bool
    {
        if ($this->multiCode !== null) {
            return (bool) $this->evaluate($this->multiCode);
        }

        return ConfigValue::bool('qr-code.camera.multi_code', false);
    }

    /**
     * Select the non-native camera decoder fallback (config `camera.decoder`).
     * Native BarcodeDetector stays the fast path when it covers every requested format.
     */
    public function decoder(CameraDecoder|string|Closure|null $decoder): static
    {
        if (is_string($decoder) && CameraDecoder::tryFrom($decoder) === null) {
            throw new InvalidArgumentException("Unknown camera decoder [{$decoder}].");
        }

        $this->decoder = $decoder;
        $this->decoderCustomized = true;

        return $this;
    }

    public function getDecoder(): CameraDecoder
    {
        $raw = $this->decoderCustomized
            ? $this->evaluate($this->decoder)
            : (function_exists('config') ? config('qr-code.camera.decoder', CameraDecoder::Auto->value) : CameraDecoder::Auto->value);

        if ($raw === null || $raw === '') {
            return CameraDecoder::Auto;
        }

        if ($raw instanceof CameraDecoder) {
            return $raw;
        }

        if (is_string($raw)) {
            $resolved = CameraDecoder::tryFrom($raw);
            if ($resolved === null && $this->decoderCustomized) {
                throw new InvalidArgumentException("Unknown camera decoder [{$raw}].");
            }

            return $resolved ?? CameraDecoder::Auto;
        }

        if ($this->decoderCustomized) {
            throw new InvalidArgumentException('Camera decoder must be a CameraDecoder case, decoder string, or null.');
        }

        return CameraDecoder::Auto;
    }

    /**
     * Override the URL for `zxing_reader.wasm` when `CameraDecoder::ZxingWasm` is active
     * (config `camera.zxing_wasm_url`). Pass null to use the published default path.
     */
    public function wasmUrl(string|Closure|null $url): static
    {
        $this->wasmUrl = $url;
        $this->wasmUrlCustomized = true;

        return $this;
    }

    public function getZxingWasmUrl(): ?string
    {
        $raw = $this->wasmUrlCustomized
            ? $this->evaluate($this->wasmUrl)
            : (function_exists('config') ? config('qr-code.camera.zxing_wasm_url') : null);

        if (is_string($raw) && trim($raw) !== '') {
            return trim($raw);
        }

        if ($this->getDecoder() !== CameraDecoder::ZxingWasm) {
            return null;
        }

        return function_exists('asset')
            ? asset('vendor/filament-qr-code/zxing_reader.wasm')
            : '/vendor/filament-qr-code/zxing_reader.wasm';
    }

    /**
     * Symbologies the camera decodes (BarcodeFormat cases or strings); filtering speeds decoding.
     *
     * @param  array<int, BarcodeFormat|string>|Closure  $formats
     */
    public function formats(array|Closure $formats): static
    {
        $this->supportedFormats = $formats;
        $this->formatsCustomized = true;

        return $this;
    }

    public function getFps(): int
    {
        if ($this->fps !== null) {
            return max(1, (int) $this->evaluate($this->fps));
        }

        $preset = $this->getPreset();
        if ($preset !== null) {
            return max(1, $preset->fps());
        }

        return ConfigValue::int('qr-code.camera.fps', 25, minimum: 1);
    }

    /**
     * Decode attempts per second actually sent to the camera decoder.
     * Unrestricted symbologies (empty formats) at the default 25fps cause
     * main-thread decode lag, so the effective rate auto-degrades to 12
     * unless the developer explicitly called fps().
     */
    public function getEffectiveFps(): int
    {
        $fps = $this->getFps();

        if (! $this->fpsCustomized && $this->getSupportedFormats() === [] && $fps >= 25) {
            return 12;
        }

        return max(1, $fps);
    }

    public function shouldWarnUnrestrictedPerformance(): bool
    {
        return ! $this->fpsCustomized && $this->getSupportedFormats() === [] && $this->getFps() >= 25;
    }

    public function getQrbox(): int
    {
        if ($this->qrbox === null) {
            return ConfigValue::int('qr-code.camera.qrbox', 250, minimum: 1);
        }

        return max(1, (int) $this->evaluate($this->qrbox));
    }

    public function isPreferRearCamera(): bool
    {
        if ($this->preferRearCamera !== null) {
            return (bool) $this->evaluate($this->preferRearCamera);
        }

        $preset = $this->getPreset();
        if ($preset !== null) {
            return $preset->preferRearCamera();
        }

        return ConfigValue::bool('qr-code.camera.prefer_rear_camera', true);
    }

    /**
     * @return array<int, string>
     */
    public function getSupportedFormats(): array
    {
        if ($this->formatsCustomized) {
            $formats = $this->evaluate($this->supportedFormats);
        } else {
            $preset = $this->getPreset();
            $formats = $preset !== null ? $preset->formats() : [];
        }

        if (! is_array($formats)) {
            return [];
        }

        $result = [];
        foreach ($formats as $format) {
            if ($format instanceof BarcodeFormat) {
                $result[] = $format->value;
            } elseif (is_string($format)) {
                $result[] = $format;
            }
        }

        return $result;
    }

    /**
     * What this surface does when the browser is offline: banner, block, or off.
     * Null clears an explicit choice and uses `qr-code.scan.offline`.
     * `blockWhenOffline(true)` still forces block.
     */
    public function offline(OfflineMode|string|Closure|null $mode): static
    {
        $this->offline = $mode;
        $this->offlineCustomized = true;

        return $this;
    }

    /** Reject new scans while the browser is offline, and show the offline banner. */
    public function blockWhenOffline(bool|Closure $condition = true): static
    {
        $this->blockWhenOffline = $condition;

        return $this;
    }

    /**
     * Keep server-checked scans in the browser while the server cannot be
     * reached (offline, or the request failed on the way), and send them in
     * order once it can. Same as offline(OfflineMode::Queue).
     */
    public function queueWhenOffline(bool|Closure $condition = true): static
    {
        $this->queueWhenOffline = $condition;

        return $this;
    }

    /**
     * Queue while offline (queueWhenOffline()) with this surface's own limits:
     * at most $maxItems waiting scans (a full queue rejects the new scan) and
     * scans dropped after $ttlMinutes, and $submitGuard for a form submitted
     * while scans are still held. Null uses `qr-code.scan.queue.*`.
     */
    public function offlineQueue(?int $maxItems = null, ?int $ttlMinutes = null, QueueSubmitGuard|Closure|null $submitGuard = null): static
    {
        $this->queueWhenOffline = true;
        $this->offlineQueueMaxItems = $maxItems;
        $this->offlineQueueTtlMinutes = $ttlMinutes;

        if ($submitGuard !== null) {
            $this->queueSubmitGuard = $submitGuard;
        }

        return $this;
    }

    /**
     * What a form submit does while this surface still holds queued scans:
     * Block (default), Warn (confirm first) or Off. Config:
     * `qr-code.scan.queue.submit_guard`.
     */
    public function queueSubmitGuard(QueueSubmitGuard|Closure|null $guard): static
    {
        $this->queueSubmitGuard = $guard;

        return $this;
    }

    public function getOfflineMode(): OfflineMode
    {
        if ($this->blockWhenOffline !== null && (bool) $this->evaluate($this->blockWhenOffline)) {
            return OfflineMode::Block;
        }

        if ($this->queueWhenOffline !== null && (bool) $this->evaluate($this->queueWhenOffline)) {
            return $this->resolveQueueMode();
        }

        if ($this->offlineCustomized) {
            $mode = $this->evaluate($this->offline);

            if ($mode !== null) {
                return $this->resolveQueueMode(self::parseOfflineMode($mode));
            }
        }

        $configured = function_exists('config') ? config('qr-code.scan.offline', OfflineMode::Banner->value) : OfflineMode::Banner->value;

        return $this->resolveQueueMode(self::parseOfflineMode($configured));
    }

    /** Whether this surface can queue scans offline; the others block instead. */
    protected function supportsOfflineQueue(): bool
    {
        return false;
    }

    /** What queue mode becomes on a surface that cannot queue (supportsOfflineQueue() is false). */
    protected function offlineQueueFallback(): OfflineMode
    {
        return OfflineMode::Block;
    }

    private function resolveQueueMode(OfflineMode $mode = OfflineMode::Queue): OfflineMode
    {
        if ($mode === OfflineMode::Queue && ! $this->supportsOfflineQueue()) {
            return $this->offlineQueueFallback();
        }

        return $mode;
    }

    /** @return array{maxItems: int, ttlMinutes: int, lockSeconds: int, storage: string, submitGuard: string, key: ?string, fullMessage: string} */
    protected function getOfflineQueuePayload(): array
    {
        [$livewireClass, $slot] = $this->getOfflineQueueScope() ?? [null, null];
        $record = $this->offlineQueueRecordToken();

        if (is_string($slot) && $record !== null) {
            $slot .= '|'.$record;
        }

        $guard = $this->evaluate($this->queueSubmitGuard);

        return OfflineQueueOptions::payload(
            $this->offlineQueueMaxItems,
            $this->offlineQueueTtlMinutes,
            $livewireClass,
            $slot,
            $guard instanceof QueueSubmitGuard ? $guard : null,
        );
    }

    /**
     * A stable record id, so scans held on one record are not replayed into the next.
     * No record (a create form, a header action) keeps the class-and-slot key.
     */
    protected function offlineQueueRecordToken(): ?string
    {
        $record = $this->offlineQueueRecord();

        if ($record instanceof Model) {
            $key = $record->getKey();

            return is_scalar($key) && $key !== '' ? $record::class.'#'.(string) $key : null;
        }

        if (is_array($record)) {
            $key = $record['id'] ?? null;

            return is_scalar($key) && $key !== '' ? 'array#'.(string) $key : null;
        }

        return null;
    }

    protected function offlineQueueRecord(): mixed
    {
        try {
            $record = $this->getRecord(false);
        } catch (Throwable) {
            $record = null;
        }

        if ($record !== null) {
            return $record;
        }

        try {
            $livewire = $this->getLivewire();
        } catch (Throwable) {
            return null;
        }

        if (! is_object($livewire) || ! method_exists($livewire, 'getRecord')) {
            return null;
        }

        try {
            return $livewire->getRecord();
        } catch (Throwable) {
            return null;
        }
    }

    /**
     * The Livewire class and slot that scope this surface's browser queue key.
     *
     * @return array{0: string, 1: string}|null
     */
    protected function getOfflineQueueScope(): ?array
    {
        return null;
    }

    /** @return array<string, mixed> */
    public function getCameraScanPayload(): array
    {
        $payload = [
            'fps' => $this->getEffectiveFps(),
            'qrbox' => $this->getQrbox(),
            'preferRearCamera' => $this->isPreferRearCamera(),
            'cameraControls' => $this->hasCameraControls(),
            'formats' => $this->getSupportedFormats(),
            'offline' => $this->getOfflineMode()->value,
            ...ScanMessages::forCamera(),
        ];

        if ($payload['offline'] === OfflineMode::Queue->value) {
            $payload['offlineQueue'] = $this->getOfflineQueuePayload();
            $payload = [...$payload, ...ScanMessages::forQueue()];
        }

        $scanRegion = $this->getScanRegion();
        if ($scanRegion !== null) {
            $payload['scanRegion'] = $scanRegion;
        }

        if ($this->isMultiCode()) {
            $payload['multiCode'] = true;
            $payload = [...$payload, ...ScanMessages::forMultiCode()];
        }

        $decoder = $this->getDecoder();
        if ($decoder !== CameraDecoder::Auto) {
            $payload['decoder'] = $decoder->value;
        }

        if ($decoder === CameraDecoder::ZxingWasm || $this->wasmUrlCustomized) {
            $wasmUrl = $this->getZxingWasmUrl();
            if ($wasmUrl !== null) {
                $payload['wasmUrl'] = $wasmUrl;
            }
        }

        return $payload;
    }

    private static function parseOfflineMode(mixed $mode): OfflineMode
    {
        if ($mode instanceof OfflineMode) {
            return $mode;
        }

        if (is_string($mode)) {
            return OfflineMode::tryFrom($mode) ?? OfflineMode::Banner;
        }

        return OfflineMode::Banner;
    }

    /**
     * @return array{width: int|float, height: int|float}|null
     */
    private function readConfiguredScanRegion(): ?array
    {
        if (! function_exists('config')) {
            return null;
        }

        return ScanRegion::tryFromConfig(config('qr-code.camera.scan_region'));
    }
}
