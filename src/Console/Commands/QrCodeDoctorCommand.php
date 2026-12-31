<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Console\Commands;

use Illuminate\Console\Command;
use Mmuqiitf\FilamentQrCode\Console\Doctor\AssetChecks;
use Mmuqiitf\FilamentQrCode\Console\Doctor\DoctorReport;
use Mmuqiitf\FilamentQrCode\Console\Doctor\EnvironmentChecks;
use Mmuqiitf\FilamentQrCode\Console\Doctor\RouteAndConfigChecks;
use Mmuqiitf\FilamentQrCode\Console\Doctor\ScanLedgerChecks;

class QrCodeDoctorCommand extends Command
{
    protected $signature = 'qr-code:doctor {--2.0 : Fail on settings that tighten in 2.0 and show 2.0 readiness notes}';

    protected $description = 'Check the Filament QR & Barcode install: image backends, fonts, assets, config, and routes.';

    public function handle(): int
    {
        $strict20 = (bool) $this->option('2.0');
        $report = new DoctorReport;
        $environment = new EnvironmentChecks;
        $assets = new AssetChecks(dirname(__DIR__, 3));
        $routesAndConfig = new RouteAndConfigChecks;
        $ledger = new ScanLedgerChecks;

        $environment->imageBackend($report);
        $environment->systemFonts($report);
        $assets->run($report);
        $routesAndConfig->signedRoute($report);
        $routesAndConfig->configValues($report);
        $environment->secureContext($report);
        $environment->cacheStore($report);
        $environment->labelSheetStore($report);
        $ledger->run($report);
        $routesAndConfig->hardwareFallback($report, $strict20);
        $routesAndConfig->imageRouteHardening($report, $strict20);
        $routesAndConfig->imageRouteConfig($report);

        if ($strict20) {
            $routesAndConfig->readiness20Notes($report);
        }

        foreach ($report->findings() as $finding) {
            match ($finding['level']) {
                'pass' => $this->line("  [PASS] {$finding['message']}"),
                'info' => $this->line("  [INFO] {$finding['message']}"),
                'warn' => $this->warn("  [WARN] {$finding['message']}"),
                'fail' => $this->error("  [FAIL] {$finding['message']}"),
            };
        }

        $failures = $report->failures();

        if ($failures > 0) {
            $this->error("qr-code:doctor found {$failures} problem(s). See the troubleshooting table in README.md.");

            return self::FAILURE;
        }

        $this->info('qr-code:doctor passed: QR generation and scanning are ready.');

        return self::SUCCESS;
    }
}
