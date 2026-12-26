<?php

declare(strict_types=1);

namespace Workbench\App\Providers;

use Filament\Http\Middleware\DisableBladeIconComponents;
use Filament\Http\Middleware\DispatchServingFilamentEvent;
use Filament\Panel;
use Filament\PanelProvider;
use Illuminate\Cookie\Middleware\AddQueuedCookiesToResponse;
use Illuminate\Cookie\Middleware\EncryptCookies;
use Illuminate\Foundation\Http\Middleware\VerifyCsrfToken;
use Illuminate\Routing\Middleware\SubstituteBindings;
use Illuminate\Session\Middleware\StartSession;
use Illuminate\Support\Facades\View;
use Illuminate\View\Middleware\ShareErrorsFromSession;
use Mmuqiitf\FilamentQrCode\FilamentQrCodePlugin;
use Workbench\App\Filament\Pages\AnnounceSmoke;
use Workbench\App\Filament\Pages\BarcodeSmoke;
use Workbench\App\Filament\Pages\CollectorQtyCsvSmoke;
use Workbench\App\Filament\Pages\CollectorSmoke;
use Workbench\App\Filament\Pages\CollectSmoke;
use Workbench\App\Filament\Pages\Gs1Smoke;
use Workbench\App\Filament\Pages\LabelsSmoke;
use Workbench\App\Filament\Pages\ListenerMultiFormSmoke;
use Workbench\App\Filament\Pages\ListenerSmoke;
use Workbench\App\Filament\Pages\ModalSmoke;
use Workbench\App\Filament\Pages\MultiCodeSmoke;
use Workbench\App\Filament\Pages\OfflineCollectorSmoke;
use Workbench\App\Filament\Pages\OfflineQueueSmoke;
use Workbench\App\Filament\Pages\OfflineSequenceSmoke;
use Workbench\App\Filament\Pages\OfflineSmoke;
use Workbench\App\Filament\Pages\ProductEdit;
use Workbench\App\Filament\Pages\RapidCollectorSmoke;
use Workbench\App\Filament\Pages\ScanSmoke;
use Workbench\App\Filament\Pages\SequenceSmoke;
use Workbench\App\Filament\Pages\TableSmoke;
use Workbench\App\Filament\Pages\ZxingWasmSmoke;

/**
 * Guest-only panel for the Playwright smoke tests (`npm run test:browser`).
 * Never registered by the package itself.
 */
class WorkbenchPanelProvider extends PanelProvider
{
    public function register(): void
    {
        // testbench.yaml keeps CACHE_STORE=array so Pest stays isolated. The
        // smoke server must use the file store: each HTTP request is a new app,
        // and an array cache makes the print-sheet popup 404. `env()` is the
        // wrong read here: artisan serve drops this variable unless the package
        // provider has added it to ServeCommand::$passthroughVariables.
        if (filter_var(getenv('FILAMENT_QR_CODE_SMOKE'), FILTER_VALIDATE_BOOL)) {
            config(['cache.default' => 'file']);
        }

        parent::register();
    }

    public function boot(): void
    {
        View::addNamespace('workbench', __DIR__.'/../../resources/views');
    }

    public function panel(Panel $panel): Panel
    {
        return $panel
            ->default()
            ->id('workbench')
            ->path('workbench')
            ->topbar(false)
            ->plugin(FilamentQrCodePlugin::make())
            ->pages([AnnounceSmoke::class, BarcodeSmoke::class, Gs1Smoke::class, ScanSmoke::class, CollectSmoke::class, CollectorSmoke::class, CollectorQtyCsvSmoke::class, ModalSmoke::class, MultiCodeSmoke::class, RapidCollectorSmoke::class, SequenceSmoke::class, TableSmoke::class, ProductEdit::class, OfflineSmoke::class, OfflineQueueSmoke::class, OfflineCollectorSmoke::class, OfflineSequenceSmoke::class, ListenerSmoke::class, ListenerMultiFormSmoke::class, LabelsSmoke::class, ZxingWasmSmoke::class])
            ->middleware([
                EncryptCookies::class,
                AddQueuedCookiesToResponse::class,
                StartSession::class,
                ShareErrorsFromSession::class,
                VerifyCsrfToken::class,
                SubstituteBindings::class,
                DisableBladeIconComponents::class,
                DispatchServingFilamentEvent::class,
            ]);
    }
}
