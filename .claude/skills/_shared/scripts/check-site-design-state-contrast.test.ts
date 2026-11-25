/**
 * link-states-stay-readable: the save check hovers and keyboard-focuses the
 * prepared home preview's links, buttons and summaries in every scheme the
 * package emits, with menus closed and open, and refuses
 * SITE_PACKAGE_STATE_CONTRAST below WCAG AA. These runs spawn the CLI
 * without SATELLITE_REVIEW_CAPTURE_STUB on real prepare output.
 */

import { describe, expect, test } from 'bun:test';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { writeHomeDisplay } from '../../dev-render-satellite/test/fixture-ctx';
import { SITE_PACKAGE_RULES } from '../libraries/site-design';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const REPO = resolve(HERE, '..', '..', '..', '..');
const CLI = join(REPO, '.claude', 'skills', '_shared', 'scripts', 'check-site-design.ts');
const CHAIN = join(REPO, '.claude', 'workspaces', 'seo', 'satellite-network', 'test', 'fixture-network', 'homepage-chain');
const RUN_TIMEOUT_MS = 600000;

const runCheck = (siteRoot: string, env: Record<string, string> = {}): { status: number; stdout: string; stderr: string } => {
	const proc = spawnSync('bun', [CLI, siteRoot], { encoding: 'utf8', env: { ...process.env, ...env } });
	return { status: proc.status ?? 1, stdout: proc.stdout.trim(), stderr: proc.stderr.trim() };
};

const roots: string[] = [];
const cleanup = (): void => {
	for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
};

// seedId names the chain seed site; packageId the committed package
// (site-2-repair renders on the site-2 seed).
const stageSite = (seedId: string, packageId: string = seedId): string => {
	const root = mkdtempSync(join(tmpdir(), 'check-state-contrast-'));
	roots.push(root);
	writeFileSync(join(root, 'network.json'), JSON.stringify({ network_id: 'homepage-chain-2026-q4', sites: [{ site_id: seedId }] }));
	const siteRoot = join(root, seedId);
	cpSync(join(CHAIN, 'seed', 'sites', seedId), siteRoot, { recursive: true });
	cpSync(join(CHAIN, 'site-packages', packageId), join(siteRoot, '05-design-system', 'site-design'), { recursive: true });
	writeHomeDisplay(siteRoot, 'Home ' + seedId);
	return siteRoot;
};

const packageDir = (siteRoot: string): string => join(siteRoot, '05-design-system', 'site-design');

const appendCss = (siteRoot: string, css: string): void => {
	const path = join(packageDir(siteRoot), 'site.css');
	writeFileSync(path, readFileSync(path, 'utf8') + css);
};

// site-1 (light) emitting both schemes: site-2's committed dark surfaces and
// text join as palette.dark with a gold brand inside site-1's drawn accent
// hue interval, so the dark media block carries its own tokens.
const stageBothSchemes = (siteRoot: string): void => {
	const manifestPath = join(packageDir(siteRoot), 'manifest.json');
	const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as { theme_mode: string; palette: Record<string, unknown> };
	const darkManifest = JSON.parse(readFileSync(join(CHAIN, 'site-packages', 'site-2', 'manifest.json'), 'utf8')) as { palette: { dark: Record<string, unknown> } };
	manifest.theme_mode = 'both';
	manifest.palette.dark = { ...darkManifest.palette.dark, brand: { accent: '#ecd96a', accentHover: '#f5e9a8', onAccent: '#2b2606' } };
	writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
};

// #867's dark-scheme shape inside a closed menu at 360: an ancestor :hover
// rule turns the menu link the color of its panel, behind a transition so a
// read before the transition finishes still sees the readable rest color.
const stageDarkMenuHoverBreak = (siteRoot: string): void => {
	stageBothSchemes(siteRoot);
	appendCss(
		siteRoot,
		'@media (prefers-color-scheme: dark) and (max-width: 370px) {\n' +
		'  details.site-menu > ul { background: var(--bg-dark-base); }\n' +
		'  details.site-menu li:hover a { color: var(--bg-dark-base); transition: color 2s linear; }\n' +
		'}\n',
	);
};

describe('check-site-design state contrast measure', () => {
	test('a dark-scheme menu hover matching its panel is refused at 360', () => {
		const siteRoot = stageSite('site-1');
		try {
			stageDarkMenuHoverBreak(siteRoot);
			const result = runCheck(siteRoot);
			expect(result.status).toBe(1);
			expect(result.stdout).toMatch(/SITE_PACKAGE_STATE_CONTRAST: 360 dark hover .+: ratio /);
		} finally {
			cleanup();
		}
	}, RUN_TIMEOUT_MS);

	test('a desktop nav-group hover matching its panel is refused', () => {
		const siteRoot = stageSite('site-1');
		try {
			const chromePath = join(packageDir(siteRoot), 'chrome.html');
			writeFileSync(chromePath, readFileSync(chromePath, 'utf8').replace('{{{nav}}}', '{{{nav}}}{{{nav_links}}}'));
			appendCss(
				siteRoot,
				'@media (max-width: 1439px) { .site-nav { display: none; } }\n' +
				'@media (min-width: 1440px) {\n' +
				'  .site-menu { display: none; }\n' +
				'  .site-nav > ul { display: flex; gap: 1rem; list-style: none; margin: 0; padding: 0; white-space: nowrap; }\n' +
				'  .site-nav-group > ul { position: absolute; z-index: 1; background: var(--bg-light-base); }\n' +
				'  .site-nav-group li:hover a { color: var(--bg-light-base); }\n' +
				'}\n',
			);
			const result = runCheck(siteRoot);
			expect(result.stdout).toMatch(/SITE_PACKAGE_STATE_CONTRAST: 1440 light hover .+ > nav > .+ > details.* > ul > .+ > a: ratio 1\.00 below 4\.50/);
			expect(result.status).toBe(1);
		} finally {
			cleanup();
		}
	}, RUN_TIMEOUT_MS);

	test('a dark-scheme focus-visible color matching its band is refused', () => {
		const siteRoot = stageSite('site-1');
		try {
			stageBothSchemes(siteRoot);
			appendCss(siteRoot, '@media (prefers-color-scheme: dark) { a:focus-visible { color: var(--bg-dark-base); } }\n');
			const result = runCheck(siteRoot);
			expect(result.status).toBe(1);
			expect(result.stdout).toMatch(/SITE_PACKAGE_STATE_CONTRAST: \d+ dark focus .+: ratio /);
		} finally {
			cleanup();
		}
	}, RUN_TIMEOUT_MS);

	test('unresolved backgrounds and covered targets are listed unmeasured and pass', () => {
		const siteRoot = stageSite('site-1');
		try {
			appendCss(
				siteRoot,
				'header { background-image: linear-gradient(var(--bg-light-base), var(--bg-light-base)); }\n' +
				'header a { pointer-events: none; }\n' +
				'header a:hover, header a:focus-visible { color: var(--bg-light-base); }\n',
			);
			const result = runCheck(siteRoot);
			expect(result.status).toBe(0);
			expect(result.stdout).toBe('');
			expect(result.stderr).toMatch(/state contrast unmeasured: .*does not hit-test/);
			expect(result.stderr).toMatch(/state contrast unmeasured: .*background image or gradient/);
		} finally {
			cleanup();
		}
	}, RUN_TIMEOUT_MS);

	// #867's navy-band shape: the package link color (0,1,1) beats the
	// renderer's rest .text-role-link (0,1,0) but loses to its
	// .text-role-link:hover (0,2,0) on bundles before the fix.
	const stageBandHover = (siteRoot: string): void => {
		appendCss(
			siteRoot,
			'header { background: var(--brand-light-accent-hover); }\n' +
			'header a.text-role-link, header summary { color: var(--brand-light-on-accent); }\n',
		);
	};

	test('a site pinned to 1.18.1 is refused naming 1.19.0 and the renderer hover rule', () => {
		const siteRoot = stageSite('site-1');
		try {
			stageBandHover(siteRoot);
			const networkDir = join(siteRoot, '..', '00-network');
			mkdirSync(networkDir, { recursive: true });
			writeFileSync(join(networkDir, 'renderer-upgrade.json'), JSON.stringify({ to_version: '1.18.1', site_ids: ['site-1'] }));
			const result = runCheck(siteRoot);
			expect(result.status).toBe(1);
			const lines = result.stdout.split('\n').filter((line) => line.startsWith('SITE_PACKAGE_STATE_CONTRAST: ') && line.includes(' hover '));
			expect(lines.length).toBeGreaterThan(0);
			for (const line of lines) {
				expect(line).toContain('1.19.0');
				expect(line).toContain('.text-role-link:hover');
			}
		} finally {
			cleanup();
		}
	}, RUN_TIMEOUT_MS);

	test('the same package on the current renderer passes', () => {
		const siteRoot = stageSite('site-1');
		try {
			stageBandHover(siteRoot);
			const result = runCheck(siteRoot);
			expect(result.status).toBe(0);
			expect(result.stdout).toBe('');
		} finally {
			cleanup();
		}
	}, RUN_TIMEOUT_MS);

	// review-A F1: site-2's body link "lead in drinking water" wrapped one
	// word per line (four lines). With tall line boxes the center of its
	// bounding box falls in the leading between its second and third line
	// boxes, as wrapped links on the committed site-2 preview did at 360, 390
	// and 1440.
	test('unreadable hover text on a wrapped link is refused', () => {
		const siteRoot = stageSite('site-2');
		try {
			appendCss(
				siteRoot,
				'main > p:nth-of-type(4) { line-height: 4; }\n' +
				'main > p:nth-of-type(4) > a:nth-of-type(2) { word-spacing: 100vw; }\n' +
				'main > p:nth-of-type(4) > a:nth-of-type(2):hover { color: var(--bg-dark-base); }\n',
			);
			const result = runCheck(siteRoot);
			expect(result.status).toBe(1);
			expect(result.stdout).toMatch(/SITE_PACKAGE_STATE_CONTRAST: \d+ dark hover [^\n]*p:nth-of-type\(4\) > a:nth-of-type\(2\): ratio /);
		} finally {
			cleanup();
		}
	}, RUN_TIMEOUT_MS);

	test('SITE_PACKAGE_RULES states the state contrast rule', () => {
		expect(SITE_PACKAGE_RULES).toContain('SITE_PACKAGE_STATE_CONTRAST:');
	});

	test('SATELLITE_REVIEW_CAPTURE_STUB skips both measures with one stderr line', () => {
		const siteRoot = stageSite('site-1');
		try {
			stageDarkMenuHoverBreak(siteRoot);
			const result = runCheck(siteRoot, { SATELLITE_REVIEW_CAPTURE_STUB: '1' });
			expect(result.status).toBe(0);
			expect(result.stdout).toBe('');
			expect(result.stderr.split('\n')).toHaveLength(1);
			expect(result.stderr).toContain('SATELLITE_REVIEW_CAPTURE_STUB');
			expect(result.stderr).toContain('state contrast');
		} finally {
			cleanup();
		}
	}, RUN_TIMEOUT_MS);

	test('each committed homepage-chain package passes the unstubbed save check', () => {
		try {
			for (const [seedId, packageId] of [['site-1', 'site-1'], ['site-2', 'site-2'], ['site-2', 'site-2-repair']] as const) {
				const result = runCheck(stageSite(seedId, packageId));
				expect({ packageId, status: result.status, stdout: result.stdout }).toEqual({ packageId, status: 0, stdout: '' });
			}
		} finally {
			cleanup();
		}
	}, RUN_TIMEOUT_MS);
});
