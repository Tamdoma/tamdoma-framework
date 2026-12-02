/**
 * operator-photos end-to-end (brief-8): the photo gate, placement lane, render
 * and audit on the fixture network of three affected sites plus a read-only
 * peer (site-4). Each case spawns the child runner with a PATH that holds only
 * bun: no exiftool, lighthouse or browser exists on the run, so a passing lane
 * proves recorded outputs and env overrides carry the whole audit (criterion 7).
 *
 * Run roots live under the OS temp dir via mkdtempSync and are left for
 * inspection; the path is printed in failure context.
 */

import { beforeAll, describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import {
	existsSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	rmSync,
	symlinkSync,
	writeFileSync,
	mkdtempSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { readJson, sha256 } from "./fixture-ctx";
import {
	badTargetSpec,
	photoBytes,
	sharedPhotoSpec,
	suppliedPhotoSpec,
	type PhotoSpec,
} from "./photo-fixtures";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..", "..");
const RUNNER = join(HERE, "render-fixture-run.ts");
const NETWORK_ID = "fixture-network-2026-q1";
const SEED = mkdtempSync(join(tmpdir(), "operator-photos-seed-"));

beforeAll(() => {
	// The upstream fixture network is built once per file with the default
	// env: the seed spawn needs real bun resolution and repo file access, not
	// the stripped PATH that runPhoto gives render children.
	const proc = spawnSync("bun", [RUNNER, "--prepare-seed", SEED], {
		encoding: "utf8",
		timeout: 300_000,
		env: process.env,
		cwd: REPO,
	});
	expect(proc.status, proc.stderr.slice(-2000)).toBe(0);
	// The read-only peer never answered the photo gate: strip the seeded
	// post-gate photos.json so lane assertions about the peer's absent file
	// keep meaning absence.
	rmSync(
		join(SEED, "seo", "satellite-network", NETWORK_ID, "site-4", "06-images", "photos.json"),
		{ force: true },
	);
});
const SECTION_SLUG = "seasonal-maintenance-checklist";

interface GateReport {
	ok: boolean;
	status?: string;
	code?: string;
	message?: string;
	folders?: string[];
	written?: string[];
	requestPath?: string;
	siteId?: string | null;
}

interface RenderReport {
	ok: boolean;
	code?: string;
	message?: string;
	siteId?: string | null;
	sites?: Array<{ siteId: string; auditStatus: string; distHash: string }>;
	comparison?: string;
}

interface ChildResult {
	first: RenderReport;
	second?: RenderReport;
	gate?: GateReport;
	comparison?: { ok: boolean; code?: string; message?: string };
	distBefore?: Record<string, Record<string, string>>;
	distAfter?: Record<string, Record<string, string>>;
	photoBefore?: Record<string, { assets: Record<string, string>; photos_json: string }>;
	photoAfter?: Record<string, { assets: Record<string, string>; photos_json: string }>;
	sourceBytes?: Record<string, string>;
}

const AFFECTED = ["site-1", "site-2", "site-3"];
const PEER = "site-4";

const siteDir = (root: string, siteId: string) =>
	join(root, "seo", "satellite-network", NETWORK_ID, siteId);
const imagesDir = (root: string, siteId: string) =>
	join(siteDir(root, siteId), "06-images");
const distDir = (root: string, siteId: string) =>
	join(siteDir(root, siteId), "07-build", "dist");
const distPage = (root: string, siteId: string, urlPath: string) =>
	readFileSync(
		join(distDir(root, siteId), urlPath === "/" ? "index.html" : urlPath.slice(1) + "/index.html"),
		"utf8",
	);

function sitemapSlugs(root: string, siteId: string): string[] {
	const sitemap = readJson<{
		pages: Array<{ slug: string; url_path: string; page_kind: string }>;
	}>(join(siteDir(root, siteId), "03-ia", "sitemap.json"));
	return sitemap.pages
		.filter(
			(page) =>
				!["thank_you", "not_found"].includes(page.page_kind) &&
				page.url_path !== "/404",
		)
		.map((page: { slug: string }) => page.slug)
		.sort();
}

/**
 * Spawn the child runner with a stripped PATH: bun and node resolve (the audit
 * shells node -p for package versions), while exiftool, lighthouse and every
 * browser binary stay absent, so a passing lane proves recorded outputs and
 * preflight env overrides carry the whole run (criterion 7).
 */
function runPhoto(
	name: string,
	mode: string,
	spec: PhotoSpec | null,
	extraArgs: string[] | null = null,
): { root: string; result: ChildResult; stderr: string } {
	const root = mkdtempSync(join(tmpdir(), "operator-photos-" + name + "-"));
	const specPath = spec === null ? null : join(root, "photo-spec.json");
	if (specPath !== null) writeFileSync(specPath, JSON.stringify(spec));
	const binDir = join(root, ".bin");
	mkdirSync(binDir, { recursive: true });
	symlinkSync(process.execPath, join(binDir, "bun"));
	const nodeBin = Bun.which("node");
	if (nodeBin !== null) symlinkSync(nodeBin, join(binDir, "node"));
	const env = { ...process.env, PATH: binDir };
	delete env.CLAUDE_PROJECT_DIR;
	delete env.TAMDOMA_TEST_SPEC_ROOT;
	const args = [RUNNER, root, "--seed", SEED, "--photo", mode];
	if (extraArgs !== null) args.push(...extraArgs);
	if (specPath !== null) args.push("--photo-spec", specPath);
	const proc = spawnSync("bun", args, {
		encoding: "utf8",
		timeout: 300_000,
		env,
		// Explicit cwd: sibling tests chdir into temp run roots they delete, so an
		// inherited cwd can point at a removed dir and fail every spawn.
		cwd: REPO,
	});
	const resultPath = join(root, "render-result.json");
	const result = existsSync(resultPath)
		? (JSON.parse(readFileSync(resultPath, "utf8")) as ChildResult)
		: {
				first: {
					ok: false,
					code: "RUNNER_CRASH",
					message: proc.stderr.slice(-2000),
				},
			};
	return { root, result, stderr: proc.stderr.slice(-4000) };
}

/** Collect every file under a directory as rel-path -> text. */
function readTree(dir: string, base = ""): Record<string, string> {
	if (!existsSync(dir)) return {};
	return Object.fromEntries(
		readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
			const full = join(dir, entry.name);
			if (entry.isDirectory()) {
				return Object.entries(readTree(full, join(base, entry.name)));
			}
			return [[join(base, entry.name), readFileSync(full, "utf8")]] as Array<[string, string]>;
		}),
	);
}

describe("operator-photos e2e", () => {
	test("canned skip: drop folders for affected sites only; dist identical to a no-gate build", () => {
		// pinned-favicon-record: the archived held-out site is recordless, so a
		// current-renderer baseline render now fails the icon-link audit; pin it
		// to 1.6.3 whose SVG logo link resolves in dist.
		const { root, result, stderr } = runPhoto("skip", "skip", null, [
			"--pin-version",
			"1.6.3:site-4",
		]);
		expect(stderr + JSON.stringify(result)).toContain("");
		expect(result.first.ok).toBe(true);
		expect(result.first.sites?.length).toBe(4);
		const gate = result.gate as GateReport;
		expect(gate.ok).toBe(true);
		expect(gate.status).toBe("completed");
		// drop folders exist only for affected sites, one per eligible slug
		for (const siteId of AFFECTED) {
			const pagesDir = join(imagesDir(root, siteId), "pages");
			expect(readdirSync(pagesDir).sort()).toEqual(sitemapSlugs(root, siteId));
			const photos = readJson<{ entries: unknown[] }>(
				join(imagesDir(root, siteId), "photos.json"),
			);
			expect(photos.entries).toEqual([]);
		}
		expect(existsSync(join(imagesDir(root, PEER), "pages"))).toBe(false);
		expect(existsSync(join(imagesDir(root, PEER), "photos.json"))).toBe(false);
		expect(result.second?.ok).toBe(true);
		// gated skip build dist is byte-identical to the no-gate build dist
		expect(result.distAfter).toEqual(result.distBefore);
	}, 300_000);

	test("canned supplied set: all four placement kinds render at targets; alt and opaque wrapper hold; second build keeps photo bytes", () => {
		const spec = suppliedPhotoSpec(SECTION_SLUG, SECTION_SLUG);
		const { root, result, stderr } = runPhoto("supplied", "supplied", spec);
		expect(stderr + JSON.stringify(result)).toContain("");
		const gate = result.gate as GateReport;
		expect(gate.ok).toBe(true);
		expect(result.first.ok).toBe(true);
		expect(result.second?.ok).toBe(true);

		// dist hrefs embed the content hash of the dropped bytes
		const href = (file: { file: string; salt?: string; bytes_key?: string; kind: "jpeg" | "webp"; width: number; height: number; site_id: string; page: string }) =>
			"/assets/" +
			file.file.replace(/\.[^.]+$/, "") +
			"." +
			sha256(photoBytes(file)).slice(0, 16) +
			"." +
			file.file.split(".").pop();
		const fileOf = (name: string) =>
			spec.files.find((file) => file.file === name) as (typeof spec.files)[number];

		// hero-background: prioritized img on hero-has-photo, copy in hero-scrim
		const home1 = distPage(root, "site-1", "/");
		expect(home1).toContain(
			'<img class="hero-bg" src="' + href(fileOf("shop-front.jpg")) + '"',
		);
		expect(home1).toContain("hero-has-photo");
		expect(home1).toContain("hero-scrim");
		expect(home1).toContain('<h1 class="text-role-heading">');
		expect(home1).not.toContain("background-image");
		// hero-image: eager img with non-empty alt
		const founders = distPage(root, "site-2", "/licensed-bonded-and-insured");
		expect(founders).toContain(
			'<img class="hero-photo" src="' +
				href(fileOf("team.webp")) +
				'" width="800" height="600" loading="eager" alt="The founding crew in front of the first shop.">',
		);
		// inline: figure after block 0, decorative so empty alt
		expect(founders).toContain(
			'<figure class="photo-inline"><img src="' +
				href(fileOf("crew.jpg")) +
				'" width="1024" height="768" loading="lazy" alt=""></figure>',
		);
		// section-background: section wrapper + opaque card for the text
		const seasonal = distPage(root, "site-3", "/" + SECTION_SLUG);
		expect(seasonal).toContain(
			'<section data-section="' +
				SECTION_SLUG +
				'" style="background-image: url(' +
				"'" +
				href(fileOf("tools.webp")) +
				"'" +
				')"><div class="bg-surface-card">',
		);
		expect(seasonal).toContain("Seasonal Maintenance Checklist");

		// every <img> in every affected dist carries an alt attribute
		for (const siteId of AFFECTED) {
			for (const rel of Object.keys(readTree(distDir(root, siteId)))) {
				if (!rel.endsWith(".html")) continue;
				const html = readFileSync(join(distDir(root, siteId), rel), "utf8");
				for (const match of html.matchAll(/<img[^>]*>/g)) {
					expect(match[0], siteId + " " + rel + " " + match[0]).toMatch(/alt="/);
				}
			}
		}

		// tokens carry the stamped surface_foreground pair the card wrapper uses
		for (const siteId of AFFECTED) {
			const tokens = readFileSync(
				join(siteDir(root, siteId), "05-design-system", "tokens.yaml"),
				"utf8",
			);
			expect(tokens).toContain("surface_foreground:");
			const cardBlock = tokens.split("surface_foreground:")[1] ?? "";
			expect(cardBlock).toMatch(/card:\s*\n\s+body: text\.primary/);
			expect(tokens).toContain("contrast_verified");
		}

		// criterion 4: second build keeps photo assets and photos.json byte-identical
		expect(result.photoAfter).toEqual(result.photoBefore);
		for (const siteId of AFFECTED) {
			const before = result.photoBefore?.[siteId];
			expect(before, siteId).toBeDefined();
			expect(Object.keys(before?.assets ?? {}).length).toBeGreaterThan(0);
		}
		// dist asset bytes equal the dropped bytes (source sha == asset sha)
		for (const file of spec.files) {
			const srcHash = sha256(photoBytes(file));
			const assets = result.photoBefore?.[file.site_id]?.assets ?? {};
			const hashed =
				assets[
					file.file.replace(/.[^.]+$/, "") +
						"." +
						srcHash.slice(0, 16) +
						"." +
						file.file.split(".").pop()
				];
			expect(hashed, file.file).toBe(srcHash);
		}

		// criterion 5: no raster prompt anywhere under 06-images
		for (const siteId of AFFECTED) {
			const files = readTree(imagesDir(root, siteId));
			for (const rel of Object.keys(files)) {
				expect(rel, siteId + " " + rel).not.toBe("image-manifest.json");
				expect(rel, siteId + " " + rel).not.toBe("helper-prompt.md");
				expect(files[rel] ?? "", siteId + " " + rel).not.toContain("descriptive_prompt");
			}
		}
	}, 300_000);

	test("unresolved target halts the gate naming site, page and file", () => {
		const { root, result, stderr } = runPhoto("badtarget", "badtarget", badTargetSpec());
		expect(stderr + JSON.stringify(result)).toContain("");
		const gate = result.gate as GateReport;
		expect(gate.ok).toBe(false);
		expect(gate.code).toBe("PHOTO_TARGET_UNRESOLVED");
		expect(gate.message ?? "").toContain("site-2");
		expect(gate.message ?? "").toContain("/licensed-bonded-and-insured");
		expect(gate.message ?? "").toContain("hall.jpg");
		// the render never ran
		expect(result.first.ok).toBe(false);
		expect(existsSync(distDir(root, "site-2"))).toBe(false);
		// prepare ran before the placement input was consumed
		expect(
			existsSync(join(imagesDir(root, "site-2"), "preview", "home.html")),
		).toBe(true);
	}, 300_000);

	test("same photo bytes on two sites fail the comparison PHOTO_HASH_SHARED naming both", () => {
		const { root, result, stderr } = runPhoto("shared", "shared", sharedPhotoSpec());
		expect(stderr + JSON.stringify(result)).toContain("");
		const gate = result.gate as GateReport;
		expect(gate.ok).toBe(true);
		expect(result.first.ok).toBe(false);
		expect(result.first.message ?? "").toContain("site-1");
		expect(result.first.message ?? "").toContain("site-2");
		const comparison = result.comparison as { ok: boolean; code?: string; message?: string };
		expect(comparison.ok).toBe(false);
		expect(comparison.code).toBe("PHOTO_HASH_SHARED");
		expect(comparison.message ?? "").toContain("site-1");
		expect(comparison.message ?? "").toContain("site-2");
		expect(comparison.message ?? "").toMatch(/[a-f0-9]{64}/);
	}, 300_000);
});
