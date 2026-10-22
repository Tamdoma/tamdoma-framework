import { expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { resetRepoRootCache, setRepoRootOverride } from "../../_shared/libraries/repo-paths";
import { applyReviewRepair } from "../scripts/apply-review-repair";
import { loadVariantModuleTable, parseVariantAssignment, type VariantSlot } from "../scripts/variant-assignment";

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
		input_hashes: Object.fromEntries(["persona", "sitemap", "page_schema", "link_plan", "dilutors", "content", "weave_manifest", "tokens", "images", "variant_assignment", "chrome", "chrome_plan"].map((key) => [key, ""])),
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
