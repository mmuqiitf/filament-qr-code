import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
    resolve: {
        alias: {
            'filament-qr-code-zxing': resolve(import.meta.dirname, 'resources/js/zxing-entry.js'),
        },
    },
    test: {
        include: ['resources/js/**/*.test.js'],
        exclude: ['node_modules', 'vendor', 'resources/dist'],
    },
});
