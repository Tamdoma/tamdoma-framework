import { test, expect, type Page } from '@playwright/test';

// Mobile drawer proof for the typed mobile nav kit template. At 360px the
// menu button opens a right-side drawer over a backdrop; Escape, the backdrop
// and the close button close it and return focus; Tab is trapped inside; the
// body does not scroll while open; data-nav-panel-* markers stay emitted.
// Run through run-e2e.mjs (fixture install + astro build + dist server).

const MENU_BTN = '[aria-controls="mobile-nav-panel"]';
const PANEL = '#mobile-nav-panel';
const FOCUSABLE = 'a[href], button, summary';

async function openDrawer(page: Page) {
  const btn = page.locator(MENU_BTN).first();
  await expect(btn).toHaveAttribute('aria-expanded', 'false');
  await btn.click();
  await expect(page.locator('#mobile-nav')).toHaveAttribute('data-state', 'open');
  await expect(btn).toHaveAttribute('aria-expanded', 'true');
  return btn;
}

test.describe('mobile nav drawer', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await page.goto('/mobile-nav', { waitUntil: 'load' });
  });

  test('menu button opens a slide-in drawer over a backdrop and locks body scroll', async ({ page }) => {
    const panel = page.locator(PANEL);
    const boxBefore = await panel.boundingBox();
    expect(boxBefore).not.toBeNull();
    expect(boxBefore!.x).toBeGreaterThan(300);
    await expect(panel).toBeHidden();

    await openDrawer(page);

    const backdrop = page.locator('[data-nav-backdrop]');
    await expect(backdrop).toBeVisible();
    // The open is a transform slide from the right: a nonzero transform
    // duration plus the final position. Samples during the slide observe x
    // moving leftward.
    const transition = await panel.evaluate((el) => {
      const s = getComputedStyle(el);
      return { properties: s.transitionProperty.split(',').map((v) => v.trim()), durations: s.transitionDuration.split(',').map((v) => v.trim()) };
    });
    const transformIndex = transition.properties.indexOf('transform');
    expect(transformIndex).toBeGreaterThanOrEqual(0);
    expect(parseFloat(transition.durations[transformIndex])).toBeGreaterThan(0);
    const xs: number[] = [];
    for (let i = 0; i < 10; i += 1) {
      const box = await panel.boundingBox();
      if (box) xs.push(box.x);
      if (xs.length >= 2 && Math.abs(xs[xs.length - 1] - xs[xs.length - 2]) < 2 && xs[xs.length - 1] < 60) break;
    }
    const finalX = xs[xs.length - 1];
    expect(finalX).toBeLessThan(60);
    const mid = xs.slice(0, -1).filter((x) => x - finalX > 20);
    expect(mid.length).toBeGreaterThan(0);
    await expect(panel).toBeVisible();
    expect(await page.evaluate(() => getComputedStyle(document.body).overflow)).toBe('hidden');
  });

  test('Escape closes the drawer and returns focus to the menu button', async ({ page }) => {
    const btn = await openDrawer(page);
    await expect(page.locator('[data-nav-close]')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.locator('#mobile-nav')).toHaveAttribute('data-state', 'closed');
    await expect(btn).toHaveAttribute('aria-expanded', 'false');
    await expect(btn).toBeFocused();
    expect(await page.evaluate(() => getComputedStyle(document.body).overflow)).not.toBe('hidden');
  });

  test('backdrop click and the close button close the drawer and return focus', async ({ page }) => {
    const btn = await openDrawer(page);
    await page.locator('[data-nav-backdrop]').click({ position: { x: 10, y: 320 }, force: true });
    await expect(page.locator('#mobile-nav')).toHaveAttribute('data-state', 'closed');
    await expect(btn).toBeFocused();

    await openDrawer(page);
    await page.locator('[data-nav-close]').click();
    await expect(page.locator('#mobile-nav')).toHaveAttribute('data-state', 'closed');
    await expect(btn).toBeFocused();
  });

  test('Tab and Shift+Tab stay inside the open drawer', async ({ page }) => {
    await openDrawer(page);
    const focusables = page.locator(`${PANEL} ${FOCUSABLE}`);
    const count = await focusables.count();
    expect(count).toBeGreaterThan(3);

    // Forward wrap: last focusable in the panel -> first, never outside.
    await focusables.nth(count - 1).focus();
    await page.keyboard.press('Tab');
    await expect(focusables.first()).toBeFocused();

    // Backward wrap: first -> last.
    await focusables.first().focus();
    await page.keyboard.press('Shift+Tab');
    await expect(focusables.nth(count - 1)).toBeFocused();

    // Every real key press keeps the active element inside the dialog.
    const inPanel = () => page.evaluate(() => {
      const panel = document.getElementById('mobile-nav-panel');
      return panel !== null && panel.contains(document.activeElement);
    });
    await focusables.first().focus();
    for (let i = 0; i < count + 1; i += 1) {
      await page.keyboard.press('Tab');
      expect(await inPanel()).toBe(true);
    }
    await focusables.nth(count - 1).focus();
    for (let i = 0; i < count + 1; i += 1) {
      await page.keyboard.press('Shift+Tab');
      expect(await inPanel()).toBe(true);
    }
  });

  test('body does not scroll while the drawer is open', async ({ page }) => {
    expect(await page.evaluate(() => document.body.scrollHeight)).toBeGreaterThan(640);
    await openDrawer(page);
    await page.evaluate(() => window.scrollTo(0, 500));
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });

  test('reduced motion drops the slide transition', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openDrawer(page);
    const durations = await page.evaluate(() => {
      const panel = document.getElementById('mobile-nav-panel');
      const backdrop = document.querySelector('[data-nav-backdrop]');
      return {
        panel: panel === null ? 'missing-panel' : getComputedStyle(panel).transitionDuration,
        backdrop: backdrop === null ? 'missing-backdrop' : getComputedStyle(backdrop).transitionDuration,
      };
    });
    expect(durations.panel).toBe('0s');
    expect(durations.backdrop).toBe('0s');
  });

  test('dropdown and mega-menu panels keep data-nav-panel markers and nested items', async ({ page }) => {
    const dropdown = page.locator('[data-nav-panel-type="dropdown"][data-nav-panel-label="Services"]');
    await expect(dropdown).toHaveCount(1);
    await expect(dropdown.locator('a[href="/about"]')).toHaveText('About');

    const mega = page.locator('[data-nav-panel-type="mega-menu"][data-nav-panel-label="Explore"]');
    await expect(mega).toHaveCount(1);
    await expect(mega.locator('a[href="/form-error"]')).toHaveText('Form error');
  });
});
