/**
 * Site-package render path (renderer-package-cutover criteria 1, 4, 5, 6, 7, 9).
 * Seeds the homepage-chain fixture sites, installs the two committed hand-written
 * site packages, and renders through the real pipeline entry (renderSiteDist).
 * The package path must render every sitemap page through its own template
 * inside the package chrome, rasterize favicon.png from mark.svg with no
 * catalog assignment, write no variant/chrome-plan inputs, refuse a package
 * site pinned below 1.12.0 and a package-less site resolved to >=1.12.0, and
 * hash the package as input_hashes.design so a declared-file edit stales the build.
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
	writeJson,
	type RunRoot,
} from './fixture-ctx';
import {
	CHAIN_NETWORK_ID,
	chainRoot,
	seedChain,
} from '../../../workspaces/seo/satellite-network/test/run-fixture-network';
import { RENDERER_VERSION } from '../scripts/render-sites';
import { SiteRenderHalt, renderSiteDist } from '../scripts/site-dist';
import {
	hasSitePackage,
	sitePackageHash,
	SITE_PACKAGE_DIR,
} from '../../_shared/libraries/site-design';
import { currentBuildInputHashes } from '../../_shared/libraries/build-record';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const REPO = resolve(HERE, '..', '..', '..');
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
const SITE_URLS: Record<string, string> = {
	'site-1': 'https://valleyrouteplumbing.example',
	'site-2': 'https://tucsonplumbingscout.example',
};

const roots: string[] = [];
const seedPackageRun = (tag: string): RunRoot => {
	const ctx = makeRunRoot(mkdtempSync(join(tmpdir(), 'pkg-render-' + tag + '-')));
	roots.push(ctx.runRoot);
	linkOrSandboxClaude(ctx, REPO, null);
	seedChain(ctx);
	for (const siteId of ['site-1', 'site-2']) {
		copyTree(
			join(SITE_PACKAGES, siteId),
			join(chainRoot(ctx), siteId, SITE_PACKAGE_DIR),
		);
		// Criterion 7: the package renderer never reads these — delete them so a
		// read surfaces as a failure instead of a silent pooled fallback.
		rmSync(join(chainRoot(ctx), siteId, '03-ia', 'chrome-plan.json'), { force: true });
		rmSync(join(chainRoot(ctx), siteId, '04-content', 'chrome.json'), { force: true });
	}
	activateRunRoot(ctx);
	return ctx;
};

const renderPackageSite = async (ctx: RunRoot, siteId: string, rendererVersion?: string) =>
	renderSiteDist({
		siteId,
		siteRoot: join(chainRoot(ctx), siteId),
		siteUrl: SITE_URLS[siteId] as string,
		...(rendererVersion === undefined ? {} : { rendererVersion }),
	});

const readDist = (ctx: RunRoot, siteId: string, rel: string): string =>
	readFileSync(join(chainRoot(ctx), siteId, '07-build', 'dist', rel), 'utf8');

const cleanup = (): void => {
	for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
};

describe('site-package render', () => {
	test('renders every sitemap page through its template inside the package chrome (site-1)', async () => {
		const ctx = seedPackageRun('s1');
		try {
			const out = await renderPackageSite(ctx, 'site-1');
			expect(out.rendererVersion).toBe(RENDERER_VERSION);
			const dist = join(chainRoot(ctx), 'site-1', '07-build', 'dist');
			expect(existsSync(join(dist, 'index.html'))).toBe(true);
			expect(existsSync(join(dist, 'sitemap.xml'))).toBe(true);
			expect(existsSync(join(dist, 'robots.txt'))).toBe(true);

			const index = readDist(ctx, 'site-1', 'index.html');
			// Package chrome wraps every page: the fixture chrome carries its own
			// markup and the model site name text binding is expanded.
			expect(index).toContain('<header');
			expect(index).toContain('site-1');
			expect(index).not.toContain('{{');
			// Criterion 1: logo renders in a box sized from logo.svg viewBox before load.
			const logo = parseHtml(index).querySelector('img.site-logo');
			expect(logo).not.toBeNull();
			const viewBox = (
				parseHtml(
					readFileSync(
						join(chainRoot(ctx), 'site-1', SITE_PACKAGE_DIR, 'logo.svg'),
						'utf8',
					),
				).querySelector('svg')?.getAttribute('viewBox') ?? ''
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
			expect(existsSync(join(chainRoot(ctx), 'site-1', '07-build', 'variant-assignment.json'))).toBe(false);
		} finally {
			cleanup();
		}
	});

	test('items binding lists sitemap children on list kinds (site-2)', async () => {
		const ctx = seedPackageRun('items');
		try {
			await renderPackageSite(ctx, 'site-2');
			const sitemap = readJson<{
				pages: Array<{ url_path: string; parent_url_path: string | null; display_title: string }>;
			}>(join(chainRoot(ctx), 'site-2', '03-ia', 'sitemap.json'));
			const childrenOf = (parent: string) =>
				sitemap.pages.filter((page) => page.parent_url_path === parent);
			const hub = readDist(ctx, 'site-2', 'drain-specialists/index.html');
			const children = childrenOf('/drain-specialists');
			expect(children.length).toBeGreaterThan(0);
			for (const child of children) {
				expect(hub).toContain(`href="${child.url_path}"`);
				expect(hub).toContain(child.display_title);
			}
		} finally {
			cleanup();
		}
	});

	test('contact page emits one actionless form with the named fields', async () => {
		const ctx = seedPackageRun('contact');
		try {
			await renderPackageSite(ctx, 'site-2');
			const contact = parseHtml(readDist(ctx, 'site-2', '24-7-services/index.html'));
			const forms = contact.querySelectorAll('form');
			expect(forms.length).toBe(1);
			const names = forms[0]
				.querySelectorAll('[name]')
				.map((element) => element.getAttribute('name'));
			for (const field of ['name', 'email', 'message']) expect(names).toContain(field);
			expect(forms[0].getAttribute('action')).toBeUndefined();
		} finally {
			cleanup();
		}
	});

	test('a package site resolved below 1.12.0 refuses with SITE_PACKAGE_VERSION_UNSUPPORTED', async () => {
		const ctx = seedPackageRun('refuse-old');
		try {
			const thrown = await renderPackageSite(ctx, 'site-1', '1.11.3').then(
				() => null,
				(error: unknown) => error,
			);
			expect(thrown).not.toBeNull();
			expect((thrown as SiteRenderHalt).code).toBe('SITE_PACKAGE_VERSION_UNSUPPORTED');
			expect(existsSync(join(chainRoot(ctx), 'site-1', '07-build', 'dist'))).toBe(false);
		} finally {
			cleanup();
		}
	});

	test('a package-less site resolved to >=1.12.0 refuses with SITE_PACKAGE_MISSING', async () => {
		const ctx = seedPackageRun('refuse-new');
		try {
			rmSync(join(chainRoot(ctx), 'site-1', SITE_PACKAGE_DIR), { recursive: true, force: true });
			const thrown = await renderPackageSite(ctx, 'site-1', RENDERER_VERSION).then(
				() => null,
				(error: unknown) => error,
			);
			expect(thrown).not.toBeNull();
			expect(thrown instanceof SiteRenderHalt || thrown instanceof Error).toBe(true);
			expect((thrown as { code?: string }).code).toBe('SITE_PACKAGE_MISSING');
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
			writeFileSync(join(siteRoot, SITE_PACKAGE_DIR, 'notes.txt'), 'undeclared\n');
			const afterUndeclared = await currentBuildInputHashes(siteRoot);
			expect(afterUndeclared.design).not.toBe(hashes.design); // drifted declared file still recorded
			const before = await sitePackageHash(siteRoot);
			writeFileSync(join(siteRoot, SITE_PACKAGE_DIR, 'notes.txt'), 'undeclared changed\n');
			expect(await sitePackageHash(siteRoot)).toBe(before); // undeclared bytes never enter the hash
		} finally {
			cleanup();
		}
	});
});
