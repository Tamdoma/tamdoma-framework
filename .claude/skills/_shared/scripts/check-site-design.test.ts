/**
 * Save-check render coverage (renderer-package-cutover criterion 8):
 * check-site-design.ts must run the package's render rules (checkPackageRender)
 * beside validateSitePackage, so a package whose templates cannot render the
 * build's pages fails the save check with the same rule family the renderer
 * uses. Both committed fixture packages must pass clean.
 */

import { describe, expect, test } from 'bun:test';
import { mkdtempSync, readFileSync, rmSync, writeFileSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const REPO = resolve(HERE, '..', '..', '..', '..');
const CLI = join(REPO, '.claude', 'skills', '_shared', 'scripts', 'check-site-design.ts');
const CHAIN_SEED = join(
	REPO,
	'.claude',
	'workspaces',
	'seo',
	'satellite-network',
	'test',
	'fixture-network',
	'homepage-chain',
	'seed',
);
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

const runCheck = (siteRoot: string): { status: number; out: string } => {
	const proc = spawnSync('bun', [CLI, siteRoot], { encoding: 'utf8' });
	return {
		status: proc.status ?? 1,
		out: (proc.stdout + proc.stderr).trim(),
	};
};

const roots: string[] = [];
const stageSite = (siteId: string): string => {
	const root = mkdtempSync(join(tmpdir(), 'check-site-design-'));
	roots.push(root);
	const siteRoot = join(root, siteId);
	// The save check renders real page inputs (persona, schema, content,
	// link plan) through the build's loader, so the whole seeded site root
	// must stage, not only the sitemap.
	cpSync(join(CHAIN_SEED, 'sites', siteId), siteRoot, { recursive: true });
	cpSync(join(SITE_PACKAGES, siteId), join(siteRoot, '05-design-system', 'site-design'), { recursive: true });
	return siteRoot;
};

const cleanup = (): void => {
	for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
};

describe('check-site-design render coverage', () => {
	test('the committed packages pass the save check silently', () => {
		try {
			for (const siteId of ['site-1', 'site-2']) {
				const result = runCheck(stageSite(siteId));
				expect(result.status).toBe(0);
				expect(result.out).toBe('');
			}
		} finally {
			cleanup();
		}
	});

	test('a template missing {{{body}}} fails the render rules', () => {
		const siteRoot = stageSite('site-1');
		try {
			writeFileSync(
				join(siteRoot, '05-design-system', 'site-design', 'templates', 'home.html'),
				'<main>{{page.title}}</main>\n',
			);
			const result = runCheck(siteRoot);
			expect(result.status).toBe(1);
			expect(result.out).toContain('SITE_PACKAGE_');
			expect(result.out).toContain('body');
		} finally {
			cleanup();
		}
	});

	test('chrome missing {{{nav}}} fails the render rules', () => {
		const siteRoot = stageSite('site-1');
		try {
			writeFileSync(
				join(siteRoot, '05-design-system', 'site-design', 'chrome.html'),
				'<body>{{site.name}}{{{body}}}</body>\n',
			);
			const result = runCheck(siteRoot);
			expect(result.status).toBe(1);
			expect(result.out).toContain('SITE_PACKAGE_');
			expect(result.out).toContain('nav');
		} finally {
			cleanup();
		}
	});

	test('a contact form with an action fails the shared save check', () => {
		const siteRoot: string = stageSite('site-1');
		try {
			writeFileSync(
				join(siteRoot, '05-design-system', 'site-design', 'templates', 'contact.html'),
				'<main>{{page.title}}{{{body}}}<form action="/submit"><input name="name"><input name="email"><textarea name="message"></textarea></form></main>\n',
			);
			const result: ReturnType<typeof runCheck> = runCheck(siteRoot);
			expect(result.status).toBe(1);
			expect(result.out).toContain('SITE_PACKAGE_CONTACT_FORM');
		} finally {
			cleanup();
		}
	});

	test('chrome without a <body> fails through the real render pass', () => {
		const siteRoot: string = stageSite('site-1');
		try {
			writeFileSync(
				join(siteRoot, '05-design-system', 'site-design', 'chrome.html'),
				'{{site.name}}{{{nav}}}{{{body}}}\n',
			);
			const result: ReturnType<typeof runCheck> = runCheck(siteRoot);
			expect(result.status).toBe(1);
			expect(result.out).toContain('SITE_PACKAGE_RENDER');
			expect(result.out).toContain('body');
		} finally {
			cleanup();
		}
	});

	test('a package without semantic carriers fails the audit carrier rule', () => {
		const siteRoot: string = stageSite('site-1');
		try {
			const chromePath = join(siteRoot, '05-design-system', 'site-design', 'chrome.html');
			const src = readFileSync(chromePath, 'utf8');
			writeFileSync(chromePath, src.replace(' class="bg-surface-base text-role-body"', ''));
			const result: ReturnType<typeof runCheck> = runCheck(siteRoot);
			expect(result.status).toBe(1);
			expect(result.out).toContain('SITE_PACKAGE_CARRIER');
		} finally {
			cleanup();
		}
	});
});
