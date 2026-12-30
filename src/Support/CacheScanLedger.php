<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Support;

use Illuminate\Cache\Repository;
use Illuminate\Contracts\Cache\Factory;
use Illuminate\Contracts\Cache\Lock;
use Illuminate\Contracts\Cache\LockProvider;
use Mmuqiitf\FilamentQrCode\Contracts\ScanLedger;
use Mmuqiitf\FilamentQrCode\Exceptions\ScanLedgerUnavailableException;

/**
 * The default ScanLedger: Laravel's cache, with no migration. Use a store that
 * every web worker shares (redis, database, memcached, file); the array and
 * null stores forget between requests, so nothing is deduplicated.
 *
 * A claim is an owner-checked lock. complete() and release() drop only the
 * lock this instance acquired, so a request that finishes after its lock
 * expired cannot delete the claim a later request took over.
 *
 * Config: qr-code.scan.queue.ledger.store, .ttl_minutes and .lock_seconds.
 */
final class CacheScanLedger implements ScanLedger
{
    /** @var array<string, Lock> */
    private array $claims = [];

    public function __construct(private readonly Factory $cache) {}

    public function claim(string $key): bool
    {
        $store = $this->repository()->getStore();

        if (! $store instanceof LockProvider) {
            throw new ScanLedgerUnavailableException('The scan ledger cache store cannot lock scan ids. Set qr-code.scan.queue.ledger.store to a store with lock support (redis, database, memcached, dynamodb, file).');
        }

        $lock = $store->lock(
            $this->claimKey($key),
            ConfigValue::int('qr-code.scan.queue.ledger.lock_seconds', 120, minimum: 1),
        );

        if (! $lock->get()) {
            return false;
        }

        $this->claims[$key] = $lock;

        return true;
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
        try {
            $this->repository()->put(
                $this->outcomeKey($key),
                $outcome,
                ConfigValue::int('qr-code.scan.queue.ledger.ttl_minutes', 1440, minimum: 1) * 60,
            );
        } finally {
            $this->release($key);
        }
    }

    public function release(string $key): void
    {
        $lock = $this->claims[$key] ?? null;
        unset($this->claims[$key]);

        if (! $lock instanceof Lock) {
            return;
        }

        $lock->release();
    }

    private function repository(): Repository
    {
        $store = function_exists('config') ? config('qr-code.scan.queue.ledger.store') : null;
        $repository = $this->cache->store(is_string($store) && $store !== '' ? $store : null);

        if (! $repository instanceof Repository) {
            throw new ScanLedgerUnavailableException('The scan ledger needs a Laravel cache repository.');
        }

        return $repository;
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
