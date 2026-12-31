<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Http\Controllers;

use BaconQrCode\Exception\WriterException;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Validator;
use Mmuqiitf\FilamentQrCode\Enums\QrFormat;
use Mmuqiitf\FilamentQrCode\Support\ImageRouteSupport;
use Mmuqiitf\FilamentQrCode\Support\LogoPathGuard;
use Mmuqiitf\FilamentQrCode\Support\QrRenderSpec;

class QrImageController
{
    public function __invoke(Request $request): Response
    {
        $query = $request->query();

        if (isset($query['ec']) && is_string($query['ec'])) {
            $query['ec'] = strtoupper($query['ec']);
        }

        // Invalid input is always a 422: an <img> tag cannot follow a
        // validation redirect, and a bad colour must not surface as a 500.
        $validator = Validator::make($query, [
            'data' => ['required', 'string', 'max:2000'],
            'size' => ['sometimes', 'integer', 'min:50', 'max:1000'],
            'margin' => ['sometimes', 'integer', 'min:0', 'max:10'],
            'format' => ['sometimes', 'string', 'in:svg,png'],
            'foreground' => ['sometimes', 'string', 'max:7', 'regex:/^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/'],
            'background' => ['sometimes', 'string', 'max:7', 'regex:/^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/'],
            'ec' => ['sometimes', 'nullable', 'string', 'in:L,M,Q,H'],
            'logoToken' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'logo' => ['sometimes', 'nullable', 'string', 'max:1000'],
            'logoSize' => ['sometimes', 'integer', 'min:10', 'max:200'],
            'caption' => ['sometimes', 'nullable', 'string', 'max:500'],
        ]);

        if ($validator->fails()) {
            abort(422, (string) $validator->errors()->first());
        }

        /** @var array<string, mixed> $validated */
        $validated = $validator->validated();

        ImageRouteSupport::assertStrictColors($validated);
        $data = ImageRouteSupport::requireData($validated);

        if (isset($validated['logoToken']) && is_string($validated['logoToken']) && $validated['logoToken'] !== '') {
            if (LogoPathGuard::decodeToken($validated['logoToken']) === null) {
                abort(422, 'The logo token is invalid.');
            }
        }

        $spec = QrRenderSpec::fromSignedParams($validated);

        if ($spec->logoPath !== null && $spec->logoPath !== '' && ! LogoPathGuard::allows($spec->logoPath)) {
            abort(422, 'The logo is outside the configured logo base paths.');
        }

        // A logo or caption forces PNG rasterization inside the service,
        // matching the inline data-URI renders exactly.
        $format = ($spec->logoPath !== null && $spec->logoPath !== '') || ($spec->caption !== null && $spec->caption !== '')
            ? QrFormat::Png
            : (QrFormat::tryFrom($spec->formatValue() ?? 'svg') ?? QrFormat::Svg);

        $service = $spec->toService();

        try {
            $service->generate($data);
        } catch (WriterException $exception) {
            abort(422, $exception->getMessage());
        }

        return ImageRouteSupport::response($service->getRaw(), $format->getMimeType());
    }
}
