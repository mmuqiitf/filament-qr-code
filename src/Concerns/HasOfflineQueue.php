<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Concerns;

use Closure;
use Illuminate\Database\Eloquent\Model;
use Mmuqiitf\FilamentQrCode\Enums\OfflineMode;
use Mmuqiitf\FilamentQrCode\Enums\QueueSubmitGuard;
use Mmuqiitf\FilamentQrCode\Support\OfflineQueueOptions;
use Throwable;

/**
 * Offline mode, offline queue limits, submit guard, and browser queue scoping
 * for camera-enabled scan surfaces.
 *
 * @internal Composed by {@see HasCameraScanning}; not a standalone public API.
 */
trait HasOfflineQueue
{
    protected OfflineMode|string|Closure|null $offline = null;

    protected bool $offlineCustomized = false;

    protected bool|Closure|null $blockWhenOffline = null;

    protected bool|Closure|null $queueWhenOffline = null;

    protected ?int $offlineQueueMaxItems = null;

    protected ?int $offlineQueueTtlMinutes = null;

    protected QueueSubmitGuard|Closure|null $queueSubmitGuard = null;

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
}
