<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Tables\Actions;

use Closure;
use Filament\Actions\Action;
use Filament\Support\Icons\Heroicon;
use Illuminate\Contracts\View\View;
use Mmuqiitf\FilamentQrCode\Concerns\HasCameraScanning;
use Mmuqiitf\FilamentQrCode\Concerns\HasCodeNormalization;
use Mmuqiitf\FilamentQrCode\Concerns\HasCollectorChecks;
use Mmuqiitf\FilamentQrCode\Concerns\HasFeedback;
use Mmuqiitf\FilamentQrCode\Concerns\HasGs1Scan;
use Mmuqiitf\FilamentQrCode\Concerns\HasHardwareScanner;
use Mmuqiitf\FilamentQrCode\Concerns\HasScanPayload;
use Mmuqiitf\FilamentQrCode\Enums\OfflineMode;
use Mmuqiitf\FilamentQrCode\Events\QrCodeScanned;
use Mmuqiitf\FilamentQrCode\Support\ScanMessages;

class QrCollectAction extends Action
{
    use HasCameraScanning;
    use HasCodeNormalization;
    use HasCollectorChecks;
    use HasFeedback;
    use HasGs1Scan;
    use HasHardwareScanner;
    use HasScanPayload;

    protected bool|Closure $allowDuplicates = false;

    protected ?Closure $onItemScanned = null;

    public static function getDefaultName(): ?string
    {
        return 'qr_collect';
    }

    protected function setUp(): void
    {
        parent::setUp();

        $this->label(__('filament-qr-code::ui.batch_scan_qrcodes'));
        $this->icon(Heroicon::OutlinedQrCode);
        $this->color('primary');

        $this->modalHeading(__('filament-qr-code::ui.batch_qr_scanner'));
        $this->modalDescription(__('filament-qr-code::ui.collect_description'));
        $this->modalSubmitAction(false);
        $this->modalCancelActionLabel(__('filament-qr-code::ui.done'));
        // Done asks the collector first: with scans still queued it keeps the modal open (or confirms).
        $this->modalCancelAction(fn (Action $action): Action => $action->alpineClickHandler(
            "\$el.dispatchEvent(new CustomEvent('qr-collect-close', { bubbles: true, cancelable: true })) && close()",
        ));

        $this->modalContent(function (): View {
            /** @var view-string $viewName */
            $viewName = 'filament-qr-code::components.qr-collector-modal';

            return view($viewName, [
                'actionName' => $this->getName(),
                'scanPayload' => $this->getScanPayload(),
                'allowDuplicates' => $this->isDuplicatesAllowed(),
                'sound' => $this->hasSound(),
                'vibrate' => $this->hasVibration(),
                'beepFrequency' => $this->getBeepFrequencyHz(),
                'beepDuration' => $this->getBeepDurationMs(),
                'vibrateDuration' => $this->getVibrateDurationMs(),
                'hardwareScanner' => $this->isHardwareScannerEnabled(),
                'burstThresholdMs' => $this->getBurstThresholdMs(),
                'terminators' => $this->getTerminators(),
                'minBarcodeLength' => $this->getMinBarcodeLength(),
                'scanTimeoutMs' => $this->getScanTimeoutMs(),
                'fps' => $this->getEffectiveFps(),
                'qrbox' => $this->getQrbox(),
                'preferRearCamera' => $this->isPreferRearCamera(),
                'cameraControls' => $this->hasCameraControls(),
                'formats' => $this->getSupportedFormats(),
            ]);
        });
    }

    /** Accept the same code more than once in the collected list. */
    public function allowDuplicates(bool|Closure $condition = true): static
    {
        $this->allowDuplicates = $condition;

        return $this;
    }

    /** Callback run for each collected code. */
    public function onScan(?Closure $callback): static
    {
        $this->onItemScanned = $callback;

        return $this;
    }

    /**
     * Invoke the registered onScan callback for a collected code.
     *
     * The action modal runs in the browser, so host Livewire components
     * should forward each `qr-collector-item-added` window event (or call
     * `$wire.handleCollectorScan`, when defined) into this method to run
     * server-side post-processing for the scanned code.
     */
    public function handleScan(string $code, mixed $livewire = null): mixed
    {
        event(new QrCodeScanned(
            code: $code,
            source: 'collect-action',
            context: ['livewire' => is_object($livewire) ? $livewire::class : null],
        ));

        if ($this->onItemScanned === null) {
            return null;
        }

        return $this->evaluate($this->onItemScanned, [
            'code' => $code,
            'livewire' => $livewire,
            'action' => $this,
        ]);
    }

    /** Queued scans replay through the host's handleCollectorScan($code, $scanId) or live item check; without either there is nothing to queue. */
    protected function supportsOfflineQueue(): bool
    {
        $livewire = $this->getLivewire();

        return $livewire !== null && ($this->collectorNeedsItemCheck() || method_exists($livewire, 'handleCollectorScan'));
    }

    /** Without the host hook the modal only collects in the browser, so queue mode shows the banner instead. */
    protected function offlineQueueFallback(): OfflineMode
    {
        return OfflineMode::Banner;
    }

    /** @return array{0: string, 1: string}|null */
    protected function getOfflineQueueScope(): ?array
    {
        $livewire = $this->getLivewire();

        return $livewire !== null ? [$livewire::class, 'collect-action:'.$this->getName()] : null;
    }

    public function isDuplicatesAllowed(): bool
    {
        return (bool) $this->evaluate($this->allowDuplicates);
    }

    /** @return array<string, mixed> */
    public function getComponentScanPayload(): array
    {
        $livewire = $this->getLivewire();

        return [
            'allowDuplicates' => $this->isDuplicatesAllowed(),
            // $wire proxies every name, so the browser cannot probe for the hook itself.
            'wireScanHandler' => $livewire !== null && method_exists($livewire, 'handleCollectorScan'),
            ...ScanMessages::forAnnouncements(),
            ...($this->collectorNeedsItemCheck() ? [
                'hasItemRules' => true,
                'actionName' => $this->getName(),
                'scanFailedMessage' => ScanMessages::scanFailed(),
            ] : []),
            ...($this->isKeepInvalid() ? [
                'keepInvalid' => true,
            ] : []),
        ];
    }
}
