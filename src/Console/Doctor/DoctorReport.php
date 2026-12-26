<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Console\Doctor;

/**
 * Structured outcome collector for qr-code:doctor checks.
 *
 * @internal Not covered by semver; may change in any release.
 */
final class DoctorReport
{
    /** @var list<array{level: 'pass'|'info'|'warn'|'fail', message: string}> */
    private array $findings = [];

    private int $failures = 0;

    public function pass(string $message): void
    {
        $this->findings[] = ['level' => 'pass', 'message' => $message];
    }

    public function info(string $message): void
    {
        $this->findings[] = ['level' => 'info', 'message' => $message];
    }

    public function warn(string $message): void
    {
        $this->findings[] = ['level' => 'warn', 'message' => $message];
    }

    public function fail(string $message, bool $countAsFailure = true): void
    {
        $this->findings[] = ['level' => 'fail', 'message' => $message];

        if ($countAsFailure) {
            $this->failures++;
        }
    }

    public function addFailures(int $count): void
    {
        $this->failures += $count;
    }

    /** @return list<array{level: 'pass'|'info'|'warn'|'fail', message: string}> */
    public function findings(): array
    {
        return $this->findings;
    }

    public function failures(): int
    {
        return $this->failures;
    }
}
