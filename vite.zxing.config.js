import { copyFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

const require = createRequire(import.meta.url);
const outDir = resolve(import.meta.dirname, 'resources/dist');
const wasmSource = require.resolve('zxing-wasm/reader/zxing_reader.wasm');

function copyZxingWasmPlugin() {
    return {
        name: 'copy-zxing-wasm',
        closeBundle() {
            mkdirSync(outDir, { recursive: true });
            copyFileSync(wasmSource, resolve(outDir, 'zxing_reader.wasm'));
        },
    };
}

/**
 * Self-contained zxing-wasm reader ES module, loaded only when a surface
 * opts into `CameraDecoder::ZxingWasm` and native BarcodeDetector does not
 * cover the requested formats. Built after vite.config.js into the same
 * folder (no emptyOutDir) and copies `zxing_reader.wasm` alongside it for
 * `vendor:publish --tag=filament-qr-code-wasm`.
 */
export default defineConfig({
    plugins: [copyZxingWasmPlugin()],
    build: {
        outDir: 'resources/dist',
        emptyOutDir: false,
        copyPublicDir: false,
        lib: {
            entry: resolve(import.meta.dirname, 'resources/js/zxing-entry.js'),
            formats: ['es'],
            fileName: () => 'filament-qr-code-zxing.js',
        },
    },
});
