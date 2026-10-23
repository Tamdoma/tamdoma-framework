import { describe, expect, test } from "bun:test";
import { existsSync, mkdtempSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const SCRIPT = join(import.meta.dir, "..", "scripts", "design-prep.ts");

interface FixtureSite {
	hasDesign?: boolean;
	repairsUsed?: number;
	bindingRepair?: object;
	reviewRequest?: object;
	homeDisplay?: boolean;
}

function fixtureNetwork(sites: Record<string, FixtureSite>, opts: { operatorNamed?: string[] } = {}): string {
	const root = mkdtempSync(join(tmpdir(), "design-prep-"));
	writeFileSync(
		join(root, "network.json"),
		JSON.stringify({
			network_id: "test-network",
			sites: Object.keys(sites).map((site_id) => ({ site_id })),
		})
	);
	mkdirSync(join(root, "00-network"), { recursive: true });
	if (opts.operatorNamed !== undefined) {
		writeFileSync(
			join(root, "00-network", "homepage-design-request.json"),
			JSON.stringify({ operator_named_sites: opts.operatorNamed })
		);
	}
	writeFileSync(
		join(root, "00-network", "homepage-directions.json"),
		JSON.stringify(
			Object.keys(sites).map((site_id, i) => ({ site_id, direction: `direction-${i}` }))
		)
	);
	for (const [siteId, site] of Object.entries(sites)) {
		const siteDir = join(root, siteId);
		mkdirSync(join(siteDir, "07-content", "home"), { recursive: true });
		writeFileSync(join(siteDir, "07-content", "home", "body.md"), "body");
		mkdirSync(join(siteDir, "07-assets"), { recursive: true });
		writeFileSync(join(siteDir, "07-assets", "photos.json"), "{}");
		if (site.homeDisplay !== false) {
			mkdirSync(join(siteDir, "04-content"), { recursive: true });
			writeFileSync(join(siteDir, "04-content", "home-display.json"), "{}");
		}
		if (site.hasDesign) {
			const designDir = join(siteDir, "05-design-system", "homepage-design");
			mkdirSync(designDir, { recursive: true });
			writeFileSync(
				join(designDir, "manifest.json"),
				JSON.stringify({ manifest_version: 1, revision: 1, repairs_used: site.repairsUsed ?? 0 })
			);
		}
		if (site.bindingRepair) {
			mkdirSync(join(siteDir, "05-design-system", "homepage-design"), { recursive: true });
			writeFileSync(
				join(siteDir, "05-design-system", "homepage-design", "binding-repair.json"),
				JSON.stringify(site.bindingRepair)
			);
		}
		if (site.reviewRequest) {
			mkdirSync(join(siteDir, "05-design-system"), { recursive: true });
			writeFileSync(
				join(siteDir, "05-design-system", "design-review-request.json"),
				JSON.stringify(site.reviewRequest)
			);
		}
	}
	return root;
}

function run(networkId: string, root: string): { status: number; out: string } {
	const result = spawnSync("bun", [SCRIPT, networkId, "--root", root], { encoding: "utf8" });
	return {
		status: result.status ?? 1,
		out: `${result.stdout ?? ""}${result.stderr ?? ""}`,
	};
}

function handoffs(root: string): string[] {
	const dir = join(root, "00-network", "homepage-design-handoffs");
	return existsSync(dir) ? readdirSync(dir) : [];
}

describe("design-prep classification", () => {
	test("a site with no design and full prerequisites gets a create unit", () => {
		const root = fixtureNetwork({ "site-1": {} });
		const result = run("test-network", root);
		expect(result.status).toBe(0);
		expect(handoffs(root)).toContain("site-1.json");
	});

	test("missing home-display.json puts the site in needs_display_copy with no design handoff", () => {
		const root = fixtureNetwork({ "site-1": { homeDisplay: false } });
		expect(run("test-network", root).status).toBe(0);
		expect(handoffs(root)).not.toContain("site-1.json");
		const ledger = readFileSync(join(root, "00-network", "homepage-design-prep.json"), "utf8");
		expect(ledger).toContain("needs_display_copy");
	});

	test("a binding-repair naming missing: photo puts the site in needs_photo_gate", () => {
		const root = fixtureNetwork({
			"site-1": {
				hasDesign: true,
				bindingRepair: { site: "site-1", missing: "photo", binding: "{{photo.hero}}" },
			},
		});
		expect(run("test-network", root).status).toBe(0);
		const ledger = readFileSync(join(root, "00-network", "homepage-design-prep.json"), "utf8");
		expect(ledger).toContain("needs_photo_gate");
	});

	test("an unchanged design with no triggers emits zero handoffs", () => {
		const root = fixtureNetwork({ "site-1": { hasDesign: true } });
		expect(run("test-network", root).status).toBe(0);
		expect(handoffs(root).filter((name) => name.startsWith("site-1"))).toEqual([]);
	});

	test("an operator-named site gets a fresh create unit even with a saved design", () => {
		const root = fixtureNetwork({ "site-1": { hasDesign: true, repairsUsed: 1 } }, { operatorNamed: ["site-1"] });
		expect(run("test-network", root).status).toBe(0);
		expect(handoffs(root)).toContain("site-1.json");
		const handoff = JSON.parse(readFileSync(join(root, "00-network", "homepage-design-handoffs", "site-1.json"), "utf8"));
		expect(handoff.route).toBe("default");
	});

	test("a stale handoff for a site with no emitted unit is pruned", () => {
		// A.F1 realistic source: phase re-entry after a completed design run.
		// runBatchPhase dispatches every .json in the handoff dir, so a file
		// left by the earlier run redispatches an unchanged site's paid unit.
		const root = fixtureNetwork({ "site-1": { hasDesign: true } });
		mkdirSync(join(root, "00-network", "homepage-design-handoffs"), { recursive: true });
		writeFileSync(join(root, "00-network", "homepage-design-handoffs", "site-1.json"), "{}");
		expect(run("test-network", root).status).toBe(0);
		expect(handoffs(root)).toEqual([]);
	});

	test("the renderer upgrade pin lists every designed site", () => {
		// D10: site_ids is every designed site, not this run's emitted units —
		// an unchanged designed site with a below-floor renderer still halts
		// the build without the upgrade.
		const root = fixtureNetwork({ "site-1": { hasDesign: true }, "site-2": {} });
		expect(run("test-network", root).status).toBe(0);
		const pin = JSON.parse(readFileSync(join(root, "00-network", "renderer-upgrade.json"), "utf8"));
		expect(pin.site_ids).toContain("site-1");
		expect(pin.site_ids).toContain("site-2");
	});
});

describe("design-prep repair bound", () => {
	test("a review request with repairs_used >= 1 reports blocked and emits no handoff", () => {
		const root = fixtureNetwork({
			"site-1": { hasDesign: true, repairsUsed: 1, reviewRequest: { reasons: ["too similar to site-2"] } },
		});
		expect(run("test-network", root).status).toBe(0);
		expect(handoffs(root)).not.toContain("site-1.json");
		const blocked = JSON.parse(readFileSync(join(root, "00-network", "homepage-design-blocked.json"), "utf8"));
		expect(blocked.some((row: { site: string }) => row.site === "site-1")).toBe(true);
	});

	test("a first review request emits a repair unit with reasons", () => {
		const root = fixtureNetwork({
			"site-1": { hasDesign: true, repairsUsed: 0, reviewRequest: { reasons: ["too similar to site-2"] } },
		});
		expect(run("test-network", root).status).toBe(0);
		const handoff = JSON.parse(readFileSync(join(root, "00-network", "homepage-design-handoffs", "site-1.json"), "utf8"));
		expect(handoff.inputs.repair.kind).toBe("design");
		expect(handoff.inputs.repair.items).toContain("too similar to site-2");
	});
});
