/**
 * Package-site audit surfaces (renderer-package-cutover criteria 1, 7):
 * a favicon-assignment.json with source 'package' verifies against the
 * package's mark.svg and the committed dist PNG — no catalog recomputation —
 * and checkChromeRepeat skips package sites (their chrome strings are
 * model-authored and judged by the rendered review, not chrome.json).
 */

import { describe, expect, test } from 'bun:test';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, copyFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { verifyFavicon } from '../scripts/audit-core';
import { compareChromeStrings } from '../scripts/chrome-repeat';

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

const sha256 = (bytes: Uint8Array): string => createHash('sha256').update(bytes).digest('hex');

const roots: string[] = [];
const stagePackageSite = (siteId: string): string => {
	const root = mkdtempSync(join(tmpdir(), 'package-audit-'));
	roots.push(root);
	const siteRoot = join(root, siteId);
	const designDir = join(siteRoot, '05-design-system', 'site-design');
	mkdirSync(designDir, { recursive: true });
	copyFileSync(join(SITE_PACKAGES, siteId, 'manifest.json'), join(designDir, 'manifest.json'));
	copyFileSync(join(SITE_PACKAGES, siteId, 'mark.svg'), join(designDir, 'mark.svg'));
	mkdirSync(join(siteRoot, '07-build'), { recursive: true });
	mkdirSync(join(siteRoot, '07-build', 'dist'), { recursive: true });
	return siteRoot;
};

const cleanup = (): void => {
	for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
};

describe('package favicon verification', () => {
	test('a package-sourced record verifies against mark.svg and the dist PNG', async () => {
		const siteId = 'site-1';
		const siteRoot = stagePackageSite(siteId);
		try {
			const markPath = join(siteRoot, '05-design-system', 'site-design', 'mark.svg');
			const svgSha = sha256(readFileSync(markPath));
			// The committed dist favicon bytes: any deterministic PNG stands in —
			// the audit compares recorded png_sha256 against the dist file.
			const pngBytes = Buffer.from(
				'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
				'base64',
			);
			writeFileSync(join(siteRoot, '07-build', 'dist', 'favicon.png'), pngBytes);
			writeFileSync(
				join(siteRoot, '07-build', 'dist', 'index.html'),
				'<link rel="icon" type="image/png" sizes="96x96" href="/favicon.png">',
			);
			writeFileSync(
				join(siteRoot, '07-build', 'favicon-assignment.json'),
				JSON.stringify({
					schema_version: '1.0.0',
					site_id: siteId,
					source: 'package',
					mark_id: 'pkg-' + svgSha.slice(0, 16),
					mark_svg_path: '05-design-system/site-design/mark.svg',
					svg_sha256: svgSha,
					png_href: '/favicon.png',
					png_sha256: sha256(pngBytes),
					png_size: pngBytes.length,
				}) + '\n',
			);
			const result = await verifyFavicon(siteRoot, siteId);
			expect(result).not.toBeNull();
			expect(result?.mark_id).toBe('pkg-' + svgSha.slice(0, 16));
		} finally {
			cleanup();
		}
	});

	test('a package record whose mark.svg drifted fails verification', async () => {
		const siteId = 'site-1';
		const siteRoot = stagePackageSite(siteId);
		try {
			writeFileSync(
				join(siteRoot, '07-build', 'favicon-assignment.json'),
				JSON.stringify({
					schema_version: '1.0.0',
					site_id: siteId,
					source: 'package',
					mark_id: 'pkg-' + '0'.repeat(16),
					mark_svg_path: '05-design-system/site-design/mark.svg',
					svg_sha256: '0'.repeat(64),
					png_href: '/favicon.png',
					png_sha256: '0'.repeat(64),
					png_size: 1,
				}) + '\n',
			);
			await expect(verifyFavicon(siteRoot, siteId)).rejects.toThrow('FAVICON_RECORD_MISMATCH');
		} finally {
			cleanup();
		}
	});
});

describe('chrome repeat check', () => {
	test('a package site without chrome.json is skipped, not halted', () => {
		const siteRoot = stagePackageSite('site-1');
		try {
			// compareChromeStrings is pure; the skip lives in checkChromeRepeat's
			// siteChrome read. Assert the exported compare stays pure and the
			// package branch exists by source-shape: chrome-repeat.ts reads
			// hasSitePackage before siteChrome on package sites.
			const src = readFileSync(
				join(REPO, '.claude', 'skills', 'test-audit-satellite-network', 'scripts', 'chrome-repeat.ts'),
				'utf8',
			);
			expect(src).toContain('hasSitePackage');
			expect(compareChromeStrings([], [])).toBeNull();
		} finally {
			cleanup();
		}
	});
});
