#!/usr/bin/env bun
/**
 * backlink-audit-spine review-stage recording driver (promotion-script leaf,
 * design D12 2026-10-14): the leaf changed the review route
 * (phases/whole-skill-review + finalize/promote-deliverable) to invoke
 * promote-deliverable.ts, so one real `claude -p` session records that route.
 *
 * Captures one `claude -p` dispatch of test-audit-backlink-portfolio on route
 * `review` over a run folder seeded with the completed analysis-happy run tree
 * (the recorded input plus every recorded output), inside a
 * createReplayConsumer built from this worktree's committed HEAD (refuses a
 * dirty tree). The session must invoke the real promote script; the promoted
 * pack it produces is recorded byte-equal for the spine replay.
 *
 * Recording layout (replay: ../../backlink-audit-spine.test.ts):
 *   recordings/review-promote/input/     seeded run tree before the session
 *   recordings/review-promote/output/    run-tree diff after the session
 *   recordings/review-promote/pack/      promoted pack the session produced
 *   recordings/review-promote/review-log.md  the written review log
 *   session.json, transcript-child.jsonl, handoff.json, captures/, meta.json
 *
 * Consumer paths are tokenized to `<consumer>` in recorded text files.
 * Cleanup removes the evidence dir (consumer included) and the consumer's
 * trust key; an absence check prints the result.
 *
 * Usage: bun .claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-review.ts
 * The worktree must be clean and committed; the consumer archives HEAD.
 */
import { execFileSync, spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import {
  checkChildTier,
  launchSkillSession,
  type SessionRecord,
  type TranscriptEntry,
} from "../../../../../workflow/scripts/lib/session-trace";
import {
  createReplayConsumer,
  type ReplayConsumer,
} from "../../../../../workflow/scripts/lib/satellite-replay-consumer";
import { extractFrontmatter } from "../../../../../hooks/infrastructure/frontmatter-utils";
import { PROMOTION_MAP } from "../../../../../skills/test-audit-backlink-portfolio/scripts/verify-promotion-map";

const ROOT = path.resolve(import.meta.dir, "..", "..", "..", "..", "..", "..");
const SKILL = "test-audit-backlink-portfolio";
const SKILL_DIR = path.join(ROOT, ".claude", "skills", SKILL);
const FIXTURE_ROOT = path.join(ROOT, ".claude", "hooks", "tests", "fixtures", "backlink-audit-spine");
const PRIOR_RECORDING = path.join(FIXTURE_ROOT, "recordings", "analysis-happy");
const RECORDING_DIR = path.join(FIXTURE_ROOT, "recordings", "review-promote");

const SITE = "fixture-heating.test";
const RUN_ID = "2026-10-13T00-00-00Z";
const RUN_REL = path.join("seo", SITE, "backlink-pulls", RUN_ID);
// Anchored under the consumer root like capture-audit's spec writes; the
// handoff-facing relative form is derived, never joined from a bare ".spec".
const packAbs = (consumerRoot: string): string =>
  path.join(consumerRoot, ".spec", "shared", "deliverables", "seo", "backlink-portfolio-audit", SITE);
const LOG_REL = path.join(".temp", "backlink-spine-capture", "review-promote.log.md");
const CASE = "review-promote";
const LAUNCH = { model: "claude-sonnet-5-5", effort: "medium", skipPermissions: false } as const;
const STRIPPED_ENV = [
  "ANTHROPIC_API_KEY",
  "CLAUDE_CODE_SUBAGENT_MODEL",
  "CLAUDE_CODE_SUBAGENT_MODEL_FORCE",
  "CLAUDE_CODE_EFFORT_LEVEL",
  "CLAUDE_PROJECT_DIR",
  "TAMDOMA_TEST_SPEC_ROOT",
] as const;

function fail(msg: string): never {
  throw new Error("capture-review: " + msg);
}

function writeJson(abs: string, v: unknown): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(v, null, 2) + "\n");
}

// ---------------------------------------------------------------------------
// Path-tokenizing copies: recorded text holds <consumer> for the consumer root.
// ---------------------------------------------------------------------------

const CONSUMER_TOKEN = "<consumer>";

function isText(file: string): boolean {
  return !fs.readFileSync(file).includes(0);
}

function copyTokenized(src: string, dest: string, consumer: string): void {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  if (!isText(src)) {
    fs.copyFileSync(src, dest);
    return;
  }
  fs.writeFileSync(dest, fs.readFileSync(src, "utf8").split(consumer).join(CONSUMER_TOKEN));
}

function writeTokenized(buf: Buffer, dest: string, consumer: string): void {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  if (buf.includes(0)) {
    fs.writeFileSync(dest, buf);
    return;
  }
  fs.writeFileSync(dest, buf.toString("utf8").split(consumer).join(CONSUMER_TOKEN));
}

function applyEnv(consumer: ReplayConsumer): () => void {
  const saved: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(consumer.env)) {
    saved[k] = process.env[k];
    process.env[k] = v;
  }
  for (const k of STRIPPED_ENV) {
    if (saved[k] === undefined) saved[k] = process.env[k];
    delete process.env[k];
  }
  return () => {
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  };
}

function removeTrustKey(consumerRoot: string): void {
  const store = path.join(os.homedir(), ".claude.json");
  if (!fs.existsSync(store)) return;
  const data = JSON.parse(fs.readFileSync(store, "utf8")) as Record<string, unknown>;
  const projects = (data.projects ?? {}) as Record<string, unknown>;
  if (!(consumerRoot in projects)) return;
  delete projects[consumerRoot];
  fs.writeFileSync(store, JSON.stringify(data, null, 2) + "\n", "utf8");
}

function skillPin(consumerRoot: string): { model: string; effort: string } {
  const md = fs.readFileSync(path.join(consumerRoot, ".claude", "skills", SKILL, "SKILL.md"), "utf8");
  const fm = extractFrontmatter(md) as { model?: unknown; effort?: unknown };
  if (typeof fm.model !== "string" || typeof fm.effort !== "string") {
    fail("skill " + SKILL + " missing model/effort pin");
  }
  return { model: fm.model, effort: fm.effort };
}

// ---------------------------------------------------------------------------
// Seed: the completed analysis-happy run tree stands in for a finished run.
// Recorded files carry <consumer> tokens for the original consumer root;
// restore them to this capture's consumer root.
// ---------------------------------------------------------------------------

function collectFiles(dir: string, prefix: string, into: string[]): string[] {
  if (!fs.existsSync(dir)) return into;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix === "" ? entry.name : path.join(prefix, entry.name);
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) collectFiles(abs, rel, into);
    else if (entry.isFile()) into.push(rel);
  }
  return into;
}

function seedRun(consumerRoot: string): string {
  const runDir = path.join(consumerRoot, RUN_REL);
  fs.rmSync(runDir, { recursive: true, force: true });
  for (const tree of ["input", "output"]) {
    for (const rel of collectFiles(path.join(PRIOR_RECORDING, tree), "", [])) {
      const src = path.join(PRIOR_RECORDING, tree, rel);
      const dest = path.join(runDir, rel);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      if (isText(src)) {
        fs.writeFileSync(dest, fs.readFileSync(src, "utf8").split(CONSUMER_TOKEN).join(consumerRoot));
      } else {
        fs.copyFileSync(src, dest);
      }
    }
  }
  return runDir;
}

function seedOrchestratorState(consumerRoot: string): void {
  const stateMd = path.join(consumerRoot, ".spec", "orchestrator", "state.md");
  fs.mkdirSync(path.dirname(stateMd), { recursive: true });
  fs.writeFileSync(stateMd, "---\nworkspace: seo\n---\n");
  fs.rmSync(path.join(consumerRoot, ".spec", "orchestrator", "session-lease.json"), { force: true });
  // The review stage checks for recorded review approval; record the
  // backlink-review checkpoint approving this run's packet.
  const checkpoint = path.join(consumerRoot, ".spec", "orchestrator", "checkpoint-backlink-review.md");
  fs.writeFileSync(
    checkpoint,
    "---\nphase: backlink-review\nsite_slug: " + SITE + "\nrun_id: " + RUN_ID + "\napproved: true\n---\n" +
      "Operator approved the rendered reports and raw disavow artifacts for promotion.\n",
  );
}

// ---------------------------------------------------------------------------
// Recording
// ---------------------------------------------------------------------------

function lastAssistantText(transcriptPath: string): string {
  const entries = fs.readFileSync(transcriptPath, "utf8")
    .split("\n")
    .filter((l) => l.trim() !== "")
    .map((l) => JSON.parse(l) as TranscriptEntry);
  const assistant = entries.filter((e) => e.type === "assistant") as Array<{
    message?: { content?: Array<{ type?: string; text?: string }> };
  }>;
  const last = assistant[assistant.length - 1];
  return (last?.message?.content ?? []).filter((c) => c.type === "text").map((c) => c.text ?? "").join("\n");
}

function recordRun(consumerRoot: string, snapshot: Map<string, Buffer>): void {
  const runDir = path.join(consumerRoot, RUN_REL);
  for (const [rel, buf] of snapshot) {
    writeTokenized(buf, path.join(RECORDING_DIR, "input", rel), consumerRoot);
  }
  for (const rel of collectFiles(runDir, "", [])) {
    const live = fs.readFileSync(path.join(runDir, rel));
    const seeded = snapshot.get(rel);
    if (seeded !== undefined && live.equals(seeded)) continue;
    copyTokenized(path.join(runDir, rel), path.join(RECORDING_DIR, "output", rel), consumerRoot);
  }
}

function recordPackAndLog(consumerRoot: string): void {
  const packDir = packAbs(consumerRoot);
  const packFiles = collectFiles(packDir, "", []);
  if (packFiles.length === 0) fail("session produced no promoted pack at " + packDir);
  for (const rel of packFiles) {
    copyTokenized(path.join(packDir, rel), path.join(RECORDING_DIR, "pack", rel), consumerRoot);
  }
  const logAbs = path.join(consumerRoot, LOG_REL);
  if (!fs.existsSync(logAbs)) fail("session wrote no review log at " + LOG_REL);
  copyTokenized(logAbs, path.join(RECORDING_DIR, "review-log.md"), consumerRoot);
}

function recordSession(consumer: ReplayConsumer, session: SessionRecord): void {
  const dispatch = session.dispatches[0];
  copyTokenized(dispatch.child_transcript_path, path.join(RECORDING_DIR, "transcript-child.jsonl"), consumer.root);
  const captureDir = path.join(consumer.root, ".temp", "hook-capture");
  for (const name of [
    "pretool-" + dispatch.tool_use_id + ".json",
    "posttool-" + dispatch.tool_use_id + ".json",
    "subagentstop-" + dispatch.agent_id + ".json",
  ]) {
    const src = path.join(captureDir, name);
    if (fs.existsSync(src)) copyTokenized(src, path.join(RECORDING_DIR, "captures", name), consumer.root);
  }
  const relativized = JSON.parse(JSON.stringify(session).split(consumer.root).join(CONSUMER_TOKEN)) as SessionRecord;
  relativized.dispatches[0].child_transcript_path = "transcript-child.jsonl";
  writeJson(path.join(RECORDING_DIR, "session.json"), relativized);
  const returnText = lastAssistantText(path.join(RECORDING_DIR, "transcript-child.jsonl"))
    .split(consumer.root).join(CONSUMER_TOKEN);
  fs.writeFileSync(path.join(RECORDING_DIR, "return.txt"), returnText + "\n");
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function capture(consumer: ReplayConsumer): Promise<void> {
  const runDir = seedRun(consumer.root);
  seedOrchestratorState(consumer.root);

  const seedFiles = collectFiles(runDir, "", []);
  const snapshot = new Map<string, Buffer>();
  for (const rel of seedFiles) snapshot.set(rel, fs.readFileSync(path.join(runDir, rel)));

  const handoff = {
    $schema: "handoff-v1",
    id: "backlink-spine-" + CASE,
    skill: SKILL,
    mode: "direct",
    route: "review",
    objective:
      "Execute the resolved route review for the seeded, operator-approved backlink audit run: read the routed subroutine doc(s), invoke the scripted entries they name or follow their procedure, and log DONE or propagate a refusal/HALT.",
    inputs: {
      manifest_path: path.join(RUN_REL, "manifest.json"),
      site_slug: SITE,
      run_id: RUN_ID,
      scope: "review",
    },
    verified_inputs: ["manifest_path", "site_slug", "run_id", "scope"],
    outputs: {
      log_path: LOG_REL,
      // The handoff-schema gate requires deliverable_dir to cover the route's
      // declared outputs_written, which for whole-skill-review is the pack dir.
      deliverable_dir: path.relative(consumer.root, packAbs(consumer.root)),
    },
    user_confirmation: { proceed: true },
  };
  const handoffRel = path.join(".temp", "backlink-spine-capture", CASE + "-handoff.json");
  writeJson(path.join(consumer.root, handoffRel), handoff);
  writeJson(path.join(RECORDING_DIR, "handoff.json"), handoff);

  const prompt =
    'Invoke the Skill tool with skill "' + SKILL + '" and args "' + handoffRel + '". Then stop.';
  console.log("capture-review: launching session");
  const started = Date.now();
  const restore = applyEnv(consumer);
  let session: SessionRecord;
  try {
    session = await launchSkillSession({ consumer: consumer.root, prompt, ...LAUNCH });
  } finally {
    restore();
  }
  const wallMs = Date.now() - started;
  console.log("capture-review: session ended wall_ms=" + wallMs + " dispatches=" + session.dispatches.length);

  if (session.dispatches.length !== 1 || session.dispatches[0].skill !== SKILL) {
    fail("expected exactly one " + SKILL + " dispatch, got " + JSON.stringify(session.dispatches.map((d) => d.skill)));
  }
  const dispatch = session.dispatches[0];
  const transcriptAbs = dispatch.child_transcript_path;
  const entries = fs.readFileSync(transcriptAbs, "utf8")
    .split("\n")
    .filter((l) => l.trim() !== "")
    .map((l) => JSON.parse(l) as TranscriptEntry);
  const expected = skillPin(consumer.root);
  const tier = checkChildTier(dispatch, { path: transcriptAbs, entries }, expected);
  if (!tier.pass) fail("checkChildTier failed: " + tier.failure);

  const transcriptText = fs.readFileSync(transcriptAbs, "utf8");
  if (!transcriptText.includes("promote-deliverable.ts")) {
    fail("transcript never shows promote-deliverable.ts");
  }

  // The recorded pack must be exactly the mapped nine; a partial or polluted
  // pack makes the spine's byte-equality replay meaningless.
  const packDir = packAbs(consumer.root);
  const packFiles = collectFiles(packDir, "", []).sort();
  const want = PROMOTION_MAP.map((entry) => entry.dest).sort();
  if (JSON.stringify(packFiles) !== JSON.stringify(want)) {
    fail("promoted pack mismatch: got " + JSON.stringify(packFiles));
  }
  for (const entry of PROMOTION_MAP) {
    const src = fs.readFileSync(path.join(runDir, entry.source));
    const dst = fs.readFileSync(path.join(packDir, entry.dest));
    if (!src.equals(dst)) fail("pack " + entry.dest + " is not byte-equal to " + entry.source);
  }

  recordRun(consumer.root, snapshot);
  recordPackAndLog(consumer.root);
  recordSession(consumer, session);
  writeJson(path.join(RECORDING_DIR, "meta.json"), {
    case: CASE,
    capture_command: "bun .claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-review.ts",
    source: "live claude -p session, skill dispatch " + SKILL + " route review over the recorded analysis-happy run tree",
    revision: consumer.revision,
    recorded_at: new Date().toISOString(),
    claude_version: spawnSync("claude", ["--version"], { encoding: "utf8" }).stdout.trim(),
    launch: { ...LAUNCH },
    expected_child: expected,
    session_id: session.session_id,
    wall_ms: wallMs,
    consumer_root: CONSUMER_TOKEN,
  });
  console.log("capture-review: recorded " + path.relative(ROOT, RECORDING_DIR));
}

async function main(): Promise<void> {
  // Untracked leftovers from a failed run would trip the dirty-tree refusal;
  // clear only untracked entries under this case dir.
  const recRel = path.relative(ROOT, path.join(FIXTURE_ROOT, "recordings"));
  const recStatus = execFileSync("git", ["status", "--porcelain", "--", recRel], { cwd: ROOT, encoding: "utf8" }).trim();
  if (recStatus !== "") {
    const untracked = recStatus.split("\n").filter((l) => l.startsWith("??")).map((l) => l.slice(3).trim());
    if (untracked.length < recStatus.split("\n").length) {
      fail("recording tree has staged/modified files; commit or revert first");
    }
    for (const rel of untracked) {
      const dirRel = rel.endsWith(path.sep) ? rel.slice(0, -1) : rel;
      if (dirRel !== recRel && !dirRel.startsWith(path.join(recRel, CASE))) {
        fail("untracked non-case entry under recordings: " + rel);
      }
      fs.rmSync(path.join(ROOT, dirRel), { recursive: true, force: true });
    }
  }

  const evidenceDir = fs.mkdtempSync(path.join(os.tmpdir(), "backlink-spine-review-"));
  let consumer: ReplayConsumer | null = null;
  let ok = false;
  try {
    consumer = await createReplayConsumer(evidenceDir, { root: ROOT });
    fs.rmSync(RECORDING_DIR, { recursive: true, force: true });
    await capture(consumer);
    ok = true;
  } finally {
    if (consumer !== null) removeTrustKey(consumer.root);
    fs.rmSync(evidenceDir, { recursive: true, force: true });
    const gone = !fs.existsSync(evidenceDir);
    const keys = spawnSync("jq", ["-r", ".projects | keys[]", path.join(os.homedir(), ".claude.json")], { encoding: "utf8" });
    const trusted = keys.status === 0
      ? keys.stdout.split("\n").filter((k) => k.startsWith(evidenceDir)).length
      : -1;
    console.log("capture-review: absence check evidence_dir_gone=" + gone + " trust_entries_under_root=" + trusted);
    if (!gone || trusted !== 0) process.exitCode = 1;
    if (!ok) process.exitCode = 1;
  }
}

await main();
