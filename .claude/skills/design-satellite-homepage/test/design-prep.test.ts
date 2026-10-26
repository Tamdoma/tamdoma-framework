import { describe, expect, test } from "bun:test";
import { existsSync, mkdtempSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { load as loadYaml } from "js-yaml";

const SCRIPT = join(import.meta.dir, "..", "scripts", "design-prep.ts");

interface FixtureSite {
	/** write a manifest_version 2 package under 05-design-system/site-design/ */
	hasPackage?: boolean;
	/** write a manifest_version 1 homepage-only design under 05-design-system/homepage-design/ */
	hasHomepageDesign?: boolean;
	cycle?: number;
	revision?: number;
	repairsUsed?: number;
	bindingRepair?: object;
	reviewRequest?: object;
	homeDisplay?: boolean;
	/** write 07-build/build-record.json (the site was built once) */
	built?: boolean;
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
			Object.keys(sites).map((site_id, i) => ({
				site_id,
				direction: `direction-${i}`,
				kinds: { home: `idea-${i}`, about: `about-idea-${i}` },
			}))
		)
	);
	for (const [siteId, site] of Object.entries(sites)) {
		const siteDir = join(root, siteId);
		mkdirSync(join(siteDir, "04-content", "pages"), { recursive: true });
		writeFileSync(join(siteDir, "04-content", "pages", "home.md"), "body");
		mkdirSync(join(siteDir, "06-images"), { recursive: true });
		writeFileSync(join(siteDir, "06-images", "photos.json"), "{}");
		mkdirSync(join(siteDir, "03-ia"), { recursive: true });
		writeFileSync(join(siteDir, "03-ia", "sitemap.json"), JSON.stringify({ pages: [{ page_kind: "home" }] }));
		if (site.homeDisplay !== false) {
			mkdirSync(join(siteDir, "04-content"), { recursive: true });
			writeFileSync(join(siteDir, "04-content", "home-display.json"), "{}");
		}
		if (site.built) {
			mkdirSync(join(siteDir, "07-build"), { recursive: true });
			writeFileSync(join(siteDir, "07-build", "build-record.json"), "{}");
		}
		if (site.hasPackage) {
			const designDir = join(siteDir, "05-design-system", "site-design");
			mkdirSync(designDir, { recursive: true });
			writeFileSync(
				join(designDir, "manifest.json"),
				JSON.stringify({
					manifest_version: 2,
					cycle: site.cycle ?? 1,
					revision: site.revision ?? 1,
					repairs_used: site.repairsUsed ?? 0,
				})
			);
		}
		if (site.hasHomepageDesign) {
			const designDir = join(siteDir, "05-design-system", "homepage-design");
			mkdirSync(designDir, { recursive: true });
			writeFileSync(
				join(designDir, "manifest.json"),
				JSON.stringify({ manifest_version: 1, revision: site.revision ?? 1, repairs_used: site.repairsUsed ?? 0 })
			);
		}
		if (site.bindingRepair) {
			mkdirSync(join(siteDir, "05-design-system", "site-design"), { recursive: true });
			writeFileSync(
				join(siteDir, "05-design-system", "site-design", "binding-repair.json"),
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

function spec(root: string, siteId: string): Record<string, unknown> {
	return loadYaml(
		readFileSync(join(root, "00-network", "homepage-design-specs", siteId + ".yaml"), "utf8")
	) as Record<string, unknown>;
}

describe("design-prep classification", () => {
	test("a new unbuilt site with full prerequisites gets a create unit starting cycle 1", () => {
		const root = fixtureNetwork({ "site-1": {} });
		const result = run("test-network", root);
		expect(result.status).toBe(0);
		expect(handoffs(root)).toContain("site-1.json");
		const emitted = spec(root, "site-1");
		expect(emitted.cycle).toBe(1);
		expect(emitted.revision).toBe(1);
		expect(emitted.repairs_used).toBe(0);
	});

	test("a built site with no package is never selected on its own", () => {
		// The update cycle reopened the site (baseline recorded), but it has no
		// design package; prep must skip it instead of emitting a create unit.
		const root = fixtureNetwork({ "site-1": { built: true } });
		expect(run("test-network", root).status).toBe(0);
		expect(handoffs(root).filter((name) => name.startsWith("site-1"))).toEqual([]);
	});

	test("a saved homepage-only design is never treated as a package", () => {
		const root = fixtureNetwork({ "site-1": { hasHomepageDesign: true, built: true } });
		expect(run("test-network", root).status).toBe(0);
		expect(handoffs(root).filter((name) => name.startsWith("site-1"))).toEqual([]);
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
				hasPackage: true,
				bindingRepair: { site: "site-1", missing: "photo", binding: "{{photo.hero}}" },
			},
		});
		expect(run("test-network", root).status).toBe(0);
		const ledger = readFileSync(join(root, "00-network", "homepage-design-prep.json"), "utf8");
		expect(ledger).toContain("needs_photo_gate");
	});

	test("an unchanged package with no triggers emits zero handoffs", () => {
		const root = fixtureNetwork({ "site-1": { hasPackage: true } });
		expect(run("test-network", root).status).toBe(0);
		expect(handoffs(root).filter((name) => name.startsWith("site-1"))).toEqual([]);
	});

	test("an operator-named site gets a new cycle even with a saved package", () => {
		const root = fixtureNetwork({ "site-1": { hasPackage: true, cycle: 2, revision: 3, repairsUsed: 1 } }, { operatorNamed: ["site-1"] });
		expect(run("test-network", root).status).toBe(0);
		expect(handoffs(root)).toContain("site-1.json");
		const handoff = JSON.parse(readFileSync(join(root, "00-network", "homepage-design-handoffs", "site-1.json"), "utf8"));
		expect(handoff.route).toBe("default");
		const emitted = spec(root, "site-1");
		expect(emitted.cycle).toBe(3);
		expect(emitted.repairs_used).toBe(0);
		expect(emitted.repair).toBeUndefined();
	});

	test("an operator-named built site with no package starts cycle 1", () => {
		const root = fixtureNetwork({ "site-1": { built: true } }, { operatorNamed: ["site-1"] });
		expect(run("test-network", root).status).toBe(0);
		expect(handoffs(root)).toContain("site-1.json");
		expect(spec(root, "site-1").cycle).toBe(1);
	});

	test("a stale handoff for a site with no emitted unit is pruned", () => {
		// A.F1 realistic source: phase re-entry after a completed design run.
		// runBatchPhase dispatches every .json in the handoff dir, so a file
		// left by the earlier run redispatches an unchanged site's paid unit.
		const root = fixtureNetwork({ "site-1": { hasPackage: true } });
		mkdirSync(join(root, "00-network", "homepage-design-handoffs"), { recursive: true });
		writeFileSync(join(root, "00-network", "homepage-design-handoffs", "site-1.json"), "{}");
		expect(run("test-network", root).status).toBe(0);
		expect(handoffs(root)).toEqual([]);
	});

	test("the renderer upgrade pin lists every designed site", () => {
		// D10: site_ids is every designed site, not this run's emitted units —
		// an unchanged designed site on an older renderer still needs the pin.
		const root = fixtureNetwork({ "site-1": { hasPackage: true }, "site-2": {} });
		expect(run("test-network", root).status).toBe(0);
		const pin = JSON.parse(readFileSync(join(root, "00-network", "renderer-upgrade.json"), "utf8"));
		expect(pin.site_ids).toContain("site-1");
		expect(pin.site_ids).toContain("site-2");
	});
});

describe("design-prep repair bound", () => {
	test("a review request after the one cycle repair reports blocked, whatever the revision", () => {
		// The revision bumped twice since the spent repair; the bound reads
		// repairs_used within the cycle, not the revision number.
		const root = fixtureNetwork({
			"site-1": { hasPackage: true, revision: 4, repairsUsed: 1, reviewRequest: { reasons: ["still similar to site-2"] } },
		});
		expect(run("test-network", root).status).toBe(0);
		expect(handoffs(root)).not.toContain("site-1.json");
		const blocked = JSON.parse(readFileSync(join(root, "00-network", "homepage-design-blocked.json"), "utf8"));
		expect(blocked.some((row: { site: string }) => row.site === "site-1")).toBe(true);
	});

	test("a first review request emits a repair unit keeping the cycle with reasons", () => {
		const root = fixtureNetwork({
			"site-1": { hasPackage: true, cycle: 2, revision: 1, repairsUsed: 0, reviewRequest: { reasons: ["too similar to site-2"] } },
		});
		expect(run("test-network", root).status).toBe(0);
		const handoff = JSON.parse(readFileSync(join(root, "00-network", "homepage-design-handoffs", "site-1.json"), "utf8"));
		expect(handoff.inputs.repair.kind).toBe("design");
		expect(handoff.inputs.repair.items).toContain("too similar to site-2");
		const emitted = spec(root, "site-1");
		expect(emitted.cycle).toBe(2);
		expect(emitted.revision).toBe(2);
		expect(emitted.repairs_used).toBe(1);
		expect((emitted.repair as { reasons?: string[] } | undefined)?.reasons).toEqual(["too similar to site-2"]);
	});
});
