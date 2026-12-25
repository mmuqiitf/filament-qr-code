import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { installFakeCamera } from './fake-camera.js';
import { field, wedge } from './helpers.js';

const svg = readFileSync(new URL('./fixtures/camera-qr.svg', import.meta.url), 'utf8');

test('a single scanner field announces an accepted wedge scan', async ({ page }) => {
    await page.goto('/workbench/scan-smoke');
    const wrapper = field(page, 'wedge');
    const announcer = wrapper.locator('[data-qr-part="announcer"]');
    await expect(announcer).toHaveAttribute('aria-live', 'polite');
    await expect(announcer).toHaveAttribute('role', 'status');

    await wrapper.locator('[data-qr-part="scanner.input"]').focus();
    await wedge(page, 'WEDGE-0003');

    await expect(announcer).toHaveText('Added WEDGE-0003 to Wedge');
});

test('a single scanner field announces a rejected scan with the rejection message', async ({ page }) => {
    await page.goto('/workbench/scan-smoke');
    const wrapper = field(page, 'wedge');
    const announcer = wrapper.locator('[data-qr-part="announcer"]');

    await wrapper.locator('[data-qr-part="scanner.input"]').focus();
    await wedge(page, 'NOPE-2');

    // The validation message from the server (starts_with:WEDGE-), not a generic one.
    await expect(announcer).toHaveText(/^Rejected: .*WEDGE-/);
    await expect(page.getByTestId('state')).not.toContainText('NOPE-2');
});

test('a single scanner field announces a camera scan', async ({ page }) => {
    await page.addInitScript(installFakeCamera, { svg });
    await page.goto('/workbench/scan-smoke');
    const wrapper = field(page, 'camera');

    await wrapper.locator('[data-qr-part="scanner.camera-button"]').click();

    await expect(wrapper.locator('[data-qr-part="announcer"]')).toHaveText('Added CAM-SMOKE-42 to Camera', {
        timeout: 15_000,
    });
});

test('a rejectWhen scan is announced as rejected only, never as added first', async ({ page }) => {
    await page.goto('/workbench/announce-smoke');
    const wrapper = field(page, 'guarded');
    const announcer = wrapper.locator('[data-qr-part="announcer"]');
    await announcer.evaluate((element) => {
        window.__guardedAnnouncements = [];
        new MutationObserver(() => window.__guardedAnnouncements.push(element.textContent.trim())).observe(element, {
            childList: true,
            characterData: true,
            subtree: true,
        });
    });

    await wrapper.locator('[data-qr-part="scanner.input"]').focus();
    await wedge(page, 'BAD-9');

    await expect(announcer).toHaveText('Rejected: Reserved prefix');
    const seen = await page.evaluate(() => window.__guardedAnnouncements.filter(Boolean));
    expect(seen.some((text) => text.startsWith('Added'))).toBe(false);

    await wedge(page, 'GOOD-9');
    await expect(announcer).toHaveText('Added GOOD-9 to Guarded');
});

test('announceUsing replaces the text of accepted scans and falls back on null', async ({ page }) => {
    await page.goto('/workbench/announce-smoke');
    const wrapper = field(page, 'custom');
    const announcer = wrapper.locator('[data-qr-part="announcer"]');

    await wrapper.locator('[data-qr-part="scanner.input"]').focus();
    await wedge(page, 'OK-1');
    await expect(announcer).toHaveText('Checked in OK-1 at Custom');

    await wrapper.locator('[data-qr-part="scanner.input"]').focus();
    await wedge(page, 'NO-1');
    await expect(announcer).toHaveText(/^Rejected: .*OK-/);
});

test('announcements(false) leaves the live region empty', async ({ page }) => {
    await page.goto('/workbench/announce-smoke');
    const wrapper = field(page, 'quiet');

    await wrapper.locator('[data-qr-part="scanner.input"]').focus();
    await wedge(page, 'QUIET-1');

    await expect(page.getByTestId('state')).toContainText('QUIET-1');
    await expect(wrapper.locator('[data-qr-part="announcer"]')).toHaveText('');
});

test('rapid collector scans are coalesced so only the latest is read', async ({ page }) => {
    await page.goto('/workbench/rapid-collector-smoke');
    const wrapper = page.locator('[x-data^="qrCollector"]');
    const announcer = wrapper.locator('[data-qr-part="announcer"]');
    // Wait for Alpine to boot the collector, or the first wedge scan has no listener yet.
    await page.waitForFunction(() => document.querySelector('[x-data^="qrCollector"]')?._x_dataStack !== undefined);

    await announcer.evaluate((element) => {
        window.__announced = [];
        new MutationObserver(() => {
            if (element.textContent) window.__announced.push(element.textContent);
        }).observe(element, { childList: true, characterData: true, subtree: true });
    });

    for (const code of ['RAPID-1', 'RAPID-2', 'RAPID-3']) {
        await wedge(page, code);
    }

    await expect(announcer).toHaveText('Added RAPID-3 (3 items)');
    const announced = await page.evaluate(() => window.__announced);
    expect(announced).not.toContain('Added RAPID-2 (2 items)');
    expect(announced.length).toBeLessThan(3);
});
