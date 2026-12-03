<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Support;

use Closure;
use Filament\Facades\Filament;
use Illuminate\Support\Carbon;
use Mmuqiitf\FilamentQrCode\Contracts\ScanLedger;
use Throwable;

/**
 * Runs a scan handler at most once per scan id: the first request does the
 * work and the ledger keeps its outcome; later requests with the same id get
 * that outcome back.
 *
 * @internal Not covered by semver; use ScanReplay::once() or bind your own ScanLedger.
 */
final class ScanReplayGuard
{
    public function __construct(private readonly ScanLedger $ledger) {}

    /** Scope for one component of one signed-in user: ids from other users or components never meet. */
    public function scope(string $livewireClass, string $slot): string
    {
        return hash('sha256', implode('|', [$this->principal(), $livewireClass, $slot]));
    }

    public function key(string $scope, string $scanId): string
    {
        return hash('sha256', $scope.'|'.$scanId);
    }

    /** A scan queued longer ago than qr-code.scan.queue.ledger.max_age_minutes is too old to apply. */
    public function isStale(ScanReplayContext $replay): bool
    {
        $queuedAt = $replay->queuedAtTime();

        if (! $queuedAt instanceof Carbon) {
            return false;
        }

        return $queuedAt->lessThan(Carbon::now()->subMinutes(ConfigValue::int('qr-code.scan.queue.ledger.max_age_minutes', 1440, minimum: 1)));
    }

    /**
     * @param  Closure(ScanReplayAttempt): array<string, mixed>  $handler  Does the real work; returns the payload for the browser.
     * @param  Closure(array<string, mixed>): void  $onDuplicate  Re-applies the recorded outcome's state without the side effects.
     * @param  Closure(): array<string, mixed>  $inFlight  The payload when another request is still processing this id.
     * @return array<string, mixed>
     */
    public function run(ScanReplayContext $replay, string $scope, Closure $handler, Closure $onDuplicate, Closure $inFlight): array
    {
        $key = $this->key($scope, $replay->scanId);
        $outcome = $this->ledger->outcome($key);

        if ($outcome === null) {
            if (! $this->ledger->claim($key)) {
                // The holder may have finished between the two calls.
                $outcome = $this->ledger->outcome($key);

                if ($outcome === null) {
                    return $inFlight();
                }
            } else {
                $outcome = $this->ledger->outcome($key);

                if ($outcome !== null) {
                    $this->ledger->release($key);
                }
            }
        }

        if ($outcome !== null) {
            $onDuplicate($outcome);

            return [...$outcome, 'duplicate' => true];
        }

        $attempt = new ScanReplayAttempt;

        try {
            $payload = $handler($attempt);
        } catch (Throwable $exception) {
            $this->ledger->release($key);

            throw $exception;
        }

        if ($attempt->shouldRemember()) {
            $this->ledger->complete($key, $payload);
        } else {
            $this->ledger->release($key);
        }

        return $payload;
    }

    /** Run $callback unless this scan id was already seen in $scope; true when it ran. A missing or malformed id always runs. */
    public function once(?string $scanId, Closure $callback, string $scope): bool
    {
        $replay = ScanReplayContext::fromClient($scanId);

        if (! $replay instanceof ScanReplayContext) {
            $callback();

            return true;
        }

        $key = $this->key($this->scope('host', $scope), $replay->scanId);

        if ($this->ledger->outcome($key) !== null || ! $this->ledger->claim($key)) {
            return false;
        }

        try {
            $callback();
        } catch (Throwable $exception) {
            $this->ledger->release($key);

            throw $exception;
        }

        $this->ledger->complete($key, ['once' => true]);

        return true;
    }

    private function principal(): string
    {
        try {
            $id = auth()->id();

            if ($id === null && class_exists(Filament::class)) {
                $id = Filament::auth()->id();
            }
        } catch (Throwable) {
            $id = null;
        }

        if ($id !== null) {
            return 'user:'.$id;
        }

        $request = request();

        return $request->hasSession() ? 'session:'.$request->session()->getId() : 'guest';
    }
}
