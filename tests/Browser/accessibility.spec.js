import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { installFakeCamera } from './fake-camera.js';
import { axeViolations, field } from './helpers.js';

const svg = readFileSync(new URL('./fixtures/camera-qr.svg', import.meta.url), 'utf8');
const blank = '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>';

const routes = [
    'scan-smoke',
    'collector-smoke',
    'collector-qty-csv-smoke',
    'collect-smoke',
    'modal-smoke',
    'table-smoke',
    'barcode-smoke',
    'sequence-smoke',
    'product-edit',
];

for (const theme of ['light', 'dark']) {
    test.describe(`accessibility (${theme} mode)`, () => {
        test.beforeEach(async ({ page }) => {
            await page.addInitScript((mode) => localStorage.setItem('filament:theme:mode', mode), theme);
            await page.emulateMedia({ colorScheme: theme });
        });

        for (const path of routes) {
            test(`/workbench/${path} has no axe violations`, async ({ page }) => {
                await page.addInitScript(installFakeCamera, { svg: blank });
                await page.goto(`/workbench/${path}`);
                await page.waitForLoadState('networkidle');
                if (theme === 'dark') {
                    await expect(page.locator('html')).toHaveClass(/dark/);
                }

                expect(await axeViolations(page, '.fi-main')).toEqual([]);
            });
        }

        test('open scanner modal has no axe violations', async ({ page }) => {
            await page.addInitScript(installFakeCamera, { svg: blank });
            await page.goto('/workbench/scan-smoke');
            if (theme === 'dark') {
                await expect(page.locator('html')).toHaveClass(/dark/);
            }

            const camera = field(page, 'camera');
            await camera.locator('[data-qr-part="scanner.camera-button"]').click();
            await expect(camera.locator('[data-qr-part="scanner.modal"] video')).toBeVisible({ timeout: 10_000 });

            expect(await axeViolations(page, '[data-field-name="camera"] [data-qr-part="scanner.modal"]')).toEqual([]);
        });

        test('scanner modal with a denied camera has no axe violations', async ({ page }) => {
            await page.addInitScript(() => {
                navigator.mediaDevices.getUserMedia = async () => {
                    throw new DOMException('Permission denied', 'NotAllowedError');
                };
                navigator.mediaDevices.enumerateDevices = async () => [];
            });
            await page.goto('/workbench/scan-smoke');
            if (theme === 'dark') {
                await expect(page.locator('html')).toHaveClass(/dark/);
            }

            const camera = field(page, 'camera');
            await camera.locator('[data-qr-part="scanner.camera-button"]').click();
            await expect(camera.locator('[role="alert"]').first()).toBeVisible({ timeout: 10_000 });

            expect(await axeViolations(page, '[data-field-name="camera"]')).toEqual([]);
        });

        test('collect action modal with a collected code has no axe violations', async ({ page }) => {
            await page.addInitScript(installFakeCamera, { svg });
            await page.goto('/workbench/collect-smoke');
            if (theme === 'dark') {
                await expect(page.locator('html')).toHaveClass(/dark/);
            }

            await page.getByRole('button', { name: /batch scan/i }).click();
            const modal = page.locator('.fi-modal-window').filter({ has: page.locator('.filament-qr-viewfinder') });
            await expect(modal.locator('[data-qr-part="announcer"]')).toHaveText(/CAM-SMOKE-42/, { timeout: 15_000 });
            await expect
                .poll(() =>
                    modal.evaluate(
                        (el) =>
                            getComputedStyle(el).opacity === '1' &&
                            el.getAnimations().every((animation) => animation.playState === 'finished'),
                    ),
                )
                .toBe(true);

            expect(await axeViolations(page, '.fi-modal-window')).toEqual([]);
        });

        test('sequence step selection works from the keyboard without nested interactive violations', async ({
            page,
        }) => {
            await page.addInitScript(installFakeCamera, { svg: blank });
            await page.goto('/workbench/sequence-smoke');
            await page.waitForLoadState('networkidle');

            const buttons = page.locator('[data-qr-part="sequence.step-select"]');
            await expect(buttons.first()).toHaveAttribute('aria-current', 'step');

            await buttons.nth(1).focus();
            await page.keyboard.press('Enter');
            await expect(buttons.nth(1)).toHaveAttribute('aria-current', 'step');
            await expect(buttons.first()).not.toHaveAttribute('aria-current', 'step');

            await buttons.first().focus();
            await page.keyboard.press('Space');
            await expect(buttons.first()).toHaveAttribute('aria-current', 'step');

            expect(await axeViolations(page, '.fi-main')).toEqual([]);
        });
    });
}
