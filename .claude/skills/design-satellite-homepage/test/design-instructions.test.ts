import { describe, expect, test } from "bun:test";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { BINDING_RULE } from "../../dev-render-satellite/scripts/homepage-design-render";

const SCRIPT = join(import.meta.dir, "..", "scripts", "check-design-instructions.ts");

function run(args: string[]): { status: number; stdout: string; stderr: string } {
	const result = spawnSync("bun", [SCRIPT, ...args], { encoding: "utf8" });
	return {
		status: result.status ?? 1,
		stdout: result.stdout ?? "",
		stderr: result.stderr ?? "",
	};
}

const VALID_SPEC = `unit: site
site_id: site-1
industry: dental clinics
direction: mid-century editorial restraint with clinical precision
home_body_path: 07-content/home/body.md
home_display_path: 04-content/home-display.json
photos_path: 07-assets/photos.json
output_dir: 05-design-system/homepage-design
`;

describe("check-design-instructions", () => {
	test("published rule text in site-design.md matches BINDING_RULE verbatim", () => {
		const result = run(["--check-subroutines"]);
		expect(result.status).toBe(0);
		expect(result.stdout).toContain("site-design");
	});

	test("a spec file carrying only declared fields passes", () => {
		const dir = mkdtempSync(join(tmpdir(), "design-spec-"));
		const spec = join(dir, "site-1-spec.yaml");
		writeFileSync(spec, VALID_SPEC);
		const result = run(["--spec", spec]);
		expect(result.status).toBe(0);
	});

	test("a spec file with a forbidden undeclared field fails", () => {
		const dir = mkdtempSync(join(tmpdir(), "design-spec-"));
		const spec = join(dir, "site-1-spec.yaml");
		writeFileSync(spec, VALID_SPEC + "style_hints: [minimal grid, serif accent]\n");
		const result = run(["--spec", spec]);
		expect(result.status).toBe(1);
		expect(result.stdout + result.stderr).toContain("style_hints");
	});

	test("BINDING_RULE exists and names the h1 binding", () => {
		expect(BINDING_RULE).toContain("display.headline");
	});
});
