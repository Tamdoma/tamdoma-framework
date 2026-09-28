/** Unit tests for seeded, fixture and review variant assignment. */

import { describe, expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
	loadVariantModuleTable,
	parseVariantAssignment,
	resolveVariantAssignment,
	seededAssignment,
	VARIANT_MODULES,
	VARIANT_SLOTS,
	VariantAssignmentHalt,
	variantAssignmentPath,
	type VariantModuleTable,
} from "../scripts/variant-assignment";

const SKILL_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** Running renderer version (modules.json at the skill root), so hand-written
 * assignment files survive a RENDERER_VERSION bump. */
const CURRENT_VERSION = (JSON.parse(
	readFileSync(join(SKILL_DIR, "modules.json"), "utf8"),
) as { renderer_version: string }).renderer_version;

const TABLE: VariantModuleTable = {
	header_nav: ["brand-left", "brand-center", "nav-minimal"],
	hero: ["hero-lede", "hero-split", "hero-plain"],
	hierarchy: ["standard", "deep-nav"],
	columns: ["single", "two-col"],
	footer: ["single-line", "grid"],
};

/** Fake site root named by site id; 07-build is created on demand. */
function siteRoot(siteId: string): string {
	const root = join(mkdtempSync(join(tmpdir(), "va-")), siteId);
	mkdirSync(join(root, "07-build"), { recursive: true });
	return root;
}

function writeAssignment(root: string, file: unknown): void {
	writeFileSync(variantAssignmentPath(root), JSON.stringify(file));
}

const validSlots = {
	header_nav: "nav-minimal",
	hero: "hero-plain",
	hierarchy: "deep-nav",
	columns: "two-col",
	footer: "grid",
};

describe("variant assignment", () => {
	test("modules.json loads all five slots and VARIANT_MODULES is that table", () => {
		const table = loadVariantModuleTable("1.1.0");
		for (const slot of VARIANT_SLOTS) {
			expect(table[slot].length).toBeGreaterThan(0);
		}
		expect(VARIANT_MODULES).toEqual(table);
	});

	test("variantAssignmentPath resolves under 07-build", () => {
		expect(variantAssignmentPath("/tmp/site-x")).toBe(join("/tmp/site-x", "07-build", "variant-assignment.json"));
	});

	test("seeded assignment is deterministic and reads the frozen table", () => {
		const a = seededAssignment("site-1", "seed-x", "1.1.0");
		const b = seededAssignment("site-1", "seed-x", "1.1.0");
		expect(a).toEqual(b);
		expect(a.source).toBe("seed");
		expect(a.renderer_version).toBe("1.1.0");
		for (const slot of VARIANT_SLOTS) {
			expect(TABLE[slot]).toContain(a.slots[slot]);
		}
	});

	test("seeded file written by resolve parses back", async () => {
		const root = siteRoot("site-9");
		const out = await resolveVariantAssignment({ siteId: "site-9", siteRoot: root, seed: "s" });
		expect(out.wroteAssignment).toBe(true);
		const file = JSON.parse(readFileSync(variantAssignmentPath(root), "utf8")) as { source: string; slots: Record<string, string> };
		expect(file.source).toBe("seed");
		expect(file.slots).toEqual(out.assignment);
		const parsed = await parseVariantAssignment(root);
		expect(parsed.slots).toEqual(out.assignment);
	});

	test("fixture assignment is respected verbatim", async () => {
		const root = siteRoot("site-9");
		writeAssignment(root, {
			_schema_version: "1.0.0",
			site_id: "site-9",
			renderer_version: CURRENT_VERSION,
			source: "fixture",
			slots: validSlots,
		});
		const out = await resolveVariantAssignment({ siteId: "site-9", siteRoot: root, seed: "s" });
		expect(out.wroteAssignment).toBe(false);
		expect(out.assignment.hero).toBe("hero-plain");
	});

	test("review-source assignment parses", async () => {
		const root = siteRoot("site-9");
		writeAssignment(root, {
			_schema_version: "1.0.0",
			site_id: "site-9",
			renderer_version: CURRENT_VERSION,
			source: "review",
			slots: validSlots,
		});
		const parsed = await parseVariantAssignment(root);
		expect(parsed.source).toBe("review");
		const out = await resolveVariantAssignment({ siteId: "site-9", siteRoot: root, seed: "s" });
		expect(out.assignment).toEqual(validSlots);
	});

	test("unknown slot module halts VARIANT_ASSIGNMENT_INVALID", async () => {
		const root = siteRoot("site-9");
		writeAssignment(root, {
			_schema_version: "1.0.0",
			site_id: "site-9",
			renderer_version: "1.0.0",
			source: "fixture",
			slots: { ...validSlots, header_nav: "bogus" },
		});
		try {
			await parseVariantAssignment(root);
			expect.unreachable();
		} catch (error) {
			expect(error).toBeInstanceOf(VariantAssignmentHalt);
			expect((error as VariantAssignmentHalt).code).toBe("VARIANT_ASSIGNMENT_INVALID");
			expect((error as Error).message).toContain("header_nav");
			expect((error as Error).message).toContain("bogus");
		}
	});

	test("missing slot halts VARIANT_ASSIGNMENT_INVALID", async () => {
		const root = siteRoot("site-9");
		const slots = { ...validSlots } as Record<string, string>;
		delete slots.footer;
		writeAssignment(root, {
			_schema_version: "1.0.0",
			site_id: "site-9",
			renderer_version: "1.0.0",
			source: "fixture",
			slots,
		});
		await expect(parseVariantAssignment(root)).rejects.toBeInstanceOf(VariantAssignmentHalt);
	});

	test("site_id drift halts VARIANT_ASSIGNMENT_INVALID", async () => {
		const root = siteRoot("site-9");
		writeAssignment(root, {
			_schema_version: "1.0.0",
			site_id: "site-other",
			renderer_version: "1.0.0",
			source: "fixture",
			slots: validSlots,
		});
		await expect(parseVariantAssignment(root)).rejects.toBeInstanceOf(VariantAssignmentHalt);
	});

	test("old-source value halts VARIANT_ASSIGNMENT_INVALID", async () => {
		const root = siteRoot("site-9");
		writeAssignment(root, {
			_schema_version: "1.0.0",
			site_id: "site-9",
			renderer_version: "1.0.0",
			source: "seeded",
			slots: validSlots,
		});
		await expect(parseVariantAssignment(root)).rejects.toBeInstanceOf(VariantAssignmentHalt);
	});

	test("a file for a version with no frozen table halts RENDERER_VERSION_UNAVAILABLE", async () => {
		const root = siteRoot("site-9");
		writeAssignment(root, {
			_schema_version: "1.0.0",
			site_id: "site-9",
			renderer_version: "0.9.0",
			source: "seed",
			slots: validSlots,
		});
		try {
			await parseVariantAssignment(root);
			expect.unreachable();
		} catch (error) {
			expect(error).toBeInstanceOf(VariantAssignmentHalt);
			expect((error as VariantAssignmentHalt).code).toBe("RENDERER_VERSION_UNAVAILABLE");
			expect((error as Error).message).toContain("0.9.0");
		}
	});
});
