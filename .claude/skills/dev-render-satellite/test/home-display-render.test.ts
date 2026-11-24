/**
 * Home display render (home-display-render leaf, criteria 1-5). A package
 * home route takes `<title>`/og:title/{{page.title}} from
 * 04-content/home-display.json's headline, `{{{display.lines}}}` renders the
 * sidecar's 0-3 lines escaped and empty on the 404 fallback, a missing
 * sidecar halts INPUT_MISSING and an invalid one surfaces
 * HOME_DISPLAY_INVALID, the photo-section card gets a zero-specificity
 * default padding with first/last-child margin resets, and the new frozen
 * bundle renders the same sidecar bytes. Stages committed homepage-chain
 * sites + packages like package-nav-groups/site-dist-frontmatter.
 */

import { describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import {
	cpSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseHtml } from 'node-html-parser';
import {
	chainRoot,
	seedChain,
} from '../../../workspaces/seo/satellite-network/test/run-fixture-network';
import {
	linkOrSandboxClaude,
	makeRunRoot,
	readJson,
	writeJson,
} from './fixture-ctx';
import { renderSiteDist } from '../scripts/site-dist';
import { RENDERER_VERSION } from '../scripts/render-sites';
import { SITE_PACKAGE_DIR } from '../../_shared/libraries/site-design';
import { stagePersonasFor } from '../../_shared/libraries/frozen-bundle-inputs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const SKILL_DIR = resolve(HERE, '..');
const REPO = resolve(SKILL_DIR, '..', '..', '..');
const CHAIN = join(REPO, '.claude', 'workspaces', 'seo', 'satellite-network', 'test', 'fixture-network', 'homepage-chain');
const SITE_PACKAGES = join(CHAIN, 'site-packages');
const CHECK_CLI = join(REPO, '.claude', 'skills', '_shared', 'scripts', 'check-site-design.ts');
const SITE_URL = 'https://site-1.fixture.test';

const HEADLINE = 'Tucson plumbing, planned past the next fix';
const BRAND = 'Local Column Column Alder Works';
const LINES = [
	'A long-view guide to how a house ages and which systems ask for attention at each stage.',
	'We show the range, the warning signs and the questions worth asking, not a promised lifespan.',
	'Start with the service page closest to the system you are watching.',
];

const roots: string[] = [];
const cleanup = (): void => {
	for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
};

/** The recorded s1-display-copy sidecar, verbatim, staged into a site root. */
const seedRecordedSidecar = (siteRoot: string, siteId: string): void => {
	cpSync(
		join(CHAIN, 'recordings', 's1-display-copy', siteId, '04-content', 'home-display.json'),
		join(siteRoot, '04-content', 'home-display.json'),
	);
};

/** One staged chain site + committed package + recorded sidecar. */
const stageChainSite = (
	tag: string,
	siteId: 'site-1' | 'site-2',
	opts?: { sidecar?: boolean | Record<string, unknown>; homeTemplate?: string },
): { siteRoot: string; pkgDir: string } => {
	const runRoot = mkdtempSync(join(tmpdir(), 'home-display-' + tag + '-'));
	roots.push(runRoot);
	const ctx = makeRunRoot(runRoot);
	linkOrSandboxClaude(ctx, REPO, null);
	const runCtx = { ...ctx, report: [] };
	seedChain(runCtx);
	const siteRoot = join(chainRoot(runCtx), siteId);
	const pkgDir = join(siteRoot, SITE_PACKAGE_DIR);
	cpSync(join(SITE_PACKAGES, siteId), pkgDir, { recursive: true });
	rmSync(join(siteRoot, '03-ia', 'chrome-plan.json'), { force: true });
	if (opts?.sidecar !== false) {
		if (typeof opts?.sidecar === 'object') {
			writeJson(join(siteRoot, '04-content', 'home-display.json'), opts.sidecar);
		} else {
			seedRecordedSidecar(siteRoot, siteId);
		}
	}
	if (opts?.homeTemplate !== undefined) {
		writeFileSync(join(pkgDir, 'templates', 'home.html'), opts.homeTemplate);
	}
	return { siteRoot, pkgDir };
};

const render = async (siteRoot: string, siteId = 'site-1') =>
	renderSiteDist({
		siteId,
		siteRoot,
		siteUrl: SITE_URL,
		seed: 'seed' in (readJson<{ seed?: string }>(join(siteRoot, '03-ia', 'sitemap.json')) ?? {})
			? (readJson<{ seed?: string }>(join(siteRoot, '03-ia', 'sitemap.json')).seed as string)
			: siteId,
		rendererVersion: RENDERER_VERSION,
	});

const distDirOf = (siteRoot: string): string => join(siteRoot, '07-build', 'dist');
const readDist = (siteRoot: string, rel: string): string =>
	readFileSync(join(distDirOf(siteRoot), rel), 'utf8');

const stylesheetOf = (siteRoot: string): string => {
	const assets = readdirSync(join(distDirOf(siteRoot), 'assets'));
	const css = assets.find((name) => /^site\.[0-9a-f]{16}\.css$/.test(name));
	expect(css, 'hashed site stylesheet').toBeDefined();
	return readFileSync(join(distDirOf(siteRoot), 'assets', css as string), 'utf8');
};

const haltOf = async (promise: Promise<unknown>): Promise<{ code: string; message: string }> => {
	try {
		await promise;
	} catch (error) {
		return { code: (error as { code?: string }).code ?? '', message: (error as Error).message };
	}
	throw new Error('expected halt');
};

const HOME_TEMPLATE_LINES = '<main>{{page.title}}{{{display.lines}}}{{{body}}}{{site.name}}</main>\n';

describe('criterion 1: home title sources from the sidecar', () => {
	test('home <title>, og:title and the one h1 carry the sidecar headline; other surfaces unchanged', async () => {
		const { siteRoot } = stageChainSite('c1', 'site-1');
		try {
			await render(siteRoot);
			const index = parseHtml(readDist(siteRoot, 'index.html'));
			expect(index.querySelector('title')?.text).toBe(`${HEADLINE} | ${BRAND}`);
			const ogTitle = index.querySelector('meta[property="og:title"]');
			expect(ogTitle?.getAttribute('content')).toBe(HEADLINE);
			const h1s = index.querySelectorAll('h1');
			expect(h1s.length).toBe(1);
			expect(h1s[0].text.trim()).toBe(HEADLINE);
			// Nav labels keep sitemap/chrome names, never the headline.
			const nav = index.querySelector('details.site-menu') ?? index.querySelector('nav.site-nav');
			expect(nav?.text).toContain('Start here');
			expect(readDist(siteRoot, 'index.html')).not.toContain('{{');

			const contact = parseHtml(readDist(siteRoot, 'contact/index.html'));
			expect(contact.querySelector('title')?.text).toBe(`Helpful Resources | ${BRAND}`);
			expect(contact.querySelectorAll('h1').length).toBe(1);
			expect(contact.querySelectorAll('h1')[0].text.trim()).toBe('Helpful Resources');
			// depth-1 breadcrumb reads "Start here > <page>" — sitemap labels, not the sidecar.
			expect(contact.text).toContain('Start here');
			expect(contact.text).not.toContain(HEADLINE);
		} finally {
			cleanup();
		}
	});

	test('the same site on its old pinned bundle renders as before', async () => {
		const { siteRoot } = stageChainSite('c1-old', 'site-1');
		try {
			const versionDir = join(SKILL_DIR, 'renderers', '1.15.0');
			stagePersonasFor(versionDir, [siteRoot]);
			mkdirSync(join(siteRoot, '07-build'), { recursive: true });
			const requestPath = join(siteRoot, '07-build', '.render-request.json');
			writeFileSync(
				requestPath,
				JSON.stringify({ site_root: siteRoot, site_id: 'site-1', site_url: SITE_URL, seed: 'site-1' }),
			);
			const proc = spawnSync('bun', [join(versionDir, 'render.js'), requestPath], {
				encoding: 'utf8',
				cwd: SKILL_DIR,
			});
			rmSync(requestPath, { force: true });
			expect(proc.status, String(proc.stderr).slice(-400)).toBe(0);
			const index = parseHtml(readDist(siteRoot, 'index.html'));
			expect(index.querySelector('title')?.text).toBe(`Home | ${BRAND}`);
			expect(index.querySelectorAll('h1').length).toBe(1);
			expect(index.querySelectorAll('h1')[0].text.trim()).toBe('Home');
		} finally {
			cleanup();
		}
	});
});

describe('criterion 2: display.lines collection', () => {
	test('home renders 0, 1 and 3 lines from sidecar edits with the package unchanged, escaped', async () => {
		const { siteRoot, pkgDir } = stageChainSite('c2', 'site-1', {
			sidecar: { schema_version: 1, headline: { text: HEADLINE, claims: [] }, lines: [] },
			homeTemplate: HOME_TEMPLATE_LINES,
		});
		const packageBytes = (): string[] =>
			['templates/home.html', 'manifest.json', 'chrome.html', 'site.css'].map(
				(rel) => readFileSync(join(pkgDir, rel), 'utf8'),
			);
		try {
			const before = packageBytes();
			await render(siteRoot);
			let index = readDist(siteRoot, 'index.html');
			expect(index).not.toContain('display-line');
			expect(index).not.toContain('{{');

			writeJson(join(siteRoot, '04-content', 'home-display.json'), {
				schema_version: 1,
				headline: { text: HEADLINE, claims: [] },
				lines: [{ text: LINES[0], claims: [] }],
			});
			await render(siteRoot);
			index = readDist(siteRoot, 'index.html');
			let lines = parseHtml(index).querySelectorAll('p.display-line');
			expect(lines.length).toBe(1);
			expect(lines[0].text).toBe(LINES[0]);

			writeJson(join(siteRoot, '04-content', 'home-display.json'), {
				schema_version: 1,
				headline: { text: HEADLINE, claims: [] },
				lines: [
					{ text: 'A&B <tag> "quoted"', claims: [] },
					{ text: LINES[1], claims: [] },
					{ text: LINES[2], claims: [] },
				],
			});
			await render(siteRoot);
			index = readDist(siteRoot, 'index.html');
			lines = parseHtml(index).querySelectorAll('p.display-line');
			expect(lines.length).toBe(3);
			expect(index).toContain('A&amp;B &lt;tag&gt; &quot;quoted&quot;');
			expect(index).not.toContain('<tag>');
			expect(packageBytes()).toEqual(before);
		} finally {
			cleanup();
		}
	});

	test('the save check accepts the display.lines binding on the home template', async () => {
		const { siteRoot } = stageChainSite('c2-save', 'site-1', {
			homeTemplate: HOME_TEMPLATE_LINES,
		});
		try {
			const proc = spawnSync('bun', [CHECK_CLI, siteRoot], { encoding: 'utf8', env: { ...process.env, SATELLITE_REVIEW_CAPTURE_STUB: '1' } });
			const out = `${proc.stdout}\n${proc.stderr}`;
			expect(proc.status, out.slice(-800)).toBe(0);
		} finally {
			cleanup();
		}
	});

	test('a 404 falling back to the home template renders no lines and no unresolved binding', async () => {
		const { siteRoot } = stageChainSite('c2-404', 'site-1', {
			homeTemplate: HOME_TEMPLATE_LINES,
		});
		try {
			await render(siteRoot);
			const notFound = parseHtml(readDist(siteRoot, '404.html'));
			expect(notFound.querySelectorAll('p.display-line').length).toBe(0);
			expect(notFound.querySelector('title')?.text).toContain('Page not found');
			expect(readDist(siteRoot, '404.html')).not.toContain('{{');
			for (const line of LINES) {
				expect(readDist(siteRoot, '404.html')).not.toContain(line);
			}
		} finally {
			cleanup();
		}
	});
});

describe('criterion 3: sidecar contract halts', () => {
	test('a package home route without a sidecar halts INPUT_MISSING naming home-display.json', async () => {
		const { siteRoot } = stageChainSite('c3-missing', 'site-1', { sidecar: false });
		try {
			const halt = await haltOf(render(siteRoot));
			expect(halt.code).toBe('INPUT_MISSING');
			expect(halt.message).toContain('04-content/home-display.json');
		} finally {
			cleanup();
		}
	});

	test('an invalid sidecar surfaces HOME_DISPLAY_INVALID from parseHomeDisplay', async () => {
		const { siteRoot } = stageChainSite('c3-invalid', 'site-1', {
			sidecar: {
				schema_version: 1,
				headline: { text: HEADLINE, claims: [] },
				lines: [{ text: LINES[0], claims: [] }, 'not a field'],
			},
		});
		try {
			const halt = await haltOf(render(siteRoot));
			expect(halt.code).toBe('HOME_DISPLAY_INVALID');
			expect(halt.message).toContain('lines[1]');
		} finally {
			cleanup();
		}
	});

	test('an empty headline is HOME_DISPLAY_INVALID', async () => {
		const { siteRoot } = stageChainSite('c3-empty', 'site-1', {
			sidecar: { schema_version: 1, headline: { text: '  ', claims: [] }, lines: [] },
		});
		try {
			const halt = await haltOf(render(siteRoot));
			expect(halt.code).toBe('HOME_DISPLAY_INVALID');
			expect(halt.message).toContain('headline');
		} finally {
			cleanup();
		}
	});

	test('the save check prints the sidecar refusal as a rule line, not a crash', async () => {
		const { siteRoot } = stageChainSite('c3-save', 'site-1', { sidecar: false });
		try {
			const proc = spawnSync('bun', [CHECK_CLI, siteRoot], { encoding: 'utf8', env: { ...process.env, SATELLITE_REVIEW_CAPTURE_STUB: '1' } });
			const out = `${proc.stdout}\n${proc.stderr}`;
			expect(proc.status).toBe(1);
			expect(out).toContain('INPUT_MISSING');
			expect(out).toContain('04-content/home-display.json');
		} finally {
			cleanup();
		}
	});
});

describe('criterion 4: photo-section card default', () => {
	test('the emitted stylesheet carries zero-specificity padding and first/last-child margin resets', async () => {
		const { siteRoot } = stageChainSite('c4', 'site-1');
		try {
			await render(siteRoot);
			const css = stylesheetOf(siteRoot);
			expect(css).toContain(':where(section[data-section][style] > .bg-surface-card)');
			expect(css).toMatch(/:where\(section\[data-section\]\[style\] > \.bg-surface-card\) \{[^}]*padding:/);
			expect(css).toMatch(/:where\(section\[data-section\]\[style\] > \.bg-surface-card > :first-child\)[^}]*margin-top: 0/);
			expect(css).toMatch(/:where\(section\[data-section\]\[style\] > \.bg-surface-card > :last-child\)[^}]*margin-bottom: 0/);
			// Zero specificity only: padding/margin rules naming .bg-surface-card
			// exist solely inside :where(section[data-section][style]) — ordinary
			// cards and non-photo sections keep no geometry default.
			for (const rule of css.matchAll(/[^{}]+\{[^}]*\}/g)) {
				if (!rule[0].includes('.bg-surface-card')) continue;
				if (!/(padding|margin)(-top|-bottom)?\s*:/.test(rule[0])) continue;
				expect(rule[0]).toMatch(/^\s*:where\(section\[data-section\]\[style\]/);
			}
		} finally {
			cleanup();
		}
	});

	test('a package rule for the card sits after the default so it wins', async () => {
		const { siteRoot, pkgDir } = stageChainSite('c4-override', 'site-1');
		try {
			const cssPath = join(pkgDir, 'site.css');
			writeFileSync(
				cssPath,
				readFileSync(cssPath, 'utf8') +
					'\nsection[data-section][style] > .bg-surface-card { padding: 4rem; }\n',
			);
			await render(siteRoot);
			const css = stylesheetOf(siteRoot);
			const defaultIndex = css.indexOf(':where(section[data-section][style] > .bg-surface-card)');
			const packageIndex = css.indexOf('section[data-section][style] > .bg-surface-card { padding: 4rem; }');
			expect(defaultIndex).toBeGreaterThan(-1);
			expect(packageIndex).toBeGreaterThan(defaultIndex);
		} finally {
			cleanup();
		}
	});
});

describe('condition cases: violation guards for the plan decisions', () => {
	test('non-home pages keep their frontmatter titles (home-only scope)', async () => {
		const { siteRoot } = stageChainSite('g-scope', 'site-1');
		try {
			await render(siteRoot);
			const contact = parseHtml(readDist(siteRoot, 'contact/index.html'));
			expect(contact.querySelector('title')?.text).toBe(`Helpful Resources | ${BRAND}`);
		} finally {
			cleanup();
		}
	});

	test('bound text escapes entities', async () => {
		const { siteRoot } = stageChainSite('g-escape', 'site-1');
		try {
			const pagePath = join(siteRoot, '04-content', 'pages', 'contact.md');
			writeFileSync(
				pagePath,
				readFileSync(pagePath, 'utf8').replace('title: Helpful Resources', 'title: R&D <Costs>'),
			);
			await render(siteRoot);
			const html = readDist(siteRoot, 'contact/index.html');
			expect(html).toContain('R&amp;D &lt;Costs&gt;');
			expect(html).not.toContain('<Costs>');
		} finally {
			cleanup();
		}
	});

	test('the 404 fallback carries none of the home page body', async () => {
		const { siteRoot } = stageChainSite('g-404', 'site-1');
		try {
			await render(siteRoot);
			const notFound = readDist(siteRoot, '404.html');
			const home = readDist(siteRoot, 'index.html');
			const bodyMarker = parseHtml(home).querySelector('main')?.text.trim().slice(0, 40);
			expect(notFound).not.toContain(bodyMarker as string);
			expect(notFound).toContain('Page not found');
		} finally {
			cleanup();
		}
	});
});

describe('criterion 5: frozen new version', () => {
	test('the frozen RENDERER_VERSION bundle renders the sidecar headline and lines', async () => {
		const { siteRoot } = stageChainSite('c5', 'site-1', {
			homeTemplate: HOME_TEMPLATE_LINES,
		});
		try {
			const versionDir = join(SKILL_DIR, 'renderers', RENDERER_VERSION);
			expect(existsSync(join(versionDir, 'render.js')), 'frozen bundle exists').toBe(true);
			stagePersonasFor(versionDir, [siteRoot]);
			mkdirSync(join(siteRoot, '07-build'), { recursive: true });
			const requestPath = join(siteRoot, '07-build', '.render-request.json');
			writeFileSync(
				requestPath,
				JSON.stringify({ site_root: siteRoot, site_id: 'site-1', site_url: SITE_URL, seed: 'site-1' }),
			);
			const proc = spawnSync('bun', [join(versionDir, 'render.js'), requestPath], {
				encoding: 'utf8',
				cwd: SKILL_DIR,
			});
			rmSync(requestPath, { force: true });
			expect(proc.status, String(proc.stderr).slice(-400)).toBe(0);
			const index = parseHtml(readDist(siteRoot, 'index.html'));
			expect(index.querySelector('title')?.text).toBe(`${HEADLINE} | ${BRAND}`);
			expect(index.querySelectorAll('h1').length).toBe(1);
			expect(index.querySelectorAll('h1')[0].text.trim()).toBe(HEADLINE);
			const lines = index.querySelectorAll('p.display-line');
			expect(lines.length).toBe(3);
			expect(lines[0].text).toBe(LINES[0]);
		} finally {
			cleanup();
		}
	});

	test('the frozen RENDERER_VERSION bundle renders four lines and an over-cap nav label', async () => {
		// satellite-spread-copy: the three-line cap and the 22-char label cap
		// are dropped — the new frozen bundle renders a fourth display line
		// and a 30-character nav label. The shared seed chrome keeps the old
		// ≤22 label so pre-1.18.0 bundles still parse it; the long label comes
		// from the checked-in chrome-long-label record for this test only.
		const fourth = 'A fourth display line past the retired cap.';
		const { siteRoot } = stageChainSite('c5-caps', 'site-1', {
			sidecar: {
				schema_version: 1,
				headline: { text: HEADLINE, claims: [] },
				lines: [...LINES.map((text) => ({ text, claims: [] as unknown[] })), { text: fourth, claims: [] }],
			},
			homeTemplate: HOME_TEMPLATE_LINES,
		});
		try {
			writeJson(
				join(siteRoot, '04-content', 'chrome.json'),
				readJson<Record<string, unknown>>(join(CHAIN, 'seed', 'sites', 'site-1', 'chrome-long-label.json')),
			);
			const versionDir = join(SKILL_DIR, 'renderers', RENDERER_VERSION);
			expect(existsSync(join(versionDir, 'render.js')), 'frozen bundle exists').toBe(true);
			stagePersonasFor(versionDir, [siteRoot]);
			mkdirSync(join(siteRoot, '07-build'), { recursive: true });
			const requestPath = join(siteRoot, '07-build', '.render-request.json');
			writeFileSync(
				requestPath,
				JSON.stringify({ site_root: siteRoot, site_id: 'site-1', site_url: SITE_URL, seed: 'site-1' }),
			);
			const proc = spawnSync('bun', [join(versionDir, 'render.js'), requestPath], {
				encoding: 'utf8',
				cwd: SKILL_DIR,
			});
			rmSync(requestPath, { force: true });
			expect(proc.status, String(proc.stderr).slice(-400)).toBe(0);
			const index = parseHtml(readDist(siteRoot, 'index.html'));
			const lines = index.querySelectorAll('p.display-line');
			expect(lines.length).toBe(4);
			expect(lines[3].text).toBe(fourth);
			expect(readDist(siteRoot, 'index.html')).toContain('Plumbing Installation Services');
		} finally {
			cleanup();
		}
	});
});
