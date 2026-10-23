/**
 * Criterion 2 (sun-aesthetic #367): on a profile whose themeMode is both,
 * every surface class's text uses the ACTIVE scheme's foreground in light and
 * in dark, and the existing per-site rendered contrast check passes on that
 * output. Renders a real fixture site per surfaceRhythm through renderSiteDist,
 * probes computed colors in headless Chromium (light + dark emulation), then
 * runs the unmodified audit's check-rendered-contrast with live blepsis
 * evidence against the same dist. Trace-free: the audit keeps its own records.
 */

import { describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type BrowserContext } from "@playwright/test";
import { launchTestBrowser } from "../../_shared/libraries/browser-owner/index.mjs";
import { generateSatelliteTokens, satelliteThemeMode } from "../../design-create-design-system/scripts/generate-satellite-tokens";
import { stampTokensFile } from "../../design-create-design-system/scripts/verify-token-contrast";
import { runNamedCheck, type AuditHandoff } from "../../test-audit-satellite-network/scripts/audit-core";
import { parseTokensYaml, resolveHex } from "../scripts/tokens-css";
import { bootstrapStamp, renderSiteDist } from "../scripts/site-dist";
import { loadProfilePool, type DesignProfile } from "../scripts/profiles";
import { loadVariantModuleFile, ownModulesPath } from "../scripts/variant-assignment";

const SKILL_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CURRENT_VERSION = loadVariantModuleFile(ownModulesPath()).rendererVersion;
const TEST_TIMEOUT_MS = 300000;

const BUSINESS_NAME = "Poets Square Plumbing and Heating Co-Operative";

let bothPersonaId: string | null = null;
function personaIdForBoth(): string {
	if (bothPersonaId !== null) return bothPersonaId;
	for (let index = 0; index < 2000; index += 1) {
		const candidate = "scheme-fg-" + String(index);
		if (satelliteThemeMode(candidate) === "both") {
			bothPersonaId = candidate;
			return candidate;
		}
	}
	throw new Error("no persona id found for mode both");
}

function makeSiteRoot(siteId: string, profile: DesignProfile): string {
	const root = join(mkdtempSync(join(tmpdir(), "sfg-")), siteId);
	const put = (rel: string, content: string): void => {
		const filePath = join(root, rel);
		mkdirSync(dirname(filePath), { recursive: true });
		writeFileSync(filePath, content);
	};
	put("01-persona/persona.json", JSON.stringify({ persona_id: personaIdForBoth(), business_name: BUSINESS_NAME }));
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
	put("02-schema/schema.json", JSON.stringify({ pages: { home: { payload: [] }, contact: { payload: [] }, "thank-you": { payload: [] } } }));
	put(
		"03-ia/chrome-plan.json",
		JSON.stringify({ _schema_version: "1.0.0", site_id: siteId, header_behaviour: "static", mobile_menu: "drawer" }),
	);
	put("04-content/briefs/contact.json", JSON.stringify({ slug: "contact", page_kind: "contact", contact_pair: { field_profile: "minimal", layout: "stacked" } }));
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
		["---", "slug: home", "kind: home", "url_path: /", "title: " + BUSINESS_NAME, "meta_description: Fixture home.", "---", "", "Same-day dispatch for burst pipes across the metro area.", "", "## Repairs", "", "Valve seats, flappers and supply lines.", ""].join("\n"),
	);
	put(
		"04-content/pages/contact.md",
		["---", "slug: contact", "kind: contact", "url_path: /contact", "title: Contact", "meta_description: Contact page.", "---", "", "Reach the team.", ""].join("\n"),
	);
	put(
		"04-content/pages/thank-you.md",
		["---", "slug: thank-you", "kind: thank_you", "url_path: /contact/thank-you", "title: Thanks", "meta_description: Thank you.", "---", "", "Thanks.", ""].join("\n"),
	);
	// hero-split so the Explore aside (bg-surface-card inside an elevated
	// section) exercises the nested-surface case; cards columns put body text
	// on profile cards.
	put(
		"07-build/variant-assignment.json",
		JSON.stringify({
			_schema_version: "1.1.0",
			site_id: siteId,
			renderer_version: CURRENT_VERSION,
			source: "fixture",
			profile: profile.id,
			slots: { header_nav: "brand-left", hero: "hero-split", hierarchy: "standard", columns: "cards", footer: "cta" },
		}),
	);
	for (const svg of ["logo.svg", "background.svg", "og-card-template.svg"]) {
		put("06-images/" + svg, '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"></svg>');
	}
	const tokensPath = join(root, "05-design-system", "tokens.yaml");
	mkdirSync(dirname(tokensPath), { recursive: true });
	writeFileSync(tokensPath, generateSatelliteTokens({ persona_id: personaIdForBoth(), business_name: BUSINESS_NAME } as never));
	stampTokensFile(tokensPath);
	put(
		"06-images/.bootstrap-stamp.json",
		JSON.stringify(bootstrapStamp(root, tokensPath, join(root, "06-images", "photos.json")), null, 2) + "\n",
	);
	return root;
}

const rgb = (hex: string): string => {
	const m = hex.match(/^#([0-9a-f]{6})$/i)?.[1];
	if (m === undefined) throw new Error("not a hex color: " + hex);
	const n = Number.parseInt(m, 16);
	return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
};

let browser: Browser | null = null;
const ready = (async () => {
	browser = await launchTestBrowser(chromium);
})();

/** Expected `color` for text-role-<role> on bg-surface-<surface> under `scheme`, from tokens.yaml. */
function expectedColor(tokensYaml: string, scheme: "light" | "dark", surface: "base" | "card" | "elevated", role: "body" | "heading" | "muted" | "link"): string {
	const tokens = parseTokensYaml(tokensYaml);
	const palette = tokens.schemes[scheme];
	const ref = (palette.surfaceForeground[surface] as Record<string, string>)[role] as string;
	return rgb(resolveHex(palette, ref, scheme + "." + surface + "." + role));
}

describe("criterion 2: surface text resolves the active scheme's foreground", () => {
	test(
		"computed colors follow the scheme on every surface in both modes and the audit's contrast check passes",
		async () => {
			await ready;
			const rhythms: Array<{ rhythm: DesignProfile["surfaceRhythm"]; id: string }> = [
				{ rhythm: "card", id: "prof-editorial" },
				{ rhythm: "elevated", id: "prof-libre" },
				{ rhythm: "flat", id: "prof-gazette" },
			];
			const pool = loadProfilePool(CURRENT_VERSION);
			for (const { rhythm, id } of rhythms) {
				const profile = pool.find((p) => p.id === id);
				expect(profile, id + " in the profile pool").toBeDefined();
				expect((profile as DesignProfile).surfaceRhythm, id + " rhythm").toBe(rhythm);
				const siteId = "sfg-" + id;
				const siteRoot = makeSiteRoot(siteId, profile as DesignProfile);
				try {
					const { distDir } = await renderSiteDist({ siteId, siteRoot, siteUrl: `https://${siteId}.test`, seed: siteId + "-seed" });
					const tokensYaml = readFileSync(join(siteRoot, "05-design-system", "tokens.yaml"), "utf8");
					const homeHtml = readFileSync(join(distDir, "index.html"), "utf8");
					for (const scheme of ["light", "dark"] as const) {
						const context: BrowserContext = await (browser as Browser).newContext({ viewport: { width: 360, height: 800 }, colorScheme: scheme });
						try {
							const page = await context.newPage();
							await page.setContent(homeHtml.replace(/<link rel="stylesheet" href="([^"]+)">/, (_m, href: string) => `<style>${readFileSync(join(distDir, href.replace(/^\//, "")), "utf8")}</style>`));
							const mismatches: string[] = [];
							for (const surface of ["base", "card", "elevated"] as const) {
								for (const role of ["body", "heading", "muted", "link"] as const) {
									const got = await page.evaluate(
										([surfaceClass, roleClass]: [string, string]) => {
											const host = document.createElement("div");
											host.className = surfaceClass;
											const el = document.createElement("p");
											el.className = roleClass;
											el.textContent = "probe";
											host.appendChild(el);
											document.body.appendChild(host);
											const color = getComputedStyle(el).color;
											host.remove();
											return color;
										},
										[`bg-surface-${surface}`, `text-role-${role}`],
									);
									const want = expectedColor(tokensYaml, scheme, surface, role);
									if (got !== want) mismatches.push(`${scheme} ${surface}/${role}: computed ${got}, expected ${want}`);
								}
							}
							expect(mismatches, id + " scheme-foreground mismatches").toEqual([]);
						} finally {
							await context.close();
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
		"the audit's own check-rendered-contrast passes on a themeMode:both dist in both schemes",
		async () => {
			const profile = loadProfilePool(CURRENT_VERSION).find((p) => p.id === "prof-editorial") as DesignProfile;
			const siteId = "sfg-audit";
			const siteRoot = makeSiteRoot(siteId, profile);
			const workDir = dirname(siteRoot);
			try {
				await renderSiteDist({ siteId, siteRoot, siteUrl: `https://${siteId}.test`, seed: siteId + "-seed" });
				const ledgerPath = join(workDir, "ledger.json");
				writeFileSync(ledgerPath, JSON.stringify({ _schema_version: "0.4.0", network_id: "sfg-net", sites: [{ site_id: siteId, current_state: "built" }] }) + "\n");
				const configPath = join(workDir, "network-config.json");
				writeFileSync(configPath, JSON.stringify({ _schema_version: "0.3.0", network_id: "sfg-net", lighthouse_sample_size_per_site: 4, sites: [{ site_id: siteId, site_type: "partner_business" }] }) + "\n");
				const handoff: AuditHandoff = {
					$schema: "handoff-v1",
					inputs: {
						mode: "per-site",
						site_id: siteId,
						network_id: "sfg-net",
						site_root: siteRoot,
						network_config_path: configPath,
						ledger_path: ledgerPath,
					},
					outputs: { log_path: join(workDir, "audit.log.json") },
				};
				const result = await runNamedCheck("check-rendered-contrast", handoff);
				expect(result.status, "check-rendered-contrast on the themeMode:both dist: " + result.details).toBe("pass");
			} finally {
				rmSync(workDir, { recursive: true, force: true });
			}
		},
		TEST_TIMEOUT_MS,
	);
});

test("closes the browser", async () => {
	await ready.catch(() => {});
	if (browser) await browser.close();
}, TEST_TIMEOUT_MS);
