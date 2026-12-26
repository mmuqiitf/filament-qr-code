/**
 * Self-contained zxing-wasm reader entry for Filament asset publishing.
 *
 * Built as its own ES module sibling (`filament-qr-code-zxing.js`) so the
 * main bundle stays light and non-opted-in pages never download zxing-wasm
 * or `zxing_reader.wasm`.
 */
import { prepareZXingModule, purgeZXingModule, readBarcodes } from 'zxing-wasm/reader';
import { createZxingWasmDecoderModule as createAdapter } from './zxing-wasm-decoder.js';

export function createZxingWasmDecoderModule({ wasmUrl = null, locateFile = null, readerOptions = {} } = {}) {
    return createAdapter({
        readBarcodes,
        prepareZXingModule,
        purgeZXingModule,
        wasmUrl,
        locateFile,
        readerOptions,
    });
}
