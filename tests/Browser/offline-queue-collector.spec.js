import { mkdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { installFakeCamera } from './fake-camera.js';
import { axeViolations } from './helpers.js';

// FQC_SCREENSHOTS=/some/dir saves a picture of every state, light and dark.
const shotsDir = process.env.FQC_SCREENSHOTS;
const blankCamera =
    '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10" fill="#fff"/></svg>';

const collector = (page, index) => page.locator('.fi-qr-collector').nth(index);
const part = (scope, key) => scope.locator(`[data-qr-part="${key}"]`);
const livewireUpdate = (url) => /\/livewire[^/]*\/update/.test(url.pathname);

// Camera frames and gun bursts both end in handleDetectedCode(); call it directly.
// Wait out the collector's pause between scans (delayBetweenScans) first, as an operator would.
const scan = async (page, selector, index, code) => {
    const args = [selector, index, code];
    await page.waitForFunction(
        ([sel, i]) => window.Alpine.$data(document.querySelectorAll(sel)[i]).isProcessing === false,
        args,
    );
    await page.evaluate(
        ([sel, i, value]) =>
            window.Alpine.$data(document.querySelectorAll(sel)[i]).handleDetectedCode(value, 'hardware'),
        args,
    );
};
const scanField = (page, index, code) => scan(page, '.fi-qr-collector', index, code);
const scanModal = (page, code) => scan(page, '[data-qr-part="collector.modal"]', 0, code);

const axe = (page, include = '.fi-main') => axeViolations(page, include);

// The queue UI fades in over 150 ms; axe reads contrast mid-animation otherwise.
const waitForFade = async (...locators) => {
    for (const locator of locators) {
        await expect(locator.first()).toBeVisible();
        await expect(locator.first()).toHaveCSS('opacity', '1');
    }
};

const shot = async (locator, theme, name) => {
    if (!shotsDir) return;

    mkdirSync(shotsDir, { recursive: true });
    // The workbench has no Tailwind build, so the idle viewfinder fills the page; keep it out of the picture.
    await locator.page().addStyleTag({
        content:
            '.fi-qr-collector [data-qr-part="collector.camera"], [data-qr-part="collector.modal"] .filament-qr-viewfinder { display: none !important; }',
    });
    await locator.page().waitForTimeout(300);
    await locator.screenshot({ path: `${shotsDir}/${theme}-${name}.png` });
};

const open = async (page) => {
    await page.goto('/workbench/offline-collector-smoke');
    await page.waitForLoadState('networkidle');
    await page.evaluate(() => {
        Object.keys(localStorage)
            .filter((key) => key.startsWith('fqc:queue:'))
            .forEach((key) => localStorage.removeItem(key));
    });
    await page.reload();
    await page.waitForLoadState('networkidle');
};

const json = async (page, id) => JSON.parse(await page.getByTestId(id).textContent());
// Asked from the server: with the action modal open, Filament re-renders only the modal.
const notified = (page) =>
    page.evaluate(() => window.Alpine.$data(document.querySelector('.fi-qr-collector')).$wire.notifiedCodes());

for (const theme of ['light', 'dark']) {
    test.describe(`collector queue (${theme})`, () => {
        test.beforeEach(async ({ page }) => {
            await page.addInitScript((mode) => localStorage.setItem('filament:theme:mode', mode), theme);
            await page.emulateMedia({ colorScheme: theme });
        });

        test('held rows with quantities, submit guard, sending, then the list, the hook and the failed list', async ({
            page,
            context,
        }) => {
            await open(page);
            const codes = collector(page, 0);
            const stock = collector(page, 1);

            await context.setOffline(true);
            await scanField(page, 0, 'A-1');
            await scanField(page, 0, 'BAD-2');
            await scanField(page, 0, 'A-3');
            // A code already waiting is a duplicate straight away.
            await scanField(page, 0, 'A-1');
            for (const code of ['S-1', 'S-1', 'S-1', 'S-2']) await scanField(page, 1, code);

            await expect(part(codes, 'queue.headline')).toHaveText('Offline. Scans are saved and sent later.');
            await expect(part(codes, 'queue.badge')).toHaveText('3');
            await expect(part(codes, 'collector.pending-item')).toHaveText([/A-3/, /BAD-2/, /A-1/]);
            await expect(part(codes, 'scanner.reasons')).toContainText('Duplicate codes are not allowed.');
            await expect(part(stock, 'collector.pending-item')).toHaveText([/S-2\s*×1/, /S-1\s*×3/]);
            await expect(codes).toHaveAttribute('data-qr-queue-pending', 'true');
            await expect(part(codes, 'offline.banner')).toBeHidden();
            await shot(page.locator('.fi-main'), theme, '1-held-offline');
            await waitForFade(part(codes, 'queue.status'), part(codes, 'collector.pending-item'));
            expect(await axe(page)).toEqual([]);

            await page.getByRole('button', { name: 'Save', exact: true }).click();
            await expect(part(codes, 'queue.submit-notice')).toContainText('Scans are still waiting to be sent (7)');
            await expect(page.getByTestId('saves')).toHaveText('0');
            await shot(page.locator('.fi-main'), theme, '2-submit-blocked');
            await waitForFade(part(codes, 'queue.submit-notice'));
            expect(await axe(page)).toEqual([]);

            let slow = true;
            await page.route(livewireUpdate, async (route) => {
                if (slow) await new Promise((resolve) => setTimeout(resolve, 700));
                await route.continue();
            });
            await context.setOffline(false);
            await page.evaluate(() => window.dispatchEvent(new Event('online')));
            await expect(part(codes, 'queue.headline')).toHaveText(/Sending \d of 3/);
            await shot(codes, theme, '3-sending');
            slow = false;

            await expect.poll(() => json(page, 'codes'), { timeout: 20000 }).toEqual(['A-3', 'A-1']);
            await expect
                .poll(() => json(page, 'stock'), { timeout: 20000 })
                .toEqual([
                    { code: 'S-2', qty: 1 },
                    { code: 'S-1', qty: 3 },
                ]);
            expect((await notified(page)).sort()).toEqual(['A-1', 'A-3', 'S-1', 'S-1', 'S-1', 'S-2']);
            await expect(part(codes, 'collector.pending-item')).toHaveCount(0);
            await expect(part(codes, 'queue.headline')).toHaveText('Sent');

            const toggle = part(codes, 'queue.failed-toggle');
            await toggle.click();
            const failed = part(codes, 'queue.failed');
            await expect(failed).toContainText('BAD-2');
            await expect(failed).toContainText('format is invalid');
            await shot(page.locator('.fi-main'), theme, '4-sent-with-failed');
            await waitForFade(failed);
            expect(await axe(page)).toEqual([]);

            await failed.getByRole('button', { name: 'Discard scan BAD-2' }).click();
            await expect(toggle).toBeHidden();
            await page.getByRole('button', { name: 'Save', exact: true }).click();
            await expect(page.getByTestId('saves')).toHaveText('1');
        });

        test('collect action: held rows in the modal, Done waits for them, then they replay', async ({
            page,
            context,
        }) => {
            await page.addInitScript(installFakeCamera, { svg: blankCamera });
            await page.setViewportSize({ width: 1100, height: 1400 });
            await open(page);
            await page.getByRole('button', { name: /batch scan/i }).click();
            const modal = page
                .locator('.fi-modal-window')
                .filter({ has: page.locator('[data-qr-part="collector.modal"]') });
            await expect(modal).toBeVisible();

            await context.setOffline(true);
            await scanModal(page, 'M-1');
            await scanModal(page, 'M-2');
            await expect(part(modal, 'collector.pending-item')).toHaveText([/M-2/, /M-1/]);
            await expect(part(modal, 'queue.badge')).toHaveText('2');

            await modal.getByRole('button', { name: 'Done' }).click();
            await expect(part(modal, 'queue.submit-notice')).toContainText('Keep this open until they are sent');
            await page.keyboard.press('Escape');
            await expect(modal).toBeVisible();
            await shot(part(modal, 'collector.modal'), theme, '5-action-close-blocked');
            await waitForFade(part(modal, 'queue.submit-notice'), part(modal, 'collector.pending-item'));
            expect(await axe(page, '.fi-modal-window')).toEqual([]);

            await context.setOffline(false);
            await page.evaluate(() => window.dispatchEvent(new Event('online')));
            await expect.poll(() => notified(page), { timeout: 20000 }).toEqual(['M-1', 'M-2']);
            await expect(part(modal, 'collector.pending-item')).toHaveCount(0);
            await expect(modal).toContainText('M-1');
            await expect(part(modal, 'queue.submit-notice')).toBeHidden();
            await shot(part(modal, 'collector.modal'), theme, '6-action-sent');

            await modal.getByRole('button', { name: 'Done' }).click();
            await expect(modal).toBeHidden();
        });
    });
}

test('a hook call whose response was lost is sent again under the same id and handled once', async ({ page }) => {
    await open(page);
    let dropped = false;
    const ids = [];

    await page.route(livewireUpdate, async (route) => {
        const body = route.request().postData() ?? '';
        const id = body.match(/"handleCollectorScan","params":\["L-1","([0-9a-f-]{36})"/)?.[1];

        if (id) ids.push(id);

        if (id && !dropped) {
            dropped = true;
            await route.fetch(); // the server handles it ...
            await route.abort('internetdisconnected'); // ... and the answer never arrives

            return;
        }

        await route.continue();
    });

    await scanField(page, 0, 'L-1');
    await expect(part(collector(page, 0), 'queue.badge')).toHaveText('1');
    await page.evaluate(() => window.dispatchEvent(new Event('online')));

    await expect.poll(() => json(page, 'codes'), { timeout: 20000 }).toEqual(['L-1']);
    expect(await notified(page)).toEqual(['L-1']);
    expect(ids.length).toBeGreaterThanOrEqual(2);
    expect(new Set(ids).size).toBe(1);
});
