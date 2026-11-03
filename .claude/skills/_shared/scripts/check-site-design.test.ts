/**
 * Save-check render coverage (renderer-package-cutover criterion 8):
 * check-site-design.ts must run the package's render rules (checkPackageRender)
 * beside validateSitePackage, so a package whose templates cannot render the
 * build's pages fails the save check with the same rule family the renderer
 * uses. Both committed fixture packages must pass clean.
 */

import { describe, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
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
