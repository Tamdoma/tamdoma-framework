/**
 * menu-photo-release criterion proofs (criteria 1, 2, 3's render legs).
 *
 * Every leg renders a homepage-chain site-1 package site through the frozen
 * 1.13.1 render.js spawned with cwd pinned to the skill dir (the #494 bug was
 * an un-pinned spawn cwd), then measures the emitted page in a browser.
 *
 * Criterion 1: a chrome.json menu_label of "Browse & book" prints as the
 * escaped toggle text, the empty .menu-icon span draws no glyph open or
 * closed under a package stylesheet without .menu-icon rules, and a site
 * with no chrome.json shows "Menu" on the derived-nav fallback. Open,
 * Escape-refocus and focus-out behave as before.
 *
 * Criterion 2: a section-background photo paints around the opaque card at
 * 390px and 1440px through the renderer-owned :where() default; a package
 * rule written with a bare element selector replaces that geometry.
 *
 * Criterion 3: a recordless package site resolves RENDERER_VERSION and
 * renders through renderers/1.13.1/render.js (the chromeless leg doubles as
 * the fallback label proof).
 */

import { describe, expect, test, afterAll } from "bun:test";
import { spawnSync } from "node:child_process";
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type Page } from "@playwright/test";
import sharp from "sharp";
import { launchTestBrowser } from "../../_shared/libraries/browser-owner/index.mjs";
import { serveStatic } from "../../_shared/libraries/static-http.mjs";
import {
	activateRunRoot,
	copyTree,
	linkOrSandboxClaude,
	makeRunRoot,
	readJson,
	sha256,
	writeJson,
} from "./fixture-ctx";
import {
	chainRoot,
	seedChain,
} from "../../../workspaces/seo/satellite-network/test/run-fixture-network";
import { SITE_PACKAGE_DIR } from "../../_shared/libraries/site-design";
import { RENDERER_VERSION, resolveRendererVersion } from "../scripts/render-sites";

const HERE = dirname(fileURLToPath(import.meta.url));
const SKILL_DIR = resolve(HERE, "..");
const REPO = resolve(SKILL_DIR, "..", "..", "..");
const RELEASE_VERSION = "1.13.1";
const VERSION_DIR = join(SKILL_DIR, "renderers", RELEASE_VERSION);
const SITE_PACKAGES = join(
	REPO,
	".claude",
	"workspaces",
	"seo",
	"satellite-network",
	"test",
	"fixture-network",
	"homepage-chain",
	"site-packages",
);
const TEST_TIMEOUT_MS = 120000;

const FM_RE = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/;

/** sha256 of the post-frontmatter body, the hash photos.json records. */
function bodyHash(siteRoot: string, slug: string): string {
	const pagesDir = join(siteRoot, "04-content", "pages");
	for (const name of readdirSync(pagesDir)) {
		if (!name.endsWith(".md")) continue;
		const raw = readFileSync(join(pagesDir, name), "utf8");
		const match = raw.match(FM_RE);
		if (match !== null && (match[1] as string).includes(`slug: ${slug}`)) {
			return sha256(match[2] as string);
		}
	}
	throw new Error(`no page body for slug ${slug}`);
}

const workRoots: string[] = [];

/**
 * One seeded chain site-1 with the committed package, optionally relabelled
 * chrome, dropped chrome.json, a section-background photo on home and an
 * appended package stylesheet rule; rendered by the frozen bundle.
 */
async function buildSite(input: {
	tag: string;
	menuLabel?: string;
	dropChrome?: boolean;
	photo?: boolean;
	cssAppend?: string;
}): Promise<{ siteRoot: string; distDir: string }> {
	const workDir = mkdtempSync(join(tmpdir(), "menu-photo-" + input.tag + "-"));
	workRoots.push(workDir);
	const ctx = makeRunRoot(workDir);
	linkOrSandboxClaude(ctx, REPO, null);
	seedChain(ctx);
	const siteRoot = join(chainRoot(ctx), "site-1");
	copyTree(join(SITE_PACKAGES, "site-1"), join(siteRoot, SITE_PACKAGE_DIR));
	rmSync(join(siteRoot, "03-ia", "chrome-plan.json"), { force: true });
	const chromePath = join(siteRoot, "04-content", "chrome.json");
	if (input.dropChrome === true) {
		rmSync(chromePath, { force: true });
	} else if (input.menuLabel !== undefined) {
		writeJson(chromePath, {
			...readJson<Record<string, unknown>>(chromePath),
			menu_label: input.menuLabel,
		});
	}
	if (input.photo === true) {
		// A real decodable JPEG: the painted-background assertion measures
		// exposed photo area, so the asset must actually render in the browser.
		const jpeg = await sharp({
			create: {
				width: 1200,
				height: 800,
				channels: 3,
				background: { r: 170, g: 60, b: 40 },
			},
		})
			.jpeg()
			.toBuffer();
		const photoDir = join(siteRoot, "06-images", "pages", "home");
		mkdirSync(photoDir, { recursive: true });
		writeFileSync(join(photoDir, "wall.jpg"), jpeg);
		writeJson(join(siteRoot, "06-images", "photos.json"), {
			_schema_version: "1.0.0",
			entries: [
				{
					file: "wall.jpg",
					page: "home",
					placement: "section-background",
					target: "services-summary",
					decorative: true,
				},
			],
			_content_hashes: { home: bodyHash(siteRoot, "home") },
		});
	}
	if (input.cssAppend !== undefined) {
		const cssPath = join(siteRoot, SITE_PACKAGE_DIR, "site.css");
		writeFileSync(cssPath, readFileSync(cssPath, "utf8") + input.cssAppend);
	}
	activateRunRoot(ctx);
	mkdirSync(join(siteRoot, "07-build"), { recursive: true });
	const requestPath = join(siteRoot, "07-build", ".render-request.json");
	writeFileSync(
		requestPath,
		JSON.stringify({
			site_root: siteRoot,
			site_id: "site-1",
			site_url: "https://site-1.fixture.test",
			seed: "site-1",
		}),
	);
	const proc = spawnSync("bun", [join(VERSION_DIR, "render.js"), requestPath], {
		encoding: "utf8",
		// #494: sibling test files chdir into run roots they delete; never let
		// this spawn inherit the shared process cwd.
		cwd: SKILL_DIR,
	});
	rmSync(requestPath, { force: true });
	expect(
		proc.status,
		`render.js ${RELEASE_VERSION} exit: ${proc.stderr.slice(-400)}`,
	).toBe(0);
	const out = JSON.parse(proc.stdout.trim().split("\n").pop() ?? "") as {
		renderer_version?: string;
	};
	expect(out.renderer_version).toBe(RELEASE_VERSION);
	return { siteRoot, distDir: join(siteRoot, "07-build", "dist") };
}

interface Served {
	origin: string;
	close: () => Promise<unknown>;
}

let browser: Browser | null = null;
const servers: Served[] = [];

async function serveDist(distDir: string): Promise<string> {
	const server = (await serveStatic(distDir, null)) as Served;
	servers.push(server);
	return server.origin;
}

async function getBrowser(): Promise<Browser> {
	if (browser === null) browser = await launchTestBrowser(chromium);
	return browser;
}

afterAll(async () => {
	await browser?.close();
	for (const server of servers.splice(0)) await server.close();
	process.chdir(REPO);
	for (const root of workRoots.splice(0)) {
		rmSync(root, { recursive: true, force: true });
	}
});

/** Computed ::before content of the toggle's .menu-icon span. */
const iconContent = (page: Page): Promise<string> =>
	page.evaluate(
		() =>
			getComputedStyle(
				document.querySelector(
					".site-menu > summary .menu-icon",
				) as Element,
				"::before",
			).content,
	);

describe("criterion 1: per-site menu label, no renderer glyph", () => {
	test(
		"the frozen page prints the escaped menu_label, no glyph, same open/close behaviour",
		async () => {
			const build = await buildSite({ tag: "menu", menuLabel: "Browse & book" });
			const indexHtml = readFileSync(
				join(build.distDir, "index.html"),
				"utf8",
			);
			// esc() encodes the ampersand in the emitted toggle label.
			expect(indexHtml).toContain(
				'<span class="menu-label">Browse &amp; book</span>',
			);
			const origin = await serveDist(build.distDir);
			const page = await (await getBrowser()).newPage({
				viewport: { width: 390, height: 844 },
			});
			try {
				await page.goto(origin + "/index.html");
				const menu = page.locator("details.site-menu");
				const label = page.locator(
					".site-menu > summary .menu-label",
				);
				expect(await label.textContent()).toBe("Browse & book");
				// No renderer glyph, closed or open.
				expect(await iconContent(page)).toBe("none");
				await menu.locator("summary").click();
				expect(await menu.getAttribute("open")).not.toBeNull();
				expect(await iconContent(page)).toBe("none");
				// Escape closes and refocuses the summary.
				await page.keyboard.press("Escape");
				expect(await menu.getAttribute("open")).toBeNull();
				expect(
					await page.evaluate(() => document.activeElement?.tagName),
				).toBe("SUMMARY");
				// Focus leaving the open menu closes it.
				await menu.locator("summary").click();
				expect(await menu.getAttribute("open")).not.toBeNull();
				await page.locator("#main").click();
				expect(await menu.getAttribute("open")).toBeNull();
			} finally {
				await page.close();
			}
		},
		TEST_TIMEOUT_MS,
	);

	test(
		'a recordless package site with no chrome.json resolves and renders "Menu" through 1.13.1',
		async () => {
			const build = await buildSite({ tag: "chromeless", dropChrome: true });
			await expect(
				resolveRendererVersion({
					siteRoot: build.siteRoot,
					siteId: "site-1",
				}),
			).resolves.toBe(RENDERER_VERSION);
			const indexHtml = readFileSync(
				join(build.distDir, "index.html"),
				"utf8",
			);
			expect(indexHtml).toContain(
				'<span class="menu-label">Menu</span>',
			);
		},
		TEST_TIMEOUT_MS,
	);
});

describe("criterion 2: section photo painted around the card", () => {
	const sectionMeasures = `
		(() => {
			const section = document.querySelector('section[data-section="services-summary"]');
			const card = section.querySelector('.bg-surface-card');
			const sr = section.getBoundingClientRect();
			const cr = card.getBoundingClientRect();
			const cs = getComputedStyle(section);
			const cc = getComputedStyle(card);
			return {
				top: cr.top - sr.top,
				right: sr.right - cr.right,
				bottom: sr.bottom - cr.bottom,
				left: cr.left - sr.left,
				backgroundImage: cs.backgroundImage,
				backgroundSize: cs.backgroundSize,
				cardBackground: cc.backgroundColor,
				paddingTop: cs.paddingTop,
			};
		})()
	`;

	test(
		"exposed photo edges around the card at 390px and 1440px under the default stylesheet",
		async () => {
			const build = await buildSite({
				tag: "photo",
				menuLabel: "Browse & book",
				photo: true,
			});
			const origin = await serveDist(build.distDir);
			for (const width of [390, 1440]) {
				const page = await (await getBrowser()).newPage({
					viewport: { width, height: 900 },
				});
				try {
					await page.goto(origin + "/index.html");
					expect(
						await page
							.locator('section[data-section="services-summary"]')
							.count(),
					).toBe(1);
					const m = (await page.evaluate(sectionMeasures)) as {
						top: number;
						right: number;
						bottom: number;
						left: number;
						backgroundImage: string;
						backgroundSize: string;
						cardBackground: string;
						paddingTop: string;
					};
					expect(
						m.backgroundImage,
						`background-image at ${width}px`,
					).toContain("/assets/");
					expect(m.backgroundSize).toBe("cover");
					// The card stays opaque: only the padded ring shows the photo.
					expect(m.cardBackground).toMatch(/^rgb\(/);
					for (const edge of ["top", "right", "bottom", "left"] as const) {
						expect(
							m[edge],
							`${edge} exposed photo edge at ${width}px`,
						).toBeGreaterThan(12);
					}
				} finally {
					await page.close();
				}
			}
		},
		TEST_TIMEOUT_MS,
	);

	test(
		"a package rule with a bare element selector replaces the default section geometry",
		async () => {
			const build = await buildSite({
				tag: "override",
				photo: true,
				cssAppend: "\nsection { padding: 0; }\n",
			});
			const origin = await serveDist(build.distDir);
			const page = await (await getBrowser()).newPage({
				viewport: { width: 1440, height: 900 },
			});
			try {
				await page.goto(origin + "/index.html");
				expect(
					await page
						.locator('section[data-section="services-summary"]')
						.count(),
				).toBe(1);
				const paddingTop = (await page.evaluate(
					`getComputedStyle(document.querySelector('section[data-section="services-summary"]')).paddingTop`,
				)) as string;
				expect(paddingTop).toBe("0px");
			} finally {
				await page.close();
			}
		},
		TEST_TIMEOUT_MS,
	);
});
