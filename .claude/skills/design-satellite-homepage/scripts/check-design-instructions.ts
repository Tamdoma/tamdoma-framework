#!/usr/bin/env bun
// Purpose: keep the design-satellite-homepage instruction surface inside the
// steering-only contract: instructions carry industry, copy, sidecar, photos,
// direction and kinds, and nothing else. The package rules reach the designer
// printed once by the context builder from SITE_PACKAGE_RULES — no subroutine
// carries a copy (site-package-rules-context.test.ts).
// --check-subroutines verifies site-design.md and site-design-repair.md load
// the vendored frontend-design skill, that network-plan.md names the
// directions check, and that no subroutine carries forbidden steering fields.
// --spec <file> rejects a unit spec carrying keys outside the declared set.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { load as loadYaml } from "js-yaml";
import { SITE_DESIGN_CONSTRAINT_OVERRIDE, SITE_DESIGN_CONSTRAINT_RULE } from "../../_shared/libraries/site-design-constraint";
import { ARRANGEMENT_SPREAD_NOTE, DIRECTION_SPREAD_NOTE } from "./check-homepage-directions";

const DEFAULT_SUBROUTINES_DIR = join(import.meta.dir, "..", "subroutines");
// Steering tokens count only in key position: the instructions name them
// inside the sentence forbidding them, so the scan requires the YAML-key
// shape (token followed by a colon).
const FORBIDDEN_TOKENS = ["style_hints:", "section_list:", "layout_catalog:", "layout:"] as const;
const VENDORED_SKILL = "_shared/libraries/frontend-design/SKILL.md";

const NETWORK_PLAN_KEYS = new Set(["unit", "industry", "site_ids", "constraints", "directions_path", "output", "network_root", "generation", "violations"]);
const SITE_KEYS = new Set(["unit", "site_id", "industry", "direction", "constraint", "kinds", "sitemap_path", "chrome_path", "bodies_dir", "home_display_path", "photos_path", "site_root", "output_dir", "cycle", "revision", "repairs_used", "repair_cycle_id", "repair", "redesign", "client_link_placement", "contact_profile", "lockup", "pinning", "arrangements"]);
const REPAIR_KEYS = new Set(["reasons", "revision", "repairs_used", "kind"]);
const REDESIGN_KEYS = new Set(["replaced_revision", "operator_reason", "gate_reasons"]);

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

function readSubroutine(dir: string, rel: string): string {
	const path = join(dir, rel);
	try {
		return readFileSync(path, "utf8");
	} catch {
		throw new Error(`missing subroutine file: ${path}`);
	}
}

export function checkSubroutines(dir: string = DEFAULT_SUBROUTINES_DIR): string[] {
	const failures: string[] = [];

	for (const rel of [join("units", "site-design.md"), join("repairs", "site-design-repair.md")] as const) {
		const name = rel.split("/").pop()!.replace(/\.md$/, "");
		const content = readSubroutine(dir, rel);
		if (!content.includes(VENDORED_SKILL)) {
			failures.push(fail(name, `subroutines/${rel}: missing vendored skill reference ${VENDORED_SKILL}`));
		}
		// network-design-draw: the drawn-constraint rule and its override
		// clause are authored once in site-design-constraint.ts and carried
		// verbatim by the writer and repair subroutines.
		if (!content.includes(SITE_DESIGN_CONSTRAINT_RULE)) {
			failures.push(fail(name, `subroutines/${rel}: missing the design constraint rule text verbatim`));
		}
		if (!content.includes(SITE_DESIGN_CONSTRAINT_OVERRIDE)) {
			failures.push(fail(name, `subroutines/${rel}: missing the design constraint override clause verbatim`));
		}
	}

	const networkPlan = readSubroutine(dir, join("units", "network-plan.md"));
	if (!networkPlan.includes("check-homepage-directions.ts")) {
		failures.push(fail("network-plan", "units/network-plan.md: missing check-homepage-directions.ts"));
	}
	// satellite-spread-copy: both spread notes are authored once in
	// check-homepage-directions.ts; network-plan.md must carry each
	// verbatim.
	if (!networkPlan.includes(DIRECTION_SPREAD_NOTE)) {
		failures.push(fail("network-plan", "units/network-plan.md: missing the directions spread note text verbatim"));
	}
	if (!networkPlan.includes(ARRANGEMENT_SPREAD_NOTE)) {
		failures.push(fail("network-plan", "units/network-plan.md: missing the arrangement spread note text verbatim"));
	}
	// network-design-draw: network-plan is a writer too — the same verbatim
	// pair keeps plan and sites bound to the one rule definition.
	if (!networkPlan.includes(SITE_DESIGN_CONSTRAINT_RULE)) {
		failures.push(fail("network-plan", "units/network-plan.md: missing the design constraint rule text verbatim"));
	}
	if (!networkPlan.includes(SITE_DESIGN_CONSTRAINT_OVERRIDE)) {
		failures.push(fail("network-plan", "units/network-plan.md: missing the design constraint override clause verbatim"));
	}

	// site-design.md is the file that shapes every design — it is the
	// highest-risk drift target and stays inside the same scan.
	for (const rel of [join("units", "site-design.md"), join("units", "network-plan.md"), join("repairs", "site-design-repair.md")] as const) {
		const name = rel.split("/").pop()!.replace(/\.md$/, "");
		const content = readSubroutine(dir, rel);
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
	// network-design-draw: a site spec must carry its drawn constraint and
	// a network-plan spec every config site's constraints, so the writers
	// see the same shortlists and intervals the save check recomputes; a
	// spec written without them is refused here, never silently defaulted.
	if (value.unit === "site" && value.constraint === undefined) {
		failures.push(fail("spec", `${path}: missing constraint block`));
	}
	if (value.unit === "network-plan" && value.constraints === undefined) {
		failures.push(fail("spec", `${path}: missing constraints map`));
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
	const redesign = value.redesign;
	if (value.unit === "site" && redesign !== undefined) {
		if (!isRecord(redesign)) {
			failures.push(fail("spec", `${path}: redesign must be a mapping`));
		} else {
			for (const key of Object.keys(redesign)) {
				if (!REDESIGN_KEYS.has(key)) {
					failures.push(fail("spec", `${path}: undeclared redesign key ${key}`));
				}
			}
		}
	}
	return failures;
}

if (import.meta.main) {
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
}
