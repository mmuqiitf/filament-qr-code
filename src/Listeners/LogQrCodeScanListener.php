<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Listeners;

use Closure;
use Illuminate\Support\Facades\Log;
use Mmuqiitf\FilamentQrCode\Events\QrCodeScanned;

class LogQrCodeScanListener
{
    protected static ?Closure $redactorCallback = null;

    /**
     * Register a programmatic payload redactor for audit log entries.
     * For `config:cache`-safe setup, prefer the invokable class-string
     * option `qr-code.audit.redactor`. Pass null to clear.
     */
    public static function redactUsing(?Closure $callback): void
    {
        static::$redactorCallback = $callback;
    }

    public function handle(QrCodeScanned $event): void
    {
        if (! (bool) config('qr-code.audit.enabled', false)) {
            return;
        }

        $channel = config('qr-code.audit.channel');

        $logger = is_string($channel) && $channel !== ''
            ? Log::channel($channel)
            : Log::driver();

        $payload = [
            'code' => $event->code,
            'source' => $event->source,
            'field' => $event->field,
            'context' => $event->context,
        ];

        $redacted = $this->applyRedactor($payload, $event);

        $logger->info('filament-qr-code.scan', $redacted);
    }

    /**
     * @param  array{code: string, source: string, field: ?string, context: array<string, mixed>}  $payload
     * @return array<string, mixed>
     */
    protected function applyRedactor(array $payload, QrCodeScanned $event): array
    {
        if (static::$redactorCallback instanceof Closure) {
            $result = (static::$redactorCallback)($payload, $event);

            return is_array($result) ? $result : $payload;
        }

        $class = config('qr-code.audit.redactor');

        if (! is_string($class) || $class === '' || ! class_exists($class)) {
            return $payload;
        }

        $redactor = app($class);

        if (! is_callable($redactor)) {
            return $payload;
        }

        $result = $redactor($payload, $event);

        return is_array($result) ? $result : $payload;
    }
}
