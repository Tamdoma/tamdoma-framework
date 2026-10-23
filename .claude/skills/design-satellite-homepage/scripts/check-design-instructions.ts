#!/usr/bin/env bun
// Purpose: keep the design-satellite-homepage instruction surface inside the
// steering-only contract: instructions carry industry, copy, sidecar, photos
// and direction plus the renderer's functional rules, and nothing else.
// --check-subroutines verifies site-design.md still publishes BINDING_RULE
// verbatim, the renderer-owned chrome statement and the semantic-carrier rule,
// and that no subroutine carries forbidden steering fields.
// --spec <file> rejects a unit spec carrying keys outside the declared set.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { load as loadYaml } from "js-yaml";
import { BINDING_RULE } from "../../dev-render-satellite/scripts/homepage-design-render";
import {
	SEMANTIC_SURFACE_PREFIX,
	SEMANTIC_SURFACE_ROLES,
	SEMANTIC_TEXT_PREFIX,
	SEMANTIC_TEXT_ROLES,
} from "../../_shared/schemas/semantic-carrier-contract";

const SUBROUTINES_DIR = join(import.meta.dir, "..", "subroutines");
const FORBIDDEN_TOKENS = ["style_hints", "section_list", "layout_catalog", "layout:"] as const;

const NETWORK_PLAN_KEYS = new Set(["unit", "industry", "site_ids", "directions_path", "output"]);
const SITE_KEYS = new Set(["unit", "site_id", "industry", "direction", "home_body_path", "home_display_path", "photos_path", "output_dir", "repair"]);
const REPAIR_KEYS = new Set(["reasons", "revision", "repairs_used"]);

function isRecord(value: unknown): value is Record<string, unknown> {
	return value !== null && typeof value === "object" && !Array.isArray(value);
}

function usage(): never {
	process.stderr.write(
		"usage: check-design-instructions.ts --check-subroutines\n" +
			"       check-design-instructions.ts --spec <file>\n"
	);
	process.exit(2);
}

function fail(name: string, detail: string): string {
	return `FAIL ${name}: ${detail}`;
}

function readSubroutine(rel: string): string {
	const path = join(SUBROUTINES_DIR, rel);
	try {
		return readFileSync(path, "utf8");
	} catch {
		throw new Error(`missing subroutine file: ${path}`);
	}
}

function checkSubroutines(): string[] {
	const failures: string[] = [];

	const siteDesign = readSubroutine(join("units", "site-design.md"));
	const fencedBlocks = [...siteDesign.matchAll(/```[^\n]*\n([\s\S]*?)\n```/g)].map((match) => match[1]);
	if (!fencedBlocks.includes(BINDING_RULE)) {
		failures.push(fail("site-design", "units/site-design.md: no fenced block equals BINDING_RULE verbatim"));
	}
	for (const role of SEMANTIC_SURFACE_ROLES) {
		if (!siteDesign.includes(SEMANTIC_SURFACE_PREFIX + role)) {
			failures.push(fail("site-design", `units/site-design.md: missing semantic-carrier class ${SEMANTIC_SURFACE_PREFIX + role}`));
		}
	}
	for (const role of SEMANTIC_TEXT_ROLES) {
		if (!siteDesign.includes(SEMANTIC_TEXT_PREFIX + role)) {
			failures.push(fail("site-design", `units/site-design.md: missing semantic-carrier class ${SEMANTIC_TEXT_PREFIX + role}`));
		}
	}
	for (const needle of ["renderer owns", "<head>", "chrome", "favicon"] as const) {
		if (!siteDesign.includes(needle)) {
			failures.push(fail("site-design", `units/site-design.md: renderer-owned head/chrome statement missing (${needle})`));
		}
	}

	// site-design.md is the file that shapes every design — it is the
	// highest-risk drift target and stays inside the same scan.
	for (const rel of [join("units", "site-design.md"), join("units", "network-plan.md"), join("repairs", "site-design-repair.md")] as const) {
		const name = rel.split("/").pop()!.replace(/\.md$/, "");
		const content = readSubroutine(rel);
		for (const token of FORBIDDEN_TOKENS) {
			if (content.includes(token)) {
				failures.push(fail(name, `subroutines/${rel}: forbidden steering token ${token}`));
			}
		}
	}

	return failures;
}

function checkSpec(path: string): string[] {
	const failures: string[] = [];
	const value: unknown = loadYaml(readFileSync(path, "utf8"));
	if (!isRecord(value)) {
		return [fail("spec", `${path}: expected a YAML mapping`)];
	}
	const allowed = value.unit === "network-plan" ? NETWORK_PLAN_KEYS : value.unit === "site" ? SITE_KEYS : null;
	if (allowed === null) {
		return [fail("spec", `${path}: unit must be 'network-plan' or 'site', got ${JSON.stringify(value.unit)}`)];
	}
	for (const key of Object.keys(value)) {
		if (!allowed.has(key)) {
			failures.push(fail("spec", `${path}: undeclared spec key ${key}`));
		}
	}
	const repair = value.repair;
	if (value.unit === "site" && repair !== undefined && repair !== null) {
		if (!isRecord(repair)) {
			failures.push(fail("spec", `${path}: repair must be a mapping or null`));
		} else {
			for (const key of Object.keys(repair)) {
				if (!REPAIR_KEYS.has(key)) {
					failures.push(fail("spec", `${path}: undeclared repair key ${key}`));
				}
			}
		}
	}
	return failures;
}

const args = process.argv.slice(2);
if (args.length === 1 && args[0] === "--check-subroutines") {
	const failures = checkSubroutines();
	if (failures.length > 0) {
		for (const line of failures) process.stderr.write(line + "\n");
		process.exit(1);
	}
	process.stdout.write("OK site-design\nOK network-plan\nOK site-design-repair\n");
	process.exit(0);
}
if (args.length === 2 && args[0] === "--spec") {
	const failures = checkSpec(args[1]);
	if (failures.length > 0) {
		for (const line of failures) process.stderr.write(line + "\n");
		process.exit(1);
	}
	process.exit(0);
}
usage();
