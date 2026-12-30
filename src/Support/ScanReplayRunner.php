<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Support;

use Closure;
use Mmuqiitf\FilamentQrCode\Events\ScanReplayDeduplicated;
use Mmuqiitf\FilamentQrCode\Exceptions\ScanLedgerUnavailableException;

/**
 * Shared replay envelope around ScanReplayGuard for scanner fields, sequences,
 * and GS1 station listeners: stale check, duplicate event dispatch, in-flight
 * handling, and ledger-unavailable fallback.
 *
 * @internal Not covered by semver; may change in any release.
 */
final class ScanReplayRunner
{
    /**
     * @param  Closure(ScanReplayAttempt): array<string, mixed>  $run
     * @param  Closure(string): array<string, mixed>  $stale
     * @param  Closure(array<string, mixed>, ScanReplayContext): void  $reapply
     * @param  Closure(): array<string, mixed>  $inFlight
     * @param  Closure(string): array<string, mixed>  $ledgerUnavailable
     * @param  Closure(array<string, mixed>, ScanReplayContext): ScanReplayDeduplicated  $deduplicatedEvent
     * @return array<string, mixed>
     */
    public static function run(
        ScanReplayContext $replay,
        string $livewireClass,
        string $slot,
        Closure $run,
        Closure $stale,
        Closure $reapply,
        Closure $inFlight,
        Closure $ledgerUnavailable,
        Closure $deduplicatedEvent,
    ): array {
        $guard = app(ScanReplayGuard::class);
        $scope = $guard->scope($livewireClass, $slot);

        try {
            /** @var array<string, mixed> */
            return $guard->run(
                $replay,
                $scope,
                static function (ScanReplayAttempt $attempt) use ($guard, $replay, $run, $stale): array {
                    if ($guard->isStale($replay)) {
                        $attempt->dontRemember();

                        /** @var array<string, mixed> $response */
                        $response = $stale((string) __('filament-qr-code::ui.scan_replay_expired'));

                        return [...$response, 'expired' => true];
                    }

                    return $run($attempt);
                },
                static function (array $outcome) use ($replay, $reapply, $deduplicatedEvent): void {
                    $reapply($outcome, $replay);

                    event($deduplicatedEvent($outcome, $replay));
                },
                $inFlight,
            );
        } catch (ScanLedgerUnavailableException $exception) {
            report($exception);

            return $ledgerUnavailable((string) __('filament-qr-code::ui.scan_ledger_unavailable'));
        }
    }
}
