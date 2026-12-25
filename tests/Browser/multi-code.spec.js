import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { installFakeCamera } from './fake-camera.js';

const svg = readFileSync(new URL('./fixtures/camera-qr.svg', import.meta.url), 'utf8');

const installFakeBarcodeDetector = (initialHits) => {
    window.__fakeHits = initialHits;

    class FakeBarcodeDetector {
        static async getSupportedFormats() {
            return ['qr_code'];
        }

        async detect() {
            return window.__fakeHits;
        }
    }

    window.BarcodeDetector = FakeBarcodeDetector;
};

test('multiCode collector and sequence handle multiple hits per camera frame', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on(
        'response',
        (response) => response.status() >= 500 && errors.push(`${response.status()} ${response.url()}`),
    );

    await page.addInitScript(installFakeCamera, { svg });
    await page.addInitScript(installFakeBarcodeDetector, [
        { rawValue: 'BOX-B', boundingBox: { x: 180, y: 20, width: 80, height: 80 } },
        { rawValue: 'BOX-A', boundingBox: { x: 20, y: 20, width: 80, height: 80 } },
    ]);

    await page.goto('/workbench/multi-code-smoke');

    const collector = page.locator('[x-data^="qrCollector"]');
    await collector.getByRole('button', { name: /start scanning/i }).click();

    await expect(collector).toContainText('BOX-A', { timeout: 15_000 });
    await expect(collector).toContainText('BOX-B', { timeout: 15_000 });
    await expect(collector.locator('[data-qr-part="announcer"]')).toHaveText('Added 2 items (2 total)');
    await expect(collector.locator('[data-qr-part="scanner.reasons"]')).toBeHidden();
    await collector.getByRole('button', { name: /^pause$/i }).click();

    await page.evaluate(() => {
        window.__fakeHits = [
            { rawValue: 'SKU-42', boundingBox: { x: 20, y: 20, width: 80, height: 80 } },
            { rawValue: 'PO-7', boundingBox: { x: 180, y: 20, width: 80, height: 80 } },
        ];
    });

    const sequence = page.locator('[data-qr-sequence]');
    await sequence.getByRole('button', { name: /^start$/i }).click();

    await expect(page.getByTestId('state')).toContainText('"po":"PO-7"', { timeout: 15_000 });
    await expect(page.getByTestId('state')).toContainText('"sku":"SKU-42"', { timeout: 15_000 });
    await expect(sequence.locator('[data-qr-part="announcer"]')).toHaveText(
        'Added 2 items (2 total). Sequence complete.',
    );
    await expect(sequence.getByRole('button', { name: /^start$/i })).toBeVisible();

    expect(errors).toEqual([]);
});
