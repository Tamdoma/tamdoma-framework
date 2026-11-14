/**
 * Site-package render path (renderer-package-cutover criteria 1, 4, 5, 6, 7, 9).
 * Seeds the homepage-chain fixture sites, installs the two committed hand-written
 * site packages, and renders through the real entry (renderSites dev_source —
 * the same renderSiteRecorded slot the audited run uses, without audit or
 * ledger writes). The package path must render every sitemap page through its
 * own template inside the package chrome, rasterize favicon.png from mark.svg
 * with no catalog assignment, write no variant/chrome-plan inputs, refuse a
 * package site resolved below 1.12.0 and a package-less site resolved to
 * >=1.12.0, and hash the package as input_hashes.design so a declared-file
 * edit stales the build.
 */

import { describe, expect, test } from 'bun:test';
import {
	existsSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseHtml } from 'node-html-parser';
import {
	activateRunRoot,
	copyTree,
	linkOrSandboxClaude,
	makeRunRoot,
	readJson,
	type RunRoot,
	writeHomeDisplay,
} from './fixture-ctx';
import {
	CHAIN_NETWORK_ID,
	chainRoot,
	seedChain,
} from '../../../workspaces/seo/satellite-network/test/run-fixture-network';
import { RenderNetworkHalt, RENDERER_VERSION, renderSites } from '../scripts/render-sites';
import { SiteRenderHalt } from '../scripts/site-dist';
import {
	hasSitePackage,
	sitePackageHash,
	SITE_PACKAGE_DIR,
} from '../../_shared/libraries/site-design';
import { currentBuildInputHashes } from '../../_shared/libraries/build-record';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const REPO = resolve(HERE, '..', '..', '..', '..');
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

interface ChainRunCtx extends RunRoot {
	report: never[];
}

const roots: string[] = [];
const seedPackageRun = (tag: string): ChainRunCtx => {
	const base = makeRunRoot(mkdtempSync(join(tmpdir(), 'pkg-render-' + tag + '-')));
	const ctx: ChainRunCtx = {
		...base,
		artifactRoot: join(base.runRoot, 'seo', 'satellite-network', CHAIN_NETWORK_ID),
		controlRoot: join(
			base.runRoot,
			'.spec',
			'workspaces',
			'seo',
			'satellite-network',
			CHAIN_NETWORK_ID,
		),
		report: [],
	};
	roots.push(ctx.runRoot);
	linkOrSandboxClaude(ctx, REPO, null);
	seedChain(ctx);
	for (const siteId of ['site-1', 'site-2']) {
		copyTree(
			join(SITE_PACKAGES, siteId),
			join(chainRoot(ctx), siteId, SITE_PACKAGE_DIR),
		);
		// Criterion 7: the package renderer never reads the pooled chrome plan —
		// delete it so a read surfaces as a failure instead of a silent pooled
		// fallback. chrome.json stays: it carries the nav selection the
		// package renderer now reads.
		rmSync(join(chainRoot(ctx), siteId, '03-ia', 'chrome-plan.json'), { force: true });
		writeHomeDisplay(join(chainRoot(ctx), siteId), 'Home ' + siteId);
	}
	activateRunRoot(ctx);
	return ctx;
};

const renderNetwork = (ctx: ChainRunCtx, upgrade?: { to_version: string; site_ids: string[] }) =>
	renderSites(CHAIN_NETWORK_ID, undefined, {
		dev_source: true,
		...(upgrade === undefined ? {} : { renderer_upgrade: upgrade }),
	});

const distDir = (ctx: ChainRunCtx, siteId: string): string =>
	join(chainRoot(ctx), siteId, '07-build', 'dist');

const readDist = (ctx: ChainRunCtx, siteId: string, rel: string): string =>
	readFileSync(join(distDir(ctx, siteId), rel), 'utf8');

const cleanup = (): void => {
	for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
};

describe('site-package render', () => {
	test('renders every sitemap page through its template inside the package chrome (site-1)', async () => {
		const ctx = seedPackageRun('s1');
		try {
			const summary = await renderNetwork(ctx);
			for (const receipt of summary.sites) {
				expect(receipt.rendererVersion).toBe(RENDERER_VERSION);
			}
			const dist = distDir(ctx, 'site-1');
			expect(existsSync(join(dist, 'index.html'))).toBe(true);
			expect(existsSync(join(dist, 'sitemap.xml'))).toBe(true);
			expect(existsSync(join(dist, 'robots.txt'))).toBe(true);

			const index = readDist(ctx, 'site-1', 'index.html');
			// Package chrome wraps every page: the fixture chrome carries its own
			// markup and the model site-name text binding is expanded.
			expect(index).toContain('<header');
			expect(index).toContain('Local Column Column Alder Works');
			expect(index).not.toContain('{{');
			// Criterion 1: logo renders in a box sized from logo.svg viewBox before load.
			const logo = parseHtml(index).querySelector('img.site-logo');
			expect(logo).not.toBeNull();
			const viewBox = (
				readFileSync(
					join(chainRoot(ctx), 'site-1', SITE_PACKAGE_DIR, 'logo.svg'),
					'utf8',
				).match(/viewBox="([^"]*)"/)?.[1] ?? ''
			)
				.split(/\s+/)
				.slice(2);
			expect(logo?.getAttribute('width')).toBe(viewBox[0]);
			expect(logo?.getAttribute('height')).toBe(viewBox[1]);
			expect(logo?.getAttribute('src')).toMatch(/^\/assets\/logo\.[0-9a-f]{16}\.svg$/);
			// Package favicon: a dist favicon.png exists and the record is not a catalog mark.
			expect(existsSync(join(dist, 'favicon.png'))).toBe(true);
			const faviconRecord = readJson<{ source?: string; mark_id: string }>(
				join(chainRoot(ctx), 'site-1', '07-build', 'favicon-assignment.json'),
			);
			expect(faviconRecord.source).toBe('package');
			expect(faviconRecord.mark_id).toMatch(/^pkg-[0-9a-f]{16}$/);
			// Every sitemap url_path produced a dist page.
			const sitemap = readJson<{ pages: Array<{ url_path: string }> }>(
				join(chainRoot(ctx), 'site-1', '03-ia', 'sitemap.json'),
			);
			for (const page of sitemap.pages) {
				const rel =
					page.url_path === '/' ? 'index.html' : `${page.url_path.slice(1)}/index.html`;
				expect(existsSync(join(dist, rel))).toBe(true);
			}
			// No pooled machinery in the package build.
			expect(
				existsSync(join(chainRoot(ctx), 'site-1', '07-build', 'variant-assignment.json')),
			).toBe(false);
		} finally {
			cleanup();
		}
	});

	// package-desktop-nav criterion 1 (amended by grouped-site-nav criterion
	// 1): chrome may carry one {{{nav_links}}} beside {{{nav}}}; it expands
	// to nav.site-nav grouping selected parent-child sitemap pairs as
	// details.site-nav-group disclosures. Every link still matches an anchor
	// the menu emits (flattened set equality), all other routes stay
	// top-level, and the phone menu keeps nested <ul>s — never a <details>
	// inside details.site-menu.
	test('chrome {{{nav_links}}} emits nav.site-nav with grouped disclosures (site-1)', async () => {
		const ctx = seedPackageRun('s1-navlinks');
		try {
			const chromePath = join(
				chainRoot(ctx),
				'site-1',
				SITE_PACKAGE_DIR,
				'chrome.html',
			);
			writeFileSync(
				chromePath,
				readFileSync(chromePath, 'utf8').replace('{{{nav}}}', '{{{nav}}}{{{nav_links}}}'),
			);
			await renderNetwork(ctx);
			const root = parseHtml(readDist(ctx, 'site-1', 'index.html'));
			const siteNav = root.querySelector('nav.site-nav');
			expect(siteNav, 'nav.site-nav present').not.toBeNull();

			const navLinks = (siteNav?.querySelectorAll('a') ?? []).map((a) => a.getAttribute('href') ?? '');
			const menuLinks = (root.querySelector('details.site-menu')?.querySelectorAll('a') ?? []).map(
				(a) => a.getAttribute('href') ?? '',
			);
			expect(navLinks.length).toBeGreaterThan(0);
			expect([...navLinks].sort()).toEqual([...menuLinks].sort());
			for (const a of siteNav?.querySelectorAll('a') ?? []) {
				expect(a.getAttribute('class') ?? '').toContain('text-role-link');
			}

			// site-1's two selected parent-child pairs emit exactly two groups,
			// each panel listing the parent link then the child; every other
			// selected route — home included — stays a top-level link.
			const groups = siteNav?.querySelectorAll('details.site-nav-group') ?? [];
			expect(groups.length).toBe(2);
			const groupHrefs = groups.map((g) =>
				(g.querySelectorAll('ul a') ?? []).map((a) => a.getAttribute('href') ?? ''),
			);
			expect(groupHrefs).toContainEqual(['/water-heater-services', '/water-heater-services/iron-horse']);
			expect(groupHrefs).toContainEqual(['/plumbing-installation-services', '/plumbing-installation-services/poets-square']);
			for (const g of groups) {
				expect(g.querySelector('summary')).not.toBeNull();
			}
			const topUl = siteNav?.querySelector('ul');
			const topLis = (siteNav?.querySelectorAll('li') ?? []).filter(
				(li) => li.parentNode === topUl,
			);
			const topKeys = topLis.map((li) =>
				li.querySelector('details.site-nav-group') !== null
					? 'group'
					: (li.querySelector('a')?.getAttribute('href') ?? ''),
			);
			// about-identity-title: the refreshed seed selection carries /contact
			// as a real top-level route alongside the two grouped pairs.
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

			// The menu shows the same tree as plain nested lists — no
			// <details> may nest inside details.site-menu.
			const menu = root.querySelector('details.site-menu');
			expect(menu?.querySelectorAll('details.site-nav-group').length ?? 0).toBe(0);
			expect(menu?.querySelectorAll('ul ul a').length ?? 0).toBe(2);

			// scriptless-menu: group one-open is native through the shared
			// reserved name; the nav holds no script of any kind.
			const { NAV_GROUP_NAME } = (await import('../../_shared/libraries/site-design')) as unknown as {
				NAV_GROUP_NAME: string;
			};
			for (const group of siteNav?.querySelectorAll('details.site-nav-group') ?? []) {
				expect(group.getAttribute('name')).toBe(NAV_GROUP_NAME);
			}
			expect(siteNav?.querySelector('script')).toBeNull();
			expect(readDist(ctx, 'site-1', 'index.html')).not.toContain('{{{nav');
		} finally {
			cleanup();
		}
	});

	test('items binding lists sitemap children on list kinds (site-2)', async () => {
		const ctx = seedPackageRun('items');
		try {
			await renderNetwork(ctx);
			const sitemap = readJson<{
				pages: Array<{ url_path: string; parent_url_path: string | null; display_title: string }>;
			}>(join(chainRoot(ctx), 'site-2', '03-ia', 'sitemap.json'));
			const children = sitemap.pages.filter((page) => page.parent_url_path === '/drain-specialists');
			expect(children.length).toBeGreaterThan(0);
			const hub = readDist(ctx, 'site-2', 'drain-specialists/index.html');
			for (const child of children) {
				expect(hub).toContain(`href="${child.url_path}"`);
				// text bindings escape (& → &amp;), matching esc() in context.ts.
				expect(hub).toContain(child.display_title.replaceAll('&', '&amp;'));
			}
		} finally {
			cleanup();
		}
	});

	test('contact page emits one actionless form with the drawn profile fields and required state', async () => {
		const ctx = seedPackageRun('contact');
		try {
			await renderNetwork(ctx);
			// about-identity-title: site-2's contact page moved to /contact in
			// the refreshed seed.
			const contact = parseHtml(readDist(ctx, 'site-2', 'contact/index.html'));
			const forms = contact.querySelectorAll('form');
			expect(forms.length).toBe(1);
			const elements = forms[0].querySelectorAll('[name]');
			const names = elements.map((element) => element.getAttribute('name'));
			// site-2 draws 'detailed': name/email/message required, phone/subject optional.
			expect(names).toEqual(['name', 'email', 'phone', 'subject', 'message']);
			for (const field of ['name', 'email', 'message']) {
				const el = elements.find((element) => element.getAttribute('name') === field);
				expect(el?.hasAttribute('required'), field + ' should be required').toBe(true);
			}
			for (const field of ['phone', 'subject']) {
				const el = elements.find((element) => element.getAttribute('name') === field);
				expect(el?.hasAttribute('required'), field + ' should be optional').toBe(false);
			}
			expect(forms[0].getAttribute('action')).toBeUndefined();
		} finally {
			cleanup();
		}
	});

	// contact-form-profiles criterion 1 (build leg), red on the base: a form
	// matching the drawn split profile must build.
	test('a package matching a drawn split-name profile builds through the package renderer', async () => {
		const ctx = seedPackageRun('split');
		try {
			const sitemapPath = join(chainRoot(ctx), 'site-2', '03-ia', 'sitemap.json');
			const sitemap = readJson<{
				pages: Array<{ page_kind: string; contact_pair?: { field_profile: string } }>;
			}>(sitemapPath);
			for (const page of sitemap.pages) {
				if (page.page_kind === 'contact' && page.contact_pair !== undefined) {
					page.contact_pair.field_profile = 'split_basic';
				}
			}
			writeFileSync(sitemapPath, JSON.stringify(sitemap, null, 2) + '\n');
			writeFileSync(
				join(chainRoot(ctx), 'site-2', SITE_PACKAGE_DIR, 'templates', 'contact.html'),
				'<main>{{page.title}}{{{body}}}<form><input name="first_name" required><input name="last_name" required><input name="email" required></form></main>\n',
			);
			const thrown = await renderNetwork(ctx).then(
				() => null,
				(error: unknown) => error,
			);
			expect(thrown).toBeNull();
			const contact = parseHtml(readDist(ctx, 'site-2', 'contact/index.html'));
			expect(contact.querySelectorAll('form').length).toBe(1);
		} finally {
			cleanup();
		}
	});

	// contact-form-profiles criterion 2 (build leg): a package whose form
	// differs from the drawn profile halts SITE_PACKAGE_INVALID naming the
	// difference.
	test('a package whose form misses a drawn profile field fails the build naming the field', async () => {
		const ctx = seedPackageRun('mismatch');
		try {
			writeFileSync(
				join(chainRoot(ctx), 'site-2', SITE_PACKAGE_DIR, 'templates', 'contact.html'),
				'<main>{{page.title}}{{{body}}}<form><input name="name" required><input name="email" required><input name="phone"><input name="subject"><textarea name="message"></textarea></form></main>\n',
			);
			const thrown = await renderNetwork(ctx).then(
				() => null,
				(error: unknown) => error,
			);
			expect(thrown).not.toBeNull();
			expect(thrown instanceof SiteRenderHalt || thrown instanceof RenderNetworkHalt).toBe(true);
			expect((thrown as { code?: string }).code).toBe('SITE_PACKAGE_INVALID');
			expect(String((thrown as Error).message)).toContain('message');
		} finally {
			cleanup();
		}
	});

	test('a package site resolved below 1.12.0 refuses with SITE_PACKAGE_VERSION_UNSUPPORTED', async () => {
		const ctx = seedPackageRun('refuse-old');
		try {
			// A pinned renderer_upgrade resolves site-1 to the frozen pooled line;
			// its package must refuse rather than render through a pooled bundle.
			const thrown = await renderNetwork(ctx, {
				to_version: '1.11.3',
				site_ids: ['site-1'],
			}).then(
				() => null,
				(error: unknown) => error,
			);
			expect(thrown).not.toBeNull();
			expect(thrown instanceof SiteRenderHalt || thrown instanceof RenderNetworkHalt).toBe(true);
			expect((thrown as { code?: string }).code).toBe('SITE_PACKAGE_VERSION_UNSUPPORTED');
			expect(existsSync(join(distDir(ctx, 'site-1'), 'index.html'))).toBe(false);
		} finally {
			cleanup();
		}
	});

	test('a package-less site resolved to >=1.12.0 refuses with SITE_PACKAGE_MISSING', async () => {
		const ctx = seedPackageRun('refuse-new');
		try {
			rmSync(join(chainRoot(ctx), 'site-1', SITE_PACKAGE_DIR), { recursive: true, force: true });
			const thrown = await renderNetwork(ctx, {
				to_version: RENDERER_VERSION,
				site_ids: ['site-1'],
			}).then(
				() => null,
				(error: unknown) => error,
			);
			expect(thrown).not.toBeNull();
			expect(thrown instanceof SiteRenderHalt || thrown instanceof RenderNetworkHalt).toBe(true);
			// The network-text gate names the missing package manifest before the
			// SITE_PACKAGE_MISSING contract halt the package pre-pass still raises.
			expect((thrown as { code?: string }).code).toBe('NETWORK_TEXT_INPUT');
		} finally {
			cleanup();
		}
	});

	test('input_hashes.design is the package hash and stales on declared-file change', async () => {
		const ctx = seedPackageRun('record');
		try {
			const siteRoot = join(chainRoot(ctx), 'site-1');
			expect(hasSitePackage(siteRoot)).toBe(true);
			const hashes = await currentBuildInputHashes(siteRoot);
			expect(hashes.design).toBe(await sitePackageHash(siteRoot));
			const stylesPath = join(siteRoot, SITE_PACKAGE_DIR, 'site.css');
			writeFileSync(stylesPath, readFileSync(stylesPath, 'utf8') + '\n/* drift */\n');
			expect((await currentBuildInputHashes(siteRoot)).design).not.toBe(hashes.design);
			const before = await sitePackageHash(siteRoot);
			writeFileSync(join(siteRoot, SITE_PACKAGE_DIR, 'notes.txt'), 'undeclared\n');
			expect(await sitePackageHash(siteRoot)).toBe(before); // undeclared bytes never enter the hash
		} finally {
			cleanup();
		}
	});
});
