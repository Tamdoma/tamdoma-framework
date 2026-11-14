/**
 * Package chrome menu (scriptless-menu, #623): the {{{nav}}} expansion is
 * script-free — native <details> open/close only. Escape close and
 * focus-leave close were given up by the menu-behavior decision; one-open
 * for nav groups and the keyboard focus guard are covered in
 * package-scriptless-menu.test.ts and package-nav-groups.test.ts. Served
 * over loopback at 360px in headless Chromium.
 */

import { describe, expect, test, beforeAll, afterAll } from 'bun:test';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, type Browser } from '@playwright/test';
import { launchTestBrowser } from '../../_shared/libraries/browser-owner/index.mjs';
import { serveStatic } from '../../_shared/libraries/static-http.mjs';

const TEST_TIMEOUT_MS = 120000;

// Minimal model-authored chrome fragment + the renderer's {{{nav}}} expansion,
// emitted the way site-package-render splices them: model markup decides the
// layout, the expansion carries no script of its own.
const navHtml = (await import('../scripts/site-package-render')).packageMenuHtml(
	[
		{ urlPath: '/', title: 'Home', depth: 0, children: [] },
		{ urlPath: '/services', title: 'Services', depth: 0, children: [] },
	],
	'Menu',
);

const pageHtml = `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body><header class="custom-chrome"><div class="custom-brand"><img class="site-logo" src="/logo.svg" width="200" height="40" alt=""></div>
<div class="menu-slot">${navHtml}</div></header><main>Body</main></body></html>`;

let browser: Browser | null = null;
let server: { origin: string; close: () => Promise<unknown> } | null = null;
let root: string | null = null;

beforeAll(async () => {
	root = mkdtempSync(join(tmpdir(), 'package-menu-'));
	writeFileSync(join(root, 'index.html'), pageHtml);
	writeFileSync(join(root, 'logo.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 40"></svg>');
	server = await serveStatic(root, null);
	browser = await launchTestBrowser(chromium);
});

afterAll(async () => {
	await browser?.close();
	await server?.close();
	if (root) rmSync(root, { recursive: true, force: true });
});

describe('package menu chrome', () => {
	test(
		'opens and closes natively on the summary toggle, no script in the markup',
		async () => {
			// The expansion itself is script-free (#623): the fixed string is
			// the network fingerprint the leaf removes.
			expect(navHtml).not.toContain('<script');

			const origin = (server as { origin: string }).origin;
			const page = await (browser as Browser).newPage({ viewport: { width: 360, height: 720 } });
			await page.goto(origin + '/index.html');
			const menu = page.locator('details.site-menu');
			const summary = menu.locator('summary');
			// Native open and toggle-close.
			await summary.click();
			expect(await menu.getAttribute('open')).not.toBeNull();
			await summary.click();
			expect(await menu.getAttribute('open')).toBeNull();
			// Escape and focus leaving no longer close the menu (accepted
			// losses of the menu-behavior decision).
			await summary.click();
			expect(await menu.getAttribute('open')).not.toBeNull();
			await page.keyboard.press('Escape');
			expect(await menu.getAttribute('open')).not.toBeNull();
			await page.locator('main').click();
			expect(await menu.getAttribute('open')).not.toBeNull();
			await page.close();
		},
		TEST_TIMEOUT_MS,
	);

	test(
		'the summary toggle is still clickable with script disabled',
		async () => {
			const origin2 = (server as { origin: string }).origin;
			const context = await (browser as Browser).newContext({
				viewport: { width: 360, height: 720 },
				javaScriptEnabled: false,
			});
			const page = await context.newPage();
			await page.goto(origin2 + '/index.html');
			const menu = page.locator('details.site-menu');
			await menu.locator('summary').click();
			expect(await menu.getAttribute('open')).not.toBeNull();
			await menu.locator('summary').click();
			expect(await menu.getAttribute('open')).toBeNull();
			await context.close();
		},
		TEST_TIMEOUT_MS,
	);
});
