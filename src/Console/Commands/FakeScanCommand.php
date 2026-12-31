<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Console\Commands;

use Illuminate\Console\Command;
use Mmuqiitf\FilamentQrCode\Enums\BarcodeType;
use Mmuqiitf\FilamentQrCode\Exceptions\InvalidBarcodeException;
use Mmuqiitf\FilamentQrCode\Gs1\ElementString;
use Mmuqiitf\FilamentQrCode\Services\BarcodeService;
use Mmuqiitf\FilamentQrCode\Support\Gs1ScanCheck;
use Symfony\Component\Console\Attribute\AsCommand;

#[AsCommand(name: 'qr-code:fake-scan')]
class FakeScanCommand extends Command
{
    protected $signature = 'qr-code:fake-scan
        {code : The code a camera or gun would have sent}
        {--gs1 : Read the code as a GS1 label and print the rejection reason}
        {--strict : Enforce strict GS1 time, ISO code, and pairing rules}
        {--barcode= : Validate the code as a barcode symbology (e.g. ean13, upca, itf14, code128)}
        {--require=* : AI every GS1 label must carry}';

    protected $description = 'Run a code through the scan checks and print the accept or reject reason';

    public function handle(): int
    {
        $code = trim((string) $this->argument('code'));

        if ($code === '') {
            $this->error((string) __('filament-qr-code::ui.scan_empty'));

            return self::FAILURE;
        }

        $require = array_values(array_filter(
            $this->option('require'),
            fn (mixed $ai): bool => is_string($ai) && $ai !== '',
        ));
        $strict = (bool) $this->option('strict');
        $gs1 = (bool) $this->option('gs1') || $strict || $require !== [];
        $barcodeOption = $this->option('barcode');
        $barcode = is_string($barcodeOption) && trim($barcodeOption) !== '' ? strtolower(trim($barcodeOption)) : null;

        if ($barcode !== null && $gs1) {
            $this->error('Cannot combine --barcode with --gs1, --strict, or --require.');

            return self::FAILURE;
        }

        if ($barcode !== null) {
            return $this->checkBarcode($code, $barcode);
        }

        if (! $gs1) {
            $this->info((string) __('filament-qr-code::ui.fake_scan_accepted', ['code' => $code]));

            return self::SUCCESS;
        }

        $result = Gs1ScanCheck::from([], $require, strict: $strict)->inspect($code);

        if ($result instanceof ElementString) {
            $this->info((string) __('filament-qr-code::ui.fake_scan_accepted', ['code' => $result->bracketed()]));

            return self::SUCCESS;
        }

        $this->error((string) __('filament-qr-code::ui.announce_rejected', ['reason' => $result]));

        return self::FAILURE;
    }

    private function checkBarcode(string $code, string $barcode): int
    {
        $type = BarcodeType::tryFrom($barcode);

        if (! $type instanceof BarcodeType) {
            $supported = implode(', ', array_map(static fn (BarcodeType $case): string => $case->value, BarcodeType::cases()));
            $this->error("Unknown barcode type \"{$barcode}\". Supported: {$supported}.");

            return self::FAILURE;
        }

        try {
            BarcodeService::validate($type, $code);
        } catch (InvalidBarcodeException $exception) {
            $this->error((string) __('filament-qr-code::ui.announce_rejected', ['reason' => $exception->getMessage()]));

            return self::FAILURE;
        }

        $this->info((string) __('filament-qr-code::ui.fake_scan_accepted', ['code' => $code]));

        return self::SUCCESS;
    }
}
