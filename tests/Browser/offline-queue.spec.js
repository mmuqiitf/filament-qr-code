import { mkdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { axeViolations, field, wedge } from './helpers.js';

// FQC_SCREENSHOTS=/some/dir saves a picture of every state, light and dark.
const shotsDir = process.env.FQC_SCREENSHOTS;

const part = (page, name, key) => field(page, name).locator(`[data-qr-part="${key}"]`);
const livewireUpdate = (url) => /\/livewire[^/]*\/update/.test(url.pathname);

const typeBurst = async (page, name, value) => {
    await field(page, name).locator('[data-qr-part="scanner.input"]').focus();
    await wedge(page, value);
};

const axe = (page) => axeViolations(page);

// The queue UI fades in over 150 ms. Axe reads contrast mid-animation and
// fails a half-transparent control. Wait until the new element is opaque.
const waitForFade = async (...locators) => {
    for (const locator of locators) {
        await expect(locator).toBeVisible();
        await expect(locator).toHaveCSS('opacity', '1');
    }
};

const shot = async (page, theme, name) => {
    if (!shotsDir) return;

    mkdirSync(shotsDir, { recursive: true });
    await page.waitForTimeout(300); // let the 150 ms fade-in finish
    await page.locator('.fi-main').screenshot({ path: `${shotsDir}/${theme}-${name}.png` });
};

const open = async (page) => {
    await page.goto('/workbench/offline-queue-smoke');
    await page.waitForLoadState('networkidle');
    await page.evaluate(() => {
        Object.keys(localStorage)
            .filter((key) => key.startsWith('fqc:queue:'))
            .forEach((key) => localStorage.removeItem(key));
    });
    await page.reload();
    await page.waitForLoadState('networkidle');
};

for (const theme of ['light', 'dark']) {
    test.describe(`queue states (${theme})`, () => {
        test.beforeEach(async ({ page }) => {
            await page.addInitScript((mode) => localStorage.setItem('filament:theme:mode', mode), theme);
            await page.emulateMedia({ colorScheme: theme });
        });

        test('held, sending, sent, failed (retry and discard), paused and the submit guard', async ({
            page,
            context,
        }) => {
            await open(page);

            // Offline: held scans, and a single field says what it holds.
            await context.setOffline(true);
            await typeBurst(page, 'queued', 'Q-1');
            await typeBurst(page, 'queued', 'BAD-2');
            await typeBurst(page, 'queued', 'Q-3');
            await typeBurst(page, 'single', 'ONE-1');

            await expect(part(page, 'queued', 'queue.headline')).toHaveText('Offline. Scans are saved and sent later.');
            await expect(part(page, 'queued', 'queue.badge')).toHaveText('3');
            await expect(part(page, 'single', 'queue.headline')).toHaveText('Held, will send automatically');
            await expect(part(page, 'queued', 'offline.banner')).toBeHidden();
            await expect(field(page, 'queued')).toHaveAttribute('data-qr-queue-pending', 'true');
            await shot(page, theme, '1-held-offline');
            await waitForFade(part(page, 'queued', 'queue.status'), part(page, 'single', 'queue.status'));
            expect(await axe(page)).toEqual([]);

            // The submit guard stops both native submits and guarded wire:click actions while scans wait.
            await page.getByRole('button', { name: 'Publish' }).click();
            await expect(part(page, 'queued', 'queue.submit-notice')).toContainText(
                'Scans are still waiting to be sent (4)',
            );
            await expect(page.getByTestId('saves')).toHaveText('0');

            await page.getByRole('button', { name: 'Save' }).click();
            await expect(part(page, 'queued', 'queue.submit-notice')).toContainText(
                'Scans are still waiting to be sent (4)',
            );
            await expect(page.getByTestId('saves')).toHaveText('0');
            await shot(page, theme, '2-submit-blocked');
            await waitForFade(part(page, 'queued', 'queue.submit-notice'), part(page, 'single', 'queue.submit-notice'));
            expect(await axe(page)).toEqual([]);

            // Back online, with a slow server: progress while sending.
            await context.setOffline(false);
            let slow = true;
            await page.route(livewireUpdate, async (route) => {
                if (slow) await new Promise((resolve) => setTimeout(resolve, 900));
                await route.continue();
            });
            await page.evaluate(() => window.dispatchEvent(new Event('online')));
            await expect(part(page, 'queued', 'queue.headline')).toHaveText(/Sending \d of 3/);
            await shot(page, theme, '3-sending');
            slow = false;

            // Done: the rejected scan is on the failed list; the others were applied once.
            // (Each field has its own queue, so the two fields may interleave.)
            await expect
                .poll(async () => JSON.parse(await page.getByTestId('applied').textContent()).sort(), {
                    timeout: 20000,
                })
                .toEqual(['ONE-1', 'Q-1', 'Q-3']);
            const failed = part(page, 'queued', 'queue.failed');
            const toggle = part(page, 'queued', 'queue.failed-toggle');
            await expect(part(page, 'queued', 'queue.headline')).toHaveText('Sent');
            await expect(part(page, 'queued', 'queue.badge')).toHaveText('2');
            await expect(toggle).toHaveAttribute('aria-expanded', 'false');
            await expect(failed).toBeHidden();
            await shot(page, theme, '4a-sent-failed-collapsed');
            await waitForFade(part(page, 'queued', 'queue.status'), toggle);
            expect(await axe(page)).toEqual([]);

            // The failed list opens from the toggle, by keyboard too.
            await toggle.focus();
            await page.keyboard.press('Enter');
            await expect(toggle).toHaveAttribute('aria-expanded', 'true');
            await expect(failed).toContainText('BAD-2');
            await expect(failed).toContainText('Bad label');
            await shot(page, theme, '4-sent-with-failed');
            await waitForFade(failed);
            expect(await axe(page)).toEqual([]);

            // Keyboard: Retry is a button; a retried scan that is refused again lands back on the list.
            await failed.getByRole('button', { name: 'Retry scan BAD-2' }).focus();
            await page.keyboard.press('Enter');
            await expect(failed.locator('[data-qr-part="queue.failed-item"]')).toHaveCount(1);
            await expect(failed).toContainText('BAD-2');

            // Discard clears it and keeps focus in the field.
            await failed.getByRole('button', { name: 'Discard scan BAD-2' }).press('Enter');
            await expect(failed).toBeHidden();
            await expect(toggle).toBeHidden();
            await expect(page.locator(':focus')).toBeVisible();

            // The save and guarded wire:click action both go through once nothing is held.
            await page.getByRole('button', { name: 'Save' }).click();
            await expect(page.getByTestId('saves')).toHaveText('1');
            await page.getByRole('button', { name: 'Publish' }).click();
            await expect(page.getByTestId('saves')).toHaveText('2');
        });

        test('pauses with a reload prompt when the session expired, and keeps the scans', async ({ page, context }) => {
            await open(page);
            await context.setOffline(true);
            await typeBurst(page, 'queued', 'S-1');

            // Route the 419 before the page comes back online, or a replay can
            // leave before the handler is in place and the pause never appears.
            page.on('dialog', (dialog) => dialog.dismiss());
            await page.route(livewireUpdate, (route) => route.fulfill({ status: 419, body: 'CSRF token mismatch' }));
            await context.setOffline(false);
            await page.evaluate(() => window.dispatchEvent(new Event('online')));

            const status = part(page, 'queued', 'queue.status');
            await expect(status).toContainText('Session expired');
            await expect(status.getByRole('button', { name: 'Reload page' })).toBeVisible();
            await shot(page, theme, '5-paused-session-expired');
            await waitForFade(status);
            expect(await axe(page)).toEqual([]);

            // The scans were kept: after a reload (new session) the page sends them.
            await page.unroute(livewireUpdate);
            await page.reload();
            await expect(page.getByTestId('applied')).toHaveText('["S-1"]', { timeout: 20000 });
        });
    });
}

test('held scans survive a reload while requests fail, then apply once each, in order', async ({ page, context }) => {
    await open(page);
    await page.evaluate(() => {
        window.replayed = [];
        window.addEventListener('qr-scan-replayed', (event) =>
            window.replayed.push([event.detail.value, event.detail.passes]),
        );
    });

    await context.setOffline(true);
    await typeBurst(page, 'queued', 'R-1');
    await typeBurst(page, 'queued', 'BAD-2');
    await typeBurst(page, 'queued', 'R-3');
    await expect(part(page, 'queued', 'queue.headline')).toHaveText('Offline. Scans are saved and sent later.');
    await expect(part(page, 'queued', 'queue.badge')).toHaveText('3');

    // Fail requests before the page comes back online, or a replay can apply
    // a scan before the reload and the badge will no longer be 3.
    await page.route(livewireUpdate, (route) => route.abort('internetdisconnected'));
    await context.setOffline(false);
    await page.reload();
    await page.waitForLoadState('domcontentloaded');
    await expect(part(page, 'queued', 'queue.badge')).toHaveText('3');
    await page.evaluate(() => {
        window.replayed = [];
        window.addEventListener('qr-scan-replayed', (event) =>
            window.replayed.push([event.detail.value, event.detail.passes]),
        );
    });
    await page.unroute(livewireUpdate);
    await page.evaluate(() => window.dispatchEvent(new Event('online')));

    await expect(page.getByTestId('applied')).toHaveText('["R-1","R-3"]', { timeout: 20000 });
    expect(await page.evaluate(() => window.replayed)).toEqual([
        ['R-1', true],
        ['BAD-2', false],
        ['R-3', true],
    ]);
});
