<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Support;

use Livewire\Component;

/**
 * The replay window for the host's handleCollectorScan($code, $scanId, $queuedAt)
 * hook. Item checks reject a stale queuedAt themselves (QrCollector::checkCollectorItem()),
 * but a collector or collect action that only has the host hook calls it
 * directly, so a Livewire `call` listener checks before the hook runs.
 *
 * @internal
 */
final class CollectorHookReplayWindow
{
    public const HOOK = 'handleCollectorScan';

    /**
     * Livewire `call` listener: skip a stale hook call and answer the browser
     * with the rejection, which puts the scan on the failed list.
     *
     * @param  array<int|string, mixed>  $params
     */
    public static function beforeCall(Component $component, string $method, array $params, mixed $componentContext, mixed $returnEarly): void
    {
        if ($method !== self::HOOK || ! is_callable($returnEarly) || ! method_exists($component, self::HOOK)) {
            return;
        }

        $params = array_values($params);
        $scanId = $params[1] ?? null;
        $queuedAt = $params[2] ?? null;
        $replay = ScanReplayContext::fromClient(
            is_string($scanId) ? $scanId : null,
            is_string($queuedAt) ? $queuedAt : null,
        );

        if (! $replay instanceof ScanReplayContext || ! app(ScanReplayGuard::class)->isStale($replay)) {
            return;
        }

        $returnEarly(['passes' => false, 'message' => (string) __('filament-qr-code::ui.scan_replay_expired')]);
    }
}
