<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Support;

use Mmuqiitf\FilamentQrCode\Enums\QueueSubmitGuard;

/**
 * The `offlineQueue` payload for a surface in OfflineMode::Queue: limits from
 * the component or config, the ledger lock time (the browser keeps retrying
 * past it), and the user- and component-scoped storage key.
 *
 * @internal Payload for the package JS; not covered by semver.
 */
final class OfflineQueueOptions
{
    /**
     * @return array{maxItems: int, ttlMinutes: int, lockSeconds: int, storage: string, submitGuard: string, key: ?string, fullMessage: string}
     */
    public static function payload(?int $maxItems, ?int $ttlMinutes, ?string $livewireClass, ?string $slot, ?QueueSubmitGuard $submitGuard = null): array
    {
        $storage = function_exists('config') ? config('qr-code.scan.queue.storage', 'local') : 'local';

        return [
            'maxItems' => max(1, $maxItems ?? ConfigValue::int('qr-code.scan.queue.max_items', 200, minimum: 1)),
            'ttlMinutes' => max(1, $ttlMinutes ?? ConfigValue::int('qr-code.scan.queue.ttl_minutes', 720, minimum: 1)),
            'lockSeconds' => ConfigValue::int('qr-code.scan.queue.ledger.lock_seconds', 120, minimum: 1),
            'storage' => $storage === 'memory' ? 'memory' : 'local',
            'submitGuard' => ($submitGuard ?? self::configuredGuard())->value,
            'key' => $livewireClass !== null && $slot !== null ? app(ScanReplayGuard::class)->queueKey($livewireClass, $slot) : null,
            'fullMessage' => (string) __('filament-qr-code::ui.offline_queue_full'),
        ];
    }

    private static function configuredGuard(): QueueSubmitGuard
    {
        $configured = function_exists('config') ? config('qr-code.scan.queue.submit_guard') : null;

        if ($configured instanceof QueueSubmitGuard) {
            return $configured;
        }

        return is_string($configured) ? (QueueSubmitGuard::tryFrom($configured) ?? QueueSubmitGuard::Block) : QueueSubmitGuard::Block;
    }
}
