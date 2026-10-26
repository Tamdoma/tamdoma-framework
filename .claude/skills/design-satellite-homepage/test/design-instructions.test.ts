import { describe, expect, test } from "bun:test";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { SITE_PACKAGE_RULES } from "../../_shared/libraries/site-design";

const SCRIPT = join(import.meta.dir, "..", "scripts", "check-design-instructions.ts");
const SUBROUTINES = join(import.meta.dir, "..", "subroutines");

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
kinds:
  home: operatory-tour hero with calm instrumentation labels
  service: procedure explainer with numbered tray cards
sitemap_path: 03-ia/sitemap.json
chrome_path: 04-content/chrome.json
bodies_dir: 04-content/pages
home_display_path: 04-content/home-display.json
photos_path: 06-images/photos.json
site_root: /seo/satellite-network/net/site-1
output_dir: 05-design-system/site-design
cycle: 1
revision: 1
repairs_used: 0
`;

describe("check-design-instructions", () => {
	test("the subroutines' rule block equals SITE_PACKAGE_RULES verbatim", () => {
		const result = run(["--check-subroutines"]);
		expect(result.status).toBe(0);
		expect(result.stdout).toContain("site-design");
	});

	test("site-design.ts names every SITE_PACKAGE_ rule inside SITE_PACKAGE_RULES", () => {
		// The agreement fails when either side changes alone: a new validator
		// literal not stated in the export is caught here; prose drift in the
		// export is caught by the fenced-block check above.
		const source = readFileSync(join(import.meta.dir, "..", "..", "_shared", "libraries", "site-design.ts"), "utf8");
		const literals = [...new Set([...source.matchAll(/\bSITE_PACKAGE_[A-Z_]+\b/g)].map((match) => match[0]))]
			.filter((literal) => literal !== "SITE_PACKAGE_RULES");
		for (const literal of literals) {
			expect(SITE_PACKAGE_RULES).toContain(literal);
		}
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

	test("the instructions point the session at the real save check", () => {
		const subroutine = readFileSync(join(SUBROUTINES, "units", "site-design.md"), "utf8");
		expect(subroutine).toContain("check-site-design.ts");
	});
});
