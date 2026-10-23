/**
 * Criteria 3+5 (sun-aesthetic #366 hero part + #371): a hero-background
 * placement emits a real sized <img> with eager/high priority and a srcset of
 * generated WebP derivatives, wraps the hero copy in an opaque white-on-scrim
 * foreground layer, and drops the bg-surface-card wrapper; pages without a
 * background photo keep the exact old markup; photos.json and source photo
 * bytes are unchanged after render. Negative checks feed mutated dist CSS
 * through the audit's own evidence path (blepsis
 * extract_text_style_evidence + evaluateTextStyleEvidence) and expect
 * measured-ratio findings.
 */

import { describe, expect, test } from "bun:test";
import {
	mkdirSync,
	mkdtempSync,
	readFileSync,
	readdirSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { sha256 } from "../../../hooks/infrastructure/hash-canonical";
import { launchTestBrowser } from "../../_shared/libraries/browser-owner/index.mjs";
import { serveStatic } from "../../_shared/libraries/static-http.mjs";
import { generateSatelliteTokens, satelliteThemeMode } from "../../design-create-design-system/scripts/generate-satellite-tokens";
import { stampTokensFile } from "../../design-create-design-system/scripts/verify-token-contrast";
import { evaluateTextStyleEvidence, type TextStyleEvidence } from "../../test-audit-satellite-network/scripts/contrast-core";
import { runNamedCheck, type AuditHandoff } from "../../test-audit-satellite-network/scripts/audit-core";
import { readImageDimensions } from "../scripts/photo-image";
import { bootstrapStamp, renderSiteDist } from "../scripts/site-dist";
import { loadVariantModuleFile, ownModulesPath } from "../scripts/variant-assignment";

const SKILL_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CURRENT_VERSION = loadVariantModuleFile(ownModulesPath()).rendererVersion;
const TEST_TIMEOUT_MS = 300000;
const HERO_JPG = resolve(
	SKILL_DIR,
	"..",
	"dev-build-astro",
	"test",
	"remote-image",
	"site",
	"src",
	"assets",
	"hero.jpg",
);

const VARIANTS = ["hero-lede", "hero-split", "hero-plain", "hero-band"] as const;
const BUSINESS_NAME = "Poets Square Plumbing and Heating Co-Operative";
const LONG_TITLE = "Repairs for every single-family and duplex fixture line";

let bothPersonaId: string | null = null;
function personaIdForBoth(): string {
	if (bothPersonaId !== null) return bothPersonaId;
	for (let index = 0; index < 2000; index += 1) {
		const candidate = "hero-fg-" + String(index);
		if (satelliteThemeMode(candidate) === "both") {
			bothPersonaId = candidate;
			return candidate;
		}
	}
	throw new Error("no persona id found for mode both");
}

const put = (root: string, rel: string, content: string | Uint8Array): void => {
	const filePath = join(root, rel);
	mkdirSync(dirname(filePath), { recursive: true });
	writeFileSync(filePath, content);
};

const shaOfFile = (path: string): string => sha256(readFileSync(path));

interface FixturePage {
	slug: string;
	kind: string;
	urlPath: string;
	title: string;
	body: string;
}

const PAGES: FixturePage[] = [
	{ slug: "home", kind: "home", urlPath: "/", title: "Home", body: "Same-day dispatch for burst pipes across the metro area.\n\n## Repairs\n\nValve seats, flappers and supply lines." },
	{ slug: "repairs", kind: "service", urlPath: "/repairs", title: LONG_TITLE, body: "We repair valves and flappers." },
	{ slug: "contact", kind: "contact", urlPath: "/contact", title: "Contact", body: "Reach the team." },
	{ slug: "thank-you", kind: "thank_you", urlPath: "/contact/thank-you", title: "Thanks", body: "Thanks." },
];

/** Post-frontmatter body bytes, matching parseFrontmatter's capture. */
const pageBody = (page: FixturePage): string => `\n${page.body}\n`;

const pageDoc = (page: FixturePage): string =>
	["---", `slug: ${page.slug}`, `kind: ${page.kind}`, `url_path: ${page.urlPath}`, `title: ${page.title}`, `meta_description: ${page.title} fixture.`, "---", "", page.body, ""].join("\n");

/**
 * Minimal satellite site root carrying 06-images/photos.json with one
 * hero-background entry per slug in heroPages (empty = no-photo shape).
 */
function makePhotoSite(
	siteId: string,
	variant: string,
	heroPages: string[],
): { siteRoot: string; photoBytes: Map<string, string>; photosJson: string } {
	const root = join(mkdtempSync(join(tmpdir(), "hero-photo-")), siteId);
	put(root, "01-persona/persona.json", JSON.stringify({ persona_id: personaIdForBoth(), business_name: BUSINESS_NAME }));
	put(
		root,
		"03-ia/sitemap.json",
		JSON.stringify({
			seed: siteId + "-seed",
			site_type: "partner_business",
			pages: PAGES.map((p) => ({ url_path: p.urlPath, slug: p.slug, page_kind: p.kind, parent_url_path: p.slug === "thank-you" ? "/contact" : null, display_title: p.title, depth: p.slug === "thank-you" ? 1 : 0 })),
		}),
	);
	put(root, "02-schema/schema.json", JSON.stringify({ pages: Object.fromEntries(PAGES.map((p) => [p.slug, { payload: [] }])) }));
	put(root, "03-ia/chrome-plan.json", JSON.stringify({ _schema_version: "1.0.0", site_id: siteId, header_behaviour: "static", mobile_menu: "drawer" }));
	put(root, "04-content/briefs/contact.json", JSON.stringify({ slug: "contact", page_kind: "contact", contact_pair: { field_profile: "minimal", layout: "stacked" } }));
	put(
		root,
		"04-content/chrome.json",
		JSON.stringify({ _schema_version: "1.0.0", site_id: siteId, nav_labels: {}, menu_label: "Menu", not_found: { heading: "Not found", body: "Missing page.", return_link: "Home" }, footer_line: "Probe footer line." }),
	);
	for (const page of PAGES) put(root, `04-content/pages/${page.slug}.md`, pageDoc(page));
	put(
		root,
		"07-build/variant-assignment.json",
		JSON.stringify({ _schema_version: "1.1.0", site_id: siteId, renderer_version: CURRENT_VERSION, source: "fixture", profile: "prof-editorial", slots: { header_nav: "brand-left", hero: variant, hierarchy: "standard", columns: "cards", footer: "cta" } }),
	);
	for (const svg of ["logo.svg", "background.svg", "og-card-template.svg"]) {
		put(root, "06-images/" + svg, '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"></svg>');
	}
	const photoBytes = new Map<string, string>();
	const entries = heroPages.map((slug) => {
		const rel = `06-images/pages/${slug}/hero.jpg`;
		put(root, rel, new Uint8Array(readFileSync(HERO_JPG)));
		photoBytes.set(slug, shaOfFile(join(root, rel)));
		return { file: "hero.jpg", page: slug, placement: "hero-background", target: "hero", decorative: true };
	});
	const contentHashes = Object.fromEntries(PAGES.map((p) => [p.slug, sha256(pageBody(p))]));
	const photosJson = JSON.stringify({ _schema_version: "1.0.0", entries, _content_hashes: contentHashes }, null, 2) + "\n";
	put(root, "06-images/photos.json", photosJson);
	const tokensPath = join(root, "05-design-system", "tokens.yaml");
	mkdirSync(dirname(tokensPath), { recursive: true });
	writeFileSync(tokensPath, generateSatelliteTokens({ persona_id: personaIdForBoth(), business_name: BUSINESS_NAME } as never));
	stampTokensFile(tokensPath);
	put(
		root,
		"06-images/.bootstrap-stamp.json",
		JSON.stringify(bootstrapStamp(root, tokensPath, join(root, "06-images", "photos.json")), null, 2) + "\n",
	);
	return { siteRoot: root, photoBytes, photosJson };
}

let browser: Browser | null = null;
const ready = (async () => {
	browser = await launchTestBrowser(chromium);
})();

const distPath = (urlPath: string): string =>
	urlPath === "/" ? "index.html" : `${urlPath.slice(1)}/index.html`;

const htmlAt = (distDir: string, urlPath: string): string =>
	readFileSync(join(distDir, distPath(urlPath)), "utf8");

/** The hero <section> markup, for the no-photo byte comparison. */
const heroSection = (html: string): string =>
	html.match(/<section class="hero[\s\S]*?<\/section>/)?.[0] ?? "";

/** Run a shipped frozen bundle against an already-staged site root. */
const runFrozenBundle = (version: string, siteRoot: string, siteId: string): void => {
	const requestPath = join(siteRoot, "07-build", ".render-request.json");
	writeFileSync(
		requestPath,
		JSON.stringify({ site_root: siteRoot, site_id: siteId, site_url: `https://${siteId}.test`, seed: siteId + "-seed" }),
	);
	const proc = spawnSync("bun", [join(SKILL_DIR, "renderers", version, "render.js"), requestPath], { encoding: "utf8" });
	expect(proc.status, `frozen ${version} bundle on ${siteId}: ` + proc.stderr.slice(-400)).toBe(0);
};

/** Inline the page's stylesheet so setContent renders real CSS. */
const inlineCss = (distDir: string, html: string): string =>
	html.replace(/<link rel="stylesheet" href="([^"]+)">/, (_m, href: string) => `<style>${readFileSync(join(distDir, href.replace(/^\//, "")), "utf8")}</style>`);

async function serveHtml<T>(
	html: string,
	width: number,
	scheme: "light" | "dark",
	run: (page: Page) => Promise<T>,
): Promise<T> {
	const context: BrowserContext = await (browser as Browser).newContext({ viewport: { width, height: 800 }, colorScheme: scheme });
	try {
		const page = await context.newPage();
		await page.setContent(html);
		return await run(page);
	} finally {
		await context.close();
	}
}

describe("criterion 5: hero-background renders a prioritized <img> with WebP srcset", () => {
	test(
		"each hero variant emits a sized eager <img>, a srcset of emitted webp derivatives, no CSS background, and leaves inputs untouched",
		async () => {
			for (const variant of VARIANTS) {
				const siteId = `hero5-${variant}`;
				const { siteRoot, photoBytes, photosJson } = makePhotoSite(siteId, variant, ["home", "repairs"]);
				try {
					const { distDir } = await renderSiteDist({ siteId, siteRoot, siteUrl: `https://${siteId}.test`, seed: siteId + "-seed" });
					const sourceWidth = readImageDimensions(new Uint8Array(readFileSync(HERO_JPG)), "jpg").width;
					for (const urlPath of ["/", "/repairs"]) {
						const label = `${variant} ${urlPath}`;
						const html = htmlAt(distDir, urlPath);
						expect(html, label + " emits a hero-bg img").toMatch(/<img[^>]*class="hero-bg"/);
						expect(html, label + " hero carries no CSS background").not.toMatch(/<section class="hero[^"]*" style="[^"]*background/);
						const imgTag = html.match(/<img[^>]*class="hero-bg"[^>]*>/)?.[0] ?? "";
						expect(imgTag, label + " img found").not.toBe("");
						expect(imgTag, label).toContain('loading="eager"');
						expect(imgTag, label).toContain('fetchpriority="high"');
						expect(imgTag, label).toMatch(/\swidth="\d+"/);
						expect(imgTag, label).toMatch(/\sheight="\d+"/);
						const srcsetAttr = imgTag.match(/\ssrcset="([^"]+)"/)?.[1] ?? "";
						expect(srcsetAttr, label + " srcset present").not.toBe("");
						const src = imgTag.match(/\ssrc="([^"]+)"/)?.[1] ?? "";
						const srcset = srcsetAttr.split(",").map((c) => c.trim()).filter((c) => c.length > 0);
						const widths = srcset.map((c) => Number(c.split(/\s+/)[1]?.replace("w", "")));
						expect([...widths].sort((a, b) => a - b), label + " srcset ascending").toEqual(widths);
						const urls = srcset.map((c) => c.split(/\s+/)[0] as string);
						const assetFiles = new Set(readdirSync(join(distDir, "assets")));
						for (let index = 0; index < urls.length; index += 1) {
							const name = urls[index]?.split("/").pop() as string;
							if (index < urls.length - 1) {
								expect(name.endsWith(".webp"), `${label} candidate ${name} is webp`).toBe(true);
							}
							expect(assetFiles.has(name), `${label} candidate ${name} emitted under dist/assets`).toBe(true);
						}
						expect(urls[urls.length - 1], label + " largest candidate is src").toBe(src);
						expect(src.endsWith(".jpg"), label + " src is the copied source").toBe(true);
						for (const w of widths.slice(0, -1)) {
							expect(w, `${label} candidate ${w}w within source width`).toBeLessThanOrEqual(sourceWidth);
						}
					}
					// Inputs untouched: photos.json bytes and photo source bytes unchanged.
					expect(readFileSync(join(siteRoot, "06-images", "photos.json"), "utf8"), "photos.json unchanged").toBe(photosJson);
					for (const slug of ["home", "repairs"]) {
						expect(shaOfFile(join(siteRoot, "06-images", "pages", slug, "hero.jpg")), slug + " photo bytes unchanged").toBe(photoBytes.get(slug));
					}
				} finally {
					rmSync(dirname(siteRoot), { recursive: true, force: true });
				}
			}
		},
		TEST_TIMEOUT_MS,
	);
});

describe("criterion 3: hero text sits white on the dark scrim over the photo", () => {
	test(
		"each variant x page x width renders white hero copy on the scrim with no card wrapper",
		async () => {
			await ready;
			for (const variant of VARIANTS) {
				const siteId = `hero3-${variant}`;
				const { siteRoot } = makePhotoSite(siteId, variant, ["home", "repairs"]);
				try {
					const { distDir } = await renderSiteDist({ siteId, siteRoot, siteUrl: `https://${siteId}.test`, seed: siteId + "-seed" });
					for (const urlPath of ["/", "/repairs"]) {
						for (const width of [360, 1440]) {
							for (const scheme of ["light", "dark"] as const) {
								const html = inlineCss(distDir, htmlAt(distDir, urlPath));
								await serveHtml(html, width, scheme, async (page) => {
									const label = `${variant} ${urlPath} @${width} ${scheme}`;
									const probe = await page.evaluate(() => {
										const hero = document.querySelector(".hero") as HTMLElement;
										const scrim = hero?.querySelector(".hero-scrim") as HTMLElement | null;
										const img = hero?.querySelector("img.hero-bg") as HTMLImageElement | null;
										const h1 = hero?.querySelector("h1") as HTMLElement | null;
										const title = hero?.querySelector(".hero-title") as HTMLElement | null;
										const lede = hero?.querySelector(".lede") as HTMLElement | null;
										const rect = (el: Element | null) => (el ? el.getBoundingClientRect() : null);
										return {
											heroRect: rect(hero),
											imgRect: rect(img),
											h1Color: h1 ? getComputedStyle(h1).color : null,
											titleColor: title ? getComputedStyle(title).color : null,
											ledeColor: lede ? getComputedStyle(lede).color : null,
											h1OnCard: h1?.closest(".bg-surface-card") !== null,
											h1InScrim: scrim !== null && h1 !== null && scrim.contains(h1),
											ledeInScrim: scrim !== null && lede !== null && scrim.contains(lede),
											h1WidthOk: h1 ? h1.scrollWidth <= h1.clientWidth + 1 : null,
											scrimBg: scrim ? getComputedStyle(scrim).backgroundColor : null,
											docWidthOk: document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
										};
									});
									expect(probe.h1Color, label + " h1 color").toBe("rgb(255, 255, 255)");
									expect(probe.h1OnCard, label + " h1 not under bg-surface-card").toBe(false);
									expect(probe.h1InScrim, label + " h1 inside hero-scrim").toBe(true);
									expect(probe.scrimBg, label + " scrim background").toBe("rgba(0, 0, 0, 0.65)");
									expect(probe.h1WidthOk, label + " title fits its box").not.toBe(false);
									expect(probe.docWidthOk, label + " no horizontal scroll").toBe(true);
									// The photo paints the whole hero box, not just the text column.
									const covers =
										probe.imgRect !== null &&
										probe.heroRect !== null &&
										probe.imgRect.width >= probe.heroRect.width - 1 &&
										probe.imgRect.height >= probe.heroRect.height - 1;
									expect(covers, label + " hero-bg covers the hero box").toBe(true);
									if (variant === "hero-lede" || variant === "hero-band" || variant === "hero-split") {
										expect(probe.ledeInScrim, label + " lede inside scrim").toBe(true);
										expect(probe.ledeColor, label + " lede color").toBe("rgb(255, 255, 255)");
									}
									if (variant === "hero-plain") {
										expect(probe.ledeInScrim, label + " hero-plain stays title-only").toBe(false);
									}
								});
							}
						}
					}
				} finally {
					rmSync(dirname(siteRoot), { recursive: true, force: true });
				}
			}
		},
		TEST_TIMEOUT_MS,
	);

	test(
		"a weakened scrim and a dark default foreground fail the audit's own evidence evaluator",
		async () => {
			const siteId = "hero3-neg";
			const { siteRoot } = makePhotoSite(siteId, "hero-lede", ["home"]);
			try {
				const { distDir } = await renderSiteDist({ siteId, siteRoot, siteUrl: `https://${siteId}.test`, seed: siteId + "-seed" });
				const cssFile = join(distDir, "assets", readdirSync(join(distDir, "assets")).find((f) => f.endsWith(".css")) as string);
				const css = readFileSync(cssFile, "utf8");
				const evidenceFor = async (mutated: string): Promise<TextStyleEvidence[]> => {
					const dir = mkdtempSync(join(tmpdir(), "hero-neg-"));
					try {
						for (const rel of ["index.html", "repairs/index.html"]) {
							const html = htmlAt(distDir, rel === "index.html" ? "/" : "/repairs").replace(
								/<link rel="stylesheet" href="([^"]+)">/,
								`<style>${mutated}</style>`,
							);
							const out = join(dir, rel);
							mkdirSync(dirname(out), { recursive: true });
							writeFileSync(out, html);
						}
						const server = await serveStatic(dir, null);
						try {
							const collected: TextStyleEvidence[] = [];
							for (const pageUrl of ["/", "/repairs/"]) {
								// Async spawn: spawnSync would block the loop serving the page.
								const proc = Bun.spawn({
									cmd: ["blepsis", "extract_text_style_evidence", `${server.origin}${pageUrl}`, "--color-scheme", "light"],
									stdout: "pipe",
									stderr: "pipe",
								});
								const [stdout, stderr, exitCode] = await Promise.all([
									new Response(proc.stdout).text(),
									new Response(proc.stderr).text(),
									proc.exited,
								]);
								if (exitCode !== 0) throw new Error("blepsis failed: " + stderr);
								const lines = stdout.trim().split("\n");
								const payload = JSON.parse(lines[lines.length - 1] as string) as { records?: TextStyleEvidence[] } | TextStyleEvidence[];
								collected.push(...(Array.isArray(payload) ? payload : (payload.records ?? [])));
							}
							return collected;
						} finally {
							await server.close();
						}
					} finally {
						rmSync(dir, { recursive: true, force: true });
					}
				};
				// blepsis selectors are tag paths without classes; the hero copy is
				// identified by its text. "Home" also names the nav link, but the
				// mutations only change hero rules so only the h1 can find there.
				const HERO_COPY = ["Home", "Same-day dispatch", "fixture line"];
				const heroFindings = (records: TextStyleEvidence[]) =>
					evaluateTextStyleEvidence(records).filter(
						(f) =>
							(f.measuredRatio !== undefined || f.unresolvedReason !== undefined) &&
							HERO_COPY.some((copy) => f.excerpt.includes(copy)),
					);
				// Weakened scrim: .65 -> .35; white text over a photo now fails.
				const weakened = css.replaceAll("rgba(0,0,0,.65)", "rgba(0,0,0,.35)").replaceAll("rgba(0, 0, 0, 0.65)", "rgba(0, 0, 0, 0.35)");
				expect(weakened !== css, "scrim mutation applied").toBe(true);
				const weakRecords = await evidenceFor(weakened);
				expect(weakRecords.length, "blepsis emitted records").toBeGreaterThan(0);
				expect(heroFindings(weakRecords).length, "weakened scrim fails the audit evaluator").toBeGreaterThan(0);
				// Dark default foreground: drop the scrim's --fg-* overrides so the
				// copy inherits the scheme's dark text. On the scrim-over-white
				// composite (~#a6) the default dark foreground fails AA for
				// normal-size text (the lede) — the #366 defect shape.
				const dark = css.replace(/\.hero-scrim\s*\{([^}]*)\}/, (rule, decls: string) =>
					rule.replace(decls, decls.replace(/--fg-heading:\s*#fff;?/g, "").replace(/--fg-muted:\s*#fff;?/g, "")),
				);
				expect(dark !== css, "foreground mutation applied").toBe(true);
				const darkRecords = await evidenceFor(dark);
				expect(heroFindings(darkRecords).length, "dark default foreground on scrim fails").toBeGreaterThan(0);
			} finally {
				rmSync(dirname(siteRoot), { recursive: true, force: true });
			}
		},
		TEST_TIMEOUT_MS,
	);

	test(
		"a variant without a hero-background photo emits hero markup byte-identical to frozen 1.10.2",
		async () => {
			// The not-found page keeps its lede omission alongside the markup
			// comparison: every photo variant's 404 hero never emits a lede.
			for (const variant of VARIANTS) {
				const siteId = `hero3-nophoto-${variant}`;
				const { siteRoot } = makePhotoSite(siteId, variant, []);
				try {
					const { distDir } = await renderSiteDist({ siteId, siteRoot, siteUrl: `https://${siteId}.test`, seed: siteId + "-seed" });
					const html = htmlAt(distDir, "/");
					expect(html).not.toContain("hero-bg");
					expect(html).not.toContain("hero-scrim");
					expect(html).not.toContain("hero-has-photo");
					expect(html, "card wrapper kept without a photo").toContain("bg-surface-card");
					expect(readFileSync(join(distDir, "404.html"), "utf8"), variant + " 404 hero keeps the lede omission").not.toMatch(/<section class="hero[\s\S]*?class="lede/);
					const currentHero = heroSection(html);
					rmSync(distDir, { recursive: true, force: true });
					// The frozen bundle validates the assignment's renderer_version;
					// pin it to 1.10.2 the way a real frozen-pinned site carries it.
					const assignmentPath = join(siteRoot, "07-build", "variant-assignment.json");
					const assignment = JSON.parse(readFileSync(assignmentPath, "utf8")) as { renderer_version: string };
					assignment.renderer_version = "1.10.2";
					writeFileSync(assignmentPath, JSON.stringify(assignment));
					runFrozenBundle("1.10.2", siteRoot, siteId);
					const frozenHero = heroSection(htmlAt(distDir, "/"));
					expect(frozenHero, `${variant} hero markup matches frozen 1.10.2`).toBe(currentHero);
				} finally {
					rmSync(dirname(siteRoot), { recursive: true, force: true });
				}
			}
		},
		TEST_TIMEOUT_MS,
	);

	test(
		"the existing rendered contrast evaluator passes on each photo variant's unmodified output",
		async () => {
			// Criterion 3 (A,B): runNamedCheck feeds the audit's own blepsis
			// evidence through the evaluator on every scheme pass; no mutation.
			for (const variant of VARIANTS) {
				const siteId = `hero3-audit-${variant}`;
				const { siteRoot } = makePhotoSite(siteId, variant, ["home", "repairs"]);
				const workDir = dirname(siteRoot);
				try {
					await renderSiteDist({ siteId, siteRoot, siteUrl: `https://${siteId}.test`, seed: siteId + "-seed" });
					writeFileSync(
						join(workDir, "ledger.json"),
						JSON.stringify({ _schema_version: "0.4.0", network_id: "hero-net", sites: [{ site_id: siteId, current_state: "built" }] }) + "\n",
					);
					writeFileSync(
						join(workDir, "network-config.json"),
						JSON.stringify({ _schema_version: "0.3.0", network_id: "hero-net", lighthouse_sample_size_per_site: 4, sites: [{ site_id: siteId, site_type: "partner_business" }] }) + "\n",
					);
					const handoff: AuditHandoff = {
						$schema: "handoff-v1",
						inputs: {
							mode: "per-site",
							site_id: siteId,
							network_id: "hero-net",
							site_root: siteRoot,
							network_config_path: join(workDir, "network-config.json"),
							ledger_path: join(workDir, "ledger.json"),
						},
						outputs: { log_path: join(workDir, "audit.log.json") },
					};
					const result = await runNamedCheck("check-rendered-contrast", handoff);
					expect(result.status, `${variant} rendered contrast on the photo output: ` + result.details).toBe("pass");
				} finally {
					rmSync(workDir, { recursive: true, force: true });
				}
			}
		},
		TEST_TIMEOUT_MS,
	);
});

test("split hero Explore card stays above the background photo and its link accepts a tap", async () => {
	await ready;
	const siteId: string = "hero-split-card";
	const { siteRoot } = makePhotoSite(siteId, "hero-split", ["home"]);
	const sitemapPath: string = join(siteRoot, "03-ia/sitemap.json");
	const sitemap: { pages: { slug: string; parent_url_path: string | null }[] } = JSON.parse(readFileSync(sitemapPath, "utf8"));
	put(siteRoot, "03-ia/sitemap.json", JSON.stringify({
		...sitemap,
		pages: sitemap.pages.map((page) => page.slug === "repairs" ? { ...page, parent_url_path: "/" } : page),
	}));
	const chromePath: string = join(siteRoot, "04-content/chrome.json");
	const chrome: { nav_labels: Record<string, string> } = JSON.parse(readFileSync(chromePath, "utf8"));
	put(siteRoot, "04-content/chrome.json", JSON.stringify({ ...chrome, nav_labels: { "/repairs": "Repairs" } }));
	const captureDir: string = mkdtempSync(join(process.env.TAMDOMA_CAPTURE_DIR ?? tmpdir(), "split-hero-card-"));
	console.log("split hero card traces: " + captureDir);
	try {
		const { distDir } = await renderSiteDist({ siteId, siteRoot, siteUrl: `https://${siteId}.test`, seed: siteId + "-seed" });
		const server = await serveStatic(distDir, null);
		try {
			for (const width of [360, 1440]) {
				for (const scheme of ["light", "dark"] as const) {
					const context: BrowserContext = await (browser as Browser).newContext({ viewport: { width, height: 800 }, colorScheme: scheme, hasTouch: true });
					await context.tracing.start({ screenshots: true, snapshots: true });
					try {
						const page: Page = await context.newPage();
						await page.goto(server.origin);
						const covered: string[] = await page.evaluate(() =>
							Array.from(document.querySelectorAll(".hero-side h2, .hero-side a"))
								.filter((element: Element): boolean => {
									const rect: DOMRect = element.getBoundingClientRect();
									const hit: Element | null = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
									return !element.contains(hit);
								})
								.map((element: Element): string => element.textContent as string),
						);
						expect(covered, `${width} ${scheme} Explore card content covered`).toEqual([]);
						await page.locator(".hero-side a").tap();
						await page.waitForURL(server.origin + "/repairs");
					} finally {
						await context.tracing.stop({ path: join(captureDir, `${width}-${scheme}.zip`) });
						await context.close();
					}
				}
			}
		} finally {
			await server.close();
		}
	} finally {
		rmSync(dirname(siteRoot), { recursive: true, force: true });
	}
}, TEST_TIMEOUT_MS);

test("hero derivatives select the Bun backend when the host starts with the system backend", async () => {
	const siteId: string = "hero-backend";
	const { siteRoot } = makePhotoSite(siteId, "hero-lede", ["home"]);
	const previousBackend: "bun" | "system" = Bun.Image.backend;
	try {
		Bun.Image.backend = "system";
		const { distDir } = await renderSiteDist({ siteId, siteRoot, siteUrl: `https://${siteId}.test`, seed: siteId + "-seed" });
		expect(Bun.Image.backend).toBe("bun");
		expect(readdirSync(join(distDir, "assets")).filter((name: string): boolean => /^hero-\d+w\..*\.webp$/.test(name))).toHaveLength(2);
	} finally {
		Bun.Image.backend = previousBackend;
		rmSync(dirname(siteRoot), { recursive: true, force: true });
	}
}, TEST_TIMEOUT_MS);

test("closes the browser", async () => {
	await ready.catch(() => {});
	if (browser) await browser.close();
}, TEST_TIMEOUT_MS);
