/**
 * package-text-repeat coverage: `check-site-design.ts --network <root>` runs
 * one cross-site pass over every saved site package under a network root and
 * refuses each site whose chrome or template literal sentence repeats another
 * site's, writing design-review-request.json so design-prep routes the site
 * to site-design repair. Bindings and interface labels are never compared.
 */

import { describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { load } from 'js-yaml';
import { SITE_PACKAGE_RULES } from '../libraries/site-design';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const REPO = resolve(HERE, '..', '..', '..', '..');
const CLI = join(REPO, '.claude', 'skills', '_shared', 'scripts', 'check-site-design.ts');
const PREP = join(REPO, '.claude', 'skills', 'design-satellite-homepage', 'scripts', 'design-prep.ts');

const SHARED_FOOTER = 'General education, not medical advice.';
const SHARED_TEMPLATE = 'Every plan starts with a free consultation.';

const roots: string[] = [];
const cleanup = (): void => {
	for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
};

interface SiteSpec {
	chrome?: string;
	templates?: Record<string, string>;
}

const manifest = (templates: Record<string, string>): string =>
	JSON.stringify({
		manifest_version: 2,
		cycle: 1,
		revision: 1,
		repairs_used: 0,
		theme_mode: 'light',
		direction: 'fixture direction',
		palette: {},
		fonts: [],
		templates: Object.fromEntries(Object.keys(templates).map((kind) => [kind, `templates/${kind}.html`])),
		chrome: 'chrome.html',
		stylesheet: 'site.css',
		logo: 'logo.svg',
		mark: 'mark.svg',
		acceptance: null,
	});

const CHROME = (footer: string): string =>
	`<html lang="en"><body class="bg-surface-base text-role-body"><header>{{{logo}}}{{{nav}}}</header>{{{body}}}<footer><p>${footer}</p><nav>{{{nav_links}}}</nav></footer></body></html>`;

const HOME_TPL = (literal: string): string =>
	`<main><h1>{{page.title}}</h1>${literal}{{{body}}}</main>`;

const writeSite = (root: string, siteId: string, spec: SiteSpec): void => {
	const templates = spec.templates ?? {};
	const dir = join(root, siteId, '05-design-system', 'site-design');
	mkdirSync(join(dir, 'templates'), { recursive: true });
	writeFileSync(join(dir, 'manifest.json'), manifest(templates));
	writeFileSync(join(dir, 'chrome.html'), spec.chrome ?? CHROME(''));
	writeFileSync(join(dir, 'site.css'), '/* fixture */');
	writeFileSync(join(dir, 'logo.svg'), '<svg viewBox="0 0 16 16"><rect width="16" height="16"/></svg>');
	writeFileSync(join(dir, 'mark.svg'), '<svg viewBox="0 0 16 16"><rect width="16" height="16"/></svg>');
	for (const [kind, rel] of Object.entries(templates)) {
		writeFileSync(join(dir, 'templates', `${kind}.html`), rel);
	}
};

const networkRoot = (sites: Record<string, SiteSpec>): string => {
	const root = mkdtempSync(join(tmpdir(), 'check-site-network-'));
	roots.push(root);
	for (const [siteId, spec] of Object.entries(sites)) writeSite(root, siteId, spec);
	return root;
};

const runNetwork = (root: string): { status: number; out: string } => {
	const proc = spawnSync('bun', [CLI, '--network', root], { encoding: 'utf8' });
	return { status: proc.status ?? 1, out: (proc.stdout + proc.stderr).trim() };
};

const requestPath = (root: string, siteId: string): string =>
	join(root, siteId, '05-design-system', 'design-review-request.json');

const readRequest = (root: string, siteId: string): { reasons?: string[]; pairs?: unknown[]; source?: string } =>
	JSON.parse(readFileSync(requestPath(root, siteId), 'utf8'));

// The prep-fixture files a repair-eligible site needs beside its package.
const stagePrepSite = (root: string, siteId: string, pageKind = 'home'): void => {
	writeJsonAt(root, `${siteId}/04-content/home-display.json`, { headline: { text: 'Comfort', claims: [] }, lines: [] });
	writeJsonAt(root, `${siteId}/06-images/photos.json`, { _schema_version: '1.0.0', entries: [], _content_hashes: {} });
	writeJsonAt(root, `${siteId}/03-ia/sitemap.json`, {
		_schema_version: '0.1.0',
		site_id: siteId,
		site_type: 'partner_business',
		niche: 'hvac',
		geography: { city: 'Fixture City', region: 'Fixture Region', country: 'US' },
		seed: 'fixture-seed',
		pages: [{ page_kind: pageKind, url_path: '/', slug: pageKind, parent_url_path: null, display_title: 'Home', depth: 0 }],
	});
	mkdirSync(join(root, siteId, '04-content', 'pages'), { recursive: true });
	writeFileSync(join(root, siteId, '04-content', 'pages', `${pageKind}.md`), 'Verified home body');
};

const writeJsonAt = (root: string, rel: string, value: unknown): void => {
	const file = join(root, rel);
	mkdirSync(dirname(file), { recursive: true });
	writeFileSync(file, JSON.stringify(value));
};

describe('network sentence-repeat pass', () => {
	test('refuses both sites sharing a footer sentence, naming sentence and each other; clean site passes', () => {
		const root = networkRoot({
			'site-1': { chrome: CHROME(SHARED_FOOTER), templates: { home: HOME_TPL('') } },
			'site-2': { chrome: CHROME(SHARED_FOOTER), templates: { home: HOME_TPL('') } },
			'site-3': { chrome: CHROME('A different closing line per site.'), templates: { home: HOME_TPL('') } },
		});
		try {
			const result = runNetwork(root);
			expect(result.status).toBe(1);
			expect(result.out).toContain('SITE_PACKAGE_TEXT_REPEAT');
			for (const site of ['site-1', 'site-2']) {
				expect(result.out).toContain(site);
				const other = site === 'site-1' ? 'site-2' : 'site-1';
				expect(result.out).toContain(`also on ${other}`);
			}
			expect(result.out).toContain('General education, not medical advice.');
			expect(result.out).not.toContain('site-3:');
		} finally {
			cleanup();
		}
	});

	test('refuses a template sentence equal to another site chrome sentence wrapped in inline HTML', () => {
		const root = networkRoot({
			'site-1': { chrome: CHROME('Site one footer text here.'), templates: { home: HOME_TPL(`<p>${SHARED_TEMPLATE}</p>`) } },
			'site-2': { chrome: CHROME('<span>Every</span> plan starts <em>with</em> a free consultation.'), templates: { home: HOME_TPL('') } },
		});
		try {
			const result = runNetwork(root);
			expect(result.status).toBe(1);
			expect(result.out).toContain('SITE_PACKAGE_TEXT_REPEAT');
			expect(result.out).toContain('free consultation');
			expect(result.out).toContain('site-1');
			expect(result.out).toContain('site-2');
		} finally {
			cleanup();
		}
	});

	test('accepts after the shared sentence is reworded on one site', () => {
		const root = networkRoot({
			'site-1': { chrome: CHROME(SHARED_FOOTER), templates: { home: HOME_TPL('') } },
			'site-2': { chrome: CHROME(SHARED_FOOTER), templates: { home: HOME_TPL('') } },
		});
		try {
			expect(runNetwork(root).status).toBe(1);
			writeFileSync(join(root, 'site-1', '05-design-system', 'site-design', 'chrome.html'), CHROME('Patient resources for everyday health questions.'));
			const rerun = runNetwork(root);
			expect(rerun.status).toBe(0);
			expect(rerun.out).toBe('');
		} finally {
			cleanup();
		}
	});

	test('shared bindings and interface labels do not refuse; a one-site network passes', () => {
		const labeled = (label: string): string =>
			`<html><body>{{{nav}}}<button>${label}</button><a>{{site.name}}</a>{{{body}}}</body></html>`;
		const root = networkRoot({
			'site-1': { chrome: labeled('Call now.'), templates: { home: '<main>{{page.title}}{{{body}}}<p>Menu</p></main>' } },
			'site-2': { chrome: labeled('Call now.'), templates: { home: '<main>{{page.title}}{{{body}}}<p>Menu</p></main>' } },
		});
		const solo = networkRoot({
			'site-1': { chrome: CHROME(SHARED_FOOTER), templates: { home: HOME_TPL('') } },
		});
		try {
			const shared = runNetwork(root);
			expect(shared.status).toBe(0);
			expect(shared.out).toBe('');
			expect(runNetwork(solo).status).toBe(0);
		} finally {
			cleanup();
		}
	});

	test('refusal writes design-review-request.json and design-prep routes the site to repair', () => {
		const root = networkRoot({
			'site-1': { chrome: CHROME(SHARED_FOOTER), templates: { home: HOME_TPL('') } },
			'site-2': { chrome: CHROME(SHARED_FOOTER), templates: { home: HOME_TPL('') } },
		});
		try {
			writeJsonAt(root, 'network.json', { client: { industry: 'HVAC' }, sites: [{ site_id: 'site-1' }, { site_id: 'site-2' }] });
			writeJsonAt(root, '00-network/homepage-directions.json', [
				{ site_id: 'site-1', direction: 'airflow and precision', kinds: { home: 'duct-map editorial' }, arrangements: { home: 'one-column' }, lockup: 'integrated', pinning: 'static' },
				{ site_id: 'site-2', direction: 'quiet reliability', kinds: { home: 'service ledger' }, arrangements: { home: 'grid' }, lockup: 'separate', pinning: 'static' },
			]);
			for (const site of ['site-1', 'site-2']) stagePrepSite(root, site);

			const result = runNetwork(root);
			expect(result.status).toBe(1);
			for (const site of ['site-1', 'site-2']) {
				expect(existsSync(requestPath(root, site))).toBe(true);
				const request = readRequest(root, site);
				expect(request.reasons?.join(' ')).toContain('SITE_PACKAGE_TEXT_REPEAT');
				expect(request.reasons?.join(' ')).toContain('General education, not medical advice.');
			}

			const prep = spawnSync('bun', [PREP, 'repeat-network', '--root', root], { encoding: 'utf8' });
			expect(prep.status, String(prep.stderr)).toBe(0);
			for (const site of ['site-1', 'site-2']) {
				const handoff = JSON.parse(readFileSync(join(root, '00-network', 'homepage-design-handoffs', `${site}.json`), 'utf8')) as { inputs?: { repair?: { items?: string[] } } };
				expect(handoff.inputs?.repair?.items?.join(' ')).toContain('SITE_PACKAGE_TEXT_REPEAT');
				const specDoc = load(readFileSync(join(root, '00-network', 'homepage-design-specs', `${site}.yaml`), 'utf8')) as { repair?: { reasons?: string[] } };
				expect(specDoc.repair?.reasons?.join(' ')).toContain('SITE_PACKAGE_TEXT_REPEAT');
			}
		} finally {
			cleanup();
		}
	});

	test('a pending request merges reasons; a consumed request is overwritten fresh', () => {
		const root = networkRoot({
			'site-1': { chrome: CHROME(SHARED_FOOTER), templates: { home: HOME_TPL('') } },
			'site-2': { chrome: CHROME(SHARED_FOOTER), templates: { home: HOME_TPL('') } },
		});
		try {
			writeJsonAt(root, 'site-1/05-design-system/design-review-request.json', { reasons: ['same composition as site-2'], pairs: [['site-1', 'site-2']] });
			writeJsonAt(root, 'site-2/05-design-system/design-review-request.json', {
				reasons: ['stale reason from last cycle'],
				consumed_at: '2026-11-01T00:00:00Z',
				design_revisions: { 'site-2': 1 },
			});
			expect(runNetwork(root).status).toBe(1);

			const merged = readRequest(root, 'site-1');
			expect(merged.reasons).toContain('same composition as site-2');
			expect(merged.reasons?.join(' ')).toContain('SITE_PACKAGE_TEXT_REPEAT');

			const fresh = readRequest(root, 'site-2');
			expect(fresh.reasons?.join(' ')).toContain('SITE_PACKAGE_TEXT_REPEAT');
			expect((fresh as Record<string, unknown>).consumed_at).toBeUndefined();
			expect((fresh as Record<string, unknown>).design_revisions).toBeUndefined();
		} finally {
			cleanup();
		}
	});

	test('HTML boundaries keep interface labels separate and inline sentence text intact', () => {
		const labels: string = '<nav><a>Home</a> <a>About</a> <a>Contact</a></nav><button>Call now.</button>';
		const cases: { sites: Record<string, SiteSpec>; status: number }[] = [
			{
				sites: {
					'site-1': { chrome: CHROME(SHARED_FOOTER).replace('<footer>', '<footer><a>About</a>') },
					'site-2': { chrome: CHROME(SHARED_FOOTER).replace('<footer>', '<footer><a>Contact</a>') },
				},
				status: 1,
			},
			{
				sites: { 'site-1': { chrome: CHROME(labels) }, 'site-2': { chrome: CHROME(labels) } },
				status: 0,
			},
			{
				sites: {
					'site-1': { templates: { home: HOME_TPL(`<p>${SHARED_FOOTER}</p>`) } },
					'site-2': { chrome: CHROME('General education, not medi<em>cal</em> advice.') },
				},
				status: 1,
			},
		];
		try {
			const results: { status: number; out: string }[] = cases.map(({ sites }) => runNetwork(networkRoot(sites)));
			expect(results.map(({ status }) => status)).toEqual(cases.map(({ status }) => status));
			for (const result of results.filter(({ status }) => status === 1)) {
				expect(result.out).toContain(SHARED_FOOTER);
				expect(result.out).toContain('also on site-1');
				expect(result.out).toContain('also on site-2');
				expect(result.out).not.toContain('About');
				expect(result.out).not.toContain('Contact');
			}
		} finally {
			cleanup();
		}
	});

	test('a manifest font parse error keeps its rule in the refusal and repair request', () => {
		const root: string = networkRoot({ 'site-1': {} });
		try {
			const path: string = join(root, 'site-1', '05-design-system', 'site-design', 'manifest.json');
			const pkg: { fonts: { family: string; role: string; licence: string; licence_path: string; files: { path: string }[] }[] } = JSON.parse(readFileSync(path, 'utf8'));
			pkg.fonts = [{ family: 'Inter', role: 'body', licence: 'OFL-1.1', licence_path: 'fonts/OFL.txt', files: [{ path: 'fonts/Inter.woff2' }] }];
			writeFileSync(path, JSON.stringify(pkg));

			const result: { status: number; out: string } = runNetwork(root);
			expect(result.status).toBe(1);
			expect(result.out).toContain('SITE_PACKAGE_FONT_NAME:');
			expect(result.out.startsWith('SITE_PACKAGE_FONT_NAME:')).toBe(true);
			expect(readRequest(root, 'site-1').reasons).toEqual([result.out]);
		} finally {
			cleanup();
		}
	});

	test('SITE_PACKAGE_RULES carries the network rule (writer/repair/checker share one definition)', () => {
		expect(SITE_PACKAGE_RULES).toContain('SITE_PACKAGE_TEXT_REPEAT');
	});
});
