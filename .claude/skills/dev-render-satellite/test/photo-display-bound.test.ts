/**
 * hero-photo-width criterion 1: a photo <img> box never exceeds the source's
 * intrinsic dimensions even when package CSS stretches it, and never the
 * viewport width. A site-1 package copy carries
 * `.photo-hero { height: 1200px } .photo-hero img { width: 100%; height: 100%; object-fit: cover; }`,
 * the committed 1599x1066 JPEG is the hero, and the emitted dist is measured
 * in Chromium at 1920x1000 and 360x800; the selected file's URL, its natural
 * dimensions and the box rect are printed beside the assertions.
 */

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import {
	mkdtempSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
	cpSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, type Browser } from "@playwright/test";
import { launchTestBrowser } from "../../_shared/libraries/browser-owner/index.mjs";
import { serveStatic } from "../../_shared/libraries/static-http.mjs";
import {
	buildFixtureSites,
	copyTree,
	fixtureSiteUrl,
	linkOrSandboxClaude,
	makeRunRoot,
	readJson,
	sha256,
	siteRootOf,
	writeHomeDisplay,
	writeJson,
	type RunRoot,
} from "./fixture-ctx";
import { renderSiteDist } from "../scripts/site-dist";
import { RENDERER_VERSION } from "../scripts/render-sites";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..", "..");
const PACKAGE_SRC = join(
	REPO,
	".claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-1",
);
const PHOTO_BYTES = join(HERE, "fixtures", "photos", "large-1600.jpg");
const TEST_TIMEOUT_MS = 120000;

// The stretch the design bounds: a full-width hero over a tall fixed box.
const STRETCH_CSS =
	"\n.photo-hero { height: 1200px; }\n" +
	".photo-hero img { width: 100%; height: 100%; object-fit: cover; }\n";

let baseCtx: RunRoot;
let baseSiteRoot: string;
let browser: Browser | null = null;
const servers: { close: () => Promise<unknown> }[] = [];

beforeAll(async () => {
	const runRoot = mkdtempSync(join(tmpdir(), "photo-display-bound-"));
	baseCtx = makeRunRoot(runRoot);
	linkOrSandboxClaude(baseCtx, REPO, null);
	await buildFixtureSites(baseCtx, REPO, ["site-1"]);
	baseSiteRoot = siteRootOf(baseCtx, "site-1");
}, 120_000);

afterAll(async () => {
	await browser?.close();
	for (const server of servers.splice(0)) await server.close();
	// buildFixtureSites chdirs into the run root; leave it before deleting it.
	process.chdir(REPO);
	rmSync(baseCtx.runRoot, { recursive: true, force: true });
});

interface FixturePage {
	slug: string;
	url_path: string;
	page_kind: string;
}

const sitemapPages = (siteRoot: string): FixturePage[] =>
	readJson<{ pages: FixturePage[] }>(join(siteRoot, "03-ia", "sitemap.json")).pages;

const FM_RE = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/;

/** sha256 of the post-frontmatter body, the hash photos.json records. */
function bodyHash(siteRoot: string, slug: string): string {
	const pagesDir = join(siteRoot, "04-content", "pages");
	for (const file of readdirSync(pagesDir)) {
		if (!file.endsWith(".md")) continue;
		const raw = readFileSync(join(pagesDir, file), "utf8");
		const match = raw.match(FM_RE);
		if (match !== null && (match[1] as string).includes(`slug: ${slug}`)) {
			return sha256(match[2] as string);
		}
	}
	throw new Error(`no page body for slug ${slug}`);
}

/** Copy the plan-produced site-1 into a temp root with the stretch CSS appended. */
function makeSite(): string {
	const root = mkdtempSync(join(tmpdir(), "photo-display-bound-site-"));
	const siteRoot = join(root, "site-1");
	copyTree(baseSiteRoot, siteRoot);
	rmSync(join(siteRoot, "07-build"), { recursive: true, force: true });
	const pkgDir = join(siteRoot, "05-design-system", "site-design");
	cpSync(PACKAGE_SRC, pkgDir, { recursive: true });
	const manifestPath = join(pkgDir, "manifest.json");
	const manifest = readJson<{ templates: Record<string, string> }>(manifestPath);
	for (const page of sitemapPages(siteRoot)) {
		if (page.page_kind !== undefined && !(page.page_kind in manifest.templates)) {
			const rel = "templates/" + page.page_kind + ".html";
			writeFileSync(join(pkgDir, rel), "<div>{{{items}}}</div>");
			manifest.templates[page.page_kind] = rel;
		}
	}
	writeJson(manifestPath, manifest);
	writeFileSync(join(pkgDir, "site.css"), readFileSync(join(pkgDir, "site.css"), "utf8") + STRETCH_CSS);
	writeHomeDisplay(siteRoot, "Home site-1");

	// A real decodable JPEG so srcset derivatives build; 1599x1066 natural.
	const home = sitemapPages(siteRoot).find((page) => page.url_path === "/") ?? sitemapPages(siteRoot)[0]!;
	const photoDir = join(siteRoot, "06-images", "pages", home.slug);
	mkdirSync(photoDir, { recursive: true });
	writeFileSync(join(photoDir, "hero.jpg"), readFileSync(PHOTO_BYTES));
	writeJson(join(siteRoot, "06-images", "photos.json"), {
		_schema_version: "1.0.0",
		entries: [
			{
				file: "hero.jpg",
				page: home.slug,
				placement: "hero-image",
				target: "hero",
				decorative: false,
				alt: "Technician at work.",
			},
		],
		_content_hashes: { [home.slug]: bodyHash(siteRoot, home.slug) },
	});
	return siteRoot;
}

interface ImgMeasure {
	url: string;
	naturalWidth: number;
	naturalHeight: number;
	sourceWidth: number;
	sourceHeight: number;
	box: { x: number; y: number; width: number; height: number };
}

// img.naturalWidth is density-corrected under srcset (it reports the slot
// size), so the selected file's real intrinsic dimensions come from a fresh
// Image() loaded from currentSrc; the source dimensions are the width/height
// attributes photoImg emits.
const MEASURE = `
	(async () => {
		const img = document.querySelector('.photo-hero img');
		if (img === null) return null;
		if (img.decode) { try { await img.decode(); } catch (e) {} }
		const probe = new Image();
		probe.src = img.currentSrc;
		try { await probe.decode(); } catch (e) {}
		const rect = img.getBoundingClientRect();
		return {
			url: img.currentSrc,
			naturalWidth: probe.naturalWidth,
			naturalHeight: probe.naturalHeight,
			sourceWidth: Number(img.getAttribute('width')),
			sourceHeight: Number(img.getAttribute('height')),
			box: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
		};
	})()
`;

async function measure(origin: string, width: number, height: number): Promise<ImgMeasure> {
	if (browser === null) browser = await launchTestBrowser(chromium);
	const page = await browser.newPage({ viewport: { width, height } });
	try {
		await page.goto(origin + "/index.html");
		const measure = (await page.evaluate(MEASURE)) as ImgMeasure | null;
		expect(measure, ".photo-hero img present").not.toBeNull();
		return measure as ImgMeasure;
	} finally {
		await page.close();
	}
}

describe("hero photo box bound to the source dimensions", () => {
	test(
		"at 1920x1000 the box is no wider and no taller than the source, at 360x800 no wider than the viewport",
		async () => {
			const siteRoot = makeSite();
			try {
				await renderSiteDist({
					siteId: "site-1",
					siteRoot,
					siteUrl: fixtureSiteUrl("site-1"),
					seed: "site-1",
					rendererVersion: RENDERER_VERSION,
				});
				const distDir = join(siteRoot, "07-build", "dist");
				const server = (await serveStatic(distDir, null)) as { origin: string; close: () => Promise<unknown> };
				servers.push(server);

				// Both legs measure before any assertion so a violation that widens
				// the box at every viewport still exercises the 360 assertion.
				const wide = await measure(server.origin, 1920, 1000);
				const narrow = await measure(server.origin, 360, 800);
				console.log(
					"hero 1920x1000:",
					JSON.stringify({
						url: wide.url,
						naturalWidth: wide.naturalWidth,
						naturalHeight: wide.naturalHeight,
						sourceWidth: wide.sourceWidth,
						sourceHeight: wide.sourceHeight,
						box: wide.box,
					}),
				);
				console.log(
					"hero 360x800:",
					JSON.stringify({
						url: narrow.url,
						naturalWidth: narrow.naturalWidth,
						naturalHeight: narrow.naturalHeight,
						sourceWidth: narrow.sourceWidth,
						sourceHeight: narrow.sourceHeight,
						box: narrow.box,
					}),
				);
				expect(wide.url, "selected file URL").toMatch(/\/assets\/[^/]+\.(jpe?g|webp)$/);
				expect(wide.naturalWidth, "selected file decodes").toBeGreaterThan(0);
				expect(wide.naturalHeight, "selected file decodes").toBeGreaterThan(0);
				expect(narrow.box.width, "box width vs 360px viewport").toBeLessThanOrEqual(360);
				expect(wide.box.width, "box width vs source width").toBeLessThanOrEqual(wide.sourceWidth);
				expect(wide.box.height, "box height vs source height").toBeLessThanOrEqual(wide.sourceHeight);
			} finally {
				rmSync(dirname(siteRoot), { recursive: true, force: true });
			}
		},
		TEST_TIMEOUT_MS,
	);
});
