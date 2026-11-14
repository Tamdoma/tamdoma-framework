/**
 * scriptless-menu criteria 2-5 (menu-behavior Taken, #623): the package
 * chrome carries no renderer script; behavior the scripts owned is either
 * given up (Escape, outside click) or kept natively — one open nav group
 * through a shared `name`, and one renderer CSS rule that hides an open
 * panel while keyboard focus (:focus-visible) sits outside its details.
 * Served over loopback in headless Chromium, same harness as
 * package-menu.test.ts. The rule under test is the exported
 * PANEL_FOCUS_GUARD_RULE — the same string packageStylesheetLines emits —
 * never a hand copy (standing design, LR-5 mechanism).
 */

import { describe, expect, test, beforeAll, afterAll } from 'bun:test';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, type Browser, type Locator, type Page } from '@playwright/test';
import { launchTestBrowser } from '../../_shared/libraries/browser-owner/index.mjs';
import { serveStatic } from '../../_shared/libraries/static-http.mjs';
import type { NavEntry } from '../templates/context';

const TEST_TIMEOUT_MS = 120000;

const {
	packageMenuHtml,
	packageNavLinksHtml,
} = await import('../scripts/site-package-render');

// Lazy: a missing export is this suite's intended red, not an import crash
// that blanks every sibling test.
const [stylesModule, siteDesignModule] = await Promise.all([
	import('../templates/styles') as Promise<unknown>,
	import('../../_shared/libraries/site-design') as Promise<unknown>,
]);
const { PANEL_FOCUS_GUARD_RULE } = stylesModule as { PANEL_FOCUS_GUARD_RULE: string };
const { NAV_GROUP_NAME } = siteDesignModule as { NAV_GROUP_NAME: string };

const MENU_NAV: NavEntry[] = [
	{ urlPath: '/', title: 'Home', depth: 0, children: [] },
	{ urlPath: '/services', title: 'Services', depth: 0, children: [] },
	{ urlPath: '/about', title: 'About', depth: 0, children: [] },
];

const GROUPED_NAV: NavEntry[] = [
	{ urlPath: '/', title: 'Home', depth: 0, children: [] },
	{
		urlPath: '/services',
		title: 'Services',
		depth: 0,
		children: [
			{ urlPath: '/services/drain', title: 'Drain', depth: 1, children: [] },
			{ urlPath: '/services/repair', title: 'Repair', depth: 1, children: [] },
		],
	},
	{
		urlPath: '/projects',
		title: 'Projects',
		depth: 0,
		children: [
			{ urlPath: '/projects/one', title: 'One', depth: 1, children: [] },
		],
	},
	{ urlPath: '/contact', title: 'Contact', depth: 0, children: [] },
];

const pageHtml = (chrome: string, css: string): string =>
	'<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1">' +
	'<style>body{font-family:sans-serif;margin:0}main{padding:1rem}' +
	css +
	'</style></head><body><header class="site-header">' +
	chrome +
	'</header><main><p>Body text.</p><a href="/content" id="content-link">Content link</a></main></body></html>';

// Phone package shape: covering styles (position, inset, background) sit on
// the open panel list, per the design brief's package rule.
const PHONE_CSS =
	'.site-menu{position:relative} .site-menu>summary{list-style:none;cursor:pointer}' +
	' .site-menu[open]>ul{position:fixed;inset:0;background:#fff;z-index:10;margin:0;padding:1rem;list-style:none}' +
	' ' +
	PANEL_FOCUS_GUARD_RULE;

// Desktop dropdown package shape: each group panel is absolutely positioned
// on its own list.
const GROUP_CSS =
	'.site-nav>ul{display:flex;gap:1rem;list-style:none;margin:0;padding:0}' +
	' .site-nav-group>summary{list-style:none;cursor:pointer}' +
	' .site-nav-group>ul{position:absolute;background:#fff;z-index:10;margin:0;padding:.5rem;list-style:none}' +
	' ' +
	PANEL_FOCUS_GUARD_RULE;

// Desktop inline-menu package shape: the closed details still shows its
// list in the page flow (readiness proof 5: ::details-content is required;
// > ul{display:block} alone does not show it in Chromium).
const INLINE_CSS =
	'.site-menu{display:inline-block} .site-menu>summary{display:none}' +
	' .site-menu::details-content{content-visibility:visible;display:block}' +
	' .site-menu>ul{display:block;list-style:none;margin:0;padding:0}' +
	' ' +
	PANEL_FOCUS_GUARD_RULE;

const visibilityOf = (page: Page, selector: string): Promise<string> =>
	page.evaluate(
		(sel: string) =>
			getComputedStyle(document.querySelector(sel) as Element).visibility,
		selector,
	);

const locatorVisibility = (locator: Locator): Promise<string> =>
	locator.evaluate((el) => getComputedStyle(el).visibility);

const topAtCenter = (page: Page): Promise<string> =>
	page.evaluate(() => {
		const el = document.activeElement as HTMLElement;
		const rect = el.getBoundingClientRect();
		return document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)?.tagName ?? 'NONE';
	});

const focusedTag = (page: Page): Promise<string> =>
	page.evaluate(() => document.activeElement?.tagName ?? 'NONE');

let browser: Browser | null = null;
let server: { origin: string; close: () => Promise<unknown> } | null = null;
let root: string | null = null;

const serve = async (name: string, html: string): Promise<string> => {
	const dir = mkdtempSync(join(root ?? tmpdir(), name + '-'));
	writeFileSync(join(dir, 'index.html'), html);
	const s = await serveStatic(dir, null);
	servers.push(s);
	return s.origin + '/index.html';
};

const servers: Array<{ close: () => Promise<unknown> }> = [];

beforeAll(async () => {
	root = mkdtempSync(join(tmpdir(), 'scriptless-menu-'));
	browser = await launchTestBrowser(chromium);
});

afterAll(async () => {
	for (const s of servers.splice(0)) await s.close();
	await browser?.close();
	if (root) rmSync(root, { recursive: true, force: true });
});

describe('scriptless package menu', () => {
	test(
		'criterion 2: groups share the reserved name, a second group closes the first, JS-off toggles work',
		async () => {
			const url = await serve(
				'groups',
				pageHtml(packageNavLinksHtml(GROUPED_NAV), GROUP_CSS),
			);
			expect(NAV_GROUP_NAME).toBe('site-nav');

			// Every details.site-nav-group carries the same reserved name.
			const page = await (browser as Browser).newPage({ viewport: { width: 1440, height: 800 } });
			await page.goto(url);
			const names = await page
				.locator('details.site-nav-group')
				.evaluateAll((els) => els.map((el) => el.getAttribute('name')));
			expect(names.length).toBe(2);
			expect(new Set(names)).toEqual(new Set([NAV_GROUP_NAME]));

			// One group open at a time without script.
			const groups = page.locator('details.site-nav-group');
			await groups.nth(0).locator('summary').click();
			expect(await groups.nth(0).getAttribute('open')).not.toBeNull();
			await groups.nth(1).locator('summary').click();
			await page.waitForFunction(
				() => !document.querySelectorAll('details.site-nav-group')[0].open,
				{ timeout: 3000 },
			);
			expect(await groups.nth(0).getAttribute('open')).toBeNull();
			expect(await groups.nth(1).getAttribute('open')).not.toBeNull();
			await page.close();

			// JavaScript disabled: menu summary and each group still open and
			// close by click.
			const context = await (browser as Browser).newContext({
				viewport: { width: 1440, height: 800 },
				javaScriptEnabled: false,
			});
			const off = await context.newPage();
			await off.goto(url);
			for (let index = 0; index < 2; index += 1) {
				const group = off.locator('details.site-nav-group').nth(index);
				await group.locator('summary').click();
				expect(await group.getAttribute('open')).not.toBeNull();
				await group.locator('summary').click();
				expect(await group.getAttribute('open')).toBeNull();
			}
			await context.close();
		},
		TEST_TIMEOUT_MS,
	);

	test(
		'criterion 3: keyboard tab-out hides the open phone panel, focus stays topmost, Shift+Tab restores',
		async () => {
			const url = await serve(
				'phone',
				pageHtml(packageMenuHtml(MENU_NAV, 'Menu'), PHONE_CSS),
			);
			const page = await (browser as Browser).newPage({ viewport: { width: 390, height: 844 } });
			await page.goto(url);

			const menu = page.locator('details.site-menu');
			const panel = 'details.site-menu > ul';
			const panelLocator = menu.locator('> ul');
			// Keyboard open: focus the summary and activate it.
			await page.evaluate(() =>
				(document.querySelector('details.site-menu > summary') as HTMLElement).focus(),
			);
			await page.keyboard.press('Enter');
			expect(await menu.getAttribute('open')).not.toBeNull();
			expect(await visibilityOf(page, panel)).toBe('visible');

			// Tab through each menu link: the panel stays visible while focus
			// is inside the details.
			for (const href of ['/', '/services', '/about']) {
				await page.keyboard.press('Tab');
				expect(await page.evaluate(() =>
					(document.activeElement as HTMLAnchorElement | null)?.getAttribute('href'),
				)).toBe(href);
				expect(await visibilityOf(page, panel)).toBe('visible');
			}
			// One more Tab lands past the last menu link on the content link.
			await page.keyboard.press('Tab');
			expect(await focusedTag(page)).toBe('A');
			expect(await page.evaluate(() => document.activeElement?.id)).toBe('content-link');
			// The focused element is the top element at its own centre — the
			// open panel no longer covers it (WCAG 2.2 2.4.11).
			expect(await topAtCenter(page)).toBe('A');
			expect(await visibilityOf(page, panel)).toBe('hidden');
			// [open] stays true; the panel's links left the tab order.
			expect(await menu.getAttribute('open')).not.toBeNull();

			// Shift+Tab focuses the summary (hidden links skipped) and the
			// panel is visible again.
			await page.keyboard.press('Shift+Tab');
			expect(await focusedTag(page)).toBe('SUMMARY');
			expect(await visibilityOf(page, panel)).toBe('visible');
			await page.close();

			// Mouse open from closed: summary click opens the panel visibly.
			const page2 = await (browser as Browser).newPage({ viewport: { width: 390, height: 844 } });
			await page2.goto(url);
			await page2.locator('details.site-menu > summary').click();
			expect(await page2.locator('details.site-menu').getAttribute('open')).not.toBeNull();
			expect(await visibilityOf(page2, panel)).toBe('visible');
			await page2.close();
		},
		TEST_TIMEOUT_MS,
	);

	test(
		'criterion 4: desktop dropdown — Tab-out hides the group panel; Tab to the next summary hides the first',
		async () => {
			const url = await serve(
				'dropdown',
				pageHtml(packageNavLinksHtml(GROUPED_NAV), GROUP_CSS),
			);
			const page = await (browser as Browser).newPage({ viewport: { width: 1440, height: 800 } });
			await page.goto(url);

			const groups = page.locator('details.site-nav-group');
			const panel1 = groups.nth(0).locator('> ul');
			// Keyboard open of the first group (second top-level li).
			await page.evaluate(() =>
				(document.querySelectorAll('details.site-nav-group > summary')[0] as HTMLElement).focus(),
			);
			await page.keyboard.press('Enter');
			expect(await groups.nth(0).getAttribute('open')).not.toBeNull();
			expect(await locatorVisibility(panel1)).toBe('visible');

			// Tab through group 1's links into group 2's summary: the first
			// panel hides while [open] stays true.
			for (const href of ['/services', '/services/drain', '/services/repair']) {
				await page.keyboard.press('Tab');
				expect(await page.evaluate(() =>
					(document.activeElement as HTMLAnchorElement | null)?.getAttribute('href'),
				)).toBe(href);
				expect(await locatorVisibility(panel1)).toBe('visible');
			}
			await page.keyboard.press('Tab');
			expect(await focusedTag(page)).toBe('SUMMARY');
			expect(await locatorVisibility(panel1)).toBe('hidden');
			expect(await groups.nth(0).getAttribute('open')).not.toBeNull();

			// Open the second group, Tab through its link to its parent entry
			// and out to content: the focused element is topmost at its centre.
			await page.keyboard.press('Enter');
			expect(await groups.nth(1).getAttribute('open')).not.toBeNull();
			for (const href of ['/projects', '/projects/one', '/contact']) {
				await page.keyboard.press('Tab');
				expect(await page.evaluate(() =>
					(document.activeElement as HTMLAnchorElement | null)?.getAttribute('href'),
				)).toBe(href);
			}
			await page.keyboard.press('Tab');
			expect(await focusedTag(page)).toBe('A');
			expect(await page.evaluate(() => document.activeElement?.id)).toBe('content-link');
			expect(await topAtCenter(page)).toBe('A');
			await page.close();
		},
		TEST_TIMEOUT_MS,
	);

	test(
		'criterion 5: a closed desktop inline menu keeps its in-flow links visible and tabbable',
		async () => {
			const url = await serve(
				'inline',
				pageHtml(packageMenuHtml(MENU_NAV, 'Menu'), INLINE_CSS),
			);
			const page = await (browser as Browser).newPage({ viewport: { width: 1440, height: 800 } });
			await page.goto(url);

			const menu = page.locator('details.site-menu');
			// The menu stays closed; its list is in the page flow.
			expect(await menu.getAttribute('open')).toBeNull();
			expect(await visibilityOf(page, 'details.site-menu > ul')).toBe('visible');
			expect(
				await page.locator('details.site-menu > ul a').first().evaluate((el) =>
					(el as HTMLElement).checkVisibility({ checkVisibilityCSS: true }),
				),
			).toBe(true);

			// Move focus into page content, then Shift+Tab back: every menu
			// link is still reachable in reverse order.
			await page.locator('#content-link').focus();
			expect(await focusedTag(page)).toBe('A');
			expect(await visibilityOf(page, 'details.site-menu > ul')).toBe('visible');
			for (const href of ['/about', '/services', '/']) {
				await page.keyboard.press('Shift+Tab');
				expect(await page.evaluate(() =>
					(document.activeElement as HTMLAnchorElement | null)?.getAttribute('href'),
				)).toBe(href);
			}
			await page.close();
		},
		TEST_TIMEOUT_MS,
	);
});
