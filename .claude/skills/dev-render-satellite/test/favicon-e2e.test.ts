/**
 * Favicon end-to-end tests: the real render runner proves the per-site mark
 * record, the fixed /favicon.png link, mark distinctness and stability,
 * reassignment, exhaustion, release on archive, draw-failure halts and old
 * renderer pins. Each case spawns render-fixture-run.ts in a fresh run root.
 */

import { afterAll, afterEach, beforeAll, describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
	cpSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import Ajv2020 from "ajv/dist/2020";
import {
	drawFaviconPng,
	type FaviconDrawInput,
} from "../../../shared/favicon-marks/draw";
import { parseTokensYaml } from "../scripts/tokens-css";
import { treeHash } from "../../_shared/libraries/tree-hash";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..", "..");
const RUNNER = join(HERE, "render-fixture-run.ts");
const SCHEMA = join(
	REPO,
	".claude",
	"shared",
	"favicon-marks",
	"favicon-assignment.schema.json",
);
const RUNS = mkdtempSync(join(tmpdir(), "favicon-e2e-"));
const SEED = join(RUNS, "seed");
afterAll(() => rmSync(RUNS, { recursive: true, force: true }));
// Each test removes the run folders it made, so no single hook has to
// remove every run of the file within one hook timeout.
afterEach(() => {
	for (const entry of readdirSync(RUNS)) {
		if (entry !== "seed") rmSync(join(RUNS, entry), { recursive: true, force: true });
	}
});

beforeAll(() => {
	// The 4-site upstream fixture network is built once per file; every child
	// run clones it via --seed instead of rebuilding it.
	const proc = spawnSync("bun", [RUNNER, "--prepare-seed", SEED], {
		encoding: "utf8",
		timeout: 600_000,
	});
	expect(proc.status, proc.stderr.slice(-2000)).toBe(0);
});
const NETWORK_ID = "fixture-network-2026-q1";
const TIMEOUT = 300_000;

/** Tree compare that drops the ledger: a plan halt now appends its failed
 * network-build entry there on purpose, so byte-identity covers every other
 * file. */
const LEDGER_REL =
	`.spec/workspaces/seo/satellite-network/${NETWORK_ID}/ledger.json`;
const treeSansLedger = (
	tree: Record<string, string> | undefined,
): Record<string, string> | undefined =>
	tree === undefined
		? undefined
		: Object.fromEntries(
				Object.entries(tree).filter(([rel]) => rel !== LEDGER_REL),
			);

interface FaviconEntry {
	record: {
		site_id: string;
		shape: string;
		accent: string;
		letter: string;
		mark_id: string;
		recipe: { colors: { bg: string; ink: string; accent: string } };
		png_sha256: string;
		png_href: string;
	};
	record_sha256: string;
	png_sha256: string | null;
	tokens_sha256: string | null;
}

interface ChildResult {
	first: {
		ok: boolean;
		code?: string;
		message?: string;
		siteId?: string | null;
		sites?: Array<{ siteId: string; rendererVersion: string }>;
	};
	second?: {
		ok: boolean;
		code?: string;
		message?: string;
		siteId?: string | null;
	};
	favicons?: Record<string, FaviconEntry>;
	secondFavicons?: Record<string, FaviconEntry>;
	faviconHeld?: Record<string, string>;
	exhaustedForReassign?: string | null;
	treeBeforeHalt?: Record<string, string>;
	treeAfterHalt?: Record<string, string>;
}

function runChild(
	name: string,
	extra: string[] = [],
	seed: string = SEED,
): { root: string; result: ChildResult } {
	const root = join(RUNS, name + "-" + Date.now());
	mkdirSync(root, { recursive: true });
	spawnSync("bun", [RUNNER, root, "--seed", seed, ...extra], {
		encoding: "utf8",
		timeout: 600_000,
	});
	const resultPath = join(root, "render-result.json");
	const result = existsSync(resultPath)
		? (JSON.parse(readFileSync(resultPath, "utf8")) as ChildResult)
		: { first: { ok: false, code: "RUNNER_CRASH" } };
	return { root, result };
}

const siteDir = (root: string, siteId: string) =>
	join(root, "seo", "satellite-network", NETWORK_ID, siteId);

const distDir = (root: string, siteId: string) =>
	join(siteDir(root, siteId), "07-build", "dist");

function htmlFiles(dir: string, base = ""): string[] {
	return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
		const p = join(dir, entry.name);
		return entry.isDirectory()
			? htmlFiles(p, join(base, entry.name))
			: entry.name.endsWith(".html")
				? [join(base, entry.name)]
				: [];
	});
}

const ICON_LINK =
	'<link rel="icon" type="image/png" sizes="96x96" href="/favicon.png">';

const schemaValidator = () => {
	const ajv = new Ajv2020({ allErrors: true, strict: false });
	return ajv.compile(JSON.parse(readFileSync(SCHEMA, "utf8")) as object);
};

describe("favicon e2e", () => {
	test(
		"render gives every site a recorded mark and /favicon.png link (criteria 1, 2, 10)",
		async () => {
			const { root, result } = runChild("fav-full");
			expect(result.first.ok).toBe(true);
			const validate = schemaValidator();
			const markIds = new Set<string>();
			for (const siteId of ["site-1", "site-2", "site-3", "site-4"]) {
				const recordPath = join(
					siteDir(root, siteId),
					"07-build",
					"favicon-assignment.json",
				);
				expect(recordPath).toBeDefined();
				expect(existsSync(recordPath)).toBe(true);
				const record = JSON.parse(
					readFileSync(recordPath, "utf8"),
				) as FaviconEntry["record"];
				expect(validate(record)).toBe(true);
				expect(record.site_id).toBe(siteId);
				expect(record.png_href).toBe("/favicon.png");
				markIds.add(record.mark_id);

				const pngPath = join(distDir(root, siteId), "favicon.png");
				expect(existsSync(pngPath)).toBe(true);
				const png = readFileSync(pngPath);
				const { default: sharp } = await import("sharp");
				const meta = await sharp(png).metadata();
				expect(meta.format).toBe("png");
				expect(meta.width).toBe(96);
				expect(meta.height).toBe(96);
				const fresh = await drawFaviconPng(
					record as unknown as FaviconDrawInput,
				);
				expect(fresh.equals(png)).toBe(true);
				const { createHash } = await import("node:crypto");
				expect(createHash("sha256").update(png).digest("hex")).toBe(
					record.png_sha256,
				);

				// Recipe colours come from the stamped tokens.yaml.
				const tokens = parseTokensYaml(
					readFileSync(
						join(siteDir(root, siteId), "05-design-system", "tokens.yaml"),
						"utf8",
					),
				);
				const scheme =
					tokens.themeMode === "dark"
						? tokens.schemes.dark
						: tokens.schemes.light;
				expect(scheme).toBeDefined();
				expect(record.recipe.colors.bg).toBe(scheme?.surface.base);
				expect(record.recipe.colors.ink).toBe(scheme?.text.primary);
				expect(record.recipe.colors.accent).toBe(scheme?.brand.accent);

				for (const rel of htmlFiles(distDir(root, siteId))) {
					const html = readFileSync(join(distDir(root, siteId), rel), "utf8");
					expect([...html.matchAll(/rel="icon"/g)].length).toBe(1);
					expect(html).toContain(ICON_LINK);
					expect(html).not.toContain('type="image/svg+xml"');
					// header-mark: the header brand is the recorded mark plus the
					// business name once; no separate logo image ships.
					expect(html).toContain(
						'<img class="site-mark" src="/favicon.png" alt="">',
					);
					expect(html).not.toContain("site-logo");
				}
			}
			expect(markIds.size).toBe(4);
		},
		TIMEOUT,
	);

	test(
		"photo-gate preview pages carry the icon link and the mark written beside them (criterion 1)",
		() => {
			const { root, result } = runChild("fav-photo", [
			"--pin-version",
			"1.6.3:site-4",
			"--photo",
			"skip",
		]);
			expect((result.first as { ok: boolean }).ok).toBe(true);
			for (const siteId of ["site-1", "site-2", "site-3"]) {
				const siteRoot = siteDir(root, siteId);
				const previewDir = join(siteRoot, "06-images", "preview");
				expect(existsSync(previewDir)).toBe(true);
				const record = JSON.parse(
					readFileSync(
						join(siteRoot, "07-build", "favicon-assignment.json"),
						"utf8",
					),
				) as { png_sha256: string };
				// The PNG the preview references by relative path sits one level up
				// in 06-images and its bytes equal the recorded mark.
				const previewPng = join(siteRoot, "06-images", "favicon.png");
				expect(existsSync(previewPng)).toBe(true);
				expect(
					createHash("sha256")
						.update(readFileSync(previewPng))
						.digest("hex"),
				).toBe(record.png_sha256);
				for (const rel of htmlFiles(previewDir)) {
					const html = readFileSync(join(previewDir, rel), "utf8");
					expect(html).toContain('rel="icon"');
					expect(html).toContain('src="../favicon.png"');
					expect(html).not.toContain("site-logo");
				}
			}
		},
		TIMEOUT,
	);

	test(
		"re-render keeps record and PNG bytes after persona/tokens change; a drifting record halts FAVICON_RECORD_MISMATCH (criterion 3)",
		() => {
			const { result } = runChild("fav-stable", [
				"--sites",
				"site-1",
				"--rerender",
				"--mutate-persona",
				"site-1",
			]);
			expect(result.first.ok).toBe(true);
			expect(result.second?.ok).toBe(true);
			const first = result.favicons?.["site-1"];
			const second = result.secondFavicons?.["site-1"];
			expect(first).toBeDefined();
			expect(second).toBeDefined();
			expect(second?.tokens_sha256).not.toBe(first?.tokens_sha256);
			expect(second?.record_sha256).toBe(first?.record_sha256);
			expect(second?.png_sha256).toBe(first?.png_sha256);
			expect(second?.record.mark_id).toBe(first?.record.mark_id);

			const mismatch = runChild("fav-mismatch", [
				"--sites",
				"site-1",
				"--rerender",
				"--favicon-mismatch",
				"site-1",
			]);
			expect(mismatch.result.first.ok).toBe(true);
			expect(mismatch.result.second?.ok).toBe(false);
			expect(mismatch.result.second?.code).toBe("FAVICON_RECORD_MISMATCH");
			expect(mismatch.result.second?.message ?? "").toContain("site-1");
			expect(mismatch.result.treeBeforeHalt).toEqual(
				mismatch.result.treeAfterHalt,
			);
		},
		2 * TIMEOUT,
	);

	test(
		"--favicon-reassign gives only the named site a new unused mark (criterion 4)",
		() => {
			const { result } = runChild("fav-reassign", [
				"--sites",
				"site-1,site-2",
				"--rerender",
				"--favicon-reassign",
				"site-1",
			]);
			expect(result.first.ok).toBe(true);
			expect(result.second?.ok).toBe(true);
			const first1 = result.favicons?.["site-1"];
			const second1 = result.secondFavicons?.["site-1"];
			expect(first1).toBeDefined();
			expect(second1).toBeDefined();
			expect(second1?.record.mark_id).not.toBe(first1?.record.mark_id);
			expect(second1?.png_sha256).not.toBe(first1?.png_sha256);
			expect(second1?.record.letter).toBe(first1?.record.letter);
			const priorIds = new Set(
				Object.values(result.favicons ?? {}).map(
					(entry) => entry.record.mark_id,
				),
			);
			expect(priorIds.has(second1?.record.mark_id ?? "")).toBe(false);
			// Untouched sites keep their records and PNGs byte-identical.
			expect(result.secondFavicons?.["site-2"]?.record_sha256).toBe(
				result.favicons?.["site-2"]?.record_sha256,
			);
			expect(result.secondFavicons?.["site-2"]?.png_sha256).toBe(
				result.favicons?.["site-2"]?.png_sha256,
			);
		},
		TIMEOUT,
	);

	test(
		"multiple reassignments use marks outside every held site's previous assignment",
		() => {
			const { result } = runChild("fav-reassign-multiple", [
				"--sites",
				"site-1,site-2",
				"--rerender",
				"--favicon-reassign",
				"site-1",
				"--favicon-reassign",
				"site-2",
			]);
			expect(result.first.ok).toBe(true);
			expect(result.second?.ok).toBe(true);
			const priorIds: Set<string> = new Set(
				Object.values(result.favicons as Record<string, FaviconEntry>).map(
					(entry: FaviconEntry): string => entry.record.mark_id,
				),
			);
			const newIds: string[] = ["site-1", "site-2"].map(
				(siteId: string): string =>
					(result.secondFavicons as Record<string, FaviconEntry>)[siteId].record
						.mark_id,
			);
			expect(new Set(newIds).size).toBe(2);
			for (const mark of newIds) {
				expect(priorIds.has(mark)).toBe(false);
			}
		},
		TIMEOUT,
	);

	test(
		"--favicon-reassign of a non-target halts before any artifact write (criterion 4)",
		() => {
			const { result } = runChild("fav-reassign-off", [
				"--sites",
				"site-1",
				"--rerender",
				"--favicon-reassign-not-target",
			]);
			expect(result.first.ok).toBe(true);
			expect(result.second?.ok).toBe(false);
			expect(result.second?.code).toBe("FAVICON_REASSIGN_NOT_TARGET");
			// The plan halt appends its failed network-build ledger entry; every
			// other file stays byte-identical.
			expect(treeSansLedger(result.treeBeforeHalt)).toEqual(
				treeSansLedger(result.treeAfterHalt),
			);
		},
		TIMEOUT,
	);

	test(
		"exhausted upgrade leaves all artifacts unchanged (ledger gains the failed entry)",
		() => {
			const upgradePath: string = join(RUNS, "exhausted-upgrade.json");
			// The upgraded site must stay on the pooled current line: the
			// favicon plan only covers sites resolving to the live pooled
			// renderer, so the upgrade names the newest frozen pooled bundle.
			const renderersDir = join(REPO, ".claude", "skills", "dev-render-satellite", "renderers");
			const current = readdirSync(renderersDir)
				.filter((name) => /^\d+\.\d+\.\d+$/.test(name) && existsSync(join(renderersDir, name, "modules.json")))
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
			writeFileSync(
				upgradePath,
				JSON.stringify({ to_version: current, site_ids: ["site-1"] }),
			);
			const { result } = runChild("fav-exhausted-upgrade", [
				"--sites",
				"site-1",
				"--favicon-exhausted",
				"site-1",
				"--upgrade",
				upgradePath,
			]);
			expect(result.first.ok).toBe(false);
			expect(result.first.code).toBe("FAVICON_MARKS_EXHAUSTED");
			expect(result.treeBeforeHalt).toBeDefined();
			expect(treeSansLedger(result.treeAfterHalt)).toEqual(
				treeSansLedger(result.treeBeforeHalt),
			);
		},
		TIMEOUT,
	);

	test(
		"exhausted letter pool halts FAVICON_MARKS_EXHAUSTED before any artifact write (criterion 5)",
		() => {
			const { result } = runChild("fav-exhausted", [
				"--sites",
				"site-1",
				"--favicon-exhausted",
				"site-1",
			]);
			expect(result.first.ok).toBe(false);
			expect(result.first.code).toBe("FAVICON_MARKS_EXHAUSTED");
			expect(result.first.message ?? "").toContain("site-1");
			expect(treeSansLedger(result.treeBeforeHalt)).toEqual(
				treeSansLedger(result.treeAfterHalt),
			);
		},
		TIMEOUT,
	);

	test(
		"exhausted pool for a reassigned site's letter halts with no artifact writes (criterion 5)",
		() => {
			const { result } = runChild("fav-exhausted-ra", [
				"--sites",
				"site-1",
				"--rerender",
				"--favicon-reassign",
				"site-1",
				"--favicon-exhausted",
				"site-1",
			]);
			expect(result.first.ok).toBe(true);
			expect(result.second?.ok).toBe(false);
			expect(result.second?.code).toBe("FAVICON_MARKS_EXHAUSTED");
			expect(result.second?.message ?? "").toContain("site-1");
			expect(treeSansLedger(result.treeBeforeHalt)).toEqual(
				treeSansLedger(result.treeAfterHalt),
			);
		},
		TIMEOUT,
	);

	test(
		"a live held site blocks its mark; an archived site's mark is released (criterion 6)",
		() => {
			const { result } = runChild("fav-held", [
				"--sites",
				"site-1",
				"--favicon-held",
				"site-1",
			]);
			expect(result.first.ok).toBe(true);
			const assigned = result.favicons?.["site-1"]?.record.mark_id;
			expect(assigned).toBeDefined();
			// The first fake is archived holding candidates[0]; the second is a
			// configured live fake holding candidates[1]. The target must take the
			// released mark, not the live one.
			const heldIds = Object.keys(result.faviconHeld ?? {}).sort();
			expect(heldIds).toHaveLength(2);
			const held = result.faviconHeld ?? {};
			expect(assigned).toBe(held[heldIds[0] as string]);
			expect(assigned).not.toBe(held[heldIds[1] as string]);
		},
		TIMEOUT,
	);

	test(
		"a failed redraw halts FAVICON_RENDER_FAILED; record and dist stay unchanged (criterion 7)",
		() => {
			const { result } = runChild("fav-break", [
				"--sites",
				"site-1",
				"--rerender",
				"--favicon-break-draw",
				"site-1",
			]);
			expect(result.first.ok).toBe(true);
			expect(result.second?.ok).toBe(false);
			expect(result.second?.code).toBe("FAVICON_RENDER_FAILED");
			expect(result.second?.siteId).toBe("site-1");
			expect(result.treeBeforeHalt).toEqual(result.treeAfterHalt);
		},
		TIMEOUT,
	);

	test(
		"a site pinned to 1.6.3 renders without favicon artifacts; the audit halts its comparison FAVICON_RECORD_MISSING (criterion 8)",
		() => {
			const { root, result } = runChild("fav-oldpin", [
				"--sites",
				"site-2",
				"--pin-version",
				"1.6.3:site-2",
			]);
			// The render succeeds; the held old-pin site carries no record so the
			// network comparison halts and the network build reports the failure.
			expect(result.first.ok).toBe(false);
			expect(result.first.code).toBe("NETWORK_BUILD_FAILED");
			expect(result.first.message ?? "").toContain("favicon-assignment.json");
			const auditLog = JSON.parse(
				readFileSync(
					join(root, "seo", "satellite-network", "fixture-network-2026-q1", "09-network", "network-audit.log.json"),
					"utf8",
				),
			) as { halt_code?: string };
			expect(auditLog.halt_code).toBe("FAVICON_RECORD_MISSING");
			expect(
				existsSync(
					join(siteDir(root, "site-2"), "07-build", "favicon-assignment.json"),
				),
			).toBe(false);
			expect(existsSync(join(distDir(root, "site-2"), "favicon.png"))).toBe(
				false,
			);
			const html = readFileSync(
				join(distDir(root, "site-2"), "index.html"),
				"utf8",
			);
			expect(html).toContain('rel="icon" type="image/svg+xml"');
			// The recordless site's per-site audit completed, so the icon-link
			// check passed its SVG-linked pages (criterion 2).
			const siteAuditLog = JSON.parse(
				readFileSync(
					join(siteDir(root, "site-2"), "08-audit", "audit.log.json"),
					"utf8",
				),
			) as { status?: string };
			expect(siteAuditLog.status).toBe("completed");
			const record = JSON.parse(
				readFileSync(
					join(siteDir(root, "site-2"), "07-build", "build-record.json"),
					"utf8",
				),
			) as { renderer_version: string };
			expect(record.renderer_version).toBe("1.6.3");
		},
		TIMEOUT,
	);

	test(
		"a recorded site pinned to 1.8.4 rebuilds with its recorded favicon and passes the per-site audit (criterion 1)",
		async () => {
			// Capture a real favicon-assignment.json for site-1 on the current
			// renderer.
			const capture = runChild("fav-pin-capture", ["--sites", "site-1"]);
			const recordPath = join(
				siteDir(capture.root, "site-1"),
				"07-build",
				"favicon-assignment.json",
			);
			expect(existsSync(recordPath)).toBe(true);
			const recordBytes = readFileSync(recordPath);
			const record = JSON.parse(recordBytes.toString()) as {
				png_sha256: string;
			};

			// A seed copy carrying the captured record: --pin-version writes the
			// prior 1.8.4 build record, so site-1 rebuilds on the frozen bundle
			// as an already-built recorded site.
			const seedCopy = join(RUNS, "seed-pinned-record");
			rmSync(seedCopy, { recursive: true, force: true });
			cpSync(SEED, seedCopy, { recursive: true });
			const seeded07 = join(
				seedCopy,
				"seo",
				"satellite-network",
				NETWORK_ID,
				"site-1",
				"07-build",
			);
			mkdirSync(seeded07, { recursive: true });
			writeFileSync(join(seeded07, "favicon-assignment.json"), recordBytes);

			const { root } = runChild(
				"fav-pin-record",
				["--sites", "site-1", "--pin-version", "1.8.4:site-1"],
				seedCopy,
			);
			const sRoot = siteDir(root, "site-1");
			const dist = join(sRoot, "07-build", "dist");
			// The per-site audit passed for the pinned recorded site (a failed
			// audit renames 08-audit to 08-audit.failed.event-N).
			expect(existsSync(join(sRoot, "08-audit", "audit.log.json"))).toBe(
				true,
			);
			const auditLog = JSON.parse(
				readFileSync(join(sRoot, "08-audit", "audit.log.json"), "utf8"),
			) as { status?: string };
			expect(auditLog.status).toBe("completed");
			// dist holds favicon.png whose bytes equal the record's png_sha256.
			const png = readFileSync(join(dist, "favicon.png"));
			expect(createHash("sha256").update(png).digest("hex")).toBe(
				record.png_sha256,
			);
			// The record is byte-identical before and after the rebuild.
			expect(
				readFileSync(join(sRoot, "07-build", "favicon-assignment.json")),
			).toEqual(recordBytes);
			// build-record.json keeps renderer_version 1.8.4 and its
			// dist_tree_hash covers the committed favicon.png.
			const build = JSON.parse(
				readFileSync(join(sRoot, "07-build", "build-record.json"), "utf8"),
			) as { renderer_version: string; dist_tree_hash: string };
			expect(build.renderer_version).toBe("1.8.4");
			expect(build.dist_tree_hash).toBe(await treeHash(dist, []));
		},
		2 * TIMEOUT,
	);

	test(
		"a recordless site pinned to 1.9.1 gains a recorded mark, dist favicon.png and a completed audit (criterion 1)",
		async () => {
			const { root, result } = runChild("fav-pin-recordless", [
				"--sites",
				"site-1",
				"--pin-version",
				"1.9.1:site-1",
			]);
			expect(result.first.ok).toBe(true);
			const sRoot = siteDir(root, "site-1");
			const dist = join(sRoot, "07-build", "dist");
			// The pinned ≥1.7.0 bundle links /favicon.png; the plan now allocates
			// the site a mark and the build verifies, records and commits it.
			const record = JSON.parse(
				readFileSync(
					join(sRoot, "07-build", "favicon-assignment.json"),
					"utf8",
				),
			) as { site_id: string; png_href: string; png_sha256: string };
			expect(record.site_id).toBe("site-1");
			expect(record.png_href).toBe("/favicon.png");
			const png = readFileSync(join(dist, "favicon.png"));
			expect(createHash("sha256").update(png).digest("hex")).toBe(
				record.png_sha256,
			);
			// The per-site audit accepted the committed favicon and the build
			// record names the pinned renderer.
			const auditLog = JSON.parse(
				readFileSync(join(sRoot, "08-audit", "audit.log.json"), "utf8"),
			) as { status?: string };
			expect(auditLog.status).toBe("completed");
			const build = JSON.parse(
				readFileSync(join(sRoot, "07-build", "build-record.json"), "utf8"),
			) as { renderer_version: string; dist_tree_hash: string };
			expect(build.renderer_version).toBe("1.9.1");
			expect(build.dist_tree_hash).toBe(await treeHash(dist, []));
			// The linked icon resolves inside dist.
			const html = readFileSync(join(dist, "index.html"), "utf8");
			expect(html).toContain('href="/favicon.png"');
		},
		TIMEOUT,
	);

	test(
		"--favicon-reassign accepts a recorded live site pinned to 1.7.0 (criterion 3)",
		() => {
			// Capture a real favicon-assignment.json for site-2 on the current
			// renderer, seed it, then pin site-2 to 1.7.0 (the favicon floor):
			// reassigning a ≥1.7.0 pinned target must draw a fresh unused mark.
			const capture = runChild("fav-pin-ra-capture", ["--sites", "site-2"]);
			const recordBytes = readFileSync(
				join(
					siteDir(capture.root, "site-2"),
					"07-build",
					"favicon-assignment.json",
				),
			);
			const seedCopy = join(RUNS, "seed-pinned-reassign");
			rmSync(seedCopy, { recursive: true, force: true });
			cpSync(SEED, seedCopy, { recursive: true });
			const seeded07 = join(
				seedCopy,
				"seo",
				"satellite-network",
				NETWORK_ID,
				"site-2",
				"07-build",
			);
			mkdirSync(seeded07, { recursive: true });
			writeFileSync(join(seeded07, "favicon-assignment.json"), recordBytes);

			const { result } = runChild(
				"fav-pin-reassign",
				[
					"--sites",
					"site-2",
					"--pin-version",
					"1.7.0:site-2",
					"--rerender",
					"--favicon-reassign",
					"site-2",
				],
				seedCopy,
			);
			expect(result.first.ok).toBe(true);
			expect(result.second?.ok).toBe(true);
			const first1 = result.favicons?.["site-2"];
			const second1 = result.secondFavicons?.["site-2"];
			expect(second1?.record.mark_id).toBeDefined();
			expect(second1?.record.mark_id).not.toBe(first1?.record.mark_id);
			expect(second1?.record.letter).toBe(first1?.record.letter);
			expect(second1?.png_sha256).not.toBe(first1?.png_sha256);
		},
		2 * TIMEOUT,
	);
});
