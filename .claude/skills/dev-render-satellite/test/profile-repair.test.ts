import { expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { resetRepoRootCache, setRepoRootOverride } from "../../_shared/libraries/repo-paths";
import { loadProfilePool } from "../scripts/profiles";
import { applyReviewRepair } from "../scripts/apply-review-repair";
import { loadVariantModuleTable, parseVariantAssignment, pickProfileForSite, resolveVariantAssignment, type VariantSlot } from "../scripts/variant-assignment";

function writeJson(file: string, value: object): void {
	mkdirSync(dirname(file), { recursive: true });
	writeFileSync(file, JSON.stringify(value));
}

function stageRepair(root: string, version: string): string {
	const networkRoot: string = join(root, "seo/satellite-network/profile-repair");
	const siteRoot: string = join(networkRoot, "site-1");
	const table = loadVariantModuleTable(version);
	const slots = Object.fromEntries(Object.entries(table).map(([slot, modules]) => [slot, modules[0]])) as Record<VariantSlot, string>;
	writeJson(join(siteRoot, "07-build/variant-assignment.json"), {
		_schema_version: "1.0.0", site_id: "site-1", renderer_version: version, source: "seed", slots,
	});
	writeJson(join(siteRoot, "07-build/build-record.json"), {
		_schema_version: "1.0.0", site_id: "site-1", renderer_version: version,
		site_url: "https://site-1.test", dist_tree_hash: "a".repeat(64), built_at: "2026-10-22T00:00:00Z",
		input_hashes: Object.fromEntries(["persona", "sitemap", "page_schema", "link_plan", "dilutors", "content", "weave_manifest", "tokens", "images", "variant_assignment", "chrome", "chrome_plan", "design"].map((key) => [key, ""])),
	});
	writeJson(join(networkRoot, "08-review/repairs.json"), {
		review_results: [], p2_coverage: [], repairs: [{
			unit_id: "site-1", kind: "assignment",
			items: [{ kind: "assignment", slots: { hero: "hero-split" }, failure: "existing assignment review finding" }],
		}],
	});
	return siteRoot;
}

test("regression F3: an old-pin assignment repair remains parseable by its renderer", async () => {
	const root: string = mkdtempSync(join(tmpdir(), "old-pin-repair-"));
	// setRepoRootOverride does not clear the cached root (detectRepoRoot
	// checks the cache first); a sibling file's beforeAll may already have
	// cached a fixture root, so reset before binding the override.
	resetRepoRootCache();
	setRepoRootOverride(root);
	try {
		const siteRoot: string = stageRepair(root, "1.10.1");
		await expect(applyReviewRepair("profile-repair", "site-1")).rejects.toThrow("satellite-network-config.json");
		const assignment = await parseVariantAssignment(siteRoot);
		expect(assignment._schema_version).toBe("1.0.0");
		expect(assignment.renderer_version).toBe("1.10.1");
		expect(assignment.slots.hero).toBe("hero-split");
	} finally {
		resetRepoRootCache();
		rmSync(root, { recursive: true, force: true });
	}
});

test("regression A-F2: resolve and repair draws reserve offline peer profiles", async () => {
	// The pool only lives on frozen pooled renderer dirs post-cutover; pin to
	// the newest one carrying profiles.json.
	const renderersDir: string = join(dirname(fileURLToPath(import.meta.url)), "../renderers");
	const version: string = readdirSync(renderersDir)
		.filter((name) => /\d+\.\d+\.\d+/.test(name)
			&& existsSync(join(renderersDir, name, "modules.json"))
			&& existsSync(join(renderersDir, name, "profiles.json")))
		.sort()
		.pop() as string;
	for (const action of ["fresh", "legacy", "repair"] as const) {
		const root: string = mkdtempSync(join(tmpdir(), "profile-occupancy-"));
		resetRepoRootCache();
		setRepoRootOverride(root);
		try {
			const siteRoot: string = stageRepair(root, version);
			const networkSeed: string = action === "repair" ? "profile-repair|site-1|repair" : "occupancy-seed|resolve";
			const held: string = pickProfileForSite({ siteId: "site-1", networkSeed, pool: loadProfilePool(version), occupied: new Set<string>(), mode: null });
			writeJson(join(dirname(siteRoot), "offline-peer/07-build/variant-assignment.json"), {
				_schema_version: "1.1.0", site_id: "offline-peer", renderer_version: version, source: "review", profile: held, slots: {},
			});
			if (action === "fresh") rmSync(join(siteRoot, "07-build/variant-assignment.json"));
			if (action === "repair") {
				await expect(applyReviewRepair("profile-repair", "site-1")).rejects.toThrow("satellite-network-config.json");
			} else {
				await resolveVariantAssignment({ siteId: "site-1", siteRoot, seed: "occupancy-seed", rendererVersion: version });
			}
			const assignment = await parseVariantAssignment(siteRoot);
			expect(assignment.profile, action + " must preserve the offline holder's seat").not.toBe(held);
			expect(assignment.profile).not.toBeNull();
		} finally {
			resetRepoRootCache();
			rmSync(root, { recursive: true, force: true });
		}
	}
});
