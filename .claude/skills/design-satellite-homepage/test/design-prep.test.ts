import { describe, expect, test } from "bun:test";
import { existsSync, mkdtempSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { copyFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { load as loadYaml } from "js-yaml";

const SCRIPT = join(import.meta.dir, "..", "scripts", "design-prep.ts");
const REPO_ROOT = resolve(import.meta.dir, "..", "..", "..", "..");
const PRETOOL_SCRIPT = join(REPO_ROOT, ".claude", "hooks", "pretool", "pretool-skill.ts");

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
	/** write 04-content/link-plan.json with this site_placement */
	clientLinkPlacement?: "footer" | "rank" | "home";
	/** write 07-build/build-record.json (the site was built once) */
	built?: boolean;
}

function fixtureNetwork(sites: Record<string, FixtureSite>, opts: { operatorNamed?: string[]; directions?: boolean } = {}): string {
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
	if (opts.directions !== false) {
		writeDirections(root, Object.keys(sites));
	}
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
		if (site.clientLinkPlacement !== undefined) {
			writeFileSync(
				join(siteDir, "04-content", "link-plan.json"),
				JSON.stringify({
					site_placement: site.clientLinkPlacement,
					client_url: "https://client.example/",
					pages: [],
				})
			);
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

function writeDirections(root: string, siteIds: string[]): void {
	writeFileSync(
		join(root, "00-network", "homepage-directions.json"),
		JSON.stringify(
			siteIds.map((site_id, i) => ({
				site_id,
				direction: `direction-${i}`,
				kinds: { home: `idea-${i}`, about: `about-idea-${i}` },
			}))
		)
	);
}

function run(networkId: string, root: string, env: Record<string, string> = {}): { status: number; out: string } {
	const result = spawnSync("bun", [SCRIPT, networkId, "--root", root], {
		encoding: "utf8",
		env: { ...process.env, ...env },
	});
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

	test("the spec carries the site's client_link_placement", () => {
		const root = fixtureNetwork({ "site-1": { clientLinkPlacement: "rank" } });
		expect(run("test-network", root).status).toBe(0);
		expect(handoffs(root)).toContain("site-1.json");
		expect(spec(root, "site-1").client_link_placement).toBe("rank");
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

// design-attempt-identity (Q2): plan and site handoff ids carry a generation
// / cycle+revision so a new design generation never reuses a DONE log path,
// while identical outstanding work keeps its id. The DONE evidence a raised
// id must clear lives under the spec root (TAMDOMA_TEST_SPEC_ROOT), resolved
// through the same resolveRepoPathField pretool's log-collision guard uses.
describe("design-prep attempt identities", () => {
	const NETWORK = "attempt-network";

	function designLogRel(networkId: string, handoffId: string): string {
		return join(
			"workspaces", "seo", "satellite-network", networkId, "design-logs", handoffId + ".md"
		);
	}

	function seedDoneLog(specRoot: string, networkId: string, handoffId: string, frontmatter = "result: DONE\n"): void {
		const file = join(specRoot, designLogRel(networkId, handoffId));
		mkdirSync(dirname(file), { recursive: true });
		writeFileSync(file, `---\nskill: design-satellite-homepage\n${frontmatter}---\n\n# log\n`);
	}

	function handoff(root: string, name: string): { id: string; outputs: { log_path: string } } {
		return JSON.parse(
			readFileSync(join(root, "00-network", "homepage-design-handoffs", name), "utf8")
		);
	}

	// Seats the same blueprint state chain-design-close.test.ts uses so the
	// real pretool-skill admission reaches (and passes) every rule before and
	// after the log-collision check for the emitted blueprint handoff.
	function seatPretoolFixture(root: string): void {
		mkdirSync(join(root, ".claude", "workspaces", "seo", "blueprints"), { recursive: true });
		copyFileSync(
			join(REPO_ROOT, ".claude", "workspaces", "seo", "blueprints", "satellite-network-v2.md"),
			join(root, ".claude", "workspaces", "seo", "blueprints", "satellite-network-v2.md")
		);
		writeFileSync(
			join(root, ".claude", "workspaces", "seo", "manifest.yaml"),
			"name: seo\nscope: named\ndefault_artifact_root: seo/\ndefault_planning_root: .spec/workspaces/seo/\n"
		);
		// The admission rules load their schemas from the fixture checkout.
		mkdirSync(join(root, ".claude", "schemas"), { recursive: true });
		for (const schema of ["resume-state.schema.yaml", "state-workspace.schema.yaml", "operator-invariant.schema.yaml"]) {
			copyFileSync(
				join(REPO_ROOT, ".claude", "schemas", schema),
				join(root, ".claude", "schemas", schema)
			);
		}
		mkdirSync(join(root, ".claude", "skills", "design-satellite-homepage"), { recursive: true });
		writeFileSync(
			join(root, ".claude", "skills", "design-satellite-homepage", "SKILL.md"),
			[
				"---",
				"name: design-satellite-homepage",
				"description: fixture skill",
				"argument-kind: handoff",
				"output-type: log",
				"context: fork",
				"model: claude-opus-5-5",
				"effort: medium",
				"---",
				"# t",
				""
			].join("\n")
		);
	}

	function seatWorkspaceState(specRoot: string): void {
		mkdirSync(specRoot, { recursive: true });
		writeFileSync(join(specRoot, "config.md"), "---\nmode: direct\n---\n\n# Config\n");
		const rootState = join(specRoot, "orchestrator", "state.md");
		mkdirSync(dirname(rootState), { recursive: true });
		writeFileSync(rootState, "---\nmode: direct\nworkspace: seo\n---\n\n# Root State\n");
		const wsState = join(specRoot, "workspaces", "seo", "orchestrator", "state.md");
		mkdirSync(dirname(wsState), { recursive: true });
		writeFileSync(wsState, [
			"---",
			"mode: blueprint",
			"blueprint: satellite-network-v2",
			"phase: network-homepage-design",
			"current_phase_index: 9",
			"phase_entered_at: " + Date.now(),
			"blueprint_bindings:",
			"  network_id: " + NETWORK,
			"selected_extension_ids: []",
			"---",
			"",
			"# Fixture State",
			""
		].join("\n"));
	}

	// Runs the real admission hook on an emitted handoff file copied under the
	// fixture spec root (absolute tool_input.args resolve repo-root-relative).
	function admitPretool(root: string, specRoot: string, emittedHandoffPath: string): { status: number; out: string } {
		const specHandoffRel = join("handoffs", emittedHandoffPath.replace(/\//g, "-"));
		const specHandoffAbs = join(specRoot, specHandoffRel);
		mkdirSync(dirname(specHandoffAbs), { recursive: true });
		copyFileSync(emittedHandoffPath, specHandoffAbs);
		const result = spawnSync("bun", [PRETOOL_SCRIPT], {
			cwd: root,
			input: JSON.stringify({
				tool_name: "Skill",
				tool_input: { skill: "design-satellite-homepage", args: "/.spec/" + specHandoffRel.replace(/\\/g, "/") },
				session_id: "sess-attempt-identity",
				tool_use_id: "tu-attempt-" + emittedHandoffPath,
			}),
			encoding: "utf8",
			timeout: 30000,
			env: {
				...process.env,
				CLAUDE_PROJECT_DIR: root,
				TAMDOMA_TEST_SPEC_ROOT: specRoot,
				TAMDOMA_TEST_MODE: "true",
			},
		});
		return { status: result.status ?? 1, out: `${result.stdout ?? ""}${result.stderr ?? ""}` };
	}

	test("a DONE plan-1 log raises the generation and legacy DONE site logs get cycle+revision ids pretool accepts", () => {
		const root = fixtureNetwork({ "site-1": {}, "site-2": {} }, { directions: false });
		const specRoot = join(root, ".spec");
		seatPretoolFixture(root);
		seatWorkspaceState(specRoot);
		const specEnv = { TAMDOMA_TEST_SPEC_ROOT: specRoot };

		seedDoneLog(specRoot, NETWORK, "homepage-design-" + NETWORK + "-plan-1");
		seedDoneLog(specRoot, NETWORK, "homepage-design-" + NETWORK + "-plan-2");
		seedDoneLog(specRoot, NETWORK, "homepage-design-" + NETWORK + "-site-1-1", "status: success\n");
		seedDoneLog(specRoot, NETWORK, "homepage-design-" + NETWORK + "-site-2-1", "status: partial\n");

		// Plan admission: every DONE generation path raises the counter, so the
		// emitted plan handoff lands at plan-3 with generation 3 in the spec.
		expect(run(NETWORK, root, specEnv).status).toBe(0);
		const plan = handoff(root, "network-plan.json");
		expect(plan.id).toBe("homepage-design-" + NETWORK + "-plan-3");
		expect(plan.outputs.log_path.endsWith("homepage-design-" + NETWORK + "-plan-3.md")).toBe(true);
		expect(existsSync(join(specRoot, plan.outputs.log_path.replace(/^\.spec\//, "")))).toBe(false);
		const planSpec = loadYaml(
			readFileSync(join(root, "00-network", "homepage-design-specs", "network-plan.yaml"), "utf8")
		) as Record<string, unknown>;
		expect(planSpec.generation).toBe(3);

		// Outstanding plan: a no-change rerun reuses the same id and log path.
		const firstPlan = readFileSync(join(root, "00-network", "homepage-design-handoffs", "network-plan.json"), "utf8");
		expect(run(NETWORK, root, specEnv).status).toBe(0);
		expect(readFileSync(join(root, "00-network", "homepage-design-handoffs", "network-plan.json"), "utf8")).toBe(firstPlan);

		const planAdmission = admitPretool(root, specRoot, join(root, "00-network", "homepage-design-handoffs", "network-plan.json"));
		expect(planAdmission.status, planAdmission.out).toBe(0);

		// Site admission: legacy DONE logs at revision 1 never meet the new
		// cycle+revision ids, and a rerun is byte-identical while outstanding.
		writeDirections(root, ["site-1", "site-2"]);
		expect(run(NETWORK, root, specEnv).status).toBe(0);
		const site1 = handoff(root, "site-1.json");
		const site2 = handoff(root, "site-2.json");
		expect(site1.id).toBe("homepage-design-" + NETWORK + "-site-1-c1-r1");
		expect(site2.id).toBe("homepage-design-" + NETWORK + "-site-2-c1-r1");
		for (const emitted of [site1, site2]) {
			expect(existsSync(join(specRoot, emitted.outputs.log_path.replace(/^\.spec\//, "")))).toBe(false);
		}
		const site1Bytes = readFileSync(join(root, "00-network", "homepage-design-handoffs", "site-1.json"), "utf8");
		expect(run(NETWORK, root, specEnv).status).toBe(0);
		expect(readFileSync(join(root, "00-network", "homepage-design-handoffs", "site-1.json"), "utf8")).toBe(site1Bytes);

		for (const file of ["site-1.json", "site-2.json"]) {
			const admission = admitPretool(root, specRoot, join(root, "00-network", "homepage-design-handoffs", file));
			expect(admission.status, `${file}: ${admission.out}`).toBe(0);
		}
	});

	test("a site create on a legacy design, a redesign and a repair each emit a new id", () => {
		const ids = new Set<string>();
		const root = fixtureNetwork({ "site-1": { hasHomepageDesign: true, revision: 1 } });
		expect(run("test-network", root).status).toBe(0);
		ids.add(handoff(root, "site-1.json").id);

		// Operator redesign: new cycle, revision continues — id differs again.
		mkdirSync(join(root, "site-1", "05-design-system", "site-design"), { recursive: true });
		writeFileSync(
			join(root, "site-1", "05-design-system", "site-design", "manifest.json"),
			JSON.stringify({ manifest_version: 2, cycle: 1, revision: 1, repairs_used: 0 })
		);
		writeFileSync(
			join(root, "00-network", "homepage-design-request.json"),
			JSON.stringify({ operator_named_sites: ["site-1"] })
		);
		expect(run("test-network", root).status).toBe(0);
		ids.add(handoff(root, "site-1.json").id);

		// Repair inside the redesigned cycle: revision 3 — a third distinct id.
		writeFileSync(
			join(root, "site-1", "05-design-system", "site-design", "manifest.json"),
			JSON.stringify({ manifest_version: 2, cycle: 2, revision: 2, repairs_used: 0 })
		);
		writeFileSync(
			join(root, "site-1", "05-design-system", "design-review-request.json"),
			JSON.stringify({ reasons: ["same hero as site-9"] })
		);
		expect(run("test-network", root).status).toBe(0);
		ids.add(handoff(root, "site-1.json").id);

		// Every earlier id of that site must differ: the create id must not
		// collide with the legacy `homepage-design-<net>-<site>-1` spelling and
		// all three emitted ids are pairwise distinct.
		expect(ids.has("homepage-design-test-network-site-1-1")).toBe(false);
		expect(ids).toEqual(new Set([
			"homepage-design-test-network-site-1-c1-r1",
			"homepage-design-test-network-site-1-c2-r2",
			"homepage-design-test-network-site-1-c2-r3",
		]));
	});
});
