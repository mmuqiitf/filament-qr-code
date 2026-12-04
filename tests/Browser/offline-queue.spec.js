import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const field = (page, name) => page.locator(`[data-field-name="${name}"]`).first();

const typeBurst = async (page, name, value) => {
    const input = field(page, name).locator('[data-qr-part="scanner.input"]');
    await input.focus();
    await page.keyboard.type(value, { delay: 8 });
    await page.keyboard.press('Enter');
};

test('queueWhenOffline holds scans made offline and applies each once, in order, when back online', async ({ page, context }) => {
    await page.goto('/workbench/offline-queue-smoke');
    await page.waitForLoadState('networkidle');
    await page.evaluate(() => {
        Object.keys(localStorage).filter((key) => key.startsWith('fqc:queue:')).forEach((key) => localStorage.removeItem(key));
        window.replayed = [];
        window.addEventListener('qr-scan-replayed', (event) => window.replayed.push([event.detail.value, event.detail.passes]));
    });

    await context.setOffline(true);
    await expect(field(page, 'queued').locator('[data-qr-part="offline.banner"]')).toBeVisible();

    await typeBurst(page, 'queued', 'Q-1');
    await typeBurst(page, 'queued', 'BAD-2');
    await typeBurst(page, 'queued', 'Q-3');

    const count = field(page, 'queued').locator('[data-qr-part="offline.queue-count"]');
    await expect(count).toHaveText('3');
    await expect(page.getByTestId('applied')).toHaveText('[]');

    // Held scans survive a reload of the same tab.
    await context.setOffline(false);
    const livewireUpdate = (url) => /\/livewire[^/]*\/update/.test(url.pathname);
    await page.route(livewireUpdate, (route) => route.abort('internetdisconnected'));
    await page.reload();
    await page.waitForLoadState('domcontentloaded');
    await expect(field(page, 'queued').locator('[data-qr-part="offline.queue-count"]')).toHaveText('3');
    await page.evaluate(() => {
        window.replayed = [];
        window.addEventListener('qr-scan-replayed', (event) => window.replayed.push([event.detail.value, event.detail.passes]));
    });
    await page.unroute(livewireUpdate);
    await page.evaluate(() => window.dispatchEvent(new Event('online')));

    await expect(page.getByTestId('applied')).toHaveText('["Q-1","Q-3"]', { timeout: 15000 });
    await expect(field(page, 'queued').locator('[data-qr-part="offline.queue-count"]')).toBeHidden();
    expect(await page.evaluate(() => window.replayed)).toEqual([['Q-1', true], ['BAD-2', false], ['Q-3', true]]);

    const axeResults = await new AxeBuilder({ page })
        .include('.fi-main')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
        .analyze();

    expect(axeResults.violations.map((violation) => violation.id)).toEqual([]);
});
