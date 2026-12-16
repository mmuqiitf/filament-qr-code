import { expect, test } from '@playwright/test';
import { axeViolations, wedge } from './helpers.js';

test('station listener fills a form field from a keyboard-wedge burst', async ({ page }) => {
    await page.addInitScript(() => {
        window.__hardwareScanned = [];
        window.addEventListener('qr-hardware-scanned', (event) => {
            window.__hardwareScanned.push(event.detail);
        });
    });

    await page.goto('/workbench/listener-smoke');
    await page.waitForLoadState('networkidle');

    await page.getByRole('heading', { name: 'Listener smoke' }).click();
    await wedge(page, 'SKU-WEDGE-1');

    const input = page.getByLabel('SKU');
    await expect(input).toHaveValue('SKU-WEDGE-1');
    await expect(page.getByTestId('state')).toContainText('"sku":"SKU-WEDGE-1"');
    await expect.poll(() => page.evaluate(() => window.__hardwareScanned.map((detail) => detail.value))).toEqual(['SKU-WEDGE-1']);

    expect(await axeViolations(page)).toEqual([]);
});
