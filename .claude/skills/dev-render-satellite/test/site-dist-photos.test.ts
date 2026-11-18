/**
 * Criterion tests for site-dist photo wiring (brief-2): photos.json consumed
 * through ajv + U1 validators, content-hashed photo assets with intrinsic
 * dimensions and eager/lazy loading, and the frozen bundle prepare mode.
 *
 * Fixtures are real network-plan sites (persona, sitemap, schema, link plan,
 * pages) copied per test; photo bytes are minimal valid JPEG/WebP headers.
 *
 * Post-cutover (renderer-package-cutover): renderSiteDist only serves package
 * sites, so rendered assertions run against the committed homepage-chain
 * site-1 package copied into each temp root (plus generic {{{items}}}
 * templates for any sitemap kind it does not declare). `sizes` pins hold the
 * property (largest px slot equals the width attribute, lazy keeps `auto`
 * first), not a literal value (hero-photo-width criterion 2). Hero placements are
 * leading photo-hero figures now, so the section-background hero slot and
 * its srcset derivative coverage stay dropped. The pooled bootstrap stamp,
 * variant-assignment reuse and chrome output the old file covered are gone
 * with the pooled render; the prepare-mode criterion pins to the newest
 * frozen pooled bundle.
 */

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import {
	cpSync,
	existsSync,
	mkdtempSync,
	mkdirSync,
	readFileSync,
	readdirSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import {
	buildFixtureSites,
	copyTree,
	fixtureSiteUrl,
	linkOrSandboxClaude,
	makeRunRoot,
	readJson,
	sha256,
	siteRootOf,
	type RunRoot,
	writeHomeDisplay,
	writeJson,
} from "./fixture-ctx";
import { readImageDimensions, type PhotoEntry } from "../scripts/photo-image";
import { stagePersonasFor } from "../../_shared/libraries/frozen-bundle-inputs";
import { listPhotoTargets } from "../scripts/photo-targets";
import { renderSiteDist } from "../scripts/site-dist";
import { RENDERER_VERSION } from "../scripts/render-sites";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..", "..");
const PACKAGE_SRC = join(REPO, ".claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-1");

/** Newest frozen pooled bundle (its dir carries modules.json): prepare mode lives there. */
const FROZEN_PIN = readdirSync(
	join(REPO, ".claude", "skills", "dev-render-satellite", "renderers"),
)
	.filter((name) =>
		/^\d+\.\d+\.\d+$/.test(name) &&
		existsSync(join(REPO, ".claude", "skills", "dev-render-satellite", "renderers", name, "modules.json")),
	)
	.sort((a, b) => {
		const pa = a.split(".").map(Number);
		const pb = b.split(".").map(Number);
		for (let index = 0; index < 3; index += 1) {
			const diff = (pa[index] ?? 0) - (pb[index] ?? 0);
			if (diff !== 0) return diff;
		}
		return 0;
	})
	.pop() as string;

let baseCtx: RunRoot;
let baseSiteRoot: string;

beforeAll(async () => {
	const runRoot = mkdtempSync(join(tmpdir(), "site-dist-photos-fixture-"));
	baseCtx = makeRunRoot(runRoot);
	linkOrSandboxClaude(baseCtx, REPO, null);
	await buildFixtureSites(baseCtx, REPO, ["site-1"]);
	baseSiteRoot = siteRootOf(baseCtx, "site-1");
}, 120_000);

afterAll(() => {
	// buildFixtureSites chdirs into the run root; leave it before deleting it.
	process.chdir(REPO);
	rmSync(baseCtx.runRoot, { recursive: true, force: true });
});

// ---------- photo byte fixtures (headers only; pixels are never parsed) ----------

function jpegBytes(width: number, height: number): Uint8Array {
	return new Uint8Array([
		0xff, 0xd8,
		0xff, 0xe0, 0x00, 0x10,
		0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00,
		0xff, 0xc0, 0x00, 0x11,
		0x08, (height >> 8) & 0xff, height & 0xff, (width >> 8) & 0xff, width & 0xff,
		0x03, 0x01, 0x22, 0x00, 0x02, 0x11, 0x01, 0x03, 0x11, 0x01,
	]);
}

function webpVp8Bytes(width: number, height: number): Uint8Array {
	const frame = new Uint8Array(20);
	frame[3] = 0x9d; frame[4] = 0x01; frame[5] = 0x2a;
	frame[6] = width & 0xff; frame[7] = (width >> 8) & 0xff;
	frame[8] = height & 0xff; frame[9] = (height >> 8) & 0xff;
	const riffSize = 4 + 8 + frame.length;
	const out = new Uint8Array(12 + 8 + frame.length);
	out.set([0x52, 0x49, 0x46, 0x46, riffSize & 0xff, (riffSize >> 8) & 0xff, 0, 0, 0x57, 0x45, 0x42, 0x50], 0);
	out.set([0x56, 0x50, 0x38, 0x20, frame.length & 0xff, (frame.length >> 8) & 0xff, 0, 0], 12);
	out.set(frame, 20);
	return out;
}

// ---------- temp site ----------

interface FixturePage {
	slug: string;
	url_path: string;
	page_kind: string;
}

const sitemapPages = (siteRoot: string): FixturePage[] =>
	readJson<{ pages: FixturePage[] }>(join(siteRoot, "03-ia", "sitemap.json")).pages;

/** Copy the plan-produced site into a fresh temp root named after the site id. */
function makeSite(): string {
	const root = mkdtempSync(join(tmpdir(), "site-dist-photos-site-"));
	const siteRoot = join(root, "site-1");
	copyTree(baseSiteRoot, siteRoot);
	rmSync(join(siteRoot, "07-build"), { recursive: true, force: true });
	// Package lane: the committed site-1 package plus a generic template for
	// any sitemap kind it does not declare (manifest templates must cover
	// every kind or validateSitePackage halts).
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
	writeHomeDisplay(siteRoot, 'Home site-1');
	return siteRoot;
}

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

interface PhotoSpec {
	file: string;
	page: string;
	placement: PhotoEntry["placement"];
	target: string;
	decorative?: boolean;
	alt?: string;
	bytes?: Uint8Array;
	write?: boolean; // false simulates a missing drop file
}

/** Drop photo bytes under 06-images/pages/<slug>/ and write photos.json. */
function writePhotos(siteRoot: string, specs: PhotoSpec[]): void {
	for (const spec of specs) {
		if (spec.write === false) continue;
		const dir = join(siteRoot, "06-images", "pages", spec.page);
		mkdirSync(dir, { recursive: true });
		writeFileSync(join(dir, spec.file), spec.bytes ?? jpegBytes(800, 600));
	}
	const slugs = [...new Set(specs.map((spec) => spec.page))];
	writeJson(join(siteRoot, "06-images", "photos.json"), {
		_schema_version: "1.0.0",
		entries: specs.map((spec) => ({
			file: spec.file,
			page: spec.page,
			placement: spec.placement,
			target: spec.target,
			decorative: spec.decorative ?? false,
			alt: spec.alt ?? (spec.decorative === true ? "" : "photo of " + spec.file),
		})),
		_content_hashes: Object.fromEntries(
			slugs.map((slug) => [slug, bodyHash(siteRoot, slug)]),
		),
	});
}

const render = (siteRoot: string) =>
	renderSiteDist({
		siteId: "site-1",
		siteRoot,
		siteUrl: fixtureSiteUrl("site-1"),
		seed: "site-1",
		rendererVersion: RENDERER_VERSION,
	});

interface HaltInfo {
	code: string;
	message: string;
}

async function haltOf(promise: Promise<unknown>): Promise<HaltInfo> {
	try {
		await promise;
	} catch (error) {
		return { code: (error as { code?: string }).code ?? "", message: (error as Error).message };
	}
	throw new Error("expected halt");
}

// ---------- criterion 1: photo emission and entry halts ----------

describe("renderSiteDist photos", () => {
	test("copies photos content-hashed and emits all placements at their targets", async () => {
		const siteRoot = makeSite();
		try {
			const pages = sitemapPages(siteRoot);
			const home = pages.find((page) => page.url_path === "/") ?? pages[0]!;
			const other = pages.find((page) => page.slug !== home.slug) ?? home;
			const section = listPhotoTargets(siteRoot, other.slug).sections[0]?.id;
			writePhotos(siteRoot, [
				{ file: "hero.webp", page: home.slug, placement: "hero-image", target: "hero", alt: "Technician at work." , bytes: webpVp8Bytes(640, 480)},
				{ file: "drain.jpg", page: other.slug, placement: "inline", target: "0:after", alt: "A cleared drain line.", bytes: jpegBytes(1024, 768) },
				...(section !== undefined
					? [{ file: "wall.webp", page: other.slug, placement: "section-background" as const, target: section, decorative: true, bytes: webpVp8Bytes(1200, 800) }]
					: []),
			]);
			const result = await render(siteRoot);
			const assets = readdirSync(join(siteRoot, "07-build", "dist", "assets"));
			// package-output-signatures: emitted names come from the page slug.
			const heroAsset = assets.find((name) => new RegExp(`^${home.slug}\\.[0-9a-f]{16}\\.webp$`).test(name));
			const drainAsset = assets.find((name) => new RegExp(`^${other.slug}\\.[0-9a-f]{16}\\.jpg$`).test(name));
			expect(heroAsset).toBeDefined();
			expect(drainAsset).toBeDefined();
			const homeHtml = readFileSync(
				join(siteRoot, "07-build", "dist", home.url_path === "/" ? "index.html" : `${home.url_path.slice(1)}/index.html`),
				"utf8",
			);
			expect(homeHtml).toContain(`src="/assets/${heroAsset}"`);
			expect(homeHtml).toContain('width="640"');
			expect(homeHtml).toContain('height="480"');
			expect(homeHtml).toContain('loading="eager"');
			expect(homeHtml).toContain('alt="Technician at work."');
			expect(homeHtml).toContain('<figure class="photo-hero">');
			const otherHtml = readFileSync(
				join(siteRoot, "07-build", "dist", `${other.url_path.slice(1)}/index.html`),
				"utf8",
			);
			expect(otherHtml).toContain(`src="/assets/${drainAsset}"`);
			expect(otherHtml).toContain('loading="lazy"');
			expect(otherHtml).toContain('<figure class="photo-inline">');
			if (section !== undefined) {
				expect(otherHtml).toContain(`data-section="${section}"`);
				expect(otherHtml).toMatch(new RegExp(`style="background-image: url\\('[^']+${other.slug}\\.[0-9a-f]{16}\\.webp'\\)"`));
				expect(otherHtml).toContain('alt=""');
			}
			expect(result.pages.length).toBeGreaterThan(0);
		} finally {
			rmSync(dirname(siteRoot), { recursive: true, force: true });
		}
	});

	test("a page with no photos.json renders without figures", async () => {
		const siteRoot = makeSite();
		try {
			await render(siteRoot);
			const html = readFileSync(join(siteRoot, "07-build", "dist", "index.html"), "utf8");
			expect(html).not.toContain("photo-inline");
			expect(html).not.toContain("photo-hero");
		} finally {
			rmSync(dirname(siteRoot), { recursive: true, force: true });
		}
	});

	const photoHalts: Array<{ name: string; mutate: (spec: PhotoSpec) => PhotoSpec }> = [
		{ name: "missing file", mutate: (spec) => ({ ...spec, write: false }) },
		{ name: "unsupported format", mutate: (spec) => ({ ...spec, file: "x.png" }) },
		{ name: "over-size image", mutate: (spec) => ({ ...spec, bytes: jpegBytes(2000, 10) }) },
		{ name: "blank alt", mutate: (spec) => ({ ...spec, alt: "   " }) },
	];
	for (const { name, mutate } of photoHalts) {
		test(`halts PHOTO_ENTRY_INVALID naming site, page and file: ${name}`, async () => {
			const siteRoot = makeSite();
			try {
				const home = sitemapPages(siteRoot).find((page) => page.url_path === "/") ?? sitemapPages(siteRoot)[0]!;
				const spec = mutate({
					file: "bad.jpg",
					page: home.slug,
					placement: "inline",
					target: "0:after",
					alt: "A photo.",
				});
				writePhotos(siteRoot, [spec]);
				const halt = await haltOf(render(siteRoot));
				expect(halt.code).toBe("PHOTO_ENTRY_INVALID");
				expect(halt.message).toContain("site-1");
				expect(halt.message).toContain(home.url_path);
				expect(halt.message).toContain(spec.file);
			} finally {
				rmSync(dirname(siteRoot), { recursive: true, force: true });
			}
		});
	}

	test("halts PHOTO_TARGET_UNRESOLVED naming site, page and file on a bad target", async () => {
		const siteRoot = makeSite();
		try {
			const home = sitemapPages(siteRoot).find((page) => page.url_path === "/") ?? sitemapPages(siteRoot)[0]!;
			writePhotos(siteRoot, [
				{ file: "x.jpg", page: home.slug, placement: "section-background", target: "no-such-section", alt: "A photo." },
			]);
			const halt = await haltOf(render(siteRoot));
			expect(halt.code).toBe("PHOTO_TARGET_UNRESOLVED");
			expect(halt.message).toContain("site-1");
			expect(halt.message).toContain(home.url_path);
			expect(halt.message).toContain("x.jpg");
		} finally {
			rmSync(dirname(siteRoot), { recursive: true, force: true });
		}
	});

	test("halts PHOTO_PLACEMENT_STALE when a content hash drifts", async () => {
		const siteRoot = makeSite();
		try {
			const home = sitemapPages(siteRoot).find((page) => page.url_path === "/") ?? sitemapPages(siteRoot)[0]!;
			writePhotos(siteRoot, [
				{ file: "x.jpg", page: home.slug, placement: "inline", target: "0:after", alt: "A photo." },
			]);
			const pagesDir = join(siteRoot, "04-content", "pages");
			for (const file of readdirSync(pagesDir)) {
				const raw = readFileSync(join(pagesDir, file), "utf8");
				if (raw.includes(`slug: ${home.slug}`)) {
					writeFileSync(join(pagesDir, file), raw + "\nAppended sentence.\n");
				}
			}
			const halt = await haltOf(render(siteRoot));
			expect(halt.code).toBe("PHOTO_PLACEMENT_STALE");
			expect(halt.message).toContain("site-1");
		} finally {
			rmSync(dirname(siteRoot), { recursive: true, force: true });
		}
	});
});

// ---------- responsive-photos: srcset derivatives on every placed photo ----------

/** Committed decodable photo fixtures (generated once by Bun.Image resize). */
const PHOTO_FIXTURES = join(HERE, "fixtures", "photos");

// hero-photo-width criterion 2: `sizes` states the photo's own display bound
// — the largest px-valued slot equals the width attribute — and lazy tags
// keep `auto` first.
/** Largest px-valued slot of an img tag's sizes attribute; media conditions stripped. */
const largestPxSlot = (imgTag: string): number | null => {
	const sizes = imgTag.match(/\bsizes="([^"]*)"/)?.[1];
	if (sizes === undefined) return null;
	const slots = sizes.replace(/\([^)]*\)/g, "");
	const px = [...slots.matchAll(/\b(\d+)px\b/g)].map((match) => Number(match[1]));
	return px.length === 0 ? null : Math.max(...px);
};

const widthAttr = (imgTag: string): number =>
	Number(imgTag.match(/\bwidth="(\d+)"/)?.[1]);
const largePhotoBytes = (): Uint8Array =>
	new Uint8Array(readFileSync(join(PHOTO_FIXTURES, "large-1600.jpg")));
const smallPhotoBytes = (): Uint8Array =>
	new Uint8Array(readFileSync(join(PHOTO_FIXTURES, "small-500.jpg")));

describe("responsive photo srcset", () => {
	test("1600px hero-image and inline photos emit 640w+1024w webp candidates plus source, with sizes and fetchpriority", async () => {
		const siteRoot = makeSite();
		try {
			const pages = sitemapPages(siteRoot);
			const home = pages.find((page) => page.url_path === "/") ?? pages[0]!;
			const other = pages.find((page) => page.slug !== home.slug) ?? home;
			const srcW = readImageDimensions(largePhotoBytes(), "jpg").width;
			writePhotos(siteRoot, [
				{ file: "hero.jpg", page: home.slug, placement: "hero-image", target: "hero", alt: "Technician at work.", bytes: largePhotoBytes() },
				{ file: "inline.jpg", page: other.slug, placement: "inline", target: "0:after", alt: "A cleared drain line.", bytes: largePhotoBytes() },
			]);
			await render(siteRoot);
			const assets = readdirSync(join(siteRoot, "07-build", "dist", "assets"));
			const hashedSource = (base: string, ext: string): string => {
				const name = assets.find((a) => new RegExp(`^${base}\\.[0-9a-f]{16}\\.${ext}$`).test(a));
				expect(name, `${base} source asset`).toBeDefined();
				return `/assets/${name}`;
			};
			const candidate = (base: string, w: number): string => {
				const name = assets.find((a) => new RegExp(`^${base}-${w}w\\.[0-9a-f]{16}\\.webp$`).test(a));
				expect(name, `${base} ${w}w candidate`).toBeDefined();
				expect(readImageDimensions(readFileSync(join(siteRoot, "07-build", "dist", "assets", name!)), "webp").width).toBe(w);
				return `/assets/${name}`;
			};
			const srcset = (base: string, ext: string): string =>
				`srcset="${candidate(base, 640)} 640w, ${candidate(base, 1024)} 1024w, ${hashedSource(base, ext)} ${srcW}w"`;
			const homeHtml = readFileSync(join(siteRoot, "07-build", "dist", "index.html"), "utf8");
			const heroImg = homeHtml.match(new RegExp(`<img[^>]*src="/assets/${home.slug}\\.[^"]+"[^>]*>`));
			expect(heroImg?.[0], "hero <img>").toContain(srcset(home.slug, "jpg"));
			expect(largestPxSlot(heroImg?.[0] ?? ""), "hero sizes largest slot").toBe(widthAttr(heroImg?.[0] ?? ""));
			expect(heroImg?.[0]).toContain('loading="eager"');
			expect(heroImg?.[0]).toContain('fetchpriority="high"');
			const otherHtml = readFileSync(join(siteRoot, "07-build", "dist", `${other.url_path.slice(1)}/index.html`), "utf8");
			const inlineImg = otherHtml.match(new RegExp(`<img[^>]*src="/assets/${other.slug}\\.[^"]+"[^>]*>`));
			expect(inlineImg?.[0], "inline <img>").toContain(srcset(other.slug, "jpg"));
			expect(largestPxSlot(inlineImg?.[0] ?? ""), "inline sizes largest slot").toBe(widthAttr(inlineImg?.[0] ?? ""));
			expect(inlineImg?.[0], "lazy sizes keeps auto first").toMatch(/\bsizes="auto,/);
			expect(inlineImg?.[0]).toContain('loading="lazy"');
			expect(inlineImg?.[0]).not.toContain("fetchpriority");
			expect(otherHtml).toContain('<figure class="photo-inline">');
		} finally {
			rmSync(dirname(siteRoot), { recursive: true, force: true });
		}
	});

	test("a photo narrower than 640px emits only its source and is never upscaled", async () => {
		const siteRoot = makeSite();
		try {
			const pages = sitemapPages(siteRoot);
			const other = pages.find((page) => page.url_path !== "/") ?? pages[0]!;
			writePhotos(siteRoot, [
				{ file: "small.jpg", page: other.slug, placement: "inline", target: "0:after", alt: "A small photo.", bytes: smallPhotoBytes() },
			]);
			await render(siteRoot);
			const assets = readdirSync(join(siteRoot, "07-build", "dist", "assets"));
			expect(assets.some((a) => new RegExp(`^${other.slug}\\.[0-9a-f]{16}\\.jpg$`).test(a))).toBe(true);
			expect(assets.some((a) => new RegExp(`^${other.slug}-\\d+w\\.`).test(a))).toBe(false);
			const otherHtml = readFileSync(join(siteRoot, "07-build", "dist", `${other.url_path.slice(1)}/index.html`), "utf8");
			const smallImg = otherHtml.match(new RegExp(`<img[^>]*src="/assets/${other.slug}\\.[^"]+"[^>]*>`));
			expect(smallImg?.[0], "small <img>").not.toContain("srcset");
			expect(smallImg?.[0]).not.toContain("sizes");
			expect(smallImg?.[0]).toContain('width="500"');
		} finally {
			rmSync(dirname(siteRoot), { recursive: true, force: true });
		}
	});

	test("a derivative decode failure keeps source-only output with a warning", async () => {
		const siteRoot = makeSite();
		try {
			const pages = sitemapPages(siteRoot);
			const home = pages.find((page) => page.url_path === "/") ?? pages[0]!;
			// Header-only stub: readImageDimensions accepts it, Bun.Image cannot decode it.
			writePhotos(siteRoot, [
				{ file: "stub.jpg", page: home.slug, placement: "hero-image", target: "hero", alt: "A photo.", bytes: jpegBytes(1600, 900) },
			]);
			const warnings: string[] = [];
			const warn = console.warn;
			console.warn = (...args: unknown[]): void => { warnings.push(args.map(String).join(" ")); };
			try {
				await render(siteRoot);
			} finally {
				console.warn = warn;
			}
			expect(warnings.some((line) => line.includes("derivative decode failed"))).toBe(true);
			const assets = readdirSync(join(siteRoot, "07-build", "dist", "assets"));
			expect(assets.some((a) => new RegExp(`^${home.slug}\\.[0-9a-f]{16}\\.jpg$`).test(a))).toBe(true);
			expect(assets.some((a) => new RegExp(`^${home.slug}-\\d+w\\.`).test(a))).toBe(false);
			const homeHtml = readFileSync(join(siteRoot, "07-build", "dist", "index.html"), "utf8");
			const stubImg = homeHtml.match(new RegExp(`<img[^>]*src="/assets/${home.slug}\\.[^"]+"[^>]*>`));
			expect(stubImg?.[0], "stub <img>").not.toContain("srcset");
			expect(stubImg?.[0]).toContain('fetchpriority="high"');
		} finally {
			rmSync(dirname(siteRoot), { recursive: true, force: true });
		}
	});
});

// ---------- bundle prepare mode (frozen pooled renderer) ----------

describe("render.js prepare mode", () => {
	test("writes tokens, assignment and a no-photo preview per slug", async () => {
		const siteRoot = makeSite();
		try {
			// Prepare mode lives in the frozen pooled bundle: the newest pooled
			// renderer ships render.js with the mode dispatch.
			const bundlePath = join(
				REPO,
				".claude",
				"skills",
				"dev-render-satellite",
				"renderers",
				FROZEN_PIN,
				"render.js",
			);
			const requestPath = join(siteRoot, ".prepare-request.json");
			writeFileSync(
				requestPath,
				JSON.stringify({ mode: "prepare", site_root: siteRoot, site_id: "site-1" }),
			);
			// The pooled bundle validates the persona against its own frozen
			// schema; the live generator's persona carries fields it cannot
			// parse. Stage them out for the prepare run and restore after.
			const personaOriginals = stagePersonasFor(
				dirname(bundlePath),
				[siteRoot],
			);
			const proc = spawnSync("bun", [bundlePath, requestPath], { encoding: "utf8" });
			rmSync(requestPath, { force: true });
			for (const [personaPath, raw] of personaOriginals) writeFileSync(personaPath, raw);
			expect(proc.status).toBe(0);
			expect(JSON.parse(proc.stdout.trim().split("\n").pop() ?? "{}")).toMatchObject({
				renderer_version: FROZEN_PIN,
			});
			expect(readFileSync(join(siteRoot, "05-design-system", "tokens.yaml"), "utf8")).toContain("satellite-");
			const assignment = readJson<{ renderer_version: string }>(
				join(siteRoot, "07-build", "variant-assignment.json"),
			);
			expect(assignment.renderer_version).toBe(FROZEN_PIN);
			const previewDir = join(siteRoot, "06-images", "preview");
			for (const page of sitemapPages(siteRoot)) {
				const preview = join(previewDir, `${page.slug}.html`);
				expect(readFileSync(preview, "utf8")).toContain("<!doctype html>");
			}
			const indexPreview = readFileSync(join(previewDir, `${sitemapPages(siteRoot)[0]!.slug}.html`), "utf8");
			expect(indexPreview).not.toContain("photo-inline");
			expect(indexPreview).toContain('src="../favicon.png"');
		} finally {
			rmSync(dirname(siteRoot), { recursive: true, force: true });
		}
	});
});
