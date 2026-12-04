<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Exceptions;

use RuntimeException;

/**
 * The scan ledger cannot record scan ids, usually because its cache store has
 * no lock support (the apc driver, some custom stores). Scans sent with a scan
 * id get a final `ledger_unavailable` answer instead of being retried. Point
 * qr-code.scan.queue.ledger.store at redis, database, memcached, dynamodb or
 * file; `php artisan qr-code:doctor` checks it.
 */
class ScanLedgerUnavailableException extends RuntimeException {}
