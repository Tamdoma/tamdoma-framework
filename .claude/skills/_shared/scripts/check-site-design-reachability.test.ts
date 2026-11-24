/**
 * Save-check rendered reachability (rendered-reachability criterion 1):
 * check-site-design.ts must exit 1 naming every indexable sitemap route no
 * rendered link chain from home reaches, and pass the same site once a
 * chrome.html footer link covers the gap. Both states are staged off the
 * committed site-1 seed and package so the result does not depend on seed
 * link changes: body markdown loses every root-relative link, so the only
 * internal links left are the package chrome nav.
 */

import { describe, expect, test } from 'bun:test';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { writeHomeDisplay } from '../../dev-render-satellite/test/fixture-ctx';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const REPO = resolve(HERE, '..', '..', '..', '..');
const CLI = join(REPO, '.claude', 'skills', '_shared', 'scripts', 'check-site-design.ts');
const CHAIN_SEED = join(REPO, '.claude', 'workspaces', 'seo', 'satellite-network', 'test', 'fixture-network', 'homepage-chain', 'seed');
const SITE_PACKAGES = join(REPO, '.claude', 'workspaces', 'seo', 'satellite-network', 'test', 'fixture-network', 'homepage-chain', 'site-packages');

const runCheck = (siteRoot: string): { status: number; out: string } => {
	const proc = spawnSync('bun', [CLI, siteRoot], {
		encoding: 'utf8',
		env: { ...process.env, SATELLITE_REVIEW_CAPTURE_STUB: '1' },
	});
	return {
		status: proc.status ?? 1,
		out: proc.stdout.trim(),
	};
};

const roots: string[] = [];
const cleanup = (): void => {
	for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
};

/**
 * Strip every root-relative markdown link from every content page so the
 * staged site's only internal links are the package chrome nav
 * (chrome.json nav_routes). Absolute links, including the planned client
 * link, are untouched.
 */
const stripBodyRouteLinks = (siteRoot: string): void => {
	const pagesDir = join(siteRoot, '04-content', 'pages');
	for (const name of readdirSync(pagesDir).filter((entry) => entry.endsWith('.md'))) {
		const file = join(pagesDir, name);
		writeFileSync(
			file,
			readFileSync(file, 'utf8').replace(/\[([^\]\n]*)\]\(\/[^)\n]*\)/g, '$1'),
		);
	}
};

const stageSite = (): string => {
	const root = mkdtempSync(join(tmpdir(), 'check-site-design-reach-'));
	roots.push(root);
	// network-design-draw: the save check resolves network_id from this
	// file at the artifact root.
	writeFileSync(join(root, 'network.json'), JSON.stringify({ network_id: 'homepage-chain-2026-q4' }));
	const siteRoot = join(root, 'site-1');
	cpSync(join(CHAIN_SEED, 'sites', 'site-1'), siteRoot, { recursive: true });
	cpSync(join(SITE_PACKAGES, 'site-1'), join(siteRoot, '05-design-system', 'site-design'), { recursive: true });
	writeHomeDisplay(siteRoot, 'Home site-1');
	// The unreachable-route regression needs one indexable sitemap route
	// outside nav. The refreshed seed's nav covers /contact, so drop it from
	// the staged chrome.json — the same role /helpful-resources held when
	// the seed's contact page was outside nav.
	const chromePath = join(siteRoot, '04-content', 'chrome.json');
	const chrome = JSON.parse(readFileSync(chromePath, 'utf8')) as {
		nav_routes: string[];
		nav_labels: Record<string, string>;
	};
	chrome.nav_routes = chrome.nav_routes.filter((route) => route !== '/contact');
	delete chrome.nav_labels['/contact'];
	writeFileSync(chromePath, JSON.stringify(chrome, null, '\t') + '\n');
	return siteRoot;
};

describe('check-site-design rendered reachability', () => {
	test('a sitemap route no rendered link chain reaches fails the save check naming the route', () => {
		const siteRoot = stageSite();
		try {
			stripBodyRouteLinks(siteRoot);
			const result = runCheck(siteRoot);
			expect(result.status).toBe(1);
			// /contact is the staged contact page: indexable, rendered, but
			// outside nav_routes and unlinked once body links are stripped.
			expect(result.out).toContain('/contact');
			// Home, the noindex thank-you and the generated 404 are never named.
			expect(result.out).not.toContain('/contact/thank-you');
			expect(result.out).not.toContain('/404');
		} finally {
			cleanup();
		}
	});

	test('a chrome.html footer link to the contact route makes the same site pass', () => {
		const siteRoot = stageSite();
		try {
			stripBodyRouteLinks(siteRoot);
			const chromePath = join(siteRoot, '05-design-system', 'site-design', 'chrome.html');
			writeFileSync(
				chromePath,
				readFileSync(chromePath, 'utf8').replace(
					'</body>',
					'<footer><a class="text-role-link" href="/contact">Contact</a></footer></body>',
				),
			);
			const result = runCheck(siteRoot);
			expect(result.status).toBe(0);
			expect(result.out).toBe('');
		} finally {
			cleanup();
		}
	});
});
