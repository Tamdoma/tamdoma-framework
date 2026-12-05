/**
 * Save-check render coverage (renderer-package-cutover criterion 8):
 * check-site-design.ts must run the package's render rules (checkPackageRender)
 * beside validateSitePackage, so a package whose templates cannot render the
 * build's pages fails the save check with the same rule family the renderer
 * uses. Both committed fixture packages must pass clean.
 */

import { describe, expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { writeHomeDisplay } from '../../dev-render-satellite/test/fixture-ctx';
import { pinnedRendererViolations } from '../libraries/pinned-renderer-check';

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
	const proc = spawnSync('bun', [CLI, siteRoot], {
		encoding: 'utf8',
		env: { ...process.env, SATELLITE_REVIEW_CAPTURE_STUB: '1' },
	});
	return {
		status: proc.status ?? 1,
		out: proc.stdout.trim(),
	};
};

// The pinning check reads the site spec design-prep emits at
// <artifact_root>/00-network/homepage-design-specs/<site_id>.yaml — the
// sibling of each site root. Writing that file beside a staged site stages
// the declaration; leaving it absent stages a non-network site root.
const stageSpec = (siteRoot: string, fields: Record<string, unknown>): void => {
	const specsDir = join(dirname(siteRoot), '00-network', 'homepage-design-specs');
	mkdirSync(specsDir, { recursive: true });
	const lines = ['unit: site', `site_id: ${basename(siteRoot)}`];
	for (const [key, value] of Object.entries(fields)) lines.push(`${key}: ${value}`);
	writeFileSync(join(specsDir, `${basename(siteRoot)}.yaml`), lines.join('\n') + '\n');
};

const roots: string[] = [];
const stageSite = (siteId: string): string => {
	const root = mkdtempSync(join(tmpdir(), 'check-site-design-'));
	roots.push(root);
	// network-design-draw: the constraint check resolves network_id from
	// this file at the artifact root (else the parent dir name, which is a
	// random mkdtemp name in tests); site_id comes from the sitemap.
	writeFileSync(join(root, 'network.json'), JSON.stringify({ network_id: 'homepage-chain-2026-q4', sites: [{ site_id: siteId }] }));
	const siteRoot = join(root, siteId);
	// The save check renders real page inputs (persona, schema, content,
	// link plan) through the build's loader, so the whole seeded site root
	// must stage, not only the sitemap.
	cpSync(join(CHAIN_SEED, 'sites', siteId), siteRoot, { recursive: true });
	cpSync(join(SITE_PACKAGES, siteId), join(siteRoot, '05-design-system', 'site-design'), { recursive: true });
	writeHomeDisplay(siteRoot, 'Home ' + siteId);
	return siteRoot;
};

const cleanup = (): void => {
	for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
};

/**
 * A footer-placement stage of site-1: the link plan is rewritten to
 * site_placement 'footer' with a footer client_link on every sitemap slug
 * (the 0.2.0 plan shape footer sites carry), and the seed's planned body
 * client link is stripped from home.md — footer placement permits zero
 * client anchors outside the footer.
 */
const stageFooterSite = (siteId: string): string => {
	const siteRoot = stageSite(siteId);
	const sitemap = JSON.parse(
		readFileSync(join(siteRoot, '03-ia', 'sitemap.json'), 'utf8'),
	) as { pages: Array<{ slug: string; page_kind: string }> };
	const clientUrl = 'https://cottonwood-plumbing.example/';
	writeFileSync(
		join(siteRoot, '04-content', 'link-plan.json'),
		JSON.stringify({
			site_placement: 'footer',
			client_url: clientUrl,
			pages: sitemap.pages.map((page) => ({
				slug: page.slug,
				page_kind: page.page_kind,
				client_link: {
					url: clientUrl,
					anchor_type: 'branded',
					anchor_text: 'Cottonwood Plumbing',
					position: 'footer',
				},
			})),
		}),
	);
	const homePath = join(siteRoot, '04-content', 'pages', 'home.md');
	writeFileSync(
		homePath,
		readFileSync(homePath, 'utf8').replaceAll(
			'[plumbing](https://cottonwood-plumbing.example/)',
			'plumbing',
		),
	);
	return siteRoot;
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

	test('the committed packages pass under their seeded static specs', () => {
		// directions-variety-axes criterion 4: the hand-written homepage-chain
		// packages pass with their declared values; the chain specs declare
		// pinning: static and the packages carry no header position rule.
		try {
			for (const siteId of ['site-1', 'site-2']) {
				const siteRoot = stageSite(siteId);
				stageSpec(siteRoot, { lockup: 'separate', pinning: 'static' });
				const result = runCheck(siteRoot);
				expect(result.status).toBe(0);
				expect(result.out).toBe('');
			}
		} finally {
			cleanup();
		}
	});

	test('a sticky-declared package without a header position rule is refused', () => {
		try {
			const siteRoot = stageSite('site-1');
			stageSpec(siteRoot, { lockup: 'separate', pinning: 'sticky' });
			const result = runCheck(siteRoot);
			expect(result.status).toBe(1);
			expect(result.out).toContain('SITE_PACKAGE_PINNING');
		} finally {
			cleanup();
		}
	});

	test('a sticky-declared package with a sticky or fixed header rule passes', () => {
		try {
			for (const rule of ['header { position: sticky; }', 'body > header { position: fixed; }']) {
				const siteRoot = stageSite('site-1');
				stageSpec(siteRoot, { lockup: 'separate', pinning: 'sticky' });
				const css = join(siteRoot, '05-design-system', 'site-design', 'site.css');
				writeFileSync(css, readFileSync(css, 'utf8') + '\n' + rule + '\n');
				const result = runCheck(siteRoot);
				expect(result.status, rule).toBe(0);
			}
			// A classed chrome header matches a class-named rule.
			const siteRoot = stageSite('site-1');
			stageSpec(siteRoot, { lockup: 'separate', pinning: 'sticky' });
			const packageDir = join(siteRoot, '05-design-system', 'site-design');
			const chromePath = join(packageDir, 'chrome.html');
			writeFileSync(
				chromePath,
				readFileSync(chromePath, 'utf8').replace('<header>', '<header class="site-topbar">'),
			);
			const css = join(packageDir, 'site.css');
			writeFileSync(css, readFileSync(css, 'utf8') + '\n.site-topbar { position: fixed; }\n');
			expect(runCheck(siteRoot).status).toBe(0);
		} finally {
			cleanup();
		}
	});

	test('a static-declared package with a header position rule is refused', () => {
		try {
			for (const rule of ['header { position: sticky; }', 'body > header { position: fixed; }']) {
				const siteRoot = stageSite('site-1');
				stageSpec(siteRoot, { lockup: 'separate', pinning: 'static' });
				const css = join(siteRoot, '05-design-system', 'site-design', 'site.css');
				writeFileSync(css, readFileSync(css, 'utf8') + '\n' + rule + '\n');
				const result = runCheck(siteRoot);
				expect(result.status).toBe(1);
				expect(result.out).toContain('SITE_PACKAGE_PINNING');
			}
		} finally {
			cleanup();
		}
	});

	test('chrome style rules obey the declared header pinning', () => {
		try {
			const pinnings = ['sticky', 'static'] as const;
			const results: Array<ReturnType<typeof runCheck>> = pinnings.map((pinning) => {
				const siteRoot: string = stageSite('site-1');
				stageSpec(siteRoot, { lockup: 'separate', pinning });
				const chromePath: string = join(siteRoot, '05-design-system', 'site-design', 'chrome.html');
				writeFileSync(
					chromePath,
					readFileSync(chromePath, 'utf8').replace('</body>', '<style>header { position: sticky; top: 0; }</style></body>'),
				);
				return runCheck(siteRoot);
			});
			expect(results.map((result) => result.status)).toEqual([0, 1]);
			expect(results[1].out).toContain('SITE_PACKAGE_PINNING');
		} finally {
			cleanup();
		}
	});

	// pinning-postcss-reader criterion 1 (Tamdoma/tamdoma-framework#552):
	// a comment carrying a comma before the sticky header rule must not leak
	// into the rule's selector — the sticky spec passes and the same sheet
	// fails a static spec.
	test('a comment before a sticky header rule does not hide the pin', () => {
		try {
			for (const css of [
				'/* apollo, header */\nheader { position: sticky; top: 0; }\n',
				'/* header */\nheader { position: sticky; top: 0; }\n',
			]) {
				const siteRoot = stageSite('site-1');
				stageSpec(siteRoot, { lockup: 'separate', pinning: 'sticky' });
				const cssPath = join(siteRoot, '05-design-system', 'site-design', 'site.css');
				writeFileSync(cssPath, readFileSync(cssPath, 'utf8') + '\n' + css);
				const result = runCheck(siteRoot);
				expect(result.status, css).toBe(0);
			}
			const siteRoot = stageSite('site-1');
			stageSpec(siteRoot, { lockup: 'separate', pinning: 'static' });
			const cssPath = join(siteRoot, '05-design-system', 'site-design', 'site.css');
			writeFileSync(cssPath, readFileSync(cssPath, 'utf8') + '\n/* apollo, header */\nheader { position: sticky; top: 0; }\n');
			const result = runCheck(siteRoot);
			expect(result.status).toBe(1);
			expect(result.out).toContain('SITE_PACKAGE_PINNING');
		} finally {
			cleanup();
		}
	});

	// pinning-postcss-reader criterion 4 (revised under network-text-gates):
	// the package-source CSS check parses declared files before the pinning
	// stage, so an unparseable stylesheet refuses SITE_PACKAGE_CSS_CONTENT
	// naming the file — declared spec or not — and never reaches a pinning
	// verdict. Pinning's own parse-refusal coverage survives in the
	// parseable-violation cases above.
	test('an unparseable stylesheet refuses SITE_PACKAGE_CSS_CONTENT before any pinning verdict', () => {
		try {
			const siteRoot = stageSite('site-1');
			stageSpec(siteRoot, { lockup: 'separate', pinning: 'static' });
			const cssPath = join(siteRoot, '05-design-system', 'site-design', 'site.css');
			writeFileSync(cssPath, 'body { color: red; } } extra\n');
			const declared = runCheck(siteRoot);
			expect(declared.status).toBe(1);
			expect(declared.out).toContain('SITE_PACKAGE_CSS_CONTENT');
			expect(declared.out).toContain('site.css');
			expect(declared.out).not.toContain('SITE_PACKAGE_PINNING');
		} finally {
			cleanup();
		}
		try {
			const siteRoot = stageSite('site-1');
			const cssPath = join(siteRoot, '05-design-system', 'site-design', 'site.css');
			writeFileSync(cssPath, 'body { color: red; } } extra\n');
			const undeclared = runCheck(siteRoot);
			expect(undeclared.out).toContain('SITE_PACKAGE_CSS_CONTENT');
			expect(undeclared.out).not.toContain('SITE_PACKAGE_PINNING');
		} finally {
			cleanup();
		}
	});

	test('a site root with no declared pinning is not checked for it', () => {
		try {
			const siteRoot = stageSite('site-1');
			const css = join(siteRoot, '05-design-system', 'site-design', 'site.css');
			writeFileSync(css, readFileSync(css, 'utf8') + '\nheader { position: sticky; }\n');
			const result = runCheck(siteRoot);
			expect(result.status).toBe(0);
		} finally {
			cleanup();
		}
	});

	test('a spec carrying another pinning value is refused', () => {
		try {
			const siteRoot = stageSite('site-1');
			stageSpec(siteRoot, { lockup: 'separate', pinning: 'pinned' });
			const result = runCheck(siteRoot);
			expect(result.status).toBe(1);
			expect(result.out).toContain('SITE_PACKAGE_PINNING');
		} finally {
			cleanup();
		}
	});

	// repair-allowance-per-walk criterion 7: the save check refuses a package
	// whose bookkeeping disagrees with its spec, per key, only when the spec
	// exists, its revision equals the manifest's, and the key is present.
	// The committed site-1 manifest is cycle 1, revision 1, repairs_used 0
	// with no repair_cycle_id stamp.
	describe('spec agreement', () => {
		const writeManifest = (siteRoot: string, patch: Record<string, unknown>): void => {
			const manifestPath = join(siteRoot, '05-design-system', 'site-design', 'manifest.json');
			const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as Record<string, unknown>;
			writeFileSync(manifestPath, JSON.stringify({ ...manifest, ...patch }, null, 2) + '\n');
		};
		const SPEC_BOOKKEEPING = { cycle: 1, revision: 1, repairs_used: 0, repair_cycle_id: null };

		test('the deliberate break: a mismatched repair_cycle_id refuses SITE_PACKAGE_SPEC_AGREEMENT naming the key', () => {
			try {
				const siteRoot = stageSite('site-1');
				stageSpec(siteRoot, { ...SPEC_BOOKKEEPING, repair_cycle_id: 'c2' });
				const result = runCheck(siteRoot);
				expect(result.status).toBe(1);
				expect(result.out).toContain('SITE_PACKAGE_SPEC_AGREEMENT');
				expect(result.out).toContain('repair_cycle_id');
			} finally {
				cleanup();
			}
		});

		test('a stamped manifest agreeing with the spec passes', () => {
			try {
				const siteRoot = stageSite('site-1');
				writeManifest(siteRoot, { repair_cycle_id: 'c2' });
				stageSpec(siteRoot, { ...SPEC_BOOKKEEPING, repair_cycle_id: 'c2' });
				const result = runCheck(siteRoot);
				expect(result.status).toBe(0);
				expect(result.out).toBe('');
			} finally {
				cleanup();
			}
		});

		test('a mismatched cycle or repairs_used refuses naming its key', () => {
			try {
				for (const key of ['cycle', 'repairs_used'] as const) {
					const siteRoot = stageSite('site-1');
					stageSpec(siteRoot, { ...SPEC_BOOKKEEPING, [key]: key === 'cycle' ? 9 : 1 });
					const result = runCheck(siteRoot);
					expect(result.status, key).toBe(1);
					expect(result.out, key).toContain('SITE_PACKAGE_SPEC_AGREEMENT');
					expect(result.out, key).toContain(key);
					cleanup();
				}
			} finally {
				cleanup();
			}
		});

		test('a spec whose revision differs from the manifest stands down entirely', () => {
			try {
				const siteRoot = stageSite('site-1');
				stageSpec(siteRoot, { cycle: 9, revision: 2, repairs_used: 1, repair_cycle_id: 'c9' });
				const result = runCheck(siteRoot);
				expect(result.status).toBe(0);
				expect(result.out).toBe('');
			} finally {
				cleanup();
			}
		});

		test('a key absent from the spec is not compared', () => {
			try {
				const siteRoot = stageSite('site-1');
				writeManifest(siteRoot, { repair_cycle_id: 'c2' });
				stageSpec(siteRoot, { cycle: 1, revision: 1, repairs_used: 0 });
				const result = runCheck(siteRoot);
				expect(result.status).toBe(0);
			} finally {
				cleanup();
			}
		});

		test('an absent spec stands down even on a stamped manifest', () => {
			try {
				const siteRoot = stageSite('site-1');
				writeManifest(siteRoot, { repair_cycle_id: 'c2' });
				const result = runCheck(siteRoot);
				expect(result.status).toBe(0);
				expect(result.out).toBe('');
			} finally {
				cleanup();
			}
		});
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

	// package-desktop-nav: the save check enforces the nav chrome contract —
	// {{{nav}}} under a header ancestor, {{{nav_links}}} chrome-only once.
	test('chrome whose {{{nav}}} sits outside a header fails SITE_PACKAGE_HEADER', () => {
		const siteRoot = stageSite('site-1');
		try {
			writeFileSync(
				join(siteRoot, '05-design-system', 'site-design', 'chrome.html'),
				'<html lang="en"><body>{{{logo}}}<main>{{{nav}}}</main>{{{body}}}{{site.name}}{{page.title}}</body></html>\n',
			);
			const result = runCheck(siteRoot);
			expect(result.status).toBe(1);
			expect(result.out).toContain('SITE_PACKAGE_HEADER');
		} finally {
			cleanup();
		}
	});

	test('a template carrying {{{nav_links}}} fails; one {{{nav_links}}} in chrome passes', () => {
		const templateSite = stageSite('site-1');
		try {
			writeFileSync(
				join(templateSite, '05-design-system', 'site-design', 'templates', 'home.html'),
				'<main>{{{nav_links}}}{{page.title}}{{site.name}}</main>\n',
			);
			const result = runCheck(templateSite);
			expect(result.status).toBe(1);
			expect(result.out).toContain('SITE_PACKAGE_BINDING');
			expect(result.out).toContain('nav_links');
		} finally {
			cleanup();
		}
		const chromeSite = stageSite('site-1');
		try {
			writeFileSync(
				join(chromeSite, '05-design-system', 'site-design', 'chrome.html'),
				'<html lang="en"><body class="bg-surface-base text-role-body"><header>{{{logo}}}{{{nav}}}{{{nav_links}}}</header>{{{body}}}{{site.name}}{{page.title}}</body></html>\n',
			);
			const result = runCheck(chromeSite);
			expect(result.status).toBe(0);
			expect(result.out).toBe('');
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

	// contact-form-profiles criterion 1, shown red on the base: a form whose
	// fields match the drawn split profile must pass the save check.
	test('a form matching the drawn split-name profile passes the save check', () => {
		const siteRoot: string = stageSite('site-2');
		try {
			const sitemapPath = join(siteRoot, '03-ia', 'sitemap.json');
			const sitemap = JSON.parse(readFileSync(sitemapPath, 'utf8')) as {
				pages: Array<{ page_kind: string; contact_pair?: { field_profile: string } }>;
			};
			for (const page of sitemap.pages) {
				if (page.page_kind === 'contact' && page.contact_pair !== undefined) {
					page.contact_pair.field_profile = 'split_basic';
				}
			}
			writeFileSync(sitemapPath, JSON.stringify(sitemap, null, 2) + '\n');
			writeFileSync(
				join(siteRoot, '05-design-system', 'site-design', 'templates', 'contact.html'),
				'<main>{{page.title}}{{{body}}}<form><label>First name <input name="first_name" required></label><label>Last name <input name="last_name" required></label><label>Email <input name="email" required></label></form></main>\n',
			);
			const result: ReturnType<typeof runCheck> = runCheck(siteRoot);
			expect(result.status).toBe(0);
		} finally {
			cleanup();
		}
	});

	test('a missing or unknown drawn contact profile fails the save check', () => {
		for (const profileId of [undefined, 'not-in-catalog'] as const) {
			const siteRoot: string = stageSite('site-2');
			try {
				const sitemapPath: string = join(siteRoot, '03-ia', 'sitemap.json');
				const sitemap: {
					pages: Array<{ page_kind: string; contact_pair?: { field_profile: string; layout: string } }>;
				} = JSON.parse(readFileSync(sitemapPath, 'utf8'));
				for (const page of sitemap.pages) {
					if (page.page_kind === 'contact') {
						page.contact_pair = profileId === undefined
							? undefined
							: { field_profile: profileId, layout: 'stacked' };
					}
				}
				writeFileSync(sitemapPath, JSON.stringify(sitemap, null, 2) + '\n');
				const result: ReturnType<typeof runCheck> = runCheck(siteRoot);
				expect(result.status).toBe(1);
				expect(result.out).toContain('SITE_PACKAGE_CONTACT_FORM');
				expect(result.out).toContain('contact field profile');
			} finally {
				cleanup();
			}
		}
	});

	// contact-form-profiles criterion 2: a form that differs from the drawn
	// profile fails SITE_PACKAGE_CONTACT_FORM naming the difference.
	test('a form missing a drawn profile field fails naming the field', () => {
		const siteRoot: string = stageSite('site-2');
		try {
			const sitemapPath = join(siteRoot, '03-ia', 'sitemap.json');
			const sitemap = JSON.parse(readFileSync(sitemapPath, 'utf8')) as {
				pages: Array<{ page_kind: string; contact_pair?: { field_profile: string } }>;
			};
			for (const page of sitemap.pages) {
				if (page.page_kind === 'contact' && page.contact_pair !== undefined) {
					page.contact_pair.field_profile = 'split_basic';
				}
			}
			writeFileSync(sitemapPath, JSON.stringify(sitemap, null, 2) + '\n');
			writeFileSync(
				join(siteRoot, '05-design-system', 'site-design', 'templates', 'contact.html'),
				'<main>{{page.title}}{{{body}}}<form><input name="first_name" required><input name="email" required></form></main>\n',
			);
			const result: ReturnType<typeof runCheck> = runCheck(siteRoot);
			expect(result.status).toBe(1);
			expect(result.out).toContain('SITE_PACKAGE_CONTACT_FORM');
			expect(result.out).toContain('last_name');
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

	test('a footer chrome without the client link fails the save check', () => {
		const siteRoot: string = stageFooterSite('site-1');
		try {
			const result: ReturnType<typeof runCheck> = runCheck(siteRoot);
			expect(result.status).toBe(1);
			expect(result.out).toContain('SITE_PACKAGE_CLIENT_LINK');
		} finally {
			cleanup();
		}
	});

	test('a footer chrome carrying the client link passes the save check', () => {
		const siteRoot: string = stageFooterSite('site-1');
		try {
			const chromePath = join(siteRoot, '05-design-system', 'site-design', 'chrome.html');
			const src = readFileSync(chromePath, 'utf8');
			writeFileSync(chromePath, src.replace('{{site.name}}', '<footer>{{{client_link}}}</footer>{{site.name}}'));
			const result: ReturnType<typeof runCheck> = runCheck(siteRoot);
			expect(result.status).toBe(0);
			expect(result.out).toBe('');
		} finally {
			cleanup();
		}
	});

	test('a footer chrome with the client link outside the footer fails the save check', () => {
		const siteRoot: string = stageFooterSite('site-1');
		try {
			const chromePath = join(siteRoot, '05-design-system', 'site-design', 'chrome.html');
			const src = readFileSync(chromePath, 'utf8');
			writeFileSync(chromePath, src.replace('{{site.name}}', '<p>{{{client_link}}}</p>{{site.name}}'));
			const result: ReturnType<typeof runCheck> = runCheck(siteRoot);
			expect(result.status).toBe(1);
			expect(result.out).toContain('SITE_PACKAGE_CLIENT_LINK');
		} finally {
			cleanup();
		}
	});

	test('a home-placement site still fails the save check when its planned body link is absent', () => {
		const siteRoot: string = stageSite('site-1');
		try {
			const homePath = join(siteRoot, '04-content', 'pages', 'home.md');
			writeFileSync(
				homePath,
				readFileSync(homePath, 'utf8').replaceAll(
					'[plumbing](https://cottonwood-plumbing.example/)',
					'plumbing',
				),
			);
			const result: ReturnType<typeof runCheck> = runCheck(siteRoot);
			expect(result.status).toBe(1);
			expect(result.out).toContain('SITE_PACKAGE_CLIENT_LINK');
		} finally {
			cleanup();
		}
	});

	// earned-rank criterion 4, save side: the client link must sit inside the
	// item matching the client's rank in the sitemap's providers order.
	const demoteClient = (siteRoot: string): void => {
		const sitemapPath = join(siteRoot, '03-ia', 'sitemap.json');
		const sitemap = JSON.parse(readFileSync(sitemapPath, 'utf8')) as {
			pages: Array<{ slug: string; providers?: string[] }>;
		};
		const row = sitemap.pages.find((page) => page.slug === 'water-heater-installers');
		const providers = row!.providers!;
		const [first, second] = providers;
		providers[0] = second;
		providers[1] = first;
		writeFileSync(sitemapPath, JSON.stringify(sitemap, null, 2) + '\n');
	};

	test('a rank site passes the save check with the client link in its earned item', () => {
		const siteRoot: string = stageSite('site-2');
		try {
			demoteClient(siteRoot);
			const pagePath = join(siteRoot, '04-content', 'pages', 'water-heater-installers.md');
			writeFileSync(
				pagePath,
				readFileSync(pagePath, 'utf8').replace(
					'1. [Cottonwood Plumbing & Drain](https://cottonwood-plumbing.example/)\n2. Copper State Rooter',
					'1. Copper State Rooter\n2. [Cottonwood Plumbing & Drain](https://cottonwood-plumbing.example/)',
				),
			);
			const result: ReturnType<typeof runCheck> = runCheck(siteRoot);
			expect(result.status).toBe(0);
			expect(result.out).toBe('');
		} finally {
			cleanup();
		}
	});

	test('a rank site fails the save check when the client link leaves its earned item', () => {
		const siteRoot: string = stageSite('site-2');
		try {
			demoteClient(siteRoot);
			const result: ReturnType<typeof runCheck> = runCheck(siteRoot);
			expect(result.status).toBe(1);
			expect(result.out).toContain('SITE_PACKAGE_CLIENT_LINK');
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

	// grouped-site-nav criterion 8: site.css may style the renderer-owned
	// details.site-nav-group / summary hooks — the save check accepts the
	// styled package, and still adjudicates it (a companion rule break on
	// the same styled package must fail).
	test('a chrome styling details.site-nav-group passes; the styled package still fails other rules', () => {
		const groupCss =
			'\n/* nav groups */\ndetails.site-nav-group > summary { list-style: none; cursor: pointer; }\ndetails.site-nav-group[open] > ul { position: absolute; z-index: 30; }\n';
		const okRoot: string = stageSite('site-1');
		try {
			const cssPath = join(okRoot, '05-design-system', 'site-design', 'site.css');
			writeFileSync(cssPath, readFileSync(cssPath, 'utf8') + groupCss);
			const result: ReturnType<typeof runCheck> = runCheck(okRoot);
			expect(result.status).toBe(0);
			expect(result.out).toBe('');
		} finally {
			cleanup();
		}
		// Condition case: group styling must not mask the check's other
		// rules — the same styled package with chrome missing {{{nav}}} fails.
		const badRoot: string = stageSite('site-1');
		try {
			const cssPath = join(badRoot, '05-design-system', 'site-design', 'site.css');
			writeFileSync(cssPath, readFileSync(cssPath, 'utf8') + groupCss);
			writeFileSync(
				join(badRoot, '05-design-system', 'site-design', 'chrome.html'),
				'<body>{{site.name}}{{{body}}}</body>\n',
			);
			const result: ReturnType<typeof runCheck> = runCheck(badRoot);
			expect(result.status).toBe(1);
			expect(result.out).toContain('SITE_PACKAGE_');
		} finally {
			cleanup();
		}
	});
});

// pinned-package-check: the save check resolves the site's renderer like
// the build (network 00-network/renderer-upgrade.json, then the site's
// build record, then RENDERER_VERSION) and runs that version's frozen
// bundle in prepare mode on a byte copy of the site root. Bundle refusals
// and resolution failures print 'rule: detail' violations; the real site
// root is never written.
describe('check-site-design pinned renderer prepare', () => {
	const NET_DIR = '00-network';
	const UPGRADE_FILE = 'renderer-upgrade.json';

	const writeUpgrade =(siteRoot: string, toVersion: string, siteIds: string[]): string => {
		const netDir = join(dirname(siteRoot), NET_DIR);
		mkdirSync(netDir, { recursive: true });
		const upgradePath = join(netDir, UPGRADE_FILE);
		writeFileSync(upgradePath, JSON.stringify({ to_version: toVersion, site_ids: siteIds }) + '\n');
		return upgradePath;
	};

	const writeBuildRecord = (siteRoot: string, rendererVersion: string): string => {
		const buildDir = join(siteRoot, '07-build');
		mkdirSync(buildDir, { recursive: true });
		const recordPath = join(buildDir, 'build-record.json');
		writeFileSync(
			recordPath,
			JSON.stringify({
				_schema_version: '1.0.0',
				site_id: basename(siteRoot),
				renderer_version: rendererVersion,
				site_url: 'https://' + basename(siteRoot) + '.example',
				dist_tree_hash: 'a'.repeat(64),
				input_hashes: {
					persona: 'a'.repeat(64),
					sitemap: 'a'.repeat(64),
					page_schema: 'a'.repeat(64),
					link_plan: 'a'.repeat(64),
					dilutors: 'a'.repeat(64),
					content: 'a'.repeat(64),
					weave_manifest: 'a'.repeat(64),
					tokens: 'a'.repeat(64),
					images: 'a'.repeat(64),
					variant_assignment: 'a'.repeat(64),
				},
			}) + '\n',
		);
		return recordPath;
	};

	// path -> sha256 over every file below the site root, so any write the
	// save check escapes onto the real root (tokens stamp, preview output,
	// request file, persona staging) turns the after-snapshot.
	const dirSnapshot = (siteRoot: string): Map<string, string> => {
		const rows = new Map<string, string>();
		const walk = (dir: string): void => {
			for (const entry of readdirSync(dir, { withFileTypes: true })) {
				const full = join(dir, entry.name);
				if (entry.isDirectory()) {
					walk(full);
				} else if (entry.isFile()) {
					rows.set(
						full.slice(siteRoot.length),
						createHash('sha256').update(readFileSync(full)).digest('hex'),
					);
				}
			}
		};
		walk(siteRoot);
		return rows;
	};

	const oneViolation = (out: string): string[] => out.split('\n').filter((line) => line.length > 0);

	// criterion 1: a 1.12.0-pinned site whose contact form matches its drawn
	// profile (but not the frozen 1.12.0 name/email/message set) fails naming
	// the contact rule, the version and the upgrade file; the same package
	// resolving 1.15.0 passes.
	test('a site pinned to 1.12.0 fails on the frozen contact rule; the same package at 1.15.0 passes', () => {
		const siteRoot = stageSite('site-1');
		try {
			const upgradePath = writeUpgrade(siteRoot, '1.12.0', ['site-1']);
			const pinned = runCheck(siteRoot);
			expect(pinned.status).toBe(1);
			expect(pinned.out).toContain('SITE_PACKAGE_CONTACT_FORM');
			expect(pinned.out).toContain('1.12.0');
			expect(pinned.out).toContain(upgradePath);

			writeUpgrade(siteRoot, '1.15.0', ['site-1']);
			const current = runCheck(siteRoot);
			expect(current.status).toBe(0);
			expect(current.out).toBe('');
		} finally {
			cleanup();
		}
	});

	// criterion 2: a package satisfying both rule sets passes under the pin
	// and the real site root stays byte-identical — 06-images/preview and
	// 07-build sentinels included.
	test('a 1.12.0-pinned package valid under both rule sets passes and writes nothing to the site root', () => {
		const siteRoot = stageSite('site-2');
		try {
			const sitemapPath = join(siteRoot, '03-ia', 'sitemap.json');
			const sitemap = JSON.parse(readFileSync(sitemapPath, 'utf8')) as {
				pages: Array<{ page_kind: string; contact_pair?: { field_profile: string } }>;
			};
			for (const page of sitemap.pages) {
				if (page.page_kind === 'contact' && page.contact_pair !== undefined) {
					page.contact_pair.field_profile = 'minimal';
				}
			}
			writeFileSync(sitemapPath, JSON.stringify(sitemap, null, 2) + '\n');
			writeFileSync(
				join(siteRoot, '05-design-system', 'site-design', 'templates', 'contact.html'),
				'<main>{{page.title}}{{{body}}}<form><input name="name" type="text" required><input name="email" type="email" required><textarea name="message" required></textarea></form></main>\n',
			);
			writeUpgrade(siteRoot, '1.12.0', ['site-2']);
			// A malformed record proves the upgrade file resolved the version
			// (resolution stops at the file, never reading the record) and its
			// bytes survive the check untouched.
			mkdirSync(join(siteRoot, '07-build'), { recursive: true });
			writeFileSync(join(siteRoot, '07-build', 'build-record.json'), '{malformed');
			mkdirSync(join(siteRoot, '06-images', 'preview'), { recursive: true });
			writeFileSync(join(siteRoot, '06-images', 'preview', 'stale.txt'), 'sentinel\n');
			const before = dirSnapshot(siteRoot);
			const result = runCheck(siteRoot);
			expect(result.status, result.out).toBe(0);
			expect(result.out).toBe('');
			const after = dirSnapshot(siteRoot);
			// An accepted package gains the plan-inputs record (replan-walk
			// D7): it is the one permitted write; every pre-existing file
			// must stay byte-identical.
			expect(
				after.delete('/05-design-system/site-design/plan-inputs.json'),
				'the save check stamps the plan-inputs record',
			).toBe(true);
			expect(after).toEqual(before);
		} finally {
			cleanup();
		}
	});

	// criterion 3: no upgrade file and no record resolves RENDERER_VERSION
	// and runs that frozen bundle; a record pins its version; a site listed
	// in the upgrade file resolves the file's version while an unlisted site
	// of the same network does not. Both sites stage under one artifact root
	// sharing the same 00-network/renderer-upgrade.json, so an unlisted
	// site's refusal proves membership — a resolver that applies the file to
	// every site would put the unlisted site on the file's version instead.
	const stageSiteIn = (artifactRoot: string, siteId: string): string => {
		writeFileSync(join(artifactRoot, 'network.json'), JSON.stringify({ network_id: 'homepage-chain-2026-q4', sites: [{ site_id: 'site-1' }, { site_id: 'site-2' }] }));
		const siteRoot = join(artifactRoot, siteId);
		cpSync(join(CHAIN_SEED, 'sites', siteId), siteRoot, { recursive: true });
		cpSync(join(SITE_PACKAGES, siteId), join(siteRoot, '05-design-system', 'site-design'), { recursive: true });
		writeHomeDisplay(siteRoot, 'Home ' + siteId);
		return siteRoot;
	};
	test('resolution order: upgrade file over build record over RENDERER_VERSION', () => {
		const artifactRoot = mkdtempSync(join(tmpdir(), 'check-site-design-net-'));
		roots.push(artifactRoot);
		const siteOne = stageSiteIn(artifactRoot, 'site-1');
		const siteTwo = stageSiteIn(artifactRoot, 'site-2');
		try {
			// Default: no upgrade file, no record — site-2 resolves
			// RENDERER_VERSION's frozen bundle and passes.
			const fresh = runCheck(siteTwo);
			expect(fresh.status, fresh.out).toBe(0);
			expect(fresh.out).toBe('');

			// A build record pins site-1's renderer to 1.12.0 — the frozen
			// contact rule fires naming the record as the deciding source.
			const recordPath = writeBuildRecord(siteOne, '1.12.0');
			const recorded = runCheck(siteOne);
			expect(recorded.status).toBe(1);
			expect(recorded.out).toContain('SITE_PACKAGE_CONTACT_FORM');
			expect(recorded.out).toContain('1.12.0');
			expect(recorded.out).toContain(recordPath);

			// One shared upgrade file lists only site-1 at 1.13.0: the listing
			// overrides site-1's 1.12.0 record and passes; unlisted site-2
			// still resolves RENDERER_VERSION.
			writeUpgrade(siteOne, '1.13.0', ['site-1']);
			const listed = runCheck(siteOne);
			expect(listed.status, listed.out).toBe(0);
			expect(listed.out).toBe('');
			const unlisted = runCheck(siteTwo);
			expect(unlisted.status, unlisted.out).toBe(0);
			expect(unlisted.out).toBe('');

			// Unlisted site-2 keeps its own record under the same file: a pin
			// to a renderer with no bundle refuses
			// RENDERER_VERSION_UNAVAILABLE naming 1.99.0 and the record —
			// membership decides, since a file applied to every site would
			// give site-2 the file's 1.13.0 and pass.
			const recordTwo = writeBuildRecord(siteTwo, '1.99.0');
			const unlistedPinned = runCheck(siteTwo);
			expect(unlistedPinned.status).toBe(1);
			expect(unlistedPinned.out).toContain('RENDERER_VERSION_UNAVAILABLE');
			expect(unlistedPinned.out).toContain('1.99.0');
			expect(unlistedPinned.out).toContain(recordTwo);
			const listedAgain = runCheck(siteOne);
			expect(listedAgain.status, listedAgain.out).toBe(0);
			expect(listedAgain.out).toBe('');
		} finally {
			cleanup();
		}
	});

	// criterion 4: one violation line naming source and failure, version
	// when resolvable — never a live-only fallback.
	test('a malformed upgrade file refuses with one violation naming the file', () => {
		const siteRoot = stageSite('site-1');
		try {
			const netDir = join(dirname(siteRoot), NET_DIR);
			mkdirSync(netDir, { recursive: true });
			const upgradePath = join(netDir, UPGRADE_FILE);
			writeFileSync(upgradePath, '{not json');
			const result = runCheck(siteRoot);
			expect(result.status).toBe(1);
			const lines = oneViolation(result.out);
			expect(lines).toHaveLength(1);
			expect(lines[0]).toContain(upgradePath);
			expect(lines[0]).toContain('unresolved');
		} finally {
			cleanup();
		}
	});

	test('an unlisted site with an invalid build record names the record, not the network upgrade file', () => {
		const siteRoot = stageSite('site-1');
		try {
			writeUpgrade(siteRoot, '1.15.0', ['site-2']);
			const recordPath = writeBuildRecord(siteRoot, '1.15.0');
			writeFileSync(recordPath, JSON.stringify({ _schema_version: 'wrong' }));
			const result = runCheck(siteRoot);
			expect(result.status).toBe(1);
			const lines = oneViolation(result.out);
			expect(lines).toHaveLength(1);
			expect(lines[0]).toContain('BUILD_RECORD_INVALID');
			expect(lines[0]).toContain(recordPath);
			expect(lines[0]).toContain('unresolved');
		} finally {
			cleanup();
		}
	});

	test('a malformed build record refuses with one violation naming the file', () => {
		const siteRoot = stageSite('site-1');
		try {
			mkdirSync(join(siteRoot, '07-build'), { recursive: true });
			const recordPath = join(siteRoot, '07-build', 'build-record.json');
			writeFileSync(recordPath, '{not json');
			const result = runCheck(siteRoot);
			expect(result.status).toBe(1);
			const lines = oneViolation(result.out);
			expect(lines).toHaveLength(1);
			expect(lines[0]).toContain('BUILD_RECORD_INVALID');
			expect(lines[0]).toContain(recordPath);
			expect(lines[0]).toContain('unresolved');
		} finally {
			cleanup();
		}
	});

	test('a resolved version below the package floor refuses SITE_PACKAGE_VERSION_UNSUPPORTED naming version and source', () => {
		const siteRoot = stageSite('site-1');
		try {
			// Upgrade file pinning below the floor (no record): the resolver
			// itself refuses before any bundle runs.
			const upgradePath = writeUpgrade(siteRoot, '1.11.0', ['site-1']);
			const viaUpgrade = runCheck(siteRoot);
			expect(viaUpgrade.status).toBe(1);
			const upgradeLines = oneViolation(viaUpgrade.out);
			expect(upgradeLines).toHaveLength(1);
			expect(upgradeLines[0]).toContain('SITE_PACKAGE_VERSION_UNSUPPORTED');
			expect(upgradeLines[0]).toContain('1.11.0');
			expect(upgradeLines[0]).toContain(upgradePath);

			// The same floor via a build record: the explicit gate fires
			// before any bundle runs.
			rmSync(join(dirname(siteRoot), NET_DIR), { recursive: true, force: true });
			const recordPath = writeBuildRecord(siteRoot, '1.11.0');
			const viaRecord = runCheck(siteRoot);
			expect(viaRecord.status).toBe(1);
			const recordLines = oneViolation(viaRecord.out);
			expect(recordLines).toHaveLength(1);
			expect(recordLines[0]).toContain('SITE_PACKAGE_VERSION_UNSUPPORTED');
			expect(recordLines[0]).toContain('1.11.0');
			expect(recordLines[0]).toContain(recordPath);
		} finally {
			cleanup();
		}
	});

	// Parallel tests copy this checkout, so the stub renderer lives in a
	// private skill directory and the pass is called with that directory.
	test('an untested runtime halts to one violation line naming version and source', async () => {
		const siteRoot = stageSite('site-1');
		const skillDir = mkdtempSync(join(tmpdir(), 'check-site-design-skill-'));
		roots.push(skillDir);
		const stubDir = join(skillDir, 'renderers', '1.99.9');
		try {
			mkdirSync(stubDir, { recursive: true });
			writeFileSync(join(stubDir, 'render.js'), 'process.exit(0);\n');
			writeFileSync(join(stubDir, 'runtimes.json'), JSON.stringify({ bun: [] }) + '\n');
			const upgradePath = writeUpgrade(siteRoot, '1.99.9', ['site-1']);
			process.env.SATELLITE_REVIEW_CAPTURE_STUB = '1';
			let violations: Awaited<ReturnType<typeof pinnedRendererViolations>>;
			try {
				violations = await pinnedRendererViolations(siteRoot, skillDir);
			} finally {
				delete process.env.SATELLITE_REVIEW_CAPTURE_STUB;
			}
			expect(violations).toHaveLength(1);
			expect(violations[0].rule).toBe('RENDERER_RUNTIME_UNTESTED');
			expect(violations[0].detail).toContain('1.99.9');
			expect(violations[0].detail).toContain(upgradePath);
		} finally {
			cleanup();
		}
	});
});

// network-design-draw criterion 4: the save check recomputes the site's
// design constraint from (network_id, site_id) — network.json at the
// artifact root, sitemap.site_id — and refuses package state outside it:
// fonts shape first (exactly heading+body roles with faces), then role
// shortlist membership, then accent hue/saturation in every palette row.
describe('check-site-design design constraint', () => {
	const packageDir = (siteRoot: string): string => join(siteRoot, '05-design-system', 'site-design');
	const manifestAt = (siteRoot: string): Record<string, unknown> =>
		JSON.parse(readFileSync(join(packageDir(siteRoot), 'manifest.json'), 'utf8')) as Record<string, unknown>;
	const writeManifest = (siteRoot: string, value: Record<string, unknown>): void => {
		writeFileSync(join(packageDir(siteRoot), 'manifest.json'), JSON.stringify(value, null, 2) + '\n');
	};

	test('a package with no fonts or a missing heading role is refused naming the site', () => {
		const siteRoot = stageSite('site-1');
		try {
			const manifest = manifestAt(siteRoot);
			const base = manifest.fonts as Record<string, unknown>[];
			for (const fonts of [[], base.filter((entry) => entry.role !== 'heading')]) {
				writeManifest(siteRoot, { ...manifest, fonts });
				const result = runCheck(siteRoot);
				expect(result.status).toBe(1);
				expect(result.out).toContain('SITE_PACKAGE_FONT_ROLE');
				expect(result.out).toContain('plumbing-tucson-az-4d4f178eaedca733');
				expect(result.out).toContain('site-design');
			}
		} finally {
			cleanup();
		}
	});

	test('an unsupported role and a role with no font face are refused', () => {
		const siteRoot = stageSite('site-1');
		try {
			const manifest = manifestAt(siteRoot);
			const fonts = manifest.fonts as Record<string, unknown>[];
			const heading = fonts.find((entry) => entry.role === 'heading')!;
			// Unsupported extra role.
			writeManifest(siteRoot, { ...manifest, fonts: [...fonts, { ...heading, role: 'logo' }] });
			let result = runCheck(siteRoot);
			expect(result.status).toBe(1);
			expect(result.out).toContain('SITE_PACKAGE_FONT_ROLE');
			expect(result.out).toContain('logo');
			// A role carrying zero faces.
			writeManifest(siteRoot, {
				...manifest,
				fonts: fonts.map((entry) => entry.role === 'heading' ? { ...entry, files: [] } : entry),
			});
			result = runCheck(siteRoot);
			expect(result.status).toBe(1);
			expect(result.out).toContain('SITE_PACKAGE_FONT_ROLE');
		} finally {
			cleanup();
		}
	});

	test('a heading or body family outside its role shortlist is refused with expected and actual', () => {
		const siteRoot = stageSite('site-1');
		try {
			const manifest = manifestAt(siteRoot);
			const fonts = manifest.fonts as Record<string, unknown>[];
			writeManifest(siteRoot, {
				...manifest,
				fonts: fonts.map((entry) => entry.role === 'heading' ? { ...entry, family: 'Not A Shortlist Family' } : entry),
			});
			const result = runCheck(siteRoot);
			expect(result.status).toBe(1);
			expect(result.out).toContain('SITE_PACKAGE_FONT_CONSTRAINT');
			expect(result.out).toContain('Not A Shortlist Family');
			expect(result.out).toContain('expected');
			expect(result.out).toContain('actual');
			expect(result.out).toContain('rerun');
		} finally {
			cleanup();
		}
	});

	test('an accent outside the interval or below the saturation floor is refused', () => {
		const siteRoot = stageSite('site-1');
		try {
			const manifest = manifestAt(siteRoot);
			const palette = manifest.palette as Record<string, { brand: Record<string, string> }>;
			// Hue outside the drawn interval for (homepage-chain-2026-q4, site-1).
			const badHue = JSON.parse(JSON.stringify(palette)) as typeof palette;
			badHue.light.brand.accent = '#2040cc';
			writeManifest(siteRoot, { ...manifest, palette: badHue });
			let result = runCheck(siteRoot);
			expect(result.status).toBe(1);
			expect(result.out).toContain('SITE_PACKAGE_ACCENT_CONSTRAINT');
			expect(result.out).toContain('#2040cc');
			// Saturation below the 35% floor at an in-interval hue (#a8a489 ≈
			// hue 51, s 15%).
			const lowSat = JSON.parse(JSON.stringify(palette)) as typeof palette;
			lowSat.light.brand.accent = '#a8a489';
			writeManifest(siteRoot, { ...manifest, palette: lowSat });
			result = runCheck(siteRoot);
			expect(result.status).toBe(1);
			expect(result.out).toContain('SITE_PACKAGE_ACCENT_CONSTRAINT');
			expect(result.out).toContain('saturation');
		} finally {
			cleanup();
		}
	});

	test('the hue interval wraps 0/360: inside passes, outside fails', () => {
		// (net-2, site-1's sitemap id) draws hue_centre 349 → interval
		// [334,4], heading shortlist starting Monda, body starting Alumni
		// Sans SC. Compliant accents carry hues 344 and 0; hue 44 is outside.
		const siteRoot = stageSite('site-1');
		try {
			writeFileSync(join(dirname(siteRoot), 'network.json'), JSON.stringify({ network_id: 'net-2', sites: [{ site_id: 'site-1' }] }));
			const manifest = manifestAt(siteRoot);
			const fonts = manifest.fonts as Record<string, unknown>[];
			const palette = manifest.palette as Record<string, { brand: Record<string, string> }>;
			const compliantPalette = JSON.parse(JSON.stringify(palette)) as typeof palette;
			compliantPalette.light.brand.accent = '#791530';
			compliantPalette.light.brand.accentHover = '#791515';
			const compliant = {
				...manifest,
				fonts: fonts.map((entry) => entry.role === 'heading'
					? { ...entry, family: 'Monda' }
					: { ...entry, family: 'Alumni Sans SC' }),
				palette: compliantPalette,
			};
			writeManifest(siteRoot, compliant);
			const pass = runCheck(siteRoot);
			expect(pass.status).toBe(0);
			expect(pass.out).toBe('');
			// Hue 44 sits outside the interval.
			const outside = JSON.parse(JSON.stringify(compliantPalette)) as typeof palette;
			outside.light.brand.accent = '#6b5518';
			writeManifest(siteRoot, { ...compliant, palette: outside });
			const fail = runCheck(siteRoot);
			expect(fail.status).toBe(1);
			expect(fail.out).toContain('SITE_PACKAGE_ACCENT_CONSTRAINT');
			expect(fail.out).toContain('#6b5518');
		} finally {
			cleanup();
		}
	});

	test('a spec copy rewritten to admit the package still fails: the check recomputes', () => {
		const siteRoot = stageSite('site-1');
		try {
			const manifest = manifestAt(siteRoot);
			const fonts = manifest.fonts as Record<string, unknown>[];
			// Stage a spec whose constraint names the package's family — a
			// checker trusting the copy would pass it; recompute must refuse it
			// when the family lies outside the real draw. 'Not A Drawn Family'
			// is never in any shortlist.
			const bad = fonts.map((entry) => entry.role === 'heading' ? { ...entry, family: 'Not A Drawn Family' } : entry);
			writeManifest(siteRoot, { ...manifest, fonts: bad });
			const specPath = join(dirname(siteRoot), '00-network', 'homepage-design-specs', 'site-1.yaml');
			mkdirSync(dirname(specPath), { recursive: true });
			writeFileSync(specPath, [
				'unit: site',
				'site_id: site-1',
				'constraint:',
				'  rule_version: \'1\'',
				'  heading:',
				'    - { id: not-a-drawn-family, family: \'' + 'Not A Drawn Family' + '\' }',
				'  body: []',
				'  accent: { hue_centre: 0, hue_halfwidth: 359, saturation_min: 0 }',
			].join('\n') + '\n');
			const result = runCheck(siteRoot);
			expect(result.status).toBe(1);
			expect(result.out).toContain('SITE_PACKAGE_FONT_CONSTRAINT');
			expect(result.out).toContain('Not A Drawn Family');
		} finally {
			cleanup();
		}
	});

	test('a malformed network.json is refused instead of silently falling back', () => {
		const siteRoot = stageSite('site-1');
		try {
			writeFileSync(join(dirname(siteRoot), 'network.json'), '{not json');
			const result = runCheck(siteRoot);
			expect(result.status).toBe(1);
			expect(result.out).toContain('SITE_PACKAGE_CONSTRAINT_IDENTITY');
			expect(result.out).toContain('network.json');
		} finally {
			cleanup();
		}
	});
});

// footer-link-block: every {{{client_link}}} slot in chrome.html sits alone in
// its own block — the nearest non-inline ancestor holds no text other than the
// slot and no non-inline child elements, with a, span, small, strong, em, b, i
// as the inline wrappers. The rule runs on the template source, so a labelled
// empty slot on a home-placement site is the same refusal as a labelled footer
// anchor (#527's shape, criteria 1-3).
describe('check-site-design client-link own-block rule', () => {
	const chromePath = (siteRoot: string): string =>
		join(siteRoot, '05-design-system', 'site-design', 'chrome.html');
	const insertFooter = (siteRoot: string, footer: string): void => {
		const path = chromePath(siteRoot);
		writeFileSync(path, readFileSync(path, 'utf8').replace('</body>', footer + '</body>'));
	};

	const labelledFooters = [
		['plain label', '<footer><p>Greenwich location: {{{client_link}}}</p></footer>'],
		['label inside an inline wrapper', '<footer><p><span>Greenwich location:</span> {{{client_link}}}</p></footer>'],
		['label beside a spaced binding', '<footer><p>Greenwich location: {{{ client_link }}}</p></footer>'],
	] as const;
	for (const [label, footer] of labelledFooters) {
		test(`designer text beside the slot in its block fails on a footer site (${label})`, () => {
			const siteRoot: string = stageFooterSite('site-1');
			try {
				insertFooter(siteRoot, footer);
				const result: ReturnType<typeof runCheck> = runCheck(siteRoot);
				expect(result.status).toBe(1);
				expect(result.out).toContain('SITE_PACKAGE_CLIENT_LINK');
			} finally {
				cleanup();
			}
		});
	}

	test('designer text beside a slot that renders empty fails the same on a home-placement site', () => {
		const siteRoot: string = stageSite('site-1');
		try {
			insertFooter(siteRoot, '<footer><p>Greenwich location: {{{client_link}}}</p></footer>');
			const result: ReturnType<typeof runCheck> = runCheck(siteRoot);
			expect(result.status).toBe(1);
			expect(result.out).toContain('SITE_PACKAGE_CLIENT_LINK');
		} finally {
			cleanup();
		}
	});

	const looseFooters = [
		['text sibling block', '<footer><p class="text-role-muted">© {{site.name}}</p>{{{client_link}}}</footer>'],
		['empty non-inline sibling', '<footer><hr>{{{client_link}}}</footer>'],
	] as const;
	for (const [label, footer] of looseFooters) {
		test(`a slot loose in the footer beside sibling blocks fails (${label})`, () => {
			const siteRoot: string = stageFooterSite('site-1');
			try {
				insertFooter(siteRoot, footer);
				const result: ReturnType<typeof runCheck> = runCheck(siteRoot);
				expect(result.status).toBe(1);
				expect(result.out).toContain('SITE_PACKAGE_CLIENT_LINK');
			} finally {
				cleanup();
			}
		});
	}

	test('a slot alone in its own block passes with other footer text in sibling blocks', () => {
		for (const footer of [
			'<footer><p class="text-role-muted">© {{site.name}}</p><p>{{{client_link}}}</p></footer>',
			'<footer><p class="text-role-muted">© {{site.name}}</p><p><span>{{{client_link}}}</span></p></footer>',
			'<footer><p>\n  {{{client_link}}}\n</p></footer>',
		]) {
			const siteRoot: string = stageFooterSite('site-1');
			try {
				insertFooter(siteRoot, footer);
				const result: ReturnType<typeof runCheck> = runCheck(siteRoot);
				expect(result.status).toBe(0);
				expect(result.out).toBe('');
			} finally {
				cleanup();
			}
		}
	});
});
