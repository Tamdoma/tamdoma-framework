/**
 * Favicon end-to-end tests: the real render runner proves the per-site mark
 * record, the fixed /favicon.png link, mark distinctness and stability,
 * reassignment, exhaustion, release on archive, draw-failure halts and old
 * renderer pins. Each case spawns render-fixture-run.ts in a fresh run root.
 */

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import {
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
): { root: string; result: ChildResult } {
	const root = join(RUNS, name + "-" + Date.now());
	mkdirSync(root, { recursive: true });
	spawnSync("bun", [RUNNER, root, "--seed", SEED, ...extra], {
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
				}
			}
			expect(markIds.size).toBe(4);
		},
		TIMEOUT,
	);

	test(
		"photo-gate preview pages carry no icon link (criterion 1)",
		() => {
			const { root, result } = runChild("fav-photo", ["--photo", "skip"]);
			expect((result.first as { ok: boolean }).ok).toBe(true);
			for (const siteId of ["site-1", "site-2", "site-3"]) {
				const previewDir = join(siteDir(root, siteId), "06-images", "preview");
				expect(existsSync(previewDir)).toBe(true);
				for (const rel of htmlFiles(previewDir)) {
					const html = readFileSync(join(previewDir, rel), "utf8");
					expect(html).not.toContain('rel="icon"');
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
		"--favicon-reassign of a non-target halts before any write (criterion 4)",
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
			expect(result.treeBeforeHalt).toEqual(result.treeAfterHalt);
		},
		TIMEOUT,
	);

	test(
		"exhausted upgrade leaves the ledger and all artifacts unchanged",
		() => {
			const upgradePath: string = join(RUNS, "exhausted-upgrade.json");
			writeFileSync(
				upgradePath,
				JSON.stringify({ to_version: "1.9.1", site_ids: ["site-1"] }),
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
			expect(result.treeAfterHalt).toEqual(result.treeBeforeHalt);
		},
		TIMEOUT,
	);

	test(
		"exhausted letter pool halts FAVICON_MARKS_EXHAUSTED before any write (criterion 5)",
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
			expect(result.treeBeforeHalt).toEqual(result.treeAfterHalt);
		},
		TIMEOUT,
	);

	test(
		"exhausted pool for a reassigned site's letter halts with no writes (criterion 5)",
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
			expect(result.treeBeforeHalt).toEqual(result.treeAfterHalt);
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
				"site-1",
				"--pin-version",
				"1.6.3:site-1",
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
					join(siteDir(root, "site-1"), "07-build", "favicon-assignment.json"),
				),
			).toBe(false);
			expect(existsSync(join(distDir(root, "site-1"), "favicon.png"))).toBe(
				false,
			);
			const html = readFileSync(
				join(distDir(root, "site-1"), "index.html"),
				"utf8",
			);
			expect(html).toContain('rel="icon" type="image/svg+xml"');
			const record = JSON.parse(
				readFileSync(
					join(siteDir(root, "site-1"), "07-build", "build-record.json"),
					"utf8",
				),
			) as { renderer_version: string };
			expect(record.renderer_version).toBe("1.6.3");
		},
		TIMEOUT,
	);
});
