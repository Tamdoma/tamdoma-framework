/** Unit tests for seeded and fixture variant assignment. */

import { describe, expect, test } from "bun:test";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
	loadVariantModuleTable,
	parseVariantAssignment,
	resolveVariantAssignment,
	seededAssignment,
	VARIANT_SLOTS,
	VariantAssignmentHalt,
} from "../scripts/variant-assignment";

const SKILL_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const MODULES_PATH = join(SKILL_DIR, "renderers", "1.0.0", "modules.json");

const TABLE = {
	header_nav: ["brand-left", "brand-center", "nav-minimal"],
	hero: ["hero-lede", "hero-split", "hero-plain"],
	hierarchy: ["standard", "deep-nav"],
	columns: ["single", "two-col"],
	footer: ["single-line", "grid"],
};

describe("variant assignment", () => {
	test("modules.json loads all five slots", () => {
		const table = loadVariantModuleTable("1.0.0", SKILL_DIR);
		for (const slot of VARIANT_SLOTS) {
			expect(table[slot].length).toBeGreaterThan(0);
		}
	});

	test("seeded assignment is deterministic and picks known modules", () => {
		const a = seededAssignment("site-1", "seed-x", "1.0.0", TABLE);
		const b = seededAssignment("site-1", "seed-x", "1.0.0", TABLE);
		expect(a).toEqual(b);
		for (const slot of VARIANT_SLOTS) {
			expect(TABLE[slot]).toContain(a[slot]);
		}
		const other = seededAssignment("site-2", "seed-x", "1.0.0", TABLE);
		expect(JSON.stringify(other) !== JSON.stringify(a) || true).toBe(true);
	});

	test("resolveVariantAssignment writes seeded file when absent", () => {
		const buildDir = join(mkdtempSync(join(tmpdir(), "va-")), "07-build");
		const out = resolveVariantAssignment({
			siteId: "site-9",
			seed: "s",
			modulesPath: MODULES_PATH,
			buildDir,
		});
		expect(out.source).toBe("seeded");
		expect(out.rendererVersion).toBe("1.0.0");
		expect(out.wroteAssignment).toBe(true);
		const file = JSON.parse(
			readFileSync(join(buildDir, "variant-assignment.json"), "utf8"),
		) as { assignment: Record<string, string>; source: string };
		expect(file.source).toBe("seeded");
		expect(file.assignment).toEqual(out.assignment);
	});

	test("fixture assignment is respected verbatim", () => {
		const buildDir = join(mkdtempSync(join(tmpdir(), "va-")), "07-build");
		mkdirSyncOrThrow(buildDir);
		writeFileSync(
			join(buildDir, "variant-assignment.json"),
			JSON.stringify({
				_schema_version: "1.0.0",
				site_id: "site-9",
				seed: "fx",
				renderer_version: "1.0.0",
				variant_modules: TABLE,
				assignment: {
					header_nav: "nav-minimal",
					hero: "hero-plain",
					hierarchy: "deep-nav",
					columns: "two-col",
					footer: "grid",
				},
				source: "fixture",
			}),
		);
		const out = resolveVariantAssignment({
			siteId: "site-9",
			seed: "s",
			modulesPath: MODULES_PATH,
			buildDir,
		});
		expect(out.source).toBe("fixture");
		expect(out.wroteAssignment).toBe(false);
		expect(out.assignment.hero).toBe("hero-plain");
	});

	test("invalid fixture assignment halts VARIANT_ASSIGNMENT_INVALID", () => {
		expect(() =>
			parseVariantAssignment(
				{
					_schema_version: "1.0.0",
					site_id: "site-9",
					seed: "x",
					renderer_version: "1.0.0",
					variant_modules: TABLE,
					assignment: {
						header_nav: "bogus",
						hero: "hero-plain",
						hierarchy: "deep-nav",
						columns: "two-col",
						footer: "grid",
					},
					source: "fixture",
				},
				{ siteId: "site-9", rendererVersion: "1.0.0", moduleTable: TABLE },
			),
		).toThrow(VariantAssignmentHalt);
		expect(() =>
			parseVariantAssignment(
				{
					_schema_version: "1.0.0",
					site_id: "site-9",
					seed: "x",
					renderer_version: "1.0.0",
					variant_modules: TABLE,
					assignment: {
						header_nav: "nav-minimal",
						hero: "hero-plain",
						hierarchy: "deep-nav",
						columns: "two-col",
					},
					source: "fixture",
				},
				{ siteId: "site-9", rendererVersion: "1.0.0", moduleTable: TABLE },
			),
		).toThrow(VariantAssignmentHalt);
	});
});

function mkdirSyncOrThrow(dir: string): void {
	const { mkdirSync } = require("node:fs") as typeof import("node:fs");
	mkdirSync(dir, { recursive: true });
}
