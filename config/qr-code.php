<?php

declare(strict_types=1);

return [
    /*
    |--------------------------------------------------------------------------
    | Hardware Scanner Configuration
    |--------------------------------------------------------------------------
    |
    | Configuration for physical USB/Bluetooth handheld barcode and QR scanners.
    |
    | - burst_threshold_ms: Max milliseconds between keystrokes to identify a burst.
    | - default_terminators: Suffix keys that finish a scan (Enter, Tab).
    | - prevent_form_submit: Whether to swallow Enter events during scanner bursts.
    | - min_fast_keys: Keystroke gaps a burst needs before a terminator counts
    |   as a scan; the gaps must average burst_threshold_ms or less. 3 (the
    |   1.0 default) rejects fast human typing; 1 restores the 0.x behaviour.
    | - fallback_to_any_input: When the page-global listener finds no focused
    |   or registered empty field, write into the first empty input in the
    |   form that contains the listener. Inputs in other forms are left
    |   alone. Set false to dispatch `qr-scan-unrouted` instead.
    | - fallback_exclude_search_and_password: When fallback_to_any_input is
    |   on, skip `search` and `password` inputs during fallback matching.
    |   False preserves the 1.x default; set true to opt in.
    | - default_scope: Where a QrScanner field catches wedge scans. 'focus'
    |   (only while focused) or 'page' (also when no scan field has focus).
    |   Override per field with hardwareInput(scope:).
    |
    */
    'hardware_scanner' => [
        'enabled' => true,
        'burst_threshold_ms' => 50,
        'min_barcode_length' => 2,
        'min_fast_keys' => 3,
        'fallback_to_any_input' => true,
        'fallback_exclude_search_and_password' => false,
        'scan_timeout_ms' => 150,
        'prevent_form_submit' => true,
        'default_terminators' => ['Enter', 'Tab'],
        'default_scope' => 'focus',
    ],

    /*
    |--------------------------------------------------------------------------
    | Sensory Feedback
    |--------------------------------------------------------------------------
    |
    | Sound and haptic confirmation settings upon successful scan decoding.
    |
    */
    'feedback' => [
        'sound' => true,
        'beep_frequency' => 880, // Hz (A5 pitch)
        'beep_duration_ms' => 80,
        'vibrate' => true,
        'vibrate_duration_ms' => 100,

        // Outcome feedback for fields with server checks (validateUsing, lookup,
        // onScanned, onRejected). sound / vibrate above stay master switches.
        // Override per field with beep(), vibrate(success:, error:) and flash().
        'success' => [
            'sound' => true,
            'vibrate' => [100], // ms pattern
            'flash' => true,
        ],
        'error' => [
            'sound' => true,
            'vibrate' => [80, 60, 80],
            'flash' => true,
        ],
    ],

    /*
    |--------------------------------------------------------------------------
    | Live Scan Checks
    |--------------------------------------------------------------------------
    |
    | - cooldown_ms: Same code scanned again within this window is ignored.
    |   Used only by fields with server checks (validateUsing / lookup);
    |   fields without checks default to 0. Override per field with cooldown().
    | - clear_on_reject: Clear the field when a live scan is rejected.
    |   Override per field with clearOnReject().
    | - continuous: Defaults for QrScanner::mode(ScanMode::Continuous).
    |   display: 'empty' clears the field after each accepted scan,
    |   'last_code' keeps the code (continuousDisplay()). pause_on_reject:
    |   false shows the error and keeps scanning, true pauses until dismissed
    |   (pauseOnReject()). keep_camera_open: false closes the camera after
    |   each scan (keepCameraOpen()). cooldown_ms: duplicate window for
    |   continuous fields (cooldown() overrides).
    |
    */
    'scan' => [
        // When the browser picks up options changed on the server: 'morph'
        // applies them on every Livewire re-render, 'refresh' only on a
        // qr-scanner-refresh / qr-sequence-refresh event. Override per field
        // with syncOptions().
        'sync_options' => 'morph',
        'cooldown_ms' => 1500,
        'clear_on_reject' => true,
        // banner: show an offline notice. block: also reject new scans until
        // the browser is online. queue: show the notice and keep server-checked
        // scans in the browser, then send them in order (QrScanner, collector,
        // GS1 listener, and statically linear, static optional(), bounded
        // repeat(n), or open-ended repeat() QrScanSequence; dynamic/continuous
        // sequences block). off: neither. Per field: offline() /
        // blockWhenOffline() / queueWhenOffline().
        'offline' => 'banner',
        // Scan ids: a scan the browser sends again with the same id (a retry
        // after a lost response, or a queued scan replayed after a reconnect)
        // is applied once. ledger.store: cache store name for the ids. null
        // uses the default cache store, which is fine when that store is shared
        // by every web worker. Do not point it at a store whose driver is
        // array or null: those forget ids between requests.
        // ledger.ttl_minutes: how long a processed id is remembered.
        // ledger.max_age_minutes: a scan queued longer ago is rejected, unless
        // that id was already processed.
        // ledger.lock_seconds: how long one request may hold an id. Keep it
        // longer than the slowest scan handler.
        'queue' => [
            // offline 'queue' (queueWhenOffline()): the browser keeps at most
            // max_items waiting scans per field (a full queue rejects the new
            // scan) for ttl_minutes, in 'local' storage (localStorage, so they
            // survive a reload) or 'memory' (this page only).
            'max_items' => 200,
            'ttl_minutes' => 720,
            'storage' => 'local',
            // A form submitted while scans are still held: 'block' stops it and says
            // why, 'warn' asks to confirm, 'off' submits. Per field: queueSubmitGuard().
            'submit_guard' => 'block',
            'ledger' => [
                'store' => null,
                'ttl_minutes' => 1440,
                'max_age_minutes' => 1440,
                'lock_seconds' => 120,
            ],
        ],
        'continuous' => [
            'display' => 'empty',
            'pause_on_reject' => false,
            'keep_camera_open' => false,
            'cooldown_ms' => 300,
        ],
    ],

    /*
    |--------------------------------------------------------------------------
    | Scan Sequence Defaults
    |--------------------------------------------------------------------------
    |
    | Defaults for QrScanSequence steps. on_invalid: what a failed
    | validateAllUsing() check does: 'jump_to_step' keeps the values and asks
    | for the failing step again, 'restart' clears every step
    | (onInvalidSequence()). auto_submit: call the Livewire submit_method
    | once the sequence completes (autoSubmit()). reset_after_submit: clear
    | the steps after a successful submit (resetAfterSubmit()). continuous:
    | start over after every completed sequence (continuous()).
    | repeat_complete: what a full repeat(n) step does, 'advance' to the
    | next step or 'wait' for a finish scan or the Done control
    | (onRepeatComplete()). finish_code: the scan that finishes a waiting or
    | open-ended repeat step (finishWith() overrides it per step).
    |
    */
    'sequence' => [
        'on_invalid' => 'jump_to_step',
        'auto_submit' => false,
        'submit_method' => 'submit',
        'reset_after_submit' => false,
        'continuous' => false,
        'repeat_complete' => 'advance',
        'finish_code' => null,
    ],

    /*
    |--------------------------------------------------------------------------
    | Camera Scanner Defaults
    |--------------------------------------------------------------------------
    |
    | Default configuration for the HTML5-QRCode scanner viewfinder.
    |
    */
    'camera' => [
        // Optional ScannerPreset case or string (retail, warehouse, inventory, ticketing, gs1).
        // When set, replaces fps, scan_region, prefer_rear_camera, and controls. Fluent setters still win.
        'preset' => null,
        'fps' => 25,
        'qrbox' => 250,
        // Optional explicit decode box: ['width' => 0.85, 'height' => 0.35] (<=1 ratio, integer >1 px).
        // Ignored while preset is set. Per-component scanRegion() still wins.
        'scan_region' => null,
        'prefer_rear_camera' => true,
        // Torch / zoom buttons, shown only when the camera supports them.
        'controls' => true,
        // Decode multiple barcodes/QR codes from a single camera frame when the active
        // decoder supports it (native BarcodeDetector or a custom multi-hit decoder).
        'multi_code' => false,
        // Non-native fallback decoder when BarcodeDetector does not cover the requested
        // formats: 'auto' (1.x default: html5-qrcode), 'zxing-wasm', or 'html5-qrcode'.
        'decoder' => 'auto',
        // Optional URL for zxing_reader.wasm when decoder is 'zxing-wasm'.
        // null falls back to asset('vendor/filament-qr-code/zxing_reader.wasm').
        'zxing_wasm_url' => null,
    ],

    /*
    |--------------------------------------------------------------------------
    | QR Generator Defaults
    |--------------------------------------------------------------------------
    |
    | Default parameters for generated QR codes.
    |
    */
    'generator' => [
        'size' => 300,
        'margin' => 2,
        'format' => 'svg', // 'svg' or 'png'
        'foreground_color' => '#000000',
        'background_color' => '#ffffff',
        'error_correction' => 'M', // L, M, Q, H
        'cache_ttl' => 86400, // seconds; null = forever, false = disable persistent L2
        'cache_store' => null, // null = default cache store
        // Directories logo files must live in (realpath-checked, symlinks
        // resolved). null = allow any readable path (1.0.0 behaviour).
        'logo_base_paths' => null, // e.g. [storage_path('app/qr-logos')]
        // Directories custom TrueType/OpenType font files must live in
        // (realpath-checked, .ttf/.otf/.ttc). null = allow any readable path (1.x default).
        'font_base_paths' => null, // e.g. [storage_path('app/qr-fonts')]
    ],

    /*
    |--------------------------------------------------------------------------
    | Image Route Hardening
    |--------------------------------------------------------------------------
    |
    | Opt-in limits for the signed image routes. filamentQrCode.image serves
    | lazy QR previews. filamentQrCode.barcode serves table barcode columns.
    | Both share these settings. Everything is off by default.
    |
    */
    'image_route' => [
        'ttl' => null, // minutes; null = signed URLs never expire
        'throttle' => null, // e.g. '60,1' = 60 requests per minute per client
        'strict_colors' => false, // true = colours must be #rrggbb, else 422
        // Extra middleware on both image routes, after `signed` and the throttle.
        // Class names or aliases. The routes stay off the `web` group.
        'middleware' => [],
    ],

    /*
    |--------------------------------------------------------------------------
    | GS1 Digital Link
    |--------------------------------------------------------------------------
    |
    | Default domain (scheme + host, optional path prefix) used when
    | DigitalLink::build() or QrCodeService::digitalLink() does not get a
    | per-call override. Trailing slashes are stripped.
    |
    */
    'gs1' => [
        'digital_link' => [
            'domain' => 'https://id.gs1.org',
        ],
    ],

    /*
    |--------------------------------------------------------------------------
    | Scan Audit
    |--------------------------------------------------------------------------
    |
    | Every server-observed scan (live scans accepted by a QrScanner with
    | server checks, collector action handling, programmatic triggers)
    | dispatches a QrCodeScanned event. Enable the log listener to record
    | them. Rejected scans fire ScanRejected and are not logged here.
    |
    */
    'audit' => [
        'enabled' => false,
        'channel' => null, // null = default log stack
        // Optional invokable class-string that receives the audit log payload
        // array and returns the redacted array (cache-safe for config:cache).
        // e.g. \App\Support\QrScanAuditRedactor::class
        'redactor' => null,
    ],
];
