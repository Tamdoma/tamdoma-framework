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
 * Cases (--case <name>, default analysis-happy):
 *   analysis-happy      one session on run 2026-10-13 with a seeded prior
 *                       place; recorded under recordings/analysis-happy/.
 *   analysis-prior-ask  two serial sessions in one consumer. Session "ask"
 *                       runs run 2026-10-13 with NO prior place plus a seeded
 *                       supplied-prior.txt and a scripted operator answer;
 *                       the recorded place is snapshotted to prior-place/.
 *                       Session "reuse" runs run 2026-10-14 over the
 *                       recorded place without asking again; recorded under
 *                       reuse/. Both go under recordings/analysis-prior-ask/.
 *
 * Recording layout (replay: ../../backlink-audit-spine.test.ts):
 *   recordings/<case>/[session/]input/     seeded run tree before the session
 *   recordings/<case>/[session/]output/    run-tree diff after the session
 *   recordings/<case>/[session/]site-input/  seeded site files (seo/<site>/ relative) before the session
 *   recordings/<case>/[session/]site-output/ changed site files after the session
 *   session.json, transcript-child.jsonl, handoff.json, captures/, meta.json
 *   (per-session for the two-session case; prior-ask adds prior-place/,
 *   supplied-prior.txt and a case-level meta.json)
 *
 * Consumer paths are tokenized to `<consumer>` in recorded text files.
 * Cleanup removes the evidence dir (consumer included) and the consumer's
 * trust key; an absence check prints the result.
 *
 * Usage: bun .claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts [--case analysis-happy|analysis-second|analysis-prior-ask]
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
  scriptEnv,
  type ReplayConsumer,
} from "../../../../../workflow/scripts/lib/satellite-replay-consumer";
import { extractFrontmatter } from "../../../../../hooks/infrastructure/frontmatter-utils";
import * as yaml from "js-yaml";
import { PRIOR_TXT, PRIOR_YAML } from "../replay";

const ROOT = path.resolve(import.meta.dir, "..", "..", "..", "..", "..", "..");
const SKILL = "test-audit-backlink-portfolio";
const SKILL_DIR = path.join(ROOT, ".claude", "skills", SKILL);

const FIXTURE_ROOT = path.join(ROOT, ".claude", "hooks", "tests", "fixtures", "backlink-audit-spine");
const RECORDINGS_ROOT = path.join(FIXTURE_ROOT, "recordings");

const SITE = "fixture-heating.test";
const RUN_ID = "2026-10-13T00-00-00Z";
const RUN_ID_REUSE = "2026-10-14T00-00-00Z";
const CASES = ["analysis-happy", "analysis-second", "analysis-v1-prior", "analysis-prior-ask"] as const;
type CaseName = (typeof CASES)[number];

const argv = process.argv.slice(2);
let CASE: CaseName = "analysis-happy";
if (argv.length === 2 && argv[0] === "--case") {
  if (!(CASES as readonly string[]).includes(argv[1])) {
    throw new Error("capture-audit: unknown --case " + argv[1] + " (known: " + CASES.join(", ") + ")");
  }
  CASE = argv[1] as CaseName;
} else if (argv.length !== 0) {
  throw new Error("capture-audit: usage: capture-audit.ts [--case " + CASES.join("|") + "]");
}

// Second-audit cases run the next day over the second slice; everything else
// is the first audit on pull-slice.
const SECOND_AUDIT = CASE === "analysis-second" || CASE === "analysis-v1-prior";
const SLICE = path.join(SKILL_DIR, "kit", "fixtures", SECOND_AUDIT ? "pull-slice-second" : "pull-slice");
const PRIOR_RECORDING = path.join(RECORDINGS_ROOT, "analysis-happy");
const PRIOR_RUN_REL = path.join("seo", SITE, "backlink-pulls", RUN_ID);
const RECORDING_DIR = path.join(RECORDINGS_ROOT, CASE);
const CAPTURE_COMMAND =
  "bun .claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts --case " + CASE;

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

const runRel = (runId: string): string => path.join("seo", SITE, "backlink-pulls", runId);
const priorPlaceDir = (consumerRoot: string): string => path.join(consumerRoot, "seo", SITE, "disavow");

interface TechPackSeed {
  pack_root: string;
  findings_sha256: string;
}

// Materialize the slice-host technical pack inside the consumer via the
// one-shot writer committed under this fixture dir (plan D9 second note):
// the recorded Robert export host-rewritten to fixture-heating.test and run
// through the real build-page-inventory.ts mapper. The consumer's fixture
// tree is excluded, so the driver-side copy runs; it is the same committed
// file, so the pack still proves the same committed bytes.
export function seedTechPack(consumer: ReplayConsumer): TechPackSeed {
  const build = spawnSync(
    "bun",
    [
      path.join(ROOT, ".claude", "hooks", "tests", "fixtures", "backlink-audit-spine", "scripts", "build-slice-technical-pack.ts"),
      consumer.root,
    ],
    { cwd: consumer.root, env: scriptEnv(consumer), encoding: "utf8" },
  );
  if (build.status !== 0) {
    fail("build-slice-technical-pack.ts failed: " + build.stderr.trim());
  }
  return JSON.parse(build.stdout.trim()) as TechPackSeed;
}

// The pull-slice manifest predates the setup-bound keys analysis stages read;
// add the same pair the coverage-guard seed added so the phase runs end to end.
// withPrior=false leaves the fixed per-site disavow place absent so the
// recorded analysis exercises the ask-once branch (prior-disavow-lookup F1).
function seedRun(consumerRoot: string, runId: string, withPrior: boolean, techPack: TechPackSeed): { runDir: string; siteDir: string } {
  const runDir = path.join(consumerRoot, runRel(runId));
  fs.rmSync(runDir, { recursive: true, force: true });
  fs.cpSync(path.join(SLICE, "raw"), path.join(runDir, "raw"), { recursive: true });
  const manifest = JSON.parse(fs.readFileSync(path.join(SLICE, "manifest.json"), "utf8")) as Record<string, unknown>;
  manifest.run_id = runId;
  manifest.toxicity_window_days = 90;
  // evidence: manual-action exercises the justified -> upload_advice
  // "recommended" path in the re-recorded run (plan D8/D9).
  manifest.disavow_justification = {
    status: "justified",
    evidence: "manual-action",
    actor: "capture",
    rationale: "fixture seed",
  };
  manifest.technical_pack = {
    root: techPack.pack_root,
    findings_sha256: techPack.findings_sha256,
    target_host: SITE,
  };
  // cluster_taxonomy_source must only claim "analyst" over a mapping the
  // coverage entry can resolve; pull-slice ships one covering the slice's
  // clusters. A slice missing it gets a minimal token-grouped mapping so the
  // flag stays honest.
  const tokens = (manifest.target_site_tokens ?? {}) as Record<string, unknown>;
  const taxonomy = tokens.cluster_taxonomy;
  if (typeof taxonomy !== "object" || taxonomy === null || Array.isArray(taxonomy)) {
    const services = (Array.isArray(tokens.service_tokens) ? tokens.service_tokens : [])
      .filter((t): t is string => typeof t === "string");
    tokens.cluster_taxonomy = Object.fromEntries(services.map((t) => [t, [t]]));
    manifest.target_site_tokens = tokens;
  }
  manifest.cluster_taxonomy_source = "analyst";
  // competitor-brand-names (plan D9/D10): every slice site/ file lands under
  // seo/<site>/ next to the run tree. The seeded manifest's competitor_brands
  // is the import of THIS case's vocabulary, the state target-resolution
  // produces at setup: run 1 (pull-slice) carries only the operator entry and
  // the session's extraction + re-import adds fixture-rival.test; second-audit
  // cases (pull-slice-second) already hold both, so extraction writes nothing.
  const siteDir = path.join(consumerRoot, "seo", SITE);
  fs.cpSync(path.join(SLICE, "site"), siteDir, { recursive: true });
  const vocabulary = yaml.load(
    fs.readFileSync(path.join(SLICE, "site", "target-vocabulary.yaml"), "utf8"),
  ) as { competitor_brands?: Record<string, { brands: string[]; source: string }> };
  manifest.competitor_brands = vocabulary.competitor_brands ?? {};
  // A pull's manifest exists only after target-resolution filled identity;
  // seed the timestamp it stamps so the analysis re-dispatch rewrites the
  // same key rather than adding one.
  manifest.target_resolved_at = manifest.pulled_at;  writeJson(path.join(runDir, "manifest.json"), manifest);
  if (withPrior) {
    // prior-disavow-lookup: the fixed per-site place, seeded pre-session so the
    // recorded analysis resolves a prior list (constants shared with replay).
    const place = priorPlaceDir(consumerRoot);
    fs.mkdirSync(place, { recursive: true });
    fs.writeFileSync(path.join(place, "prior.txt"), PRIOR_TXT);
    fs.writeFileSync(path.join(place, "prior.yaml"), PRIOR_YAML);
  }
  return { runDir, siteDir };
}

function seedOrchestratorState(consumerRoot: string): void {
  const stateMd = path.join(consumerRoot, ".spec", "orchestrator", "state.md");
  fs.mkdirSync(path.dirname(stateMd), { recursive: true });
  fs.writeFileSync(stateMd, "---\nworkspace: seo\n---\n");
  fs.rmSync(path.join(consumerRoot, ".spec", "orchestrator", "session-lease.json"), { force: true });
}

// Anchored under the consumer root; promote-deliverable.ts derives the same
// target from the manifest's run folder. Same shape as capture-review's.
const packAbs = (consumerRoot: string): string =>
  path.join(consumerRoot, ".spec", "shared", "deliverables", "seo", "backlink-portfolio-audit", SITE);

// analysis-second only: the completed run-1 tree stands in for the prior
// audit. Recorded files carry <consumer> tokens for that recording's
// consumer root; restore them to this capture's consumer root.
function seedPriorRun(consumerRoot: string): string {
  const runDir = path.join(consumerRoot, PRIOR_RUN_REL);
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

// analysis-second only: promote the materialized run-1 pack with the real
// script, then snapshot it into recordings/analysis-second/prior-pack/ for
// the replay's prior-state restore. Runs before the session launches so the
// run-2 diff reads it for real.
function promotePriorRun(consumer: ReplayConsumer, priorSchemaVersion: number = 2): void {
  const runDir = seedPriorRun(consumer.root);
  const promote = spawnSync(
    "bun",
    [path.join(consumer.root, ".claude", "skills", SKILL, "scripts", "promote-deliverable.ts"), "--manifest", path.join(runDir, "manifest.json")],
    { cwd: consumer.root, env: scriptEnv(consumer), encoding: "utf8" },
  );
  if (promote.status !== 0) {
    fail("promote-deliverable.ts failed on run-1: " + promote.stderr);
  }
  const packDir = packAbs(consumer.root);
  const packFiles = collectFiles(packDir, "", []);
  if (packFiles.length === 0) fail("promote produced no prior pack at " + packDir);
  if (priorSchemaVersion !== 2) {
    // analysis-v1-prior only: stamp the promoted pack's findings.json back to
    // schema_version 1 so the recorded second audit exercises the v1-prior
    // counting_changed disclosure path through the real diff and renderers.
    // findings.json is the only pack file the version gate reads.
    const findingsPath = path.join(packDir, "findings.json");
    const findings = JSON.parse(fs.readFileSync(findingsPath, "utf8")) as Record<string, unknown>;
    findings.schema_version = priorSchemaVersion;
    fs.writeFileSync(findingsPath, JSON.stringify(findings, null, 2) + "\n");
  }
  for (const rel of packFiles) {
    copyTokenized(path.join(packDir, rel), path.join(RECORDING_DIR, "prior-pack", rel), consumer.root);
  }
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

function recordRun(
  consumerRoot: string,
  runId: string,
  snapshot: Map<string, Buffer>,
  recDir: string,
  siteDir: string,
  siteSnapshot: Map<string, Buffer>,
): void {
  const runDir = path.join(consumerRoot, runRel(runId));
  for (const [rel, buf] of snapshot) {
    writeTokenized(buf, path.join(recDir, "input", rel), consumerRoot);
  }
  // competitor-brand-names: seeded site files are mirrored under site-input/;
  // site files changed by the session go under site-output/ (rel paths stay
  // relative to seo/<site>/).
  for (const [rel, buf] of siteSnapshot) {
    writeTokenized(buf, path.join(recDir, "site-input", rel), consumerRoot);
  }
  for (const rel of collectFiles(runDir, "", [])) {
    const live = fs.readFileSync(path.join(runDir, rel));
    const seeded = snapshot.get(rel);
    if (seeded !== undefined && live.equals(seeded)) continue;
    copyTokenized(path.join(runDir, rel), path.join(recDir, "output", rel), consumerRoot);
  }
  for (const rel of collectFiles(siteDir, "", [])) {
    const top = rel.split(path.sep)[0];
    if (top === "backlink-pulls" || top === "disavow") continue;
    const live = fs.readFileSync(path.join(siteDir, rel));
    const seeded = siteSnapshot.get(rel);
    if (seeded !== undefined && live.equals(seeded)) continue;
    copyTokenized(path.join(siteDir, rel), path.join(recDir, "site-output", rel), consumerRoot);
  }
}

function recordSession(consumer: ReplayConsumer, session: SessionRecord, wallMs: number, recDir: string): void {
  const dispatch = session.dispatches[0];
  copyTokenized(dispatch.child_transcript_path, path.join(recDir, "transcript-child.jsonl"), consumer.root);
  const captureDir = path.join(consumer.root, ".temp", "hook-capture");
  for (const name of [
    "pretool-" + dispatch.tool_use_id + ".json",
    "posttool-" + dispatch.tool_use_id + ".json",
    "subagentstop-" + dispatch.agent_id + ".json",
  ]) {
    const src = path.join(captureDir, name);
    if (fs.existsSync(src)) copyTokenized(src, path.join(recDir, "captures", name), consumer.root);
  }
  const relativized = JSON.parse(JSON.stringify(session).split(consumer.root).join(CONSUMER_TOKEN)) as SessionRecord;
  relativized.dispatches[0].child_transcript_path = "transcript-child.jsonl";
  writeJson(path.join(recDir, "session.json"), relativized);
  const returnText = lastAssistantText(path.join(recDir, "transcript-child.jsonl"))
    .split(consumer.root).join(CONSUMER_TOKEN);
  fs.writeFileSync(path.join(recDir, "return.txt"), returnText + "\n");
  void wallMs;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

const BASE_OBJECTIVE =
  "Execute the resolved route analysis for the seeded backlink-audit-spine run: read the routed subroutine doc(s), invoke the scripted entries they name or follow their procedure, write their declared outputs, and log DONE or propagate a refusal/HALT.";

// F1 scripted operator answer for the absent-place ask-once branch: the
// subroutine names record-prior-list.ts and the answer supplies the seeded
// absolute path, status uploaded, source google-search-console, date
// 2026-10-13.
const askObjective = (consumerRoot: string): string =>
  BASE_OBJECTIVE +
  " When the resolved prior place is absent and the agent must ask the operator, the scripted operator answer is: status uploaded, the supplied list file is " +
  path.join(consumerRoot, "supplied-prior.txt") +
  " (absolute path already exists), source 'google-search-console', date 2026-10-13 — record it exactly with the record script the subroutine names.";

interface SessionSpec {
  label: string;           // "happy" for the single-session case, "ask"/"reuse" for prior-ask
  runId: string;
  withPrior: boolean;
  seedSupplied: boolean;   // write <consumerRoot>/supplied-prior.txt
  objective: string;
  recDir: string;          // recording dir for this session's outputs
  requiredTokens: readonly string[];       // string presence anywhere in the transcript
  invokedTokens: readonly string[];        // >=1 Bash command executing the token
  absentInvokedTokens: readonly string[];  // zero Bash commands executing the token
}

interface SessionOutcome {
  session: SessionRecord;
  wallMs: number;
  expected: { model: string; effort: string };
}

// Execution assertions count Bash tool_use commands only: injected/read
// docs may name a script and a skipping child narrates the skip in Write
// inputs, so only command executions prove invocation (same shape as the
// replay test).
function countExecutions(transcriptText: string, token: string): number {
  return transcriptText
    .split("\n")
    .filter((l) => l.trim() !== "")
    .map((l) => JSON.parse(l) as { message?: { content?: Array<{ type?: string; name?: string; input?: { command?: string } }> } })
    .flatMap((e) => e.message?.content ?? [])
    .filter((b) => b.type === "tool_use" && b.name === "Bash")
    .filter((b) => (b.input?.command ?? "").includes(token)).length;
}

const SESSION_TOKENS = [
  "rebuild-analysis-inputs.ts",
  "service-page-coverage.ts",
  "resolve-prior-disavow.ts",
  "build-disavow.ts",
  "diff-vs-prior-run.ts",
  "surge-findings.json",
  "check-analysis-completion.ts",
] as const;

async function captureSession(consumer: ReplayConsumer, spec: SessionSpec, techPack: TechPackSeed): Promise<SessionOutcome> {
  const { runDir, siteDir } = seedRun(consumer.root, spec.runId, spec.withPrior, techPack);
  seedOrchestratorState(consumer.root);
  if (spec.seedSupplied) {
    if (fs.existsSync(priorPlaceDir(consumer.root))) {
      fail("ask session requires an absent prior place; " + priorPlaceDir(consumer.root) + " exists");
    }
    fs.writeFileSync(path.join(consumer.root, "supplied-prior.txt"), "domain:spine-asked-prior.test\n");
  }

  const seedFiles = collectFiles(runDir, "", []);
  // Snapshot seed bytes before launch: the session itself writes back into
  // seeded files (manifest toxicity/disavow summaries), so the pre-session
  // boundary must come from this map, not the post-session tree. The same
  // holds for the site files: the extraction step rewrites the seeded
  // vocabulary.
  const snapshot = new Map<string, Buffer>();
  for (const rel of seedFiles) snapshot.set(rel, fs.readFileSync(path.join(runDir, rel)));
  const siteSnapshot = new Map<string, Buffer>();
  for (const rel of collectFiles(siteDir, "", [])) {
    // backlink-pulls/ is the run tree's own lane; disavow/ is the fixed prior
    // place, recorded under prior-place/ by the prior-ask case and seeded from
    // shared constants everywhere else. Neither belongs to site-input.
    const top = rel.split(path.sep)[0];
    if (top === "backlink-pulls" || top === "disavow") continue;
    siteSnapshot.set(rel, fs.readFileSync(path.join(siteDir, rel)));
  }

  const name = spec.label === "" ? CASE : CASE + "-" + spec.label;
  const handoff = {
    $schema: "handoff-v1",
    id: "backlink-spine-" + name,
    skill: SKILL,
    mode: "direct",
    route: "analysis",
    objective: spec.objective,
    inputs: {
      manifest_path: path.join(runRel(spec.runId), "manifest.json"),
      site_slug: SITE,
      run_id: spec.runId,
      scope: "analysis",
    },
    // The seeded manifest binds the seeded technical pack, so the analysis
    // orchestrator passes shared_pack_root and coverage runs the counting
    // rule for real. Handoff inputs stay unchanged: the stage doc derives
    // shared_pack_root from manifest.technical_pack, not handoff inputs.
    verified_inputs: ["manifest_path", "site_slug", "run_id", "scope"],
    outputs: {
      log_path: path.join(".temp", "backlink-spine-capture", name + ".log.md"),
      // competitor-brand-names: the extraction step writes
      // seo/<site>/target-vocabulary.yaml, which lives outside the run dir, so
      // the deliverable dir widens to the site folder.
      deliverable_dir: path.join("seo", SITE),
    },
    user_confirmation: { proceed: true },
  };
  const handoffRel = path.join(".temp", "backlink-spine-capture", name + "-handoff.json");
  writeJson(path.join(consumer.root, handoffRel), handoff);
  writeJson(path.join(spec.recDir, "handoff.json"), handoff);

  const prompt =
    'Invoke the Skill tool with skill "' + SKILL + '" and args "' + handoffRel + '". Then stop.';
  console.log("capture-audit: launching session " + spec.label + " run " + spec.runId);
  const started = Date.now();
  const restore = applyEnv(consumer);
  let session: SessionRecord;
  try {
    session = await launchSkillSession({ consumer: consumer.root, prompt, ...LAUNCH });
  } finally {
    restore();
  }
  const wallMs = Date.now() - started;
  console.log("capture-audit: session " + spec.label + " ended wall_ms=" + wallMs + " dispatches=" + session.dispatches.length);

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
  for (const token of spec.requiredTokens) {
    if (!transcriptText.includes(token)) fail("transcript never shows " + token);
  }
  for (const token of spec.invokedTokens) {
    if (countExecutions(transcriptText, token) === 0) fail("transcript never executes " + token);
  }
  for (const token of spec.absentInvokedTokens) {
    if (countExecutions(transcriptText, token) > 0) fail("transcript executes forbidden token " + token);
  }
  for (const rel of [
    "report-team.md",
    "report-client.md",
    "pass-2-note-team.md",
    "pass-2-note-client.md",
    "findings.json",
    "analysis/diff.json",
    "analysis/surge-findings.json",
    // The rewritten stage doc instructs always writing the marks file (the
    // bare [] array when nothing is unclear), so the recording always
    // carries it and replay overlays it unconditionally.
    "analysis/coverage-unclear-marks.json",
  ]) {
    if (!fs.existsSync(path.join(runDir, rel))) fail("session did not write " + path.join(runRel(spec.runId), rel));
  }
  // The recorded run must pass the real completion gate before it ships.
  const completion = spawnSync(
    "bun",
    [path.join(consumer.root, ".claude", "skills", SKILL, "scripts", "check-analysis-completion.ts"), "--run-root", runDir],
    { encoding: "utf8" },
  );
  if (completion.status !== 0) fail("recorded run fails the completion gate: " + completion.stderr);

  recordRun(consumer.root, spec.runId, snapshot, spec.recDir, siteDir, siteSnapshot);
  // The seeded pack's findings.json is recorded tokenized like run-tree
  // files: its page_inventory.crawl_root embeds the consumer-absolute path,
  // so bytes differ per workspace (plan D9 second note).
  copyTokenized(
    path.join(consumer.root, techPack.pack_root, "findings.json"),
    path.join(spec.recDir, "tech-pack", "findings.json"),
    consumer.root,
  );
  recordSession(consumer, session, wallMs, spec.recDir);
  return { session, wallMs, expected };
}

function metaBase(consumer: ReplayConsumer, expected: { model: string; effort: string }): Record<string, unknown> {
  return {
    capture_command: CAPTURE_COMMAND,
    source: "live claude -p session, skill dispatch " + SKILL + " route analysis over the pull-slice run",
    revision: consumer.revision,
    recorded_at: new Date().toISOString(),
    claude_version: spawnSync("claude", ["--version"], { encoding: "utf8" }).stdout.trim(),
    launch: { ...LAUNCH },
    expected_child: expected,
    consumer_root: CONSUMER_TOKEN,
  };
}

async function capture(consumer: ReplayConsumer): Promise<void> {
  if (CASE === "analysis-second") promotePriorRun(consumer);
  // coverage-page-inventory: one pack per consumer, bound into every seeded
  // manifest and recorded per session dir for the replay's seedTechPack.
  const techPack = seedTechPack(consumer);
  if (CASE !== "analysis-prior-ask") {
    if (CASE === "analysis-second") promotePriorRun(consumer);
    if (CASE === "analysis-v1-prior") promotePriorRun(consumer, 1);
    const outcome = await captureSession(consumer, {
      label: "",
      runId: SECOND_AUDIT ? RUN_ID_REUSE : RUN_ID,
      withPrior: true,
      seedSupplied: false,
      objective: BASE_OBJECTIVE,
      recDir: RECORDING_DIR,
      requiredTokens: SESSION_TOKENS,
      invokedTokens: [],
      absentInvokedTokens: [],
    }, techPack);
    writeJson(path.join(RECORDING_DIR, "meta.json"), {
      case: CASE,
      ...metaBase(consumer, outcome.expected),
      session_id: outcome.session.session_id,
      wall_ms: outcome.wallMs,
    });
    console.log("capture-audit: recorded " + path.relative(ROOT, RECORDING_DIR));
    return;
  }

  // Case analysis-prior-ask (F1): two serial sessions in this one consumer.
  // Session 1 (ask) launches with the prior place absent and a scripted
  // operator answer; the place it records is snapshotted. Session 2 (reuse)
  // runs a later run_id over the recorded place and must not ask again.
  const askDir = path.join(RECORDING_DIR, "ask");
  const reuseDir = path.join(RECORDING_DIR, "reuse");
  const suppliedSrc = path.join(consumer.root, "supplied-prior.txt");

  const ask = await captureSession(consumer, {
    label: "ask",
    runId: RUN_ID,
    withPrior: false,
    seedSupplied: true,
    objective: askObjective(consumer.root),
    recDir: askDir,
    requiredTokens: SESSION_TOKENS,
    invokedTokens: ["record-prior-list.ts"],
    absentInvokedTokens: [],
  }, techPack);

  // Snapshot the recorded fixed place and the supplied list verbatim (the
  // replay re-seeds the workspace from these, not from the PRIOR_* seed).
  const placeDir = priorPlaceDir(consumer.root);
  if (!fs.existsSync(placeDir)) fail("ask session left no recorded prior place");
  fs.cpSync(placeDir, path.join(RECORDING_DIR, "prior-place"), { recursive: true });
  fs.copyFileSync(suppliedSrc, path.join(RECORDING_DIR, "supplied-prior.txt"));
  const priorYamlText = fs.readFileSync(path.join(RECORDING_DIR, "prior-place", "prior.yaml"), "utf8");
  if (!priorYamlText.includes("status: uploaded")) {
    fail("recorded prior-place/prior.yaml missing status: uploaded");
  }
  if (!fs.readFileSync(path.join(RECORDING_DIR, "prior-place", "prior.txt")).equals(
    fs.readFileSync(suppliedSrc),
  )) {
    fail("recorded prior-place/prior.txt differs from supplied-prior.txt");
  }

  const reuse = await captureSession(consumer, {
    label: "reuse",
    runId: RUN_ID_REUSE,
    withPrior: false, // keep the recorded place untouched; run 2 must reuse it
    seedSupplied: false,
    objective: BASE_OBJECTIVE,
    recDir: reuseDir,
    requiredTokens: SESSION_TOKENS,
    invokedTokens: [],
    absentInvokedTokens: ["record-prior-list.ts"],
  }, techPack);

  // Post-reuse snapshot: the replay asserts byte-identity against
  // prior-place/ as the proof run 2 left the recorded place untouched.
  if (!fs.existsSync(placeDir)) fail("reuse session left no prior place at " + placeDir);
  fs.cpSync(placeDir, path.join(reuseDir, "prior-place"), { recursive: true });
  for (const name of ["prior.txt", "prior.yaml"]) {
    const asked = fs.readFileSync(path.join(RECORDING_DIR, "prior-place", name));
    const reused = fs.readFileSync(path.join(reuseDir, "prior-place", name));
    if (!reused.equals(asked)) fail("reuse session changed prior-place/" + name);
  }

  writeJson(path.join(RECORDING_DIR, "meta.json"), {
    case: CASE,
    ...metaBase(consumer, ask.expected),
    sessions: {
      ask: { session_id: ask.session.session_id, wall_ms: ask.wallMs },
      reuse: { session_id: reuse.session.session_id, wall_ms: reuse.wallMs },
    },
  });
  console.log("capture-audit: recorded " + path.relative(ROOT, RECORDING_DIR));
}

async function main(): Promise<void> {
  // Untracked leftovers from a failed run would trip the dirty-tree refusal;
  // clear only untracked entries under this case dir.
  const recRel = path.relative(ROOT, RECORDINGS_ROOT);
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

if (import.meta.main) await main();
