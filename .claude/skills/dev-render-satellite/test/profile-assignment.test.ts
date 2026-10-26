/**
 * Profile spread at the assignment boundary (design-profiles leaf, brief
 * criteria 2-3). A fresh network at the largest package size draws a different
 * profile per site, the same seed reproduces the same draw, and recorded
 * holders keep their profile and reserve it against new draws. The loud halts
 * are VARIANT_PROFILE_SPREAD_EXHAUSTED, VARIANT_PROFILE_UNKNOWN and
 * VARIANT_PROFILE_MODE_UNSUPPORTED.
 *
 * Post-cutover (renderer-package-cutover): the profile pool only exists on
 * frozen pooled renderer dirs, so the "current" lane is the newest frozen
 * bundle carrying profiles.json instead of the skill-root modules.json.
 */

import { describe, expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { satelliteThemeMode } from "../../design-create-design-system/scripts/generate-satellite-tokens";
import type { ThemeMode } from "../../test-audit-satellite-network/scripts/contrast-core";
import {
	assignProfiles,
	ensureNetworkAssignments,
	parseVariantAssignment,
	siteThemeModeForId,
	VariantAssignmentHalt,
	variantAssignmentPath,
} from "../scripts/variant-assignment";
import {
	assertPoolDistinct,
	loadProfilePool,
	type DesignProfile,
} from "../scripts/profiles";

const SKILL_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const RENDERERS_DIR = join(SKILL_DIR, "renderers");
// The newest frozen pooled bundle carrying a profile pool.
const CURRENT_VERSION = readdirSync(RENDERERS_DIR)
	.filter((name) =>
		/^\d+\.\d+\.\d+$/.test(name) &&
		existsSync(join(RENDERERS_DIR, name, "modules.json")) &&
		existsSync(join(RENDERERS_DIR, name, "profiles.json")),
	)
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

const networkConfigSchema = JSON.parse(
	readFileSync(
		join(
			SKILL_DIR,
			"..",
			"..",
			"workspaces",
			"seo",
			"satellite-network",
			"schemas",
			"satellite-network-config.schema.json",
		),
		"utf8",
	),
) as { properties: { package: { properties: { size: { enum: number[] } } } } };
const MAX_PACKAGE_SIZE = Math.max(
	...networkConfigSchema.properties.package.properties.size.enum,
);

/** Deterministic persona id hashing to the requested theme mode. */
const modeCache = new Map<ThemeMode, string>();
function personaIdFor(mode: ThemeMode): string {
	const cached = modeCache.get(mode);
	if (cached !== undefined) return cached;
	for (let index = 0; index < 2000; index += 1) {
		const candidate = "probe-mode-" + String(index);
		if (satelliteThemeMode(candidate) === mode) {
			modeCache.set(mode, candidate);
			return candidate;
		}
	}
	throw new Error("no persona id found for mode " + mode);
}

const validSlots = {
	header_nav: "nav-minimal",
	hero: "hero-plain",
	hierarchy: "deep-nav",
	columns: "two-col",
	footer: "grid",
};

function siteRoot(siteId: string, mode: ThemeMode = "light"): string {
	const root = join(mkdtempSync(join(tmpdir(), "pa-")), siteId);
	mkdirSync(join(root, "07-build"), { recursive: true });
	mkdirSync(join(root, "01-persona"), { recursive: true });
	writeFileSync(
		join(root, "01-persona", "persona.json"),
		JSON.stringify({ persona_id: personaIdFor(mode), business_name: siteId }),
	);
	mkdirSync(join(root, "03-ia"), { recursive: true });
	writeFileSync(
		join(root, "03-ia", "sitemap.json"),
		JSON.stringify({ seed: "seed-" + siteId }),
	);
	return root;
}

function writeAssignment(
	root: string,
	siteId: string,
	profile: string,
	overrides: Record<string, unknown> = {},
): void {
	writeFileSync(
		variantAssignmentPath(root),
		JSON.stringify({
			_schema_version: "1.1.0",
			site_id: siteId,
			renderer_version: CURRENT_VERSION,
			source: "seed",
			profile,
			slots: validSlots,
			...overrides,
		}),
	);
}

const validProfileOf = (): DesignProfile => loadProfilePool(CURRENT_VERSION)[0] as DesignProfile;

async function assignAll(siteIds: string[], networkId: string): Promise<Map<string, string>> {
	const targets = siteIds.map((siteId) => ({
		siteId,
		siteRoot: siteRoot(siteId),
		rendererVersion: CURRENT_VERSION,
	}));
	const rootFor = new Map(targets.map((target) => [target.siteId, target.siteRoot]));
	await ensureNetworkAssignments({
		networkId,
		configSiteIds: siteIds,
		targets,
		siteRootFor: (siteId: string): string =>
			rootFor.get(siteId) ?? join(tmpdir(), "pa-no-such-site"),
	});
	const out = new Map<string, string>();
	for (const target of targets) {
		const profile = (await parseVariantAssignment(target.siteRoot)).profile;
		expect(typeof profile, target.siteId + " needs a recorded profile").toBe("string");
		out.set(target.siteId, profile as string);
	}
	return out;
}

describe("profile spread (criterion 2)", () => {
	test("a fresh network at the largest package size gets a different profile per site", async () => {
		const siteIds = Array.from(
			{ length: MAX_PACKAGE_SIZE },
			(_, index) => "p-" + String(index + 1),
		);
		const profiles = await assignAll(siteIds, "net-pa-spread");
		expect(new Set(profiles.values()).size).toBe(siteIds.length);
		const pool = loadProfilePool(CURRENT_VERSION);
		for (const id of profiles.values()) {
			expect(pool.some((profile) => profile.id === id), "unknown id " + id).toBe(true);
		}
	});

	test("the same seed reproduces the same profiles on a fresh copy of the network", async () => {
		const siteIds = ["d-1", "d-2", "d-3", "d-4", "d-5"];
		const first = await assignAll(siteIds, "net-pa-determinism");
		const second = await assignAll(siteIds, "net-pa-determinism");
		expect([...second.entries()].sort()).toEqual([...first.entries()].sort());
	});

	test("a rerun keeps every recorded holder, including offline sites, and reserves their profiles", async () => {
		const siteIds = ["h-1", "h-2", "h-3", "h-4", "h-5"];
		const first = await assignAll(siteIds, "net-pa-holders");
		// h-1 goes offline: a later run targets the other sites only.
		const remaining = siteIds.slice(1);
		const secondTargets = remaining.map((siteId) => {
			const root = siteRoot(siteId);
			writeAssignment(root, siteId, first.get(siteId) as string);
			return { siteId, siteRoot: root, rendererVersion: CURRENT_VERSION };
		});
		const offlineRoot = siteRoot("h-1");
		writeAssignment(offlineRoot, "h-1", first.get("h-1") as string);
		const rootFor = new Map(
			[...secondTargets, { siteId: "h-1", siteRoot: offlineRoot, rendererVersion: CURRENT_VERSION }].map(
				(t) => [t.siteId, t.siteRoot],
			),
		);
		// Add fresh uncovered sites; none may draw h-1's recorded profile.
		const freshTargets = ["f-1", "f-2"].map((siteId) => ({
			siteId,
			siteRoot: siteRoot(siteId),
			rendererVersion: CURRENT_VERSION,
		}));
		for (const target of freshTargets) rootFor.set(target.siteId, target.siteRoot);
		const before = readFileSync(variantAssignmentPath(offlineRoot), "utf8");
		await ensureNetworkAssignments({
			networkId: "net-pa-holders",
			configSiteIds: [...siteIds, "f-1", "f-2"],
			targets: [...secondTargets, ...freshTargets],
			siteRootFor: (siteId: string): string =>
				rootFor.get(siteId) ?? join(tmpdir(), "pa-no-such-site"),
		});
		expect(readFileSync(variantAssignmentPath(offlineRoot), "utf8")).toBe(before);
		const heldProfiles = new Set(first.values());
		for (const target of freshTargets) {
				const profile = (await parseVariantAssignment(target.siteRoot)).profile;
			expect(heldProfiles.has(profile as string), String(profile) + " must not reuse a held profile").toBe(false);
		}
	});
});

describe("profile halts (criterion 3)", () => {
	test("assignProfiles halts VARIANT_PROFILE_SPREAD_EXHAUSTED when the pool cannot cover the sites", () => {
		const one = validProfileOf();
		try {
			assignProfiles({
				siteIds: ["x-1", "x-2"],
				networkSeed: "net-pa-exhaust",
				pool: [one],
				occupied: new Set(),
				modeFor: () => "light",
			});
			expect.unreachable();
		} catch (error) {
			expect(error).toBeInstanceOf(VariantAssignmentHalt);
			expect((error as VariantAssignmentHalt).code).toBe("VARIANT_PROFILE_SPREAD_EXHAUSTED");
		}
	});

	test("assignProfiles halts VARIANT_PROFILE_SPREAD_EXHAUSTED when free candidates are all occupied", () => {
		const pool = loadProfilePool(CURRENT_VERSION).slice(0, 2);
		try {
			assignProfiles({
				siteIds: ["x-1", "x-2", "x-3"],
				networkSeed: "net-pa-occupied",
				pool,
				occupied: new Set(pool.map((profile) => profile.id)),
				modeFor: () => "light",
			});
			expect.unreachable();
		} catch (error) {
			expect((error as VariantAssignmentHalt).code).toBe("VARIANT_PROFILE_SPREAD_EXHAUSTED");
		}
	});

	test("a recorded profile unknown to the target renderer version halts VARIANT_PROFILE_UNKNOWN", async () => {
		const root = siteRoot("u-1");
		writeAssignment(root, "u-1", "no-such-profile");
		try {
			await parseVariantAssignment(root);
			expect.unreachable();
		} catch (error) {
			expect(error).toBeInstanceOf(VariantAssignmentHalt);
			expect((error as VariantAssignmentHalt).code).toBe("VARIANT_PROFILE_UNKNOWN");
		}
	});

	test("a recorded profile that does not support the site's theme mode halts VARIANT_PROFILE_MODE_UNSUPPORTED", async () => {
		const lightOnly = loadProfilePool(CURRENT_VERSION).find(
			(profile) => !profile.themeModes.includes("dark"),
		) as DesignProfile;
		expect(lightOnly, "the pool needs at least one non-dark profile for this case").toBeDefined();
		const root = siteRoot("m-1", "dark");
		writeAssignment(root, "m-1", lightOnly.id);
		try {
			await ensureNetworkAssignments({
				networkId: "net-pa-mode",
				configSiteIds: ["m-1"],
				targets: [{ siteId: "m-1", siteRoot: root, rendererVersion: CURRENT_VERSION }],
				siteRootFor: () => join(tmpdir(), "pa-no-such-site"),
			});
			expect.unreachable();
		} catch (error) {
			expect(error).toBeInstanceOf(VariantAssignmentHalt);
			expect((error as VariantAssignmentHalt).code).toBe("VARIANT_PROFILE_MODE_UNSUPPORTED");
			expect((error as Error).message).toContain(lightOnly.id);
		}
	});
});

describe("site theme mode (criterion 3)", () => {
	// variant-assignment.ts inlines the persona-mode derivation so the module
	// stays self-contained for sandboxed copies and the frozen bundle; this
	// test is the drift guard against the canonical implementation.
	test("siteThemeModeForId matches satelliteThemeMode for every persona id", () => {
		for (let index = 0; index < 100; index += 1) {
			const id = `mode-drift-${String(index)}`;
			expect(siteThemeModeForId(id)).toBe(satelliteThemeMode(id));
		}
	});
});

describe("pool integrity (criterion 5)", () => {
	test("the committed pool is pairwise distinct on every visual axis", () => {
		expect(() => assertPoolDistinct(loadProfilePool(CURRENT_VERSION))).not.toThrow();
	});

	test("a profile matching another on every visual axis is refused", () => {
		const pool = loadProfilePool(CURRENT_VERSION);
		const first = pool[0] as DesignProfile;
		const twin = { ...first, id: "twin-of-" + first.id };
		try {
			assertPoolDistinct([...pool, twin]);
			expect.unreachable();
		} catch (error) {
			expect(error).toBeInstanceOf(VariantAssignmentHalt);
			expect((error as VariantAssignmentHalt).code).toBe("PROFILE_POOL_DUPLICATE");
		}
	});
});
