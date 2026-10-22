/**
 * Criterion tests for site-dist photo wiring (brief-2): photos.json consumed
 * through ajv + U1 validators, content-hashed photo assets with intrinsic
 * dimensions and eager/lazy loading, the 06-images/.bootstrap-stamp.json
 * staleness check feeding svg_only bootstrap, verbatim variant-assignment
 * reuse, and deterministic tokens across runs.
 *
 * Fixtures are real network-plan sites (persona, sitemap, schema, link plan,
 * pages) copied per test; photo bytes are minimal valid JPEG/WebP headers.
 */

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import {
	mkdtempSync,
	mkdirSync,
	readFileSync,
	readdirSync,
	rmSync,
	statSync,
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
	writeJson,
} from "./fixture-ctx";
import type { PhotoEntry } from "../scripts/photo-image";
import { listPhotoTargets } from "../scripts/photo-targets";
import { renderSiteDist } from "../scripts/site-dist";
import { RENDERER_VERSION } from "../scripts/render-sites";
import { loadProfilePool } from "../scripts/profiles";
import { profileSupportsMode, siteThemeMode } from "../scripts/variant-assignment";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..", "..");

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
}

const sitemapPages = (siteRoot: string): FixturePage[] =>
	readJson<{ pages: FixturePage[] }>(join(siteRoot, "03-ia", "sitemap.json")).pages;

/** Copy the plan-produced site into a fresh temp root named after the site id. */
function makeSite(): string {
	const root = mkdtempSync(join(tmpdir(), "site-dist-photos-site-"));
	const siteRoot = join(root, "site-1");
	copyTree(baseSiteRoot, siteRoot);
	rmSync(join(siteRoot, "07-build"), { recursive: true, force: true });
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
			const heroAsset = assets.find((name) => /^hero\.[0-9a-f]{16}\.webp$/.test(name));
			const drainAsset = assets.find((name) => /^drain\.[0-9a-f]{16}\.jpg$/.test(name));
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
			const otherHtml = readFileSync(
				join(siteRoot, "07-build", "dist", `${other.url_path.slice(1)}/index.html`),
				"utf8",
			);
			expect(otherHtml).toContain(`src="/assets/${drainAsset}"`);
			expect(otherHtml).toContain('loading="lazy"');
			expect(otherHtml).toContain('<figure class="photo-inline">');
			if (section !== undefined) {
				expect(otherHtml).toContain(`data-section="${section}"`);
				expect(otherHtml).toMatch(/style="background-image: url\('[^']+wall\.[0-9a-f]{16}\.webp'\)"/);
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
			expect(html).not.toContain("hero-photo");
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

// ---------- criterion 2: bootstrap stamp ----------

describe("bootstrap stamp", () => {
	test("svg_only writes SVGs plus the stamp; an unchanged rerun does not rewrite SVGs", async () => {
		const siteRoot = makeSite();
		try {
			await render(siteRoot);
			const imagesDir = join(siteRoot, "06-images");
			expect(readJson<{ svg_only: boolean }>(join(imagesDir, ".bootstrap-stamp.json")).svg_only).toBe(true);
			for (const svg of ["logo.svg", "background.svg", "og-card-template.svg"]) {
				expect(readFileSync(join(imagesDir, svg), "utf8")).toContain("<svg");
			}
			const before = Object.fromEntries(
				["logo.svg", "background.svg", "og-card-template.svg"].map((name) => [
					name,
					{ sha: sha256(readFileSync(join(imagesDir, name))), mtime: statSync(join(imagesDir, name)).mtimeMs },
				]),
			);
			await new Promise((resolvePromise) => setTimeout(resolvePromise, 20));
			await render(siteRoot);
			for (const name of Object.keys(before)) {
				expect(sha256(readFileSync(join(imagesDir, name)))).toBe(before[name]!.sha);
				expect(statSync(join(imagesDir, name)).mtimeMs).toBe(before[name]!.mtime);
			}
		} finally {
			rmSync(dirname(siteRoot), { recursive: true, force: true });
		}
	});

	test("a changed input (persona) rewrites the stamp and the SVGs", async () => {
		const siteRoot = makeSite();
		try {
			await render(siteRoot);
			const imagesDir = join(siteRoot, "06-images");
			const stampBefore = readFileSync(join(imagesDir, ".bootstrap-stamp.json"), "utf8");
			const logoBefore = statSync(join(imagesDir, "logo.svg")).mtimeMs;
			await new Promise((resolvePromise) => setTimeout(resolvePromise, 20));
			const personaPath = join(siteRoot, "01-persona", "persona.json");
			const persona = readJson<Record<string, unknown>>(personaPath);
			persona.tone_of_voice = String(persona.tone_of_voice) + " Warmer.";
			writeJson(personaPath, persona);
			await render(siteRoot);
			expect(readFileSync(join(imagesDir, ".bootstrap-stamp.json"), "utf8")).not.toBe(stampBefore);
			expect(statSync(join(imagesDir, "logo.svg")).mtimeMs).toBeGreaterThan(logoBefore);
		} finally {
			rmSync(dirname(siteRoot), { recursive: true, force: true });
		}
	});
});

// ---------- criterion 3: design-input reuse ----------

describe("design-input reuse", () => {
	test("an existing variant-assignment is honored verbatim and tokens regenerate identically", async () => {
		const siteRoot = makeSite();
		try {
			const assignmentPath = join(siteRoot, "07-build", "variant-assignment.json");
			mkdirSync(dirname(assignmentPath), { recursive: true });
			const mode = siteThemeMode(siteRoot);
			const profile = loadProfilePool().find((p) => profileSupportsMode(p, mode));
			if (profile === undefined) throw new Error("fixture: no pool profile supports this site's theme mode");
			const assignment = {
				_schema_version: "1.1.0",
				site_id: "site-1",
				renderer_version: RENDERER_VERSION,
				source: "fixture",
				profile: profile.id,
				slots: {
					header_nav: "brand-center",
					hero: "hero-plain",
					hierarchy: "deep-nav",
					columns: "two-col",
					footer: "grid",
				},
			};
			writeJson(assignmentPath, assignment);
			const before = readFileSync(assignmentPath, "utf8");
			await render(siteRoot);
			const tokensFirst = readFileSync(join(siteRoot, "05-design-system", "tokens.yaml"), "utf8");
			expect(readFileSync(assignmentPath, "utf8")).toBe(before);
			const html = readFileSync(join(siteRoot, "07-build", "dist", "index.html"), "utf8");
			expect(html).toContain("site-header brand-center");
			expect(html).toContain("layout-two-col");
			await render(siteRoot);
			expect(readFileSync(join(siteRoot, "05-design-system", "tokens.yaml"), "utf8")).toBe(tokensFirst);
			expect(readFileSync(assignmentPath, "utf8")).toBe(before);
		} finally {
			rmSync(dirname(siteRoot), { recursive: true, force: true });
		}
	});
});

// ---------- criterion 4: bundle prepare mode ----------

describe("render.js prepare mode", () => {
	test("writes tokens, assignment and a no-photo preview per slug", async () => {
		const siteRoot = makeSite();
		try {
			const bundlePath = join(
				REPO,
				".claude",
				"skills",
				"dev-render-satellite",
				"renderers",
				RENDERER_VERSION,
				"render.js",
			);
			const requestPath = join(siteRoot, ".prepare-request.json");
			writeFileSync(
				requestPath,
				JSON.stringify({ mode: "prepare", site_root: siteRoot, site_id: "site-1" }),
			);
			const proc = spawnSync("bun", [bundlePath, requestPath], { encoding: "utf8" });
			rmSync(requestPath, { force: true });
			expect(proc.status).toBe(0);
			expect(JSON.parse(proc.stdout.trim().split("\n").pop() ?? "{}")).toMatchObject({
				renderer_version: RENDERER_VERSION,
			});
			expect(readFileSync(join(siteRoot, "05-design-system", "tokens.yaml"), "utf8")).toContain("satellite-");
			const assignment = readJson<{ renderer_version: string }>(
				join(siteRoot, "07-build", "variant-assignment.json"),
			);
			expect(assignment.renderer_version).toBe(RENDERER_VERSION);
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
