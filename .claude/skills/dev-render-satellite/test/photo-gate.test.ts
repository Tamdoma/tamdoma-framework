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
 */

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import {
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
	buildFixtureSites,
	FROZEN,
	NETWORK_ID,
	linkOrSandboxClaude,
	makeRunRoot,
	readJson,
	sha256,
	siteRootOf,
	type RunRoot,
	writeJson,
} from "./fixture-ctx";
import { runPhotoGate, PhotoGateHalt } from "../scripts/photo-gate";
import { listPhotoTargets } from "../scripts/photo-targets";
import { RENDERER_VERSION } from "../scripts/render-sites";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..", "..");
const GATE_CLI = join(REPO, ".claude", "skills", "dev-render-satellite", "scripts", "photo-gate.ts");

let ctx: RunRoot;

beforeAll(async () => {
	const runRoot = mkdtempSync(join(tmpdir(), "photo-gate-fixture-"));
	ctx = makeRunRoot(runRoot);
	linkOrSandboxClaude(ctx, REPO, null);
	await buildFixtureSites(ctx, REPO, []);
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
	test("creates drop folders for affected sites only, writes and prints the request", async () => {
		resetGateArtifacts(["site-1", "site-2", "site-3", "site-4"]);
		restrictAffected(["site-1", "site-2"]);
		injectIneligiblePages("site-1");
		const proc = spawnSync(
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
		expect(proc.status).toBe(0);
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
		const requestPath = join(ctx.artifactRoot, "photo-request.md");
		const request = readFileSync(requestPath, "utf8");
		for (const id of ["site-1", "site-2"]) {
			for (const slug of sitemapOf(id)
				.filter(
					(page) =>
						!["thank_you", "not_found"].includes(page.page_kind) &&
						page.url_path !== "/404",
				)
				.map((page) => page.slug)) {
				expect(request).toContain(join(siteRoot(id), "06-images", "pages", slug));
			}
		}
				expect(request).not.toContain("thank-you-extra");
		expect(request).not.toContain("missing-page");
		expect(request).toMatch(/layouts look better and more varied/i);
		expect(proc.stdout).toContain("layouts look better and more varied");
		for (const id of ["site-1", "site-2"]) {
			expect(proc.stdout).toContain(join(siteRoot(id), "06-images", "pages", "home"));
		}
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
				["persona", "sitemap", "page_schema", "link_plan", "dilutors", "content", "weave_manifest", "tokens", "images", "variant_assignment"].map((key) => [key, sha256(key)]),
			),
			built_at: FROZEN,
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
	expect(assignment.renderer_version).toBe(RENDERER_VERSION);
	const previewDir = join(imagesDir(id), "preview");
	for (const page of sitemapOf(id)) {
		const html = readFileSync(join(previewDir, `${page.slug}.html`), "utf8");
		expect(html).toContain("<!doctype html>");
		// Photo-gate preview pages carry no favicon link (favicon-render criterion 1).
		expect(html).not.toContain('rel="icon"');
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

describe("photo gate placements", () => {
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

