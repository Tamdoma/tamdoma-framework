/**
 * Frozen 1.12.0 bundle contents (renderer-package-cutover criteria 1, 7):
 * the package renderer ships as a frozen bundle carrying none of the pooled
 * machinery — no modules.json, profile files, font pool, catalog favicon/logo
 * assets or bootstrap data — and the same bundle renders a package site.
 */

import { describe, expect, test } from 'bun:test';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import {
	activateRunRoot,
	copyTree,
	linkOrSandboxClaude,
	makeRunRoot,
	readJson,
	writeHomeDisplay,
	writeJson,
} from './fixture-ctx';
import {
	CHAIN_NETWORK_ID,
	chainRoot,
	seedChain,
} from '../../../workspaces/seo/satellite-network/test/run-fixture-network';
import { SITE_PACKAGE_DIR } from '../../_shared/libraries/site-design';
import { RENDERER_VERSION, resolveRendererVersion } from '../scripts/render-sites';
import { parse as parseHtml } from 'node-html-parser';
import {
	BUILD_RECORD_SCHEMA_VERSION,
	currentBuildInputHashes,
	writeBuildRecord,
} from '../../_shared/libraries/build-record';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const SKILL_DIR = resolve(HERE, '..');
const REPO = resolve(SKILL_DIR, '..', '..', '..');
const VERSION_DIR = join(SKILL_DIR, 'renderers', RENDERER_VERSION);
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

const BANNED = [
	'modules.json',
	'profiles.json',
	'fonts.json',
	'header-measurements.json',
];

const walk = (root: string, base = ''): string[] =>
	!existsSync(root)
		? []
		: readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
				const full = join(root, entry.name);
				return entry.isDirectory()
					? walk(full, join(base, entry.name))
					: [join(base, entry.name)];
			});

// package-desktop-nav: stage site-1's committed package the way the other
// cases do, then spawn a frozen bundle's render.js for it.
const frozenRender = (version: string, siteRoot: string, siteUrl: string, seed: string): void => {
	mkdirSync(join(siteRoot, '07-build'), { recursive: true });
	const requestPath = join(siteRoot, '07-build', '.render-request.json');
	writeFileSync(
		requestPath,
		JSON.stringify({ site_root: siteRoot, site_id: 'site-1', site_url: siteUrl, seed }),
	);
	const proc = spawnSync('bun', [join(SKILL_DIR, 'renderers', version, 'render.js'), requestPath], {
		encoding: 'utf8',
		cwd: SKILL_DIR,
	});
	if (proc.status !== 0) {
		throw new Error(`render.js ${version} failed: ${String(proc.stderr).slice(-800)}`);
	}
};

const SITE1_URL = 'https://valleyrouteplumbing.example';

describe('frozen RENDERER_VERSION bundle', () => {
	test('ships no pooled machinery', () => {
		const files = walk(VERSION_DIR);
		for (const banned of BANNED) {
			expect(files).not.toContain(banned);
		}
		expect(files.some((name) => name.startsWith('fonts/'))).toBe(false);
		expect(files.some((name) => name.includes('logo-templates'))).toBe(false);
		expect(files.some((name) => name.includes('favicon-marks'))).toBe(false);
		expect(files.some((name) => name.includes('prompt-components'))).toBe(false);
		expect(files.some((name) => name.includes('slot-plan'))).toBe(false);
		expect(files.some((name) => name.includes('background-'))).toBe(false);
		expect(files).toContain('render.js');
		expect(files).toContain('closure.json');
		expect(files).toContain('runtimes.json');
	});

	test('a recordless package site resolves to RENDERER_VERSION and renders through its frozen render.js', async () => {
		const runRoot = mkdtempSync(join(tmpdir(), 'package-freeze-'));
		try {
			const ctx = makeRunRoot(runRoot);
			linkOrSandboxClaude(ctx, REPO, null);
			seedChain(ctx);
			copyTree(join(SITE_PACKAGES, 'site-1'), join(chainRoot(ctx), 'site-1', SITE_PACKAGE_DIR));
			rmSync(join(chainRoot(ctx), 'site-1', '03-ia', 'chrome-plan.json'), { force: true });
			writeHomeDisplay(join(chainRoot(ctx), 'site-1'), 'Home site-1');
			// chrome.json stays: the seed ships a valid one and the new version
			// requires it (package-output-signatures).
			activateRunRoot(ctx);
			const siteRoot = join(chainRoot(ctx), 'site-1');
			// No upgrade intent and no build record: the resolver returns the
			// current version and the frozen bundle emits the site (criterion 3a).
			await expect(
				resolveRendererVersion({ siteRoot, siteId: 'site-1' }),
			).resolves.toBe(RENDERER_VERSION);
			mkdirSync(join(siteRoot, '07-build'), { recursive: true });
			const requestPath = join(siteRoot, '07-build', '.render-request.json');
			writeFileSync(
				requestPath,
				JSON.stringify({
					site_root: siteRoot,
					site_id: 'site-1',
					site_url: 'https://valleyrouteplumbing.example',
					seed: 'site-1',
				}),
			);
			const proc = spawnSync('bun', [join(VERSION_DIR, 'render.js'), requestPath], {
				encoding: 'utf8',
				// #494: sibling test files chdir into run roots they delete; never
				// inherit the shared process cwd.
				cwd: SKILL_DIR,
			});
			expect(proc.status).toBe(0);
			const out = JSON.parse(proc.stdout.trim().split('\n').pop() ?? '') as {
				renderer_version?: string;
			};
			expect(out.renderer_version).toBe(RENDERER_VERSION);
			const index = readFileSync(join(siteRoot, '07-build', 'dist', 'index.html'), 'utf8');
			expect(index).toContain('<header');
			expect(index).not.toContain('{{');
		} finally {
			rmSync(runRoot, { recursive: true, force: true });
		}
	});

	// package-desktop-nav criterion 1 (amended by grouped-site-nav): the new
	// bundle expands {{{nav_links}}} to nav.site-nav grouping selected
	// parent-child pairs into details.site-nav-group disclosures whose
	// flattened anchors equal the menu's; the group script rides inside the
	// nav (renderer-owned, emitted only because groups exist).
	test('frozen RENDERER_VERSION expands {{{nav_links}}} to nav.site-nav with grouped disclosures', async () => {
		const runRoot = mkdtempSync(join(tmpdir(), 'package-freeze-navlinks-'));
		try {
			const ctx = makeRunRoot(runRoot);
			linkOrSandboxClaude(ctx, REPO, null);
			seedChain(ctx);
			copyTree(join(SITE_PACKAGES, 'site-1'), join(chainRoot(ctx), 'site-1', SITE_PACKAGE_DIR));
			rmSync(join(chainRoot(ctx), 'site-1', '03-ia', 'chrome-plan.json'), { force: true });
			writeHomeDisplay(join(chainRoot(ctx), 'site-1'), 'Home site-1');
			activateRunRoot(ctx);
			const siteRoot = join(chainRoot(ctx), 'site-1');
			const chromePath = join(siteRoot, SITE_PACKAGE_DIR, 'chrome.html');
			writeFileSync(
				chromePath,
				readFileSync(chromePath, 'utf8').replace('{{{nav}}}', '{{{nav}}}{{{nav_links}}}'),
			);
			frozenRender(RENDERER_VERSION, siteRoot, SITE1_URL, 'site-1');
			const index = readFileSync(join(siteRoot, '07-build', 'dist', 'index.html'), 'utf8');
			const root = parseHtml(index);
			const siteNav = root.querySelector('nav.site-nav');
			expect(siteNav, 'nav.site-nav present').not.toBeNull();
			const navLinks = siteNav?.querySelectorAll('a').map((a) => a.getAttribute('href') ?? '') ?? [];
			const menuLinks = root.querySelector('details.site-menu')?.querySelectorAll('a').map((a) => a.getAttribute('href') ?? '') ?? [];
			expect(navLinks.length).toBeGreaterThan(0);
			expect([...navLinks].sort()).toEqual([...menuLinks].sort());
			expect(siteNav?.querySelectorAll('details.site-nav-group').length ?? 0).toBe(2);
			// scriptless-menu: every group carries the reserved name for native
			// one-open; the nav holds no script of any kind.
			const { NAV_GROUP_NAME } = (await import('../../_shared/libraries/site-design')) as unknown as {
				NAV_GROUP_NAME: string;
			};
			for (const group of siteNav?.querySelectorAll('details.site-nav-group') ?? []) {
				expect(group.getAttribute('name')).toBe(NAV_GROUP_NAME);
			}
			expect(siteNav?.querySelector('script')).toBeNull();
		} finally {
			rmSync(runRoot, { recursive: true, force: true });
		}
	});

	// package-desktop-nav criterion 4: a package that never uses {{{nav_links}}}
	// is unaffected by the binding — under the same version the {{{nav_links}}}
	// variant differs only by the inserted <nav class="site-nav"> element.
	// package-output-signatures F2 correction: cross-version byte identity can
	// no longer hold once the same RENDERER_VERSION also carries output changes
	// (stylesheet banners, chrome 404, share tags); comparing the two package
	// variants inside one version isolates the nav binding itself.
	test('frozen RENDERER_VERSION adds only nav.site-nav for a {{{nav_links}}} package', async () => {
		const dists: Array<Record<string, string>> = [];
		for (const withNavLinks of [false, true]) {
			const runRoot = mkdtempSync(join(tmpdir(), 'package-freeze-diff-'));
			try {
				const ctx = makeRunRoot(runRoot);
				linkOrSandboxClaude(ctx, REPO, null);
				seedChain(ctx);
				copyTree(join(SITE_PACKAGES, 'site-1'), join(chainRoot(ctx), 'site-1', SITE_PACKAGE_DIR));
				rmSync(join(chainRoot(ctx), 'site-1', '03-ia', 'chrome-plan.json'), { force: true });
				writeHomeDisplay(join(chainRoot(ctx), 'site-1'), 'Home site-1');
				activateRunRoot(ctx);
				const siteRoot = join(chainRoot(ctx), 'site-1');
				if (withNavLinks) {
					const chromePath = join(siteRoot, SITE_PACKAGE_DIR, 'chrome.html');
					writeFileSync(
						chromePath,
						readFileSync(chromePath, 'utf8').replace('{{{nav}}}', '{{{nav}}}{{{nav_links}}}'),
					);
				}
				frozenRender(RENDERER_VERSION, siteRoot, SITE1_URL, 'site-1');
				const distDir = join(siteRoot, '07-build', 'dist');
				dists.push(
					Object.fromEntries(
						walk(distDir).map((rel) => [rel, readFileSync(join(distDir, rel), 'utf8')]),
					),
				);
			} finally {
				rmSync(runRoot, { recursive: true, force: true });
			}
		}
		const [stock, withNav] = dists;
		expect(Object.keys(withNav).sort()).toEqual(Object.keys(stock).sort());
		const NAV_SITE_RE = /<nav class="site-nav">.*?<\/nav>/;
		let navInserted = 0;
		for (const rel of Object.keys(stock)) {
			if (withNav[rel] === stock[rel]) continue;
			const stripped = withNav[rel].replace(NAV_SITE_RE, '');
			expect(stripped, rel).toBe(stock[rel]);
			navInserted++;
		}
		// The binding has to actually fire somewhere, or the whole check is vacuous.
		expect(navInserted).toBeGreaterThan(0);
	});

	test('a build-record pin keeps its renderer unless the site is named in an upgrade', async () => {
		const runRoot = mkdtempSync(join(tmpdir(), 'package-freeze-pin-'));
		try {
			const ctx = makeRunRoot(runRoot);
			linkOrSandboxClaude(ctx, REPO, null);
			seedChain(ctx);
			const siteRoot = join(chainRoot(ctx), 'site-1');
			activateRunRoot(ctx);
			mkdirSync(join(siteRoot, '07-build'), { recursive: true });
			await writeBuildRecord(siteRoot, {
				_schema_version: BUILD_RECORD_SCHEMA_VERSION,
				site_id: 'site-1',
				renderer_version: '1.12.1',
				site_url: 'https://site-1.fixture.test',
				dist_tree_hash:
					'0000000000000000000000000000000000000000000000000000000000000000',
				input_hashes: await currentBuildInputHashes(siteRoot),
				built_at: '2026-05-10T12:00:00.000Z',
			});
			// Criterion 3: the record pin wins over RENDERER_VERSION...
			await expect(
				resolveRendererVersion({ siteRoot, siteId: 'site-1' }),
			).resolves.toBe('1.12.1');
			// ...for every site an upgrade does not name...
			await expect(
				resolveRendererVersion({
					siteRoot,
					siteId: 'site-1',
					upgrade: { to_version: RENDERER_VERSION, site_ids: ['site-2'] },
				}),
			).resolves.toBe('1.12.1');
			// ...and only an explicit upgrade naming the site moves it.
			await expect(
				resolveRendererVersion({
					siteRoot,
					siteId: 'site-1',
					upgrade: { to_version: RENDERER_VERSION, site_ids: ['site-1'] },
				}),
			).resolves.toBe(RENDERER_VERSION);
		} finally {
			rmSync(runRoot, { recursive: true, force: true });
		}
	});
});
