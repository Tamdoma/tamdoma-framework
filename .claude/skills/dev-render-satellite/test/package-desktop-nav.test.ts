/**
 * package-desktop-nav criteria 1, 5, 6: the rendered-boundary proof of the
 * desktop nav contract. A committed package chrome gains {{{nav_links}}},
 * renders through the frozen RENDERER_VERSION bundle, and the measure judges
 * each restyled desktop nav form; the 1.13.2 bundle renders the unmodified
 * package and its closed menu measures collapsed.
 */

import { describe, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseHtml } from 'node-html-parser';
import {
	activateRunRoot,
	copyTree,
	linkOrSandboxClaude,
	makeRunRoot,
	writeHomeDisplay,
} from './fixture-ctx';
import {
	CHAIN_NETWORK_ID,
	chainRoot,
	seedChain,
} from '../../../workspaces/seo/satellite-network/test/run-fixture-network';
import { SITE_PACKAGE_DIR } from '../../_shared/libraries/site-design';
import { RENDERER_VERSION } from '../scripts/render-sites';
import { serveStatic } from '../../_shared/libraries/static-http.mjs';
import * as pageMeasure from '../../_shared/libraries/page-measure.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const SKILL_DIR = resolve(HERE, '..');
const REPO = resolve(SKILL_DIR, '..', '..', '..');
const SITE_PACKAGES = join(
	REPO,
	'.claude',
	'workspaces',
	'seo',
	'satellite-network',
	'test',
	'fixture-network',
	'homepage-chain',
	'site-packages',
);
const SITE1_URL = 'https://valleyrouteplumbing.example';

const roots: string[] = [];

/** Stage site-1's committed package and render it through a frozen bundle. */
const renderSite1 = (tag: string, version: string, navLinks: boolean): string => {
	const runRoot = mkdtempSync(join(tmpdir(), 'desktop-nav-' + tag + '-'));
	roots.push(runRoot);
	const ctx = makeRunRoot(runRoot);
	linkOrSandboxClaude(ctx, REPO, null);
	seedChain(ctx);
	copyTree(join(SITE_PACKAGES, 'site-1'), join(chainRoot(ctx), 'site-1', SITE_PACKAGE_DIR));
	rmSync(join(chainRoot(ctx), 'site-1', '03-ia', 'chrome-plan.json'), { force: true });
	writeHomeDisplay(join(chainRoot(ctx), 'site-1'), 'Home site-1');
	activateRunRoot(ctx);
	const siteRoot = join(chainRoot(ctx), 'site-1');
	if (navLinks) {
		const chromePath = join(siteRoot, SITE_PACKAGE_DIR, 'chrome.html');
		writeFileSync(
			chromePath,
			readFileSync(chromePath, 'utf8').replace('{{{nav}}}', '{{{nav}}}{{{nav_links}}}'),
		);
	}
	mkdirSync(join(siteRoot, '07-build'), { recursive: true });
	const requestPath = join(siteRoot, '07-build', '.render-request.json');
	writeFileSync(
		requestPath,
		JSON.stringify({ site_root: siteRoot, site_id: 'site-1', site_url: SITE1_URL, seed: 'site-1' }),
	);
	const proc = Bun.spawnSync({
		cmd: ['bun', join(SKILL_DIR, 'renderers', version, 'render.js'), requestPath],
		stdout: 'pipe',
		stderr: 'pipe',
		cwd: SKILL_DIR,
	});
	if (proc.exitCode !== 0) {
		throw new Error(`render.js ${version} failed: ${new TextDecoder().decode(proc.stderr).slice(-800)}`);
	}
	return join(siteRoot, '07-build', 'dist');
};

const cleanup = (): void => {
	for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
};

// One <style> block per case appended before </head> by the transform.
const variantServer = async (dist: string, css: string) =>
	serveStatic(dist, (html) =>
		html.includes('</head>')
			? html.replace('</head>', `<style>${css}</style></head>`)
			: html,
	);

describe('desktop nav measure on the frozen package render', () => {
	test('{{{nav_links}}} beside the closed menu measures both, and its list matches the menu items', async () => {
		const dist = renderSite1('both', RENDERER_VERSION, true);
		const browser = await pageMeasure.launchIsolatedBrowser();
		const server = await variantServer(dist, '');
		try {
			// Criterion 1 at the rendered boundary (grouped-site-nav): the
			// emitted nav.site-nav groups selected parent-child pairs; its
			// flattened anchor set equals the menu's, and top-level items are
			// what the header measure counts.
			const root = parseHtml(readFileSync(join(dist, 'index.html'), 'utf8'));
			const siteNav = root.querySelector('nav.site-nav');
			// Top-level items only: lis whose parent is the first (top) list —
			// a group's li counts once, its panel lis never.
			const topUl = siteNav?.querySelector('ul');
			const navLis = (siteNav?.querySelectorAll('li') ?? []).filter((li) => li.parentNode === topUl);
			const navLinks = siteNav?.querySelectorAll('a').map((a) => a.getAttribute('href') ?? '') ?? [];
			const menuLinks = root.querySelector('details.site-menu')?.querySelectorAll('a').map((a) => a.getAttribute('href') ?? '') ?? [];
			expect(navLinks.length).toBeGreaterThan(0);
			expect([...navLinks].sort()).toEqual([...menuLinks].sort());
			expect(siteNav?.querySelectorAll('details.site-nav-group').length ?? 0).toBe(2);
			expect(navLis.length).toBe(8);

			const fit = await pageMeasure.measureHeaderFit(browser, server.origin + '/', 1440, 800, null);
			expect(fit.form).toBe('both');
			expect(fit.links).toBe(navLis.length);
		} finally {
			await server.close();
			await pageMeasure.closeBrowser(browser);
			cleanup();
		}
	}, 240000);

	test('a one-row nav_links bar measures inline clean', async () => {
		const dist = renderSite1('bar', RENDERER_VERSION, true);
		const browser = await pageMeasure.launchIsolatedBrowser();
		const server = await variantServer(
			dist,
			'.site-menu{display:none} .site-nav>ul{display:flex;gap:1rem;list-style:none;margin:0;padding:0}',
		);
		try {
			const fit = await pageMeasure.measureHeaderFit(browser, server.origin + '/', 1440, 800, null);
			expect(fit).toEqual({ form: 'inline', wrapped: false, broken_labels: 0, label_lines: [], overflow_px: 0, links: 8, rows: 1 });
		} finally {
			await server.close();
			await pageMeasure.closeBrowser(browser);
			cleanup();
		}
	}, 240000);

	test('a single-column rail measures inline, never wrapped', async () => {
		const dist = renderSite1('rail', RENDERER_VERSION, true);
		const browser = await pageMeasure.launchIsolatedBrowser();
		const server = await variantServer(
			dist,
			'.site-menu{display:none} .site-nav>ul{display:block;list-style:none;margin:0;padding:0} .site-nav>ul>li{display:block}',
		);
		try {
			const fit = await pageMeasure.measureHeaderFit(browser, server.origin + '/', 1440, 800, null);
			expect(fit.form).toBe('inline');
			expect(fit.wrapped).toBe(false);
			expect(fit.rows).toBeGreaterThan(1);
		} finally {
			await server.close();
			await pageMeasure.closeBrowser(browser);
			cleanup();
		}
	}, 240000);

	test('a wrapped bar, a broken label and an overflowing bar each report their defect', async () => {
		const dist = renderSite1('defects', RENDERER_VERSION, true);
		const browser = await pageMeasure.launchIsolatedBrowser();
		const server = await variantServer(
			dist,
			'.site-menu{display:none} .site-nav{max-width:40rem} .site-nav>ul{display:flex;gap:1rem;list-style:none;margin:0;padding:0;flex-wrap:wrap}',
		);
		try {
			const wrapped = await pageMeasure.measureHeaderFit(browser, server.origin + '/', 1440, 800, null);
			expect(wrapped.form).toBe('inline');
			expect(wrapped.wrapped).toBe(true);
		} finally {
			await server.close();
		}
		const brokenServer = await variantServer(
			dist,
			'.site-menu{display:none} .site-nav>ul{list-style:none;margin:0;padding:0} .site-nav a{display:inline-block;max-width:3.5ch;overflow-wrap:anywhere}',
		);
		try {
			const broken = await pageMeasure.measureHeaderFit(browser, brokenServer.origin + '/', 1440, 800, null);
			expect(broken.form).toBe('inline');
			expect(broken.broken_labels).toBeGreaterThan(0);
		} finally {
			await brokenServer.close();
		}
		const overflowServer = await variantServer(
			dist,
			'.site-menu{display:none} .site-nav>ul{display:flex;gap:1rem;list-style:none;margin:0;padding:0;flex-wrap:nowrap;white-space:nowrap} .site-nav li{padding-right:12rem}',
		);
		try {
			const over = await pageMeasure.measureHeaderFit(browser, overflowServer.origin + '/', 1440, 800, null);
			expect(over.form).toBe('inline');
			expect(over.overflow_px).toBeGreaterThan(0);
		} finally {
			await overflowServer.close();
			await pageMeasure.closeBrowser(browser);
			cleanup();
		}
	}, 240000);

	test('nav_links hidden with the toggle visible measures collapsed; both hidden measures none', async () => {
		const dist = renderSite1('forms', RENDERER_VERSION, true);
		const browser = await pageMeasure.launchIsolatedBrowser();
		const collapsedServer = await variantServer(dist, '.site-nav{display:none}');
		try {
			const collapsed = await pageMeasure.measureHeaderFit(browser, collapsedServer.origin + '/', 1440, 800, null);
			expect(collapsed).toEqual({ form: 'collapsed', wrapped: false, broken_labels: 0, label_lines: [], overflow_px: 0, links: 0, rows: 0 });
		} finally {
			await collapsedServer.close();
		}
		const noneServer = await variantServer(dist, '.site-nav{display:none} .site-menu{display:none}');
		try {
			const none = await pageMeasure.measureHeaderFit(browser, noneServer.origin + '/', 1440, 800, null);
			expect(none).toEqual({ form: 'none', wrapped: false, broken_labels: 0, label_lines: [], overflow_px: 0, links: 0, rows: 0 });
		} finally {
			await noneServer.close();
			await pageMeasure.closeBrowser(browser);
			cleanup();
		}
	}, 240000);

	test('two distinct visible lists without a summary measure both', async () => {
		const dist = renderSite1('two-lists', RENDERER_VERSION, true);
		const browser = await pageMeasure.launchIsolatedBrowser();
		const server = await variantServer(
			dist,
			'.site-menu > summary{display:none} .site-menu::details-content{content-visibility:visible} .site-menu>ul,.site-nav>ul{display:block;list-style:none;margin:0;padding:0}',
		);
		try {
			for (const width of [1024, 1440]) {
				const fit = await pageMeasure.measureHeaderFit(browser, server.origin + '/', width, 800, null);
				expect(fit.form).toBe('both');
				expect(fit.links).toBe(16);
			}
		} finally {
			await server.close();
			await pageMeasure.closeBrowser(browser);
			cleanup();
		}
	}, 240000);

	test('links left of the nav container or viewport report overflow', async () => {
		const dist = renderSite1('left-overflow', RENDERER_VERSION, true);
		const browser = await pageMeasure.launchIsolatedBrowser();
		try {
			for (const shift of [30, 200]) {
				const server = await variantServer(
					dist,
					`.site-menu{display:none} .site-nav{margin-left:100px;width:800px} .site-nav>ul{display:block;list-style:none;margin:0;padding:0} .site-nav a{display:block;transform:translateX(-${shift}px)}`,
				);
				try {
					for (const width of [1024, 1440]) {
						const fit = await pageMeasure.measureHeaderFit(browser, server.origin + '/', width, 800, null);
						expect(fit.overflow_px).toBeGreaterThan(0);
					}
				} finally {
					await server.close();
				}
			}
		} finally {
			await pageMeasure.closeBrowser(browser);
			cleanup();
		}
	}, 240000);

	test('an unrelated header contact list cannot replace hidden navigation', async () => {
		const dist = renderSite1('contact-list', RENDERER_VERSION, true);
		const browser = await pageMeasure.launchIsolatedBrowser();
		try {
			const siteRoot = resolve(dist, '..', '..');
			const chromePath = join(siteRoot, SITE_PACKAGE_DIR, 'chrome.html');
			writeFileSync(chromePath, readFileSync(chromePath, 'utf8').replace(
				'</header>', '<ul><li><a href="tel:5550100">Call us</a></li></ul></header>',
			));
			const render = Bun.spawnSync({
				cmd: ['bun', join(SKILL_DIR, 'renderers', RENDERER_VERSION, 'render.js'), join(siteRoot, '07-build', '.render-request.json')],
				stdout: 'pipe',
				stderr: 'pipe',
				cwd: SKILL_DIR,
			});
			expect(render.exitCode).toBe(0);
			const server = await variantServer(dist, '.site-nav,.site-menu{display:none}');
			try {
				for (const width of [1024, 1440]) {
					const fit = await pageMeasure.measureHeaderFit(browser, server.origin + '/', width, 800, null);
					expect(fit.form).toBe('none');
					expect(fit.links).toBe(0);
				}
			} finally {
				await server.close();
			}
		} finally {
			await pageMeasure.closeBrowser(browser);
			cleanup();
		}
	}, 240000);

	test('a 1.13.2 package whose desktop nav is only the closed menu measures collapsed', async () => {
		// Criterion 6: the pre-binding renderer's own chrome — the fixture
		// package keeps {{{nav}}} alone, the menu toggle is the desktop nav.
		const dist = renderSite1('frozen-1132', '1.13.2', false);
		const browser = await pageMeasure.launchIsolatedBrowser();
		const server = await variantServer(dist, '');
		try {
			const fit = await pageMeasure.measureHeaderFit(browser, server.origin + '/', 1440, 800, null);
			expect(fit).toEqual({ form: 'collapsed', wrapped: false, broken_labels: 0, label_lines: [], overflow_px: 0, links: 0, rows: 0 });
		} finally {
			await server.close();
			await pageMeasure.closeBrowser(browser);
			cleanup();
		}
	}, 240000);

	test('scriptless-menu criterion 9: rendered-review captures pass on the script-free output', async () => {
		// The menu-open capture at 390px reports the last link visible and
		// the nav-groups capture at 1440px reports zero hidden links — the
		// focus guard never trips inside a capture (LR-4, measured here on
		// real new-version output).
		const dist = renderSite1('review-captures', RENDERER_VERSION, true);
		const browser = await pageMeasure.launchIsolatedBrowser();
		const server = await serveStatic(dist, null);
		try {
			const menu = await pageMeasure.captureMenuOpen(browser, server.origin + '/', 390, 844, null);
			expect(menu.last_link_visible).toBe(true);
			const groups = await pageMeasure.captureNavGroupsOpen(browser, server.origin + '/', 1440, 800, null);
			expect(groups.hidden_links).toBe(0);
		} finally {
			await server.close();
			await pageMeasure.closeBrowser(browser);
			cleanup();
		}
	}, 240000);
});
