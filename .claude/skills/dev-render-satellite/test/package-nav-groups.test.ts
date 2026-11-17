/**
 * Grouped site nav (grouped-site-nav criteria 1-5, 9): {{{nav_links}}} on a
 * package site renders the writer's nav_routes selection grouped under the
 * sitemap parent when the parent is also selected — details.site-nav-group
 * disclosures (summary = parent label; panel = parent link then children,
 * nav_routes order), a renderer-owned script for Escape/focus-leave/
 * one-open, {{{nav}}} the same tree as plain nested lists, home never a
 * group, one level at most, flat selections byte-identical to 1.13.5, and
 * pinned 1.13.5 sites flat forever.
 */

import { describe, expect, test, beforeAll, afterAll } from 'bun:test';
import { spawnSync } from 'node:child_process';
import {
	cpSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	readdirSync,
	rmSync,
	statSync,
	writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseHtml } from 'node-html-parser';
import { chromium, type Browser } from '@playwright/test';
import { launchTestBrowser } from '../../_shared/libraries/browser-owner/index.mjs';
import { serveStatic } from '../../_shared/libraries/static-http.mjs';
import {
	activateRunRoot,
	copyTree,
	fixtureSiteUrl,
	linkOrSandboxClaude,
	makeRunRoot,
	readJson,
	writeHomeDisplay,
	writeJson,
} from './fixture-ctx';
// Lazy named import: the constant is this leaf's product change — an eager
// static import of a missing export would blank the whole file's tests.
const { NAV_GROUP_NAME } = (await import('../../_shared/libraries/site-design')) as unknown as {
	NAV_GROUP_NAME: string;
};
import {
	chainRoot,
	seedChain,
} from '../../../workspaces/seo/satellite-network/test/run-fixture-network';
import {
	packageNav,
	packageNavLinksHtml,
} from '../scripts/site-package-render';
import type { NavEntry } from '../templates/context';
import type { SiteInputs, SitemapPage } from '../scripts/site-dist';
import { loadSiteInputs } from '../scripts/site-dist';
import { parseChromeJson } from '../../_shared/libraries/chrome-copy';
import { RENDERER_VERSION } from '../scripts/render-sites';

const HERE = dirname(fileURLToPath(import.meta.url));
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
const SITE_PACKAGE_DIR = join('05-design-system', 'site-design');
const NEXT_VERSION = '1.14.0';

const roots: string[] = [];

// --- Unit-level tree -------------------------------------------------------

const page = (urlPath: string, parent: string | null): SitemapPage => ({
	url_path: urlPath,
	slug: urlPath.split('/').filter(Boolean).pop() ?? 'home',
	page_kind: 'service',
	parent_url_path: parent,
	display_title: urlPath,
	depth: (urlPath.match(/\//g) ?? []).length - 1,
});

const inputs = (routes: string[], pages: SitemapPage[]): SiteInputs => ({
	siteRoot: '',
	distDir: '',
	buildDir: '',
	persona: {},
	siteUrl: 'https://unit.test',
	seed: 'unit',
	sitemapPages: pages,
	pagesDir: '',
	schemaPages: {},
	linkPlan: null,
	linkPlanClientLink: null,
	siteType: 'partner_business' as SiteInputs['siteType'],
	contactUrlPath: '/contact',
	homeDisplay: null,
	chrome: {
		_schema_version: '1.0.0',
		site_id: 'unit',
		nav_routes: routes,
		nav_labels: Object.fromEntries(routes.map((route) => [route, route === '/' ? 'Home' : route.slice(1).replaceAll('-', ' ')])),
		menu_label: 'Menu',
		not_found: { heading: 'Not found', body: 'Missing.', return_link: 'Home' },
		footer_line: 'Footer',
	},
});

const flatten = (entries: NavEntry[]): NavEntry[] =>
	entries.flatMap((entry) => [entry, ...flatten(entry.children)]);

// --- Frozen renders --------------------------------------------------------

const stageSite = (tag: string, siteId: string): string => {
	const runRoot = mkdtempSync(join(tmpdir(), `nav-groups-${tag}-`));
	roots.push(runRoot);
	const ctx = makeRunRoot(runRoot);
	linkOrSandboxClaude(ctx, REPO, null);
	seedChain(ctx);
	copyTree(join(SITE_PACKAGES, siteId), join(chainRoot(ctx), siteId, SITE_PACKAGE_DIR));
	rmSync(join(chainRoot(ctx), siteId, '03-ia', 'chrome-plan.json'), { force: true });
	writeHomeDisplay(join(chainRoot(ctx), siteId), 'Home ' + siteId);
	activateRunRoot(ctx);
	return join(chainRoot(ctx), siteId);
};

const withNavLinks = (siteRoot: string): void => {
	const chromePath = join(siteRoot, SITE_PACKAGE_DIR, 'chrome.html');
	writeFileSync(
		chromePath,
		readFileSync(chromePath, 'utf8').replace('{{{nav}}}', '{{{nav}}}{{{nav_links}}}'),
	);
};

const stagePersonaFor = (versionDir: string, siteRoot: string): void => {
	const schema = readJson<{
		properties: Record<
			string,
			{
				type?: string;
				const?: string;
				additionalProperties?: boolean;
				properties?: Record<string, unknown>;
			}
		>;
	}>(
		join(versionDir, 'assets', '.claude/skills/arch-define-entity/data/persona.schema.json'),
	);
	const personaPath = join(siteRoot, '01-persona', 'persona.json');
	const persona = readJson<Record<string, unknown>>(personaPath);
	const shaped = Object.fromEntries(
		Object.entries(persona).filter(([key]) => key in schema.properties),
	);
	// Same nested shaping as record-expectations stagePersonasFor: closed
	// object subschemas (editorial_identity) drop fields the frozen schema
	// predates — live personas now carry about_title.
	for (const [key, subschema] of Object.entries(schema.properties)) {
		if (subschema.type !== "object" || subschema.additionalProperties !== false) continue;
		const value = shaped[key];
		if (value === null || typeof value !== "object" || Array.isArray(value)) {
			delete shaped[key];
			continue;
		}
		shaped[key] = Object.fromEntries(
			Object.entries(value).filter(
				([nestedKey]) => nestedKey in (subschema.properties ?? {}),
			),
		);
	}
	shaped._schema_version = (schema.properties._schema_version as { const: string }).const;
	writeJson(personaPath, shaped);
};

const frozenRender = (version: string, siteRoot: string, siteId: string): void => {
	const versionDir = join(SKILL_DIR, 'renderers', version);
	stagePersonaFor(versionDir, siteRoot);
	mkdirSync(join(siteRoot, '07-build'), { recursive: true });
	const requestPath = join(siteRoot, '07-build', '.render-request.json');
	writeFileSync(
		requestPath,
		JSON.stringify({
			site_root: siteRoot,
			site_id: siteId,
			site_url: fixtureSiteUrl(siteId),
			seed: 'seed' in (readJson<{ seed?: string }>(join(siteRoot, '03-ia', 'sitemap.json')) ?? {})
				? readJson<{ seed?: string }>(join(siteRoot, '03-ia', 'sitemap.json')).seed
				: siteId,
		}),
	);
	const proc = spawnSync('bun', [join(versionDir, 'render.js'), requestPath], {
		encoding: 'utf8',
		cwd: SKILL_DIR,
	});
	rmSync(requestPath, { force: true });
	if (proc.status !== 0) {
		throw new Error(`render.js ${version} failed for ${siteId}: ${String(proc.stderr).slice(-800)}`);
	}
};

const distIndex = (siteRoot: string) =>
	parseHtml(readFileSync(join(siteRoot, '07-build', 'dist', 'index.html'), 'utf8'));

// --- Browser ---------------------------------------------------------------

let browser: Browser | null = null;
beforeAll(async () => {
	browser = await launchTestBrowser(chromium);
});
afterAll(async () => {
	await browser?.close();
	for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

// --- Tests -----------------------------------------------------------------

describe('grouped site nav', () => {
	test('criterion 2: a selected home never holds a group even with selected children', () => {
		const tree = packageNav(
			inputs(
				['/', '/a', '/a/b'],
				[page('/', null), page('/a', '/'), page('/a/b', '/a')],
			),
		);
		const home = tree.find((entry) => entry.urlPath === '/');
		expect(home).toBeDefined();
		expect(home?.children).toEqual([]);
		// /a's parent / is home: excluded from grouping, /a stays top-level.
		expect(tree.find((entry) => entry.urlPath === '/a')?.children).toEqual([]);
		expect(tree.map((entry) => entry.urlPath)).toEqual(['/', '/a', '/a/b']);
	});

	test('criterion 3: nesting is one level under the farthest selected non-home ancestor', () => {
		const tree = packageNav(
			inputs(
				['/a', '/a/b', '/a/b/c', '/x', '/a/b/c/d'],
				[
					page('/a', null),
					page('/a/b', '/a'),
					page('/a/b/c', '/a/b'),
					page('/a/b/c/d', '/a/b/c'),
					page('/x', null),
				],
			),
		);
		// /a anchors every selected descendant — one level deep, nav_routes order.
		const a = tree.find((entry) => entry.urlPath === '/a');
		expect(a?.children.map((entry) => entry.urlPath)).toEqual(['/a/b', '/a/b/c', '/a/b/c/d']);
		for (const child of a?.children ?? []) expect(child.children).toEqual([]);
		expect(tree.map((entry) => entry.urlPath)).toEqual(['/a', '/x']);
		// A selected route with no selected ancestor stays top-level.
		const orphan = packageNav(
			inputs(['/q/r', '/z'], [page('/q', null), page('/q/r', '/q'), page('/z', null)]),
		);
		expect(orphan.map((entry) => entry.urlPath)).toEqual(['/q/r', '/z']);
		expect(flatten(orphan).every((entry) => entry.children.length === 0)).toBe(true);
	});

	test('nav_routes preserves sibling order across a selected parent', () => {
		const site = loadSiteInputs(
			join(REPO, '.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/site-2'),
			'site-2',
			'https://site-2.fixture.test',
			null,
		);
		const parent = site.sitemapPages.find((entry) => entry.url_path !== '/' && site.sitemapPages.filter((child) => child.parent_url_path === entry.url_path).length >= 2)!;
		const children = site.sitemapPages.filter((entry) => entry.parent_url_path === parent.url_path).slice(0, 2);
		const routes = [children[0].url_path, parent.url_path, children[1].url_path];
		const chrome = parseChromeJson({
			...site.chrome,
			nav_routes: routes,
			nav_labels: Object.fromEntries(routes.map((route, index) => [route, `Label ${index}`])),
		}, 'site-2', { kind: 'routes', sitemap: site.sitemapPages });
		const tree = packageNav({ ...site, chrome });
		expect(tree.map((entry) => entry.urlPath)).toEqual([parent.url_path]);
		expect(tree[0].children.map((entry) => entry.urlPath)).toEqual(children.map((entry) => entry.url_path));
	});

	test('criterion 1: frozen new version renders both groups on site-1', () => {
		const siteRoot = stageSite('c1', 'site-1');
		withNavLinks(siteRoot);
		frozenRender(RENDERER_VERSION, siteRoot, 'site-1');
		const root = distIndex(siteRoot);

		const siteNav = root.querySelector('nav.site-nav');
		expect(siteNav, 'nav.site-nav present').not.toBeNull();
		const groups = siteNav?.querySelectorAll('details.site-nav-group') ?? [];
		expect(groups.length).toBe(2);
		const panelOf = (g: { querySelectorAll: (s: string) => Array<{ getAttribute: (n: string) => string | null }> }) =>
			(g.querySelectorAll('ul a') ?? []).map((a) => a.getAttribute('href') ?? '');
		const panels = groups.map(panelOf);
		// Each group: summary is the parent's nav label; panel is the parent
		// link first, then the selected children in nav_routes order.
		expect(panels).toContainEqual(['/water-heater-services', '/water-heater-services/iron-horse']);
		expect(panels).toContainEqual(['/plumbing-installation-services', '/plumbing-installation-services/poets-square']);
		const summaries = groups.map((g) => g.querySelector('summary')?.text?.trim() ?? '');
		expect(summaries).toContain('Water Heater Services');
		expect(summaries).toContain('Plumbing Installation Services');
		// Top level: the 8 other selected routes plus the 2 groups; home and
		// About carry no group. The refreshed chain seed adds /contact.
		const topUl = siteNav?.querySelector('ul');
		const topLis = (siteNav?.querySelectorAll('li') ?? []).filter((li) => li.parentNode === topUl);
		expect(topLis.length).toBe(8);
		// Order follows nav_routes: a group occupies its parent's slot.
		const topKeys = topLis.map((li) =>
			li.querySelector('details.site-nav-group') !== null
				? 'group'
				: (li.querySelector('a')?.getAttribute('href') ?? ''),
		);
		expect(topKeys).toEqual([
			'/',
			'group',
			'group',
			'/appliance-installation',
			'/awards-and-recognition',
			'/why-you-should-consider-plumbing-as-a-career',
			'/roto-rooter-jingle-turns-67',
			'/contact',
		]);
		// {{{nav}}} shows the same tree as nested lists — no details inside.
		const menu = root.querySelector('details.site-menu');
		expect(menu?.querySelectorAll('details.site-nav-group').length ?? 0).toBe(0);
		const nested = menu?.querySelectorAll('ul ul a').map((a) => a.getAttribute('href') ?? '') ?? [];
		expect(nested.sort()).toEqual([
			'/plumbing-installation-services/poets-square',
			'/water-heater-services/iron-horse',
		]);
		// scriptless-menu criteria 1+2: every group carries the shared
		// renderer-reserved name for native one-open, and no page of the dist
		// holds a <script> other than JSON-LD (the nav script is gone).
		for (const group of groups) {
			expect(group.getAttribute('name')).toBe(NAV_GROUP_NAME);
		}
		const distDir = join(siteRoot, '07-build', 'dist');
		const htmlFiles = (dir: string): string[] =>
			readdirSync(dir).flatMap((name) => {
				const abs = join(dir, name);
				return statSync(abs).isDirectory() ? htmlFiles(abs) : name.endsWith('.html') ? [abs] : [];
			});
		for (const file of htmlFiles(distDir)) {
			const html = readFileSync(file, 'utf8');
			const nonJsonLd = [...html.matchAll(/<script(?![^>]*ld\+json)[^>]*>/gi)];
			expect(nonJsonLd.length, file + ' carries no non-JSON-LD script').toBe(0);
		}
	});

	test('criterion 4: a flat selection renders identical lists to 1.13.5', () => {
		const fragments: Record<string, { nav: string; menu: string; index: string }> = {};
		for (const version of ['1.13.5', NEXT_VERSION]) {
			const siteRoot = stageSite(`c4-${version}`, 'site-2');
			withNavLinks(siteRoot);
			frozenRender(version, siteRoot, 'site-2');
			const root = distIndex(siteRoot);
			fragments[version] = {
				nav: root.querySelector('nav.site-nav')?.toString() ?? '',
				menu: root.querySelector('details.site-menu')?.toString() ?? '',
				index: readFileSync(join(siteRoot, '07-build', 'dist', 'index.html'), 'utf8'),
			};
		}
		// No selected parent-child pair on site-2: identical emission, no
		// group markup, no script — the byte-isolation lock.
		expect(fragments[NEXT_VERSION].nav).toBe(fragments['1.13.5'].nav);
		expect(fragments[NEXT_VERSION].menu).toBe(fragments['1.13.5'].menu);
		expect(fragments[NEXT_VERSION].index).not.toContain('site-nav-group');
		expect(fragments[NEXT_VERSION].nav).not.toContain('<script');
	});

	test('criterion 5: groups open exclusively through the shared name with no script', async () => {
		const site = inputs(
			['/a', '/a/b', '/c', '/c/d', '/e'],
			[page('/a', null), page('/a/b', '/a'), page('/c', null), page('/c/d', '/c'), page('/e', null)],
		);
		const html = `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body><header>${packageNavLinksHtml(packageNav(site))}</header><main><button id="elsewhere">Elsewhere</button></main></body></html>`;
		const root = mkdtempSync(join(tmpdir(), 'nav-groups-drive-'));
		roots.push(root);
		writeFileSync(join(root, 'index.html'), html);
		const server = await serveStatic(root, null);
		try {
			const page = await (browser as Browser).newPage({ viewport: { width: 1280, height: 800 } });
			await page.goto(server.origin + '/index.html');
			const groups = page.locator('details.site-nav-group');
			expect(await groups.count()).toBe(2);

			// Native open via the summary.
			await groups.nth(0).locator('summary').click();
			expect(await groups.nth(0).getAttribute('open')).not.toBeNull();

			// Escape and focus leaving no longer close the group (scriptless-menu
			// decision 5, accepted losses); the summary toggle does.
			await groups.nth(0).locator('summary').click();
			expect(await groups.nth(0).getAttribute('open')).toBeNull();

			// Opening the second group closes the first through the shared
			// name — native exclusivity, no script.
			await groups.nth(0).locator('summary').click();
			await groups.nth(1).locator('summary').click();
			await page.waitForFunction(
				() => !document.querySelectorAll('details.site-nav-group')[0].open,
				{ timeout: 3000 },
			);
			expect(await groups.nth(0).getAttribute('open')).toBeNull();
			expect(await groups.nth(1).getAttribute('open')).not.toBeNull();

			// Focus leaving the nav leaves the group open (accepted loss).
			await page.locator('#elsewhere').focus();
			expect(await groups.nth(1).getAttribute('open')).not.toBeNull();
			await page.close();
		} finally {
			await server.close();
		}
	}, 120000);

	test('criterion 9: 1.13.5 stays flat; the new version is frozen on disk', () => {
		// Frozen bundles predate this leaf: the retired 22-char label cap still
		// applies to them, so the old render runs on the pre-cap chrome copy.
		const preCapChrome = readJson<Record<string, unknown>>(
			join(REPO, '.claude', 'workspaces', 'seo', 'satellite-network', 'test', 'fixture-network', 'homepage-chain', 'seed', 'sites', 'site-1', 'chrome-pre-cap.json'),
		);
		const siteRoot = stageSite('c9', 'site-1');
		// Committed chrome (no {{{nav_links}}}): the phone menu only.
		writeJson(join(siteRoot, '04-content', 'chrome.json'), preCapChrome);
		frozenRender('1.13.5', siteRoot, 'site-1');
		const index135 = readFileSync(join(siteRoot, '07-build', 'dist', 'index.html'), 'utf8');
		expect(index135).not.toContain('site-nav-group');
		const menu135 = distIndex(siteRoot).querySelector('details.site-menu');
		expect(menu135?.querySelectorAll('ul ul').length ?? 0).toBe(0);

		// Even with {{{nav_links}}}, 1.13.5 emits no group markup.
		const siteRoot2 = stageSite('c9b', 'site-1');
		withNavLinks(siteRoot2);
		writeJson(join(siteRoot2, '04-content', 'chrome.json'), preCapChrome);
		frozenRender('1.13.5', siteRoot2, 'site-1');
		const index135b = readFileSync(join(siteRoot2, '07-build', 'dist', 'index.html'), 'utf8');
		expect(index135b).not.toContain('site-nav-group');
		expect(index135b).toContain('class="site-nav"');

		// The new frozen bundle exists complete.
		const versionDir = join(SKILL_DIR, 'renderers', NEXT_VERSION);
		expect(existsSync(join(versionDir, 'render.js'))).toBe(true);
		expect(existsSync(join(versionDir, 'closure.json'))).toBe(true);
		expect(existsSync(join(versionDir, 'runtimes.json'))).toBe(true);
		expect(
			existsSync(join(SKILL_DIR, 'test', 'fixtures', 'renderer-expectations', `${NEXT_VERSION}.json`)),
		).toBe(true);
	});
});
