/** Unit tests for seeded, fixture and review variant assignment. */

import { describe, expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
	assignNetworkPairs,
	ensureNetworkAssignments,
	loadVariantModuleFile,
	loadVariantModuleTable,
	ownModulesPath,
	parseVariantAssignment,
	resolveVariantAssignment,
	seededAssignment,
	VARIANT_MODULES,
	VARIANT_SLOTS,
	VariantAssignmentHalt,
	variantAssignmentPath,
	type VariantModuleTable,
} from "../scripts/variant-assignment";
import { RENDERED_MODULES } from "../scripts/render-page";

const SKILL_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** Version of the renderer running these tests; fixture files must target it to resolve. */
const CURRENT_VERSION = loadVariantModuleFile(ownModulesPath()).rendererVersion;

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
		const table = loadVariantModuleTable(CURRENT_VERSION);
		for (const slot of VARIANT_SLOTS) {
			expect(table[slot].length).toBeGreaterThan(0);
		}
		expect(VARIANT_MODULES).toEqual(table);
	});

	test("variantAssignmentPath resolves under 07-build", () => {
		expect(variantAssignmentPath("/tmp/site-x")).toBe(join("/tmp/site-x", "07-build", "variant-assignment.json"));
	});

	test("seeded assignment is deterministic and reads the frozen table", () => {
		const a = seededAssignment("site-1", "seed-x", "1.2.0");
		const b = seededAssignment("site-1", "seed-x", "1.2.0");
		expect(a).toEqual(b);
		expect(a.source).toBe("seed");
		expect(a.renderer_version).toBe("1.2.0");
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

	test("every drawable module has a render case in render-page", () => {
		const table = loadVariantModuleTable(CURRENT_VERSION);
		for (const slot of VARIANT_SLOTS) {
			for (const id of table[slot]) {
				expect(RENDERED_MODULES[slot] as readonly string[], slot + ":" + id).toContain(id);
			}
		}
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

const pairKey = (pair: { first: string; second: string }) => pair.first + "|" + pair.second;

describe("assignNetworkPairs", () => {
	const HEROS = TABLE.hero;
	const COLS = TABLE.columns;
	const PAIR_COUNT = HEROS.length * COLS.length;

	const ids = (n: number): string[] =>
		Array.from({ length: n }, (_, index) => "s-" + String(index + 1).padStart(2, "0"));

	test("N<=6 sites get distinct (hero, columns) pairs", () => {
		for (const n of [1, 3, 6]) {
			const pairs = assignNetworkPairs(ids(n), "net|1.0.1", HEROS, COLS, new Set(), "hero x columns");
			expect(pairs.size).toBe(n);
			const keys = [...pairs.values()].map(pairKey);
			expect(new Set(keys).size).toBe(n);
			for (const pair of pairs.values()) {
				expect(HEROS).toContain(pair.first);
				expect(COLS).toContain(pair.second);
			}
		}
	});

	test("more sites than the hero x columns pool halts VARIANT_SPREAD_EXHAUSTED naming pool size and site count", () => {
		try {
			assignNetworkPairs(ids(7), "net|1.0.1", HEROS, COLS, new Set(), "hero x columns");
			expect.unreachable();
		} catch (error) {
			expect(error).toBeInstanceOf(VariantAssignmentHalt);
			expect((error as VariantAssignmentHalt).code).toBe("VARIANT_SPREAD_EXHAUSTED");
			expect((error as Error).message).toContain("hero x columns");
			expect((error as Error).message).toContain(String(PAIR_COUNT));
			expect((error as Error).message).toContain("7");
		}
	});

	test("every pair already occupied halts VARIANT_SPREAD_EXHAUSTED instead of reusing one", () => {
		const occupied = new Set<string>();
		for (const hero of HEROS) for (const columns of COLS) occupied.add(hero + "|" + columns);
		try {
			assignNetworkPairs(ids(1), "net|1.0.1", HEROS, COLS, occupied, "hero x columns");
			expect.unreachable();
		} catch (error) {
			expect(error).toBeInstanceOf(VariantAssignmentHalt);
			expect((error as VariantAssignmentHalt).code).toBe("VARIANT_SPREAD_EXHAUSTED");
		}
	});

	test("same inputs produce the same map (rerun identity); different seeds may rotate", () => {
		const a = assignNetworkPairs(ids(5), "net|1.0.1", HEROS, COLS, new Set(), "hero x columns");
		const b = assignNetworkPairs(ids(5), "net|1.0.1", HEROS, COLS, new Set(), "hero x columns");
		expect([...a.entries()]).toEqual([...b.entries()]);
		const c = assignNetworkPairs(ids(5), "net|9.9.9", HEROS, COLS, new Set(), "hero x columns");
		expect(c.size).toBe(5);
	});

	test("occupied pairs are probed around", () => {
		const occupied = new Set<string>();
		for (const hero of HEROS.slice(0, 1)) for (const columns of COLS) occupied.add(hero + "|" + columns);
		const pairs = assignNetworkPairs(ids(4), "net|1.0.1", HEROS, COLS, occupied, "hero x columns");
		for (const pair of pairs.values()) expect(occupied.has(pairKey(pair))).toBe(false);
		expect(new Set([...pairs.values()].map(pairKey)).size).toBe(4);
	});
});

describe("new-version table spreads 15 sites", () => {
	// The table the proofs iterate is the skill-root modules.json file (the new
	// version's), never loadVariantModuleTable — while renderer_version still
	// names a shipped version, that API resolves the old frozen copy.
	const table = loadVariantModuleFile(join(SKILL_DIR, "modules.json")).moduleTable;
	const siteIds = Array.from({ length: 15 }, (_, i) => `site-${i + 1}`);

	test("hero x columns and header_nav x footer pools each hold at least 16 pairs", () => {
		const mainPool = table.hero.length * table.columns.length;
		const chromePool = table.header_nav.length * table.footer.length;
		expect(mainPool, `hero(${table.hero.length}) x columns(${table.columns.length})`).toBeGreaterThanOrEqual(16);
		expect(chromePool, `header_nav(${table.header_nav.length}) x footer(${table.footer.length})`).toBeGreaterThanOrEqual(16);
	});

	test("assignNetworkPairs gives 15 sites distinct pairs on both axes without halting", () => {
		const main = assignNetworkPairs(siteIds, "net-pool|main", table.hero, table.columns, new Set(), "hero x columns");
		const chrome = assignNetworkPairs(siteIds, "net-pool|chrome", table.header_nav, table.footer, new Set(), "header_nav x footer");
		expect(main.size).toBe(15);
		expect(chrome.size).toBe(15);
		expect(new Set([...main.values()].map(pairKey)).size).toBe(15);
		expect(new Set([...chrome.values()].map(pairKey)).size).toBe(15);
		expect([...main.keys()].sort()).toEqual([...siteIds].sort());
		expect([...chrome.keys()].sort()).toEqual([...siteIds].sort());
	});
});

describe("ensureNetworkAssignments", () => {
	const ids4 = ["s-1", "s-2", "s-3", "s-4"];

	function seedTarget(siteId: string): { siteId: string; siteRoot: string; rendererVersion: string } {
		const root = siteRoot(siteId);
		writeSitemapSeed(root, "sitemap-seed");
		return { siteId, siteRoot: root, rendererVersion: "1.0.1" };
	}

	test("writes only missing files, source seed, distinct (hero, columns) and (header_nav, footer) pairs; rerun writes nothing", async () => {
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
		const chromePairs: string[] = [];
		for (const target of targets) {
			const parsed = await parseVariantAssignment(target.siteRoot);
			expect(parsed.source).toBe("seed");
			expect(parsed.renderer_version).toBe("1.0.1");
			const seeded = seededAssignment(target.siteId, "sitemap-seed", "1.0.1");
			expect(parsed.slots.hierarchy).toBe(seeded.slots.hierarchy);
			pairs.push(parsed.slots.hero + "|" + parsed.slots.columns);
			chromePairs.push(parsed.slots.header_nav + "|" + parsed.slots.footer);
		}
		expect(new Set(pairs).size).toBe(4);
		expect(new Set(chromePairs).size).toBe(4);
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
		const takenPair = validSlots.hero + "|" + validSlots.columns;
		const takenChrome = validSlots.header_nav + "|" + validSlots.footer;
		for (const target of [targets[0]!, targets[2]!, targets[3]!]) {
			const parsed = await parseVariantAssignment(target.siteRoot);
			expect(parsed.slots.hero + "|" + parsed.slots.columns).not.toBe(takenPair);
			expect(parsed.slots.header_nav + "|" + parsed.slots.footer).not.toBe(takenChrome);
		}
	});

	test("a recorded (hero, columns) pair is skipped for fresh sites on the same version", async () => {
		const targets = ids4.map(seedTarget);
		writeAssignment(targets[0]!.siteRoot, {
			_schema_version: "1.0.0",
			site_id: "s-1",
			renderer_version: "1.0.1",
			source: "review",
			slots: { ...validSlots, hero: "hero-plain", columns: "two-col" },
		});
		const rootFor = new Map(targets.map((target) => [target.siteId, target.siteRoot]));
		await ensureNetworkAssignments({
			networkId: "net-u2-d",
			configSiteIds: ids4,
			targets,
			siteRootFor: (siteId: string): string => rootFor.get(siteId) ?? join(tmpdir(), "vg-no-such-site"),
		});
		for (const target of targets.slice(1)) {
			const parsed = await parseVariantAssignment(target.siteRoot);
			expect(parsed.slots.hero + "|" + parsed.slots.columns).not.toBe("hero-plain|two-col");
		}
	});

	test("a recorded (header_nav, footer) pair is skipped for fresh sites on the same version", async () => {
		const targets = ids4.map(seedTarget);
		writeAssignment(targets[0]!.siteRoot, {
			_schema_version: "1.0.0",
			site_id: "s-1",
			renderer_version: "1.0.1",
			source: "review",
			slots: { ...validSlots, header_nav: "brand-left", footer: "grid" },
		});
		const rootFor = new Map(targets.map((target) => [target.siteId, target.siteRoot]));
		await ensureNetworkAssignments({
			networkId: "net-u2-f",
			configSiteIds: ids4,
			targets,
			siteRootFor: (siteId: string): string => rootFor.get(siteId) ?? join(tmpdir(), "vg-no-such-site"),
		});
		for (const target of targets.slice(1)) {
			const parsed = await parseVariantAssignment(target.siteRoot);
			expect(parsed.slots.header_nav + "|" + parsed.slots.footer).not.toBe("brand-left|grid");
		}
	});

	test("main pool exhausted by recorded pairs halts VARIANT_SPREAD_EXHAUSTED at plan and writes nothing", async () => {
		const table = loadVariantModuleTable("1.0.1");
		const pairs = table.hero.flatMap((hero) => table.columns.map((columns) => hero + "|" + columns));
		const holderIds = pairs.map((_, index) => "h-" + index);
		const targets = [
			...pairs.map((pair, index) => {
				const [hero, columns] = pair.split("|") as [string, string];
				const target = seedTarget(holderIds[index] as string);
				writeAssignment(target.siteRoot, {
					_schema_version: "1.0.0",
					site_id: holderIds[index],
					renderer_version: "1.0.1",
					source: "review",
					slots: { ...validSlots, hero, columns },
				});
				return target;
			}),
			seedTarget("m-1"),
			seedTarget("m-2"),
		];
		const rootFor = new Map(targets.map((target) => [target.siteId, target.siteRoot]));
		try {
			await ensureNetworkAssignments({
				networkId: "net-u2-e",
				configSiteIds: [...holderIds, "m-1", "m-2"],
				targets,
				siteRootFor: (siteId: string): string => rootFor.get(siteId) ?? join(tmpdir(), "vg-no-such-site"),
			});
			expect.unreachable();
		} catch (error) {
			expect(error).toBeInstanceOf(VariantAssignmentHalt);
			expect((error as VariantAssignmentHalt).code).toBe("VARIANT_SPREAD_EXHAUSTED");
			expect((error as Error).message).toContain("hero x columns");
			expect((error as Error).message).toContain(String(pairs.length));
			expect((error as Error).message).toContain("2");
		}
		expect(existsSync(variantAssignmentPath(targets[pairs.length]!.siteRoot))).toBe(false);
		expect(existsSync(variantAssignmentPath(targets[pairs.length + 1]!.siteRoot))).toBe(false);
	});

	test("chrome pool exhausted by recorded pairs halts VARIANT_SPREAD_EXHAUSTED naming header_nav x footer", async () => {
		const table = loadVariantModuleTable("1.0.1");
		// All six chrome pairs recorded but only one main pair taken, so the
		// main check passes and the chrome check is the one that halts.
		const chromePairs = table.header_nav.flatMap((headerNav) => table.footer.map((footer) => headerNav + "|" + footer));
		const holderIds = chromePairs.map((_, index) => "c-" + index);
		const targets = [
			...chromePairs.map((pair, index) => {
				const [headerNav, footer] = pair.split("|") as [string, string];
				const target = seedTarget(holderIds[index] as string);
				writeAssignment(target.siteRoot, {
					_schema_version: "1.0.0",
					site_id: holderIds[index],
					renderer_version: "1.0.1",
					source: "review",
					slots: { ...validSlots, hero: "hero-plain", columns: "two-col", header_nav: headerNav, footer },
				});
				return target;
			}),
			seedTarget("m-1"),
			seedTarget("m-2"),
		];
		const rootFor = new Map(targets.map((target) => [target.siteId, target.siteRoot]));
		try {
			await ensureNetworkAssignments({
				networkId: "net-u2-g",
				configSiteIds: [...holderIds, "m-1", "m-2"],
				targets,
				siteRootFor: (siteId: string): string => rootFor.get(siteId) ?? join(tmpdir(), "vg-no-such-site"),
			});
			expect.unreachable();
		} catch (error) {
			expect(error).toBeInstanceOf(VariantAssignmentHalt);
			expect((error as VariantAssignmentHalt).code).toBe("VARIANT_SPREAD_EXHAUSTED");
			expect((error as Error).message).toContain("header_nav x footer");
			expect((error as Error).message).toContain(String(chromePairs.length));
			expect((error as Error).message).toContain("2");
		}
		expect(existsSync(variantAssignmentPath(targets[chromePairs.length]!.siteRoot))).toBe(false);
		expect(existsSync(variantAssignmentPath(targets[chromePairs.length + 1]!.siteRoot))).toBe(false);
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
