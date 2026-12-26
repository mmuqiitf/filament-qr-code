import { expect, test } from '@playwright/test';
import { axeViolations } from './helpers.js';

const sequence = (page, index = 0) => page.locator('[data-qr-sequence]').nth(index);
const part = (scope, key) => scope.locator(`[data-qr-part="${key}"]`);
const livewireUpdate = (url) => /\/livewire[^/]*\/update/.test(url.pathname);

const waitForFade = async (...locators) => {
    for (const locator of locators) {
        await expect(locator.first()).toBeVisible();
        await expect(locator.first()).toHaveCSS('opacity', '1');
    }
};

const open = async (page) => {
    await page.goto('/workbench/offline-sequence-smoke');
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
    test.describe(`sequence offline queue (${theme})`, () => {
        test.beforeEach(async ({ page }) => {
            await page.addInitScript((mode) => localStorage.setItem('filament:theme:mode', mode), theme);
            await page.emulateMedia({ colorScheme: theme });
        });

        test('queues linear steps offline, blocks non-linear sequences, halts on failure with retry/skip/discard, and completes once', async ({
            page,
            context,
        }) => {
            await open(page);
            const linear = sequence(page, 0);
            const nonlinear = sequence(page, 1);

            await page.evaluate(() => {
                window.__seqCompleted = [];
                window.addEventListener('qr-sequence-completed', (event) => window.__seqCompleted.push(event.detail));
            });

            // Offline: non-linear sequence blocks, linear sequence queues step scans.
            await context.setOffline(true);
            await expect(part(nonlinear, 'offline.banner')).toBeVisible();
            await nonlinear.evaluate((el) => el.qrScanSequence.feed('PO-1', 'hardware'));
            await expect(part(nonlinear, 'sequence.status')).toContainText(
                'Scanning is blocked while this page is offline.',
            );

            await linear.evaluate((el) => el.qrScanSequence.feed('PO-10', 'hardware'));
            await linear.evaluate((el) => el.qrScanSequence.feed('BAD-SKU', 'hardware'));
            await linear.evaluate((el) => el.qrScanSequence.feed('SN-10', 'hardware'));

            await expect(linear).toHaveAttribute('data-qr-queue-pending', 'true');
            await expect(part(linear, 'queue.headline')).toHaveText('Offline. Scans are saved and sent later.');
            await expect(part(linear, 'queue.badge')).toHaveText('3');
            await expect(part(linear, 'sequence.step-pending')).toHaveCount(3);
            await expect(part(linear, 'offline.banner')).toBeHidden();
            await expect(page.getByTestId('submissions')).toHaveText('0');
            expect(await page.evaluate(() => window.__seqCompleted)).toEqual([]);

            await waitForFade(part(linear, 'queue.status'), part(linear, 'sequence.step-pending'));
            expect(await axeViolations(page, '.fi-main')).toEqual([]);

            // Submit guard blocks form save while steps wait.
            await page.getByRole('button', { name: 'Save', exact: true }).click();
            await expect(part(linear, 'queue.submit-notice')).toContainText('Scans are still waiting to be sent (3)');
            await expect(page.getByTestId('saves')).toHaveText('0');
            await waitForFade(part(linear, 'queue.submit-notice'));
            expect(await axeViolations(page, '.fi-main')).toEqual([]);

            // Back online: PO-10 succeeds, BAD-SKU halts queue with SN-10 still pending behind it.
            await context.setOffline(false);
            await page.evaluate(() => window.dispatchEvent(new Event('online')));

            // Halted step shows the editable replacement input instead of the Waiting-to-send badge.
            await expect(part(linear, 'sequence.step-halted')).toBeVisible({ timeout: 15_000 });
            await expect(part(linear, 'sequence.step-halted')).toContainText('BAD-SKU');
            await expect(linear.locator('input[data-qr-step="sku"]')).toBeVisible();
            await expect(
                part(linear, 'sequence.step').nth(1).locator('[data-qr-part="sequence.step-pending"]'),
            ).toHaveCount(0);
            await expect(part(linear, 'queue.headline')).toHaveText('Paused on SKU. Retry, skip, or discard.');
            await expect(part(linear, 'queue.badge')).toHaveText('2');
            await expect(page.getByTestId('submissions')).toHaveText('0');
            expect(await page.evaluate(() => window.__seqCompleted)).toEqual([]);
            await waitForFade(part(linear, 'queue.status'), part(linear, 'sequence.step-halted'));
            expect(await axeViolations(page, '.fi-main')).toEqual([]);

            // Typing a valid replacement directly into the halted input and pressing Enter works cleanly without hitting the submit guard.
            const skuHaltedInput = linear.locator('input[data-qr-step="sku"]');
            await skuHaltedInput.fill('SKU-99');
            await skuHaltedInput.press('Enter');
            await expect(part(linear, 'sequence.step-halted')).toBeHidden({ timeout: 15_000 });
            await expect(page.getByTestId('submissions')).toHaveText('1', { timeout: 15_000 });
        });

        test('halted Retry stays paused and Skip/Discard resume or drop the batch cleanly', async ({
            page,
            context,
        }) => {
            await open(page);
            const linear = sequence(page, 0);

            await page.evaluate(() => {
                window.__seqCompleted = [];
                window.addEventListener('qr-sequence-completed', (event) => window.__seqCompleted.push(event.detail));
            });

            // Focusing the first step input moves focus across pending steps without falling to <body>.
            await context.setOffline(true);
            await linear.locator('input[data-qr-step="po"]').click();
            await page.keyboard.type('PO-10');
            await page.keyboard.press('Enter');
            await expect(linear.locator('input[data-qr-step="sku"]')).toBeFocused();
            await page.keyboard.type('BAD-SKU');
            await page.keyboard.press('Enter');
            await expect(linear.locator('input[data-qr-step="serial"]')).toBeFocused();
            await page.keyboard.type('SN-10');
            await page.keyboard.press('Enter');
            await expect(linear).toBeFocused();

            await context.setOffline(false);
            await page.evaluate(() => window.dispatchEvent(new Event('online')));
            await expect(part(linear, 'sequence.step-halted')).toBeVisible({ timeout: 15_000 });

            // Retry with the same still-bad code stays halted.
            await linear.getByRole('button', { name: 'Retry scan BAD-SKU' }).click();
            await expect(part(linear, 'sequence.step-halted')).toContainText('BAD-SKU');
            await expect(page.getByTestId('submissions')).toHaveText('0');

            // Skip removes BAD-SKU, drains SN-10, and focuses empty SKU step without completing yet.
            await linear.getByRole('button', { name: 'Skip scan BAD-SKU' }).click();
            await expect(part(linear, 'sequence.step-halted')).toBeHidden({ timeout: 15_000 });
            await expect(linear.locator('input[data-qr-step="sku"]')).toBeFocused();
            await expect
                .poll(async () => JSON.parse(await page.getByTestId('receipt').textContent()))
                .toEqual({
                    po: 'PO-10',
                    serial: 'SN-10',
                });
            await expect(page.getByTestId('submissions')).toHaveText('0');

            // Scanning valid SKU-10 now completes the sequence and calls autoSubmit() once!
            await linear.evaluate((el) => el.qrScanSequence.feed('SKU-10', 'hardware'));
            await expect(page.getByTestId('submissions')).toHaveText('1', { timeout: 15_000 });
            await expect
                .poll(async () => JSON.parse(await page.getByTestId('completed').textContent()))
                .toEqual([{ po: 'PO-10', sku: 'SKU-10', serial: 'SN-10' }]);
            expect(await page.evaluate(() => window.__seqCompleted)).toEqual([
                { results: { po: 'PO-10', sku: 'SKU-10', serial: 'SN-10' }, submitted: true },
            ]);

            // Save works cleanly once nothing is queued.
            await page.getByRole('button', { name: 'Save', exact: true }).click();
            await expect(page.getByTestId('saves')).toHaveText('1');
        });

        test('discard drops the halted batch and 419 pauses while preserving queued steps', async ({
            page,
            context,
        }) => {
            await open(page);
            const linear = sequence(page, 0);

            await context.setOffline(true);
            await linear.evaluate((el) => el.qrScanSequence.feed('PO-1', 'hardware'));
            await linear.evaluate((el) => el.qrScanSequence.feed('BAD-2', 'hardware'));
            await linear.evaluate((el) => el.qrScanSequence.feed('SN-2', 'hardware'));

            // Session expired (419) pauses replay without losing held scans.
            page.on('dialog', (dialog) => dialog.dismiss());
            let reject419 = true;
            await page.route(livewireUpdate, (route) => {
                if (reject419) {
                    return route.fulfill({ status: 419, body: 'CSRF token mismatch' });
                }

                return route.continue();
            });

            await context.setOffline(false);
            await page.evaluate(() => window.dispatchEvent(new Event('online')));

            await expect(part(linear, 'queue.status')).toContainText('Session expired');
            await expect(part(linear, 'queue.badge')).toHaveText('3');
            await expect(part(linear, 'queue.status').getByRole('button', { name: 'Reload page' })).toBeVisible();

            // Clear 419 block and resume: PO-1 applies, BAD-2 halts with SN-2 behind it.
            reject419 = false;
            await page.evaluate(() => window.Alpine.$data(document.querySelector('[data-qr-sequence]')).resumeQueue());
            await expect(part(linear, 'sequence.step-halted')).toBeVisible({ timeout: 15_000 });
            await expect(part(linear, 'queue.badge')).toHaveText('2');

            // Discard removes both BAD-2 and SN-2 and releases the submit guard.
            await linear.getByRole('button', { name: 'Discard scan BAD-2' }).click();
            await expect(part(linear, 'sequence.step-halted')).toBeHidden();
            await expect(part(linear, 'queue.badge')).toBeHidden();
            await expect(linear).not.toHaveAttribute('data-qr-queue-pending', 'true');
            await expect
                .poll(async () => JSON.parse(await page.getByTestId('receipt').textContent()))
                .toEqual({ po: 'PO-1' });
        });

        test('queues counted repeat(n) with finishWith offline, removes pending items, and halts/skips cleanly', async ({
            page,
            context,
        }) => {
            await open(page);
            const repeat = sequence(page, 2);
            const serialsStep = part(repeat, 'sequence.step').nth(1);

            await page.evaluate(() => {
                window.__repeatCompleted = [];
                window.addEventListener('qr-sequence-completed', (event) =>
                    window.__repeatCompleted.push(event.detail),
                );
            });

            await context.setOffline(true);
            await repeat.evaluate((el) => el.qrScanSequence.feed('PO-5', 'hardware'));
            await repeat.evaluate((el) => el.qrScanSequence.feed('SN-1', 'hardware'));
            await expect(serialsStep).toContainText('1 / 2');

            await repeat.evaluate((el) => el.qrScanSequence.feed('SN-DROP', 'hardware'));
            await expect(serialsStep).toContainText('2 / 2');
            await expect(part(repeat, 'sequence.step-pending')).toHaveCount(3);

            // Remove pending SN-DROP before going online and scan replacement SN-2 + DONE + BOX-5.
            await repeat.getByRole('button', { name: 'Remove SN-DROP' }).click();
            await expect(serialsStep).toContainText('1 / 2');
            await repeat.evaluate((el) => el.qrScanSequence.feed('SN-2', 'hardware'));
            await expect(serialsStep).toContainText('2 / 2');
            await repeat.evaluate((el) => el.qrScanSequence.feed('DONE', 'hardware'));
            await repeat.evaluate((el) => el.qrScanSequence.feed('BOX-5', 'hardware'));

            await expect(part(repeat, 'queue.badge')).toHaveText('5');
            await expect(part(repeat, 'sequence.step-pending')).toHaveCount(5);
            await waitForFade(part(repeat, 'queue.status'), part(repeat, 'sequence.step-pending'));
            expect(await axeViolations(page, '.fi-main')).toEqual([]);

            await context.setOffline(false);
            await page.evaluate(() => window.dispatchEvent(new Event('online')));

            await expect(page.getByTestId('repeat-submissions')).toHaveText('1', { timeout: 15_000 });
            await expect(part(repeat, 'queue.headline')).toHaveText('All sent');
            await expect(part(repeat, 'queue.badge')).toHaveText('5');
            await expect(repeat).not.toHaveAttribute('data-qr-queue-pending', 'true');
            await expect(part(repeat, 'sequence.step-pending')).toHaveCount(0);
            await expect
                .poll(async () => JSON.parse(await page.getByTestId('repeat-completed').textContent()))
                .toEqual([{ po: 'PO-5', serials: ['SN-1', 'SN-2'], box: 'BOX-5' }]);
            expect(await page.evaluate(() => window.__repeatCompleted)).toHaveLength(1);

            // Reload and test halt + skip inside repeat(n) followed by Done button completion.
            await open(page);
            const repeatHalt = sequence(page, 2);
            const haltSerialsStep = part(repeatHalt, 'sequence.step').nth(1);

            await context.setOffline(true);
            await repeatHalt.evaluate((el) => el.qrScanSequence.feed('PO-6', 'hardware'));
            await repeatHalt.evaluate((el) => el.qrScanSequence.feed('SN-10', 'hardware'));
            await repeatHalt.evaluate((el) => el.qrScanSequence.feed('BAD-SN', 'hardware'));

            await context.setOffline(false);
            await page.evaluate(() => window.dispatchEvent(new Event('online')));

            await expect(part(repeatHalt, 'sequence.step-halted')).toBeVisible({ timeout: 15_000 });
            await expect(part(repeatHalt, 'sequence.step-halted')).toContainText('BAD-SN');
            await expect(haltSerialsStep).toContainText('1 / 2');
            await waitForFade(part(repeatHalt, 'queue.status'), part(repeatHalt, 'sequence.step-halted'));
            expect(await axeViolations(page, '.fi-main')).toEqual([]);

            await repeatHalt.getByRole('button', { name: 'Skip scan BAD-SN' }).click();
            await expect(part(repeatHalt, 'sequence.step-halted')).toBeHidden({ timeout: 15_000 });
            await expect(haltSerialsStep).toContainText('1 / 2');

            // Complete remaining serial, click Done, and scan box online.
            await repeatHalt.evaluate((el) => el.qrScanSequence.feed('SN-11', 'hardware'));
            await expect(haltSerialsStep).toContainText('2 / 2');
            await haltSerialsStep.getByRole('button', { name: 'Done', exact: true }).click();
            await expect(haltSerialsStep.getByRole('button', { name: 'Done', exact: true })).toBeHidden();
            await repeatHalt.evaluate((el) => el.qrScanSequence.feed('BOX-6', 'hardware'));

            await expect(page.getByTestId('repeat-submissions')).toHaveText('1', { timeout: 15_000 });
            await expect
                .poll(async () => JSON.parse(await page.getByTestId('repeat-receipt').textContent()))
                .toEqual({
                    po: 'PO-6',
                    serials: ['SN-10', 'SN-11'],
                    box: 'BOX-6',
                });
        });

        test('queues static optional() skip and open-ended repeat() with Done offline', async ({ page, context }) => {
            await open(page);
            const optionalOpen = sequence(page, 3);
            const serialsStep = part(optionalOpen, 'sequence.step').nth(2);

            await page.evaluate(() => {
                window.__optionalOpenCompleted = [];
                window.addEventListener('qr-sequence-completed', (event) =>
                    window.__optionalOpenCompleted.push(event.detail),
                );
            });

            await context.setOffline(true);
            await optionalOpen.evaluate((el) => el.qrScanSequence.feed('PO-7', 'hardware'));
            await optionalOpen.getByRole('button', { name: 'Skip Lot', exact: true }).click();
            await optionalOpen.evaluate((el) => el.qrScanSequence.feed('SN-1', 'hardware'));
            await optionalOpen.evaluate((el) => el.qrScanSequence.feed('SN-2', 'hardware'));
            await expect(serialsStep).toContainText('2');
            await expect(part(optionalOpen, 'sequence.step-pending')).toHaveCount(3);
            await waitForFade(part(optionalOpen, 'queue.status'), part(optionalOpen, 'sequence.step-pending'));
            expect(await axeViolations(page, '.fi-main')).toEqual([]);

            await serialsStep.getByRole('button', { name: 'Done', exact: true }).click();
            await expect(part(optionalOpen, 'queue.badge')).toHaveText('4');

            await context.setOffline(false);
            await page.evaluate(() => window.dispatchEvent(new Event('online')));

            await expect(page.getByTestId('optional-open-submissions')).toHaveText('1', { timeout: 15_000 });
            await expect
                .poll(async () => JSON.parse(await page.getByTestId('optional-open-completed').textContent()))
                .toEqual([{ po: 'PO-7', serials: ['SN-1', 'SN-2'] }]);
            expect(await page.evaluate(() => window.__optionalOpenCompleted)).toHaveLength(1);
        });
    });
}
