<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Rendering;

use Illuminate\Container\Container;
use Illuminate\Contracts\Cache\Factory as CacheFactory;
use Illuminate\Contracts\Cache\Repository as CacheRepository;
use Illuminate\Contracts\Config\Repository as ConfigRepository;
use RuntimeException;
use Throwable;

/**
 * Two-level render cache: L1 in-process (200-entry FIFO) and an optional
 * best-effort L2 on the Laravel cache. Bound as a singleton per Laravel
 * container so each application container keeps isolated cache and runtime
 * overrides. Octane clears L1 when a request, task, or tick starts. Other
 * long-running workers keep L1 until flushRenderCache() or
 * flushPersistentCache().
 *
 * L2 keys carry a generation, filament-qr-code:render:vN:. flushPersistent()
 * bumps N and clears L1. It does not list or delete entries, and it does not
 * touch other keys in the store. Retired entries expire with the cache TTL.
 *
 * @internal Not an extension point; may change without notice. Use QrCodeService.
 */
final class QrRenderCache
{
    private const L1_LIMIT = 200;

    private const KEY_PREFIX = 'filament-qr-code:render:';

    private const VERSION_KEY = 'filament-qr-code:render-version';

    private static ?self $fallback = null;

    /** @var array<string, string> */
    private array $memory = [];

    private bool $persistentEnabled = true;

    private int|false|null $ttl = null;

    private ?string $store = null;

    public function __construct(
        private readonly ?CacheFactory $cache = null,
        private readonly ?ConfigRepository $config = null,
    ) {}

    public static function resolve(): self
    {
        $container = Container::getInstance();

        if ($container->bound(self::class)) {
            return $container->make(self::class);
        }

        return self::$fallback ??= new self;
    }

    /**
     * @param  callable(): string  $render
     */
    public function remember(string $key, callable $render): string
    {
        if (isset($this->memory[$key])) {
            return $this->memory[$key];
        }

        $persistentKey = $this->persistentKey($key);
        $hit = $this->readPersistent($persistentKey);
        if ($hit !== null) {
            $this->memory[$key] = $hit;

            return $hit;
        }

        $value = $render();

        if (count($this->memory) >= self::L1_LIMIT) {
            array_shift($this->memory);
        }

        $this->memory[$key] = $value;
        $this->writePersistent($persistentKey, $value);

        return $value;
    }

    public function enablePersistent(bool $enabled = true): void
    {
        $this->persistentEnabled = $enabled;
    }

    public function setTtl(int|false|null $seconds): void
    {
        $this->ttl = $seconds;
    }

    public function setStore(?string $store): void
    {
        $this->store = $store;
    }

    /**
     * Seconds to keep L2 entries; null = forever; false = L2 off.
     */
    public function effectiveTtl(): int|false|null
    {
        if ($this->ttl !== null) {
            return $this->ttl;
        }

        $configured = $this->readConfiguredTtl();

        if ($configured === null || $configured === false) {
            return $configured;
        }

        return is_numeric($configured) ? max(0, (int) $configured) : 86400;
    }

    public function flushMemory(): void
    {
        $this->memory = [];
    }

    public function flushPersistent(): void
    {
        $this->flushMemory();

        try {
            $this->bumpVersion($this->store());
        } catch (Throwable) {
            // Cache backend unavailable — L1 is already clear.
        }
    }

    private function persistentKey(string $key): string
    {
        return self::KEY_PREFIX.'v'.$this->version().':'.$key;
    }

    private function version(): int
    {
        if (! $this->persistentActive()) {
            return 1;
        }

        try {
            $version = $this->store()->get(self::VERSION_KEY);
        } catch (Throwable) {
            return 1;
        }

        return is_numeric($version) && (int) $version > 0 ? (int) $version : 1;
    }

    /**
     * A missing version is generation 1. File and array stores treat
     * increment of a missing key as 1, which would not retire that generation.
     */
    private function bumpVersion(CacheRepository $store): void
    {
        $current = $store->get(self::VERSION_KEY);

        if (! is_numeric($current) || (int) $current < 1) {
            $store->forever(self::VERSION_KEY, 2);

            return;
        }

        $next = $store->increment(self::VERSION_KEY);

        if ($next === false) {
            $store->forever(self::VERSION_KEY, ((int) $current) + 1);
        }
    }

    private function persistentActive(): bool
    {
        return $this->persistentEnabled && $this->effectiveTtl() !== false;
    }

    private function readPersistent(string $key): ?string
    {
        if (! $this->persistentActive()) {
            return null;
        }

        try {
            $value = $this->store()->get($key);

            return is_string($value) && $value !== '' ? $value : null;
        } catch (Throwable) {
            return null;
        }
    }

    private function writePersistent(string $key, string $value): void
    {
        if (! $this->persistentActive()) {
            return;
        }

        try {
            $store = $this->store();
            $ttl = $this->effectiveTtl();

            if ($ttl === null) {
                $store->forever($key, $value);
            } elseif ($ttl > 0) {
                $store->put($key, $value, $ttl);
            }
        } catch (Throwable) {
            // Persistent caching is best-effort; rendering already succeeded.
        }
    }

    private function readConfiguredTtl(): mixed
    {
        if ($this->config instanceof ConfigRepository) {
            return $this->config->get('qr-code.generator.cache_ttl', 86400);
        }

        $container = Container::getInstance();

        if ($container->bound('config')) {
            return $container->make('config')->get('qr-code.generator.cache_ttl', 86400);
        }

        return 86400;
    }

    private function store(): CacheRepository
    {
        if ($this->cache instanceof CacheFactory) {
            return $this->cache->store($this->store);
        }

        $container = Container::getInstance();

        if ($container->bound('cache')) {
            return $container->make('cache')->store($this->store);
        }

        throw new RuntimeException('Cache factory is not available.');
    }
}
