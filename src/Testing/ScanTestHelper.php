<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Testing;

use Closure;
use Filament\Schemas\Components\Component;
use Filament\Schemas\Schema;
use InvalidArgumentException;
use Livewire\Features\SupportTesting\Testable;
use Mmuqiitf\FilamentQrCode\Enums\ScanInput;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrCollector;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrHardwareScannerListener;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanner;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanSequence;

/**
 * First-party Livewire/Pest test helpers for driving QR and barcode scan
 * surfaces without reaching into `form->getComponent(...)` and
 * `callSchemaComponentMethod` manually.
 *
 * Works with Pest and PHPUnit alike; has no dependency on `pestphp/pest`.
 */
final class ScanTestHelper
{
    /**
     * Send a scan to a `QrScanner` field by name.
     *
     * @param  Testable<\Livewire\Component>  $test
     * @return Testable<\Livewire\Component>
     */
    public static function scanField(
        Testable $test,
        string $name,
        string $code,
        string|ScanInput $source = ScanInput::Camera,
        ?string $scanId = null,
        ?string $queuedAt = null,
        string $schema = 'form',
    ): Testable {
        $component = self::findSchemaComponent(
            $test,
            $schema,
            static fn (Component $component): bool => $component instanceof QrScanner && $component->getName() === $name,
            "QrScanner field [{$name}] not found on schema [{$schema}].",
        );

        $params = [
            'code' => $code,
            'source' => $source instanceof ScanInput ? $source->value : $source,
        ];

        if ($scanId !== null) {
            $params['scanId'] = $scanId;
        }

        if ($queuedAt !== null) {
            $params['queuedAt'] = $queuedAt;
        }

        return $test->call('callSchemaComponentMethod', self::componentKey($component), 'handleScan', $params);
    }

    /**
     * Send a scan to a `QrScanSequence` step.
     *
     * @param  Testable<\Livewire\Component>  $test
     * @return Testable<\Livewire\Component>
     */
    public static function scanSequenceStep(
        Testable $test,
        string $step,
        string $code,
        string|ScanInput $source = ScanInput::Camera,
        ?string $key = null,
        ?string $scanId = null,
        ?string $queuedAt = null,
        bool $deferCompletion = false,
        string $schema = 'form',
    ): Testable {
        $component = self::findSchemaComponent(
            $test,
            $schema,
            static fn (Component $component): bool => $component instanceof QrScanSequence
                && ($key === null || $component->getKey() === $key || ($component->hasStatePath() && $component->getStatePath() === $key)),
            $key === null
                ? "QrScanSequence not found on schema [{$schema}]."
                : "QrScanSequence [{$key}] not found on schema [{$schema}].",
        );

        $params = [
            'step' => $step,
            'code' => $code,
            'source' => $source instanceof ScanInput ? $source->value : $source,
        ];

        if ($scanId !== null) {
            $params['scanId'] = $scanId;
        }

        if ($queuedAt !== null) {
            $params['queuedAt'] = $queuedAt;
        }

        if ($deferCompletion) {
            $params['deferCompletion'] = true;
        }

        return $test->call('callSchemaComponentMethod', self::componentKey($component), 'handleStepScan', $params);
    }

    /**
     * Run the server-side item check on a `QrCollector` field by name.
     *
     * @param  Testable<\Livewire\Component>  $test
     * @return Testable<\Livewire\Component>
     */
    public static function checkCollectorItem(
        Testable $test,
        string $name,
        string $code,
        ?string $scanId = null,
        ?string $queuedAt = null,
        string $schema = 'form',
    ): Testable {
        return self::callCollectorMethod($test, $name, 'checkCollectorItem', $code, $scanId, $queuedAt, $schema);
    }

    /**
     * Invoke the fluent `onItemAccepted()` callback on a `QrCollector` field by name.
     *
     * @param  Testable<\Livewire\Component>  $test
     * @return Testable<\Livewire\Component>
     */
    public static function acceptCollectorItem(
        Testable $test,
        string $name,
        string $code,
        ?string $scanId = null,
        ?string $queuedAt = null,
        string $schema = 'form',
    ): Testable {
        return self::callCollectorMethod($test, $name, 'acceptCollectorItem', $code, $scanId, $queuedAt, $schema);
    }

    /**
     * Send a GS1 burst to a `QrHardwareScannerListener`.
     *
     * @param  Testable<\Livewire\Component>  $test
     * @return Testable<\Livewire\Component>
     */
    public static function scanGs1Listener(
        Testable $test,
        string $code,
        ?string $key = null,
        ?string $scanId = null,
        ?string $queuedAt = null,
        string $schema = 'form',
    ): Testable {
        $component = self::findSchemaComponent(
            $test,
            $schema,
            static fn (Component $component): bool => $component instanceof QrHardwareScannerListener
                && ($key === null || $component->getKey() === $key),
            $key === null
                ? "QrHardwareScannerListener not found on schema [{$schema}]."
                : "QrHardwareScannerListener [{$key}] not found on schema [{$schema}].",
        );

        $params = ['code' => $code];

        if ($scanId !== null) {
            $params['scanId'] = $scanId;
        }

        if ($queuedAt !== null) {
            $params['queuedAt'] = $queuedAt;
        }

        return $test->call('callSchemaComponentMethod', self::componentKey($component), 'handleGs1Scan', $params);
    }

    /**
     * @param  Testable<\Livewire\Component>  $test
     * @return Testable<\Livewire\Component>
     */
    private static function callCollectorMethod(
        Testable $test,
        string $name,
        string $method,
        string $code,
        ?string $scanId,
        ?string $queuedAt,
        string $schema,
    ): Testable {
        $component = self::findSchemaComponent(
            $test,
            $schema,
            static fn (Component $component): bool => $component instanceof QrCollector && $component->getName() === $name,
            "QrCollector field [{$name}] not found on schema [{$schema}].",
        );

        $params = ['code' => $code];

        if ($scanId !== null) {
            $params['scanId'] = $scanId;
        }

        if ($queuedAt !== null) {
            $params['queuedAt'] = $queuedAt;
        }

        return $test->call('callSchemaComponentMethod', self::componentKey($component), $method, $params);
    }

    /**
     * @param  Testable<\Livewire\Component>  $test
     * @param  Closure(Component): bool  $matcher
     */
    private static function findSchemaComponent(Testable $test, string $schemaName, Closure $matcher, string $errorMessage): Component
    {
        $instance = $test->instance();
        $schema = self::resolveSchema($instance, $schemaName);

        if (! $schema instanceof Schema) {
            throw new InvalidArgumentException("Schema [{$schemaName}] not found on Livewire component [".$instance::class.'].');
        }

        $component = $schema->getComponent($matcher);

        if (! $component instanceof Component) {
            throw new InvalidArgumentException($errorMessage);
        }

        return $component;
    }

    private static function resolveSchema(object $instance, string $schemaName): ?Schema
    {
        if (method_exists($instance, 'getSchema')) {
            $schema = $instance->getSchema($schemaName);

            if ($schema instanceof Schema) {
                return $schema;
            }
        }

        if (isset($instance->{$schemaName}) && $instance->{$schemaName} instanceof Schema) {
            return $instance->{$schemaName};
        }

        return null;
    }

    private static function componentKey(Component $component): string
    {
        $key = $component->getKey();

        if (! is_string($key) || $key === '') {
            throw new InvalidArgumentException('Component ['.get_class($component).'] has no Livewire key; give it a name, statePath(), or key().');
        }

        return $key;
    }
}
