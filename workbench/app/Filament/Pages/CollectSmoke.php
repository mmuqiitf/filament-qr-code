<?php

declare(strict_types=1);

namespace Workbench\App\Filament\Pages;

use Filament\Pages\Page;
use Mmuqiitf\FilamentQrCode\Tables\Actions\QrCollectAction;

class CollectSmoke extends Page
{
    protected string $view = 'workbench::collect-smoke';

    protected static ?string $slug = 'collect-smoke';

    protected static ?string $title = 'Collect smoke';

    protected function getHeaderActions(): array
    {
        return [
            QrCollectAction::make(),
            QrCollectAction::make('validated_collect')
                ->label('Validated collect')
                ->normalizeWith(uppercase: true, stripPrefix: ['PRE:'])
                ->gs1(require: ['01'])
                ->itemRules(['regex:/^\(01\)09506000134352/'])
                ->validateItemUsing(fn (string $code): bool|string => str_contains($code, 'BLOCK') ? 'Blocked lot.' : true)
                ->keepInvalid(),
        ];
    }
}
