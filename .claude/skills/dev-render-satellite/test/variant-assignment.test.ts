/** Unit tests for seeded, fixture and review variant assignment. */

import { describe, expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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
	siteThemeModeForId,
	VARIANT_MODULES,
	VARIANT_SLOTS,
	VariantAssignmentHalt,
	variantAssignmentPath,
	type VariantModuleTable,
} from "../scripts/variant-assignment";
import { RENDERER_VERSION, resolveTargetVersions } from "../scripts/render-sites";
import { loadProfilePool } from "../scripts/profiles";
import { packageNav } from "../scripts/site-package-render";
import type { SiteInputs } from "../scripts/site-dist";

const SKILL_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "..");

// "Current" for the pooled lane: the newest renderers/ dir that still carries
// modules.json. The source tree ships no pooled table post-cutover (1.12.0 is
// the package line), so pooled callers only ever run inside frozen bundles —
// the newest frozen pooled renderer is the version every fixture file targets.
const CURRENT_VERSION = readdirSync(join(SKILL_DIR, "renderers"))
	.filter((name) => /^\d+\.\d+\.\d+$/.test(name) && existsSync(join(SKILL_DIR, "renderers", name, "modules.json")))
	.sort((a, b) => {
		const pa = a.split(".").map(Number);
		const pb = b.split(".").map(Number);
		for (let index = 0; index < 3; index += 1) {
			const diff = (pa[index] ?? 0) - (pb[index] ?? 0);
			if (diff !== 0) return diff;
		}
		return 0;
	})
	.pop() as string;

// The pooled renderer's profile pool: files at CURRENT_VERSION carry a known
// profile id so fixture/review records read as recorded profiled sites.
const POOL = loadProfilePool(CURRENT_VERSION);
const POOL_PROFILE = (POOL[0] as { id: string }).id;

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
	test("modules.json loads all five slots and VARIANT_MODULES is the package-line empty table", () => {
		const table = loadVariantModuleTable(CURRENT_VERSION);
		for (const slot of VARIANT_SLOTS) {
			expect(table[slot].length).toBeGreaterThan(0);
		}
		// VARIANT_MODULES reads the running renderer's own modules.json; the
		// package-line source ships none, so the exported table degrades to
		// empty. Pooled callers (resolveVariantAssignment, the frozen bundles)
		// always load the resolved version's frozen copy instead.
		expect(VARIANT_MODULES).toEqual({
			header_nav: [],
			hero: [],
			hierarchy: [],
			columns: [],
			footer: [],
		});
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
		const out = await resolveVariantAssignment({ siteId: "site-9", siteRoot: root, seed: "s", rendererVersion: CURRENT_VERSION });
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
			_schema_version: "1.1.0",
			site_id: "site-9",
			renderer_version: CURRENT_VERSION,
			source: "fixture",
			profile: POOL_PROFILE,
			slots: validSlots,
		});
		const out = await resolveVariantAssignment({ siteId: "site-9", siteRoot: root, seed: "s", rendererVersion: CURRENT_VERSION });
		expect(out.wroteAssignment).toBe(false);
		expect(out.assignment.hero).toBe("hero-plain");
		expect(out.profile?.id).toBe(POOL_PROFILE);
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
		const out = await resolveVariantAssignment({ siteId: "site-9", siteRoot: root, seed: "s", rendererVersion: CURRENT_VERSION });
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
	// The table the proofs iterate is the newest frozen pooled renderer's
	// modules.json: the source tree ships no skill-root modules.json
	// post-cutover, so the packaged-line table lives under renderers/.
	const table = loadVariantModuleTable(CURRENT_VERSION);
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
		// Protected review files on non-target sites hold five chrome pairs
		// and five distinct mains; an unprotected seed non-target holds the
		// sixth of each. Distinct mains are required: two protected holders
		// sharing a pair halt VARIANT_ASSIGNMENT_INVALID before any
		// exhaustion check.
		const chromePairs = table.header_nav.flatMap((headerNav) => table.footer.map((footer) => headerNav + "|" + footer));
		const mainPairs = table.hero.flatMap((hero) => table.columns.map((columns) => hero + "|" + columns));
		const holderIds = chromePairs.map((_, index) => "c-" + index);
		const holderRoots = new Map<string, string>();
		for (const [index, siteId] of holderIds.entries()) {
			const [headerNav, footer] = (chromePairs[index] as string).split("|") as [string, string];
			const [hero, columns] = (mainPairs[index] as string).split("|") as [string, string];
			const root = siteRoot(siteId);
			holderRoots.set(siteId, root);
			writeAssignment(root, {
				_schema_version: "1.0.0",
				site_id: siteId,
				renderer_version: "1.0.1",
				source: index === chromePairs.length - 1 ? "seed" : "review",
				slots: { hero, columns, hierarchy: validSlots.hierarchy, header_nav: headerNav, footer },
			});
		}
		// a-1 is the drawing target: an unprotected seed whose chrome pair
		// duplicates protected c-0's, so it releases chrome and finds the
		// pool full. Its main pair duplicates unprotected c-5's and wins by
		// site-id order, so a-1 keeps a main and the main dimension has no
		// uncovered target to draw for; non-targets are never marked
		// released, so c-5 stays main-covered too.
		const a1 = seedTarget("a-1");
		const [nav0, footer0] = (chromePairs[0] as string).split("|") as [string, string];
		const [hero5, columns5] = (mainPairs[mainPairs.length - 1] as string).split("|") as [string, string];
		writeAssignment(a1.siteRoot, {
			_schema_version: "1.0.0",
			site_id: "a-1",
			renderer_version: "1.0.1",
			source: "seed",
			slots: {
				hero: hero5,
				columns: columns5,
				hierarchy: validSlots.hierarchy,
				header_nav: nav0,
				footer: footer0,
			},
		});
		const rootFor = new Map([[a1.siteId, a1.siteRoot]]);
		for (const siteId of holderIds) rootFor.set(siteId, holderRoots.get(siteId) as string);
		try {
			await ensureNetworkAssignments({
				networkId: "net-u2-g",
				configSiteIds: [...holderIds, "a-1"],
				targets: [a1],
				siteRootFor: (siteId: string): string => rootFor.get(siteId) ?? join(tmpdir(), "vg-no-such-site"),
			});
			expect.unreachable();
		} catch (error) {
			expect(error).toBeInstanceOf(VariantAssignmentHalt);
			expect((error as VariantAssignmentHalt).code).toBe("VARIANT_SPREAD_EXHAUSTED");
			expect((error as Error).message).toContain("header_nav x footer");
			expect((error as Error).message).toContain(String(chromePairs.length));
		}
	});

	test("files on another renderer version and unparseable files do not occupy and are left alone", async () => {
		// Non-targets only: target files now parse strictly and migrate, so
		// the tolerant read lives on the non-target path.
		const roots = new Map(["s-1", "s-2", "s-3"].map((siteId) => [siteId, siteRoot(siteId)]));
		writeAssignment(roots.get("s-1") as string, {
			_schema_version: "1.0.0",
			site_id: "s-1",
			renderer_version: "1.0.0",
			source: "seed",
			slots: validSlots,
		});
		writeFileSync(variantAssignmentPath(roots.get("s-2") as string), "{not json");
		const target = seedTarget("s-3");
		const written = await ensureNetworkAssignments({
			networkId: "net-u2-c",
			configSiteIds: ["s-1", "s-2", "s-3"],
			targets: [target],
			siteRootFor: (siteId: string): string => roots.get(siteId) ?? join(tmpdir(), "vg-no-such-site"),
		});
		expect(written).toEqual(["s-3"]);
		expect(readFileSync(variantAssignmentPath(roots.get("s-2") as string), "utf8")).toBe("{not json");
		const oldFile = JSON.parse(readFileSync(variantAssignmentPath(roots.get("s-1") as string), "utf8")) as { renderer_version: string };
		expect(oldFile.renderer_version).toBe("1.0.0");
	});
});

/** Minimal build record: the pre-pass only checks existence plus renderer_version for upgrade-listed sites. */
function writeBuildRecord(root: string, siteId: string, version: string): void {
	writeFileSync(join(root, "07-build", "build-record.json"), JSON.stringify({
		_schema_version: "1.0.0",
		site_id: siteId,
		renderer_version: version,
		site_url: "https://" + siteId + ".fixture.test",
		dist_tree_hash: "x",
		input_hashes: Object.fromEntries(
			["persona", "sitemap", "page_schema", "link_plan", "dilutors", "content", "weave_manifest", "tokens", "images", "variant_assignment"].map((key) => [key, "x"]),
		),
	}));
}

describe("ensureNetworkAssignments pre-pass", () => {
	const CURRENT = CURRENT_VERSION;
	const OLD = "1.7.0";

	test("subset draw ignores capacity on a renderer held only by read-only peers", async () => {
		const peerVersion = "1.8.4";
		const table = loadVariantModuleTable(peerVersion);
		const pairs = table.hero.flatMap((hero) => table.columns.map((columns) => ({ hero, columns })));
		const peers: string[] = ["peer-1", "peer-2", "peer-3"];
		const orphans: string[] = ["orphan-1", "orphan-2", "orphan-3", "orphan-4"];
		const roots: Map<string, string> = new Map([...peers, ...orphans, "target"].map((id) => [id, siteRoot(id)]));
		const rootFor = (id: string): string => roots.get(id) as string;
		try {
			for (const [index, id] of peers.entries()) {
				writeAssignment(rootFor(id), {
					_schema_version: "1.0.0",
					site_id: id,
					renderer_version: peerVersion,
					source: "seed",
					slots: pairs[index],
				});
			}
			const before: string[] = peers.map((id) => readFileSync(variantAssignmentPath(rootFor(id)), "utf8"));
			writeSitemapSeed(rootFor("target"), "subset-target");
			const written: string[] = await ensureNetworkAssignments({
				networkId: "net-read-only-capacity",
				configSiteIds: [...roots.keys()],
				targets: [{ siteId: "target", siteRoot: rootFor("target"), rendererVersion: CURRENT }],
				siteRootFor: rootFor,
			});
			expect(written).toEqual(["target"]);
			expect((await parseVariantAssignment(rootFor("target"))).renderer_version).toBe(CURRENT);
			expect(peers.map((id) => readFileSync(variantAssignmentPath(rootFor(id)), "utf8"))).toEqual(before);
			for (const id of orphans) expect(existsSync(variantAssignmentPath(rootFor(id)))).toBe(false);
		} finally {
			for (const root of roots.values()) rmSync(dirname(root), { recursive: true, force: true });
		}
	});

	function seedTargetAt(siteId: string, resolvedVersion = CURRENT): { siteId: string; siteRoot: string; rendererVersion: string } {
		const root = siteRoot(siteId);
		writeSitemapSeed(root, "sitemap-seed");
		return { siteId, siteRoot: root, rendererVersion: resolvedVersion };
	}

	const runPrepass = (networkId: string, targets: Array<{ siteId: string; siteRoot: string; rendererVersion: string }>, extras: { configSiteIds?: string[]; upgrade?: { to_version: string; site_ids: string[] } } = {}): Promise<string[]> =>
		ensureNetworkAssignments({
			networkId,
			configSiteIds: extras.configSiteIds ?? targets.map((target) => target.siteId),
			targets,
			siteRootFor: (siteId: string): string =>
				targets.find((target) => target.siteId === siteId)?.siteRoot ?? join(tmpdir(), "vg-no-such-site"),
			upgrade: extras.upgrade,
			currentVersion: CURRENT,
		});

	test("unbuilt target's file migrates to the resolved version keeping slots and source", async () => {
		const targets = [seedTargetAt("s-1")];
		writeAssignment(targets[0]!.siteRoot, {
			_schema_version: "1.0.0",
			site_id: "s-1",
			renderer_version: OLD,
			source: "seed",
			slots: validSlots,
		});
		const written = await runPrepass("net-pp-a", targets);
		expect(written).toEqual(["s-1"]);
		const file = JSON.parse(readFileSync(variantAssignmentPath(targets[0]!.siteRoot), "utf8")) as {
			renderer_version: string;
			source: string;
			slots: Record<string, string>;
		};
		expect(file.renderer_version).toBe(CURRENT);
		expect(file.slots).toEqual(validSlots);
		expect(file.source).toBe("seed");
	});

	test("upgrade-listed built site migrates from the record version and keeps an already-migrated file", async () => {
		const targets = [seedTargetAt("s-1")];
		writeBuildRecord(targets[0]!.siteRoot, "s-1", OLD);
		writeAssignment(targets[0]!.siteRoot, {
			_schema_version: "1.0.0",
			site_id: "s-1",
			renderer_version: OLD,
			source: "review",
			slots: validSlots,
		});
		const upgrade = { to_version: CURRENT, site_ids: ["s-1"] };
		const written = await runPrepass("net-pp-b", targets, { upgrade });
		expect(written).toEqual(["s-1"]);
		const migrated = JSON.parse(readFileSync(variantAssignmentPath(targets[0]!.siteRoot), "utf8")) as { renderer_version: string; slots: Record<string, string>; source: string };
		expect(migrated.renderer_version).toBe(CURRENT);
		expect(migrated.slots).toEqual(validSlots);
		expect(migrated.source).toBe("review");
		// failed-upgrade state: file already at to_version beside the old record stays
		const targets2 = [seedTargetAt("s-2")];
		writeBuildRecord(targets2[0]!.siteRoot, "s-2", OLD);
		writeAssignment(targets2[0]!.siteRoot, {
			_schema_version: "1.1.0",
			site_id: "s-2",
			renderer_version: CURRENT,
			source: "fixture",
			profile: POOL_PROFILE,
			slots: validSlots,
		});
		const before = readFileSync(variantAssignmentPath(targets2[0]!.siteRoot), "utf8");
		const written2 = await runPrepass("net-pp-c", targets2, { upgrade: { to_version: CURRENT, site_ids: ["s-2"] } });
		expect(written2).toEqual([]);
		expect(readFileSync(variantAssignmentPath(targets2[0]!.siteRoot), "utf8")).toBe(before);
	});

	test("built target without upgrade halts when the file names another version", async () => {
		const targets = [seedTargetAt("s-1", OLD)];
		writeBuildRecord(targets[0]!.siteRoot, "s-1", OLD);
		writeAssignment(targets[0]!.siteRoot, {
			_schema_version: "1.0.0",
			site_id: "s-1",
			renderer_version: CURRENT,
			source: "seed",
			slots: validSlots,
		});
		try {
			await runPrepass("net-pp-d", targets);
			expect.unreachable();
		} catch (error) {
			expect(error).toBeInstanceOf(VariantAssignmentHalt);
			expect((error as VariantAssignmentHalt).code).toBe("VARIANT_ASSIGNMENT_INVALID");
			expect((error as Error).message).toContain("s-1");
			expect((error as Error).message).toContain(CURRENT);
			expect((error as Error).message).toContain(OLD);
		}
	});

	test("occupancy reads the planned post-migration pair: the upgraded site's pair is skipped for a missing site", async () => {
		// Base behavior: s-3's file at OLD occupies on OLD, s-4 draws on CURRENT.
		// Plant s-3's pair as exactly what s-4 would draw on the CURRENT group;
		// post-migration occupancy must push s-4 to a different pair.
		const table = loadVariantModuleTable(CURRENT);
		const oldTable = loadVariantModuleTable(OLD);
		// The planted file@OLD must parse on its own renderer, so the seeded
		// network id steers until s-4's predicted draw lands on modules both
		// tables share; CURRENT tables gain modules across versions, making a
		// fixed seed fragile.
		let netId = "net-pp-e";
		let draw: { first: string; second: string } | undefined;
		for (let candidate = 0; candidate < 16; candidate += 1) {
			const id = "net-pp-e" + (candidate === 0 ? "" : "|alt-" + candidate);
			const predicted = assignNetworkPairs(
				["s-1", "s-2", "s-3", "s-4"],
				id + "|" + CURRENT,
				table.hero,
				table.columns,
				new Set(),
				"hero x columns",
			);
			const candidateDraw = predicted.get("s-4") as { first: string; second: string };
			if ((oldTable.hero as readonly string[]).includes(candidateDraw.first) && (oldTable.columns as readonly string[]).includes(candidateDraw.second)) {
				netId = id;
				draw = candidateDraw;
				break;
			}
		}
		if (draw === undefined) throw new Error("no seeded net id gives s-4 a pair both tables share");
		const targets = [seedTargetAt("s-1"), seedTargetAt("s-2"), seedTargetAt("s-3"), seedTargetAt("s-4")];
		writeBuildRecord(targets[2]!.siteRoot, "s-3", OLD);
		writeAssignment(targets[2]!.siteRoot, {
			_schema_version: "1.0.0",
			site_id: "s-3",
			renderer_version: OLD,
			source: "seed",
			slots: { ...validSlots, hero: draw.first, columns: draw.second },
		});
		const upgrade = { to_version: CURRENT, site_ids: ["s-3"] };
		const written = await runPrepass(netId, targets, { upgrade });
		expect(written.sort()).toEqual(["s-1", "s-2", "s-3", "s-4"]);
		const s4 = JSON.parse(readFileSync(variantAssignmentPath(targets[3]!.siteRoot), "utf8")) as { slots: Record<string, string> };
		expect(s4.slots.hero + "|" + s4.slots.columns).not.toBe(draw.first + "|" + draw.second);
		const s3 = JSON.parse(readFileSync(variantAssignmentPath(targets[2]!.siteRoot), "utf8")) as { renderer_version: string; slots: Record<string, string> };
		expect(s3.renderer_version).toBe(CURRENT);
		expect(s3.slots.hero + "|" + s3.slots.columns).toBe(draw.first + "|" + draw.second);
	});

	test("duplicate unbuilt seeds release to the lowest site id; protected holders keep and win", async () => {
		const targets = [seedTargetAt("s-1"), seedTargetAt("s-2"), seedTargetAt("s-3")];
		const file = (siteId: string, source: string, index: number) => ({
			_schema_version: "1.1.0",
			site_id: siteId,
			renderer_version: CURRENT,
			source,
			profile: POOL[index % POOL.length]?.id,
			slots: { ...validSlots, hero: "hero-lede", columns: "single" },
		});
		writeAssignment(targets[0]!.siteRoot, file("s-1", "seed", 0));
		writeAssignment(targets[1]!.siteRoot, file("s-2", "seed", 1));
		writeAssignment(targets[2]!.siteRoot, file("s-3", "seed", 2));
		const written = await runPrepass("net-pp-f", targets);
		expect(written.sort()).toEqual(["s-2", "s-3"]);
		const keeper = JSON.parse(readFileSync(variantAssignmentPath(targets[0]!.siteRoot), "utf8")) as { slots: Record<string, string> };
		expect(keeper.slots.hero + "|" + keeper.slots.columns).toBe("hero-lede|single");
		const pairs = new Set<string>(["hero-lede|single"]);
		for (const target of targets.slice(1)) {
			const out = JSON.parse(readFileSync(variantAssignmentPath(target.siteRoot), "utf8")) as { slots: Record<string, string> };
			expect(pairs.has(out.slots.hero + "|" + out.slots.columns)).toBe(false);
			pairs.add(out.slots.hero + "|" + out.slots.columns);
		}
		// a protected holder wins: the seed releases to a different pair
		const targets2 = [seedTargetAt("s-1"), seedTargetAt("s-2")];
		writeAssignment(targets2[0]!.siteRoot, file("s-1", "seed", 0));
		writeAssignment(targets2[1]!.siteRoot, file("s-2", "review", 0));
		const written2 = await runPrepass("net-pp-g", targets2);
		expect(written2).toEqual(["s-1"]);
		const released = JSON.parse(readFileSync(variantAssignmentPath(targets2[0]!.siteRoot), "utf8")) as { slots: Record<string, string> };
		expect(released.slots.hero + "|" + released.slots.columns).not.toBe("hero-lede|single");
	});

	test("upgrade-listed built site with file matching neither record nor target migrates to the target version (every source); rerun writes nothing", async () => {
		for (const source of ["seed", "review", "fixture"] as const) {
			const targets = [seedTargetAt(`s-${source}`)];
			writeBuildRecord(targets[0]!.siteRoot, `s-${source}`, "1.7.0");
			writeAssignment(targets[0]!.siteRoot, {
				_schema_version: "1.0.0",
				site_id: `s-${source}`,
				renderer_version: "1.8.4",
				source,
				slots: validSlots,
			});
			const upgrade = { to_version: CURRENT, site_ids: [`s-${source}`] };
			const written = await runPrepass(`net-rec-${source}`, targets, { upgrade });
			expect(written).toEqual([`s-${source}`]);
			const file = JSON.parse(readFileSync(variantAssignmentPath(targets[0]!.siteRoot), "utf8")) as {
				renderer_version: string;
				source: string;
				slots: Record<string, string>;
			};
			expect(file.renderer_version).toBe(CURRENT);
			expect(file.source).toBe(source);
			expect(file.slots).toEqual(validSlots);
			const before = readFileSync(variantAssignmentPath(targets[0]!.siteRoot), "utf8");
			const again = await runPrepass(`net-rec-${source}`, targets, { upgrade });
			expect(again).toEqual([]);
			expect(readFileSync(variantAssignmentPath(targets[0]!.siteRoot), "utf8")).toBe(before);
		}
	});

	test("built upgrade-listed site halts when a slot module is absent from the upgrade target table, before any write", async () => {
		// 1.9.0's hero-band is absent from the 1.7.0 table: the step-2
		// migration check, not the deleted matches-neither halt, must fire.
		const targets = [seedTargetAt("s-1"), seedTargetAt("s-2")];
		writeBuildRecord(targets[0]!.siteRoot, "s-1", "1.6.3");
		writeAssignment(targets[0]!.siteRoot, {
			_schema_version: "1.0.0",
			site_id: "s-1",
			renderer_version: "1.9.0",
			source: "seed",
			slots: { ...validSlots, hero: "hero-band" },
		});
		const before = readFileSync(variantAssignmentPath(targets[0]!.siteRoot), "utf8");
		try {
			await runPrepass("net-rec-drop", targets, { upgrade: { to_version: "1.7.0", site_ids: ["s-1"] } });
			expect.unreachable();
		} catch (error) {
			expect(error).toBeInstanceOf(VariantAssignmentHalt);
			expect((error as VariantAssignmentHalt).code).toBe("VARIANT_ASSIGNMENT_INVALID");
			expect((error as Error).message).toContain("s-1");
			expect((error as Error).message).toContain("hero-band");
		}
		expect(readFileSync(variantAssignmentPath(targets[0]!.siteRoot), "utf8")).toBe(before);
		expect(existsSync(variantAssignmentPath(targets[1]!.siteRoot))).toBe(false);
	});

	test("built target outside the upgrade list still halts when its file differs from its resolved version", async () => {
		const targets = [seedTargetAt("s-1"), seedTargetAt("s-2")];
		writeBuildRecord(targets[0]!.siteRoot, "s-1", "1.7.0");
		writeAssignment(targets[0]!.siteRoot, {
			_schema_version: "1.0.0",
			site_id: "s-1",
			renderer_version: "1.8.4",
			source: "seed",
			slots: validSlots,
		});
		const before = readFileSync(variantAssignmentPath(targets[0]!.siteRoot), "utf8");
		try {
			await runPrepass("net-rec-unlisted", targets, { upgrade: { to_version: CURRENT, site_ids: ["s-2"] } });
			expect.unreachable();
		} catch (error) {
			expect(error).toBeInstanceOf(VariantAssignmentHalt);
			expect((error as VariantAssignmentHalt).code).toBe("VARIANT_ASSIGNMENT_INVALID");
			expect((error as Error).message).toContain("s-1");
			expect((error as Error).message).toContain("1.8.4");
		}
		expect(readFileSync(variantAssignmentPath(targets[0]!.siteRoot), "utf8")).toBe(before);
		expect(existsSync(variantAssignmentPath(targets[1]!.siteRoot))).toBe(false);
	});

	test("two protected sites sharing a pair halt VARIANT_ASSIGNMENT_INVALID naming both and write nothing", async () => {
		const targets = [seedTargetAt("s-1"), seedTargetAt("s-2"), seedTargetAt("s-3")];
		writeBuildRecord(targets[0]!.siteRoot, "s-1", CURRENT);
		writeBuildRecord(targets[1]!.siteRoot, "s-2", CURRENT);
		const file = (siteId: string, source: string) => ({
			_schema_version: "1.0.0",
			site_id: siteId,
			renderer_version: CURRENT,
			source,
			slots: { ...validSlots, hero: "hero-lede", columns: "single" },
		});
		writeAssignment(targets[0]!.siteRoot, file("s-1", "seed"));
		writeAssignment(targets[1]!.siteRoot, file("s-2", "review"));
		const missingRoot = targets[2]!.siteRoot;
		try {
			await runPrepass("net-pp-h", targets);
			expect.unreachable();
		} catch (error) {
			expect(error).toBeInstanceOf(VariantAssignmentHalt);
			expect((error as VariantAssignmentHalt).code).toBe("VARIANT_ASSIGNMENT_INVALID");
			expect((error as Error).message).toContain("s-1");
			expect((error as Error).message).toContain("s-2");
		}
		expect(existsSync(variantAssignmentPath(missingRoot))).toBe(false);
	});

	test("built seed targets release colliding pairs and profiles under renderer_upgrade (same and newer version)", async () => {
		// Collisions: main pair s-1&s-2, chrome pair s-3&s-4, profile s-1&s-4.
		// Every holder is a built seed target listed in the upgrade.
		const profileId = (index: number): string => (POOL[index] as { id: string }).id;
		const pairOf = (doc: { slots: Record<string, string> }): string =>
			doc.slots.hero + "|" + doc.slots.columns;
		const chromeOf = (doc: { slots: Record<string, string> }): string =>
			doc.slots.header_nav + "|" + doc.slots.footer;
		// The same collision shape against two different tables: slots are the
		// table's own ids so the planted files parse on their own version.
		const plantedSlots = (table: VariantModuleTable): Record<string, Record<string, string>> => ({
			"s-1": { ...validSlots, hero: table.hero[0] as string, columns: table.columns[0] as string, header_nav: table.header_nav[0] as string, footer: table.footer[0] as string },
			"s-2": { ...validSlots, hero: table.hero[0] as string, columns: table.columns[0] as string, header_nav: table.header_nav[1] as string, footer: table.footer[1] as string },
			"s-3": { ...validSlots, hero: table.hero[1] as string, columns: table.columns[1] as string, header_nav: table.header_nav[2] as string, footer: table.footer[0] as string },
			"s-4": { ...validSlots, hero: table.hero[2] as string, columns: table.columns[1] as string, header_nav: table.header_nav[2] as string, footer: table.footer[0] as string },
			"s-5": { ...validSlots, hero: table.hero[1] as string, columns: table.columns[0] as string, header_nav: table.header_nav[0] as string, footer: table.footer[1] as string },
		});
		const siteIds = ["s-1", "s-2", "s-3", "s-4", "s-5"];

		// Same-version leg: files and build records at CURRENT, upgrade to CURRENT.
		{
			const targets = siteIds.map((siteId) => seedTargetAt(siteId));
			const slots = plantedSlots(loadVariantModuleTable(CURRENT));
			const profiles: Record<string, string> = {
				"s-1": profileId(0),
				"s-2": profileId(1),
				"s-3": profileId(2),
				"s-4": profileId(0),
				"s-5": profileId(3),
			};
			for (const target of targets) {
				writeBuildRecord(target.siteRoot, target.siteId, CURRENT);
				writeAssignment(target.siteRoot, {
					_schema_version: "1.1.0",
					site_id: target.siteId,
					renderer_version: CURRENT,
					source: "seed",
					profile: profiles[target.siteId],
					slots: slots[target.siteId],
				});
			}
			const before = new Map(
				targets.map((target) => [
					target.siteId,
					readFileSync(variantAssignmentPath(target.siteRoot), "utf8"),
				]),
			);
			const upgrade = { to_version: CURRENT, site_ids: [...siteIds] };
			const written = await runPrepass("net-ur-a", targets, { upgrade });
			expect(written.sort()).toEqual(["s-2", "s-4"]);
			// keepers and the non-colliding site keep byte-identical files
			for (const siteId of ["s-1", "s-3", "s-5"]) {
				expect(readFileSync(variantAssignmentPath(targets[siteIds.indexOf(siteId)]!.siteRoot), "utf8"), siteId).toBe(before.get(siteId) as string);
			}
			const files = new Map(
				targets.map((target) => [
					target.siteId,
					JSON.parse(readFileSync(variantAssignmentPath(target.siteRoot), "utf8")) as {
						slots: Record<string, string>;
					profile: string;
					},
				]),
			);
			expect(new Set([...files.values()].map(pairOf)).size).toBe(5);
			expect(new Set([...files.values()].map(chromeOf)).size).toBe(5);
			expect(new Set([...files.values()].map((file) => file.profile)).size).toBe(5);
			// losers drew fresh values; uncollided dimensions keep the planted ones
			expect(pairOf(files.get("s-2")!)).not.toBe(slots["s-2"]!.hero + "|" + slots["s-2"]!.columns);
			expect(chromeOf(files.get("s-4")!)).not.toBe(slots["s-4"]!.header_nav + "|" + slots["s-4"]!.footer);
			expect(files.get("s-4")!.profile).not.toBe(profileId(0));
			for (const [siteId, file] of files) {
				expect(file.slots.hierarchy, siteId).toBe(slots[siteId]!.hierarchy);
			}
			await expect(runPrepass("net-ur-a", targets, { upgrade })).resolves.toEqual([]);
		}

		// Newer-version leg: files and build records at OLD, upgrade to CURRENT;
		// files migrate, the release still applies, profiles draw from the pool.
		{
			const targets = siteIds.map((siteId) => seedTargetAt(siteId));
			const slots = plantedSlots(loadVariantModuleTable(OLD));
			for (const target of targets) {
				writeBuildRecord(target.siteRoot, target.siteId, OLD);
				writeAssignment(target.siteRoot, {
					_schema_version: "1.0.0",
					site_id: target.siteId,
					renderer_version: OLD,
					source: "seed",
					slots: slots[target.siteId],
				});
			}
			const upgrade = { to_version: CURRENT, site_ids: [...siteIds] };
			const written = await runPrepass("net-ur-b", targets, { upgrade });
			expect(written.sort()).toEqual([...siteIds].sort());
			const files = new Map(
				targets.map((target) => [
					target.siteId,
					JSON.parse(readFileSync(variantAssignmentPath(target.siteRoot), "utf8")) as {
						slots: Record<string, string>;
					profile: string;
					renderer_version: string;
					},
				]),
			);
			for (const file of files.values()) {
				expect(file.renderer_version).toBe(CURRENT);
				expect(typeof file.profile).toBe("string");
			}
			expect(new Set([...files.values()].map(pairOf)).size).toBe(5);
			expect(new Set([...files.values()].map(chromeOf)).size).toBe(5);
			expect(new Set([...files.values()].map((file) => file.profile)).size).toBe(5);
			for (const siteId of ["s-1", "s-3", "s-5"]) {
				expect(files.get(siteId)!.slots, siteId).toEqual(slots[siteId]);
			}
			expect(pairOf(files.get("s-2")!)).not.toBe(slots["s-2"]!.hero + "|" + slots["s-2"]!.columns);
			expect(chromeOf(files.get("s-4")!)).not.toBe(slots["s-4"]!.header_nav + "|" + slots["s-4"]!.footer);
			for (const [siteId, file] of files) {
				expect(file.slots.hierarchy, siteId).toBe(slots[siteId]!.hierarchy);
			}
			await expect(runPrepass("net-ur-b", targets, { upgrade })).resolves.toEqual([]);
		}
	});

	test("protected holders win and keep bytes against releasable upgrade targets; listed protected collision halts naming renderer_upgrade", async () => {
		const fileDoc = (siteId: string, source: string, profile: string, slots: Record<string, string>) => ({
			_schema_version: "1.1.0",
			site_id: siteId,
			renderer_version: CURRENT,
			source,
			profile,
			slots,
		});
		const pairOf = (doc: { slots: Record<string, string> }): string =>
			doc.slots.hero + "|" + doc.slots.columns;

		// A review-source listed target is not releasable: it keeps its pair and
		// the colliding seed target redraws.
		const a1 = seedTargetAt("r-1");
		const a2 = seedTargetAt("x-2");
		writeBuildRecord(a1.siteRoot, "r-1", CURRENT);
		writeBuildRecord(a2.siteRoot, "x-2", CURRENT);
		const sharedA = { ...validSlots, hero: "hero-plain", columns: "single" };
		writeAssignment(a1.siteRoot, fileDoc("r-1", "review", (POOL[0] as { id: string }).id, sharedA));
		writeAssignment(a2.siteRoot, fileDoc("x-2", "seed", (POOL[1] as { id: string }).id, sharedA));
		const reviewBytes = readFileSync(variantAssignmentPath(a1.siteRoot), "utf8");
		const upgradeA = { to_version: CURRENT, site_ids: ["r-1", "x-2"] };
		const writtenA = await runPrepass("net-sr-a", [a1, a2], { upgrade: upgradeA });
		expect(writtenA).toEqual(["x-2"]);
		expect(readFileSync(variantAssignmentPath(a1.siteRoot), "utf8")).toBe(reviewBytes);
		const released = JSON.parse(readFileSync(variantAssignmentPath(a2.siteRoot), "utf8")) as {
			slots: Record<string, string>;
			profile: string;
			source: string;
		};
		expect(pairOf(released)).not.toBe("hero-plain|single");
		expect(released.profile).toBe((POOL[1] as { id: string }).id);
		expect(released.source).toBe("seed");
		await expect(runPrepass("net-sr-a", [a1, a2], { upgrade: upgradeA })).resolves.toEqual([]);

		// Built holders outside the selected upgrade targets stay protected: an
		// unlisted built target and an upgrade-listed non-target both keep their
		// pair and their file bytes while their listed target colliders redraw.
		const b1 = seedTargetAt("c-1");
		const b2 = seedTargetAt("c-2");
		const b3root = siteRoot("c-3");
		const b4 = seedTargetAt("c-4");
		for (const [siteId, root] of [
			["c-1", b1.siteRoot],
			["c-2", b2.siteRoot],
			["c-3", b3root],
			["c-4", b4.siteRoot],
		] as const) {
			writeBuildRecord(root, siteId, CURRENT);
		}
		const mainA = { hero: "hero-lede", columns: "two-col" };
		const mainB = { hero: "hero-split", columns: "cards" };
		writeAssignment(b1.siteRoot, fileDoc("c-1", "seed", (POOL[0] as { id: string }).id, { ...validSlots, ...mainA, header_nav: "brand-left", footer: "grid" }));
		writeAssignment(b2.siteRoot, fileDoc("c-2", "seed", (POOL[1] as { id: string }).id, { ...validSlots, ...mainA, header_nav: "brand-center", footer: "single-line" }));
		writeAssignment(b3root, fileDoc("c-3", "seed", (POOL[2] as { id: string }).id, { ...validSlots, ...mainB, header_nav: "nav-minimal", footer: "centered" }));
		writeAssignment(b4.siteRoot, fileDoc("c-4", "seed", (POOL[3] as { id: string }).id, { ...validSlots, ...mainB, header_nav: "brand-right", footer: "cta" }));
		const rootsB = new Map<string, string>([
			["c-1", b1.siteRoot],
			["c-2", b2.siteRoot],
			["c-3", b3root],
			["c-4", b4.siteRoot],
		]);
		const b1Bytes = readFileSync(variantAssignmentPath(b1.siteRoot), "utf8");
		const b3Bytes = readFileSync(variantAssignmentPath(b3root), "utf8");
		const upgradeB = { to_version: CURRENT, site_ids: ["c-2", "c-3", "c-4"] };
		const writtenB = await ensureNetworkAssignments({
			networkId: "net-sr-b",
			configSiteIds: ["c-1", "c-2", "c-3", "c-4"],
			targets: [b1, b2, b4],
			siteRootFor: (siteId: string): string =>
				rootsB.get(siteId) ?? join(tmpdir(), "va-no-such-site"),
			upgrade: upgradeB,
			currentVersion: CURRENT,
		});
		expect(writtenB.sort()).toEqual(["c-2", "c-4"]);
		expect(readFileSync(variantAssignmentPath(b1.siteRoot), "utf8")).toBe(b1Bytes);
		expect(readFileSync(variantAssignmentPath(b3root), "utf8")).toBe(b3Bytes);
		const releasedB2 = JSON.parse(readFileSync(variantAssignmentPath(b2.siteRoot), "utf8")) as { slots: Record<string, string> };
		const releasedB4 = JSON.parse(readFileSync(variantAssignmentPath(b4.siteRoot), "utf8")) as { slots: Record<string, string> };
		expect(pairOf(releasedB2)).not.toBe(mainA.hero + "|" + mainA.columns);
		expect(pairOf(releasedB4)).not.toBe(mainB.hero + "|" + mainB.columns);
		expect(pairOf(releasedB2)).not.toBe(pairOf(releasedB4));
		await expect(
			ensureNetworkAssignments({
				networkId: "net-sr-b",
				configSiteIds: ["c-1", "c-2", "c-3", "c-4"],
				targets: [b1, b2, b4],
				siteRootFor: (siteId: string): string =>
					rootsB.get(siteId) ?? join(tmpdir(), "va-no-such-site"),
				upgrade: upgradeB,
				currentVersion: CURRENT,
			}),
		).resolves.toEqual([]);

		// Two protected holders sharing a pair under an active upgrade still
		// halt, naming both sites and the renderer_upgrade route.
		const d1 = seedTargetAt("d-1");
		const d2 = seedTargetAt("d-2");
		const d3 = seedTargetAt("d-3");
		writeBuildRecord(d1.siteRoot, "d-1", CURRENT);
		writeBuildRecord(d2.siteRoot, "d-2", CURRENT);
		const sharedD = { ...validSlots, hero: "hero-band", columns: "cards" };
		writeAssignment(d1.siteRoot, fileDoc("d-1", "review", (POOL[0] as { id: string }).id, sharedD));
		writeAssignment(d2.siteRoot, fileDoc("d-2", "review", (POOL[1] as { id: string }).id, sharedD));
		try {
			await runPrepass("net-sr-c", [d1, d2, d3], {
				upgrade: { to_version: CURRENT, site_ids: ["d-1", "d-2", "d-3"] },
			});
			expect.unreachable();
		} catch (error) {
			expect(error).toBeInstanceOf(VariantAssignmentHalt);
			expect((error as VariantAssignmentHalt).code).toBe("VARIANT_ASSIGNMENT_INVALID");
			expect((error as Error).message).toContain("d-1");
			expect((error as Error).message).toContain("d-2");
			expect((error as Error).message).toContain("renderer_upgrade");
		}
		expect(existsSync(variantAssignmentPath(d3.siteRoot))).toBe(false);

		// Two protected holders sharing a profile under an active upgrade halt
		// on the profile dimension, naming both sites and the route; their
		// pairs are distinct so only the profile branch can fire.
		const e1 = seedTargetAt("e-1");
		const e2 = seedTargetAt("e-2");
		const e3 = seedTargetAt("e-3");
		writeBuildRecord(e1.siteRoot, "e-1", CURRENT);
		writeBuildRecord(e2.siteRoot, "e-2", CURRENT);
		const sharedProfile = (POOL[0] as { id: string }).id;
		writeAssignment(e1.siteRoot, fileDoc("e-1", "review", sharedProfile, {
			...validSlots,
			hero: "hero-lede",
			columns: "single",
			header_nav: "brand-left",
			footer: "grid",
		}));
		writeAssignment(e2.siteRoot, fileDoc("e-2", "review", sharedProfile, {
			...validSlots,
			hero: "hero-split",
			columns: "two-col",
			header_nav: "brand-center",
			footer: "single-line",
		}));
		const e1Bytes = readFileSync(variantAssignmentPath(e1.siteRoot), "utf8");
		const e2Bytes = readFileSync(variantAssignmentPath(e2.siteRoot), "utf8");
		try {
			await runPrepass("net-sr-d", [e1, e2, e3], {
				upgrade: { to_version: CURRENT, site_ids: ["e-1", "e-2", "e-3"] },
			});
			expect.unreachable();
		} catch (error) {
			expect(error).toBeInstanceOf(VariantAssignmentHalt);
			expect((error as VariantAssignmentHalt).code).toBe("VARIANT_ASSIGNMENT_INVALID");
			expect((error as Error).message).toContain("e-1");
			expect((error as Error).message).toContain("e-2");
			expect((error as Error).message).toContain(sharedProfile);
			expect((error as Error).message).toContain("renderer_upgrade");
		}
		expect(readFileSync(variantAssignmentPath(e1.siteRoot), "utf8")).toBe(e1Bytes);
		expect(readFileSync(variantAssignmentPath(e2.siteRoot), "utf8")).toBe(e2Bytes);
		expect(existsSync(variantAssignmentPath(e3.siteRoot))).toBe(false);
	});

	test("released built seed targets count as uncovered: pair exhaustion halts VARIANT_SPREAD_EXHAUSTED; eligible profile exhaustion halts VARIANT_PROFILE_SPREAD_EXHAUSTED", async () => {
		const table = loadVariantModuleTable(CURRENT);
		const mains = table.hero.flatMap((hero) => table.columns.map((columns) => hero + "|" + columns));
		const chromes = table.header_nav.flatMap((nav) => table.footer.map((footer) => nav + "|" + footer));
		const profileId = (index: number): string => (POOL[index] as { id: string }).id;

		// Pair pool saturated by protected review records: the two released
		// targets plus one fileless target exceed the remaining capacity.
		const rootsA = new Map<string, string>();
		const beforeA = new Map<string, string>();
		for (const [index, main] of mains.entries()) {
			const siteId = "p-" + index;
			const root = siteRoot(siteId);
			const [hero, columns] = main.split("|") as [string, string];
			const [nav, footer] = (chromes[index] as string).split("|") as [string, string];
			writeAssignment(root, {
				_schema_version: "1.1.0",
				site_id: siteId,
				renderer_version: CURRENT,
				source: "review",
				profile: profileId(index),
				slots: { hero, columns, hierarchy: "standard", header_nav: nav, footer },
			});
			rootsA.set(siteId, root);
			beforeA.set(siteId, readFileSync(variantAssignmentPath(root), "utf8"));
		}
		const t1 = seedTargetAt("t-1");
		const t2 = seedTargetAt("t-2");
		const t3 = seedTargetAt("t-3");
		writeBuildRecord(t1.siteRoot, "t-1", CURRENT);
		writeBuildRecord(t2.siteRoot, "t-2", CURRENT);
		const [hero0, columns0] = (mains[0] as string).split("|") as [string, string];
		const [nav0, footer0] = (chromes[0] as string).split("|") as [string, string];
		const collidingSlots = { hero: hero0, columns: columns0, hierarchy: "standard", header_nav: nav0, footer: footer0 };
		writeAssignment(t1.siteRoot, {
			_schema_version: "1.1.0",
			site_id: "t-1",
			renderer_version: CURRENT,
			source: "seed",
			profile: profileId(0),
			slots: collidingSlots,
		});
		writeAssignment(t2.siteRoot, {
			_schema_version: "1.1.0",
			site_id: "t-2",
			renderer_version: CURRENT,
			source: "seed",
			profile: profileId(0),
			slots: collidingSlots,
		});
		rootsA.set("t-1", t1.siteRoot);
		rootsA.set("t-2", t2.siteRoot);
		const t1Bytes = readFileSync(variantAssignmentPath(t1.siteRoot), "utf8");
		const t2Bytes = readFileSync(variantAssignmentPath(t2.siteRoot), "utf8");
		const configA = [...rootsA.keys(), "t-3"];
		try {
			await ensureNetworkAssignments({
				networkId: "net-ex-a",
				configSiteIds: configA,
				targets: [t1, t2, t3],
				siteRootFor: (siteId: string): string =>
					rootsA.get(siteId) ?? join(tmpdir(), "va-no-such-site"),
				upgrade: { to_version: CURRENT, site_ids: ["t-1", "t-2", "t-3"] },
				currentVersion: CURRENT,
			});
			expect.unreachable();
		} catch (error) {
			expect(error).toBeInstanceOf(VariantAssignmentHalt);
			expect((error as VariantAssignmentHalt).code).toBe("VARIANT_SPREAD_EXHAUSTED");
			expect((error as Error).message).toContain("hero x columns");
		}
		// the halt precedes every assignment write
		expect(readFileSync(variantAssignmentPath(t1.siteRoot), "utf8")).toBe(t1Bytes);
		expect(readFileSync(variantAssignmentPath(t2.siteRoot), "utf8")).toBe(t2Bytes);
		expect(existsSync(variantAssignmentPath(t3.siteRoot))).toBe(false);
		for (const [siteId, bytes] of beforeA) {
			expect(readFileSync(variantAssignmentPath(rootsA.get(siteId) as string), "utf8"), siteId).toBe(bytes);
		}

		// Eligible profile capacity saturated: dark-capable profiles are all
		// recorded by protected review holders whose files carry no pair slots,
		// so the two released dark targets exceed the free capacity.
		const darkIds = POOL.filter((profile) => profile.themeModes.includes("dark")).map((profile) => profile.id);
		let darkPersona: string | null = null;
		for (let index = 0; index < 2000; index += 1) {
			const candidate = "upgrade-dark-" + String(index);
			if (siteThemeModeForId(candidate) === "dark") {
				darkPersona = candidate;
				break;
			}
		}
		expect(darkPersona, "pool probe needs a dark persona id").not.toBeNull();
		const rootsB = new Map<string, string>();
		for (const [index, held] of darkIds.entries()) {
			const siteId = "q-" + index;
			const root = siteRoot(siteId);
			writeAssignment(root, {
				_schema_version: "1.1.0",
				site_id: siteId,
				renderer_version: CURRENT,
				source: "review",
				profile: held,
				// pairless on both dimensions: the site occupies a profile only
				slots: { hierarchy: "standard", columns: "two-col", footer: "grid" },
			});
			rootsB.set(siteId, root);
		}
		const u1 = seedTargetAt("u-1");
		const u2 = seedTargetAt("u-2");
		writeBuildRecord(u1.siteRoot, "u-1", CURRENT);
		writeBuildRecord(u2.siteRoot, "u-2", CURRENT);
		for (const target of [u1, u2]) {
			mkdirSync(join(target.siteRoot, "01-persona"), { recursive: true });
			writeFileSync(
				join(target.siteRoot, "01-persona", "persona.json"),
				JSON.stringify({ persona_id: darkPersona }),
			);
		}
		writeAssignment(u1.siteRoot, {
			_schema_version: "1.1.0",
			site_id: "u-1",
			renderer_version: CURRENT,
			source: "seed",
			profile: darkIds[0],
			slots: { ...validSlots, hero: "hero-plain", columns: "two-col", header_nav: "brand-left", footer: "grid" },
		});
		writeAssignment(u2.siteRoot, {
			_schema_version: "1.1.0",
			site_id: "u-2",
			renderer_version: CURRENT,
			source: "seed",
			profile: darkIds[0],
			slots: { ...validSlots, hero: "hero-lede", columns: "single", header_nav: "brand-center", footer: "single-line" },
		});
		rootsB.set("u-1", u1.siteRoot);
		rootsB.set("u-2", u2.siteRoot);
		const u1Bytes = readFileSync(variantAssignmentPath(u1.siteRoot), "utf8");
		const u2Bytes = readFileSync(variantAssignmentPath(u2.siteRoot), "utf8");
		try {
			await ensureNetworkAssignments({
				networkId: "net-ex-b",
				configSiteIds: [...rootsB.keys()],
				targets: [u1, u2],
				siteRootFor: (siteId: string): string =>
					rootsB.get(siteId) ?? join(tmpdir(), "va-no-such-site"),
				upgrade: { to_version: CURRENT, site_ids: ["u-1", "u-2"] },
				currentVersion: CURRENT,
			});
			expect.unreachable();
		} catch (error) {
			expect(error).toBeInstanceOf(VariantAssignmentHalt);
			expect((error as VariantAssignmentHalt).code).toBe("VARIANT_PROFILE_SPREAD_EXHAUSTED");
		}
		expect(readFileSync(variantAssignmentPath(u1.siteRoot), "utf8")).toBe(u1Bytes);
		expect(readFileSync(variantAssignmentPath(u2.siteRoot), "utf8")).toBe(u2Bytes);
	});
});

// The homepage-chain repair rebuild runs --dev-source against sites already
// pinned by renderer_upgrade: the resolve must return each site's recorded
// (or upgrade-listed) version, never RENDERER_VERSION. G13 halted
// VARIANT_ASSIGNMENT_INVALID when dev-source resolved 1.11.1 against the
// 1.11.0-pinned assignment.
describe("resolveTargetVersions", () => {
	const record = (siteId: string, version: string): string => {
		const root = siteRoot(siteId);
		writeFileSync(
			join(root, "07-build", "build-record.json"),
			JSON.stringify({
				_schema_version: "1.0.0",
				site_id: siteId,
				renderer_version: version,
				site_url: `https://${siteId}.fixture.test`,
				dist_tree_hash: "h",
				input_hashes: Object.fromEntries(
					["persona", "sitemap", "page_schema", "link_plan", "dilutors", "content", "weave_manifest", "tokens", "images", "variant_assignment", "chrome", "chrome_plan", "design"].map((key) => [key, "h"]),
				),
			}),
		);
		return root;
	};

	test("built sites resolve their recorded renderer under a dev-source-shaped call", async () => {
		const pinned = record("site-1", "1.11.0");
		const fresh = siteRoot("site-2"); // no build record
		const versions = await resolveTargetVersions({
			targets: ["site-1", "site-2"],
			siteRootFor: (siteId) => (siteId === "site-1" ? pinned : fresh),
		});
		expect(versions.get("site-1")).toBe("1.11.0");
		expect(versions.get("site-2")).toBe(RENDERER_VERSION);
	});

	test("upgrade-listed sites resolve to_version", async () => {
		const built = record("site-1", "1.9.0");
		// site-2 carries a build record: a new site can never pin a pooled
		// renderer below the 1.12.0 package floor, so a listable upgrade target
		// must be already-built.
		const built2 = record("site-2", "1.9.0");
		const versions = await resolveTargetVersions({
			targets: ["site-1", "site-2"],
			siteRootFor: (siteId) => (siteId === "site-1" ? built : built2),
			upgrade: { to_version: "1.11.0", site_ids: ["site-1", "site-2"] },
		});
		expect(versions.get("site-1")).toBe("1.11.0");
		expect(versions.get("site-2")).toBe("1.11.0");
	});
});

// G14: the per-site dev-source render loaded the running modules.json
// inside resolveVariantAssignment, so a pinned site halted file-vs-running
// even after the wave resolved the recorded version. The resolve must take
// the caller-resolved version — picked from the frozen dirs at test time so
// a renderer bump never hardcodes.
describe("resolveVariantAssignment pinned version", () => {
	const OLDER = readdirSync(join(SKILL_DIR, "renderers"))
		.filter((v) => /^\d+\.\d+\.\d+$/.test(v) && v !== CURRENT_VERSION && existsSync(join(SKILL_DIR, "renderers", v, "modules.json")))
		.sort()[0]!;

	test("a file at the resolved pinned version validates instead of halting", async () => {
		const root = siteRoot("pin-1");
		writeAssignment(root, seededAssignment("pin-1", "sitemap-seed", OLDER));
		const out = await resolveVariantAssignment({
			siteId: "pin-1",
			siteRoot: root,
			seed: "sitemap-seed",
			rendererVersion: OLDER,
		});
		expect(out.wroteAssignment).toBe(false);
		expect(out.assignment).toEqual(seededAssignment("pin-1", "sitemap-seed", OLDER).slots);
	});

	test("without the resolved version the same file halts against the running renderer", async () => {
		const root = siteRoot("pin-2");
		writeAssignment(root, seededAssignment("pin-2", "sitemap-seed", OLDER));
		await expect(
			resolveVariantAssignment({ siteId: "pin-2", siteRoot: root, seed: "sitemap-seed" }),
		).rejects.toBeInstanceOf(VariantAssignmentHalt);
	});
});

// packageNav nav_routes selection (cut-heavy-satellite F2, moved verbatim
// from the deleted new-file package-nav.test.ts): the deleted whole-site
// chain test site-nav-routes.test.ts was the only proof that a chrome.json
// nav_routes selection reaches the emitted menu in order, grouped under the
// farthest selected non-home ancestor. packageNav is the pure function the
// package renderer builds that menu from; these cases run it in-process on
// the smallest input and fail on the same wrong outcomes.

const navInputs = (
	routes: string[],
	labels: Record<string, string>,
	pages: Array<{ url_path: string; parent_url_path: string | null; depth: number }>,
): SiteInputs =>
	({
		chrome: { nav_routes: routes, nav_labels: labels },
		sitemapPages: pages.map((page) => ({ ...page, page_kind: "article" })),
	}) as unknown as SiteInputs;

const NAV_PAGE_TABLE = [
	{ url_path: "/", parent_url_path: null, depth: 0 },
	{ url_path: "/services/", parent_url_path: "/", depth: 1 },
	{ url_path: "/services/ants/", parent_url_path: "/services/", depth: 2 },
	{ url_path: "/services/ants/carpenter/", parent_url_path: "/services/ants/", depth: 3 },
	{ url_path: "/about/", parent_url_path: "/", depth: 1 },
];

describe("packageNav nav_routes selection", () => {
	test("every selected route emits in nav_routes order with its label", () => {
		const nav = packageNav(
			navInputs(
				["/", "/services/", "/about/"],
				{ "/": "Home", "/services/": "Services", "/about/": "About" },
				NAV_PAGE_TABLE,
			),
		);
		expect(nav.map((entry) => [entry.urlPath, entry.title, entry.depth])).toEqual([
			["/", "Home", 0],
			["/services/", "Services", 0],
			["/about/", "About", 0],
		]);
	});

	test("a selected child anchors under its farthest selected non-home ancestor, never under home", () => {
		const nav = packageNav(
			navInputs(
				["/", "/services/", "/services/ants/", "/services/ants/carpenter/"],
				{
					"/": "Home",
					"/services/": "Services",
					"/services/ants/": "Ants",
					"/services/ants/carpenter/": "Carpenter ants",
				},
				NAV_PAGE_TABLE,
			),
		);
		const services = nav.find((entry) => entry.urlPath === "/services/");
		// carpenter's farthest selected ancestor is /services/, not its parent
		// /services/ants/: both selected descendants flatten one level deep
		// under the anchor in nav_routes order.
		expect(services?.children.map((entry) => [entry.urlPath, entry.depth])).toEqual([
			["/services/ants/", 1],
			["/services/ants/carpenter/", 1],
		]);
	});

	test("a selected grandchild with no selected intermediate parent anchors under the top selection", () => {
		const nav = packageNav(
			navInputs(
				["/services/", "/services/ants/carpenter/"],
				{ "/services/": "Services", "/services/ants/carpenter/": "Carpenter ants" },
				NAV_PAGE_TABLE,
			),
		);
		expect(nav).toHaveLength(1);
		expect(nav[0]?.children.map((entry) => [entry.urlPath, entry.depth])).toEqual([
			["/services/ants/carpenter/", 1],
		]);
	});

	test("home never anchors children even when selected", () => {
		const nav = packageNav(
			navInputs(["/", "/services/"], { "/": "Home", "/services/": "Services" }, NAV_PAGE_TABLE),
		);
		expect(nav.find((entry) => entry.urlPath === "/")?.children).toEqual([]);
	});
});
