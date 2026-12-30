<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Support;

use Filament\Actions\Contracts\HasActions;
use Livewire\Component;
use Mmuqiitf\FilamentQrCode\Events\ScanReplayDeduplicated;
use Mmuqiitf\FilamentQrCode\Exceptions\ScanLedgerUnavailableException;
use Mmuqiitf\FilamentQrCode\Exceptions\ScanReplayInFlightException;
use Mmuqiitf\FilamentQrCode\Tables\Actions\QrCollectAction;
use ReflectionMethod;

/**
 * Livewire `call` interceptor for collector hooks and mounted `QrCollectAction` item checks.
 *
 * Wraps queued `handleCollectorScan($code, $scanId, $queuedAt)` calls in the scan
 * ledger so duplicate retries return the recorded outcome even past `max_age_minutes`,
 * and dispatches `checkCollectActionItem` onto mounted `QrCollectAction` instances
 * without closing the modal.
 *
 * @internal
 */
final class CollectorHookReplayWindow
{
    public const HOOK = 'handleCollectorScan';

    public const ACTION_ITEM_CHECK = 'checkCollectActionItem';

    /**
     * Livewire `call` listener for collector hooks and mounted collect-action checks.
     *
     * @param  array<int|string, mixed>  $params
     */
    public static function beforeCall(Component $component, string $method, array $params, mixed $componentContext, mixed $returnEarly): void
    {
        if (! is_callable($returnEarly)) {
            return;
        }

        if ($method === self::ACTION_ITEM_CHECK) {
            self::handleActionItemCheck($component, $params, $returnEarly);

            return;
        }

        if ($method === self::HOOK) {
            self::handleCollectorHook($component, $params, $returnEarly);
        }
    }

    /**
     * @param  array<int|string, mixed>  $params
     */
    private static function handleActionItemCheck(Component $component, array $params, callable $returnEarly): void
    {
        if (! $component instanceof HasActions) {
            return;
        }

        $params = array_values($params);
        $actionName = is_string($params[0] ?? null) && $params[0] !== '' ? $params[0] : null;
        $code = is_string($params[1] ?? null) ? $params[1] : '';
        $scanId = is_string($params[2] ?? null) ? $params[2] : null;
        $queuedAt = is_string($params[3] ?? null) ? $params[3] : null;

        $candidates = method_exists($component, 'getMountedActions')
            ? array_reverse($component->getMountedActions())
            : [];

        if (method_exists($component, 'getMountedTableAction')) {
            $tableAction = $component->getMountedTableAction();

            if ($tableAction !== null) {
                $candidates[] = $tableAction;
            }
        }

        $action = null;

        foreach ($candidates as $mounted) {
            if ($mounted instanceof QrCollectAction && ($actionName === null || $mounted->getName() === $actionName)) {
                $action = $mounted;

                break;
            }
        }

        if (! $action instanceof QrCollectAction) {
            $returnEarly(['passes' => false, 'message' => (string) __('filament-qr-code::ui.scan_failed')]);

            return;
        }

        if ($action->isHidden() || $action->isDisabled() || ! $action->isAuthorized()) {
            $returnEarly(['passes' => false, 'message' => (string) __('filament-qr-code::ui.scan_rejected')]);

            return;
        }

        $returnEarly($action->checkCollectorItem($code, $scanId, $queuedAt));
    }

    /**
     * @param  array<int|string, mixed>  $params
     */
    private static function handleCollectorHook(Component $component, array $params, callable $returnEarly): void
    {
        if (! method_exists($component, self::HOOK)) {
            return;
        }

        $reflection = new ReflectionMethod($component, self::HOOK);

        if (! $reflection->isPublic() || $reflection->isStatic()) {
            return;
        }

        $params = array_values($params);
        $scanId = $params[1] ?? null;
        $queuedAt = $params[2] ?? null;
        $replay = ScanReplayContext::fromClient(
            is_string($scanId) ? $scanId : null,
            is_string($queuedAt) ? $queuedAt : null,
        );

        if (! $replay instanceof ScanReplayContext) {
            return;
        }

        $invocationParams = $reflection->isVariadic()
            ? $params
            : array_slice($params, 0, $reflection->getNumberOfParameters());

        $guard = app(ScanReplayGuard::class);

        try {
            $outcome = $guard->run(
                $replay,
                $guard->scope($component::class, 'collector-hook'),
                function (ScanReplayAttempt $attempt) use ($component, $invocationParams, $guard, $replay): array {
                    if ($guard->isStale($replay)) {
                        $attempt->dontRemember();

                        return ['passes' => false, 'expired' => true, 'message' => (string) __('filament-qr-code::ui.scan_replay_expired')];
                    }

                    /** @var callable(mixed ...$args): mixed $handler */
                    $handler = [$component, self::HOOK];
                    $result = $handler(...$invocationParams);

                    if ($result === false) {
                        return ['passes' => false, 'message' => (string) __('filament-qr-code::ui.scan_rejected')];
                    }

                    if (is_array($result) && array_key_exists('passes', $result)) {
                        if (($result['in_flight'] ?? false) === true || ($result['ledger_unavailable'] ?? false) === true) {
                            $attempt->dontRemember();
                        }

                        /** @var array<string, mixed> $result */
                        return $result;
                    }

                    return ['passes' => true];
                },
                function (array $outcome) use ($component, $replay): void {
                    event(new ScanReplayDeduplicated(
                        scanId: $replay->scanId,
                        outcome: $outcome,
                        field: 'collector-hook',
                        livewireClass: $component::class,
                        livewireId: $component->getId(),
                    ));
                },
                static fn (): array => ['passes' => false, 'in_flight' => true],
            );
        } catch (ScanReplayInFlightException) {
            $outcome = ['passes' => false, 'in_flight' => true];
        } catch (ScanLedgerUnavailableException $exception) {
            report($exception);

            $outcome = [
                'passes' => false,
                'ledger_unavailable' => true,
                'message' => (string) __('filament-qr-code::ui.scan_ledger_unavailable'),
            ];
        }

        $returnEarly($outcome);
    }
}
