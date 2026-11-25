import { expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import {
	cpSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	statSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { dump } from "js-yaml";
import { declaredFiles, parseSitePackage } from "../../_shared/libraries/site-design";
import { repoRoot } from "../../_shared/libraries/repo-paths";
import { evaluateAttempt, outcomesPath } from "../../_shared/scripts/unit-outcomes";

const SCRIPT = join(import.meta.dir, "..", "scripts", "log-outputs.ts");
const PACKAGE = join(
	import.meta.dir,
	"..",
	"..",
	"..",
	"workspaces",
	"seo",
	"satellite-network",
	"test",
	"fixture-network",
	"homepage-chain",
	"site-packages",
	"site-1",
);
// The design directory spelling the contract fixes: expectations hardcode it
// so a drift in the script's join (or in SITE_PACKAGE_DIR) fails here.
const DESIGN_DIR = "05-design-system/site-design";

function run(args: string[], cwd?: string): { status: number; stdout: string; stderr: string } {
	const result = spawnSync("bun", [SCRIPT, ...args], {
		encoding: "utf8",
		...(cwd === undefined ? {} : { cwd }),
	});
	return {
		status: result.status ?? 1,
		stdout: result.stdout ?? "",
		stderr: result.stderr ?? "",
	};
}

// One staged site root: <tmp>/net/site-1/05-design-system/site-design copied
// from the committed fixture package, with <tmp>/net/00-network standing in
// for the network control directory the production layout carries.
function stageNetwork(): { tmp: string; networkRoot: string; siteRoot: string; designDir: string } {
	const tmp = mkdtempSync(join(tmpdir(), "log-outputs-"));
	const networkRoot = join(tmp, "net");
	const siteRoot = join(networkRoot, "site-1");
	const designDir = join(siteRoot, DESIGN_DIR);
	mkdirSync(join(networkRoot, "00-network"), { recursive: true });
	mkdirSync(siteRoot, { recursive: true });
	cpSync(PACKAGE, designDir, { recursive: true });
	return { tmp, networkRoot, siteRoot, designDir };
}

function fixtureEntries(manifestPath: string): string[] {
	return declaredFiles(parseSitePackage(readFileSync(manifestPath, "utf8")));
}

test("log-outputs prints manifest.json first and every declared file once, joined to the design directory", () => {
	const { tmp, siteRoot, designDir } = stageNetwork();
	try {
		const result = run([siteRoot]);
		expect(result.status, result.stdout + result.stderr).toBe(0);
		const lines = result.stdout.trim().split("\n");
		const entries = fixtureEntries(join(designDir, "manifest.json"));
		// manifest.json first, then each entry declaredFiles returns, in the
		// path form the written argument carries through the join.
		expect(lines[0]).toBe(siteRoot + "/" + DESIGN_DIR + "/manifest.json");
		expect(lines.slice(1)).toEqual(entries.map((entry) => siteRoot + "/" + DESIGN_DIR + "/" + entry));
		// Exactly once: the fixture's licence path is declared by both fonts,
		// so the printed list is one line shorter than the raw declarations
		// when and only when the script prints the deduplicated list.
		expect(lines.length).toBe(1 + entries.length);
		expect(new Set(lines).size).toBe(lines.length);
		for (const line of lines) {
			expect(statSync(line).isFile(), line + " is a regular file").toBe(true);
		}
	} finally {
		rmSync(tmp, { recursive: true, force: true });
	}
});

test("a missing or unparseable manifest refuses non-zero and names the manifest path", () => {
	for (const mode of ["missing", "corrupt"] as const) {
		const { tmp, siteRoot, designDir } = stageNetwork();
		try {
			const manifestPath = join(designDir, "manifest.json");
			if (mode === "missing") {
				rmSync(manifestPath);
			} else {
				writeFileSync(manifestPath, "{ not json");
			}
			const result = run([siteRoot]);
			expect(result.status, mode + ": exit\n" + result.stdout + result.stderr).not.toBe(0);
			const printed = result.stdout + result.stderr;
			expect(printed, mode + ": names the manifest path").toContain(siteRoot + "/" + DESIGN_DIR + "/manifest.json");
		} finally {
			rmSync(tmp, { recursive: true, force: true });
		}
	}
});

test("a DONE log whose outputs are the script lines records the unit complete in the outcome store", () => {
	const { tmp, networkRoot, siteRoot } = stageNetwork();
	// The production path form (design-prep's spec emitter): site_root is the
	// bare repo-relative network path. The fixture network is symlinked into
	// the repo root so the written form resolves exactly as a live dispatch's.
	const netRel = "seo-test-log-outputs-" + String(process.pid);
	const link = join(repoRoot(), netRel);
	symlinkSync(networkRoot, link);
	try {
		const specRel = netRel + "/00-network/homepage-design-specs/site-1.yaml";
		mkdirSync(join(networkRoot, "00-network", "homepage-design-specs"), { recursive: true });
		writeFileSync(join(networkRoot, "00-network", "homepage-design-specs", "site-1.yaml"), "unit: site\nsite_id: site-1\n");
		const result = run([netRel + "/site-1"], repoRoot());
		expect(result.status, result.stdout + result.stderr).toBe(0);
		const lines = result.stdout.trim().split("\n");
		// The written form is the bare repo-relative path resolveDeclaredPath
		// joins to the repo root; the manifest output line and the manifest
		// unit's resolved path are the same string, as in production.
		expect(lines[0]).toBe(netRel + "/site-1/" + DESIGN_DIR + "/manifest.json");
		const manifestPath = join(networkRoot, "00-network", "homepage-design-manifest.yaml");
		writeFileSync(
			manifestPath,
			dump({
				blueprint: "satellite-network-v2",
				output_dir: "/" + netRel,
				units_per_batch: 1,
				units: [
					{
						unit_id: "site-1",
						unit_type: "site",
						path: "site-1/" + DESIGN_DIR + "/manifest.json",
						spec_path: specRel,
						status: "pending",
					},
				],
			}),
		);
		const handoffPath = join(networkRoot, "00-network", "handoff.json");
		writeFileSync(
			handoffPath,
			JSON.stringify({
				id: "design-log-outputs-proof-1",
				skill: "design-satellite-homepage",
				inputs: { manifest_path: netRel + "/00-network/homepage-design-manifest.yaml", spec_path: specRel },
				outputs: {
					deliverable_dir: netRel + "/site-1/" + DESIGN_DIR + "/",
					log_path: netRel + "/00-network/handoff-log.md",
				},
				work: {
					items: [
						{
							unit_id: "site-1",
							unit_type: "site",
							path: netRel + "/site-1/" + DESIGN_DIR + "/manifest.json",
							spec_path: specRel,
						},
					],
				},
			}),
		);
		const logPath = join(networkRoot, "00-network", "handoff-log.md");
		writeFileSync(
			logPath,
			"---\n" +
				dump({
					skill: "design-satellite-homepage",
					result: "DONE",
					coverage: "complete",
					units: [{ unit_id: "site-1", result: "done", outputs: lines, findings: [] }],
				}) +
				"---\n",
		);
		const outcomes = evaluateAttempt(handoffPath, logPath);
		expect(outcomes.length).toBe(1);
		expect(outcomes[0]?.disposition).toBe("complete");
		// Every printed line fingerprints. The manifest unit path resolves
		// output_dir-relative through unitPathOf, which slices the repo root
		// and keeps the output_dir's leading slash: its key is the first
		// printed line with a leading slash — the same file bytes through
		// resolveDeclaredPath, hashed once per spelling because artifact keys
		// are as-written strings (unit-outcomes owns that union).
		expect(Object.keys(outcomes[0]?.artifact_revision ?? {}).sort()).toEqual(
			["/" + lines[0], ...lines].sort(),
		);
		const store = JSON.parse(readFileSync(outcomesPath(join(networkRoot, "00-network")), "utf8")) as {
			requests: Record<string, { units: Record<string, { disposition: string }> }>;
		};
		const requests = Object.values(store.requests);
		expect(requests.length).toBe(1);
		expect(requests[0]?.units["site-1"]?.disposition).toBe("complete");
	} finally {
		// force without recursive: removes the symlink when present, never
		// follows it, and refuses a directory.
		rmSync(link, { force: true });
		rmSync(tmp, { recursive: true, force: true });
	}
});
