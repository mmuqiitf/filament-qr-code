<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Events;

final class ScanReplayDeduplicated
{
    /**
     * Dispatched when a scan id the server already processed arrives again
     * (a retry after a lost response, or a replayed queued scan). The scan's
     * side effects and its other events do not run again.
     */
    public function __construct(
        public string $scanId,
        /** @var array<string, mixed> the outcome recorded the first time */
        public array $outcome,
        public ?string $field = null,
        public ?string $statePath = null,
        public ?string $livewireClass = null,
        public ?string $livewireId = null,
    ) {}
}
