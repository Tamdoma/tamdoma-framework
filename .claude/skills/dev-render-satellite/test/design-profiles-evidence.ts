#!/usr/bin/env bun
/**
 * Criterion-6 evidence for design-profiles: renders one fixture site per
 * profile (fixture-assigned so every pool member is shown), captures the home
 * page at 360 and 1440, and lays the thumbnails into a one-page contact
 * sheet. The leaf report links the PNGs and the sheet.
 *
 *   bun .claude/skills/dev-render-satellite/test/design-profiles-evidence.ts <out-dir>
 */

import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type BrowserContext } from "@playwright/test";
import { launchTestBrowser } from "../../_shared/libraries/browser-owner/index.mjs";
import { serveStatic } from "../../_shared/libraries/static-http.mjs";
import { bootstrapStamp, renderSiteDist } from "../scripts/site-dist";
import { loadVariantModuleFile, ownModulesPath } from "../scripts/variant-assignment";
import { loadProfilePool } from "../scripts/profiles";
import { generateSatelliteTokens } from "../../design-create-design-system/scripts/generate-satellite-tokens";
import { satelliteThemeMode } from "../../design-create-design-system/scripts/generate-satellite-tokens";
import { stampTokensFile } from "../../design-create-design-system/scripts/verify-token-contrast";
import type { ThemeMode } from "../../test-audit-satellite-network/scripts/contrast-core";
import type { DesignProfile } from "../scripts/profiles";

const SKILL_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = process.argv[2];
if (OUT_DIR === undefined) {
	console.error("usage: design-profiles-evidence.ts <out-dir>");
	process.exit(2);
}

const CURRENT_VERSION = loadVariantModuleFile(ownModulesPath()).rendererVersion;
const BUSINESS_NAME = "Profile Evidence Plumbing Co";
const BODY_COPY = "Fixture body copy with enough words to show the body face.";

const personaIdFor = (mode: ThemeMode): string => {
	const candidates = [
		"urban-light",
		"urban-dark",
		"urban-both",
		"rural-light",
		"rural-dark",
		"rural-both",
		"suburban",
		"metro",
		"coastal",
		"industrial",
	];
	for (const id of candidates) {
		if (satelliteThemeMode(id) === mode) return id;
	}
	// Fall back to the first id that modes any of the needed modes; tests pin
	// personas by id in other fixtures, so scan broadly before failing.
	for (let i = 0; i < 500; i += 1) {
		const id = "scan-" + String(i);
		if (satelliteThemeMode(id) === mode) return id;
	}
	throw new Error("no persona id resolves theme mode " + mode);
};

const modeCache = new Map<ThemeMode, string>();
const personaId = (mode: ThemeMode): string => {
	const cached = modeCache.get(mode);
	if (cached !== undefined) return cached;
	const id = personaIdFor(mode);
	modeCache.set(mode, id);
	return id;
};

/** Minimal site root renderSiteDist can build: persona, sitemap, chrome, pages. */
function makeSiteRoot(siteId: string, mode: ThemeMode, profile: DesignProfile): string {
	const root = join(tmpdir(), siteId);
	rmSync(root, { recursive: true, force: true });
	const put = (rel: string, content: string): void => {
		const filePath = join(root, rel);
		mkdirSync(dirname(filePath), { recursive: true });
		writeFileSync(filePath, content);
	};
	put(
		"01-persona/persona.json",
		JSON.stringify({ persona_id: personaId(mode), business_name: BUSINESS_NAME }),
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
		[
			"---",
			"slug: home",
			"kind: home",
			"url_path: /",
			"title: " + BUSINESS_NAME,
			"meta_description: Fixture home.",
			"---",
			"",
			BODY_COPY,
			"",
			"## Repairs",
			"",
			"Valve seats, flappers, traps, wax rings and supply lines.",
			"",
		].join("\n"),
	);
	put(
		"04-content/pages/contact.md",
		[
			"---",
			"slug: contact",
			"kind: contact",
			"url_path: /contact",
			"title: Contact",
			"meta_description: Contact page.",
			"---",
			"",
			"Reach the team.",
			"",
		].join("\n"),
	);
	put(
		"04-content/pages/thank-you.md",
		[
			"---",
			"slug: thank-you",
			"kind: thank_you",
			"url_path: /contact/thank-you",
			"title: Thanks",
			"meta_description: Thank you.",
			"---",
			"",
			"Thanks.",
			"",
		].join("\n"),
	);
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
		generateSatelliteTokens({ persona_id: personaId(mode), business_name: BUSINESS_NAME } as never),
	);
	stampTokensFile(tokensPath);
	put(
		"06-images/.bootstrap-stamp.json",
		JSON.stringify(bootstrapStamp(root, tokensPath, join(root, "06-images", "photos.json")), null, 2) + "\n",
	);
	return root;
}

const pool = loadProfilePool();
mkdirSync(OUT_DIR, { recursive: true });

const browser: Browser = await launchTestBrowser(chromium);
const shots: Array<{ file: string; label: string }> = [];
try {
	for (const profile of pool) {
		const mode = profile.themeModes[0] as ThemeMode;
		const siteId = "ev-" + profile.id;
		const siteRoot = makeSiteRoot(siteId, mode, profile);
		const { distDir } = await renderSiteDist({
			siteId,
			siteRoot,
			siteUrl: "https://" + siteId + ".test",
			seed: siteId + "-seed",
		});
		const server = await serveStatic(distDir, null);
		try {
			const context: BrowserContext = await browser.newContext();
			const page = await context.newPage();
			for (const width of [360, 1440] as const) {
				await page.setViewportSize({ width, height: 900 });
				await page.goto(server.origin + "/", { waitUntil: "networkidle" });
				await page.evaluate(() => document.fonts.ready.then(() => undefined));
				const file = profile.id + "-" + String(width) + ".png";
				await page.screenshot({ path: join(OUT_DIR, file), fullPage: false });
				shots.push({ file, label: profile.id + "@" + String(width) });
			}
			await context.close();
		} finally {
			await server.close();
		}
		rmSync(siteRoot, { recursive: true, force: true });
	}

	// Contact sheet: one HTML page tiling the 360 captures, screenshotted.
	const cols = 4;
	const cellW = 300;
	const cellH = 520;
	const cells = shots
		.filter((shot) => shot.label.endsWith("@360"))
		.map(
			(shot) =>
				'<figure style="margin:0"><img src="' + shot.file + '" width="' + String(cellW) +
				'" style="display:block;border:1px solid #ccc"><figcaption style="font:12px system-ui;padding:4px">' +
				shot.label + "</figcaption></figure>",
		);
	const sheet =
		"<!doctype html><meta charset='utf-8'><title>design profiles contact sheet</title>" +
		"<body style='margin:0;display:grid;grid-template-columns:repeat(" + String(cols) + "," + String(cellW) + "px);gap:8px;padding:8px;background:#fff'>" +
		cells.join("") +
		"</body>";
	const sheetPath = join(OUT_DIR, "contact-sheet.html");
	writeFileSync(sheetPath, sheet);
	const context = await browser.newContext({ viewport: { width: cols * (cellW + 8) + 8, height: Math.ceil(shots.length / cols) * (cellH + 8) } });
	const page = await context.newPage();
	await page.goto("file://" + sheetPath, { waitUntil: "networkidle" });
	await page.screenshot({ path: join(OUT_DIR, "contact-sheet.png"), fullPage: true });
	await context.close();
	console.log("wrote " + String(shots.length) + " captures + contact sheet under " + OUT_DIR);
} finally {
	await browser.close();
}
