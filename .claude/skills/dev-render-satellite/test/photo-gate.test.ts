/**
 * Criterion tests for the photo gate (brief-5): drop folders for affected
 * sites only (criterion 1), the PHOTO_RENDERER_UNSUPPORTED pin check
 * (criterion 2), done/skip replies writing empty photos.json (criterion 3),
 * canned placement validation plus _content_hashes (criterion 4), and frozen
 * bundle prepare before placement consumption (criterion 5).
 *
 * The fixture network runs real producers once; the gate executes against the
 * artifact root directly with update_cycles restricting the affected set to
 * site-1 + site-2 so site-3 acts as the read-only peer.
 *
 * Post-cutover (renderer-package-cutover): the pooled lane only exists for
 * already-built sites pinned below 1.12.0, so every seeded site carries a
 * schema-valid build record at FROZEN_PIN (the newest frozen pooled bundle)
 * — the same pin render-fixture-run.ts applies. Recordless sites resolve
 * 1.12.0 and the gate's prepare step refuses SITE_PACKAGE_MISSING. Legs that
 * need releasable (unbuilt-equivalent) seed sites list them in
 * renderer_upgrade; the F4 package-site leg drops the pin so site-1 resolves
 * the package line.
 */

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import {
	cpSync,
	existsSync,
	mkdtempSync,
	readFileSync,
	readdirSync,
	rmSync,
	writeFileSync,
	mkdirSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import {
	activateRunRoot,
	buildFixtureSites,
	cloneFixtureSites,
	copyTree,
	FROZEN,
	NETWORK_ID,
	linkOrSandboxClaude,
	makeRunRoot,
	readJson,
	sha256,
	siteRootOf,
	synthesizeBodyBindings,
	type RunRoot,
	walk,
	writeHomeDisplay,
	writeJson,
} from "./fixture-ctx";
import {
	faviconRecordPath,
	planFavicons,
} from "../scripts/favicon-assign";
import type { PhotoEntry } from "../scripts/photo-image";
import { runPhotoGate, PhotoGateHalt } from "../scripts/photo-gate";
import { listPhotoTargets } from "../scripts/photo-targets";
import {
	RENDERER_VERSION,
	RenderNetworkHalt,
	renderSites,
} from "../scripts/render-sites";
import { currentBuildInputHashesSync } from "../../_shared/libraries/build-record";
import { markCandidates } from "../../../shared/favicon-marks/draw";
import type {
	NetworkLedger,
	SatelliteNetworkConfig,
} from "../../../workspaces/seo/satellite-network/scripts/satellite-ledger";
import {
	assignNetworkPairs,
	loadVariantModuleTable,
	profileSupportsMode,
	siteThemeMode,
	variantAssignmentPath,
} from "../scripts/variant-assignment";
import { loadProfilePool } from "../scripts/profiles";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..", "..");
const GATE_CLI = join(REPO, ".claude", "skills", "dev-render-satellite", "scripts", "photo-gate.ts");
const PACKAGE_SRC = join(REPO, ".claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-1");

/**
 * The version every seeded site's build record pins: the newest frozen pooled
 * bundle (a pooled dir carries modules.json; the 1.12.0 package bundle does
 * not). Seeded sites carry no site-design package, so unrecorded sites
 * resolve to the package line and the gate would halt SITE_PACKAGE_MISSING —
 * the pin reproduces the still-live built-pooled-site gate path.
 */
const RENDERERS_DIR = join(REPO, ".claude", "skills", "dev-render-satellite", "renderers");
const FROZEN_PIN = readdirSync(RENDERERS_DIR)
	.filter((name) => /^\d+\.\d+\.\d+$/.test(name) && existsSync(join(RENDERERS_DIR, name, "modules.json")))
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

/**
 * Write a schema-valid build record (parseBuildRecord requires every
 * input_hashes key) pinning the site to the frozen pooled renderer — the
 * built-site state resolveRendererVersion and ensureNetworkAssignments read.
 * one-build-freshness-rule: the record carries the real input hashes and the
 * site_url the freshness rule resolves (ledger name, then preferred_name),
 * so a held pinned site reads fresh.
 */
function pinSite(id: string): void {
	const root = siteRootOf(ctx, id);
	if (!existsSync(join(root, "03-ia", "sitemap.json"))) return;
	writeJson(join(root, "07-build", "build-record.json"), {
		_schema_version: "1.0.0",
		site_id: id,
		renderer_version: FROZEN_PIN,
		site_url: resolvedSiteUrl(id),
		dist_tree_hash: sha256(id + "|pinned-dist"),
		input_hashes: currentBuildInputHashesSync(root),
	});
}

/** Pin every artifact dir holding a sitemap. */
function pinSeededSites(): void {
	for (const name of readdirSync(ctx.artifactRoot)) {
		pinSite(name);
	}
}

let ctx: RunRoot;

/**
 * Give a fixture site a schema-valid site-design package so the gate takes
 * the package lane (renderer-package-cutover: prepare halts
 * SITE_PACKAGE_MISSING for package-resolving sites without one). Copies the
 * committed homepage-chain site-1 package, then registers a {{{items}}} body
 * template for any sitemap kind the base package does not declare so
 * page-kind bindings resolve.
 */
function writeProbePackage(id: string): void {
	const root = siteRoot(id);
	const pkgDir = join(root, "05-design-system", "site-design");
	cpSync(PACKAGE_SRC, pkgDir, { recursive: true });
	const manifestPath = join(pkgDir, "manifest.json");
	const manifest = readJson<{ templates: Record<string, string> }>(manifestPath);
	const sitemap = readJson<{ pages: { page_kind: string }[] }>(join(root, "03-ia", "sitemap.json"));
	for (const kind of new Set(sitemap.pages.map((page) => page.page_kind))) {
		if (kind in manifest.templates) continue;
		const rel = "templates/" + kind + ".html";
		writeFileSync(join(pkgDir, rel), "<div>{{{items}}}</div>");
		manifest.templates[kind] = rel;
	}
	writeJson(manifestPath, manifest);
	if (!existsSync(join(root, "04-content", "home-display.json"))) {
		writeHomeDisplay(root, "Home " + id);
	}
}

test('F4: a completed photo gate releases the pending homepage repair', async (): Promise<void> => {
	const prepScript: string = join(REPO, '.claude/skills/design-satellite-homepage/scripts/design-prep.ts');
	try {
	const config: SatelliteNetworkConfig = readJson(join(ctx.controlRoot, 'satellite-network-config.json'));
	writeJson(join(ctx.artifactRoot, 'network.json'), config);
	writeJson(join(ctx.artifactRoot, '00-network/homepage-directions.json'), config.sites.map((site, index) => {
		const sitemap: { pages: { page_kind: string }[] } = readJson(join(siteRootOf(ctx, site.site_id), '03-ia/sitemap.json'));
		return {
			site_id: site.site_id, direction: 'industry direction ' + index,
			kinds: Object.fromEntries(sitemap.pages.map((page) => [page.page_kind, 'kind idea ' + index + ' ' + page.page_kind])),
			arrangements: Object.fromEntries([...new Set(sitemap.pages.map((page) => page.page_kind))].map((kind) => [kind, index % 2 === 0 ? 'one-column' : 'grid'])),
			lockup: index % 2 === 0 ? 'integrated' : 'separate',
			pinning: index % 2 === 0 ? 'sticky' : 'static',
		};
	}));
	writeHomeDisplay(siteRootOf(ctx, 'site-1'), 'Comfort');
	writeProbePackage('site-1');
	// The seeded site pins to the pooled lane; drop its build record so it
	// resolves the package line the site-design package requires.
	rmSync(join(siteRootOf(ctx, 'site-1'), '07-build/build-record.json'), { force: true });
	const requestPath: string = join(siteRootOf(ctx, 'site-1'), '05-design-system/site-design/binding-repair.json');
	writeJson(requestPath, { site: 'site-1', binding: '{{photo.hero}}', evidence: 'no placed photo hero', missing: 'photo' });
	const first: ReturnType<typeof spawnSync> = spawnSync('bun', [prepScript, NETWORK_ID, '--root', ctx.artifactRoot], { encoding: 'utf8' });
	expect(first.status, String(first.stderr)).toBe(0);
	expect(readJson<{ needs_photo_gate: string[] }>(join(ctx.artifactRoot, '00-network/homepage-design-prep.json')).needs_photo_gate).toContain('site-1');
	const gate = await runPhotoGate({ network_id: NETWORK_ID, site_ids: ['site-1'], reply: 'skip' });
	expect(gate.status).toBe('completed');
	const second: ReturnType<typeof spawnSync> = spawnSync('bun', [prepScript, NETWORK_ID, '--root', ctx.artifactRoot], { encoding: 'utf8' });
	expect(second.status, String(second.stderr)).toBe(0);
	const prepared: { needs_photo_gate: string[]; design_handoffs: string[] } = readJson(join(ctx.artifactRoot, '00-network/homepage-design-prep.json'));
	expect(prepared.needs_photo_gate).not.toContain('site-1');
	expect(prepared.design_handoffs).toContain('site-1.json');
	} finally {
		rmSync(join(siteRootOf(ctx, 'site-1'), '05-design-system/site-design'), { recursive: true, force: true });
		rmSync(join(siteRootOf(ctx, 'site-1'), '04-content/home-display.json'), { force: true });
		// Restore the pooled pin consumed by this test.
		pinSite('site-1');
	}
});

beforeAll(async () => {
	const runRoot = mkdtempSync(join(tmpdir(), "photo-gate-fixture-"));
	ctx = makeRunRoot(runRoot);
	linkOrSandboxClaude(ctx, REPO, null);
	await buildFixtureSites(ctx, REPO, []);
	// Built pooled-site state: every seeded site pins to the newest frozen
	// pooled bundle so the gate's prepare and pre-pass legs resolve below the
	// 1.12.0 package floor.
	pinSeededSites();
}, 120_000);

afterAll(() => {
	// buildFixtureSites chdirs into the run root; leave it before deleting it.
	process.chdir(REPO);
	rmSync(ctx.runRoot, { recursive: true, force: true });
});

// ---------- fixture mutations ----------

const ledgerPath = () => join(ctx.controlRoot, "ledger.json");
const siteRoot = (id: string) => siteRootOf(ctx, id);
const imagesDir = (id: string) => join(siteRoot(id), "06-images");
const pagesDropDir = (id: string) => join(imagesDir(id), "pages");

/** Restrict affected sites to the given ids; every other config site is a read-only peer. */
function restrictAffected(ids: string[]): void {
	const ledger = readJson<Record<string, unknown>>(ledgerPath());
	ledger.update_cycles = [
		{
			cycle_id: "cycle-photo-gate-test",
			opened_at: FROZEN,
			gate_intent: null,
			sites: ids.map((site_id) => ({
				site_id,
				suggestions_sha256: sha256(site_id),
				baseline_revision: "r0",
				baseline_dist_tree_hash: sha256(site_id + "-dist"),
				ideas: [],
				state: "open",
			})),
		},
	];
	writeJson(ledgerPath(), ledger);
}

interface SitemapPageRow {
	slug: string;
	url_path: string;
	page_kind: string;
	depth: number;
	parent_url_path: string | null;
	display_title: string;
	noindex?: boolean;
}

const sitemapOf = (id: string): SitemapPageRow[] =>
	readJson<{ pages: SitemapPageRow[] }>(join(siteRoot(id), "03-ia", "sitemap.json")).pages;

/** Add ineligible sitemap pages: one excluded by page_kind, one by the /404 path. */
function injectIneligiblePages(id: string): void {
	const root = siteRoot(id);
	const sitemapPath = join(root, "03-ia", "sitemap.json");
	const sitemap = readJson<{ pages: SitemapPageRow[] }>(sitemapPath);
	sitemap.pages.push(
		{
			depth: 1,
			display_title: "Thank You Extra",
			page_kind: "thank_you",
			parent_url_path: "/",
			slug: "thank-you-extra",
			url_path: "/thank-you-extra",
			// Real thank_you pages carry noindex; an indexable row injected
			// after the build's link-coverage pass would refuse check-reachability
			// (merge F5).
			noindex: true,
		},
		{
			depth: 1,
			display_title: "Missing Page",
			page_kind: "contact",
			parent_url_path: "/",
			slug: "missing-page",
			url_path: "/404",
		},
	);
	writeJson(sitemapPath, sitemap);
	const schemaPath = join(root, "02-schema", "schema.json");
	const schema = readJson<{ pages: Record<string, { payload: unknown[] } & Record<string, unknown>> }>(schemaPath);
	const template = schema.pages[Object.keys(schema.pages)[0] as string];
	for (const slug of ["thank-you-extra", "missing-page"]) {
		writeFileSync(
			join(root, "04-content", "pages", slug + ".md"),
			[
				"---",
				"_schema_version: 2.0.0",
				"kind: article",
				'meta_description: "Stub page ' + slug + '."',
				"schema_payload_path: 02-schema/schema.json",
				"slug: " + slug,
				'title: "Stub ' + slug + '"',
				"url_path: " + (slug === "missing-page" ? "/404" : "/" + slug),
				"---",
				"",
				"Short stub body sentence.",
				"",
			].join("\n"),
		);
		schema.pages[slug] = { ...template, payload: [{ "@type": "WebPage", name: slug }] };
	}
	writeJson(schemaPath, schema);
}

/** Wipe every gate-owned artifact so each test starts clean. */
function resetGateArtifacts(siteIds: string[]): void {
	for (const id of siteIds) {
		rmSync(imagesDir(id), { recursive: true, force: true });
		rmSync(join(siteRoot(id), "07-build"), { recursive: true, force: true });
		// The wipe drops the build record with it; re-pin so the site keeps
		// resolving to the frozen pooled renderer instead of the package line.
		pinSite(id);
	}
	rmSync(join(ctx.artifactRoot, "photo-request.md"), { force: true });
	const ledger = readJson<Record<string, unknown>>(ledgerPath());
	delete ledger.update_cycles;
	delete ledger.operator_intents;
	writeJson(ledgerPath(), ledger);
}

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

async function haltOf(promise: Promise<unknown>): Promise<{ code: string; message: string }> {
	try {
		await promise;
	} catch (error) {
		expect(error).toBeInstanceOf(PhotoGateHalt);
		return { code: (error as PhotoGateHalt).code, message: (error as Error).message };
	}
	throw new Error("expected halt");
}

// ---------- criteria 1-2: folders, request, renderer check ----------

describe("photo gate folders and request", () => {
	test("creates drop folders for affected sites only, prints the request on stdout and writes no photo-request.md", async () => {
		resetGateArtifacts(["site-1", "site-2", "site-3", "site-4"]);
		restrictAffected(["site-1", "site-2"]);
		injectIneligiblePages("site-1");
		const runGateCli = () =>
			spawnSync(
				"bun",
				[GATE_CLI, "--network", NETWORK_ID, "--reply", "skip"],
				{
					encoding: "utf8",
					env: {
						...process.env,
						CLAUDE_PROJECT_DIR: ctx.runRoot,
						TAMDOMA_TEST_SPEC_ROOT: join(ctx.runRoot, ".spec"),
					},
				},
			);
		const proc = runGateCli();
		expect(proc.status).toBe(0);
		// stdout carries the whole request: every eligible folder line, the
		// warning and none of the ineligible pages (photo-gate-scoped-run
		// criterion 1; asserted before the file checks so a missing print
		// surfaces alone).
		expect(proc.stdout).toMatch(/layouts look better and more varied/i);
		for (const id of ["site-1", "site-2"]) {
			for (const slug of sitemapOf(id)
				.filter(
					(page) =>
						!["thank_you", "not_found"].includes(page.page_kind) &&
						page.url_path !== "/404",
				)
				.map((page) => page.slug)) {
				expect(proc.stdout).toContain(join(siteRoot(id), "06-images", "pages", slug));
			}
		}
		expect(proc.stdout).not.toContain("thank-you-extra");
		expect(proc.stdout).not.toContain("missing-page");
		for (const id of ["site-1", "site-2"]) {
			expect(proc.stdout).toContain(join(siteRoot(id), "06-images", "pages", "home"));
		}
		for (const id of ["site-1", "site-2"]) {
			const expected = sitemapOf(id)
				.filter(
					(page) =>
						!["thank_you", "not_found"].includes(page.page_kind) &&
						page.url_path !== "/404",
				)
				.map((page) => page.slug);
			const actual = readdirSync(pagesDropDir(id)).sort();
			expect(actual).toEqual([...expected].sort());
			for (const slug of expected) {
				expect(existsSync(join(pagesDropDir(id), slug))).toBe(true);
			}
		}
		expect(existsSync(join(siteRoot("site-1"), "06-images", "pages", "thank-you"))).toBe(false);
		expect(existsSync(join(siteRoot("site-1"), "06-images", "pages", "missing-page"))).toBe(false);
		for (const peer of ["site-3", "site-4"]) {
			expect(existsSync(pagesDropDir(peer))).toBe(false);
		}
		// photo-gate-scoped-run criterion 1: no photo-request.md is written
		// on a fresh gate run.
		const requestPath = join(ctx.artifactRoot, "photo-request.md");
		expect(existsSync(requestPath)).toBe(false);
		// An existing consumer photo-request.md is left alone (signposts 4a):
		// a rerun overwrites nothing.
		writeFileSync(requestPath, "consumer-owned request file\n");
		const rerun = runGateCli();
		expect(rerun.status).toBe(0);
		expect(readFileSync(requestPath, "utf8")).toBe("consumer-owned request file\n");
		rmSync(requestPath, { force: true });
	}, 300_000);
});

describe("photo gate renderer check", () => {
	test("halts PHOTO_RENDERER_UNSUPPORTED on a 1.0.0 build record before creating folders", async () => {
		resetGateArtifacts(["site-1", "site-2", "site-3", "site-4"]);
		restrictAffected(["site-1", "site-2"]);
		const record = {
			_schema_version: "1.0.0",
			site_id: "site-1",
			renderer_version: "1.0.0",
			site_url: "https://site-1.fixture.test",
			dist_tree_hash: sha256("dist"),
			input_hashes: Object.fromEntries(
				["persona", "sitemap", "page_schema", "link_plan", "dilutors", "content", "weave_manifest", "tokens", "images", "variant_assignment", "chrome", "chrome_plan", "design"].map((key) => [key, sha256(key)]),
			),
		};
		writeJson(join(siteRoot("site-1"), "07-build", "build-record.json"), record);
		const recordBefore = readFileSync(join(siteRoot("site-1"), "07-build", "build-record.json"), "utf8");
		const ledgerBefore = readFileSync(ledgerPath(), "utf8");
		const halt = await haltOf(runPhotoGate({ network_id: "fixture-network-2026-q1", reply: "skip" }));
		expect(halt.code).toBe("PHOTO_RENDERER_UNSUPPORTED");
		expect(halt.message).toContain("site-1");
		expect(halt.message).toContain(RENDERER_VERSION);
		expect(existsSync(pagesDropDir("site-1"))).toBe(false);
		expect(existsSync(pagesDropDir("site-2"))).toBe(false);
		expect(readFileSync(join(siteRoot("site-1"), "07-build", "build-record.json"), "utf8")).toBe(recordBefore);
		expect(readFileSync(ledgerPath(), "utf8")).toBe(ledgerBefore);
	});
});

// ---------- criteria 3-5: replies, placements, prepare ----------

const photosDoc = (id: string) =>
	readJson<{ entries: unknown[]; _content_hashes: Record<string, string> }>(
		join(imagesDir(id), "photos.json"),
	);

const FM_RE = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/;

/** sha256 of the post-frontmatter body, the hash photos.json records. */
function bodyHash(id: string, slug: string): string {
	const pagesDir = join(siteRoot(id), "04-content", "pages");
	for (const file of readdirSync(pagesDir)) {
		if (!file.endsWith(".md")) continue;
		const match = readFileSync(join(pagesDir, file), "utf8").match(FM_RE);
		if (match !== null && (match[1] as string).includes(`slug: ${slug}`)) {
			return sha256(match[2] as string);
		}
	}
	throw new Error(`no page body for ${slug}`);
}

/** Assert the bundle prepare outputs exist for a site (criterion 5). */
function expectPrepared(id: string): void {
	expect(
		readFileSync(join(siteRoot(id), "05-design-system", "tokens.yaml"), "utf8"),
	).toContain("satellite-");
	const assignment = readJson<{ renderer_version: string }>(
		join(siteRoot(id), "07-build", "variant-assignment.json"),
	);
	expect(assignment.renderer_version).toBe(FROZEN_PIN);
	// header-mark: a fresh prepare produces the site's first favicon record
	// through the existing allocator, writes the PNG beside the preview
	// pages, and they reference it relatively.
	const faviconRecord = readJson<{ png_sha256: string }>(
		join(siteRoot(id), "07-build", "favicon-assignment.json"),
	);
	const previewPng = readFileSync(join(imagesDir(id), "favicon.png"));
	expect(sha256(previewPng)).toBe(faviconRecord.png_sha256);
	const previewDir = join(imagesDir(id), "preview");
	for (const page of sitemapOf(id)) {
		const html = readFileSync(join(previewDir, `${page.slug}.html`), "utf8");
		expect(html).toContain("<!doctype html>");
		expect(html).toContain('rel="icon"');
		expect(html).toContain('src="../favicon.png"');
	}
}

describe("photo gate replies", () => {
	test("skip writes empty photos.json per affected site and exits ok", async () => {
		resetGateArtifacts(["site-1", "site-2", "site-3", "site-4"]);
		restrictAffected(["site-1", "site-2"]);
		const result = await runPhotoGate({ network_id: NETWORK_ID, reply: "skip" });
		expect(result.status).toBe("completed");
		for (const id of ["site-1", "site-2"]) {
			const doc = photosDoc(id);
			expect(doc.entries).toEqual([]);
			expect(doc._content_hashes).toEqual({});
			expect((doc as { _schema_version?: string })._schema_version).toBe("1.0.0");
		}
		expect(existsSync(join(imagesDir("site-3"), "photos.json"))).toBe(false);
	});

	test("done with empty folders writes empty photos.json", async () => {
		resetGateArtifacts(["site-1", "site-2", "site-3", "site-4"]);
		restrictAffected(["site-1", "site-2"]);
		const result = await runPhotoGate({ network_id: NETWORK_ID, reply: "done" });
		expect(result.status).toBe("completed");
		for (const id of ["site-1", "site-2"]) {
			expect(photosDoc(id).entries).toEqual([]);
			expect(photosDoc(id)._content_hashes).toEqual({});
		}
	});
});

// Seeded sitemap draws shift with config changes, so the target slug is
// picked from site-2's built sitemap instead of a recorded slug.
const pickTargetSlug = (): string => {
	for (const page of sitemapOf("site-2")) {
		if (page.url_path === "/" || ["thank_you", "not_found"].includes(page.page_kind)) continue;
		if (listPhotoTargets(siteRoot("site-2"), page.slug).blocks.length > 0) {
			return page.slug;
		}
	}
	throw new Error("no site-2 page exposes a photo block");
};

describe("photo gate placements", () => {

	test("valid canned placements write photos.json entries with _content_hashes after prepare", async () => {
		resetGateArtifacts(["site-1", "site-2", "site-3", "site-4"]);
		restrictAffected(["site-1", "site-2"]);
		const targetSlug = pickTargetSlug();
		const catalog = listPhotoTargets(siteRoot("site-2"), targetSlug);
		expect(catalog.hero).toBe(true);
		expect(catalog.blocks.length).toBeGreaterThan(0);
		const teamDir = join(siteRoot("site-2"), "06-images", "pages", targetSlug);
		mkdirSync(teamDir, { recursive: true });
		writeFileSync(join(teamDir, "team.webp"), webpVp8Bytes(800, 600));
		writeFileSync(join(teamDir, "crew.jpg"), jpegBytes(1024, 768));
		const result = await runPhotoGate({
			network_id: NETWORK_ID,
			reply: "done",
			placements: [
				{
					site_id: "site-2",
					entries: [
						{
							file: "team.webp",
							page: targetSlug,
							placement: "hero-image",
							target: "hero",
							decorative: false,
							alt: "The founding crew in front of the first shop.",
						},
						{
							file: "crew.jpg",
							page: targetSlug,
							placement: "inline",
							target: "0:after",
							decorative: true,
						},
					],
				},
			],
		});
		expect(result.status).toBe("completed");
		const doc = photosDoc("site-2");
		expect(doc.entries).toHaveLength(2);
		expect(doc.entries[0]).toMatchObject({
			file: "team.webp",
			page: targetSlug,
			placement: "hero-image",
			target: "hero",
			decorative: false,
			alt: "The founding crew in front of the first shop.",
		});
		expect(doc._content_hashes[targetSlug]).toBe(
			bodyHash("site-2", targetSlug),
		);
		expect(photosDoc("site-1").entries).toEqual([]);
		expectPrepared("site-2");
	});

	const invalidCases: Array<{
		name: string;
		entry: Record<string, unknown>;
		code: string;
		dropFile: boolean;
	}> = [
		{
			name: "unresolved target",
			entry: {
				file: "x.jpg",
				placement: "section-background",
				target: "no-such-section",
				decorative: false,
				alt: "A photo.",
			},
			code: "PHOTO_TARGET_UNRESOLVED",
			dropFile: true,
		},
		{
			name: "missing file",
			entry: {
				file: "absent.jpg",
				placement: "hero-image",
				target: "hero",
				decorative: false,
				alt: "A photo.",
			},
			code: "PHOTO_ENTRY_INVALID",
			dropFile: false,
		},
		{
			name: "bad entry (unsupported format)",
			entry: {
				file: "x.png",
				placement: "hero-image",
				target: "hero",
				decorative: false,
				alt: "A photo.",
			},
			code: "PHOTO_ENTRY_INVALID",
			dropFile: true,
		},
	];
	for (const invalid of invalidCases) {
		test(`halts ${invalid.code} naming site, page and file: ${invalid.name}`, async () => {
			resetGateArtifacts(["site-1", "site-2", "site-3", "site-4"]);
			restrictAffected(["site-1", "site-2"]);
			const targetSlug = pickTargetSlug();
			const entry = { ...invalid.entry, page: targetSlug };
			const file = entry.file as string;
			if (invalid.dropFile) {
				const dropDir = join(siteRoot("site-2"), "06-images", "pages", targetSlug);
				mkdirSync(dropDir, { recursive: true });
				writeFileSync(join(dropDir, file), jpegBytes(800, 600));
			}
			const halt = await haltOf(
				runPhotoGate({
					network_id: NETWORK_ID,
					reply: "done",
					placements: [{ site_id: "site-2", entries: [entry as never] }],
				}),
			);
			expect(halt.code).toBe(invalid.code);
			expect(halt.message).toContain("site-2");
			expect(halt.message).toContain("/" + targetSlug);
			expect(halt.message).toContain(file);
			// prepare ran before the placement input was consumed (criterion 5)
			expect(existsSync(join(imagesDir("site-2"), "preview", "home.html"))).toBe(
				true,
			);
		});
	}
});


// ---------- network-assignment-prepass criteria ----------

const OLD_VERSION = "1.7.0";
const ALL4 = ["site-1", "site-2", "site-3", "site-4"];
const ALL5 = [...ALL4, "site-5"];

const assignmentOf = (id: string): Record<string, unknown> =>
	readJson<Record<string, unknown>>(variantAssignmentPath(siteRoot(id)));
const mainPair = (file: Record<string, unknown>): string => {
	const slots = file.slots as Record<string, string>;
	return slots.hero + "|" + slots.columns;
};
const chromePair = (file: Record<string, unknown>): string => {
	const slots = file.slots as Record<string, string>;
	return slots.header_nav + "|" + slots.footer;
};
const assignmentFile = (id: string, source: string, slots: Record<string, string>, version = FROZEN_PIN): void => {
	// Files at the current (pooled) renderer use the 1.1.0 record with a
	// mode-eligible profile; older-renderer files keep the 1.0.0 shape.
	let profile: string | undefined;
	if (version === FROZEN_PIN) {
		const mode = siteThemeMode(siteRoot(id));
		const eligible = loadProfilePool(FROZEN_PIN).filter((p) => profileSupportsMode(p, mode));
		if (eligible.length === 0) throw new Error(`fixture: no pool profile supports ${id}'s theme mode`);
		// Distinct profile per site digit keeps profile-pair duplicates out of
		// fixtures that exercise the pair dimensions.
		const digit = id.charCodeAt(5) ?? 0;
		profile = (eligible[digit % eligible.length] as { id: string }).id;
	}
	writeJson(variantAssignmentPath(siteRoot(id)), {
		_schema_version: version === FROZEN_PIN ? "1.1.0" : "1.0.0",
		site_id: id,
		renderer_version: version,
		source,
		slots,
		...(profile === undefined ? {} : { profile }),
	});
};
// one-build-freshness-rule: resolved site_url (ledger name, then
// preferred_name) plus real input hashes so the held-site freshness read
// stays clean.
const resolvedSiteUrl = (id: string): string => {
	const ledger = existsSync(join(ctx.controlRoot, "ledger.json"))
		? readJson<{ sites?: Array<{ site_id: string; domain?: { name?: string } | null }> }>(join(ctx.controlRoot, "ledger.json"))
		: { sites: [] };
	const config = readJson<{ sites?: Array<{ site_id: string; domain?: { preferred_name?: string } | null }> }>(
		join(ctx.controlRoot, "satellite-network-config.json"),
	);
	const name = (ledger.sites ?? []).find((site) => site.site_id === id)?.domain?.name
		?? (config.sites ?? []).find((site) => site.site_id === id)?.domain?.preferred_name
		?? id + ".fixture.test";
	return "https://" + name;
};

const buildRecordFor = (id: string, version: string): void =>
	writeJson(join(siteRoot(id), "07-build", "build-record.json"), {
		_schema_version: "1.0.0",
		site_id: id,
		renderer_version: version,
		site_url: resolvedSiteUrl(id),
		dist_tree_hash: sha256(id + "-dist"),
		input_hashes: currentBuildInputHashesSync(siteRoot(id)),
	});

/** Deterministic slots from the shipped module table, never hand-copied ids. */
const slotPick = (version = FROZEN_PIN): Record<string, string> => {
	const table = loadVariantModuleTable(version);
	return {
		header_nav: table.header_nav[0] as string,
		hero: table.hero[0] as string,
		hierarchy: table.hierarchy[0] as string,
		columns: table.columns[0] as string,
		footer: table.footer[0] as string,
	};
};

/**
 * Clone a built fixture site as a new config site. Copies the artifact tree,
 * patches every embedded site id, the sitemap seed and persona identity so the
 * clone reads as its own site. Used to grow the fixture to 5 sites.
 */
function cloneSite(srcId: string, dstId: string): void {
	const configPath = join(ctx.controlRoot, "satellite-network-config.json");
	const config = readJson<{
		sites: Array<Record<string, unknown>>;
		strategy: { site_type_distribution: Record<string, number> };
	}>(configPath);
	const template = config.sites.find((site) => site.site_id === srcId);
	if (template === undefined) throw new Error("no config site " + srcId);
	const entry = JSON.parse(JSON.stringify(template)) as Record<string, unknown>;
	entry.site_id = dstId;
	entry.site_type = "info_or_blog";
	delete entry.entity_intake;
	(entry.domain as Record<string, unknown>).preferred_name = `${dstId.replaceAll("-", "")}.fixture.test`;
	config.sites.push(entry);
	config.strategy.site_type_distribution.info_or_blog =
		(config.strategy.site_type_distribution.info_or_blog ?? 0) + 1;
	writeJson(configPath, config);
	copyTree(siteRoot(srcId), siteRoot(dstId));
	for (const rel of walk(siteRoot(dstId))) {
		const filePath = join(siteRoot(dstId), rel);
		if (!filePath.endsWith(".json")) continue;
		const doc = readJson<Record<string, unknown>>(filePath);
		if (doc.site_id === srcId) {
			doc.site_id = dstId;
			writeJson(filePath, doc);
		}
	}
	const sitemapPath = join(siteRoot(dstId), "03-ia", "sitemap.json");
	const sitemap = readJson<Record<string, unknown>>(sitemapPath);
	sitemap.seed = sha256(dstId).slice(0, 16);
	writeJson(sitemapPath, sitemap);
	const personaPath = join(siteRoot(dstId), "01-persona", "persona.json");
	const persona = readJson<Record<string, unknown>>(personaPath);
	persona.persona_id = sha256(dstId).slice(0, 16);
	if (typeof persona.business_name === "string") persona.business_name = persona.business_name + " West";
	writeJson(personaPath, persona);
	varyCloneText(srcId, dstId);
}

// The clone is a second compared site, so any text it keeps verbatim —
// writer prose AND plan-owned titles, display titles and anchors, since a
// plan entry still pairs a carrier on the other site — would repeat its
// source under the network-text gate. Retoken site-keyed canned copy,
// prefix the clone token to every compared text string, and mark every
// prose sentence including anchor text; link targets stay byte-identical
// and client-link anchors keep their recorded text so the body-binding
// sentinel still matches. Bodies and evidence are resynthesized from the
// varied pages, and recorded photo body hashes re-stamp.
function varyCloneText(srcId: string, dstId: string): void {
	const cloneRoot = siteRoot(dstId);
	const mark = (text: string): string => "west " + text;
	const varyProse = (text: string): string =>
		text
			.split(/(\[[^\]]*\]\([^)]*\))/g)
			.map((part) => {
				const linkMatch = /^\[([^\]]*)\]\(([^)]*)\)$/.exec(part);
				if (linkMatch !== null) {
					return `[${mark(linkMatch[1] as string)}](${linkMatch[2] as string})`;
				}
				return part.replace(/(^|(?<=[.!?]\s))(?=\S)/gm, "west ");
			})
			.join("");
	const TEXT_KEY = /^(display_title|provider_name|title|anchor_text|headline|heading|body|text|alt|label|return_link|menu_label|footer_line|niche|working_title|business_name|meta_description|sentence|claim|quote|name|line|description)$/;
	const varyJsonStrings = (value: unknown, key?: string): unknown => {
		if (typeof value === "string") {
			// Capitalized mark: business_name's schema demands an uppercase start.
			return key !== undefined && TEXT_KEY.test(key) && !value.startsWith("West ")
				? "West " + value
				: value;
		}
		if (Array.isArray(value)) return value.map((entry) => varyJsonStrings(entry));
		if (typeof value === "object" && value !== null) {
			return Object.fromEntries(
				Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, varyJsonStrings(v, k)]),
			);
		}
		return value;
	};
	// Verbatim recordings stay: dilutor titles and refusal/audit records
	// describe outside reality, and briefs only feed mark exemptions.
	const SKIP_JSON = new Set([
		"04-content/dilutors.json",
		"04-content/refusals.json",
		"04-content/recording-meta.json",
	]);
	for (const rel of walk(cloneRoot)) {
		const filePath = join(cloneRoot, rel);
		if (
			rel.startsWith("07-build/") || rel.startsWith("08-")
			|| rel.startsWith("04-content/briefs/") || rel.startsWith("04-content/bodies/")
			|| SKIP_JSON.has(rel)
		) continue;
		if (filePath.endsWith(".md")) {
			const raw = readFileSync(filePath, "utf8").replaceAll(srcId, dstId);
			const fence = raw.indexOf("\n---\n");
			const frontmatter = fence === -1 ? raw : raw.slice(0, fence + 5);
			const body = fence === -1 ? "" : raw.slice(fence + 5);
			const variedFm = frontmatter.replace(
				/^((?:meta_)?description|title):(\s*)(\S.*)$/gm,
				(_match, key: string, space: string, value: string) =>
					/^["']/.test(value)
						? key + ":" + space + value.slice(0, 1) + "west " + value.slice(1)
						: key + ":" + space + "west " + value,
			);
			writeFileSync(filePath, variedFm + varyProse(body));
		} else if (filePath.endsWith(".json")) {
			writeJson(
				filePath,
				varyJsonStrings(JSON.parse(readFileSync(filePath, "utf8").replaceAll(srcId, dstId))),
			);
		}
	}
	// Site-package literal text (chrome/template sentences, stylesheet copy)
	// is design-lane writer text: mark sentences in every declared file.
	const packageDir = join(cloneRoot, "05-design-system", "site-design");
	if (existsSync(packageDir)) {
		for (const rel of walk(packageDir)) {
			const filePath = join(packageDir, rel);
			if (!/\.(html|css|svg)$/.test(filePath)) continue;
			writeFileSync(
				filePath,
				varyProse(readFileSync(filePath, "utf8").replaceAll(srcId, dstId)),
			);
		}
	}
	synthesizeBodyBindings(ctx, [dstId]);
	const photosPath = join(cloneRoot, "06-images", "photos.json");
	if (existsSync(photosPath)) {
		const photos = readJson<{ _content_hashes?: Record<string, string> }>(photosPath);
		if (photos._content_hashes !== undefined) {
			const bodiesDir = join(cloneRoot, "04-content", "bodies");
			for (const slug of Object.keys(photos._content_hashes)) {
				const bodyPath = join(bodiesDir, slug + ".body.md");
				photos._content_hashes[slug] = existsSync(bodyPath)
					? sha256(readFileSync(bodyPath, "utf8"))
					: "";
			}
			writeJson(photosPath, photos);
		}
	}
}

describe("network pre-pass through the photo gate", () => {
	test("criterion 1: fresh 5-site network spreads pairs, prepare writes no assignment, files equal renderSites output, rerun stable", async () => {
		resetGateArtifacts(ALL5);
		restrictAffected(ALL5);
		cloneSite("site-3", "site-5");
		// The comparison root is the network exactly as the gate sees it.
		const rootB = mkdtempSync(join(tmpdir(), "prepass-eq-"));
		try {
			copyTree(join(ctx.runRoot, "seo"), join(rootB, "seo"));
			mkdirSync(join(rootB, ".spec"), { recursive: true });
			copyTree(join(ctx.runRoot, ".spec"), join(rootB, ".spec"));
			const gate = await runPhotoGate({ network_id: NETWORK_ID, reply: "skip" });
			expect(gate.status).toBe("completed");
			const filesA = new Map<string, string>();
			const pairs = new Set<string>();
			const chromePairs = new Set<string>();
			for (const id of ALL5) {
				expect(existsSync(variantAssignmentPath(siteRoot(id))), id).toBe(true);
				const file = assignmentOf(id);
				expect(file.renderer_version).toBe(FROZEN_PIN);
				expect(file.source).toBe("seed");
				pairs.add(mainPair(file));
				chromePairs.add(chromePair(file));
				filesA.set(id, readFileSync(variantAssignmentPath(siteRoot(id)), "utf8"));
			}
			expect(pairs.size).toBe(5);
			expect(chromePairs.size).toBe(5);
			// The bundle prepare found the pre-written file: no assignment in written.
			for (const id of ALL5) {
				expect(gate.written).not.toContain(`${id}/07-build/variant-assignment.json`);
			}
			// renderSites on the untouched clone produces byte-identical files.
			const ctxB = makeRunRoot(rootB);
			linkOrSandboxClaude(ctxB, REPO, null);
			activateRunRoot(ctxB);
			for (const id of ALL5) {
				writeJson(join(siteRootOf(ctxB, id), "06-images", "photos.json"), {
					_schema_version: "1.0.0", entries: [], _content_hashes: {},
				});
			}
			const summary = await renderSites(NETWORK_ID, undefined, { dev_source: true });
			expect(summary.sites.length).toBe(5);
			for (const id of ALL5) {
				expect(
					readFileSync(variantAssignmentPath(siteRootOf(ctxB, id)), "utf8"),
					id,
				).toBe(filesA.get(id));
			}
			activateRunRoot(ctx);
			// A second identical gate run changes no assignment file.
			const second = await runPhotoGate({ network_id: NETWORK_ID, reply: "skip" });
			for (const id of ALL5) {
				expect(second.written).not.toContain(`${id}/07-build/variant-assignment.json`);
			}
			for (const id of ALL5) {
				expect(readFileSync(variantAssignmentPath(siteRoot(id)), "utf8")).toBe(filesA.get(id));
			}
		} finally {
			process.chdir(REPO);
			rmSync(rootB, { recursive: true, force: true });
		}
	}, 300_000);

	test("criterion 2: duplicate unbuilt seeds re-spread, protected holders keep and win, protected pairs halt", async () => {
		resetGateArtifacts(ALL5);
		restrictAffected(["site-1", "site-2"]);
		const slots = slotPick();
		// Unprotected-only tie: site-1 (seed) vs site-2 (seed) — lowest id keeps.
		// Pinned sites are built, so releasable seeds ride renderer_upgrade: the
		// listed built seed target releases like an unbuilt seed.
		assignmentFile("site-1", "seed", slots);
		assignmentFile("site-2", "seed", slots);
		const keeperBefore = readFileSync(variantAssignmentPath(siteRoot("site-1")), "utf8");
		const releaseUpgrade = { to_version: FROZEN_PIN, site_ids: ["site-1", "site-2"] };
		const gate = await runPhotoGate({ network_id: NETWORK_ID, reply: "skip", renderer_upgrade: releaseUpgrade });
		expect(gate.status).toBe("completed");
		expect(readFileSync(variantAssignmentPath(siteRoot("site-1")), "utf8")).toBe(keeperBefore);
		const released = assignmentOf("site-2");
		expect(released.source).toBe("seed");
		expect(mainPair(released)).not.toBe(mainPair(assignmentOf("site-1")));
		// A protected holder of the same pair wins: every unprotected holder
		// releases, the review file stays byte-identical.
		assignmentFile("site-4", "review", slots);
		const protectedBefore = readFileSync(variantAssignmentPath(siteRoot("site-4")), "utf8");
		const second = await runPhotoGate({ network_id: NETWORK_ID, reply: "skip", renderer_upgrade: releaseUpgrade });
		expect(second.status).toBe("completed");
		expect(readFileSync(variantAssignmentPath(siteRoot("site-4")), "utf8")).toBe(protectedBefore);
		const taken = new Set([mainPair(assignmentOf("site-4"))]);
		for (const id of ["site-1", "site-2"]) {
			const out = assignmentOf(id);
			expect(out.source).toBe("seed");
			expect(taken.has(mainPair(out)), id).toBe(false);
			taken.add(mainPair(out));
		}
		// Protected pair halt: two review/built files sharing a pair name both, write nothing.
		resetGateArtifacts(ALL5);
		restrictAffected(["site-1", "site-2"]);
		assignmentFile("site-3", "review", slots);
		assignmentFile("site-4", "fixture", slots);
		const s3Before = readFileSync(variantAssignmentPath(siteRoot("site-3")), "utf8");
		const halt = await haltOf(runPhotoGate({ network_id: NETWORK_ID, reply: "skip" }));
		expect(halt.code).toBe("VARIANT_ASSIGNMENT_INVALID");
		expect(halt.message).toContain("site-3");
		expect(halt.message).toContain("site-4");
		expect(readFileSync(variantAssignmentPath(siteRoot("site-3")), "utf8")).toBe(s3Before);
		expect(existsSync(variantAssignmentPath(siteRoot("site-1")))).toBe(false);
		expect(existsSync(variantAssignmentPath(siteRoot("site-2")))).toBe(false);
	}, 300_000);

	test("criterion 4: built site with migrated file completes with upgrade; without upgrade halts VARIANT_ASSIGNMENT_INVALID", async () => {
		resetGateArtifacts(ALL5);
		restrictAffected(["site-2"]);
		// The failed-upgrade state: file already names the upgrade target while
		// the build record still names the old renderer.
		buildRecordFor("site-2", OLD_VERSION);
		// The upgrade stays inside the pooled lane: a built site migrates to the
		// newest frozen renderer (the package floor is package-only).
		assignmentFile("site-2", "seed", slotPick(), FROZEN_PIN);
		const gate = await runPhotoGate({
			network_id: NETWORK_ID,
			reply: "done",
			renderer_upgrade: { to_version: FROZEN_PIN, site_ids: ["site-2"] },
		});
		expect(gate.status).toBe("completed");
		expect(assignmentOf("site-2").renderer_version).toBe(FROZEN_PIN);
		// The same state without --upgrade is today's halt.
		resetGateArtifacts(ALL5);
		restrictAffected(["site-2"]);
		buildRecordFor("site-2", OLD_VERSION);
		assignmentFile("site-2", "seed", slotPick(), FROZEN_PIN);
		const halt = await haltOf(runPhotoGate({ network_id: NETWORK_ID, reply: "done" }));
		expect(halt.code).toBe("VARIANT_ASSIGNMENT_INVALID");
	}, 300_000);

	test("criterion 5 gate leg: a new site never draws the upgraded site's migrated pair", async () => {
		resetGateArtifacts(ALL5);
		restrictAffected(["site-3", "site-4"]);
		// Plant site-3's file on the pair site-4 draws when site-3 occupies
		// nothing on the resolved version. That file parses strictly on its
		// own renderer, so the planted pair must exist on both the old and
		// destination tables; the destination pool grew new modules, so
		// steering files on non-target peers occupy the current-only pairs
		// ahead of the first pair both tables share and aim the draw there.
		const table = loadVariantModuleTable(FROZEN_PIN);
		const oldTable = loadVariantModuleTable(OLD_VERSION);
		const mainPairs = table.hero.flatMap((hero: string) => table.columns.map((columns: string) => hero + "|" + columns));
		const chromePairs = table.header_nav.flatMap((nav: string) => table.footer.map((footer: string) => nav + "|" + footer));
		const mainDraw = assignNetworkPairs(
			["site-4"], NETWORK_ID + "|" + FROZEN_PIN,
			table.hero, table.columns, new Set(), "hero x columns",
		).get("site-4") as { first: string; second: string };
		const chromeDraw = assignNetworkPairs(
			["site-4"], NETWORK_ID + "|" + FROZEN_PIN + "|chrome",
			table.header_nav, table.footer, new Set(), "header_nav x footer",
		).get("site-4") as { first: string; second: string };
		const onBoth = (pairs: string[], oldFirst: readonly string[], oldSecond: readonly string[]) => (pair: string): boolean => {
			const [first, second] = pair.split("|") as [string, string];
			return oldFirst.includes(first) && oldSecond.includes(second);
		};
		const targetMain = mainDraw.first + "|" + mainDraw.second;
		const steerFrom = (pairs: string[], start: string, onBothVersions: (pair: string) => boolean): string[] => {
			const startIndex = pairs.indexOf(start);
			const steering: string[] = [];
			for (let step = 0; step < pairs.length; step += 1) {
				const pair = pairs[(startIndex + step) % pairs.length] as string;
				if (onBothVersions(pair)) return steering;
				steering.push(pair);
			}
			throw new Error("no pair on both tables after " + start);
		};
		const steerChrome = steerFrom(chromePairs, chromeDraw.first + "|" + chromeDraw.second, onBoth(chromePairs, oldTable.header_nav, oldTable.footer));
		const steerMain = steerFrom(mainPairs, targetMain, onBoth(mainPairs, oldTable.hero, oldTable.columns));
		const plantedMain = onBoth(mainPairs, oldTable.hero, oldTable.columns)(targetMain)
			? targetMain
			: ((): string => {
				const idx = (mainPairs.indexOf(targetMain) + steerMain.length) % mainPairs.length;
				return mainPairs[idx] as string;
			})();
		const chromeIdx = (chromePairs.indexOf(chromeDraw.first + "|" + chromeDraw.second) + steerChrome.length) % chromePairs.length;
		const plantedChrome = chromePairs[chromeIdx] as string;
		const steeringSites = ["site-1", "site-2", "site-5", "site-6", "site-7", "site-8"].slice(
			0,
			Math.max(steerMain.length, steerChrome.length),
		);
		if (steeringSites.length < Math.max(steerMain.length, steerChrome.length)) {
			throw new Error("not enough non-target sites to steer the draw");
		}
		const configPath = join(ctx.controlRoot, "satellite-network-config.json");
		const configBefore = readFileSync(configPath, "utf8");
		try {
			const config = readJson<{ sites: Array<Record<string, unknown>> }>(configPath);
			for (const id of ["site-6", "site-7", "site-8"]) {
				if (steeringSites.includes(id) && !config.sites.some((site) => site.site_id === id)) {
					const entry = JSON.parse(
						JSON.stringify(config.sites.find((site) => site.site_id === "site-3")),
					) as Record<string, unknown>;
					entry.site_id = id;
					entry.site_type = "info_or_blog";
					delete entry.entity_intake;
					(entry.domain as Record<string, unknown>).preferred_name = `${id.replaceAll("-", "")}.fixture.test`;
					config.sites.push(entry);
				}
			}
			writeJson(configPath, config);
			for (const [index, id] of steeringSites.entries()) {
				// Spare steering sites (steerMain longer than steerChrome) must NOT
				// hold plantedChrome — a second holder releases site-3's migrated pair
				// and it redraws. Give them the pair after planted instead.
				const chromeFor = steerChrome[index] ?? chromePairs[(chromeIdx + 1) % chromePairs.length];
				const [nav, footer] = chromeFor.split("|") as [string, string];
				// Same rule on the main dimension: a fixed fallback pair can equal
				// plantedMain on another renderer's rotation — use the pair after
				// planted so spare sites never sit on site-3's pair either.
				const mainFor = steerMain[index] ?? mainPairs[(mainPairs.indexOf(plantedMain) + 1) % mainPairs.length];
				const [hero, columns] = mainFor.split("|") as [string, string];
				assignmentFile(id, "seed", {
					header_nav: nav,
					hero,
					hierarchy: "standard",
					columns,
					footer,
				});
			}
			buildRecordFor("site-3", OLD_VERSION);
			const [pNav, pFooter] = plantedChrome.split("|") as [string, string];
			const [pHero, pColumns] = plantedMain.split("|") as [string, string];
			assignmentFile("site-3", "seed", {
				header_nav: pNav,
				hero: pHero,
				hierarchy: "standard",
				columns: pColumns,
				footer: pFooter,
			}, OLD_VERSION);
			const gate = await runPhotoGate({
				network_id: NETWORK_ID,
				reply: "skip",
				renderer_upgrade: { to_version: FROZEN_PIN, site_ids: ["site-3"] },
			});
			expect(gate.status).toBe("completed");
			const migrated = assignmentOf("site-3");
			expect(migrated.renderer_version).toBe(FROZEN_PIN);
			expect(mainPair(migrated)).toBe(plantedMain);
			expect(chromePair(migrated)).toBe(plantedChrome);
			const drawn = assignmentOf("site-4");
			expect(mainPair(drawn)).not.toBe(mainPair(migrated));
			expect(chromePair(drawn)).not.toBe(chromePair(migrated));
		} finally {
			writeFileSync(configPath, configBefore);
		}
	}, 300_000);

	test("criterion 6: done reply omitting a placed site halts PHOTO_PLACEMENT_INVALID naming it and writes nothing", async () => {
		resetGateArtifacts(ALL5);
		restrictAffected(["site-1", "site-2"]);
		const targetSlug = ((): string => {
			for (const page of sitemapOf("site-1")) {
				if (page.url_path === "/" || ["thank_you", "not_found"].includes(page.page_kind)) continue;
				if (listPhotoTargets(siteRoot("site-1"), page.slug).blocks.length > 0) return page.slug;
			}
			throw new Error("no site-1 page exposes a photo block");
		})();
		const dropDir = join(siteRoot("site-1"), "06-images", "pages", targetSlug);
		mkdirSync(dropDir, { recursive: true });
		writeFileSync(join(dropDir, "hero.webp"), webpVp8Bytes(800, 600));
		const first = await runPhotoGate({
			network_id: NETWORK_ID,
			reply: "done",
			placements: [
				{
					site_id: "site-1",
					entries: [
						{
							file: "hero.webp",
							page: targetSlug,
							placement: "hero-image",
							target: "hero",
							decorative: false,
							alt: "Crew at the first shop.",
						},
					],
				},
			],
		});
		expect(first.status).toBe("completed");
		expect(photosDoc("site-1").entries).toHaveLength(1);
		// Rerun done with placements for site-2 only: site-1's doc must survive.
		const s1Before = readFileSync(join(imagesDir("site-1"), "photos.json"), "utf8");
		const s2Before = existsSync(join(imagesDir("site-2"), "photos.json"))
			? readFileSync(join(imagesDir("site-2"), "photos.json"), "utf8")
			: null;
		const halt = await haltOf(
			runPhotoGate({
				network_id: NETWORK_ID,
				reply: "done",
				placements: [{ site_id: "site-2", entries: [] }],
			}),
		);
		expect(halt.code).toBe("PHOTO_PLACEMENT_INVALID");
		expect(halt.message).toContain("site-1");
		expect(readFileSync(join(imagesDir("site-1"), "photos.json"), "utf8")).toBe(s1Before);
		const s2After = existsSync(join(imagesDir("site-2"), "photos.json"))
			? readFileSync(join(imagesDir("site-2"), "photos.json"), "utf8")
			: null;
		expect(s2After).toBe(s2Before);
	}, 300_000);
});

// ---------- keep reply guard (satellite-photo-keep-guard) ----------

// keep re-validates a site's existing photos.json entries and re-records
// _content_hashes from current page bodies only for pages whose placements
// are non-inline: an inline placement anchors a photo to a body block, so a
// changed or unrecorded body makes that anchor unverifiable and keep halts
// PHOTO_BODY_CHANGED before any photos.json write, naming the site, page and
// the --reply done --placements route. Re-placing through done is the
// confirmation path for a changed inline-placed body.
describe("photo gate keep reply", () => {
	const inlinePlacementsFor = (slug: string) => [
		{
			site_id: "site-2",
			entries: [
				{
					file: "team.webp",
					page: slug,
					placement: "hero-image",
					target: "hero",
					decorative: false,
					alt: "The founding crew in front of the first shop.",
				},
				{
					file: "crew.jpg",
					page: slug,
					placement: "inline",
					target: "0:after",
					decorative: true,
				},
			],
		},
	];

	// Pinned seed sites are built; releasable seeds ride renderer_upgrade so
	// keep's PHOTO_BODY_CHANGED re-check reaches site-2.
	const RELEASE_SEED = { to_version: FROZEN_PIN, site_ids: ["site-2"] };
	const keepGate = () =>
		runPhotoGate({ network_id: NETWORK_ID, reply: "keep", renderer_upgrade: RELEASE_SEED });

	const photosFile = (id: string): string | null => {
		const path = join(imagesDir(id), "photos.json");
		return existsSync(path) ? readFileSync(path, "utf8") : null;
	};

	// Runs done with hero + inline placements on site-2 and returns the placed
	// slug; the recorded hash matches the body at placement time.
	async function placeInline(): Promise<string> {
		resetGateArtifacts(ALL4);
		restrictAffected(["site-2"]);
		const slug = pickTargetSlug();
		const dropDir = join(imagesDir("site-2"), "pages", slug);
		mkdirSync(dropDir, { recursive: true });
		writeFileSync(join(dropDir, "team.webp"), webpVp8Bytes(800, 600));
		writeFileSync(join(dropDir, "crew.jpg"), jpegBytes(1024, 768));
		const done = await runPhotoGate({
			network_id: NETWORK_ID,
			reply: "done",
			placements: inlinePlacementsFor(slug),
			renderer_upgrade: RELEASE_SEED,
		});
		expect(done.status).toBe("completed");
		expect(photosDoc("site-2")._content_hashes[slug]).toBe(bodyHash("site-2", slug));
		return slug;
	}

	// Appends one body sentence to the placed page so the recorded
	// _content_hashes entry is stale.
	function editBody(slug: string): void {
		const pagesDir = join(siteRoot("site-2"), "04-content", "pages");
		for (const file of readdirSync(pagesDir)) {
			const raw = readFileSync(join(pagesDir, file), "utf8");
			if (raw.includes(`slug: ${slug}`)) {
				writeFileSync(join(pagesDir, file), raw + "\nRework appended sentence.\n");
			}
		}
	}

	test("keep halts PHOTO_BODY_CHANGED naming site, page and the done --placements route, leaves every photos.json byte-identical, and done --placements records the current hash", async () => {
		const slug = await placeInline();
		editBody(slug);
		const before = new Map(ALL4.map((id) => [id, photosFile(id)]));
		const halt = await haltOf(keepGate());
		expect(halt.code).toBe("PHOTO_BODY_CHANGED");
		expect(halt.message).toContain("site-2");
		expect(halt.message).toContain("/" + slug);
		expect(halt.message).toContain("--reply done --placements");
		for (const id of ALL4) {
			expect(photosFile(id), id).toBe(before.get(id));
		}
		const done = await runPhotoGate({
			network_id: NETWORK_ID,
			reply: "done",
			placements: inlinePlacementsFor(slug),
		});
		expect(done.status).toBe("completed");
		expect(photosDoc("site-2")._content_hashes[slug]).toBe(bodyHash("site-2", slug));
	}, 300_000);

	test("keep halts PHOTO_BODY_CHANGED naming site and page when an inline placement has no recorded _content_hashes entry", async () => {
		const slug = await placeInline();
		const doc = photosDoc("site-2");
		delete doc._content_hashes[slug];
		writeJson(join(imagesDir("site-2"), "photos.json"), doc);
		const halt = await haltOf(keepGate());
		expect(halt.code).toBe("PHOTO_BODY_CHANGED");
		expect(halt.message).toContain("site-2");
		expect(halt.message).toContain("/" + slug);
		expect(halt.message).toContain("--reply done --placements");
	});

	test("keep on unchanged inline placements completes and writes the same photos.json doc", async () => {
		const slug = await placeInline();
		const before = photosFile("site-2");
		const keep = await keepGate();
		expect(keep.status).toBe("completed");
		expect(photosFile("site-2")).toBe(before);
		expect(photosDoc("site-2")._content_hashes[slug]).toBe(bodyHash("site-2", slug));
	}, 300_000);

	test("keep with only non-inline placements on a changed body re-records _content_hashes", async () => {
		resetGateArtifacts(ALL4);
		restrictAffected(["site-2"]);
		const slug = pickTargetSlug();
		const catalog = listPhotoTargets(siteRoot("site-2"), slug);
		const dropDir = join(imagesDir("site-2"), "pages", slug);
		mkdirSync(dropDir, { recursive: true });
		writeFileSync(join(dropDir, "team.webp"), webpVp8Bytes(800, 600));
		const entries: PhotoEntry[] = [
			{
				file: "team.webp",
				page: slug,
				placement: "hero-image",
				target: "hero",
				decorative: false,
				alt: "The founding crew in front of the first shop.",
			},
		];
		// A data-section target joins the hero when the page exposes one, so
		// both non-inline shapes ride the re-record leg.
		const section = catalog.sections[0];
		if (section !== undefined) {
			writeFileSync(join(dropDir, "texture.webp"), webpVp8Bytes(640, 480));
			entries.push({
				file: "texture.webp",
				page: slug,
				placement: "section-background",
				target: section.id,
				decorative: true,
			});
		}
		const done = await runPhotoGate({
			network_id: NETWORK_ID,
			reply: "done",
			placements: [{ site_id: "site-2", entries }],
		});
		expect(done.status).toBe("completed");
		const recorded = photosDoc("site-2")._content_hashes[slug];
		editBody(slug);
		expect(bodyHash("site-2", slug)).not.toBe(recorded);
		const keep = await keepGate();
		expect(keep.status).toBe("completed");
		expect(photosDoc("site-2")._content_hashes[slug]).toBe(bodyHash("site-2", slug));
	}, 300_000);

	test("the build halts PHOTO_PLACEMENT_STALE after an inline-placed body edit and renders after done --placements records the new hash", async () => {
		const slug = await placeInline();
		editBody(slug);
		// renderSites wraps the per-site halt into RenderNetworkHalt
		// (NETWORK_BUILD_FAILED); the stale-placement text rides its message.
		const failure = await renderSites(NETWORK_ID, ["site-2"], { dev_source: true })
			.then(() => null, (error: unknown) => error as Error);
		expect(failure).not.toBeNull();
		expect((failure as Error).message).toContain("content changed since placement");
		const halt = await haltOf(keepGate());
		expect(halt.code).toBe("PHOTO_BODY_CHANGED");
		expect(halt.message).toContain("/" + slug);
		const done = await runPhotoGate({
			network_id: NETWORK_ID,
			reply: "done",
			placements: inlinePlacementsFor(slug),
		});
		expect(done.status).toBe("completed");
		expect(photosDoc("site-2")._content_hashes[slug]).toBe(bodyHash("site-2", slug));
		const summary = await renderSites(NETWORK_ID, ["site-2"], { dev_source: true });
		expect(summary.sites.length).toBe(1);
	}, 300_000);

	test("keep halts PHOTO_ENTRY_INVALID when a placed photo file is gone", async () => {
		const slug = await placeInline();
		rmSync(join(imagesDir("site-2"), "pages", slug, "team.webp"));
		const halt = await haltOf(keepGate());
		expect(halt.code).toBe("PHOTO_ENTRY_INVALID");
		expect(halt.message).toContain("team.webp");
	}, 300_000);

	test("keep on a site with no photos.json writes the same empty doc as skip", async () => {
		resetGateArtifacts(ALL4);
		restrictAffected(["site-2"]);
		const keep = await keepGate();
		expect(keep.status).toBe("completed");
		const doc = photosDoc("site-2");
		expect(doc.entries).toEqual([]);
		expect(doc._content_hashes).toEqual({});
	}, 300_000);
});

// ---------- pinned-renderer favicon eligibility ----------

describe("photo gate favicon pins", () => {
	test("a recordless site pinned to 1.9.1 gains record and PNG while a 1.6.3 pin gains none (criteria 1, 2)", async () => {
		activateRunRoot(ctx);
		resetGateArtifacts(ALL4);
		restrictAffected(["site-1", "site-2"]);
		buildRecordFor("site-1", "1.9.1");
		buildRecordFor("site-2", "1.6.3");
		const gate = await runPhotoGate({ network_id: NETWORK_ID, reply: "skip" });
		expect(gate.status).toBe("completed");
		// site-1 resolves ≥1.7.0: the gate verifies and commits its favicon
		// and a fresh site's record lands beside it.
		const record = readJson<{ png_sha256: string }>(
			faviconRecordPath(siteRoot("site-1")),
		);
		const previewPng = readFileSync(join(imagesDir("site-1"), "favicon.png"));
		expect(sha256(previewPng)).toBe(record.png_sha256);
		expect(gate.written).toContain("site-1/06-images/favicon.png");
		expect(gate.written).toContain("site-1/07-build/favicon-assignment.json");
		// site-2 resolves below 1.7.0: no fresh allocation, no written record
		// or PNG, while its own prepare output still runs.
		expect(existsSync(faviconRecordPath(siteRoot("site-2")))).toBe(false);
		expect(existsSync(join(imagesDir("site-2"), "favicon.png"))).toBe(false);
		expect(gate.written).not.toContain("site-2/06-images/favicon.png");
		expect(gate.written).not.toContain("site-2/07-build/favicon-assignment.json");
		expect(existsSync(join(imagesDir("site-2"), "preview", "home.html"))).toBe(
			true,
		);
	}, 300_000);

	test("planFavicons reassigns a recorded ≥1.7.0 pin and halts FAVICON_REASSIGN_NOT_TARGET below it (criterion 3)", () => {
		activateRunRoot(ctx);
		resetGateArtifacts(ALL4);
		const mark = markCandidates("S")[0] as string;
		const fakeRecord = { mark_id: mark, letter: "S" };
		const recordAt = (id: string): void =>
			writeJson(faviconRecordPath(siteRoot(id)), fakeRecord);
		const config = readJson<SatelliteNetworkConfig>(
			join(ctx.controlRoot, "satellite-network-config.json"),
		);
		const ledger = readJson<NetworkLedger>(ledgerPath());
		// Recorded site pinned to the floor version is an eligible reassign
		// target: the plan draws a fresh mark outside its held one.
		recordAt("site-1");
		const plan = planFavicons({
			networkId: NETWORK_ID,
			config,
			ledger,
			targets: new Map([["site-1", "1.7.0"]]),
			favicon_reassign: ["site-1"],
		});
		const entry = plan.get("site-1");
		expect(entry).toBeDefined();
		expect(entry?.markId).not.toBe(mark);
		expect(entry?.letter).toBe("S");
		// The same site pinned below the floor still halts.
		const halt = (): string => {
			try {
				planFavicons({
					networkId: NETWORK_ID,
					config,
					ledger,
					targets: new Map([["site-1", "1.6.3"]]),
					favicon_reassign: ["site-1"],
				});
			} catch (error) {
				expect(error).toBeInstanceOf(RenderNetworkHalt);
				return (error as RenderNetworkHalt).code;
			}
			throw new Error("expected FAVICON_REASSIGN_NOT_TARGET");
		};
		expect(halt()).toBe("FAVICON_REASSIGN_NOT_TARGET");
	});
});

// ---------- package-era gates ----------

// package-era-gates: sites resolving at or above PACKAGE_MIN_RENDERER split
// into package sites (package lane unchanged) and package-less sites
// (folders, request and photos.json only — no prepare, no favicon work).
// The favicon plan excludes package-era sites from the catalog entirely,
// and renderSites validates legacy homepage-design folders only for
// sub-floor sites.

describe("package-era gates", () => {
	/** Drop the pooled pin so the site resolves RENDERER_VERSION (package line). */
	const unpinSite = (id: string): void => {
		rmSync(join(siteRoot(id), "07-build", "build-record.json"), { force: true });
	};

	/**
	 * Set current_state 'archived' on every ledger row not in keep. Configured
	 * sites with no ledger row are live by contract (audit-core heldSiteIds),
	 * so a row-less site gets an archived row cloned from an existing row's
	 * schema shape.
	 */
	const archivePeers = (keep: string[]): void => {
		const ledger = readJson<{ sites: Array<Record<string, unknown>> }>(ledgerPath());
		const config = readJson<{ sites: Array<{ site_id: string; site_type: string }> }>(
			join(ctx.controlRoot, "satellite-network-config.json"),
		);
		const template = ledger.sites[0];
		for (const row of ledger.sites) {
			if (!keep.includes(String(row.site_id))) row.current_state = "archived";
		}
		for (const site of config.sites) {
			if (keep.includes(site.site_id)) continue;
			if (ledger.sites.some((row) => row.site_id === site.site_id)) continue;
			if (template === undefined) throw new Error("no ledger row template");
			const row = JSON.parse(JSON.stringify(template)) as Record<string, unknown>;
			row.site_id = site.site_id;
			row.site_type = site.site_type;
			row.artifact_root = `${String(template.artifact_root).replace(/site-[0-9]+$/, "")}${site.site_id}`;
			row.current_state = "archived";
			delete row.halt_reason;
			ledger.sites.push(row);
		}
		writeJson(ledgerPath(), ledger);
	};

	/** Restore live state on every ledger row (PEG tests archive peers). */
	const restoreLivePeers = (): void => {
		const ledger = readJson<{ sites: Array<Record<string, unknown>> }>(ledgerPath());
		for (const row of ledger.sites) delete row.current_state;
		writeJson(ledgerPath(), ledger);
	};

	/**
	 * Make the ledger writable through updateNetworkLedger for a renderSites
	 * call (success or recorded pre-pass failure both append a phase-log
	 * entry): resetGateArtifacts deletes the schema-required
	 * operator_intents key and restrictAffected leaves an update_cycles
	 * value the 0.3.0 schema variant forbids; the wipe's intent is an empty
	 * intents array and no open cycle, so restore both.
	 */
	const restoreLedgerForRender = (): void => {
		const ledger = readJson<Record<string, unknown>>(ledgerPath());
		ledger.operator_intents = [];
		delete ledger.update_cycles;
		writeJson(ledgerPath(), ledger);
	};

	/**
	 * A page exposing every placement kind: hero (always true), at least one
	 * data-section and at least one content block, picked from the live sitemap.
	 */
	const pickPlacementTargets = (id: string): { slug: string; sectionId: string; inlineTarget: string } => {
		for (const page of sitemapOf(id)) {
			if (["thank_you", "not_found"].includes(page.page_kind) || page.url_path === "/404") continue;
			const catalog = listPhotoTargets(siteRoot(id), page.slug);
			const section = catalog.sections[0];
			const block = catalog.blocks[0];
			if (section !== undefined && block !== undefined) {
				return { slug: page.slug, sectionId: section.id, inlineTarget: `${block.index}:after` };
			}
		}
		throw new Error(`no ${id} page exposes a section and a block`);
	};

	const writeJpegIntoDrop = (id: string, slug: string, name: string): void => {
		const dir = join(siteRoot(id), "06-images", "pages", slug);
		mkdirSync(dir, { recursive: true });
		writeFileSync(join(dir, name), jpegBytes(1024, 768));
	};

	/** Plant a legacy homepage-design dir whose bindings never resolve. */
	const writeLegacyDesign = (id: string): void => {
		const dir = join(siteRoot(id), "05-design-system", "homepage-design");
		mkdirSync(dir, { recursive: true });
		writeJson(join(dir, "manifest.json"), {
			manifest_version: 1,
			direction: "fixture design",
			palette: {},
			fonts: [],
			revision: 1,
			repairs_used: 0,
			acceptance: null,
		});
		writeFileSync(
			join(dir, "home.html"),
			'<h1>{{display.headline}}</h1><div>{{copy.no_such_section}}</div>',
		);
		writeFileSync(join(dir, "home.css"), "h1 { font-family: inherit; }\n");
	};

	const renderHaltOf = async (promise: Promise<unknown>): Promise<{ code: string; message: string }> => {
		try {
			await promise;
		} catch (error) {
			expect(error).toBeInstanceOf(RenderNetworkHalt);
			return { code: (error as RenderNetworkHalt).code, message: (error as Error).message };
		}
		throw new Error("expected render halt");
	};

	// Audit-evidence replication of render-fixture-run's writeToolEvidence:
	// the runner self-executes on import, so the evidence shape is copied.
	const predictedSampleFiles = (root: string, sampleSize: number): string[] => {
		const dist = join(root, "07-build", "dist");
		const sitemap = readJson<{
			pages: Array<{ slug: string; url_path?: string; page_kind?: string }>;
		}>(join(root, "03-ia", "sitemap.json"));
		const entries = (sitemap.pages || [])
			.filter((page) => page.url_path !== undefined)
			.map((page) => {
				const route = page.url_path as string;
				const rel = route === "/" ? "index.html" : `${route.slice(1)}/index.html`;
				return { slug: page.slug, page_kind: page.page_kind ?? page.slug, file_path: join(dist, rel) };
			});
		const byKind = new Map<string, (typeof entries)[number]>();
		for (const entry of entries) {
			if (!byKind.has(entry.page_kind)) byKind.set(entry.page_kind, entry);
		}
		const home = entries.find(
			(entry) => entry.route === "/" || entry.slug === "index" || entry.page_kind === "home",
		);
		const required = [home, ...[...byKind.values()].filter((entry) => entry !== home)]
			.filter((entry): entry is NonNullable<typeof entry> => entry !== undefined);
		const remaining = entries
			.filter((entry) => !required.some((req) => req.file_path === entry.file_path))
			.sort((left, right) => sha256(left.file_path).localeCompare(sha256(right.file_path)));
		return [...required, ...remaining].slice(0, sampleSize).map((entry) => entry.file_path);
	};

	const slugForFile = (dist: string, filePath: string): string => {
		const rel = filePath
			.slice(dist.length + 1)
			.replace(/\\/g, "/")
			.replace(/\/index\.html$/, "")
			.replace(/\.html$/, "");
		return rel === "index" || rel.length === 0 ? "index" : rel;
	};

	const writeToolEvidence = (id: string): void => {
		const root = siteRoot(id);
		const dist = join(root, "07-build", "dist");
		const config = readJson<Record<string, unknown>>(
			join(ctx.controlRoot, "satellite-network-config.json"),
		);
		const sampled = predictedSampleFiles(
			root,
			Number(config.lighthouse_sample_size_per_site ?? 6),
		);
		const tokens = readFileSync(join(root, "05-design-system", "tokens.yaml"), "utf8");
		const themeMode = tokens.match(/^\s*theme_mode:\s*(\w+)/m)?.[1] ?? "light";
		const schemes = themeMode === "both" ? ["light", "dark"] : [themeMode];
		const evidenceDir = join(ctx.runRoot, ".fixture-evidence", id);
		mkdirSync(evidenceDir, { recursive: true });
		writeJson(join(evidenceDir, "lighthouse.json"), {
			pages: sampled.map((file) => ({
				path: slugForFile(dist, file),
				scores: { performance: 96, seo: 98, accessibility: 97, best_practices: 96 },
			})),
		});
		writeJson(join(evidenceDir, "contrast.json"), {
			pages: sampled.flatMap((file) =>
				schemes.map((scheme) => ({
					path: slugForFile(dist, file),
					scheme,
					records: [
						{
							selector: ".text-role-body",
							excerpt: "sample text",
							foreground: "#1F2937",
							fontSizePx: 16,
							fontWeight: 400,
							opacity: 1,
							backgrounds: [
								{ selector: "body", color: "#FAF6EF", image: "none", opacity: 1 },
							],
						},
					],
				})),
			),
		});
		writeJson(join(evidenceDir, "exiftool.json"), []);
	};

	test("criterion 1: a fresh package-era network ends awaiting_reply with folders and request, no preview, and every reply completes", async () => {
		resetGateArtifacts(ALL4);
		restrictAffected(ALL4);
		for (const id of ALL4) unpinSite(id);
		try {
			const ask = await runPhotoGate({ network_id: NETWORK_ID });
			expect(ask.status).toBe("awaiting_reply");
			for (const id of ALL4) {
				const expected = sitemapOf(id)
					.filter(
						(page) =>
							!["thank_you", "not_found"].includes(page.page_kind) &&
							page.url_path !== "/404",
					)
					.map((page) => page.slug);
				expect(readdirSync(pagesDropDir(id)).sort()).toEqual([...expected].sort());
				// Package-less package-era sites get no render outputs.
				expect(existsSync(join(imagesDir(id), "preview"))).toBe(false);
				expect(existsSync(join(imagesDir(id), "favicon.png"))).toBe(false);
				expect(existsSync(variantAssignmentPath(siteRoot(id)))).toBe(false);
				expect(ask.written).not.toContain(`${id}/06-images/favicon.png`);
				expect(ask.written).not.toContain(`${id}/07-build/favicon-assignment.json`);
			}
			// photo-gate-scoped-run criterion 1: the ask shape writes no
			// photo-request.md either.
			expect(existsSync(join(ctx.artifactRoot, "photo-request.md"))).toBe(false);
			const skip = await runPhotoGate({ network_id: NETWORK_ID, reply: "skip" });
			expect(skip.status).toBe("completed");
			for (const id of ALL4) {
				expect(photosDoc(id).entries).toEqual([]);
				expect(photosDoc(id)._content_hashes).toEqual({});
			}
			const placed = pickPlacementTargets("site-1");
			writeJpegIntoDrop("site-1", placed.slug, "hero.jpg");
			writeJpegIntoDrop("site-1", placed.slug, "section.jpg");
			writeJpegIntoDrop("site-1", placed.slug, "inline.jpg");
			const entries: PhotoEntry[] = [
				{
					file: "hero.jpg",
					page: placed.slug,
					placement: "hero-image",
					target: "hero",
					decorative: false,
					alt: "Crew in front of the first shop.",
				},
				{
					file: "section.jpg",
					page: placed.slug,
					placement: "section-background",
					target: placed.sectionId,
					decorative: true,
				},
				{
					file: "inline.jpg",
					page: placed.slug,
					placement: "inline",
					target: placed.inlineTarget,
					decorative: true,
				},
			];
			const done = await runPhotoGate({
				network_id: NETWORK_ID,
				reply: "done",
				placements: [{ site_id: "site-1", entries }],
			});
			expect(done.status).toBe("completed");
			const doc = photosDoc("site-1");
			expect(doc.entries).toHaveLength(3);
			expect(doc._content_hashes[placed.slug]).toBe(bodyHash("site-1", placed.slug));
			const keep = await runPhotoGate({ network_id: NETWORK_ID, reply: "keep" });
			expect(keep.status).toBe("completed");
			expect(photosDoc("site-1")._content_hashes[placed.slug]).toBe(bodyHash("site-1", placed.slug));
		} finally {
			pinSeededSites();
		}
	}, 300_000);

	test("criterion 2: pooled and package-less sites in one gate write per-lane outputs", async () => {
		resetGateArtifacts(ALL4);
		restrictAffected(["site-2", "site-3"]);
		unpinSite("site-3");
		try {
			const gate = await runPhotoGate({
				network_id: NETWORK_ID,
				site_ids: ["site-2", "site-3"],
				reply: "skip",
			});
			expect(gate.status).toBe("completed");
			// Pooled site-2: frozen bundle preview plus catalog favicon outputs.
			expect(existsSync(join(imagesDir("site-2"), "preview", "home.html"))).toBe(true);
			const pooledRecord = readJson<{ source?: string; png_sha256: string }>(
				faviconRecordPath(siteRoot("site-2")),
			);
			expect(pooledRecord.source).toBe("catalog");
			expect(sha256(readFileSync(join(imagesDir("site-2"), "favicon.png")))).toBe(pooledRecord.png_sha256);
			expect(gate.written).toContain("site-2/06-images/favicon.png");
			expect(gate.written).toContain("site-2/07-build/favicon-assignment.json");
			// Package-less site-3: folders and photos.json only.
			// (photo-gate-scoped-run: the package-site leg of this test asserted
			// gate-written package preview and favicon, outputs the leaf removes;
			// deleted as false expectations. The rewind test below covers package
			// sites.)
			expect(existsSync(join(imagesDir("site-3"), "preview"))).toBe(false);
			expect(existsSync(join(imagesDir("site-3"), "favicon.png"))).toBe(false);
			expect(existsSync(faviconRecordPath(siteRoot("site-3")))).toBe(false);
			expect(existsSync(variantAssignmentPath(siteRoot("site-3")))).toBe(false);
			expect(gate.written).not.toContain("site-3/06-images/favicon.png");
			expect(gate.written).not.toContain("site-3/07-build/favicon-assignment.json");
			expect(photosDoc("site-3").entries).toEqual([]);
		} finally {
			pinSeededSites();
		}
	}, 300_000);

	// photo-gate-scoped-run criterion 2: after a rewind the network's sites
	// hold a site-design package, and the gate writes no preview, favicon or
	// package favicon record; placement completes from page markdown and the
	// target catalog.
	test("a scoped gate on a site holding a site package writes no preview, favicon or record, and placement completes", async () => {
		resetGateArtifacts(ALL4);
		const homeDisplayBefore = existsSync(join(siteRoot("site-1"), "04-content", "home-display.json"))
			? readFileSync(join(siteRoot("site-1"), "04-content", "home-display.json"), "utf8")
			: null;
		writeProbePackage("site-1");
		unpinSite("site-1");
		try {
			const placed = pickPlacementTargets("site-1");
			const ask = await runPhotoGate({ network_id: NETWORK_ID, site_ids: ["site-1"] });
			expect(ask.status).toBe("awaiting_reply");
			const expectNoPackageOutputs = (): void => {
				expect(existsSync(join(imagesDir("site-1"), "preview"))).toBe(false);
				expect(existsSync(join(imagesDir("site-1"), "favicon.png"))).toBe(false);
				expect(existsSync(faviconRecordPath(siteRoot("site-1")))).toBe(false);
			};
			expectNoPackageOutputs();
			expect(ask.written).not.toContain("site-1/06-images/favicon.png");
			expect(ask.written).not.toContain("site-1/07-build/favicon-assignment.json");
			expect(ask.written.some((entry) => entry.includes("06-images/preview"))).toBe(false);
			// The scoped ask shape writes no photo-request.md either
			// (photo-gate-scoped-run criterion 1; asserted after the package-output
			// checks so the rewind red shows its own assertions first).
			expect(existsSync(join(ctx.artifactRoot, "photo-request.md"))).toBe(false);
			// Placement completes from page markdown and the target catalog: the
			// drop folder holds the jpeg, the catalog supplies the hero target,
			// and done validates and records it with the body hash.
			writeJpegIntoDrop("site-1", placed.slug, "hero.jpg");
			const done = await runPhotoGate({
				network_id: NETWORK_ID,
				site_ids: ["site-1"],
				reply: "done",
				placements: [
					{
						site_id: "site-1",
						entries: [
							{
								file: "hero.jpg",
								page: placed.slug,
								placement: "hero-image",
								target: "hero",
								decorative: false,
								alt: "Crew in front of the first shop.",
							},
						],
					},
				],
			});
			expect(done.status).toBe("completed");
			const doc = photosDoc("site-1");
			expect(doc.entries).toHaveLength(1);
			expect(doc.entries[0]).toMatchObject({
				file: "hero.jpg",
				page: placed.slug,
				placement: "hero-image",
				target: "hero",
			});
			expect(doc._content_hashes[placed.slug]).toBe(bodyHash("site-1", placed.slug));
			expectNoPackageOutputs();
			expect(done.written).not.toContain("site-1/06-images/favicon.png");
			expect(done.written).not.toContain("site-1/07-build/favicon-assignment.json");
			expect(done.written.some((entry) => entry.includes("06-images/preview"))).toBe(false);
			expect(existsSync(join(ctx.artifactRoot, "photo-request.md"))).toBe(false);
		} finally {
			rmSync(join(siteRoot("site-1"), "05-design-system", "site-design"), { recursive: true, force: true });
			if (homeDisplayBefore === null) {
				rmSync(join(siteRoot("site-1"), "04-content", "home-display.json"), { force: true });
			} else {
				writeFileSync(join(siteRoot("site-1"), "04-content", "home-display.json"), homeDisplayBefore);
			}
			pinSite("site-1");
		}
	}, 300_000);

	// review-B F1 reproduction: a saved package ahead of the build sits on a
	// sub-floor build pin until the pending renderer upgrade lands, and the
	// scoped repair detour runs the gate without --upgrade. The gate writes
	// no prepare outputs for a designed site whatever its pin.
	test("a scoped gate on a package-carrying site pinned below the floor writes no preview, favicon or tokens write", async () => {
		resetGateArtifacts(ALL4);
		const homeDisplayBefore = existsSync(join(siteRoot("site-1"), "04-content", "home-display.json"))
			? readFileSync(join(siteRoot("site-1"), "04-content", "home-display.json"), "utf8")
			: null;
		writeProbePackage("site-1");
		// The seeded pin stays: site-1 keeps FROZEN_PIN below the package floor,
		// the state a saved package holds while its upgrade is pending.
		try {
			const tokensBefore = existsSync(join(siteRoot("site-1"), "05-design-system", "tokens.yaml"))
				? readFileSync(join(siteRoot("site-1"), "05-design-system", "tokens.yaml"), "utf8")
				: null;
			const gate = await runPhotoGate({ network_id: NETWORK_ID, site_ids: ["site-1"], reply: "skip" });
			expect(gate.status).toBe("completed");
			expect(existsSync(join(imagesDir("site-1"), "preview"))).toBe(false);
			expect(existsSync(join(imagesDir("site-1"), "favicon.png"))).toBe(false);
			expect(existsSync(faviconRecordPath(siteRoot("site-1")))).toBe(false);
			expect(gate.written.some((entry) => entry.includes("06-images/preview"))).toBe(false);
			expect(gate.written).not.toContain("site-1/06-images/favicon.png");
			expect(gate.written).not.toContain("site-1/07-build/favicon-assignment.json");
			expect(gate.written).not.toContain("site-1/05-design-system/tokens.yaml");
			const tokensAfter = existsSync(join(siteRoot("site-1"), "05-design-system", "tokens.yaml"))
				? readFileSync(join(siteRoot("site-1"), "05-design-system", "tokens.yaml"), "utf8")
				: null;
			expect(tokensAfter).toBe(tokensBefore);
			expect(photosDoc("site-1").entries).toEqual([]);
		} finally {
			rmSync(join(siteRoot("site-1"), "05-design-system", "site-design"), { recursive: true, force: true });
			if (homeDisplayBefore === null) {
				rmSync(join(siteRoot("site-1"), "04-content", "home-display.json"), { force: true });
			} else {
				writeFileSync(join(siteRoot("site-1"), "04-content", "home-display.json"), homeDisplayBefore);
			}
			pinSite("site-1");
		}
	}, 300_000);

	test("criterion 3: package-era sites outnumbering free catalog marks never consume one", async () => {
		resetGateArtifacts(ALL4);
		restrictAffected(["site-1", "site-2"]);
		const configPath = join(ctx.controlRoot, "satellite-network-config.json");
		const configBefore = readFileSync(configPath, "utf8");
		const personaBefore = new Map(
			["site-1", "site-2"].map((id) => [
				id,
				readFileSync(join(siteRoot(id), "01-persona", "persona.json"), "utf8"),
			]),
		);
		try {
			// Two package-less sites share letter Z; fabricate live held sites
			// occupying all 24 Z marks so no Z candidate remains. Each holder
			// carries a pooled-pin build record: recordless sites resolve to
			// RENDERER_VERSION and the held scan would skip them as package-era,
			// leaving every Z mark free.
			const config = readJson<{
				sites: Array<Record<string, unknown>>;
			}>(configPath);
			const template = config.sites.find((site) => site.site_id === "site-3");
			if (template === undefined) throw new Error("no config site site-3");
			const zMarks = markCandidates("Z");
			for (const [index, mark] of zMarks.entries()) {
				const fakeId = `site-${10 + index}`;
				const entry = JSON.parse(JSON.stringify(template)) as Record<string, unknown>;
				entry.site_id = fakeId;
				(entry.domain as Record<string, unknown>).preferred_name = `${fakeId}.fixture.test`;
				config.sites.push(entry);
				writeJson(faviconRecordPath(siteRoot(fakeId)), {
					mark_id: mark,
					letter: "Z",
				});
				buildRecordFor(fakeId, FROZEN_PIN);
			}
			writeJson(configPath, config);
			for (const id of ["site-1", "site-2"]) {
				unpinSite(id);
				const personaPath = join(siteRoot(id), "01-persona", "persona.json");
				const persona = readJson<Record<string, unknown>>(personaPath);
				persona.business_name = "Zulu Fixture " + id;
				writeJson(personaPath, persona);
			}
			const gate = await runPhotoGate({
				network_id: NETWORK_ID,
				site_ids: ["site-1", "site-2"],
				reply: "skip",
			});
			expect(gate.status).toBe("completed");
			for (const id of ["site-1", "site-2"]) {
				expect(existsSync(faviconRecordPath(siteRoot(id)))).toBe(false);
				expect(existsSync(join(imagesDir(id), "favicon.png"))).toBe(false);
			}
			// The same exhausted catalog also feeds the build's favicon plan,
			// which runs before the site-package pre-pass: network-build on a
			// package-less package-era site passes favicon planning (no
			// FAVICON_MARKS_EXHAUSTED) and reaches a refusal — the network-text
			// gate names the missing package manifest first (it precedes the
			// SITE_PACKAGE_MISSING contract halt the pre-pass still raises).
			activateRunRoot(ctx);
			restoreLedgerForRender();
			const buildHalt = await renderHaltOf(
				renderSites(NETWORK_ID, ["site-1"], {
					frozen_time_iso: FROZEN,
				}),
			);
			expect(buildHalt.code).toBe("NETWORK_TEXT_INPUT");
			expect(buildHalt.message).toContain("site-1");
		} finally {
			writeFileSync(configPath, configBefore);
			for (const id of ["site-1", "site-2"]) {
				writeFileSync(join(siteRoot(id), "01-persona", "persona.json"), personaBefore.get(id) as string);
				pinSite(id);
			}
			for (let index = 0; index < markCandidates("Z").length; index += 1) {
				rmSync(siteRoot(`site-${10 + index}`), { recursive: true, force: true });
			}
		}
	}, 300_000);

	test("criterion 4: a package site's ignored legacy design builds while pooled halts survive", async () => {
		process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION = "12.4.0";
		process.env.AUDIT_SATELLITE_EXIFTOOL_VERSION = "13.10";
		const { ensureDilutorLivenessStub } = await import(
			join(
				REPO,
				".claude",
				"skills",
				"test-audit-satellite-network",
				"test",
				"dilutor-liveness-stub.ts",
			)
		);
		const restoreFetch = ensureDilutorLivenessStub();
		try {
			activateRunRoot(ctx);
			resetGateArtifacts(ALL4);
			restoreLedgerForRender();
			for (const id of ["site-1", "site-2", "site-3"]) {
				writeJson(join(imagesDir(id), "photos.json"), {
					_schema_version: "1.0.0", entries: [], _content_hashes: {},
				});
			}
			// Package site resolving the package line, carrying a legacy
			// homepage-design folder its renderer never reads. Archive the
			// unrendered peers so the network comparison's held set is site-1.
			writeProbePackage("site-1");
			unpinSite("site-1");
			archivePeers(["site-1"]);
			const { renderSiteDist } = await import(
				join(REPO, ".claude", "skills", "dev-render-satellite", "scripts", "site-dist.ts")
			);
			const seededDist = await renderSiteDist({
				siteId: "site-1",
				siteRoot: siteRoot("site-1"),
				siteUrl: "https://site-1.fixture.test",
				rendererVersion: "1.13.0",
			});
			expect(seededDist.written.length).toBeGreaterThan(0);
			writeToolEvidence("site-1");
			writeLegacyDesign("site-1");
			const designDir = join(siteRoot("site-1"), "05-design-system", "homepage-design");
			const summary = await renderSites(NETWORK_ID, ["site-1"], {
				audit_evidence_dir: join(ctx.runRoot, ".fixture-evidence"),
				frozen_time_iso: FROZEN,
			});
			expect(summary.sites.map((site) => site.siteId)).toEqual(["site-1"]);
			expect(summary.sites[0]?.auditStatus).toBe("pass");
			// The ignored folder produced no binding repair.
			expect(existsSync(join(designDir, "binding-repair.json"))).toBe(false);

			// A pooled site carrying the same unresolvable design still halts
			// DESIGN_BINDING_UNRESOLVED and writes the repair request.
			writeLegacyDesign("site-2");
			const s2Halt = await renderHaltOf(
				renderSites(NETWORK_ID, ["site-2"], {
					audit_evidence_dir: join(ctx.runRoot, ".fixture-evidence"),
					frozen_time_iso: FROZEN,
				}),
			);
			expect(s2Halt.code).toBe("DESIGN_BINDING_UNRESOLVED");
			expect(s2Halt.message).toContain("site-2");
			expect(
				existsSync(join(siteRoot("site-2"), "05-design-system", "homepage-design", "binding-repair.json")),
			).toBe(true);

			// A pooled site pinned below DESIGN_MIN_RENDERER still halts
			// DESIGN_VERSION_UNSUPPORTED.
			buildRecordFor("site-3", "1.10.0");
			writeLegacyDesign("site-3");
			const s3Halt = await renderHaltOf(
				renderSites(NETWORK_ID, ["site-3"], {
					audit_evidence_dir: join(ctx.runRoot, ".fixture-evidence"),
					frozen_time_iso: FROZEN,
				}),
			);
			expect(s3Halt.code).toBe("DESIGN_VERSION_UNSUPPORTED");
			expect(s3Halt.message).toContain("site-3");
		} finally {
			restoreFetch();
			delete process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION;
			delete process.env.AUDIT_SATELLITE_EXIFTOOL_VERSION;
			rmSync(join(siteRoot("site-1"), "05-design-system", "site-design"), { recursive: true, force: true });
			for (const id of ["site-1", "site-2", "site-3"]) {
				rmSync(join(siteRoot(id), "05-design-system", "homepage-design"), { recursive: true, force: true });
			}
			rmSync(join(ctx.runRoot, ".fixture-evidence"), { recursive: true, force: true });
			restoreLivePeers();
			pinSeededSites();
		}
	}, 300_000);
});

// ---------- photo-generate criterion 1, gate half ----------

describe("photo-generate gate half", () => {
	test("a generated.jpg saved under 06-images/pages/<slug>/ is accepted by --reply done --placements as a hero-image entry", async () => {
		resetGateArtifacts(["site-1", "site-2", "site-3", "site-4"]);
		restrictAffected(["site-1", "site-2"]);
		const targetSlug = pickTargetSlug();
		// The gate runs first, as in the live flow, so the drop folder the
		// CLI requires exists before generation is approved.
		await runPhotoGate({ network_id: NETWORK_ID });
		const plan = {
			network_id: NETWORK_ID,
			sites: [
				{
					site_id: "site-2",
					direction:
						"Soft morning window light, warm neutral palette, close framing",
					jobs: [
						{
							slug: targetSlug,
							subject:
								"A hyaluronic acid lip filler treatment in progress: gloved hands holding a syringe",
							treatment_visible: true,
						},
					],
					skipped: [],
				},
			],
		};
		const planDir = join(ctx.artifactRoot, "00-network");
		mkdirSync(planDir, { recursive: true });
		const planPath = join(planDir, "photo-generation-plan.json");
		writeFileSync(planPath, JSON.stringify(plan, null, 2) + "\n");
		const planHash = sha256(readFileSync(planPath));
		const { runPhotoGenerate } = await import("../scripts/photo-generate");
		const recorded = readFileSync(
			join(HERE, "fixtures", "photo-generate", "site-01-response.json"),
			"utf8",
		);
		await runPhotoGenerate({
			network_id: NETWORK_ID,
			approve: planHash,
			getKey: () => "sk-test",
			warn: () => {},
			fetchImpl: async () =>
				new Response(recorded, {
					status: 200,
					headers: {
						"content-type": "application/json",
						"x-request-id": "req_0777b128fe8f4f5993d2efdccbd006cb",
					},
				}),
		});
		expect(
			existsSync(
				join(pagesDropDir("site-2"), targetSlug, "generated.jpg"),
			),
		).toBe(true);
		const result = await runPhotoGate({
			network_id: NETWORK_ID,
			reply: "done",
			placements: [
				{
					site_id: "site-2",
					entries: [
						{
							file: "generated.jpg",
							page: targetSlug,
							placement: "hero-image",
							target: "hero",
							decorative: false,
							alt: "A lip filler treatment in progress.",
						},
					],
				},
			],
		});
		expect(result.status).toBe("completed");
		const doc = photosDoc("site-2");
		expect(doc.entries).toHaveLength(1);
		expect(doc.entries[0]).toMatchObject({
			file: "generated.jpg",
			page: targetSlug,
			placement: "hero-image",
			target: "hero",
		});
	});
});
