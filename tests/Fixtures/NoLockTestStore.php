<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Tests\Fixtures;

use Illuminate\Contracts\Cache\Store;

/** A cache store with no lock support, like the apc driver. */
final class NoLockTestStore implements Store
{
    /** @var array<string, mixed> */
    private array $items = [];

    public function get($key): mixed
    {
        return $this->items[$key] ?? null;
    }

    public function many(array $keys): array
    {
        return array_map(fn (string $key): mixed => $this->items[$key] ?? null, array_combine($keys, $keys));
    }

    public function put($key, $value, $seconds): bool
    {
        $this->items[$key] = $value;

        return true;
    }

    public function putMany(array $values, $seconds): bool
    {
        $this->items = [...$this->items, ...$values];

        return true;
    }

    public function increment($key, $value = 1): int|bool
    {
        return false;
    }

    public function decrement($key, $value = 1): int|bool
    {
        return false;
    }

    public function forever($key, $value): bool
    {
        return $this->put($key, $value, 0);
    }

    /** Laravel 13 added touch() to the Store contract. */
    public function touch($key, $seconds): bool
    {
        return $this->get($key) !== null;
    }

    public function forget($key): bool
    {
        unset($this->items[$key]);

        return true;
    }

    public function flush(): bool
    {
        $this->items = [];

        return true;
    }

    public function getPrefix(): string
    {
        return '';
    }
}
