import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { installFakeCamera } from './fake-camera.js';
import { axeViolations, field } from './helpers.js';

const svg = readFileSync(new URL('./fixtures/camera-qr.svg', import.meta.url), 'utf8');

test('frame-filling QR code decodes on a field that also allows 1D formats', async ({ page }) => {
    // Phone-sized viewport: the viewfinder is ~350 px wide, so the decode box covers most of the frame.
    await page.setViewportSize({ width: 400, height: 800 });
    await page.addInitScript(installFakeCamera, { svg, size: 360 });
    await page.goto('/workbench/scan-smoke');

    const wrapper = field(page, 'mixedCamera');
    await wrapper.locator('[data-qr-part="scanner.camera-button"]').click();

    await expect(wrapper.locator('[data-qr-part="scanner.input"]')).toHaveValue('CAM-SMOKE-42', { timeout: 15_000 });
});

test('torch and zoom controls follow camera capabilities', async ({ page }) => {
    await page.addInitScript(installFakeCamera, {
        svg: '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>',
        capabilities: { torch: true, zoom: { min: 1, max: 4, step: 1 } },
    });
    await page.goto('/workbench/scan-smoke');

    const wrapper = field(page, 'camera');
    await wrapper.locator('[data-qr-part="scanner.camera-button"]').click();

    const controls = wrapper.locator('[data-qr-part="camera.controls"]');
    await expect(controls).toBeVisible({ timeout: 10_000 });

    await controls.locator('.fi-qr-camera-torch').click();
    await expect(controls.locator('.fi-qr-camera-torch')).toHaveAttribute('aria-pressed', 'true');
    await controls.locator('.fi-qr-camera-zoom').fill('3');

    const constraints = await page.evaluate(() => window.__fakeCameraConstraints);
    expect(constraints).toContainEqual({ advanced: [{ torch: true }] });
    expect(constraints).toContainEqual({ advanced: [{ zoom: 3 }] });
});

test('preset scanRegion sizes the reticle proportionally with zero axe violations', async ({ page }) => {
    await page.addInitScript(installFakeCamera, {
        svg: '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>',
    });
    await page.goto('/workbench/scan-smoke');

    const wrapper = field(page, 'presetCamera');
    await wrapper.locator('[data-qr-part="scanner.camera-button"]').click();

    const reticleBox = wrapper.locator('.filament-qr-reticle-box');
    await expect(reticleBox).toBeVisible({ timeout: 10_000 });

    const box = await reticleBox.boundingBox();
    expect(box).not.toBeNull();
    expect(box.width).toBeGreaterThan(box.height * 1.5);

    expect(await axeViolations(page, '[data-field-name="presetCamera"] [data-qr-part="scanner.modal"]')).toEqual([]);
});
