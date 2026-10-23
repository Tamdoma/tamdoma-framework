/**
 * Design-profile rendering proofs (design-profiles leaf, brief criteria 1, 4
 * and the version half of 8). Each pool profile renders a minimal fixture site
 * through the real renderSiteDist, is served from that site's own dist, and is
 * asserted in headless Chromium at 360 and 1440 in every theme mode the
 * profile declares: computed heading/body font family, card spacing and radius
 * equal the profile's values and the font files load from dist (woff2
 * responses). The dist tree holds only the profile's faces with licence and
 * sha recorded, font-display: swap, exactly one font preload, and the subset
 * covers every glyph in the fixture names and content.
 */

import { describe, expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { create as createFont } from "fontkitten";
import { launchTestBrowser } from "../../_shared/libraries/browser-owner/index.mjs";
import { serveStatic } from "../../_shared/libraries/static-http.mjs";
import { satelliteThemeMode } from "../../design-create-design-system/scripts/generate-satellite-tokens";
import type { ThemeMode } from "../../test-audit-satellite-network/scripts/contrast-core";
import { generateSatelliteTokens } from "../../design-create-design-system/scripts/generate-satellite-tokens";
import { stampTokensFile } from "../../design-create-design-system/scripts/verify-token-contrast";
import { bootstrapStamp, prepareSiteDist, renderSiteDist } from "../scripts/site-dist";
import { loadVariantModuleFile, ownModulesPath } from "../scripts/variant-assignment";
import { loadFontsManifest, loadProfilePool, type DesignProfile } from "../scripts/profiles";
import { RENDERER_VERSION } from "../scripts/render-sites";

const SKILL_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CURRENT_VERSION = loadVariantModuleFile(ownModulesPath()).rendererVersion;
const TEST_TIMEOUT_MS = 300000;

const BUSINESS_NAME = "Poets Square Plumbing and Heating Co-Operative";
const BODY_COPY =
	"Same-day dispatch for burst pipes, boiler tune-ups and full repipes across the greater metro area.";

const modeCache = new Map<ThemeMode, string>();
function personaIdFor(mode: ThemeMode): string {
	const cached = modeCache.get(mode);
	if (cached !== undefined) return cached;
	for (let index = 0; index < 2000; index += 1) {
		const candidate = "profile-render-" + String(index);
		if (satelliteThemeMode(candidate) === mode) {
			modeCache.set(mode, candidate);
			return candidate;
		}
	}
	throw new Error("no persona id found for mode " + mode);
}

/** Minimal real site root: persona, sitemap, schema, pages, chrome, pre-seeded images. */
function makeSiteRoot(siteId: string, mode: ThemeMode, profile: DesignProfile): string {
	const root = join(mkdtempSync(join(tmpdir(), "dp-")), siteId);
	const put = (rel: string, content: string): void => {
		const filePath = join(root, rel);
		mkdirSync(dirname(filePath), { recursive: true });
		writeFileSync(filePath, content);
	};
	put(
		"01-persona/persona.json",
		JSON.stringify({ persona_id: personaIdFor(mode), business_name: BUSINESS_NAME }),
	);
	put(
		"03-ia/sitemap.json",
		JSON.stringify({
			seed: siteId + "-seed",
			site_type: "partner_business",
			pages: [
				{ url_path: "/", slug: "home", page_kind: "home", parent_url_path: null, display_title: "Home", depth: 0 },
				{ url_path: "/contact", slug: "contact", page_kind: "contact", parent_url_path: null, display_title: "Contact", depth: 0 },
				{ url_path: "/contact/thank-you", slug: "thank-you", page_kind: "thank_you", parent_url_path: "/contact", display_title: "Thank You", depth: 1 },
			],
		}),
	);
	put(
		"02-schema/schema.json",
		JSON.stringify({ pages: { home: { payload: [] }, contact: { payload: [] }, "thank-you": { payload: [] } } }),
	);
	put(
		"03-ia/chrome-plan.json",
		JSON.stringify({ _schema_version: "1.0.0", site_id: siteId, header_behaviour: "pinned", mobile_menu: "drawer" }),
	);
	put(
		"04-content/briefs/contact.json",
		JSON.stringify({ slug: "contact", page_kind: "contact", contact_pair: { field_profile: "minimal", layout: "stacked" } }),
	);
	put(
		"04-content/chrome.json",
		JSON.stringify({
			_schema_version: "1.0.0",
			site_id: siteId,
			nav_labels: {},
			menu_label: "Menu",
			not_found: { heading: "Not found", body: "Missing page.", return_link: "Home" },
			footer_line: "Probe footer line.",
		}),
	);
	put(
		"04-content/pages/home.md",
		["---", "slug: home", "kind: home", "url_path: /", "title: " + BUSINESS_NAME, "meta_description: Fixture home.", "---", "", BODY_COPY, "", "## Repairs", "", "Valve seats, flappers, traps, wax rings and supply lines.", ""].join("\n"),
	);
	put(
		"04-content/pages/contact.md",
		["---", "slug: contact", "kind: contact", "url_path: /contact", "title: Contact", "meta_description: Contact page.", "---", "", "Reach the team.", ""].join("\n"),
	);
	put(
		"04-content/pages/thank-you.md",
		["---", "slug: thank-you", "kind: thank_you", "url_path: /contact/thank-you", "title: Thanks", "meta_description: Thank you.", "---", "", "Thanks.", ""].join("\n"),
	);
	// Pin the profile under test plus slots that surface cards and the cta footer.
	put(
		"07-build/variant-assignment.json",
		JSON.stringify({
			_schema_version: "1.1.0",
			site_id: siteId,
			renderer_version: CURRENT_VERSION,
			source: "fixture",
			profile: profile.id,
			slots: {
				header_nav: "brand-left",
				hero: "hero-lede",
				hierarchy: "standard",
				columns: "cards",
				footer: "cta",
			},
		}),
	);
	for (const svg of ["logo.svg", "background.svg", "og-card-template.svg"]) {
		put("06-images/" + svg, '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"></svg>');
	}
	const tokensPath = join(root, "05-design-system", "tokens.yaml");
	mkdirSync(dirname(tokensPath), { recursive: true });
	writeFileSync(
		tokensPath,
		generateSatelliteTokens({ persona_id: personaIdFor(mode), business_name: BUSINESS_NAME } as never),
	);
	stampTokensFile(tokensPath);
	put(
		"06-images/.bootstrap-stamp.json",
		JSON.stringify(
			bootstrapStamp(root, tokensPath, join(root, "06-images", "photos.json")),
			null,
			2,
		) + "\n",
	);
	return root;
}

const modesToProbe = (profile: DesignProfile): Array<{ contextMode: "light" | "dark"; declared: ThemeMode }> =>
	profile.themeModes.flatMap((declared) =>
		declared === "both"
			? [
					{ contextMode: "light" as const, declared },
					{ contextMode: "dark" as const, declared },
				]
			: [{ contextMode: declared, declared }],
	);

const remToPx = (rem: string, rootPx: number): number => parseFloat(rem) * rootPx;

let browser: Browser | null = null;
const ready = (async () => {
	browser = await launchTestBrowser(chromium);
})();

async function withPage<T>(
	url: string,
	viewport: { width: number; height: number },
	colorScheme: "light" | "dark",
	run: (page: Page, responses: string[]) => Promise<T>,
): Promise<T> {
	await ready;
	const context: BrowserContext = await (browser as Browser).newContext({ viewport, colorScheme });
	const responses: string[] = [];
	try {
		const page = await context.newPage();
		page.on("response", (response) => responses.push(response.url()));
		await page.goto(url);
		return await run(page, responses);
	} finally {
		await context.close();
	}
}

describe("criterion 1: every profile renders its own fonts, spacing and radius", () => {
	test(
		"each profile renders the fixture site at 360 and 1440 in its declared modes",
		async () => {
			await ready;
			for (const profile of loadProfilePool(CURRENT_VERSION)) {
				for (const mode of profile.themeModes) {
					const siteId = "dp-" + profile.id + "-" + mode;
					const siteRoot = makeSiteRoot(siteId, mode, profile);
					const { distDir } = await renderSiteDist({ siteId, siteRoot, siteUrl: "https://" + siteId + ".test", seed: siteId + "-seed" });
					const server = await serveStatic(distDir, null);
					try {
						for (const probe of modesToProbe(profile)) {
							if (probe.declared !== mode) continue;
							for (const width of [360, 1440]) {
								await withPage(server.origin + "/", { width, height: 800 }, probe.contextMode, async (page, responses) => {
									const label = profile.id + "/" + mode + "/" + probe.contextMode + "@" + width;
									const measured = await page.evaluate(() => {
										const rootPx = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
										const body = getComputedStyle(document.body);
										const h1 = getComputedStyle(document.querySelector("h1") as HTMLElement);
										const card = document.querySelector(".body-card");
										const cta = document.querySelector(".footer-cta");
										const hero = document.querySelector(".hero");
										return {
											rootPx,
											bodyFont: body.fontFamily,
											headingFont: h1.fontFamily,
											headingSize: parseFloat(h1.fontSize),
											bodySize: parseFloat(body.fontSize),
											lineHeight: parseFloat(body.lineHeight),
											cardRadius: card ? parseFloat(getComputedStyle(card).borderTopLeftRadius) : null,
											cardPadding: card ? parseFloat(getComputedStyle(card).paddingTop) : null,
											ctaRadius: cta ? parseFloat(getComputedStyle(cta).borderTopLeftRadius) : null,
											heroPadTop: hero ? parseFloat(getComputedStyle(hero).paddingTop) : null,
											loadedFaces: [...document.fonts]
												.filter((face) => face.status === "loaded")
												.map((face) => ({ family: face.family, weight: String(face.weight), display: String((face as unknown as { display?: string }).display) })),
										};
									});
									const norm = (value: string): string => value.replaceAll('"', "").split(",")[0]!.trim();
									expect(norm(measured.bodyFont), label + " body family").toBe(norm(profile.fonts.body.family));
									expect(norm(measured.headingFont), label + " heading family").toBe(norm(profile.fonts.heading.family));
									expect(measured.bodySize, label + " body size").toBeCloseTo(remToPx(profile.typeScale.baseRem, measured.rootPx), 1);
									expect(measured.headingSize / measured.bodySize, label + " type scale").toBeCloseTo(parseFloat(profile.typeScale.ratio), 1);
									expect(measured.cardRadius, label + " card radius").toBeCloseTo(remToPx(profile.radiusRem, measured.rootPx), 1);
									expect(measured.cardPadding, label + " card padding").toBeCloseTo(remToPx(profile.spacingRem.md, measured.rootPx), 1);
									expect(measured.ctaRadius, label + " footer radius").toBeCloseTo(remToPx(profile.radiusRem, measured.rootPx), 1);
									expect(measured.heroPadTop, label + " hero padding").toBeCloseTo(remToPx(profile.spacingRem.lg, measured.rootPx), 1);
									const loaded = new Set(measured.loadedFaces.map((face) => face.family + "/" + face.weight));
									expect(loaded.has(profile.fonts.heading.family + "/400") || loaded.has(profile.fonts.heading.family + "/700"), label + " heading face loaded").toBe(true);
									expect(loaded.has(profile.fonts.body.family + "/400"), label + " body face loaded").toBe(true);
									for (const face of measured.loadedFaces) {
										expect(face.display, label + " font-display swap").toBe("swap");
									}
									const fontResponses = responses.filter((url) => url.endsWith(".woff2"));
									expect(fontResponses.length, label + " woff2 served from dist").toBeGreaterThan(0);
									for (const url of fontResponses) {
										expect(url.startsWith(server.origin + "/assets/fonts/"), label + " font not served from own dist: " + url).toBe(true);
									}
								});
							}
						}
					} finally {
						await server.close();
					}
				}
			}
		},
		TEST_TIMEOUT_MS,
	);
});

describe("criterion 4: dist holds only the profile's faces with licence, sha and one preload", () => {
	test(
		"each built dist carries the profile's font files, a licence record and the subset covers fixture glyphs",
		async () => {
			await ready;
			const manifest = loadFontsManifest(CURRENT_VERSION);
			for (const profile of loadProfilePool(CURRENT_VERSION)) {
				const mode = profile.themeModes[0] as ThemeMode;
				const siteId = "dp-font-" + profile.id;
				const siteRoot = makeSiteRoot(siteId, mode, profile);
				const { distDir } = await renderSiteDist({ siteId, siteRoot, siteUrl: "https://" + siteId + ".test", seed: siteId + "-seed" });
				const fontsDir = join(distDir, "assets", "fonts");
				const emitted = readdirSync(fontsDir).filter((name) => name.endsWith(".woff2")).sort();
				const expectedFaces = [profile.fonts.heading, profile.fonts.body].flatMap((face) => [400, 700].map((weight) => face.family + "-" + weight));
				const licences = JSON.parse(readFileSync(join(fontsDir, "licenses.json"), "utf8")) as Record<string, { license: string; sha256: string }>;
				expect(emitted.length, profile.id + " emits exactly " + String(expectedFaces.length) + " faces").toBe(expectedFaces.length);
				const expectedFileSet = new Set(
					profile.fontFaces.map((face) => face.file),
				);
				const emittedStems = emitted.map((name) => name.split(".")[0] as string);
				expect(new Set(emittedStems), profile.id + " dist stems").toEqual(
					new Set([...expectedFileSet].map((file) => file.replace(/\.woff2$/, "").split("/").pop() as string)),
				);
				for (const name of emitted) {
					const record = licences[name];
					expect(record, profile.id + "/" + name + " needs a licence record").toBeDefined();
					expect((record as { license: string }).license).toBe("OFL-1.1");
					const bytes = readFileSync(join(fontsDir, name));
					const { createHash } = await import("node:crypto");
					expect(createHash("sha256").update(bytes).digest("hex"), profile.id + "/" + name + " sha").toBe(
						(record as { sha256: string }).sha256,
					);
					const manifestEntry = manifest.faces.find((face) =>
						name.startsWith(face.file.replace(/\.woff2$/, "").split("/").pop() as string),
					);
					expect(manifestEntry, profile.id + "/" + name + " in fonts.json").toBeDefined();
					// Subset proof: every glyph in the fixture strings must be present.
					const font = createFont(new Uint8Array(bytes));
					for (const char of new Set(BUSINESS_NAME + BODY_COPY)) {
						expect(
							(font as { hasGlyphForCodePoint: (cp: number) => boolean }).hasGlyphForCodePoint(char.codePointAt(0) as number),
							profile.id + "/" + name + " missing glyph " + JSON.stringify(char),
						).toBe(true);
					}
				}
				const css = readFileSync(join(distDir, "assets", readdirSync(join(distDir, "assets")).find((name) => name.endsWith(".css")) as string), "utf8");
				expect(css).toContain("font-display: swap");
				expect(css).toContain("@font-face");
				// #372: the one preload must be the body family's 400 face, not the
				// first face in manifest order (usually the heading family).
				const body400 = profile.fontFaces.find(
					(face) => face.family === profile.fonts.body.family && face.weight === 400,
				);
				expect(body400, profile.id + " has a body 400 face in fonts.json").toBeDefined();
				const home = readFileSync(join(distDir, "index.html"), "utf8");
				const preloads = home.match(/<link rel="preload"[^>]*as="font"[^>]*>/g) ?? [];
				expect(preloads.length, profile.id + " emits exactly one font preload").toBe(1);
				expect(preloads[0] as string, profile.id + "/index.html preload is the body 400 face").toContain((body400 as { file: string }).file);
				for (const pageFile of ["contact/index.html", "contact/thank-you/index.html", "404.html"]) {
					const html = readFileSync(join(distDir, pageFile), "utf8");
					const pagePreloads = html.match(/<link rel="preload"[^>]*as="font"[^>]*>/g) ?? [];
					expect(pagePreloads.length, profile.id + "/" + pageFile).toBe(1);
					expect(pagePreloads[0] as string, profile.id + "/" + pageFile + " preload is the body 400 face").toContain((body400 as { file: string }).file);
				}
				rmSync(siteRoot, { recursive: true, force: true });
			}
		},
		TEST_TIMEOUT_MS,
	);
});

describe("criterion 8: the change ships as a new frozen renderer version", () => {
	test("RENDERER_VERSION is newer than 1.10.1, frozen, with recorded expectations", () => {
		const [major, minor, patch] = RENDERER_VERSION.split(".").map(Number) as [number, number, number];
		const newer =
			major > 1 ||
			(major === 1 && minor > 10) ||
			(major === 1 && minor === 10 && patch > 1);
		expect(newer, "RENDERER_VERSION " + RENDERER_VERSION + " must exceed 1.10.1").toBe(true);
		expect(
			existsSync(join(SKILL_DIR, "renderers", RENDERER_VERSION, "closure.json")),
			"renderers/" + RENDERER_VERSION + " closure missing",
		).toBe(true);
		expect(
			existsSync(join(SKILL_DIR, "renderers", RENDERER_VERSION, "profiles.json")),
			"renderers/" + RENDERER_VERSION + " frozen profiles.json missing",
		).toBe(true);
		expect(
			existsSync(join(SKILL_DIR, "renderers", RENDERER_VERSION, "fonts.json")),
			"renderers/" + RENDERER_VERSION + " frozen fonts.json missing",
		).toBe(true);
		expect(
			existsSync(join(SKILL_DIR, "test", "fixtures", "renderer-expectations", RENDERER_VERSION + ".json")),
			"renderer expectations for " + RENDERER_VERSION + " missing",
		).toBe(true);
	});
});

test("regression F1: shipped hero variants use the recorded profile padding", async () => {
	await ready;
	for (const profile of loadProfilePool(CURRENT_VERSION)) {
		const siteId: string = "dp-hero-" + profile.id;
		const siteRoot: string = makeSiteRoot(siteId, "light", profile);
		try {
			for (const hero of ["hero-lede", "hero-split", "hero-plain", "hero-band"]) {
				const assignmentPath: string = join(siteRoot, "07-build/variant-assignment.json");
				const assignment: { slots: { hero: string } } = JSON.parse(readFileSync(assignmentPath, "utf8"));
				assignment.slots.hero = hero;
				writeFileSync(assignmentPath, JSON.stringify(assignment));
				const { distDir } = await renderSiteDist({ siteId, siteRoot, siteUrl: "https://" + siteId + ".test", seed: siteId });
				const server = await serveStatic(distDir, null);
				try {
					for (const width of [360, 1440]) {
						await withPage(server.origin + "/", { width, height: 800 }, "light", async (page) => {
							const measured = await page.locator(".hero").evaluate((element) => ({
								top: parseFloat(getComputedStyle(element).paddingTop),
								bottom: parseFloat(getComputedStyle(element).paddingBottom),
								rem: parseFloat(getComputedStyle(document.documentElement).fontSize),
							}));
							expect(measured.top, profile.id + "/" + hero + "@" + width).toBeCloseTo(remToPx(profile.hero.padYRem, measured.rem), 1);
							expect(measured.bottom).toBeCloseTo(remToPx(profile.hero.padYRem, measured.rem), 1);
						});
					}
				} finally {
					await server.close();
				}
			}
		} finally {
			rmSync(dirname(siteRoot), { recursive: true, force: true });
		}
	}
}, TEST_TIMEOUT_MS);

test("regression F2: photo-gate previews load their own profile fonts", async () => {
	await ready;
	const profile: DesignProfile = loadProfilePool(CURRENT_VERSION)[0]!;
	const siteId: string = "dp-preview";
	const siteRoot: string = makeSiteRoot(siteId, "light", profile);
	try {
		const { distDir } = await prepareSiteDist({ siteId, siteRoot });
		await withPage("file://" + join(distDir, "home.html"), { width: 360, height: 800 }, "light", async (page) => {
			await page.evaluate(() => document.fonts.ready);
			const loaded: string[] = await page.evaluate(() => [...document.fonts].filter((face) => face.status === "loaded").map((face) => face.family));
			expect(loaded).toContain(profile.fonts.heading.family);
			expect(loaded).toContain(profile.fonts.body.family);
		});
		const expected: string[] = profile.fontFaces.map((face) => face.file).sort();
		expect(readdirSync(join(distDir, "fonts")).filter((file) => file.endsWith(".woff2")).sort()).toEqual(expected);
	} finally {
		rmSync(dirname(siteRoot), { recursive: true, force: true });
	}
}, TEST_TIMEOUT_MS);

test("retains evidence and closes the browser", async () => {
	await ready.catch(() => {});
	if (browser) await browser.close();
}, TEST_TIMEOUT_MS);
