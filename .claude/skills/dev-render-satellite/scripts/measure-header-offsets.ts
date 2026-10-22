#!/usr/bin/env bun
/**
 * Regenerates header-measurements.json: for every pool profile it renders the
 * chrome harness headless with the real fonts loaded, takes the max sticky
 * header/topbar height per variant at phone widths (320, 360, 390) and
 * desktop (1440), adds the 16px safety margin, and rounds up to the next
 * quarter-rem (design-profiles D8). Run after font or chrome changes:
 *
 *   bun .claude/skills/dev-render-satellite/test/measure-header-offsets.ts
 */

import { writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { launchTestBrowser } from "../../_shared/libraries/browser-owner/index.mjs";
import { serveStatic } from "../../_shared/libraries/static-http.mjs";
import { generateSatelliteTokens } from "../../design-create-design-system/scripts/generate-satellite-tokens";
import { renderPage, type PageSource } from "./render-page";
import { fontsDirFor, fontFacesFor, loadProfilePool } from "./profiles";
import { parseTokensYaml } from "./tokens-css";
import type { PageContext } from "../templates/context";
import { tokensToStylesheet } from "../templates/styles";

const SKILL_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(SKILL_DIR, "header-measurements.json");

const HEADER_VARIANTS = ["brand-left", "brand-center", "nav-minimal", "brand-right"] as const;
const PHONE_WIDTHS = [320, 360, 390] as const;
const DESKTOP_WIDTHS = [1440] as const;
const MARGIN_PX = 16;

// The longest brand + strapline in the fixtures; the header wraps against it.
const LONG_NAME =
	"Comprehensive Residential Plumbing Heating and Emergency Leak Repair Services of the Greater Metropolitan Area";

const MARK =
	"data:image/svg+xml," +
	encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='96' height='32'></svg>");

const TOKENS = parseTokensYaml(
	generateSatelliteTokens({ persona_id: "phone-chrome", business_name: LONG_NAME } as never),
);

const SOURCE: PageSource = {
	urlPath: "/",
	title: LONG_NAME,
	metaDescription: "Measurement page.",
	pageKind: "home",
	depth: 0,
	parentUrlPath: null,
	bodyMarkdown: "Measurement body.\n",
	schemaGraph: [],
	noindex: false,
};

const ctxFor = (overrides: {
	headerNav: (typeof HEADER_VARIANTS)[number];
	behaviour: "pinned" | "pinned-bar";
}): PageContext => ({
	siteId: "measure",
	siteUrl: "https://measure.test",
	businessName: LONG_NAME,
	clientLink: null,
	contactUrlPath: "/contact",
	nav: [
		{ urlPath: "/", title: "Home", depth: 0 },
		{ urlPath: "/services", title: "Services", depth: 0 },
		{ urlPath: "/contact", title: "Contact", depth: 0 },
	],
	chrome: {
		menuLabel: "Browse every section and service",
		footerLine: "Fixture footer line.",
		strapline: "Serving the whole metro since 1998",
		notFound: { heading: "Not found", body: "Missing page.", returnLink: "Home" },
	},
	chromePlan: { headerBehaviour: overrides.behaviour, mobileMenu: "drawer" },
	assignment: {
		header_nav: overrides.headerNav,
		hero: "hero-plain",
		hierarchy: "standard",
		columns: "single",
		footer: "single-line",
	},
	assets: {
		stylesheet: "/assets/site.css",
		logo: MARK,
		favicon: MARK,
		background: "/assets/bg.svg",
		ogCard: "/assets/og.svg",
	} as PageContext["assets"],
	rendererVersion: "0.0.0",
});

const htmlFor = (ctx: PageContext, css: string): string =>
	renderPage(ctx, SOURCE, new Map()).page.html.replace(
		'<link rel="stylesheet" href="/assets/site.css">',
		"<style>" + css + "</style>",
	);

/** px -> smallest quarter-rem string >= px+16 at rootPx. */
const toOffsetRem = (heightPx: number, rootPx: number): string =>
	(Math.ceil(((heightPx + MARGIN_PX) / rootPx) * 4) / 4).toString() + "rem";

if (import.meta.main) {
	const pool = loadProfilePool();
	const fontsDir = fontsDirFor();
	if (fontsDir === null) {
		console.error("HALT: FONT_MANIFEST_MISSING: fonts/ dir not found beside the running renderer");
		process.exit(1);
	}
	const server = await serveStatic(fontsDir, null);
	// Dynamic import: the default-browser policy bars a static @playwright/test
	// import outside test/ (same precedent as verify-offer-tracking.ts).
	const { chromium } = await import("@playwright/test");
	const browser = await launchTestBrowser(chromium);
	try {
		const context = await browser.newContext({ viewport: { width: 360, height: 800 } });
		const page = await context.newPage();
		const profiles: Record<string, Record<"phone" | "desktop", Record<string, string>>> = {};
		for (const profile of pool) {
			const faces = fontFacesFor(profile).map((face) => ({
				...face,
				href: server.origin + "/" + face.file,
			}));
			const css = tokensToStylesheet(TOKENS, profile, faces);
			const phone: Record<string, string> = {};
			const desktop: Record<string, string> = {};
			for (const variant of HEADER_VARIANTS) {
				const html = htmlFor(ctxFor({ headerNav: variant, behaviour: "pinned" }), css);
				for (const [band, widths] of [
					["phone", PHONE_WIDTHS],
					["desktop", DESKTOP_WIDTHS],
				] as const) {
					let maxHeight = 0;
					let rootPx = 16;
					for (const width of widths) {
						await page.setViewportSize({ width, height: 800 });
						await page.setContent(html, { waitUntil: "networkidle" });
						await page.evaluate(() => document.fonts.ready.then(() => undefined));
						const measured = await page.evaluate(() => {
							const header = document.querySelector("header.site-header") as HTMLElement;
							return {
								height: header.getBoundingClientRect().height,
								rootPx: parseFloat(getComputedStyle(document.documentElement).fontSize) || 16,
							};
						});
						maxHeight = Math.max(maxHeight, measured.height);
						rootPx = measured.rootPx;
					}
					(band === "phone" ? phone : desktop)["pinned|" + variant] = toOffsetRem(maxHeight, rootPx);
				}
			}
			// The pinned bar is the same chrome for every header variant; measure once.
			const barHtml = htmlFor(ctxFor({ headerNav: "brand-left", behaviour: "pinned-bar" }), css);
			for (const [band, widths] of [
				["phone", PHONE_WIDTHS],
				["desktop", DESKTOP_WIDTHS],
			] as const) {
				let maxHeight = 0;
				let rootPx = 16;
				for (const width of widths) {
					await page.setViewportSize({ width, height: 800 });
					await page.setContent(barHtml, { waitUntil: "networkidle" });
					await page.evaluate(() => document.fonts.ready.then(() => undefined));
					const measured = await page.evaluate(() => {
						const bar = document.querySelector(".site-topbar") as HTMLElement;
						return {
							height: bar.getBoundingClientRect().height,
							rootPx: parseFloat(getComputedStyle(document.documentElement).fontSize) || 16,
						};
					});
					maxHeight = Math.max(maxHeight, measured.height);
					rootPx = measured.rootPx;
				}
				(band === "phone" ? phone : desktop)["pinned-bar"] = toOffsetRem(maxHeight, rootPx);
			}
			profiles[profile.id] = { phone, desktop };
			console.log(profile.id + " measured");
		}
		writeFileSync(
			OUT,
			JSON.stringify({ _schema_version: "1.0.0", profiles }, null, "\t") + "\n",
		);
		console.log("wrote " + OUT + " (" + String(pool.length) + " profiles)");
	} finally {
		await browser.close();
		await server.close();
	}
}
