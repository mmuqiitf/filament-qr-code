# Recipe: offline queue for a stocktake station

A stocktake station scans items with a handheld gun or the camera. The wifi drops now and then, so scans made while the server cannot be reached should be kept and sent later, and a scan whose answer was lost must not be counted twice.

Overview and caveats: [Offline queue and idempotent replay](../offline.md).

## The field

```php
use App\Models\StockMovement;
use Mmuqiitf\FilamentQrCode\Enums\QueueSubmitGuard;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanner;
use Mmuqiitf\FilamentQrCode\Support\ScanReplay;

QrScanner::make('sku')
    ->lookup(Product::class, 'sku')
    ->queueWhenOffline()
    ->offlineQueue(maxItems: 100, ttlMinutes: 240, submitGuard: QueueSubmitGuard::Block)
    ->onScanned(function (string $code, ?string $scanId): void {
        // Runs once per scan id, even when the browser sends the scan again.
        ScanReplay::once($scanId, fn () => StockMovement::create([
            'sku' => $code,
            'kind' => 'stocktake',
        ]), scope: 'stocktake');
    });
```

`lookup()` makes the scanner server-checked, which is what lets it queue. `offlineQueue()` is optional: it overrides the config limits for this field. The submit guard stops a save while scans are still waiting.

## Collector with a host hook

```php
use App\Models\StockMovement;
use Filament\Pages\Page;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrCollector;
use Mmuqiitf\FilamentQrCode\Support\ScanReplay;

QrCollector::make('codes')
    ->itemRules(['regex:/^SKU-\d+$/'])
    ->queueWhenOffline();

// On the host Livewire component:
class StocktakePage extends Page
{
    public function handleCollectorScan(string $code, ?string $scanId = null): void
    {
        ScanReplay::once($scanId, fn () => StockMovement::create(['sku' => $code]), scope: 'stocktake');
    }
}
```

## Before you rely on it

1. Point `qr-code.scan.queue.ledger.store` at a cache store every web worker shares, with lock support (redis, database, memcached, dynamodb, file).
2. Keep `queue.ttl_minutes` below `ledger.max_age_minutes` and `ledger.ttl_minutes`.
3. Run `php artisan qr-code:doctor` and fix any queue `[WARN]`.
4. Run `php artisan filament:assets` after upgrading, so the queue JavaScript is published.
