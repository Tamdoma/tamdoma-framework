/** Unit tests for seeded, fixture and review variant assignment. */

import { describe, expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
	assignNetworkPairs,
	ensureNetworkAssignments,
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

/** Sitemap seed like the render surface expects: 03-ia/sitemap.json seed else site id. */
function writeSitemapSeed(root: string, seed: string): void {
	mkdirSync(join(root, "03-ia"), { recursive: true });
	writeFileSync(join(root, "03-ia", "sitemap.json"), JSON.stringify({ seed }));
}

const pairKey = (pair: { header_nav: string; hero: string }) => pair.header_nav + "|" + pair.hero;

describe("assignNetworkPairs", () => {
	const HEADERS = TABLE.header_nav;
	const HEROS = TABLE.hero;
	const PAIR_COUNT = HEADERS.length * HEROS.length;

	const ids = (n: number): string[] =>
		Array.from({ length: n }, (_, index) => "s-" + String(index + 1).padStart(2, "0"));

	test("N<=9 sites get distinct (header_nav, hero) pairs", () => {
		for (const n of [1, 3, 9]) {
			const pairs = assignNetworkPairs(ids(n), "net|1.0.1", HEADERS, HEROS, new Set());
			expect(pairs.size).toBe(n);
			const keys = [...pairs.values()].map(pairKey);
			expect(new Set(keys).size).toBe(n);
			for (const pair of pairs.values()) {
				expect(HEADERS).toContain(pair.header_nav);
				expect(HEROS).toContain(pair.hero);
			}
		}
	});

	test("N in 10..18 covers every pair before reuse", () => {
		for (const n of [10, 13, 18]) {
			const pairs = assignNetworkPairs(ids(n), "net|1.0.1", HEADERS, HEROS, new Set());
			const counts = new Map<string, number>();
			for (const pair of pairs.values()) counts.set(pairKey(pair), (counts.get(pairKey(pair)) ?? 0) + 1);
			expect(counts.size).toBe(PAIR_COUNT);
			expect(Math.max(...counts.values())).toBe(2);
		}
	});

	test("same inputs produce the same map (rerun identity); different seeds may rotate", () => {
		const a = assignNetworkPairs(ids(5), "net|1.0.1", HEADERS, HEROS, new Set());
		const b = assignNetworkPairs(ids(5), "net|1.0.1", HEADERS, HEROS, new Set());
		expect([...a.entries()]).toEqual([...b.entries()]);
		const c = assignNetworkPairs(ids(5), "net|9.9.9", HEADERS, HEROS, new Set());
		expect(c.size).toBe(5);
	});

	test("occupied pairs are probed around", () => {
		const occupied = new Set<string>();
		for (const h of HEADERS) for (const e of HEROS.slice(0, 1)) occupied.add(h + "|" + e);
		const pairs = assignNetworkPairs(ids(4), "net|1.0.1", HEADERS, HEROS, occupied);
		for (const pair of pairs.values()) expect(occupied.has(pairKey(pair))).toBe(false);
		expect(new Set([...pairs.values()].map(pairKey)).size).toBe(4);
	});
});

describe("ensureNetworkAssignments", () => {
	const ids4 = ["s-1", "s-2", "s-3", "s-4"];

	function seedTarget(siteId: string): { siteId: string; siteRoot: string; rendererVersion: string } {
		const root = siteRoot(siteId);
		writeSitemapSeed(root, "sitemap-seed");
		return { siteId, siteRoot: root, rendererVersion: "1.0.1" };
	}

	test("writes only missing files, source seed, distinct pairs; rerun writes nothing", async () => {
		const targets = ids4.map(seedTarget);
		const rootFor = new Map(targets.map((target) => [target.siteId, target.siteRoot]));
		const siteRootFor = (siteId: string): string => rootFor.get(siteId) ?? join(tmpdir(), "vg-no-such-site");
		const written = await ensureNetworkAssignments({
			networkId: "net-u2-a",
			configSiteIds: [...ids4, "s-unseen"],
			targets,
			siteRootFor,
		});
		expect(written.sort()).toEqual([...ids4].sort());
		const pairs: string[] = [];
		for (const target of targets) {
			const parsed = await parseVariantAssignment(target.siteRoot);
			expect(parsed.source).toBe("seed");
			expect(parsed.renderer_version).toBe("1.0.1");
			const seeded = seededAssignment(target.siteId, "sitemap-seed", "1.0.1");
			expect(parsed.slots.hierarchy).toBe(seeded.slots.hierarchy);
			expect(parsed.slots.columns).toBe(seeded.slots.columns);
			expect(parsed.slots.footer).toBe(seeded.slots.footer);
			pairs.push(parsed.slots.header_nav + "|" + parsed.slots.hero);
		}
		expect(new Set(pairs).size).toBe(4);
		const again = await ensureNetworkAssignments({
			networkId: "net-u2-a",
			configSiteIds: [...ids4, "s-unseen"],
			targets,
			siteRootFor,
		});
		expect(again).toEqual([]);
	});

	test("recorded files are preserved verbatim and their pairs stay occupied", async () => {
		const targets = ids4.map(seedTarget);
		const recorded = {
			_schema_version: "1.0.0",
			site_id: "s-2",
			renderer_version: "1.0.1",
			source: "review",
			slots: validSlots,
		};
		writeAssignment(targets[1]!.siteRoot, recorded);
		const before = readFileSync(variantAssignmentPath(targets[1]!.siteRoot), "utf8");
		const rootForB = new Map(targets.map((target) => [target.siteId, target.siteRoot]));
		const written = await ensureNetworkAssignments({
			networkId: "net-u2-b",
			configSiteIds: ids4,
			targets,
			siteRootFor: (siteId: string): string => rootForB.get(siteId) ?? join(tmpdir(), "vg-no-such-site"),
		});
		expect(written.sort()).toEqual(["s-1", "s-3", "s-4"]);
		expect(readFileSync(variantAssignmentPath(targets[1]!.siteRoot), "utf8")).toBe(before);
		const takenPair = validSlots.header_nav + "|" + validSlots.hero;
		for (const target of [targets[0]!, targets[2]!, targets[3]!]) {
			const parsed = await parseVariantAssignment(target.siteRoot);
			expect(parsed.slots.header_nav + "|" + parsed.slots.hero).not.toBe(takenPair);
		}
	});

	test("files on another renderer version and unparseable files do not occupy and are left alone", async () => {
		const targets = ["s-1", "s-2", "s-3"].map(seedTarget);
		writeAssignment(targets[0]!.siteRoot, {
			_schema_version: "1.0.0",
			site_id: "s-1",
			renderer_version: "1.0.0",
			source: "seed",
			slots: validSlots,
		});
		writeFileSync(variantAssignmentPath(targets[1]!.siteRoot), "{not json");
		const rootForC = new Map(targets.map((target) => [target.siteId, target.siteRoot]));
		const written = await ensureNetworkAssignments({
			networkId: "net-u2-c",
			configSiteIds: ["s-1", "s-2", "s-3"],
			targets,
			siteRootFor: (siteId: string): string => rootForC.get(siteId) ?? join(tmpdir(), "vg-no-such-site"),
		});
		expect(written).toEqual(["s-3"]);
		expect(readFileSync(variantAssignmentPath(targets[1]!.siteRoot), "utf8")).toBe("{not json");
		const oldFile = JSON.parse(readFileSync(variantAssignmentPath(targets[0]!.siteRoot), "utf8")) as { renderer_version: string };
		expect(oldFile.renderer_version).toBe("1.0.0");
	});
});
