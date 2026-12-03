<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Support;

use Illuminate\Contracts\Cache\Factory;
use Illuminate\Contracts\Cache\Repository;
use Mmuqiitf\FilamentQrCode\Contracts\ScanLedger;

/**
 * The default ScanLedger: Laravel's cache, with no migration. Use a store that
 * every web worker shares (redis, database, memcached, file); the array and
 * null stores forget between requests, so nothing is deduplicated.
 *
 * Config: qr-code.scan.queue.ledger.store, .ttl_minutes and .lock_seconds.
 */
final class CacheScanLedger implements ScanLedger
{
    public function __construct(private readonly Factory $cache) {}

    public function claim(string $key): bool
    {
        return $this->repository()->add($this->claimKey($key), 1, ConfigValue::int('qr-code.scan.queue.ledger.lock_seconds', 10, minimum: 1));
    }

    public function outcome(string $key): ?array
    {
        $outcome = $this->repository()->get($this->outcomeKey($key));

        if (! is_array($outcome)) {
            return null;
        }

        /** @var array<string, mixed> $outcome */
        return $outcome;
    }

    public function complete(string $key, array $outcome): void
    {
        $this->repository()->put($this->outcomeKey($key), $outcome, ConfigValue::int('qr-code.scan.queue.ledger.ttl_minutes', 1440, minimum: 1) * 60);
        $this->repository()->forget($this->claimKey($key));
    }

    public function release(string $key): void
    {
        $this->repository()->forget($this->claimKey($key));
    }

    private function repository(): Repository
    {
        $store = function_exists('config') ? config('qr-code.scan.queue.ledger.store') : null;

        return $this->cache->store(is_string($store) && $store !== '' ? $store : null);
    }

    private function claimKey(string $key): string
    {
        return "filament-qr-code:scan-ledger:{$key}:claim";
    }

    private function outcomeKey(string $key): string
    {
        return "filament-qr-code:scan-ledger:{$key}:outcome";
    }
}
