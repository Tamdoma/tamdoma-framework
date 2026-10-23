import { describe, expect, test } from "bun:test";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const SCRIPT = join(import.meta.dir, "..", "scripts", "record-design-step.ts");

function run(args: string[], env: NodeJS.ProcessEnv): { status: number; out: string } {
	const result = spawnSync("bun", [SCRIPT, ...args], { encoding: "utf8", env });
	return {
		status: result.status ?? 1,
		out: `${result.stdout ?? ""}${result.stderr ?? ""}`,
	};
}

// Fixture: one admitted dispatch for handoff-abc, an effort-evidence record
// naming a transcript, and a transcript with a cost-shaped final line and one
// assistant usage row. The spec root follows the runtime convention:
// TAMDOMA_TEST_SPEC_ROOT points at it, the root state names workspace `seo`,
// and the record files sit under <spec>/workspaces/seo/orchestrator/.
function fixtureSpec(): { specRoot: string; handoff: string; logFile: string } {
	const specRoot = mkdtempSync(join(tmpdir(), "design-step-"));
	const orchDir = join(specRoot, "workspaces", "seo", "orchestrator");
	mkdirSync(orchDir, { recursive: true });
	mkdirSync(join(specRoot, "orchestrator"), { recursive: true });
	writeFileSync(join(specRoot, "orchestrator", "state.md"), "---\nworkspace: seo\n---\n", "utf8");
	const transcript = join(specRoot, "transcripts", "agent-a1.jsonl");
	mkdirSync(join(specRoot, "transcripts"), { recursive: true });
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
			handoff_path: "handoff-abc.json",
			status: "complete",
		})
	);
	writeFileSync(
		join(orchDir, ".hook-state.json"),
		JSON.stringify({
			attempt_records: {
				"network-homepage-design:1": {
					dispatch_id: "d1",
					handoff_path: "handoff-abc.json",
					opened_at: 1000,
					completed_at: 5000,
				},
			},
		})
	);
	const handoff = join(specRoot, "handoff-abc.json");
	writeFileSync(handoff, JSON.stringify({ id: "handoff-abc" }));
	const logFile = join(specRoot, "homepage-design-log.jsonl");
	return { specRoot, handoff, logFile };
}

describe("record-design-step", () => {
	test("appends one JSONL row with cost, elapsed and session", () => {
		const { specRoot, handoff, logFile } = fixtureSpec();
		const env = { ...process.env, TAMDOMA_TEST_SPEC_ROOT: specRoot, DESIGN_LOG_PATH: logFile };
		const result = run(
			["--handoff", handoff, "--step", "design", "--site", "site-1", "--revision", "1"],
			env
		);
		expect(result.status).toBe(0);
		expect(existsSync(logFile)).toBe(true);
		const row = JSON.parse(readFileSync(logFile, "utf8").trim().split("\n").pop()!);
		expect(row.site).toBe("site-1");
		expect(row.step).toBe("design");
		expect(row.revision).toBe(1);
		expect(row.session_id).toBe("sess-1");
		expect(row.total_cost_usd).toBeGreaterThan(0);
		expect(row.elapsed_ms).toBe(4000);
	});

	test("refuses a handoff with no effort-evidence record", () => {
		const { specRoot, logFile } = fixtureSpec();
		const handoff = join(specRoot, "handoff-unknown.json");
		writeFileSync(handoff, JSON.stringify({ id: "handoff-unknown" }));
		const env = { ...process.env, TAMDOMA_TEST_SPEC_ROOT: specRoot, DESIGN_LOG_PATH: logFile };
		const result = run(
			["--handoff", handoff, "--step", "design", "--site", "site-1", "--revision", "1"],
			env
		);
		expect(result.status).toBe(1);
		expect(result.out.toLowerCase()).toContain("evidence");
	});
});
