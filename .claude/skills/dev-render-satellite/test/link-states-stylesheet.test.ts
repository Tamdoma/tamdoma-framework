/**
 * link-states-stay-readable C1: the current frozen renderer emits no hover
 * color for .text-role-link (the underline stays), and both focus rules read
 * the ring of the scheme in force. A theme_mode both package is prepared by
 * the frozen RENDERER_VERSION bundle and read in Chromium per scheme.
 */

import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Browser } from '@playwright/test';
import { launchTestBrowser } from '../../_shared/libraries/browser-owner/index.mjs';
import { serveStatic } from '../../_shared/libraries/static-http.mjs';
import { stagePersonasFor } from '../../_shared/libraries/frozen-bundle-inputs';
import { RENDERER_VERSION, runFrozenPrepare, versionDirFor } from '../scripts/render-sites';
import { writeHomeDisplay } from './fixture-ctx';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const REPO = resolve(HERE, '..', '..', '..', '..');
const CHAIN = join(REPO, '.claude', 'workspaces', 'seo', 'satellite-network', 'test', 'fixture-network', 'homepage-chain');
const SITE_ID = 'site-1';

interface Palette { brand: { accent: string } }

const rgb = (hex: string): string =>
	'rgb(' + [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)).join(', ') + ')';

let root = '';
let previewUrl = '';
let accents: Record<'light' | 'dark', string> = { light: '', dark: '' };
let server: { origin: string; close: () => Promise<void> };
let browser: Browser;

beforeAll(async () => {
	root = mkdtempSync(join(tmpdir(), 'link-states-'));
	writeFileSync(join(root, 'network.json'), JSON.stringify({ network_id: 'homepage-chain-2026-q4', sites: [{ site_id: SITE_ID }] }));
	const siteRoot = join(root, SITE_ID);
	cpSync(join(CHAIN, 'seed', 'sites', SITE_ID), siteRoot, { recursive: true });
	rmSync(join(siteRoot, '06-images'), { recursive: true, force: true });
	rmSync(join(siteRoot, '07-build'), { recursive: true, force: true });
	const pkg = join(siteRoot, '05-design-system', 'site-design');
	cpSync(join(CHAIN, 'site-packages', SITE_ID), pkg, { recursive: true });
	const manifest = JSON.parse(readFileSync(join(pkg, 'manifest.json'), 'utf8')) as { theme_mode: string; palette: Record<'light' | 'dark', Palette> };
	// site-2's dark surfaces and text with a gold brand inside site-1's drawn
	// accent hue interval; the dark accent differs from the light one.
	const dark: Palette = {
		...(JSON.parse(readFileSync(join(CHAIN, 'site-packages', 'site-2', 'manifest.json'), 'utf8')) as { palette: { dark: Palette } }).palette.dark,
		brand: { accent: '#ecd96a', accentHover: '#f5e9a8', onAccent: '#2b2606' } as Palette['brand'],
	};
	manifest.theme_mode = 'both';
	manifest.palette.dark = dark;
	writeFileSync(join(pkg, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
	accents = { light: manifest.palette.light.brand.accent, dark: dark.brand.accent };
	writeHomeDisplay(siteRoot, 'Home ' + SITE_ID);
	const version = versionDirFor(RENDERER_VERSION, SITE_ID);
	stagePersonasFor(version.dir, [siteRoot]);
	await runFrozenPrepare(version, SITE_ID, siteRoot);
	const sitemap = JSON.parse(readFileSync(join(siteRoot, '03-ia', 'sitemap.json'), 'utf8')) as { pages: Array<{ url_path: string; slug?: string }> };
	const home = sitemap.pages.find((page) => page.url_path === '/');
	if (home === undefined) throw new Error('chain seed sitemap carries no home page');
	server = await serveStatic(join(siteRoot, '06-images', 'preview'), null);
	previewUrl = server.origin + '/' + (home.slug ?? home.url_path.replaceAll('/', '')) + '.html';
	browser = await launchTestBrowser(chromium);
}, 180000);

afterAll(async () => {
	await browser?.close();
	await server?.close();
	rmSync(root, { recursive: true, force: true });
});

describe('renderer link states', () => {
	for (const scheme of ['light', 'dark'] as const) {
		test(scheme + ': hover keeps the link color and underline, focus rings use the scheme accent', async () => {
			const context = await browser.newContext({ colorScheme: scheme, viewport: { width: 1440, height: 800 } });
			try {
				const page = await context.newPage();
				await page.goto(previewUrl);
				await page.click('details.site-menu > summary');
				const link = page.locator('details.site-menu a.text-role-link').first();
				const style = () => link.evaluate((el) => {
					const cs = getComputedStyle(el);
					return { color: cs.color, line: cs.textDecorationLine };
				});
				const rest = await style();
				await link.hover();
				const hovered = await style();
				expect(hovered).toEqual(rest);
				expect(rest.line).toContain('underline');

				// A fresh load resets the sequential focus start, so the first
				// Tab lands on the skip link.
				await page.goto(previewUrl);
				const ring = rgb(accents[scheme]);
				await page.keyboard.press('Tab');
				const skip = await page.evaluate(() => {
					const el = document.activeElement as HTMLElement;
					return { skip: el.classList.contains('skip-link'), outline: getComputedStyle(el).outlineColor };
				});
				expect(skip).toEqual({ skip: true, outline: ring });
				await page.keyboard.press('Tab');
				const next = await page.evaluate(() => {
					const el = document.activeElement as HTMLElement;
					return { tag: el.tagName.toLowerCase(), visible: el.matches(':focus-visible'), outline: getComputedStyle(el).outlineColor };
				});
				expect(['a', 'button', 'summary']).toContain(next.tag);
				expect({ visible: next.visible, outline: next.outline }).toEqual({ visible: true, outline: ring });
			} finally {
				await context.close();
			}
		}, 120000);
	}
});
