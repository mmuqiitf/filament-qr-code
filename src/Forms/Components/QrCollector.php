<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Forms\Components;

use Closure;
use Filament\Forms\Components\Field;
use Filament\Support\Components\Attributes\Exposed;
use InvalidArgumentException;
use Mmuqiitf\FilamentQrCode\Concerns\HasAnnouncements;
use Mmuqiitf\FilamentQrCode\Concerns\HasCameraScanning;
use Mmuqiitf\FilamentQrCode\Concerns\HasCodeNormalization;
use Mmuqiitf\FilamentQrCode\Concerns\HasCollectorChecks;
use Mmuqiitf\FilamentQrCode\Concerns\HasFeedback;
use Mmuqiitf\FilamentQrCode\Concerns\HasGs1Scan;
use Mmuqiitf\FilamentQrCode\Concerns\HasHardwareScanner;
use Mmuqiitf\FilamentQrCode\Concerns\HasRenderHookScopes;
use Mmuqiitf\FilamentQrCode\Concerns\HasScanPayload;
use Mmuqiitf\FilamentQrCode\Enums\OfflineMode;
use Mmuqiitf\FilamentQrCode\Events\ScanReplayDeduplicated;
use Mmuqiitf\FilamentQrCode\Exceptions\ScanReplayInFlightException;
use Mmuqiitf\FilamentQrCode\Support\CollectorCsv;
use Mmuqiitf\FilamentQrCode\Support\ScanMessages;
use Mmuqiitf\FilamentQrCode\Support\ScanReplayAttempt;
use Mmuqiitf\FilamentQrCode\Support\ScanReplayContext;
use Mmuqiitf\FilamentQrCode\Support\ScanReplayRunner;
use Mmuqiitf\FilamentQrCode\Validation\CollectorItemRules;
use Mmuqiitf\FilamentQrCode\Validation\CollectorMaxItems;
use Mmuqiitf\FilamentQrCode\Validation\CollectorQuantity;
use Mmuqiitf\FilamentQrCode\Validation\DistinctCodes;

class QrCollector extends Field
{
    use HasAnnouncements;
    use HasCameraScanning;
    use HasCodeNormalization;
    use HasCollectorChecks;
    use HasFeedback;
    use HasGs1Scan;
    use HasHardwareScanner;
    use HasRenderHookScopes;
    use HasScanPayload;

    protected string $view = 'filament-qr-code::components.qr-collector';

    protected bool|Closure $allowDuplicates = false;

    protected int|Closure $delayBetweenScansMs = 1200;

    protected bool|Closure $quantity = false;

    protected int|Closure|null $maxItems = null;

    protected bool|Closure $csvImport = false;

    protected bool|Closure $csvExport = false;

    protected string|Closure|null $csvFileName = null;

    protected bool $hasRegisteredCollectorItemRule = false;

    protected bool $hasRegisteredMaxItemsRule = false;

    protected bool $hasRegisteredQuantityRule = false;

    protected bool|Closure $reportAllInvalid = false;

    protected ?Closure $onItemAcceptedCallback = null;

    /**
     * Server callback invoked after a live scan passes checks (or immediately
     * when no checks exist). Takes precedence over a host `handleCollectorScan()`
     * method on this collector so each scan runs through a single funnel.
     * Receives `$code`, `$scanId`, `$queuedAt`, and `$replay`.
     * Return `false` or `['passes' => false, 'message' => '...']` to reject.
     *
     * Note: outside `queueWhenOffline()`, the callback runs after the browser
     * adds the item locally (matching `handleCollectorScan()`); pair with
     * `validateItemUsing()` / `itemRules()` or `queueWhenOffline()` to block
     * rejected codes from entering the list.
     */
    public function onItemAccepted(?Closure $callback): static
    {
        $this->onItemAcceptedCallback = $callback;

        return $this;
    }

    /** Whether a fluent `onItemAccepted()` callback is configured. */
    public function hasOnItemAccepted(): bool
    {
        return $this->onItemAcceptedCallback !== null;
    }

    /**
     * Invoke the collector's fluent `onItemAccepted()` callback; called by the
     * collector JS (and usable from tests via `ScanTestHelper::acceptCollectorItem()`).
     *
     * @return array{passes: bool, message: ?string, expired?: bool, duplicate?: bool, in_flight?: bool, ledger_unavailable?: bool}
     */
    #[Exposed]
    public function acceptCollectorItem(string $code, ?string $scanId = null, ?string $queuedAt = null): array
    {
        if ($this->collectorUnavailableForChecks() || $this->onItemAcceptedCallback === null) {
            return ['passes' => false, 'message' => (string) __('filament-qr-code::ui.scan_rejected')];
        }

        $replay = ScanReplayContext::fromClient($scanId, $queuedAt);

        if (! $replay instanceof ScanReplayContext) {
            return $this->runItemAcceptedCallback($code, null);
        }

        [$livewireClass, $slot] = $this->acceptReplayScope();

        /** @var array{passes: bool, message: ?string, expired?: bool, duplicate?: bool, in_flight?: bool, ledger_unavailable?: bool} */
        return ScanReplayRunner::run(
            replay: $replay,
            livewireClass: $livewireClass,
            slot: $slot,
            run: function (ScanReplayAttempt $attempt) use ($code, $replay): array {
                try {
                    $outcome = $this->runItemAcceptedCallback($code, $replay);
                } catch (ScanReplayInFlightException) {
                    $attempt->dontRemember();

                    return ['passes' => false, 'message' => null, 'in_flight' => true];
                } catch (\Throwable $exception) {
                    $attempt->dontRemember();

                    throw $exception;
                }

                if (($outcome['in_flight'] ?? false) === true || ($outcome['ledger_unavailable'] ?? false) === true) {
                    $attempt->dontRemember();
                }

                return $outcome;
            },
            stale: static fn (string $message): array => ['passes' => false, 'message' => $message],
            reapply: static function (): void {},
            inFlight: static fn (): array => ['passes' => false, 'message' => null, 'in_flight' => true],
            ledgerUnavailable: static fn (string $message): array => ['passes' => false, 'message' => $message, 'ledger_unavailable' => true],
            deduplicatedEvent: function (array $outcome, ScanReplayContext $replay) use ($livewireClass): ScanReplayDeduplicated {
                $livewireId = null;

                if (isset($this->container)) {
                    try {
                        $livewireId = $this->getLivewire()->getId();
                    } catch (\Throwable) {
                        $livewireId = null;
                    }
                }

                return new ScanReplayDeduplicated(
                    scanId: $replay->scanId,
                    outcome: $outcome,
                    field: $this->getName(),
                    livewireClass: $livewireClass,
                    livewireId: $livewireId,
                );
            },
        );
    }

    /**
     * @return array{passes: bool, message: ?string, duplicate?: bool, in_flight?: bool, ledger_unavailable?: bool}
     */
    private function runItemAcceptedCallback(string $code, ?ScanReplayContext $replay): array
    {
        $outcome = $this->evaluate($this->onItemAcceptedCallback, [
            'code' => $code,
            'scanId' => $replay?->scanId,
            'queuedAt' => $replay?->queuedAt,
            'replay' => $replay,
        ], [
            ScanReplayContext::class => $replay,
        ]);

        if ($outcome === false) {
            return ['passes' => false, 'message' => (string) __('filament-qr-code::ui.scan_rejected')];
        }

        if (is_array($outcome) && array_key_exists('passes', $outcome)) {
            /** @var array{passes: bool, message: ?string, duplicate?: bool, in_flight?: bool, ledger_unavailable?: bool} */
            return ['message' => null, ...$outcome, 'passes' => (bool) $outcome['passes']];
        }

        return ['passes' => true, 'message' => null];
    }

    /** @return array{0: string, 1: string} */
    private function acceptReplayScope(): array
    {
        $scope = $this->getOfflineQueueScope();

        if ($scope !== null) {
            return [$scope[0], 'collector-accept:'.$scope[1]];
        }

        $livewireClass = static::class;

        if (isset($this->container)) {
            try {
                $livewireClass = $this->getLivewire()::class;
            } catch (\Throwable) {
                $livewireClass = static::class;
            }
        }

        return [$livewireClass, 'collector-accept:'.$this->getName()];
    }

    /**
     * Opt-in submit validation mode: report every invalid collected item in
     * one joined summary message instead of stopping at the first failure.
     * Defaults to `false` in `1.x`.
     */
    public function reportAllInvalid(bool|Closure $condition = true): static
    {
        $this->reportAllInvalid = $condition;

        return $this;
    }

    /** Whether submit validation reports all invalid collected items. */
    public function shouldReportAllInvalid(): bool
    {
        return (bool) $this->evaluate($this->reportAllInvalid);
    }

    /** Accept the same code more than once in the list (browser-side check). */
    public function allowDuplicates(bool|Closure $condition = true): static
    {
        $this->allowDuplicates = $condition;

        return $this;
    }

    /** Track a quantity per unique code so rescans increment the count instead of rejecting duplicates. */
    public function quantity(bool|Closure $condition = true): static
    {
        $this->quantity = $condition;
        $this->registerQuantityRule();

        return $this;
    }

    /** Cap how many items the collector can hold, enforced in the browser and on submit. */
    public function maxItems(int|Closure|null $max): static
    {
        if (is_int($max) && $max < 1) {
            throw new InvalidArgumentException('QrCollector::maxItems() must be at least 1, or null for unlimited.');
        }

        $this->maxItems = $max;
        $this->registerMaxItemsRule();

        return $this;
    }

    /** Enable importing collected items from a CSV file (respects normalizeWith(), gs1(), itemRules(), and maxItems()). */
    public function csvImport(bool|Closure $condition = true): static
    {
        $this->csvImport = $condition;

        return $this;
    }

    /** Enable exporting collected items as a CSV download. */
    public function csvExport(bool|Closure $condition = true, string|Closure|null $fileName = null): static
    {
        $this->csvExport = $condition;

        if ($fileName !== null) {
            $this->csvFileName = $fileName;
        }

        return $this;
    }

    /** Enable both CSV import and CSV export on this collector. */
    public function csv(bool|Closure $import = true, bool|Closure $export = true, string|Closure|null $fileName = null): static
    {
        $this->csvImport($import);
        $this->csvExport($export, $fileName);

        return $this;
    }

    /** Pause in milliseconds before the next camera scan is accepted. */
    public function delayBetweenScans(int|Closure $ms): static
    {
        $this->delayBetweenScansMs = $ms;

        return $this;
    }

    /**
     * Server-side duplicate guard to match the client-side
     * allowDuplicates(false): identical codes fail submit-time validation.
     */
    public function distinctItems(bool|Closure $condition = true): static
    {
        $this->rule('array', $condition);
        $this->rule(new DistinctCodes, $condition);

        return $this;
    }

    /**
     * Format collected items as an RFC 4180 CSV string (includes a `qty` column in quantity mode).
     *
     * @param  iterable<int|string, mixed>  $items
     */
    public function toCsv(iterable $items): string
    {
        return CollectorCsv::format($items, $this->hasQuantity());
    }

    /**
     * Parse and validate a CSV upload against the collector's normalizer, GS1, itemRules, duplicates, and maxItems settings.
     *
     * @param  array<int, mixed>|null  $existing
     * @return array{items: list<string|array{code: string, qty: int}>, added: int, rejected: list<array{row: int, code: string, reason: string}>}
     */
    #[Exposed]
    public function importCollectorCsv(string $csv, ?array $existing = null): array
    {
        $hasQuantity = $this->hasQuantity();
        $seed = $existing ?? $this->currentStateArray();

        if (! $this->isCsvImportEnabled() || $this->collectorUnavailableForChecks()) {
            return [
                'items' => CollectorCsv::normalizeExistingItems($seed, $hasQuantity),
                'added' => 0,
                'rejected' => [],
            ];
        }

        return CollectorCsv::import(
            csv: $csv,
            existing: $seed,
            hasQuantity: $hasQuantity,
            allowDuplicates: $this->isDuplicatesAllowed(),
            maxItems: $this->getMaxItems(),
            checkItem: fn (string $rawCode): array => $this->checkCollectorItem($rawCode),
            normalizeFallback: fn (string $rawCode): string => $this->applyCodeNormalizer($rawCode),
            translate: static fn (string $key, array $replace = []): string => (string) __($key, $replace),
        );
    }

    /** Whether duplicate codes are allowed in non-quantity mode. */
    public function isDuplicatesAllowed(): bool
    {
        return (bool) $this->evaluate($this->allowDuplicates);
    }

    /** Whether quantity tracking per code is enabled. */
    public function hasQuantity(): bool
    {
        return (bool) $this->evaluate($this->quantity);
    }

    /** Maximum number of items allowed in the collector, or null when unlimited. */
    public function getMaxItems(): ?int
    {
        $max = $this->evaluate($this->maxItems);

        if ($max === null) {
            return null;
        }

        if (! is_int($max) && ! is_numeric($max)) {
            throw new InvalidArgumentException('QrCollector::maxItems() must evaluate to an integer or null.');
        }

        $value = (int) $max;

        if ($value < 1) {
            throw new InvalidArgumentException('QrCollector::maxItems() must be at least 1, or null for unlimited.');
        }

        return $value;
    }

    /** Whether CSV import is enabled on this collector. */
    public function isCsvImportEnabled(): bool
    {
        return (bool) $this->evaluate($this->csvImport);
    }

    /** Whether CSV export is enabled on this collector. */
    public function isCsvExportEnabled(): bool
    {
        return (bool) $this->evaluate($this->csvExport);
    }

    /** Filename used when exporting collected items to CSV. */
    public function getCsvFileName(): string
    {
        $custom = $this->evaluate($this->csvFileName);

        if (is_string($custom) && trim($custom) !== '') {
            return trim($custom);
        }

        return 'collected-codes.csv';
    }

    /** Minimum delay in milliseconds between camera scans. */
    public function getDelayBetweenScansMs(): int
    {
        return (int) $this->evaluate($this->delayBetweenScansMs);
    }

    /** @return array<string, mixed> */
    public function getComponentScanPayload(): array
    {
        $hasQuantity = $this->hasQuantity();
        $maxItems = $this->getMaxItems();
        $csvImport = $this->isCsvImportEnabled();
        $csvExport = $this->isCsvExportEnabled();
        $collectorMessages = ($maxItems !== null || $csvImport) ? ScanMessages::forCollector() : [];

        $hasItemAccepted = $this->hasOnItemAccepted();

        return [
            'allowDuplicates' => $this->isDuplicatesAllowed(),
            'delayBetweenScansMs' => $this->getDelayBetweenScansMs(),
            // $wire proxies every name, so the browser cannot probe for the hook itself.
            // A fluent onItemAccepted() callback takes precedence over handleCollectorScan().
            'wireScanHandler' => $hasItemAccepted ? false : $this->hostDefinesCollectorScanHandler(),
            'hasItemRules' => $this->collectorNeedsItemCheck(),
            ...($hasItemAccepted ? [
                'itemAcceptHandler' => true,
                'scanFailedMessage' => ScanMessages::scanFailed(),
                ...$this->componentKeyPayload(),
            ] : []),
            ...ScanMessages::forAnnouncements(),
            ...$this->getAnnouncementsScanPayload(),
            ...$this->getAnnouncementComponentKey(),
            ...($hasQuantity ? ['quantity' => true] : []),
            ...($maxItems !== null ? [
                'maxItems' => $maxItems,
                'maxItemsMessage' => $collectorMessages['maxItemsMessage'],
            ] : []),
            ...($csvImport ? [
                'csvImport' => true,
                'csvImportSummary' => $collectorMessages['csvImportSummary'],
                'csvImportSuccess' => $collectorMessages['csvImportSuccess'],
                'csvRejectedRow' => $collectorMessages['csvRejectedRow'],
                'scanFailedMessage' => ScanMessages::scanFailed(),
                ...$this->componentKeyPayload(),
            ] : []),
            ...($csvExport ? [
                'csvExport' => true,
                'csvFileName' => $this->getCsvFileName(),
            ] : []),
            ...($this->collectorNeedsItemCheck() ? [
                'scanFailedMessage' => ScanMessages::scanFailed(),
                ...$this->componentKeyPayload(),
            ] : []),
            ...($this->isKeepInvalid() ? [
                'keepInvalid' => true,
            ] : []),
        ];
    }

    /**
     * Custom announcement text is resolved on the server, which needs the key.
     *
     * @return array{componentKey?: string}
     */
    protected function getAnnouncementComponentKey(): array
    {
        if ($this->announceUsing === null) {
            return [];
        }

        return $this->componentKeyPayload();
    }

    /**
     * @return array{componentKey?: string}
     */
    protected function componentKeyPayload(): array
    {
        try {
            $key = $this->getKey();
        } catch (\Throwable) {
            return [];
        }

        return filled($key) ? ['componentKey' => $key] : [];
    }

    protected function onCollectorChecksConfigured(): void
    {
        $this->registerCollectorItemRule();
    }

    protected function registerCollectorItemRule(): void
    {
        if ($this->hasRegisteredCollectorItemRule) {
            return;
        }

        $this->hasRegisteredCollectorItemRule = true;

        $this->rule(fn (): CollectorItemRules => new CollectorItemRules($this));
    }

    protected function registerMaxItemsRule(): void
    {
        if ($this->hasRegisteredMaxItemsRule) {
            return;
        }

        $this->hasRegisteredMaxItemsRule = true;

        $this->rule(fn (): CollectorMaxItems => new CollectorMaxItems($this));
    }

    protected function registerQuantityRule(): void
    {
        if ($this->hasRegisteredQuantityRule) {
            return;
        }

        $this->hasRegisteredQuantityRule = true;

        $this->rule(fn (): CollectorQuantity => new CollectorQuantity($this));
    }

    /** Queued scans wait for the item check, onItemAccepted(), or the host hook; without any there is nothing to queue. */
    protected function supportsOfflineQueue(): bool
    {
        return $this->collectorNeedsItemCheck() || $this->hasOnItemAccepted() || $this->hostDefinesCollectorScanHandler();
    }

    /** A collector with no server work accepts locally, so queue mode shows the banner instead. */
    protected function offlineQueueFallback(): OfflineMode
    {
        return OfflineMode::Banner;
    }

    /** @return array{0: string, 1: string}|null */
    protected function getOfflineQueueScope(): ?array
    {
        if (! isset($this->container)) {
            return null;
        }

        try {
            $statePath = $this->getStatePath();

            return is_string($statePath) && $statePath !== '' ? [$this->getLivewire()::class, $statePath] : null;
        } catch (\Throwable) {
            return null;
        }
    }

    /**
     * Fields reach Livewire through their schema container; a field built
     * outside a schema (e.g. in a unit test) has no host to call.
     */
    protected function hostDefinesCollectorScanHandler(): bool
    {
        if (! isset($this->container)) {
            return false;
        }

        try {
            $livewire = $this->getContainer()->getLivewire();
        } catch (\TypeError) {
            // A schema made without a Livewire component returns null through a non-nullable getter.
            return false;
        }

        return method_exists($livewire, 'handleCollectorScan');
    }

    /** @return array<int, mixed> */
    protected function currentStateArray(): array
    {
        if (! isset($this->container)) {
            return [];
        }

        try {
            $state = $this->getState();
        } catch (\Throwable) {
            return [];
        }

        return is_array($state) ? $state : [];
    }
}
