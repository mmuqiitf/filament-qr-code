import AxeBuilder from '@axe-core/playwright';

export function field(page, name) {
    return page.locator(`[data-field-name="${name}"]`).first();
}

// A hardware scanner types a whole code in a few milliseconds, then presses Enter.
export async function wedge(page, code, delay = 8) {
    await page.keyboard.type(code, { delay });
    await page.keyboard.press('Enter');
}

// WCAG 2.1 A/AA rules plus axe best practices, scoped to the package's own UI
// so Filament's panel chrome doesn't decide the result.
export async function axeViolations(page, selector = '.fi-main') {
    const results = await new AxeBuilder({ page })
        .include(selector)
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
        .analyze();

    return results.violations.map((violation) => ({
        id: violation.id,
        impact: violation.impact,
        targets: violation.nodes.map((node) => node.target.join(' ')),
    }));
}
