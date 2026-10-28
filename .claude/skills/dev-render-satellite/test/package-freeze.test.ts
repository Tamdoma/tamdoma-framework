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
	writeJson,
} from './fixture-ctx';
import {
	CHAIN_NETWORK_ID,
	chainRoot,
	seedChain,
} from '../../../workspaces/seo/satellite-network/test/run-fixture-network';
import { SITE_PACKAGE_DIR } from '../../_shared/libraries/site-design';
import { RENDERER_VERSION, resolveRendererVersion } from '../scripts/render-sites';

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
			rmSync(join(chainRoot(ctx), 'site-1', '04-content', 'chrome.json'), { force: true });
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
});
