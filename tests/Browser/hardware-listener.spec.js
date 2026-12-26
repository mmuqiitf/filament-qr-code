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
    await expect
        .poll(() => page.evaluate(() => window.__hardwareScanned.map((detail) => detail.value)))
        .toEqual(['SKU-WEDGE-1']);

    expect(await axeViolations(page)).toEqual([]);
});

test('multi-form fallback and auto-advance skip search and data-qr-ignore and stay inside the listener form', async ({
    page,
}) => {
    await page.addInitScript(() => {
        window.__unrouted = [];
        window.addEventListener('qr-scan-unrouted', (event) => {
            window.__unrouted.push(event.detail.value);
        });
    });

    await page.goto('/workbench/listener-multi-form-smoke');
    await page.waitForLoadState('networkidle');

    const search = page.getByLabel('Form search');
    const sku = page.getByLabel('SKU');
    const ignored = page.getByLabel('Ignored note');
    const note = page.getByLabel('Note', { exact: true });
    const sibling = page.getByLabel('Sibling input');

    await page.getByRole('heading', { name: 'Listener multi-form smoke' }).click();
    await wedge(page, 'FALLBACK-1');

    await expect(sku).toHaveValue('FALLBACK-1');
    await expect(note).toBeFocused();
    await expect(search).toHaveValue('');
    await expect(ignored).toHaveValue('');
    await expect(sibling).toHaveValue('');

    await wedge(page, 'FALLBACK-2');

    await expect(note).toHaveValue('FALLBACK-2');
    await expect(note).toBeFocused();
    await expect(sibling).not.toBeFocused();
    await expect(sibling).toHaveValue('');
    await expect(search).toHaveValue('');
    await expect(ignored).toHaveValue('');

    await page.getByRole('heading', { name: 'Listener multi-form smoke' }).click();
    await wedge(page, 'FALLBACK-3');

    await expect.poll(() => page.evaluate(() => window.__unrouted)).toEqual(['FALLBACK-3']);
    await expect(search).toHaveValue('');
    await expect(ignored).toHaveValue('');
    await expect(sibling).toHaveValue('');

    expect(await axeViolations(page)).toEqual([]);
});
