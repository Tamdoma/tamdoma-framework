import { describe, expect, test } from "bun:test";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";

const SCRIPT = join(import.meta.dir, "..", "scripts", "record-design-step.ts");
const REPO_ROOT = resolve(import.meta.dir, "..", "..", "..", "..");

// Producer-shaped handoffs: the exact key sets design-prep.ts emits in
// planHandoff, siteHandoff and displayCopyHandoff (pinned by
// design-prep.test.ts), with repo-relative paths design-prep writes.
function planHandoff(networkId: string): Record<string, unknown> {
	const id = "homepage-design-" + networkId + "-plan-1";
	return {
		$schema: "handoff-v1",
		id,
		mode: "blueprint",
		skill: "design-satellite-homepage",
		blueprint: "satellite-network-v2",
		phase: "network-homepage-design",
		route: "network-plan",
		objective: "Write homepage directions for network " + networkId + ".",
		inputs: {
			network_id: networkId,
			manifest_path: "seo/satellite-network/" + networkId + "/00-network/homepage-design-manifest.yaml",
			directions_path: "seo/satellite-network/" + networkId + "/00-network/homepage-directions.json",
			network_config_path: ".spec/workspaces/seo/satellite-network/" + networkId + "/satellite-network-config.json",
			network_root: "seo/satellite-network/" + networkId,
		},
		verified_inputs: ["manifest_path", "directions_path", "network_config_path", "network_root"],
		outputs: {
			deliverable_dir: "seo/satellite-network/" + networkId + "/00-network/",
			log_path: "workspaces/seo/satellite-network/" + networkId + "/design-logs/" + id + ".md",
		},
		work: {
			items: [{
				unit_id: "network-plan",
				unit_type: "network-plan",
				path: "seo/satellite-network/" + networkId + "/00-network/homepage-directions.json",
				spec_path: "seo/satellite-network/" + networkId + "/00-network/homepage-design-specs/network-plan.yaml",
			}],
		},
	};
}

function siteHandoffDoc(networkId: string, siteId: string, cycle: number, revision: number, repair: boolean): Record<string, unknown> {
	const id = "homepage-design-" + networkId + "-" + siteId + "-c" + cycle + "-r" + revision;
	const inputs: Record<string, unknown> = {
		network_id: networkId,
		manifest_path: "seo/satellite-network/" + networkId + "/00-network/homepage-design-manifest.yaml",
		directions_path: "seo/satellite-network/" + networkId + "/00-network/homepage-directions.json",
		spec_path: "seo/satellite-network/" + networkId + "/00-network/homepage-design-specs/" + siteId + ".yaml",
		network_config_path: ".spec/workspaces/seo/satellite-network/" + networkId + "/satellite-network-config.json",
	};
	if (repair) {
		inputs.repair = { kind: "design", items: ["binding {{photo.hero}} missing"] };
	}
	return {
		$schema: "handoff-v1",
		id,
		mode: "blueprint",
		skill: "design-satellite-homepage",
		blueprint: "satellite-network-v2",
		phase: "network-homepage-design",
		route: "default",
		objective: "Design the homepage for site " + siteId + " of network " + networkId + ".",
		inputs,
		verified_inputs: ["manifest_path", "directions_path", "network_config_path"],
		outputs: {
			deliverable_dir: "seo/satellite-network/" + networkId + "/" + siteId + "/05-design-system/site-design/",
			log_path: "workspaces/seo/satellite-network/" + networkId + "/design-logs/" + id + ".md",
		},
		work: {
			items: [{
				unit_id: siteId,
				unit_type: "site",
				path: "seo/satellite-network/" + networkId + "/" + siteId + "/05-design-system/site-design/manifest.json",
				spec_path: "seo/satellite-network/" + networkId + "/00-network/homepage-design-specs/" + siteId + ".yaml",
			}],
		},
	};
}

function displayCopyHandoff(networkId: string, siteId: string): Record<string, unknown> {
	const id = "display-copy-" + networkId + "-" + siteId + "-1";
	return {
		$schema: "handoff-v1",
		id,
		mode: "direct",
		skill: "write-satellite-content",
		route: "display-copy",
		objective: "Write home display copy for site " + siteId + " of network " + networkId + ".",
		inputs: {
			mode: "display-copy",
			network_id: networkId,
			site_id: siteId,
			network_config_path: ".spec/workspaces/seo/satellite-network/" + networkId + "/satellite-network-config.json",
			network_root: "seo/satellite-network/" + networkId,
			providers_path: "seo/satellite-network/" + networkId + "/00-network/providers.json",
		},
		verified_inputs: ["network_config_path", "network_root", "providers_path"],
		outputs: {
			deliverable_dir: "seo/satellite-network/" + networkId + "/" + siteId + "/04-content/",
			log_path: "workspaces/seo/satellite-network/" + networkId + "/design-logs/" + id + ".md",
		},
		work: {
			items: [{
				unit_id: siteId,
				unit_type: "site",
				path: "seo/satellite-network/" + networkId + "/" + siteId + "/04-content/home-display.json",
				spec_path: "",
			}],
		},
	};
}

// One git-inited temp repo whose .claude symlinks the real checkout, so the
// spawned script's detectRepoRoot() resolves inside the temp repo and its
// artifact write provably lands there. The spec area (orchestrator state,
// effort evidence, hook state, transcripts) lives inside the same temp root
// and reaches the child through TAMDOMA_TEST_SPEC_ROOT.
interface CliFixture {
	repoRoot: string;
	specRoot: string;
	writeHandoff(name: string, doc: unknown): string;
	handoffAbs(name: string): string;
	logPath(networkId: string): string;
	cleanup(): void;
}

function cliFixture(): CliFixture {
	const root = mkdtempSync(join(tmpdir(), "design-step-"));
	execFileSync("git", ["init", "-q"], { cwd: root });
	symlinkSync(join(REPO_ROOT, ".claude"), join(root, ".claude"), "dir");
	const specRoot = join(root, ".spec");
	const orchDir = join(specRoot, "workspaces", "seo", "orchestrator");
	mkdirSync(orchDir, { recursive: true });
	mkdirSync(join(specRoot, "orchestrator"), { recursive: true });
	writeFileSync(join(specRoot, "orchestrator", "state.md"), "---\nworkspace: seo\n---\n", "utf8");
	const handoffsDir = join(root, "handoffs");
	mkdirSync(handoffsDir, { recursive: true });
	return {
		repoRoot: root,
		specRoot,
		writeHandoff(name, doc) {
			const abs = join(handoffsDir, name);
			writeFileSync(abs, typeof doc === "string" ? doc : JSON.stringify(doc));
			return abs;
		},
		handoffAbs(name) {
			return join(handoffsDir, name);
		},
		logPath(networkId) {
			return join(root, "seo", "satellite-network", networkId, "00-network", "homepage-design-log.jsonl");
		},
		cleanup() {
			rmSync(root, { recursive: true, force: true });
		},
	};
}

// A cost-and-elapsed evidence set for one handoff: a transcript with one
// assistant usage row, the evidence record naming it, and one attempt record
// spanning 1000..5000.
function seedEvidence(fixture: CliFixture, handoffAbs: string): void {
	const orchDir = join(fixture.specRoot, "workspaces", "seo", "orchestrator");
	const transcript = join(fixture.specRoot, "transcripts", "agent-a1.jsonl");
	mkdirSync(join(fixture.specRoot, "transcripts"), { recursive: true });
	writeFileSync(
		transcript,
		[
			JSON.stringify({
				type: "assistant",
				message: {
					id: "m1",
					model: "claude-opus-5-5",
					usage: { input_tokens: 1000, output_tokens: 200 },
				},
			}),
			JSON.stringify({ type: "cost-state", modelUsage: {} }),
		].join("\n")
	);
	writeFileSync(
		join(orchDir, "effort-evidence.jsonl"),
		JSON.stringify({
			dispatch_id: "d1",
			session_id: "sess-1",
			transcript_path: transcript,
			agent_id: "a1",
			handoff_path: handoffAbs,
			status: "complete",
		}) + "\n"
	);
	writeFileSync(
		join(orchDir, ".hook-state.json"),
		JSON.stringify({
			attempt_records: {
				"network-homepage-design:1": {
					dispatch_id: "d1",
					handoff_path: handoffAbs,
					opened_at: 1000,
					completed_at: 5000,
				},
			},
		})
	);
}

function run(fixture: CliFixture, args: string[]): { status: number; out: string } {
	const env = { ...process.env, TAMDOMA_TEST_SPEC_ROOT: fixture.specRoot };
	delete env.DESIGN_LOG_PATH;
	// cwd-based root detection is the boundary under test; an inherited
	// CLAUDE_PROJECT_DIR would pin the child to the real checkout.
	delete env.CLAUDE_PROJECT_DIR;
	const result = spawnSync("bun", [SCRIPT, ...args], { encoding: "utf8", env, cwd: fixture.repoRoot });
	return {
		status: result.status ?? 1,
		out: `${result.stdout ?? ""}${result.stderr ?? ""}`,
	};
}

function rows(logFile: string): Record<string, unknown>[] {
	return readFileSync(logFile, "utf8").trim().split("\n").map((line) => JSON.parse(line));
}

describe("record-design-step", () => {
	test("the step-4 command logs one row at the handoff-derived network path with only the handoff argument", () => {
		const fixture = cliFixture();
		try {
			const handoff = fixture.writeHandoff("site.json", siteHandoffDoc("test-network", "site-1", 2, 3, false));
			seedEvidence(fixture, handoff);
			const result = run(fixture, ["--handoff", handoff]);
			expect(result.status, result.out).toBe(0);
			const logFile = fixture.logPath("test-network");
			expect(logFile.startsWith(fixture.repoRoot), "the write lands inside the temp repo").toBe(true);
			expect(existsSync(logFile), "log written at the network artifact root, not any env path").toBe(true);
			const allRows = rows(logFile);
			expect(allRows.length).toBe(1);
			const row = allRows[0];
			expect(row.site).toBe("site-1");
			expect(row.step).toBe("design");
			expect(row.revision).toBe(3);
			expect(row.session_id).toBe("sess-1");
			expect(row.total_cost_usd).toBeGreaterThan(0);
			expect(row.elapsed_ms).toBe(4000);
			expect(Object.keys(row).sort()).toEqual(
				["agent_id", "elapsed_ms", "handoff_path", "revision", "session_id", "site", "step", "total_cost_usd"].sort()
			);
		} finally {
			fixture.cleanup();
		}
	});

	test("classifies plan, display-copy, design and repair handoffs from the handoff alone", () => {
		const fixture = cliFixture();
		try {
			const cases: { name: string; doc: Record<string, unknown>; expect: { step: string; site: string; revision: number | null } }[] = [
				{
					name: "plan.json",
					doc: planHandoff("test-network"),
					expect: { step: "plan", site: "network-plan", revision: null },
				},
				{
					name: "copy.json",
					doc: displayCopyHandoff("test-network", "site-2"),
					expect: { step: "display-copy", site: "site-2", revision: null },
				},
				{
					name: "create.json",
					doc: siteHandoffDoc("test-network", "site-1", 2, 3, false),
					expect: { step: "design", site: "site-1", revision: 3 },
				},
				{
					name: "repair.json",
					doc: siteHandoffDoc("test-network", "site-1", 2, 3, true),
					expect: { step: "repair", site: "site-1", revision: 3 },
				},
			];
			for (const entry of cases) {
				const logFile = fixture.logPath("test-network");
				if (existsSync(logFile)) rmSync(logFile);
				const handoff = fixture.writeHandoff(entry.name, entry.doc);
				seedEvidence(fixture, handoff);
				const result = run(fixture, ["--handoff", handoff]);
				expect(result.status, entry.name + ": " + result.out).toBe(0);
				const row = rows(logFile)[0];
				expect(row.step, entry.name).toBe(entry.expect.step);
				expect(row.site, entry.name).toBe(entry.expect.site);
				expect(row.revision, entry.name).toBe(entry.expect.revision);
			}
		} finally {
			fixture.cleanup();
		}
	});

	test("refuses malformed handoffs naming the missing field and writes no row", () => {
		const fixture = cliFixture();
		try {
			const cases: { name: string; contents: string | Record<string, unknown>; field: string; seed: boolean }[] = [
				{ name: "not-json.json", contents: "{ not json", field: "handoff", seed: true },
				{
					name: "no-network.json",
					contents: { ...siteHandoffDoc("test-network", "site-1", 1, 1, false), inputs: {} },
					field: "inputs.network_id",
					seed: true,
				},
				{
					name: "no-unit.json",
					contents: { ...siteHandoffDoc("test-network", "site-1", 1, 1, false), work: { items: [] } },
					field: "work.items[0].unit_id",
					seed: true,
				},
				{
					name: "no-tail.json",
					contents: { ...siteHandoffDoc("test-network", "site-1", 1, 1, false), id: "homepage-design-test-network-site-1" },
					field: "-c<cycle>-r<n>",
					seed: true,
				},
				// Valid JSON that is not a handoff object: parses, lacks every field.
				{ name: "null.json", contents: "null", field: "inputs.network_id", seed: true },
			];
			for (const entry of cases) {
				const logFile = fixture.logPath("test-network");
				if (existsSync(logFile)) rmSync(logFile);
				const handoff = fixture.writeHandoff(entry.name, entry.contents);
				// Matching evidence must not let a malformed handoff write a row.
				seedEvidence(fixture, handoff);
				const result = run(fixture, ["--handoff", handoff]);
				expect(result.status, entry.name + " must exit non-zero: " + result.out).not.toBe(0);
				expect(result.out, entry.name + " names the field").toContain(entry.field);
				expect(existsSync(logFile), entry.name + " writes no row").toBe(false);
			}
			// An absent handoff file exits non-zero naming the handoff.
			const absent = fixture.handoffAbs("absent.json");
			const result = run(fixture, ["--handoff", absent]);
			expect(result.status, "absent file must exit non-zero: " + result.out).not.toBe(0);
			expect(result.out).toContain("handoff");
		} finally {
			fixture.cleanup();
		}
	});

	test("names the missing network field before looking for effort evidence", () => {
		const fixture = cliFixture();
		try {
			const handoff = fixture.writeHandoff("no-network.json", {
				...siteHandoffDoc("test-network", "site-1", 1, 1, false),
				inputs: {},
			});
			const result = run(fixture, ["--handoff", handoff]);
			expect(result.status, result.out).not.toBe(0);
			expect(result.out).toContain("inputs.network_id");
			expect(existsSync(fixture.logPath("test-network"))).toBe(false);
		} finally {
			fixture.cleanup();
		}
	});

	test("any argument shape other than --handoff exits 2 with the usage line", () => {
		const fixture = cliFixture();
		try {
			const handoff = fixture.writeHandoff("site.json", siteHandoffDoc("test-network", "site-1", 1, 1, false));
			seedEvidence(fixture, handoff);
			const shapes: { label: string; args: string[] }[] = [
				{ label: "no args", args: [] },
				{ label: "bare --handoff", args: ["--handoff"] },
				{ label: "extra positional", args: ["--handoff", handoff, "extra"] },
				{
					label: "the old flag set",
					args: ["--handoff", handoff, "--step", "design", "--site", "site-1", "--revision", "1", "--network", "test-network"],
				},
				{ label: "--network alone", args: ["--network", "test-network"] },
			];
			for (const shape of shapes) {
				const result = run(fixture, shape.args);
				expect(result.status, shape.label + " exits 2: " + result.out).toBe(2);
				expect(result.out, shape.label + " prints the usage line").toContain("usage: bun record-design-step.ts --handoff <path>");
			}
			expect(existsSync(fixture.logPath("test-network")), "no usage-rejected run writes a row").toBe(false);
		} finally {
			fixture.cleanup();
		}
	});

	test("refuses a handoff with no effort-evidence record", () => {
		const fixture = cliFixture();
		try {
			const handoff = fixture.writeHandoff("site.json", siteHandoffDoc("test-network", "site-1", 1, 1, false));
			const result = run(fixture, ["--handoff", handoff]);
			expect(result.status).toBe(1);
			expect(result.out.toLowerCase()).toContain("evidence");
			expect(existsSync(fixture.logPath("test-network"))).toBe(false);
		} finally {
			fixture.cleanup();
		}
	});
});
