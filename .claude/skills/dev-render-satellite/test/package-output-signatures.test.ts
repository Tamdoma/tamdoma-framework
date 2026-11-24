/**
 * package-output-signatures criteria 1-6.
 *
 * Stages homepage-chain site-1/site-2 (real seed content, chrome.json included)
 * plus the committed site packages in temp roots, renders through the source
 * pipeline at RENDERER_VERSION (the version this leaf freezes), and asserts on
 * the emitted dist trees and the save check's own CLI.
 *
 * Criterion 2's pinned leg spawns the shipped frozen render.js for 1.13.1 and
 * 1.13.2 directly — the bundle is exactly what a record-pinned site runs.
 * Criterion 7 (freeze outputs, byte-identical older dirs) has no test file;
 * its proofs are the freeze and record-expectations commands named in plan.md.
 */

import { describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import {
	cpSync,
	existsSync,
	mkdtempSync,
	mkdirSync,
	readFileSync,
	readdirSync,
	rmSync,
	writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseHtml, type HTMLElement } from 'node-html-parser';
import { sha256, writeHomeDisplay } from './fixture-ctx';
import { renderSiteDist, prepareSiteDist, SiteRenderHalt } from '../scripts/site-dist';
import { RENDERER_VERSION } from '../scripts/render-sites';
import { SITE_PACKAGE_DIR } from '../../_shared/libraries/site-design';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '..', '..', '..', '..');
const SKILL_DIR = resolve(HERE, '..');
const CHAIN_SEED = join(
	REPO,
	'.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed',
);
const SITE_PACKAGES = join(
	REPO,
	'.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages',
);
const CHECK_CLI = join(REPO, '.claude/skills/_shared/scripts/check-site-design.ts');
const SITE_URL = 'https://sig.fixture.test';

const tempRoots: string[] = [];
const tempRoot = (tag: string): string => {
	const root = mkdtempSync(join(tmpdir(), 'sig-' + tag + '-'));
	tempRoots.push(root);
	return root;
};

const readJson = <T>(p: string): T => JSON.parse(readFileSync(p, 'utf8')) as T;
const writeJson = (p: string, v: unknown): void =>
	writeFileSync(p, `${JSON.stringify(v, null, 2)}\n`);

interface Staged {
	runRoot: string;
	siteRoot: string;
	pkgDir: string;
}

/**
 * One staged site: the committed chain seed site plus its committed package.
 * mutate lets each test adjust chrome.json, the manifest, or file bytes after
 * the copy. removeChrome deletes 04-content/chrome.json.
 */
function stageSite(
	tag: string,
	siteId: 'site-1' | 'site-2',
	opts?: {
		removeChrome?: boolean;
		mutate?: (staged: Staged) => void;
	},
): Staged {
	const runRoot = tempRoot(tag);
	// network-design-draw: the save check resolves network_id from this
	// file at the artifact root.
	writeFileSync(join(runRoot, 'network.json'), JSON.stringify({ network_id: 'homepage-chain-2026-q4' }));
	const siteRoot = join(runRoot, siteId);
	cpSync(join(CHAIN_SEED, 'sites', siteId), siteRoot, { recursive: true });
	const pkgDir = join(siteRoot, SITE_PACKAGE_DIR);
	cpSync(join(SITE_PACKAGES, siteId), pkgDir, { recursive: true });
	writeHomeDisplay(siteRoot, 'Home ' + siteId);
	const staged: Staged = { runRoot, siteRoot, pkgDir };
	if (opts?.removeChrome === true) {
		rmSync(join(siteRoot, '04-content', 'chrome.json'), { force: true });
	}
	opts?.mutate?.(staged);
	return staged;
}

const render = (staged: Staged, siteId: string) =>
	renderSiteDist({
		siteId,
		siteRoot: staged.siteRoot,
		siteUrl: SITE_URL,
		seed: siteId,
		rendererVersion: RENDERER_VERSION,
	});

const distDirOf = (staged: Staged): string => join(staged.siteRoot, '07-build', 'dist');
const assetsOf = (staged: Staged): string[] => readdirSync(join(distDirOf(staged), 'assets'));
const readDist = (staged: Staged, rel: string): string =>
	readFileSync(join(distDirOf(staged), rel), 'utf8');

const stylesheetOf = (staged: Staged): string => {
	const css = assetsOf(staged).find((name) => /^site\.[0-9a-f]{16}\.css$/.test(name));
	expect(css, 'hashed site stylesheet').toBeDefined();
	return readFileSync(join(distDirOf(staged), 'assets', css as string), 'utf8');
};

const runSaveCheck = (siteRoot: string): { status: number; out: string } => {
	const proc = spawnSync('bun', [CHECK_CLI, siteRoot], { encoding: 'utf8', env: { ...process.env, SATELLITE_REVIEW_CAPTURE_STUB: '1' } });
	return { status: proc.status ?? 2, out: `${proc.stdout}\n${proc.stderr}` };
};

/** Committed decodable photo fixtures (1599x1066 / 500x333): WebP derivatives
 * need real image bytes, not header stubs. */
const PHOTO_FIXTURES = join(HERE, 'fixtures', 'photos');
const largePhotoBytes = (): Uint8Array =>
	new Uint8Array(readFileSync(join(PHOTO_FIXTURES, 'large-1600.jpg')));
const smallPhotoBytes = (): Uint8Array =>
	new Uint8Array(readFileSync(join(PHOTO_FIXTURES, 'small-500.jpg')));

const FM_RE = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/;
const bodyHash = (siteRoot: string, slug: string): string => {
	for (const file of readdirSync(join(siteRoot, '04-content', 'pages'))) {
		if (!file.endsWith('.md')) continue;
		const m = readFileSync(join(siteRoot, '04-content', 'pages', file), 'utf8').match(FM_RE);
		if (m !== null && (m[1] as string).includes(`slug: ${slug}`)) return sha256(m[2] as string);
	}
	throw new Error('no page body for slug ' + slug);
};

interface PhotoSpec {
	file: string;
	page: string; // sitemap slug
	placement: 'hero-image' | 'hero-background' | 'inline' | 'section-background';
	target: string;
	decorative?: boolean;
	alt?: string;
	bytes?: Uint8Array;
}

function writePhotos(siteRoot: string, specs: PhotoSpec[]): void {
	for (const spec of specs) {
		const dir = join(siteRoot, '06-images', 'pages', spec.page);
		mkdirSync(dir, { recursive: true });
		writeFileSync(join(dir, spec.file), spec.bytes ?? largePhotoBytes());
	}
	writeJson(join(siteRoot, '06-images', 'photos.json'), {
		_schema_version: '1.0.0',
		entries: specs.map((spec) => ({
			file: spec.file,
			page: spec.page,
			placement: spec.placement,
			target: spec.target,
			decorative: spec.decorative ?? false,
			...(spec.decorative === true ? {} : { alt: spec.alt ?? 'photo of ' + spec.file }),
		})),
		_content_hashes: Object.fromEntries(
			[...new Set(specs.map((spec) => spec.page))].map((slug) => [slug, bodyHash(siteRoot, slug)]),
		),
	});
}

const sitemapPages = (siteRoot: string): { url_path: string; slug: string; page_kind: string }[] =>
	readJson<{ pages: { url_path: string; slug: string; page_kind: string }[] }>(
		join(siteRoot, '03-ia', 'sitemap.json'),
	).pages;

const personaBusinessName = (siteRoot: string): string =>
	readJson<{ business_name: string }>(join(siteRoot, '01-persona', 'persona.json')).business_name;

const mutateChromeNotFound = (staged: Staged, not_found: { heading: string; body: string; return_link: string }): void => {
	const chromePath = join(staged.siteRoot, '04-content', 'chrome.json');
	const chrome = readJson<Record<string, unknown>>(chromePath);
	chrome.not_found = not_found;
	writeJson(chromePath, chrome);
};

// ---------- criterion 1 ----------

describe('sig-c1 stylesheet carries no renderer banners', () => {
	test('sig-c1: no banner comments or satellite text; package comment verbatim', async () => {
		const staged = stageSite('c1', 'site-1', {
			mutate: (s) => {
				const cssPath = join(s.pkgDir, 'site.css');
				writeFileSync(cssPath, readFileSync(cssPath, 'utf8') + '\n/* fixture package comment stays verbatim */\n');
			},
		});
		try {
			await render(staged, 'site-1');
			const css = stylesheetOf(staged);
			for (const banner of [
				'package fonts (woff2, copied into dist/assets/fonts)',
				'generated block: satellite design tokens',
				'component rules: semantic carriers and renderer-owned behaviours',
				'package stylesheet (verbatim; model-owned rules win by source order)',
			]) {
				expect(css, 'banner absent: ' + banner).not.toContain(banner);
			}
			expect(css.toLowerCase()).not.toContain('satellite');
			expect(css).toContain('/* fixture package comment stays verbatim */');
			expect(css).toContain('font-family');
		} finally {
			rmSync(staged.runRoot, { recursive: true, force: true });
		}
	});
});

// ---------- criterion 2 ----------

describe('sig-c2 chrome.json required on the new version', () => {
	test('sig-c2-required: missing chrome.json halts naming the file and dist is untouched', async () => {
		const staged = stageSite('c2', 'site-1', { removeChrome: true });
		try {
			const distDir = distDirOf(staged);
			mkdirSync(distDir, { recursive: true });
			writeFileSync(join(distDir, 'keep-marker.txt'), 'pre-existing dist\n');
			let code = '';
			let message = '';
			try {
				await render(staged, 'site-1');
			} catch (error) {
				expect(error).toBeInstanceOf(SiteRenderHalt);
				code = (error as SiteRenderHalt).code;
				message = (error as Error).message;
			}
			expect(code, 'halt code').toBe('INPUT_MISSING');
			expect(message).toContain('04-content');
			expect(message).toContain('chrome.json');
			// No dist written or removed: the pre-seeded marker survives the halt.
			expect(readFileSync(join(distDir, 'keep-marker.txt'), 'utf8')).toBe('pre-existing dist\n');
		} finally {
			rmSync(staged.runRoot, { recursive: true, force: true });
		}
	});

	test('sig-c2-pinned: a site pinned to 1.13.1 or 1.13.2 renders without chrome.json through its frozen bundle', () => {
		for (const version of ['1.13.1', '1.13.2']) {
			const staged = stageSite('c2-' + version, 'site-1', { removeChrome: true });
			try {
				mkdirSync(join(staged.siteRoot, '07-build'), { recursive: true });
				const requestPath = join(staged.siteRoot, '07-build', '.render-request.json');
				writeFileSync(
					requestPath,
					JSON.stringify({
						site_root: staged.siteRoot,
						site_id: 'site-1',
						site_url: SITE_URL,
						seed: 'site-1',
					}),
				);
				const proc = spawnSync(
					'bun',
					[join(SKILL_DIR, 'renderers', version, 'render.js'), requestPath],
					{ encoding: 'utf8', cwd: SKILL_DIR },
				);
				rmSync(requestPath, { force: true });
				expect(proc.status, `render.js ${version} stderr: ${proc.stderr.slice(-400)}`).toBe(0);
				expect(existsSync(join(staged.siteRoot, '07-build', 'dist', 'index.html'))).toBe(true);
			} finally {
				rmSync(staged.runRoot, { recursive: true, force: true });
			}
		}
	});
});

// ---------- criterion 3 ----------

describe('sig-c3 404 built from chrome not_found', () => {
	test('sig-c3: emitted 404 carries the site copy; two sites differ', async () => {
		const one = stageSite('c3a', 'site-1');
		const two = stageSite('c3b', 'site-2', {
			mutate: (s) => {
				mutateChromeNotFound(s, {
					heading: 'Lost in the desert',
					body: 'This route dried up.',
					return_link: 'Back to the lot',
				});
			},
		});
		try {
			await render(one, 'site-1');
			await render(two, 'site-2');
			const a = readDist(one, '404.html');
			const b = readDist(two, '404.html');
			expect(a).not.toBe(b);

			const chrome = readJson<{ not_found: { heading: string; body: string; return_link: string } }>(
				join(one.siteRoot, '04-content', 'chrome.json'),
			);
			expect(a).toContain(`<title>${chrome.not_found.heading} | ${personaBusinessName(one.siteRoot)}</title>`);
			expect(a).toContain(`<meta name="description" content="${chrome.not_found.body}">`);
			expect(a).toContain(chrome.not_found.body);
			expect(a).toContain(`<a href="/" class="text-role-link">${chrome.not_found.return_link}</a>`);
			expect(a).toContain('<meta name="robots" content="noindex">');
			expect(a).not.toContain('rel="canonical"');
			expect(a).not.toContain('application/ld+json');

			expect(b).toContain('<title>Lost in the desert');
			expect(b).toContain('This route dried up.');
			expect(b).toContain(`<a href="/" class="text-role-link">Back to the lot</a>`);
			expect(b).toContain('<meta name="robots" content="noindex">');
		} finally {
			rmSync(one.runRoot, { recursive: true, force: true });
			rmSync(two.runRoot, { recursive: true, force: true });
		}
	});

	test('sig-c3-literal: markdown characters in chrome copy render as literal text', async () => {
		const staged = stageSite('c3lit', 'site-1', {
			mutate: (s) => {
				mutateChromeNotFound(s, {
					heading: '**Gone**',
					body: 'Moved with `code` and [a fake link](https://evil.example) inside.',
					return_link: '[Go home](https://evil.example)',
				});
			},
		});
		try {
			await render(staged, 'site-1');
			const html = readDist(staged, '404.html');
			// The return_link renders as one link to / whose label is the literal
			// Markdown-syntax text; nothing in it may become a real link.
			expect(html).not.toContain('href="https://evil.example"');
			expect(html).toContain(
				'<a href="/" class="text-role-link">[Go home](https://evil.example)</a>',
			);
			// Body markup characters stay literal text.
			expect(html).toContain('Moved with `code` and [a fake link](https://evil.example) inside.');
			expect(html).not.toContain('<strong>');
			expect(html).not.toContain('<code>');
		} finally {
			rmSync(staged.runRoot, { recursive: true, force: true });
		}
	});

	test('sig-c3-whitespace: accepted 404 whitespace stays literal in source and frozen renders', async () => {
		const copy: { heading: string; body: string; return_link: string } = {
			heading: 'Page missing',
			body: "    We couldn't find this page.\n\n\t**Still missing**.",
			return_link: 'Go\n\nhome [now](https://example.test)',
		};
		const staged: Staged = stageSite('c3space', 'site-1', {
			mutate: (site: Staged): void => mutateChromeNotFound(site, copy),
		});
		try {
			await render(staged, 'site-1');
			const sourceHtml: string = readDist(staged, '404.html');
			const requestPath: string = join(staged.siteRoot, '07-build', '.render-request.json');
			writeJson(requestPath, {
				site_root: staged.siteRoot,
				site_id: 'site-1',
				site_url: SITE_URL,
				seed: 'site-1',
			});
			const frozen: ReturnType<typeof spawnSync> = spawnSync('bun', [
				join(SKILL_DIR, 'renderers', RENDERER_VERSION, 'render.js'), requestPath,
			], { encoding: 'utf8', cwd: SKILL_DIR });
			expect(frozen.status, String(frozen.stderr)).toBe(0);
			for (const html of [sourceHtml, readDist(staged, '404.html')]) {
				const main: HTMLElement = parseHtml(html).querySelector('main')!;
				expect(main.querySelectorAll('p').map((paragraph: HTMLElement): string => paragraph.text))
					.toEqual([copy.body, copy.return_link]);
				expect(main.querySelectorAll('a').map((anchor: HTMLElement): { href: string | undefined; label: string } => ({
					href: anchor.getAttribute('href'), label: anchor.text,
				}))).toEqual([{ href: '/', label: copy.return_link }]);
				expect(main.querySelectorAll('pre, code, strong')).toHaveLength(0);
			}
			const save: { status: number; out: string } = runSaveCheck(staged.siteRoot);
			expect(save.status, save.out).toBe(0);
		} finally {
			rmSync(staged.runRoot, { recursive: true, force: true });
		}
	});

	test('sig-c3-save-check: the save check renders the same chrome 404 source', () => {
		// A clean staged package passes the save check end to end.
		const clean = stageSite('c3check', 'site-1');
		try {
			const ok = runSaveCheck(clean.siteRoot);
			expect(ok.out).not.toContain('/404');
			expect(ok.status).toBe(0);
		} finally {
			rmSync(clean.runRoot, { recursive: true, force: true });
		}
		// A heading that poisons the page-title binding only reaches the save
		// check when its 404 page is built from chrome copy — the shared source.
		const poisoned = stageSite('c3check2', 'site-1', {
			mutate: (s) => {
				mutateChromeNotFound(s, {
					heading: '{{page.title}}',
					body: 'Body copy.',
					return_link: 'Home',
				});
			},
		});
		try {
			const bad = runSaveCheck(poisoned.siteRoot);
			expect(bad.status).toBe(1);
			expect(bad.out).toContain('SITE_PACKAGE_RENDER');
			expect(bad.out).toContain('/404');
		} finally {
			rmSync(poisoned.runRoot, { recursive: true, force: true });
		}
	});
});

// ---------- criterion 4 ----------

describe('sig-c4 slug-named photo assets', () => {
	test('sig-c4: photo source and derivatives are named from the page slug and every emitted URL resolves', async () => {
		const staged = stageSite('c4', 'site-1', {
			mutate: (s) => {
				writePhotos(s.siteRoot, [
					{ file: 'technician.jpg', page: 'home', placement: 'hero-image', target: 'hero', alt: 'Crew at work.' },
				]);
			},
		});
		try {
			await render(staged, 'site-1');
			const assets = assetsOf(staged);
			// The home page's slug is 'home': source + WebP derivatives take it.
			expect(assets.some((name) => /^home\.[0-9a-f]{16}\.jpg$/.test(name))).toBe(true);
			expect(assets.some((name) => /^home-640w\.[0-9a-f]{16}\.webp$/.test(name))).toBe(true);
			expect(assets.some((name) => /^home-1024w\.[0-9a-f]{16}\.webp$/.test(name))).toBe(true);
			expect(assets.some((name) => name.startsWith('technician'))).toBe(false);
			const html = readDist(staged, 'index.html');
			const urls = [...html.matchAll(/(?:src|srcset)="([^"]+)"/g)].flatMap((m) =>
				(m[1] as string).split(',').map((part) => part.trim().split(' ')[0] as string),
			);
			for (const url of urls) {
				expect(url.startsWith('/assets/'), url).toBe(true);
				expect(existsSync(join(distDirOf(staged), url.slice(1))), url).toBe(true);
			}
		} finally {
			rmSync(staged.runRoot, { recursive: true, force: true });
		}
	});
});

// ---------- criterion 5 ----------

describe('sig-c5 share tags', () => {
	test('sig-c5: hero og:image with dims and alt; hero-less pages clean; type and site_name everywhere', async () => {
		const pages = sitemapPages(join(CHAIN_SEED, 'sites/site-1'));
		const heroPage = pages.find((page) => page.slug !== 'home') as (typeof pages)[number];
		const inlineOnly = pages.find(
			(page) => page.slug !== 'home' && page.slug !== heroPage.slug,
		) as (typeof pages)[number];
		const staged = stageSite('c5', 'site-1', {
			mutate: (s) => {
				writePhotos(s.siteRoot, [
					{ file: 'hero-shot.jpg', page: heroPage.slug, placement: 'hero-image', target: 'hero', alt: 'Hero shot.' },
					{ file: 'inline-shot.jpg', page: inlineOnly.slug, placement: 'inline', target: '0:after', alt: 'Inline shot.', bytes: smallPhotoBytes() },
				]);
			},
		});
		try {
			await render(staged, 'site-1');
			const business = personaBusinessName(staged.siteRoot);

			const heroHtml = readDist(staged, heroPage.url_path.slice(1) + '/index.html');
			expect(heroHtml).toMatch(
				new RegExp(`og:image" content="${SITE_URL.replace(/[/.]/g, '\\$&')}/assets/${heroPage.slug}\\.[0-9a-f]{16}\\.jpg"`),
			);
			expect(heroHtml).toContain('<meta property="og:image:width" content="1599">');
			expect(heroHtml).toContain('<meta property="og:image:height" content="1066">');
			expect(heroHtml).toContain('<meta property="og:image:alt" content="Hero shot.">');

			const inlineHtml = readDist(staged, inlineOnly.url_path.slice(1) + '/index.html');
			expect(inlineHtml).not.toContain('og:image');
			expect(inlineHtml).not.toContain('og:image" content="' + SITE_URL + '/favicon.png');

			const notFound = readDist(staged, '404.html');
			expect(notFound).not.toContain('og:image');

			for (const rel of ['index.html', `${heroPage.url_path.slice(1)}/index.html`, '404.html']) {
				const html = readDist(staged, rel);
				expect(html, rel).toContain('<meta property="og:type" content="website">');
				expect(html, rel).toContain(`<meta property="og:site_name" content="${business}">`);
			}
		} finally {
			rmSync(staged.runRoot, { recursive: true, force: true });
		}
	});

	test('sig-c5-alt: a decorative hero emits og:image without og:image:alt', async () => {
		const staged = stageSite('c5alt', 'site-1', {
			mutate: (s) => {
				writePhotos(s.siteRoot, [
					{ file: 'bg-hero.jpg', page: 'home', placement: 'hero-background', target: 'hero', decorative: true },
				]);
			},
		});
		try {
			await render(staged, 'site-1');
			const html = readDist(staged, 'index.html');
			expect(html).toMatch(
				new RegExp(`og:image" content="${SITE_URL.replace(/[/.]/g, '\\$&')}/assets/home\\.[0-9a-f]{16}\\.jpg"`),
			);
			expect(html).toContain('<meta property="og:image:width" content="1599">');
			expect(html).not.toContain('og:image:alt');
		} finally {
			rmSync(staged.runRoot, { recursive: true, force: true });
		}
	});
});

// ---------- criterion 6 ----------

const FONT_FILE = 'fonts/lexend-zetta-latin-400-normal.woff2';

interface ManifestFont {
	family: string;
	role: string;
	licence: string;
	licence_path: string;
	files: { path: string; sha256: string; first_screen: boolean; weight: number; style: string }[];
}

const manifestPath = (staged: Staged): string => join(staged.pkgDir, 'manifest.json');
const readManifest = (staged: Staged): { fonts: ManifestFont[] } & Record<string, unknown> =>
	readJson(manifestPath(staged));

/** Add a second font family whose only artifact is its licence (files: [] needs no woff2). */
function addLicenceFamily(staged: Staged, licencePath: string, licenceContent: string): void {
	const manifest = readManifest(staged);
	manifest.fonts.push({
		family: 'Probe',
		role: 'display',
		licence: 'OFL-1.1',
		licence_path: licencePath,
		files: [],
	});
	writeJson(manifestPath(staged), manifest);
	const src = join(staged.pkgDir, licencePath);
	mkdirSync(dirname(src), { recursive: true });
	writeFileSync(src, licenceContent);
}

describe('sig-c6 font licences at licence_path', () => {
	test('sig-c6: two families ship both licences at package-relative paths in dist and both previews', async () => {
		const staged = stageSite('c6', 'site-1', {
			mutate: (s) => {
				addLicenceFamily(s, 'fonts/Probe/LICENSE', 'Probe family licence text\n');
			},
		});
		try {
			await render(staged, 'site-1');
			await prepareSiteDist({ siteId: 'site-1', siteRoot: staged.siteRoot, rendererVersion: RENDERER_VERSION });
			for (const rel of ['fonts/OFL.txt', 'fonts/Probe/LICENSE']) {
				expect(readFileSync(join(distDirOf(staged), 'assets', rel), 'utf8'), 'dist ' + rel).toContain(
					rel === 'fonts/OFL.txt' ? 'SIL OPEN FONT LICENSE' : 'Probe family licence text',
				);
				expect(existsSync(join(staged.siteRoot, '06-images', 'preview', rel)), 'prepare ' + rel).toBe(true);
				expect(existsSync(join(staged.siteRoot, '07-build', 'preview', rel)), 'preview ' + rel).toBe(true);
			}
		} finally {
			rmSync(staged.runRoot, { recursive: true, force: true });
		}
	});

	test('sig-c6-shared: two families sharing one licence_path ship it once at its path', async () => {
		const staged = stageSite('c6sh', 'site-1', {
			mutate: (s) => {
				// Point the first family's licence at the same path the second declares.
				const manifest = readManifest(s);
				(manifest.fonts[0] as ManifestFont).licence_path = 'fonts/Shared/LICENSE';
				writeJson(manifestPath(s), manifest);
				addLicenceFamily(s, 'fonts/Shared/LICENSE', 'Shared licence bytes\n');
			},
		});
		try {
			await render(staged, 'site-1');
			const shared = join(distDirOf(staged), 'assets', 'fonts', 'Shared', 'LICENSE');
			expect(readFileSync(shared, 'utf8')).toBe('Shared licence bytes\n');
			expect(existsSync(join(distDirOf(staged), 'assets', 'fonts', 'LICENSE'))).toBe(false);
		} finally {
			rmSync(staged.runRoot, { recursive: true, force: true });
		}
	});

	test('sig-c6-refuse-outside: a licence_path outside fonts/ is refused naming the field', () => {
		const staged = stageSite('c6r1', 'site-1', {
			mutate: (s) => {
				addLicenceFamily(s, 'assets/evil.txt', 'evil\n');
			},
		});
		try {
			const check = runSaveCheck(staged.siteRoot);
			expect(check.status).toBe(1);
			expect(check.out).toContain('licence_path');
		} finally {
			rmSync(staged.runRoot, { recursive: true, force: true });
		}
	});

	test('sig-c6-refuse-collision: a licence_path equal to a copied font file is refused naming the field', () => {
		const staged = stageSite('c6r2', 'site-1', {
			mutate: (s) => {
				// The package's declared font file lands at fonts/<basename>; a
				// licence claiming the same output path would overwrite it.
				const manifest = readManifest(s);
				(manifest.fonts[0] as ManifestFont).licence_path = FONT_FILE;
				writeJson(manifestPath(s), manifest);
			},
		});
		try {
			const check = runSaveCheck(staged.siteRoot);
			expect(check.status).toBe(1);
			expect(check.out).toContain('licence_path');
		} finally {
			rmSync(staged.runRoot, { recursive: true, force: true });
		}
	});
});

describe('walk c6: the save check records the plan inputs a package admitted', () => {
	test('an accepted package gains plan-inputs.json naming the site name and page list', () => {
		const staged = stageSite('walk', 'site-1');
		try {
			const check = runSaveCheck(staged.siteRoot);
			expect(check.status, 'save check must pass: ' + check.out).toBe(0);
			const recordPath = join(staged.pkgDir, 'plan-inputs.json');
			expect(existsSync(recordPath), 'the save check records plan inputs beside the manifest').toBe(true);
			const record = JSON.parse(readFileSync(recordPath, 'utf8')) as {
				site_name?: string;
				page_paths?: string[];
			};
			expect(record.site_name).toBe(personaBusinessName(staged.siteRoot));
			expect(record.page_paths).toEqual(sitemapPages(staged.siteRoot).map((page) => page.url_path).sort());
		} finally {
			rmSync(staged.runRoot, { recursive: true, force: true });
		}
	});
});
