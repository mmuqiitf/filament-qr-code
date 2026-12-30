<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Http\Controllers;

use Illuminate\Http\Response;
use Illuminate\Support\Facades\Route;
use Mmuqiitf\FilamentQrCode\Printing\LabelSheetStore;

/** @internal */
class LabelSheetController
{
    public function __invoke(string $token): Response
    {
        $html = LabelSheetStore::get($token);

        abort_if($html === null, 404);

        if (Route::has('filamentQrCode.labelsPrintScript')) {
            $script = '<script src="'.e(route('filamentQrCode.labelsPrintScript', absolute: false)).'" defer></script>';
            $updated = preg_replace('~</body>~i', $script."\n</body>", $html, 1);
            if ($updated !== null) {
                $html = $updated;
            }
        }

        return response($html, 200, [
            'Content-Type' => 'text/html; charset=UTF-8',
            'Cache-Control' => 'private, no-store',
            'X-Content-Type-Options' => 'nosniff',
            'Referrer-Policy' => 'no-referrer',
            'X-Robots-Tag' => 'noindex, nofollow',
        ]);
    }
}
