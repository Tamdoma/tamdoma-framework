import { describe, expect, test } from "bun:test";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const SCRIPT = join(import.meta.dir, "..", "scripts", "fetch-font.ts");
const FIXTURES = join(import.meta.dir, "fixtures");

// Replays the recorded Fontsource response (fixtures/fontsource-fraunces.json,
// recorded 2026-10-23) instead of hitting the network: this leaf never pays or
// depends on the live API for its proofs.
function fixtureEnv(designDir: string): NodeJS.ProcessEnv {
	return {
		...process.env,
		DESIGN_FONT_FIXTURES_DIR: FIXTURES,
		DESIGN_FONT_OUT_DIR: designDir,
	};
}

function run(args: string[], env: NodeJS.ProcessEnv): { status: number; out: string } {
	const result = spawnSync("bun", [SCRIPT, ...args], { encoding: "utf8", env });
	return {
		status: result.status ?? 1,
		out: `${result.stdout ?? ""}${result.stderr ?? ""}`,
	};
}

describe("fetch-font", () => {
	test("an openly licensed font lands with LICENSE, sha256 and a manifest entry", () => {
		const dir = mkdtempSync(join(tmpdir(), "fetch-font-"));
		mkdirSync(join(dir, "fonts"), { recursive: true });
		const result = run(["fraunces", "heading", "Georgia, serif"], fixtureEnv(dir));
		expect(result.status).toBe(0);
		const fontsDir = join(dir, "fonts", "fraunces");
		expect(existsSync(join(fontsDir, "LICENSE"))).toBe(true);
		const files = readdirSync(fontsDir).filter((name) => name.endsWith(".woff2"));
		expect(files.length).toBeGreaterThan(0);
		const entry = JSON.parse(result.out);
		expect(entry.family).toBeDefined();
		expect(entry.licence).toBeDefined();
		expect(entry.files.every((file: { sha256: string }) => file.sha256.length === 64)).toBe(true);
	});

	test("a closed licence refuses before writing anything", () => {
		// metropolis is recorded Unlicense (fixtures/fontsource-metropolis.json,
		// recorded 2026-10-23): a real non-open entry from the same v1 index.
		const dir = mkdtempSync(join(tmpdir(), "fetch-font-"));
		const result = run(["metropolis", "body", "sans-serif"], fixtureEnv(dir));
		expect(result.status).toBe(1);
		expect(result.out.toLowerCase()).toContain("licence");
		expect(existsSync(join(dir, "fonts"))).toBe(false);
	});

	test("existing files skip the fetch entirely", () => {
		const dir = mkdtempSync(join(tmpdir(), "fetch-font-"));
		mkdirSync(join(dir, "fonts"), { recursive: true });
		expect(run(["fraunces", "heading", "Georgia, serif"], fixtureEnv(dir)).status).toBe(0);
		const firstMtime = readdirSync(join(dir, "fonts", "fraunces")).map((name) => name).sort();
		// Second run: fixture env points at an empty fixtures dir to simulate
		// "no network would ever be consulted" — the script must not fetch.
		const env = { ...fixtureEnv(dir), DESIGN_FONT_FIXTURES_DIR: mkdtempSync(join(tmpdir(), "empty-")) };
		expect(run(["fraunces", "heading", "Georgia, serif"], env).status).toBe(0);
		expect(readdirSync(join(dir, "fonts", "fraunces")).sort()).toEqual(firstMtime);
	});
});
