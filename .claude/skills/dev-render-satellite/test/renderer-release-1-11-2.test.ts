/**
 * Criterion 5 (satellite-renderer-1-11-3): RENDERER_VERSION and modules.json
 * name 1.11.3; renderers/1.11.3/ is a complete freeze — closure.json seals
 * every file, runtimes.json records the running Bun, and the recorded
 * expectations file names all four fixture sites — while every file under
 * renderers/1.0.0 through renderers/1.11.2 still matches the branch base
 * (`git merge-base HEAD origin/main`), deletions included.
 *
 * The reproduction half (each frozen version's expectations replay, source
 * drift vs 1.11.3, and the old-pin scenario proving a pinned site renders
 * unchanged) runs under test:renderer-expectations; this file carries the
 * static per-criterion assertions.
 */

import { describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadVariantModuleTable } from "../scripts/variant-assignment";

const HERE = dirname(fileURLToPath(import.meta.url));
const SKILL_DIR = resolve(HERE, "..");
const RENDERERS = join(SKILL_DIR, "renderers");
const NEW_VERSION = "1.11.3";
const PREVIOUS_VERSION = "1.11.2";

const sha256 = (input: string | Uint8Array): string =>
	createHash("sha256").update(input).digest("hex");

describe("criterion 5: version constants name " + NEW_VERSION, () => {
	test("RENDERER_VERSION and modules.json agree on " + NEW_VERSION, async () => {
		const { RENDERER_VERSION } = await import("../scripts/render-sites");
		expect(RENDERER_VERSION).toBe(NEW_VERSION);
		const modules = JSON.parse(readFileSync(join(SKILL_DIR, "modules.json"), "utf8")) as {
			renderer_version: string;
		};
		expect(modules.renderer_version).toBe(NEW_VERSION);
	});

	test(`loadVariantModuleTable(${NEW_VERSION}) resolves through modules.json`, () => {
		const table = loadVariantModuleTable(NEW_VERSION);
		expect(table.hero?.length).toBeGreaterThan(0);
	});
});

describe("criterion 5: the " + NEW_VERSION + " freeze is complete and sealed", () => {
	test("closure.json seals every file and runtimes.json records this Bun", () => {
		const versionDir = join(RENDERERS, NEW_VERSION);
		expect(existsSync(join(versionDir, "render.js")), "renderers/" + NEW_VERSION + "/render.js missing").toBe(true);
		const closure = JSON.parse(readFileSync(join(versionDir, "closure.json"), "utf8")) as {
			renderer_version: string;
			files: Record<string, string>;
		};
		expect(closure.renderer_version).toBe(NEW_VERSION);
		const onDisk: string[] = [];
		const walk = (root: string, base = ""): void => {
			for (const entry of readdirSync(root, { withFileTypes: true })) {
				const rel = base === "" ? entry.name : `${base}/${entry.name}`;
				const full = join(root, entry.name);
				if (entry.isDirectory()) walk(full, rel);
				else if (entry.isFile() && statSync(full).isFile()) onDisk.push(rel);
			}
		};
		walk(versionDir);
		const listed = Object.keys(closure.files).sort();
		expect(onDisk.filter((name) => name !== "closure.json" && name !== "runtimes.json").sort()).toEqual(listed);
		for (const rel of listed) {
			expect(sha256(readFileSync(join(versionDir, rel))), `closure hash for ${rel}`).toBe(closure.files[rel]);
		}
		const runtimes = JSON.parse(readFileSync(join(versionDir, "runtimes.json"), "utf8")) as { bun: string[] };
		expect(runtimes.bun).toContain(Bun.version);
	});

	test(`renderer-expectations/${NEW_VERSION}.json records all four fixture sites`, () => {
		const path = join(SKILL_DIR, "test", "fixtures", "renderer-expectations", `${NEW_VERSION}.json`);
		expect(existsSync(path)).toBe(true);
		const expectations = JSON.parse(readFileSync(path, "utf8")) as {
			renderer_version: string;
			sites: Record<string, unknown>;
		};
		expect(expectations.renderer_version).toBe(NEW_VERSION);
		expect(Object.keys(expectations.sites).sort()).toEqual(["site-1", "site-2", "site-3", "site-4"]);
	});
});

describe("criterion 5: frozen versions 1.0.0 through " + PREVIOUS_VERSION + " match the branch base", () => {
	test("every renderers/<v>/ path outside the new version is unchanged from the merge base", () => {
		const base = spawnSync("git", ["merge-base", "HEAD", "origin/main"], {
			encoding: "utf8",
			cwd: SKILL_DIR,
		});
		expect(base.status, base.stderr).toBe(0);
		const diff = spawnSync(
			"git",
			[
				"diff",
				"--name-only",
				base.stdout.trim(),
				"--",
				"renderers/",
				":(exclude)renderers/" + NEW_VERSION + "/**",
			],
			{ encoding: "utf8", cwd: SKILL_DIR },
		);
		expect(diff.status, diff.stderr).toBe(0);
		expect(
			diff.stdout.trim(),
			"frozen files outside " + NEW_VERSION + " drifted from the branch base: " + diff.stdout.trim(),
		).toBe("");
	});
});
