/**
 * render-fixture-once (leaf render-fixture-once): the upstream fixture network
 * is built once and every consumer clones it.
 *
 * - cloneFixtureSites reproduces the seed's seo/ and .spec/ trees byte-for-byte
 *   and a mutation in the clone never reaches the seed (criteria 1, 2).
 * - a render-fixture-run child spawned with --seed reports
 *   fixture_source "cloned" and does not dirty the seed (criteria 1, 2).
 * - record-expectations keeps its two named scenarios behind SCENARIOS so the
 *   merged single run still covers default, old-pin and removed-module
 *   (criterion 3).
 */

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
	cloneFixtureSites,
	makeRunRoot,
	sha256,
	walk,
} from "./fixture-ctx";
import { SCENARIOS } from "./record-expectations";

const HERE = dirname(fileURLToPath(import.meta.url));
const RUNNER = join(HERE, "render-fixture-run.ts");
const RUNS = mkdtempSync(join(tmpdir(), "fixture-once-"));
const SEED = join(RUNS, "seed");
const NETWORK_ID = "fixture-network-2026-q1";
const SITE_IDS = ["site-1", "site-2", "site-3", "site-4"];

afterAll(() => rmSync(RUNS, { recursive: true, force: true }));

beforeAll(() => {
	// The seed network is built once per file by a child process so the test
	// process keeps an unpolluted cwd/env.
	spawnSync("bun", [RUNNER, "--prepare-seed", SEED], {
		encoding: "utf8",
		timeout: 300_000,
		cwd: RUNS,
	});
});

/** rel-path -> sha256 map of one subtree, or {} when absent. */
function treeMap(root: string): Record<string, string> {
	return Object.fromEntries(
		walk(root).map((rel) => [rel, sha256(readFileSync(join(root, rel)))]),
	);
}

function seedTrees(): Record<string, Record<string, string>> {
	return {
		artifacts: treeMap(join(SEED, "seo")),
		control: treeMap(join(SEED, ".spec")),
	};
}

describe("fixture network built once, cloned per run", () => {
	test("cloneFixtureSites copies the seed's artifact and control trees byte-identically", () => {
		const seedBefore = seedTrees();
		const dst = join(RUNS, "clone-1");
		mkdirSync(dst, { recursive: true });
		const ctx = makeRunRoot(dst);
		cloneFixtureSites(ctx, SEED);
		expect(treeMap(join(dst, "seo"))).toEqual(seedBefore.artifacts);
		expect(treeMap(join(dst, ".spec"))).toEqual(seedBefore.control);
		for (const siteId of SITE_IDS) {
			expect(
				existsSync(
					join(
						dst,
						"seo",
						"satellite-network",
						NETWORK_ID,
						siteId,
						"03-ia",
						"sitemap.json",
					),
				),
			).toBe(true);
		}
		// A mutation inside the clone never reaches the seed (criterion 2).
		const ledger = join(
			dst,
			".spec",
			"workspaces",
			"seo",
			"satellite-network",
			NETWORK_ID,
			"ledger.json",
		);
		writeFileSync(ledger, "{}");
		expect(seedTrees()).toEqual(seedBefore);
	});

	test("a --seed child clones the fixture instead of rebuilding it", () => {
		const root = join(RUNS, "clone-run");
		mkdirSync(root, { recursive: true });
		const seedBefore = seedTrees();
		const proc = spawnSync(
			"bun",
			[RUNNER, root, "--seed", SEED, "--sites", "site-1", "--dev-source"],
			{ encoding: "utf8", timeout: 300_000 },
		);
		const resultPath = join(root, "render-result.json");
		const result = existsSync(resultPath)
			? (JSON.parse(readFileSync(resultPath, "utf8")) as {
					fixture_source?: string;
					first: { ok: boolean };
				})
			: { first: { ok: false }, stderr: proc.stderr.slice(-2000) };
		expect(result.first.ok).toBe(true);
		expect(result.fixture_source).toBe("cloned");
		// The seed is read-only input: identical before and after the child run.
		expect(seedTrees()).toEqual(seedBefore);
	});

	test("record-expectations keeps both named scenarios registered", () => {
		expect(Object.keys(SCENARIOS).sort()).toEqual([
			"old-pin",
			"removed-module",
		]);
		expect(typeof SCENARIOS["old-pin"]).toBe("function");
		expect(typeof SCENARIOS["removed-module"]).toBe("function");
	});
});
