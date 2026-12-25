# GS1 element strings

> Back to [README](../README.md) · [Barcodes](barcodes.md) · [Reference](reference.md)

`Gs1::parse()` and `Gs1::build()` read and write a GS1 element string: the application identifiers (AIs) inside a GS1-128, GS1 DataMatrix or GS1 QR symbol. `Gs1::parse()` also accepts an uncompressed [GS1 Digital Link](#digital-link) URI. Parsing does not draw a barcode: see [Drawing GS1-128](#drawing-gs1-128) and [Drawing GS1 DataMatrix](#drawing-gs1-datamatrix). To scan GS1 labels into a form, see [Scanning GS1 labels](#scanning-gs1-labels).

Length and character set follow the [GS1 Barcode Syntax Dictionary](https://ref.gs1.org/tools/gs1-barcode-syntax-resource/syntax-dictionary/) release 2026-01-27, vendored at `resources/gs1/` under the Apache License 2.0. So do [check digits](#check-digit) and [dates](#dates): both are always enforced. Unknown AIs are rejected. Pass `strict: true` to `Gs1::parse()`, `Gs1::build()`, `DigitalLink::parse()`, or `->gs1()` to also enforce times (`hh`, `mi`, `ss`, `hhmi`), ISO codes (`iso3166`, `iso3166999`, `iso3166alpha2`, `iso4217`, `iso5218`), and AI `req=`/`ex=` pairing rules. Default `strict: false` keeps existing `1.x` behavior.

## Parse

```php
use Mmuqiitf\FilamentQrCode\Exceptions\InvalidGs1Exception;
use Mmuqiitf\FilamentQrCode\Gs1\Gs1;

$gs1 = Gs1::parse('(01)09521101530001(17)251231(10)LOT-1');

$gs1->get('01');       // '09521101530001'
$gs1->get('10');       // 'LOT-1'
$gs1->toArray();       // ['01' => '...', '17' => '251231', '10' => 'LOT-1']
$gs1->bracketed();     // '(01)09521101530001(17)251231(10)LOT-1'
$gs1->raw();           // unbracketed, with a group separator where one is required
$gs1->elements()[0]->title; // 'GTIN'
```

The same value comes back from three inputs:

- Bracketed, the form printed under a symbol: `(01)09521101530001(10)LOT-1`.
- Unbracketed scan data. Fixed-length AIs are concatenated. A variable-length AI that is not last is followed by `Gs1::SEPARATOR` (ASCII 29, the character scanners return for FNC1). A separator after a fixed-length AI, or a trailing one, is ignored.
- The same scan data with an AIM symbology identifier in front: `]C1` (GS1-128), `]e0` (GS1 DataBar), `]d2` (GS1 DataMatrix) or `]Q3` (GS1 QR). Any `]` + one letter + one digit is stripped.

`(` inside a bracketed value starts the next AI. A value that itself contains `(` has to be parsed from the unbracketed form.

## Build

```php
use Mmuqiitf\FilamentQrCode\Gs1\Gs1;

$gs1 = Gs1::build([
    '01' => '09521101530001',
    '10' => 'LOT-1',
    '17' => '251231',
]);

$gs1->raw(); // "010952110153000110LOT-1\x1D17251231"
```

Order is the order of the array. Write every key as a string. `'01'` and `'00'` keep their leading zero only as strings. PHP turns `'10'` and `'8003'` into integer keys on its own; `build()` casts those back.


## Digital Link

A [GS1 Digital Link](https://ref.gs1.org/standards/digital-link/) URI carries the same application identifiers as an element string, in a web URL. `DigitalLink::parse()` and `DigitalLink::build()` read and write the uncompressed form (path and query). URI compression and a resolver are not implemented.

`Gs1::parse()` accepts an `http` or `https` Digital Link URI and returns the same `ElementString`. `Gs1::build()` still writes an element string; use `DigitalLink::build()` for a URI.

```php
use Mmuqiitf\FilamentQrCode\Facades\FilamentQrCode;
use Mmuqiitf\FilamentQrCode\Gs1\DigitalLink;
use Mmuqiitf\FilamentQrCode\Gs1\Gs1;

$gs1 = DigitalLink::parse('https://id.gs1.org/01/09521101530001/10/LOT-1?17=251231');
$gs1->get('01');   // '09521101530001'
$gs1->bracketed(); // '(01)09521101530001(10)LOT-1(17)251231'

DigitalLink::build($gs1);
// https://id.gs1.org/01/09521101530001/10/LOT-1?17=251231

DigitalLink::build(['01' => '09521101530001', '10' => 'LOT-1'], 'https://brand.example/gtin');
// https://brand.example/gtin/01/09521101530001/10/LOT-1

FilamentQrCode::make()
    ->digitalLink(['01' => '09521101530001', '17' => '251231'])
    ->toDataUri();
```

The default domain is `https://id.gs1.org`, from `qr-code.gs1.digital_link.domain`. A per-call `$domain` wins; a trailing slash is stripped, and a path prefix is kept.

**What goes in the URI.** One Digital Link primary key is required (for example AI 01, 00 or 414). Qualifiers follow the Syntax Dictionary `dlpkey` order in the path: for a GTIN, `22`, `10` and `21` in that order, or `235` instead. Other AIs the dictionary marks as Digital Link data attributes go in the query string, sorted by AI. AIs that are neither a qualifier nor a data attribute are rejected. Check digits and dates are enforced like `Gs1::parse()`. A GTIN of 8, 12 or 13 digits is padded to 14 before the check. Values are percent-encoded with `rawurlencode` (a space is `%20`). Query parameters that are not AIs, such as `linkType`, are ignored when parsing.

A compressed-looking URI (an extra path segment that is not an AI) is rejected as not supported.

`QrScanner::gs1()` and `QrHardwareScannerListener::gs1()` accept a Digital Link scan the same way they accept a raw element string: the field stores the bracketed form, and `fill` / `require` run on the identifiers. The stored AI order follows the URI (path, then query), so it can differ from a raw element string of the same AIs.

## Drawing GS1-128

`BarcodeType::Gs1128` (`type('gs1-128')`) draws the element string as a GS1-128 symbol. The human-readable text is the bracketed form. A raw scan, a `]C1` prefix and the bracketed string encode the same bars. The symbol holds at most 48 data characters. Check digits are not added: a wrong one is rejected like any other invalid element string.

```php
use Mmuqiitf\FilamentQrCode\Enums\BarcodeType;
use Mmuqiitf\FilamentQrCode\Services\BarcodeService;

$barcode = BarcodeService::make()
    ->type(BarcodeType::Gs1128)
    ->generate('(01)09521101530001(17)251231(10)LOT-1');

$barcode->getText(); // '(01)09521101530001(17)251231(10)LOT-1'
```

## Drawing GS1 DataMatrix

`BarcodeType::Gs1DataMatrix` (`type('gs1-datamatrix')`) draws the same element string as a GS1 DataMatrix (FNC1 in the first position, square ECC 200). A raw scan, a `]d2` prefix and the bracketed string encode the same modules. The human-readable text is the bracketed form. There is no 48-character cap. Check digits are not added.

```php
use Mmuqiitf\FilamentQrCode\Enums\BarcodeType;
use Mmuqiitf\FilamentQrCode\Services\BarcodeService;

$barcode = BarcodeService::make()
    ->type(BarcodeType::Gs1DataMatrix)
    ->generate('(01)09521101530001(17)251231(10)LOT-1');

$barcode->getText(); // '(01)09521101530001(17)251231(10)LOT-1'
```

## Check digit

`CheckDigit` is the GS1 mod-10 digit on a GTIN, SSCC, GLN, GDTI or GSRN. EAN-13, EAN-8, UPC-A and ITF-14 use the same digit. Pass the number, not a whole element string. The GMN alphanumeric check character (AI 8013) is a different algorithm and is not checked.

`Gs1::parse()` and `Gs1::build()` always check the digit on every component the dictionary marks `csum`: SSCC (00), GTIN (01, 02, 03), the GLNs (410 to 417), GDTI (253), GCN (255), GSIN (402), GRAI (8003), ITIP (8006, 8026) and GSRN (8017, 8018). There is no opt-out. A wrong digit throws `InvalidGs1Exception` with the digit that was expected, for example `AI 01 (GTIN) has an invalid check digit, expected 1`.

```php
use Mmuqiitf\FilamentQrCode\Gs1\CheckDigit;
use Mmuqiitf\FilamentQrCode\Validation\ValidCheckDigit;

CheckDigit::calculate('400638133393'); // 1
CheckDigit::validate('4006381333931'); // true

TextInput::make('gtin')->rule(new ValidCheckDigit);
```

`calculate()` throws `InvalidArgumentException` when the input is empty or not all digits. `validate()` returns false for that, and when the last digit is wrong.

## Dates

Date fields are checked against the calendar: `(17)261399` and `(15)260230` throw `AI 17 (USE BY or EXPIRY) is not a valid date`. The value stays the string that was scanned. `date()` reads it as a `CarbonImmutable` at the start of the day, in the app's timezone.

```php
use Mmuqiitf\FilamentQrCode\Gs1\Gs1;

$gs1 = Gs1::parse('(01)09521101530001(17)261200(10)LOT-1');

$gs1->get('17');   // '261200'
$gs1->date('17');  // CarbonImmutable 2026-12-31 00:00:00
$gs1->date('10');  // null: not a date field
$gs1->elements()[1]->date(); // the same date from the Element
```

- Day `00` means the last day of the month on the AIs that allow it (11, 12, 13, 15, 16, 17, 4324, 4325). Elsewhere, such as 4326, 7003, 7006 and 7007, the day has to be real.
- A two-digit year uses the GS1 sliding window: from the current year, 51 to 99 years ahead is the previous century and 50 to 99 years behind is the next one. In 2026, `76` is 2076 and `77` is 1977. 29 February is checked against that year.
- AI 7250 and 7251 carry a four-digit year.
- Only the first date is returned: the start of a 7007 harvest range, and the date part of 7003, 7011, 7251, 8008, 4324 and 4325. The time stays in the value and is checked when `strict: true` is passed to `Gs1::parse()` / `->gs1()`.

## Decimals

Measures and amounts carry an implied decimal point: the last digit of the AI is the number of decimal places. `decimal()` returns the exact value as a string. It never goes through a float, so nothing is rounded.

```php
use Mmuqiitf\FilamentQrCode\Gs1\Gs1;

$gs1 = Gs1::parse('(01)09521101530001(3103)001250(3922)1999');

$gs1->get('3103');     // '001250'
$gs1->decimal('3103'); // '1.250' kg
$gs1->decimal('3922'); // '19.99'
$gs1->decimal('01');   // null: no implied decimal point
```

`decimal()` covers 310n to 369n (trade and logistic measures) and 390n to 395n (amounts, prices, percentage off, price per unit). For 391n and 393n the first three digits are the ISO 4217 currency code and are left out: `(3912)9781999` is `'19.99'`, and `substr($gs1->get('3912'), 0, 3)` is the currency. Leading zeros of the whole part are dropped, the places are kept: `(3102)000000` is `'0.00'`. Pass the string to `bcmath` or a money library to calculate with it.

## Invalid values

`parse()` and `build()` throw `InvalidGs1Exception`. The message names the AI and the reason, for example a GTIN that is not 14 digits or has the wrong check digit, an expiry date that is not on the calendar, a batch with a character outside GS1 character set 82, an unknown AI, or the same AI twice. `reason` is the part after the colon.

```php
use Mmuqiitf\FilamentQrCode\Exceptions\InvalidGs1Exception;
use Mmuqiitf\FilamentQrCode\Gs1\Gs1;

try {
    Gs1::parse($scan);
} catch (InvalidGs1Exception $e) {
    $e->reason; // English, for logs
    $e->kind;   // InvalidGs1Exception::CHECK_DIGIT, ::DATE, ::LENGTH, ::CHARACTER_SET, ::FORMAT, ::UNKNOWN_AI, ::DUPLICATE_AI, ::EMPTY or ::SYNTAX
    $e->ai;     // '01', or null when no AI could be read
}
```

Use `kind` and `ai` to word your own message. The scanner's `->gs1()` turns them into the translated messages below.

## Scanning GS1 labels

`QrScanner::gs1()` reads every camera, gun, upload or typed scan as a GS1 element string, and `QrHardwareScannerListener::gs1()` does the same for gun bursts anywhere on the page.

```php
use Filament\Forms\Components\DatePicker;
use Filament\Forms\Components\TextInput;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrScanner;

public function form(Schema $schema): Schema
{
    return $schema->components([
        QrScanner::make('label')
            ->label('Pallet label')
            ->gs1(
                fill: ['01' => 'gtin', '17' => 'expires_at', '10' => 'batch', '3103' => 'net_weight_kg'],
                require: ['01', '17', '10'],
            ),
        TextInput::make('gtin')->readOnly(),
        DatePicker::make('expires_at'),
        TextInput::make('batch'),
        TextInput::make('net_weight_kg')->numeric(),
    ])->statePath('data');
}
```

Scanning `]C1` `0109506000134352` `17261231` `10ABC` GS `3103001250` gives:

| Field | State |
| --- | --- |
| `label` | `(01)09506000134352(17)261231(10)ABC(3103)001250` |
| `gtin` | `09506000134352` |
| `expires_at` | `2026-12-31` |
| `batch` | `ABC` |
| `net_weight_kg` | `1.250` |

- **What the field stores.** The normalized bracketed string, whatever arrived: raw scan data with group separators (ASCII 29), a leading FNC1, an AIM prefix (`]C1`, `]d2`, `]Q3`, `]e0`) or the bracketed form. `Gs1::parse($state)` reads it back unchanged.
- **`fill`** maps AIs to fields by path relative to the scanner, like `$set`, so it works inside a `Group`, `Section` or repeater item. Date AIs are written as `Y-m-d` (day `00` is the last day of the month, times are dropped), implied-decimal AIs (310n to 369n, 390n to 395n) as exact decimal strings, others as the raw value. AIs you do not map are ignored. Write the keys as strings; PHP turns `'10'`, `'17'` or `'3103'` into int keys, and both are accepted (the PHPDoc is `array<int|string, string>`, so PHPStan agrees).
- **Missing AIs.** When a label is accepted, a mapped field whose AI the label does not carry is emptied (set to `null`), so a serial, batch or weight from the previous label is never saved with this one. Pass `keepMissing: true` to leave those fields as they were.
- **`require`** lists AIs every scan must carry. Without it, any valid GS1 string is accepted.
- An unknown AI in `fill` or `require` throws `InvalidArgumentException` when the form is built.

**Rejections.** A scan is rejected before any state is written, and nothing is filled, when:

| Scan | Message |
| --- | --- |
| A plain EAN-13, EAN-8, UPC-A or ITF-14 number, or an `]E`/`]I` AIM prefix | Plain product barcode, not a GS1 label |
| Wrong check digit | Invalid check digit in AI (01) |
| Date not on the calendar | Invalid date in AI (17) |
| Wrong length, characters or format | Invalid length in AI (01), Invalid characters in AI (10), Invalid format in AI (8003) |
| Unknown or repeated AI | Unknown AI (23), AI (10) appears twice |
| Unreadable (no AI found, missing `)`) | Not a GS1 label |
| A required AI is absent | Missing AI (17) USE BY or EXPIRY (the title comes from the Syntax Dictionary) |

The messages are translated (`filament-qr-code::ui.gs1_*`). A rejection works like `rejectWhen()`: the reason goes into the form's error bag under the field (so it shows as the field's error), screen readers hear "Rejected: …", the `qr-scan-rejected` window event and the `ScanRejected` event fire, `onRejected()` runs, and the field is cleared or kept per `clearOnReject()`. Mapped fields are not touched. It is never announced as accepted.

A bare 8, 12, 13 or 14-digit number with a valid check digit is treated as a plain product barcode, because it would otherwise parse as AI 400, 10 or 95 by accident. Scan the GS1 label, or turn on AIM symbology identifiers on the scanner.

**Order of checks.** `->gs1()` runs first: the GS1 check, then `validateUsing()` rules, `lookup()` / `lookupUsing()`, `rejectWhen()` and `validateUsing()` closures, then `pipe()` stages. Every later check, and `onScanned()`, sees the bracketed string, so look records up by an AI with `lookupUsing(fn (string $code) => Product::firstWhere('gtin', Gs1::parse($code)->get('01')))`. A typed or pasted value is checked like a scan, with source `manual`, before your own `afterStateUpdated()` hooks: the GS1 check and every later check run, a rejection runs `onRejected()` and lands in the error bag, and an accepted value is normalized, fills (and empties) the mapped fields and runs `onScanned()`.

**On submit.** The same GS1 and `require` rules run again as a validation rule, so a value posted around the scanner is refused.

### Hardware scanners

Keyboard-wedge guns send FNC1 as the group separator. The router keeps it inside a burst whether it arrives as the ASCII 29 character or as `Ctrl+]`; outside a burst `Ctrl+]` is an ordinary shortcut. A gun that sends another substitute character for FNC1 has to be set to send GS (most can: "FNC1 as GS" or "Ctrl+]").

For a page without a scanner field, put the Station Listener in GS1 mode. Every burst goes to the server instead of into an input: a valid label fills the mapped fields, a rejected one fills nothing and shows its reason under the listener.

```php
use Filament\Forms\Components\Hidden;
use Mmuqiitf\FilamentQrCode\Forms\Components\QrHardwareScannerListener;

$components = [
    QrHardwareScannerListener::make()
        ->gs1(
            fill: ['01' => 'gtin', '17' => 'expires_at', '10' => 'batch'],
            require: ['01', '17'],
            store: 'label',
        ),
    Hidden::make('label'), // receives (01)…(17)…(10)…
];
```

`store` names the field that receives the normalized bracketed label, by path relative to the listener like `fill`, so a form can save the whole label without a scanner field. It is written only when a label is accepted. `keepMissing` works as on `QrScanner`. A rejection leaves the stored label and the mapped fields as they were.

The listener sends `qr-hardware-scanned` with `{ value, field: null, gs1: true }` on success and `qr-scan-rejected` with `{ value, field: null, source: 'hardware', message }` on rejection, and fires `QrCodeScanned` with `source` `hardware` and the AIs in `context['gs1']`. A focused `QrScanner` still wins the burst. The listener needs a component key to be called; `gs1()` sets `qrGs1Listener` when there is none, so give each GS1 listener on one page its own `->key()`.

`QrCollector::gs1(require: ['01', '17'])` (and `QrCollectAction::gs1(require: ['01', '17'])`) treats every collected item as a GS1 label: the list stores the bracketed string, and an invalid or incomplete label is rejected before it is added, with the same translated reason as the scanner. There is no `fill` — a collector is a list of labels, not a single row of fields.

`QrScanSequence` and `ScanStep` take the same `gs1(fill:, require:, keepMissing:)` as the scanner. Put `gs1()` on a step when each step expects a different label (a pallet SSCC, then a case GTIN). `QrScanSequence::gs1()` is the default for steps that do not set their own. The step stores the bracketed string, `fill` writes sibling fields relative to the sequence, later checks see the bracketed string, and a rejection writes nothing. Typed corrections go through the same server check.

These helpers parse with `Gs1::parse()`, so an uncompressed Digital Link URI is accepted the same way. Pass `strict: true` to any `->gs1()` helper to also enforce times, ISO codes, and AI `req=`/`ex=` pairing rules (translated as `gs1_invalid_time`, `gs1_invalid_iso_code`, `gs1_missing_required_ai`, and `gs1_exclusive_ai`).

A receiving page that fills a line from one label, rejects expired stock and an unknown GTIN, then saves the line is in [Receive a GS1 label](recipes/gs1-receiving.md).
