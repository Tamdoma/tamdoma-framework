/**
 * photo-gate completion-path tests (criteria 1-3): a network-photo-gate
 * dispatch ending at awaiting_reply completes blocked through the real
 * posttool completion path (seeded dispatch record, spawned
 * run-verification-gates.ts --handoff, in-process completeDispatch) and the
 * walk stays at network-photo-gate; a later dispatch carrying --reply is
 * accepted, writes photos.json per target and advances to
 * network-homepage-design.
 *
 * Fixture: buildFixtureSites builds the network once per file; every case
 * copies the seed's seo/ + .spec trees into a fresh run root, symlinks
 * .claude (the real skill, blueprint and hooks) and seeds state.md at
 * network-photo-gate. Fixture sites are unbuilt, so they resolve the
 * package-era renderer and the CLI writes drop folders and its target
 * record without spawning any frozen prepare bundle.
 */

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import {
	cpSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	utimesSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import {
	activateRunRoot,
	buildFixtureSites,
	copyTree,
	linkOrSandboxClaude,
	makeRunRoot,
	readJson,
	writeJson,
	type RunRoot,
} from "./fixture-ctx";
import { runPhotoGate } from "../scripts/photo-gate";
import { completeDispatchResult } from "../../../hooks/posttool/skill-completion";
import { resetHookState } from "../../../hooks/tests/harness/index";
import { mutateHookStateStrict } from "../../../hooks/infrastructure/hook-state";
import { invalidateCache } from "../../../hooks/infrastructure/hook-state-core";
import { resetWorkspaceCache } from "../../../hooks/infrastructure/paths";
import type { SkillDispatch } from "../../../hooks/infrastructure/hook-state";
import type { ParsedHandoff } from "../../../hooks/types";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..", "..");
const NETWORK_ID = "fixture-network-2026-q1";
const RUNNER = join(REPO, ".claude", "hooks", "scripts", "run-verification-gates.ts");
const PHASE = "network-photo-gate";
const NEXT_PHASE = "network-homepage-design";
// satellite-network-v2 phase order: foundation-init(0) network-research(1)
// network-plan(2) content-prep(3) content-writing(4) content-finalize(5)
// content-review(6) content-verify(7) network-photo-gate(8)
const PHASE_INDEX = 8;
const TOLERANCE_MS = 100;

const SEED = mkdtempSync(join(tmpdir(), "photo-gate-completion-seed-"));

beforeAll(async () => {
	const seedCtx = makeRunRoot(SEED);
	linkOrSandboxClaude(seedCtx, REPO, null);
	await buildFixtureSites(seedCtx, REPO, []);
	process.chdir(REPO);
}, 300_000);

afterAll(() => {
	process.chdir(REPO);
	rmSync(SEED, { recursive: true, force: true });
});

interface CaseRoot {
	ctx: RunRoot;
	artifactRoot: string;
	controlRoot: string;
}

/**
 * Copy the seed network into a fresh run root and activate it. The seed's
 * post-gate photos.json files are stripped: every case starts before the
 * gate is answered and writes its own file state.
 */
function caseRoot(label: string): CaseRoot {
	const root = mkdtempSync(join(tmpdir(), "photo-gate-completion-" + label + "-"));
	copyTree(join(SEED, "seo"), join(root, "seo"));
	mkdirSync(join(root, ".spec"), { recursive: true });
	copyTree(join(SEED, ".spec"), join(root, ".spec"));
	const ctx = makeRunRoot(root);
	linkOrSandboxClaude(ctx, REPO, null);
	activateRunRoot(ctx);
	resetHookState();
	resetWorkspaceCache();
	for (const siteId of ["site-1", "site-2", "site-3", "site-4"]) {
		rmSync(join(ctx.artifactRoot, siteId, "06-images", "photos.json"), { force: true });
	}
	return { ctx, artifactRoot: ctx.artifactRoot, controlRoot: ctx.controlRoot };
}

/**
 * The walk state lives under the seo workspace's spec dir; the root state
 * carries `workspace: seo` so activeWorkspace resolves and specPath reads
 * land in the workspace tree (frozen-status-admission.test.ts layout).
 */
function statePath(c: CaseRoot): string {
	return join(c.ctx.runRoot, ".spec", "workspaces", "seo", "orchestrator", "state.md");
}

function rootStatePath(c: CaseRoot): string {
	return join(c.ctx.runRoot, ".spec", "orchestrator", "state.md");
}

function writeStateAtPhotoGate(c: CaseRoot, enteredAt: number): void {
	mkdirSync(dirname(rootStatePath(c)), { recursive: true });
	writeFileSync(rootStatePath(c), "---\nworkspace: seo\nlast_updated: null\n---\n\n# Root State\n");
	mkdirSync(dirname(statePath(c)), { recursive: true });
	writeFileSync(
		statePath(c),
		[
			"---",
			"mode: blueprint",
			"blueprint: satellite-network-v2",
			"workflow_state: phase_active",
			"phase: " + PHASE,
			"current_phase_index: " + String(PHASE_INDEX),
			"phase_entered_at: " + String(enteredAt),
			"blueprint_bindings: {}",
			"selected_extension_ids: []",
			"---",
			"",
			"# state",
			"",
		].join("\n"),
	);
}

interface StateFrontmatter {
	phase: string | null;
	current_phase_index: number | null;
	phase_entered_at: number | null;
}

function readState(c: CaseRoot): StateFrontmatter {
	const raw = readFileSync(statePath(c), "utf8");
	const fm = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? "";
	const scalar = (key: string): string | null =>
		fm.match(new RegExp("^" + key + ":\\s*(\\S+)\\s*$", "m"))?.[1] ?? null;
	const index = scalar("current_phase_index");
	const entered = scalar("phase_entered_at");
	return {
		phase: scalar("phase"),
		current_phase_index: index === null ? null : Number(index),
		phase_entered_at: entered === null ? null : Number(entered),
	};
}

function writeSuccessLog(c: CaseRoot, logPath: string): void {
	const absolute = join(c.ctx.runRoot, logPath.replace(/^\/+/, ""));
	mkdirSync(dirname(absolute), { recursive: true });
	writeFileSync(
		absolute,
		[
			"---",
			"skill: dev-render-satellite",
			"status: success",
			"---",
			"",
			"# Execution Log",
			"",
			"## Summary",
			"",
			"Photo gate step done.",
			"",
			"Coverage: complete",
			"",
		].join("\n"),
	);
}

interface SeededDispatch {
	dispatch: SkillDispatch;
	handoff: ParsedHandoff;
	handoffRel: string;
}

/** Seed a dispatch record plus its handoff file for one photo-gate dispatch. */
function seedDispatch(
	c: CaseRoot,
	label: string,
	openedAt: number,
	extraInputs: Record<string, unknown> = {},
): SeededDispatch {
	const handoffRel = ".spec/orchestrator/handoffs/photo-" + label + ".json";
	const logPath = ".spec/testing/logs/dev-render-satellite/photo-" + label + ".md";
	const handoff: ParsedHandoff = {
		$schema: "handoff-v1",
		id: "photo-gate-" + label,
		mode: "blueprint",
		skill: "dev-render-satellite",
		blueprint: "satellite-network-v2",
		phase: PHASE,
		route: "photo-gate",
		objective: "Run the photo gate for network " + NETWORK_ID + ".",
		inputs: { network_id: NETWORK_ID, ...extraInputs },
		verified_inputs: [],
		outputs: { log_path: logPath },
	} as ParsedHandoff;
	writeJson(join(c.ctx.runRoot, handoffRel), handoff);
	// Handoff dispatches are lease-scoped: the completion's progression runs
	// only when the dispatch's session owns a live lease (session-lease.json).
	writeJson(join(c.ctx.runRoot, ".spec", "orchestrator", "session-lease.json"), {
		session_id: "sess-photo-gate-completion",
		last_seen: Date.now(),
	});
	const dispatch: SkillDispatch = {
		session_id: "sess-photo-gate-completion",
		tool_use_id: "tu-" + label,
		skill: "dev-render-satellite",
		handoff_path: handoffRel,
		log_path: logPath,
		window_key: handoffRel,
		opened_at: openedAt,
	};
	mutateHookStateStrict((state) => {
		state.skill_dispatches = state.skill_dispatches || {};
		state.skill_dispatches[dispatch.window_key] = dispatch;
	});
	return { dispatch, handoff, handoffRel };
}

interface CompletionOutcome {
	outcome: string;
	code?: string;
	detail?: string;
}

async function runDispatchAsync(
	c: CaseRoot,
	label: string,
	openedAt: number,
	cliInput: Parameters<typeof runPhotoGate>[0] | null,
	options: { runGateRunner?: boolean } = {},
): Promise<CompletionOutcome> {
	const seeded = seedDispatch(
		c,
		label,
		openedAt,
		cliInput?.site_ids !== undefined ? { site_ids: cliInput.site_ids } : {},
	);
	if (cliInput !== null) {
		await runPhotoGate(cliInput);
	}
	writeSuccessLog(c, seeded.dispatch.log_path);
	if (options.runGateRunner !== false) {
		const runner = spawnSync(
			"bun",
			[RUNNER, "--handoff", seeded.handoffRel],
			{ encoding: "utf8", timeout: 120_000, cwd: c.ctx.runRoot },
		);
		// The runner's exit is not asserted here: a failing gate is exactly the
		// blocked case; the completion consume is the verdict under test.
		void runner;
		invalidateCache();
	}
	const result = completeDispatchResult(seeded.dispatch, {
		skillName: "dev-render-satellite",
		argsPath: seeded.handoffRel,
		handoff: seeded.handoff,
	});
	if (result === null) return { outcome: "no-result" };
	if (result.outcome === "blocked") {
		return { outcome: "blocked", code: result.code, detail: result.detail };
	}
	return { outcome: "passed" };
}

function photosPath(c: CaseRoot, siteId: string): string {
	return join(c.artifactRoot, siteId, "06-images", "photos.json");
}

function recordPath(c: CaseRoot): string {
	return join(c.artifactRoot, "00-network", "photo-gate-targets.json");
}

/** Backdate a file's mtime to `ms` so freshness checks judge it old. */
function backdate(filePath: string, ms: number): void {
	const at = new Date(ms);
	utimesSync(filePath, at, at);
}

const AFFECTED = ["site-1", "site-2", "site-3", "site-4"];

describe("network-photo-gate completion path", () => {
	test("criterion 1: an awaiting_reply dispatch completes blocked and the reply dispatch advances the walk", async () => {
		const c = caseRoot("hold-then-reply");
		try {
			const enteredAt = Date.now() - 60_000;
			writeStateAtPhotoGate(c, enteredAt);

			// Dispatch 1 ends awaiting_reply: the CLI ran without --reply.
			const first = await runDispatchAsync(c, "first", Date.now(), { network_id: NETWORK_ID });
			expect(first.outcome, "first completion must be blocked through the completion path, got " + JSON.stringify(first)).toBe("blocked");
			expect(first.code).toBe("GATE_FAILED");
			const afterFirst = readState(c);
			expect(afterFirst.phase, "the walk must stay at network-photo-gate").toBe(PHASE);
			expect(afterFirst.current_phase_index).toBe(PHASE_INDEX);

			// Dispatch 2 carries the reply: accepted because it opened after the
			// (unchanged) phase entry; the CLI writes photos.json per target.
			const second = await runDispatchAsync(c, "second", Date.now(), { network_id: NETWORK_ID, reply: "skip" });
			expect(second.outcome, "reply completion must pass, got " + JSON.stringify(second)).toBe("passed");
			for (const siteId of AFFECTED) {
				expect(existsSync(photosPath(c, siteId)), siteId + " photos.json").toBe(true);
			}
			const afterSecond = readState(c);
			expect(afterSecond.phase).toBe(NEXT_PHASE);
			expect(afterSecond.current_phase_index).toBe(PHASE_INDEX + 1);
		} finally {
			process.chdir(REPO);
			rmSync(c.ctx.runRoot, { recursive: true, force: true });
		}
	}, 300_000);

	test("criterion 2: a re-entry whose photos.json files predate the phase entry still blocks", async () => {
		const c = caseRoot("reentry-stale");
		try {
			const enteredAt = Date.now() - 60_000;
			// Photos files exist from an earlier visit: written and backdated
			// before this phase entry.
			for (const siteId of AFFECTED) {
				mkdirSync(dirname(photosPath(c, siteId)), { recursive: true });
				writeJson(photosPath(c, siteId), { _schema_version: "1.0.0", entries: [], _content_hashes: {} });
				backdate(photosPath(c, siteId), enteredAt - 10_000);
			}
			writeStateAtPhotoGate(c, enteredAt);

			const first = await runDispatchAsync(c, "first", Date.now(), { network_id: NETWORK_ID });
			expect(first.outcome, "stale photos.json must not pass the gate, got " + JSON.stringify(first)).toBe("blocked");
			expect(readState(c).phase).toBe(PHASE);
		} finally {
			process.chdir(REPO);
			rmSync(c.ctx.runRoot, { recursive: true, force: true });
		}
	}, 300_000);

	test("criterion 3: a subset dispatch passes once its own files are written, while other affected sites keep none", async () => {
		const c = caseRoot("subset");
		try {
			const enteredAt = Date.now() - 60_000;
			writeStateAtPhotoGate(c, enteredAt);
			const subset = ["site-1", "site-2"];
			const first = await runDispatchAsync(c, "first", Date.now(), { network_id: NETWORK_ID, reply: "skip", site_ids: subset });
			expect(first.outcome, "subset reply must pass on the subset's files, got " + JSON.stringify(first)).toBe("passed");
			for (const siteId of subset) {
				expect(existsSync(photosPath(c, siteId)), siteId + " photos.json").toBe(true);
			}
			expect(existsSync(photosPath(c, "site-3")), "site-3 keeps no file").toBe(false);
			expect(existsSync(photosPath(c, "site-4")), "site-4 keeps no file").toBe(false);
			expect(readState(c).phase).toBe(NEXT_PHASE);
		} finally {
			process.chdir(REPO);
			rmSync(c.ctx.runRoot, { recursive: true, force: true });
		}
	}, 300_000);

	test("criterion 3: a dispatch whose CLI never ran has no target record and cannot pass", async () => {
		const c = caseRoot("no-record");
		try {
			const enteredAt = Date.now() - 60_000;
			writeStateAtPhotoGate(c, enteredAt);
			// Every target already holds a fresh photos.json — without the record
			// rule this completion would pass unchecked for target identity.
			const cli = await runPhotoGate({ network_id: NETWORK_ID, reply: "skip" });
			expect(cli.status).toBe("completed");
			rmSync(recordPath(c), { force: true });

			const blocked = await runDispatchAsync(c, "first", Date.now(), null);
			expect(blocked.outcome, "absent record must refuse, got " + JSON.stringify(blocked)).toBe("blocked");
			expect(readState(c).phase).toBe(PHASE);
		} finally {
			process.chdir(REPO);
			rmSync(c.ctx.runRoot, { recursive: true, force: true });
		}
	}, 300_000);

	test("criterion 3: a target record written before the phase entry refuses", async () => {
		const c = caseRoot("stale-record");
		try {
			const enteredAt = Date.now() - 60_000;
			// An earlier visitor (a design detour or a previous visit) ran the CLI
			// before this phase was entered; its record and files predate entry.
			const cli = await runPhotoGate({ network_id: NETWORK_ID, reply: "skip" });
			expect(cli.status).toBe("completed");
			writeStateAtPhotoGate(c, enteredAt);
			expect(existsSync(recordPath(c)), "the CLI must write its target record").toBe(true);
			backdate(recordPath(c), enteredAt - 10_000);
			// Files fresh, record stale: the refusal must come from the record clock.
			for (const siteId of AFFECTED) {
				backdate(photosPath(c, siteId), Date.now());
			}

			const blocked = await runDispatchAsync(c, "first", Date.now(), null);
			expect(blocked.outcome, "stale record must refuse, got " + JSON.stringify(blocked)).toBe("blocked");
			expect(readState(c).phase).toBe(PHASE);
		} finally {
			process.chdir(REPO);
			rmSync(c.ctx.runRoot, { recursive: true, force: true });
		}
	}, 300_000);

	test("the one-dispatch compliant flow passes: ask, answer and rerun inside one dispatch", async () => {
		const c = caseRoot("compliant");
		try {
			const enteredAt = Date.now() - 60_000;
			writeStateAtPhotoGate(c, enteredAt);
			const seeded = seedDispatch(c, "only", Date.now());
			const ask = await runPhotoGate({ network_id: NETWORK_ID });
			expect(ask.status).toBe("awaiting_reply");
			// The operator answers inside the same dispatch; the CLI reruns with the reply.
			const answer = await runPhotoGate({ network_id: NETWORK_ID, reply: "done" });
			expect(answer.status).toBe("completed");
			writeSuccessLog(c, seeded.dispatch.log_path);
			const runner = spawnSync("bun", [RUNNER, "--handoff", seeded.handoffRel], {
				encoding: "utf8",
				timeout: 120_000,
				cwd: c.ctx.runRoot,
			});
			void runner;
			invalidateCache();
			const result = completeDispatchResult(seeded.dispatch, {
				skillName: "dev-render-satellite",
				argsPath: seeded.handoffRel,
				handoff: seeded.handoff,
			});
			expect(result?.outcome, "the compliant one-dispatch flow must pass, got " + JSON.stringify(result)).toBe("passed");
			expect(readState(c).phase).toBe(NEXT_PHASE);
		} finally {
			process.chdir(REPO);
			rmSync(c.ctx.runRoot, { recursive: true, force: true });
		}
	}, 300_000);

	test("the gate script refuses an absent entry clock and a foreign network record", async () => {
		const c = caseRoot("script-level");
		try {
			const enteredAt = Date.now() - 60_000;
			writeStateAtPhotoGate(c, enteredAt);
			const cli = await runPhotoGate({ network_id: NETWORK_ID, reply: "skip" });
			expect(cli.status).toBe("completed");
			const script = join(REPO, ".claude", "skills", "dev-render-satellite", "scripts", "check-photo-gate.ts");

			// Happy path first: fresh files and record pass at script level.
			const pass = spawnSync("bun", [script, NETWORK_ID], {
				encoding: "utf8",
				timeout: 60_000,
				cwd: c.ctx.runRoot,
			});
			expect(pass.status, "script must pass on the fresh state: " + pass.stdout + pass.stderr).toBe(0);

			// No entry clock: remove state.md — the script cannot prove the visit.
			rmSync(statePath(c), { force: true });
			const noClock = spawnSync("bun", [script, NETWORK_ID], {
				encoding: "utf8",
				timeout: 60_000,
				cwd: c.ctx.runRoot,
			});
			expect(noClock.status, "missing entry clock must fail closed").toBe(1);
			expect(noClock.stdout + noClock.stderr).toContain("PHOTO_ENTRY_CLOCK_MISSING");
			writeStateAtPhotoGate(c, enteredAt);

			// A record naming another network is not this network's record.
			const record = readJson<Record<string, unknown>>(recordPath(c));
			writeJson(recordPath(c), { ...record, network_id: "other-network" });
			const foreign = spawnSync("bun", [script, NETWORK_ID], {
				encoding: "utf8",
				timeout: 60_000,
				cwd: c.ctx.runRoot,
			});
			expect(foreign.status, "foreign record must refuse").toBe(1);
			expect(foreign.stdout + foreign.stderr).toContain("PHOTO_TARGETS_STALE");
		} finally {
			process.chdir(REPO);
			rmSync(c.ctx.runRoot, { recursive: true, force: true });
		}
	}, 300_000);
});
