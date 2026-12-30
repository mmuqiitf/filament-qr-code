<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Console\Doctor;

use Illuminate\Contracts\Cache\LockProvider;
use Illuminate\Support\Facades\Cache;
use Mmuqiitf\FilamentQrCode\Enums\OfflineMode;
use Throwable;

/**
 * Scan ledger persistence, lock support, and offline queue TTL checks for qr-code:doctor.
 *
 * @internal Not covered by semver; may change in any release.
 */
final class ScanLedgerChecks
{
    public function run(DoctorReport $report): void
    {
        $ttl = $this->intConfig('qr-code.scan.queue.ledger.ttl_minutes', 1440);
        $maxAge = $this->intConfig('qr-code.scan.queue.ledger.max_age_minutes', 1440);
        $ok = true;

        if ($ttl < 1 || $maxAge < 1) {
            $report->warn('qr-code.scan.queue.ledger.ttl_minutes and max_age_minutes must be at least 1.');
            $ok = false;
        } elseif ($maxAge > $ttl) {
            $report->warn('qr-code.scan.queue.ledger.max_age_minutes is longer than ttl_minutes: a scan queued that long ago could be applied twice once its id is forgotten. Keep max_age_minutes at or below ttl_minutes.');
            $ok = false;
        }

        $configured = config('qr-code.scan.queue.ledger.store');
        $store = is_string($configured) && $configured !== '' ? $configured : $this->stringConfig('cache.default');
        $driver = $this->stringConfig("cache.stores.{$store}.driver");

        // Per-field queueWhenOffline() cannot be seen from here, so only the
        // config default makes these hard warnings; otherwise they are notes.
        $queueByDefault = $this->offlineModeIsQueue();

        if (in_array($driver, ['array', 'null'], true)) {
            $message = "The scan ledger uses the [{$store}] cache store ({$driver} driver), which forgets scan ids between requests: a scan sent again is applied twice. Set qr-code.scan.queue.ledger.store to a store every web worker shares.";
            $queueByDefault
                ? $report->warn($message)
                : $report->info("{$message} Only matters for fields that use queueWhenOffline().");
            $ok = false;
        }

        try {
            $locks = Cache::store($store)->getStore() instanceof LockProvider;
        } catch (Throwable) {
            $locks = null;
        }

        if ($locks === null) {
            $message = "The scan ledger cache store [{$store}] could not be reached. Check qr-code.scan.queue.ledger.store.";
            $queueByDefault ? $report->fail($message) : $report->warn($message);
            $ok = false;
        } elseif ($locks === false) {
            $message = "The scan ledger cache store [{$store}] has no lock support: scans sent with a scan id (queueWhenOffline()) are refused with scan_ledger_unavailable. Set qr-code.scan.queue.ledger.store to redis, database, memcached, dynamodb or file.";

            if ($queueByDefault) {
                $report->fail($message);
                $ok = false;
            } else {
                $report->warn($message);
                $ok = false;
            }
        }

        if ($ok) {
            $report->pass("Scan ledger store [{$store}] persists scan ids ({$ttl} min).");
        }

        $this->checkClientQueueTtl($report, $ttl, $maxAge, $queueByDefault);
    }

    /**
     * The browser drops held scans after scan.queue.ttl_minutes. Past
     * ledger.max_age_minutes the server rejects a scan whose id has not been
     * processed yet; past ledger.ttl_minutes the ledger forgets the id, so a
     * retry could apply it again.
     */
    private function checkClientQueueTtl(DoctorReport $report, int $ledgerTtl, int $maxAge, bool $queueByDefault): void
    {
        $clientTtl = $this->intConfig('qr-code.scan.queue.ttl_minutes', 720);
        $emit = static function (string $message) use ($report, $queueByDefault): void {
            $queueByDefault
                ? $report->warn($message)
                : $report->info("{$message} Only matters for fields that use queueWhenOffline().");
        };

        if ($maxAge >= 1 && $clientTtl >= $maxAge) {
            $emit("qr-code.scan.queue.ttl_minutes ({$clientTtl}) is not below qr-code.scan.queue.ledger.max_age_minutes ({$maxAge}): the browser can still hold a scan after the replay window, so an unseen queued scan could be rejected as expired when sent. Keep the browser TTL below max_age_minutes.");
        }

        if ($ledgerTtl >= 1 && $clientTtl >= $ledgerTtl) {
            $emit("qr-code.scan.queue.ttl_minutes ({$clientTtl}) is not below qr-code.scan.queue.ledger.ttl_minutes ({$ledgerTtl}): the browser can still hold a scan after the ledger forgot its id, so a retry could apply it twice. Keep the browser TTL below the ledger TTL.");
        }
    }

    private function offlineModeIsQueue(): bool
    {
        $offline = config('qr-code.scan.offline');

        return $offline === OfflineMode::Queue || $offline === OfflineMode::Queue->value;
    }

    private function stringConfig(string $key): string
    {
        $value = config($key);

        return is_string($value) ? $value : '';
    }

    private function intConfig(string $key, int $default): int
    {
        $value = config($key);

        return is_numeric($value) ? (int) $value : $default;
    }
}
