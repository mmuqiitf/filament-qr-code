<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Support;

use Closure;

/**
 * Pure RFC 4180 CSV formatting, parsing, seed normalization, and row merging
 * for QrCollector. Has no dependency on Filament or Livewire.
 *
 * @internal Not covered by semver; may change in any release.
 */
final class CollectorCsv
{
    private const MAX_IMPORT_BYTES = 2_097_152;

    private const MAX_IMPORT_ROWS = 10_000;

    /**
     * Format collected items as an RFC 4180 CSV string (includes a `qty` column in quantity mode).
     *
     * @param  iterable<int|string, mixed>  $items
     */
    public static function format(iterable $items, bool $hasQuantity): string
    {
        $lines = [$hasQuantity ? 'code,qty' : 'code'];

        foreach ($items as $item) {
            if (is_array($item) && array_key_exists('code', $item) && is_scalar($item['code'])) {
                $code = (string) $item['code'];
                $qty = isset($item['qty']) && is_numeric($item['qty']) ? max(1, (int) $item['qty']) : 1;
            } elseif (is_scalar($item)) {
                $code = (string) $item;
                $qty = 1;
            } else {
                continue;
            }

            $lines[] = $hasQuantity
                ? self::escapeCell($code).','.$qty
                : self::escapeCell($code);
        }

        return implode("\n", $lines)."\n";
    }

    /**
     * Parse and validate a CSV upload against caller-supplied item checking,
     * normalization, duplicate, and max-items constraints.
     *
     * @param  array<int|string, mixed>  $existing
     * @param  Closure(string): array{passes: bool, message: ?string, code?: string}  $checkItem
     * @param  Closure(string): string  $normalizeFallback
     * @param  Closure(string, array<string, int|string>): string  $translate
     * @return array{items: list<string|array{code: string, qty: int}>, added: int, rejected: list<array{row: int, code: string, reason: string}>}
     */
    public static function import(
        string $csv,
        array $existing,
        bool $hasQuantity,
        bool $allowDuplicates,
        ?int $maxItems,
        Closure $checkItem,
        Closure $normalizeFallback,
        Closure $translate,
    ): array {
        $items = self::normalizeExistingItems($existing, $hasQuantity);

        if (strlen($csv) > self::MAX_IMPORT_BYTES) {
            return [
                'items' => $items,
                'added' => 0,
                'rejected' => [[
                    'row' => 1,
                    'code' => '',
                    'reason' => $translate('filament-qr-code::ui.scan_rejected', []),
                ]],
            ];
        }

        $rows = self::parseRows($csv);

        if (count($rows) > self::MAX_IMPORT_ROWS) {
            return [
                'items' => $items,
                'added' => 0,
                'rejected' => [[
                    'row' => 1,
                    'code' => '',
                    'reason' => $translate('filament-qr-code::ui.scan_rejected', []),
                ]],
            ];
        }

        if ($rows === []) {
            return [
                'items' => $items,
                'added' => 0,
                'rejected' => [],
            ];
        }

        [$codeCol, $qtyCol, $startIndex] = self::detectColumns($rows[0], $hasQuantity);

        $added = 0;
        $rejected = [];
        $count = count($rows);

        for ($i = $startIndex; $i < $count; $i++) {
            [$rowNumber, $cols] = [$i + 1, $rows[$i]];
            $rawCode = (string) ($cols[$codeCol] ?? '');

            if (trim($rawCode) === '') {
                $rejected[] = [
                    'row' => $rowNumber,
                    'code' => '',
                    'reason' => $translate('filament-qr-code::ui.scan_empty', []),
                ];

                continue;
            }

            $check = $checkItem($rawCode);

            if (! $check['passes']) {
                $rejected[] = [
                    'row' => $rowNumber,
                    'code' => $normalizeFallback($rawCode),
                    'reason' => $check['message'] ?? $translate('filament-qr-code::ui.scan_failed', []),
                ];

                continue;
            }

            $code = $check['code'] ?? $normalizeFallback($rawCode);

            if ($code === '') {
                $rejected[] = [
                    'row' => $rowNumber,
                    'code' => '',
                    'reason' => $translate('filament-qr-code::ui.scan_empty', []),
                ];

                continue;
            }

            if ($hasQuantity) {
                $rowQty = self::parseQuantityCell($cols, $qtyCol);

                if ($rowQty === null) {
                    $rejected[] = [
                        'row' => $rowNumber,
                        'code' => $code,
                        'reason' => $translate('filament-qr-code::ui.csv_invalid_quantity', []),
                    ];

                    continue;
                }

                $existingIndex = self::findQuantityIndex($items, $code);

                if ($existingIndex !== null) {
                    /** @var array{code: string, qty: int} $entry */
                    $entry = $items[$existingIndex];
                    $entry['qty'] += $rowQty;
                    $items[$existingIndex] = $entry;
                    $added++;

                    continue;
                }

                if ($maxItems !== null && count($items) >= $maxItems) {
                    $rejected[] = [
                        'row' => $rowNumber,
                        'code' => $code,
                        'reason' => $translate('filament-qr-code::ui.collector_max_items', ['max' => $maxItems]),
                    ];

                    continue;
                }

                $items[] = ['code' => $code, 'qty' => $rowQty];
                $added++;

                continue;
            }

            if (! $allowDuplicates && in_array($code, $items, true)) {
                $rejected[] = [
                    'row' => $rowNumber,
                    'code' => $code,
                    'reason' => $translate('filament-qr-code::ui.duplicate_codes', []),
                ];

                continue;
            }

            if ($maxItems !== null && count($items) >= $maxItems) {
                $rejected[] = [
                    'row' => $rowNumber,
                    'code' => $code,
                    'reason' => $translate('filament-qr-code::ui.collector_max_items', ['max' => $maxItems]),
                ];

                continue;
            }

            $items[] = $code;
            $added++;
        }

        return [
            'items' => array_values($items),
            'added' => $added,
            'rejected' => $rejected,
        ];
    }

    /**
     * @param  array<int|string, mixed>  $seed
     * @return list<string|array{code: string, qty: int}>
     */
    public static function normalizeExistingItems(array $seed, bool $hasQuantity): array
    {
        $items = [];

        foreach ($seed as $entry) {
            if (is_array($entry) && array_key_exists('code', $entry) && is_scalar($entry['code'])) {
                $code = (string) $entry['code'];
                $qty = isset($entry['qty']) && is_numeric($entry['qty']) ? max(1, (int) $entry['qty']) : 1;
            } elseif (is_scalar($entry)) {
                $code = (string) $entry;
                $qty = 1;
            } else {
                continue;
            }

            if ($code === '') {
                continue;
            }

            if (! $hasQuantity) {
                $items[] = $code;

                continue;
            }

            $existingIndex = self::findQuantityIndex($items, $code);

            if ($existingIndex !== null) {
                /** @var array{code: string, qty: int} $current */
                $current = $items[$existingIndex];
                $current['qty'] += $qty;
                $items[$existingIndex] = $current;
            } else {
                $items[] = ['code' => $code, 'qty' => $qty];
            }
        }

        return array_values($items);
    }

    /**
     * @param  array<int, string>  $firstRow
     * @return array{0: int, 1: ?int, 2: int}
     */
    private static function detectColumns(array $firstRow, bool $hasQuantity): array
    {
        $header = array_map(static fn (string $cell): string => strtolower(trim($cell)), $firstRow);
        $foundCodeCol = array_search('code', $header, true);

        if ($foundCodeCol === false) {
            return [0, $hasQuantity ? 1 : null, 0];
        }

        $foundQtyCol = array_search('qty', $header, true);

        if ($foundQtyCol === false) {
            $foundQtyCol = array_search('quantity', $header, true);
        }

        $qtyCol = $foundQtyCol !== false ? (int) $foundQtyCol : ($hasQuantity ? 1 : null);

        return [(int) $foundCodeCol, $qtyCol, 1];
    }

    /**
     * @param  array<int, string>  $cols
     */
    private static function parseQuantityCell(array $cols, ?int $qtyCol): ?int
    {
        if ($qtyCol === null || ! array_key_exists($qtyCol, $cols) || trim($cols[$qtyCol]) === '') {
            return 1;
        }

        $rawQty = trim($cols[$qtyCol]);

        if (preg_match('/^\d+$/', $rawQty) !== 1 || (int) $rawQty < 1) {
            return null;
        }

        return (int) $rawQty;
    }

    /**
     * @param  array<int, string|array{code: string, qty: int}>  $items
     */
    private static function findQuantityIndex(array $items, string $code): ?int
    {
        foreach ($items as $index => $item) {
            if (is_array($item) && $item['code'] === $code) {
                return $index;
            }
        }

        return null;
    }

    /**
     * @return list<list<string>>
     */
    public static function parseRows(string $csv): array
    {
        $csv = (string) preg_replace('/^\xEF\xBB\xBF/', '', $csv);
        $csv = str_replace(["\r\n", "\r"], "\n", $csv);
        $stream = fopen('php://temp', 'r+');

        if ($stream === false) {
            return [];
        }

        try {
            fwrite($stream, $csv);
            rewind($stream);

            $rows = [];

            while (($parsed = fgetcsv($stream, 0, ',', '"', '')) !== false) {
                $cells = array_map(static fn (?string $cell): string => $cell ?? '', $parsed);

                if (count($cells) === 1 && trim($cells[0]) === '') {
                    continue;
                }

                $rows[] = $cells;
            }

            return $rows;
        } finally {
            fclose($stream);
        }
    }

    private static function escapeCell(string $value): string
    {
        if (preg_match('/^[=+\-@\t\r]/', $value) === 1) {
            $value = "'".$value;
        }

        if (preg_match('/[",\r\n]/', $value) === 1) {
            return '"'.str_replace('"', '""', $value).'"';
        }

        return $value;
    }
}
