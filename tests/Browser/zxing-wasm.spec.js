import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { installFakeCamera } from './fake-camera.js';
import { field } from './helpers.js';

const dataMatrixSvg = readFileSync(new URL('./fixtures/camera-datamatrix.svg', import.meta.url), 'utf8');

test.describe('zxing-wasm self-hosted decoder', () => {
    test('decodes a DataMatrix frame from the published .wasm with zero CDN requests', async ({ page, baseURL }) => {
        const expectedOrigin = new URL(baseURL).origin;
        const errors = [];
        const wasmRequests = [];
        const externalRequests = [];

        page.on('pageerror', (error) => errors.push(error.message));
        page.on('request', (request) => {
            const url = new URL(request.url());
            if (url.pathname.endsWith('.wasm')) {
                wasmRequests.push(request.url());
            }
            if (url.origin !== expectedOrigin && !url.protocol.startsWith('data:')) {
                externalRequests.push(request.url());
            }
        });
        page.on(
            'response',
            (response) => response.status() >= 500 && errors.push(`${response.status()} ${response.url()}`),
        );

        await page.addInitScript(installFakeCamera, { svg: dataMatrixSvg });
        await page.goto('/workbench/zxing-wasm-smoke');

        const wrapper = field(page, 'camera');
        await wrapper.locator('[data-qr-part="scanner.camera-button"]').click();
        await expect(wrapper.locator('[data-qr-part="scanner.modal"]')).toBeVisible();

        await expect(wrapper.locator('[data-qr-part="scanner.input"]')).toHaveValue('DM-SMOKE-99', {
            timeout: 15_000,
        });
        await expect(page.getByTestId('state')).toContainText('"camera":"DM-SMOKE-99"');

        expect(wasmRequests.some((url) => new URL(url).pathname === '/vendor/filament-qr-code/zxing_reader.wasm')).toBe(
            true,
        );
        expect(externalRequests).toEqual([]);
        expect(errors).toEqual([]);
    });

    test('retries cleanly after a transient .wasm fetch failure', async ({ page }) => {
        const errors = [];
        let shouldFail = true;
        let attempts = 0;

        page.on('pageerror', (error) => errors.push(error.message));

        await page.route('**/vendor/filament-qr-code/zxing_reader.wasm', async (route) => {
            attempts += 1;
            if (shouldFail) {
                await route.fulfill({ status: 503, body: 'temporary failure' });
                return;
            }

            await route.continue();
        });

        await page.addInitScript(installFakeCamera, { svg: dataMatrixSvg });
        await page.goto('/workbench/zxing-wasm-smoke');

        const wrapper = field(page, 'camera');
        await wrapper.locator('[data-qr-part="scanner.camera-button"]').click();
        await expect(wrapper.locator('[data-qr-part="camera.status"] [role="alert"]')).toBeVisible({
            timeout: 15_000,
        });
        const failedAttempts = attempts;
        expect(failedAttempts).toBeGreaterThanOrEqual(1);

        shouldFail = false;
        await wrapper.locator('[data-qr-part="camera.status"]').getByRole('button', { name: /retry/i }).click();

        await expect(wrapper.locator('[data-qr-part="scanner.input"]')).toHaveValue('DM-SMOKE-99', {
            timeout: 15_000,
        });
        expect(attempts).toBeGreaterThan(failedAttempts);
        expect(errors).toEqual([]);
    });
});
