#!/usr/bin/env bun
/**
 * backlink-audit-spine recording driver (leaf backlink-audit-spine, plan D1).
 *
 * Captures one real `claude -p` session dispatching
 * test-audit-backlink-portfolio on route `analysis` over a run folder seeded
 * from the scrubbed pull-slice fixture. The child runs the whole analysis
 * phase — rebuild entry, detectors, reports, pass-1/citation checks, pass-2
 * notes, completion gate — inside a createReplayConsumer built from this
 * worktree's committed HEAD (refuses a dirty tree).
 *
 * Recording layout (replay: ../../backlink-audit-spine.test.ts):
 *   recordings/analysis-happy/input/     seeded run tree before the session
 *   recordings/analysis-happy/output/    run-tree diff after the session
 *   session.json, transcript-child.jsonl, handoff.json, captures/, meta.json
 *
 * Consumer paths are tokenized to `<consumer>` in recorded text files.
 * Cleanup removes the evidence dir (consumer included) and the consumer's
 * trust key; an absence check prints the result.
 *
 * Usage: bun .claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts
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

const ROOT = path.resolve(import.meta.dir, "..", "..", "..", "..", "..", "..");
const SKILL = "test-audit-backlink-portfolio";
const SKILL_DIR = path.join(ROOT, ".claude", "skills", SKILL);
const SLICE = path.join(SKILL_DIR, "kit", "fixtures", "pull-slice");
const FIXTURE_ROOT = path.join(ROOT, ".claude", "hooks", "tests", "fixtures", "backlink-audit-spine");
const RECORDING_DIR = path.join(FIXTURE_ROOT, "recordings", "analysis-happy");

const SITE = "fixture-heating.test";
const RUN_ID = "2026-10-13T00-00-00Z";
const RUN_REL = path.join("seo", SITE, "backlink-pulls", RUN_ID);
const CASE = "analysis-happy";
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
  throw new Error("capture-audit: " + msg);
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
  data.projects = projects;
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
// Seed
// ---------------------------------------------------------------------------

// The pull-slice manifest predates the setup-bound keys analysis stages read;
// add the same pair the coverage-guard seed added so the phase runs end to end.
function seedRun(consumerRoot: string): string {
  const runDir = path.join(consumerRoot, RUN_REL);
  fs.rmSync(runDir, { recursive: true, force: true });
  fs.cpSync(path.join(SLICE, "raw"), path.join(runDir, "raw"), { recursive: true });
  const manifest = JSON.parse(fs.readFileSync(path.join(SLICE, "manifest.json"), "utf8")) as Record<string, unknown>;
  manifest.toxicity_window_days = 90;
  // evidence: manual-action exercises the justified -> upload_advice
  // "recommended" path in the re-recorded run (plan D8/D9).
  manifest.disavow_justification = {
    status: "justified",
    evidence: "manual-action",
    actor: "capture",
    rationale: "fixture seed",
  };
  writeJson(path.join(runDir, "manifest.json"), manifest);
  return runDir;
}

function seedOrchestratorState(consumerRoot: string): void {
  const stateMd = path.join(consumerRoot, ".spec", "orchestrator", "state.md");
  fs.mkdirSync(path.dirname(stateMd), { recursive: true });
  fs.writeFileSync(stateMd, "---\nworkspace: seo\n---\n");
  fs.rmSync(path.join(consumerRoot, ".spec", "orchestrator", "session-lease.json"), { force: true });
}

// ---------------------------------------------------------------------------
// Recording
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

function recordSession(consumer: ReplayConsumer, session: SessionRecord, wallMs: number): void {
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
  void wallMs;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function capture(consumer: ReplayConsumer): Promise<void> {
  const runDir = seedRun(consumer.root);
  seedOrchestratorState(consumer.root);

  const seedFiles = collectFiles(runDir, "", []);
  // Snapshot seed bytes before launch: the session itself writes back into
  // seeded files (manifest toxicity/disavow summaries), so the pre-session
  // boundary must come from this map, not the post-session tree.
  const snapshot = new Map<string, Buffer>();
  for (const rel of seedFiles) snapshot.set(rel, fs.readFileSync(path.join(runDir, rel)));

  const handoff = {
    $schema: "handoff-v1",
    id: "backlink-spine-" + CASE,
    skill: SKILL,
    mode: "direct",
    route: "analysis",
    objective:
      "Execute the resolved route analysis for the seeded backlink-audit-spine run: read the routed subroutine doc(s), invoke the scripted entries they name or follow their procedure, write their declared outputs, and log DONE or propagate a refusal/HALT.",
    inputs: {
      manifest_path: path.join(RUN_REL, "manifest.json"),
      site_slug: SITE,
      run_id: RUN_ID,
      scope: "analysis",
    },
    // The seeded manifest records no technical_pack: the analysis orchestrator
    // omits shared_pack_root for it, so the recorded handoff must too. The
    // coverage entry then reports shared-pack-none, never a folder guess.
    verified_inputs: ["manifest_path", "site_slug", "run_id", "scope"],
    outputs: {
      log_path: path.join(".temp", "backlink-spine-capture", CASE + ".log.md"),
      deliverable_dir: RUN_REL,
    },
    user_confirmation: { proceed: true },
  };
  const handoffRel = path.join(".temp", "backlink-spine-capture", CASE + "-handoff.json");
  writeJson(path.join(consumer.root, handoffRel), handoff);
  writeJson(path.join(RECORDING_DIR, "handoff.json"), handoff);

  const prompt =
    'Invoke the Skill tool with skill "' + SKILL + '" and args "' + handoffRel + '". Then stop.';
  console.log("capture-audit: launching session");
  const started = Date.now();
  const restore = applyEnv(consumer);
  let session: SessionRecord;
  try {
    session = await launchSkillSession({ consumer: consumer.root, prompt, ...LAUNCH });
  } finally {
    restore();
  }
  const wallMs = Date.now() - started;
  console.log("capture-audit: session ended wall_ms=" + wallMs + " dispatches=" + session.dispatches.length);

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
  for (const token of [
    "rebuild-analysis-inputs.ts",
    "service-page-coverage.ts",
    "build-disavow.ts",
    "check-analysis-completion.ts",
  ]) {
    if (!transcriptText.includes(token)) fail("transcript never shows " + token);
  }
  for (const rel of ["report-team.md", "report-client.md", "pass-2-note-team.md", "pass-2-note-client.md", "findings.json"]) {
    if (!fs.existsSync(path.join(runDir, rel))) fail("session did not write " + path.join(RUN_REL, rel));
  }
  // The recorded run must pass the real completion gate before it ships.
  const completion = spawnSync(
    "bun",
    [path.join(consumer.root, ".claude", "skills", SKILL, "scripts", "check-analysis-completion.ts"), "--run-root", runDir],
    { encoding: "utf8" },
  );
  if (completion.status !== 0) fail("recorded run fails the completion gate: " + completion.stderr);

  recordRun(consumer.root, snapshot);
  recordSession(consumer, session, wallMs);
  writeJson(path.join(RECORDING_DIR, "meta.json"), {
    case: CASE,
    capture_command: "bun .claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts",
    source: "live claude -p session, skill dispatch " + SKILL + " route analysis over the pull-slice run",
    revision: consumer.revision,
    recorded_at: new Date().toISOString(),
    claude_version: spawnSync("claude", ["--version"], { encoding: "utf8" }).stdout.trim(),
    launch: { ...LAUNCH },
    expected_child: expected,
    session_id: session.session_id,
    wall_ms: wallMs,
    consumer_root: CONSUMER_TOKEN,
  });
  console.log("capture-audit: recorded " + path.relative(ROOT, RECORDING_DIR));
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

  const evidenceDir = fs.mkdtempSync(path.join(os.tmpdir(), "backlink-spine-capture-"));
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
    console.log("capture-audit: absence check evidence_dir_gone=" + gone + " trust_entries_under_root=" + trusted);
    if (!gone || trusted !== 0) process.exitCode = 1;
    if (!ok) process.exitCode = 1;
  }
}

await main();
