/**
 * Criterion 5 (satellite-renderer-1-11-2): RENDERER_VERSION and modules.json
 * name 1.11.2; renderers/1.11.2/ is a complete freeze — closure.json seals
 * every file, runtimes.json records the running Bun, and the recorded
 * expectations file names all four fixture sites — while every file under
 * renderers/1.0.0 through renderers/1.11.1 matches its committed blob.
 *
 * The reproduction half (each frozen version's expectations replay, source
 * drift vs 1.11.2, and the old-pin scenario proving a pinned site renders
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
const NEW_VERSION = "1.11.2";
const PREVIOUS_VERSION = "1.11.1";

const sha256 = (input: string | Uint8Array): string =>
	createHash("sha256").update(input).digest("hex");

describe("criterion 5: version constants name 1.11.2", () => {
	test("RENDERER_VERSION and modules.json agree on 1.11.2", async () => {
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

describe("criterion 5: the 1.11.2 freeze is complete and sealed", () => {
	test("closure.json seals every file and runtimes.json records this Bun", () => {
		const versionDir = join(RENDERERS, NEW_VERSION);
		expect(existsSync(join(versionDir, "render.js")), "renderers/1.11.2/render.js missing").toBe(true);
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

describe("criterion 5: frozen versions 1.0.0 through 1.11.1 match the branch base", () => {
	test("every tracked renderers/<v>/ file equals its committed blob", () => {
		const ls = spawnSync("git", ["ls-files", "-s", "--", "renderers/"], {
			encoding: "utf8",
			cwd: SKILL_DIR,
		});
		expect(ls.status).toBe(0);
		const changed: string[] = [];
		for (const line of ls.stdout.split("\n")) {
			const match = /^\d+ ([0-9a-f]{40}) \d+\t(.+)$/.exec(line);
			if (match === null) continue;
			const rel = match[2] as string;
			const version = rel.split("/")[1] as string;
			if (version === NEW_VERSION) continue;
			const hashed = spawnSync("git", ["hash-object", "--", join(SKILL_DIR, rel)], {
				encoding: "utf8",
			});
			if (hashed.status !== 0 || hashed.stdout.trim() !== match[1]) changed.push(rel);
		}
		expect(changed).toEqual([]);
	});
});
