/**
 * header-fit-at-save: the save check measures the prepared preview's home
 * header at every review width and refuses SITE_PACKAGE_HEADER_FIT on a
 * misfit. These runs spawn the CLI without SATELLITE_REVIEW_CAPTURE_STUB on
 * real prepare output — the #863-shaped package (a fixed-width logo beside a
 * long menu label) must fail naming 360, a fitting package must pass, a
 * stubbed run must skip the measure with one stderr line, and a launch that
 * cannot resolve a browser must refuse, never pass.
 */

import { describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync, cpSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { writeHomeDisplay } from '../../dev-render-satellite/test/fixture-ctx';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const REPO = resolve(HERE, '..', '..', '..', '..');
const CLI = join(REPO, '.claude', 'skills', '_shared', 'scripts', 'check-site-design.ts');
const CHAIN = join(
	REPO,
	'.claude',
	'workspaces',
	'seo',
	'satellite-network',
	'test',
	'fixture-network',
	'homepage-chain',
);

const runCheck = (
	siteRoot: string,
	env: Record<string, string> = {},
): { status: number; stdout: string; stderr: string } => {
	const proc = spawnSync('bun', [CLI, siteRoot], {
		encoding: 'utf8',
		env: { ...process.env, ...env },
	});
	return {
		status: proc.status ?? 1,
		stdout: proc.stdout.trim(),
		stderr: proc.stderr.trim(),
	};
};

const roots: string[] = [];
const stageSite = (siteId: string): string => {
	const root = mkdtempSync(join(tmpdir(), 'check-header-fit-'));
	roots.push(root);
	writeFileSync(join(root, 'network.json'), JSON.stringify({ network_id: 'homepage-chain-2026-q4', sites: [{ site_id: siteId }] }));
	const siteRoot = join(root, siteId);
	cpSync(join(CHAIN, 'seed', 'sites', siteId), siteRoot, { recursive: true });
	cpSync(join(CHAIN, 'site-packages', siteId), join(siteRoot, '05-design-system', 'site-design'), { recursive: true });
	writeHomeDisplay(siteRoot, 'Home ' + siteId);
	return siteRoot;
};

const cleanup = (): void => {
	for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
};

// #863's shape: a fixed-width logo (wider than any phone width) beside a
// long menu label in a nowrap flex header — the pair that misfitted phone
// headers on live sites. The chrome CSS is part of the shape: without it
// the package header wraps and the judge rightly accepts the fit.
const stageMisfit = (siteRoot: string): void => {
	writeFileSync(
		join(siteRoot, '05-design-system', 'site-design', 'logo.svg'),
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 20"><path d="M0 0h600v20H0z"/></svg>\n',
	);
	const chromePath = join(siteRoot, '04-content', 'chrome.json');
	const chrome = JSON.parse(readFileSync(chromePath, 'utf8')) as { menu_label?: unknown };
	chrome.menu_label = 'Browse every plumbing service and seasonal offer';
	writeFileSync(chromePath, JSON.stringify(chrome, null, 2) + '\n');
	writeFileSync(
		join(siteRoot, '05-design-system', 'site-design', 'site.css'),
		readFileSync(join(siteRoot, '05-design-system', 'site-design', 'site.css'), 'utf8') +
		'header { display: flex; flex-wrap: nowrap; align-items: center; }\n' +
		'.site-logo { max-width: none; flex-shrink: 0; }\n' +
		'.menu-label { white-space: nowrap; }\n',
	);
};

// word-split-judged criterion 1 (#863 site 4): a brand wordmark in the
// header whose own CSS breaks one word mid-word, with no overflow and no
// clip. The wordmark rides {{site.name}} (persona.business_name) beside the
// logo, and the package's own site.css constrains and breaks it — the exact
// package defect the rule names. Probed on the plan prototype measure:
// broken_labels 1, overflow 0, clip false at every width.
const stageBrandBreak = (siteRoot: string): void => {
	const designDir = join(siteRoot, '05-design-system', 'site-design');
	const chromePath = join(designDir, 'chrome.html');
	writeFileSync(
		chromePath,
		readFileSync(chromePath, 'utf8').replace(
			'<header>{{{logo}}}',
			'<header>{{{logo}}}<span class="brand-wordmark">{{site.name}}</span>',
		),
	);
	const personaPath = join(siteRoot, '01-persona', 'persona.json');
	const persona = JSON.parse(readFileSync(personaPath, 'utf8')) as { business_name?: unknown };
	persona.business_name = 'Circulation Notes';
	writeFileSync(personaPath, JSON.stringify(persona, null, 2) + '\n');
	writeFileSync(
		join(designDir, 'site.css'),
		readFileSync(join(designDir, 'site.css'), 'utf8') +
			'\n.brand-wordmark { display: inline-block; max-width: 5rem; overflow-wrap: anywhere; }\n',
	);
};

// word-split-judged check.repair F1: the package author writes the break
// opportunity directly — <wbr> inside one word of the wordmark. With
// overflow-wrap normal, 10.5ch of monospace breaks Circulation exactly at
// the <wbr>: broken_labels is the only defect. Observed at review: the save
// CLI exited 0 while the glyph bounds sat on separate lines.
const stageBrandWbr = (siteRoot: string): void => {
	const designDir = join(siteRoot, '05-design-system', 'site-design');
	const chromePath = join(designDir, 'chrome.html');
	writeFileSync(
		chromePath,
		readFileSync(chromePath, 'utf8').replace(
			'<header>{{{logo}}}',
			'<header>{{{logo}}}<span class="brand-wordmark">Circulatio<wbr>n Notes</span>',
		),
	);
	writeFileSync(
		join(designDir, 'site.css'),
		readFileSync(join(designDir, 'site.css'), 'utf8') +
			'\n.brand-wordmark { display: inline-block; width: 10.5ch; font-family: monospace; overflow-wrap: normal; }\n',
	);
};

// word-split-judged check.fix round 2 F4: the author writes the wordmark
// as two spans with a literal space between them. 12 monospace characters
// fit Circulation exactly, so the wrap lands at the space — the
// between-word wrap the rule allows. Observed at review: the save CLI
// exited 1 for broken_labels at all four widths while no glyph box crossed
// anything.
const stageBrandInlineSpace = (siteRoot: string): void => {
	const designDir = join(siteRoot, '05-design-system', 'site-design');
	const chromePath = join(designDir, 'chrome.html');
	writeFileSync(
		chromePath,
		readFileSync(chromePath, 'utf8').replace(
			'<header>{{{logo}}}',
			'<header>{{{logo}}}<span class="brand-wordmark"><span>Circulation</span> <span>Notes</span></span>',
		),
	);
	writeFileSync(
		join(designDir, 'site.css'),
		readFileSync(join(designDir, 'site.css'), 'utf8') +
			'\n.brand-wordmark { display: inline-block; width: 12ch; font-family: monospace; overflow-wrap: normal; }\n',
	);
};

describe('check-site-design header fit measure', () => {
	test('a fixed-width logo beside a long menu label is refused naming 360', () => {
		const siteRoot = stageSite('site-1');
		try {
			stageMisfit(siteRoot);
			const result = runCheck(siteRoot);
			expect(result.status).toBe(1);
			expect(result.stdout).toContain('SITE_PACKAGE_HEADER_FIT');
			expect(result.stdout).toMatch(/SITE_PACKAGE_HEADER_FIT: 360:/);
		} finally {
			cleanup();
		}
	});

	test('the committed package passes the unstubbed save check', () => {
		const siteRoot = stageSite('site-1');
		try {
			const result = runCheck(siteRoot);
			expect(result.status).toBe(0);
			expect(result.stdout).toBe('');
		} finally {
			cleanup();
		}
	});

	test('SATELLITE_REVIEW_CAPTURE_STUB skips the measure with one stderr line', () => {
		const siteRoot = stageSite('site-1');
		try {
			stageMisfit(siteRoot);
			const result = runCheck(siteRoot, { SATELLITE_REVIEW_CAPTURE_STUB: '1' });
			expect(result.status).toBe(0);
			expect(result.stdout).toBe('');
			expect(result.stderr).toContain('SATELLITE_REVIEW_CAPTURE_STUB');
			expect(result.stderr.split('\n')).toHaveLength(1);
		} finally {
			cleanup();
		}
	});

	test('a brand wordmark wrapped at a literal space between spans passes the save check', () => {
		const siteRoot = stageSite('site-1');
		try {
			stageBrandInlineSpace(siteRoot);
			const result = runCheck(siteRoot);
			expect(result.status).toBe(0);
			expect(result.stdout).toBe('');
		} finally {
			cleanup();
		}
	});

	test('a brand word broken at a <wbr> at 360 with no overflow and no clip is refused naming broken_labels', () => {
		const siteRoot = stageSite('site-1');
		try {
			stageBrandWbr(siteRoot);
			const result = runCheck(siteRoot);
			expect(result.status).toBe(1);
			expect(result.stdout).toMatch(/SITE_PACKAGE_HEADER_FIT: 360:.*broken_labels/);
			const fitLines360 = result.stdout.split('\n').filter((line) => line.startsWith('SITE_PACKAGE_HEADER_FIT: 360:'));
			expect(fitLines360.some((line) => line.includes('overflow'))).toBe(false);
			expect(fitLines360.some((line) => line.includes('clip'))).toBe(false);
		} finally {
			cleanup();
		}
	});

	test('a browser the launch cannot resolve refuses and never passes', () => {
		const siteRoot = stageSite('site-1');
		try {
			const missing = join(siteRoot, 'not-a-browser');
			const result = runCheck(siteRoot, { CDP_BROWSER_BINARY: missing, CHROME_PATH: '' });
			expect(result.status).toBe(1);
			expect(result.stdout).toContain('BROWSER_UNAVAILABLE');
		} finally {
			cleanup();
		}
	});

	test('a brand word broken mid-word at 360 with no overflow and no clip is refused naming broken_labels', () => {
		const siteRoot = stageSite('site-1');
		try {
			stageBrandBreak(siteRoot);
			const result = runCheck(siteRoot);
			expect(result.status).toBe(1);
			expect(result.stdout).toMatch(/SITE_PACKAGE_HEADER_FIT: 360:.*broken_labels/);
			// The refusal is the split alone at 360: no overflow and no clip line
			// at that width. Other widths split too (the constraint is absolute),
			// so only 360's signature is pinned.
			const fitLines360 = result.stdout.split('\n').filter((line) => line.startsWith('SITE_PACKAGE_HEADER_FIT: 360:'));
			expect(fitLines360.some((line) => line.includes('overflow'))).toBe(false);
			expect(fitLines360.some((line) => line.includes('clip'))).toBe(false);
		} finally {
			cleanup();
		}
	});
});
