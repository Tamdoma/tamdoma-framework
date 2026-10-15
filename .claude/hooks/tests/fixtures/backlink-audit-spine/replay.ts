/**
 * Replay helpers for the committed backlink-audit-spine recording:
 * recordings/analysis-happy/, written by scripts/capture-audit.ts from one
 * real `claude -p` dispatch of test-audit-backlink-portfolio route
 * `analysis` over the pull-slice run folder.
 *
 * The recording layout mirrors coverage-unavailable-guard: `input/` is the
 * seeded run tree before the session, `output/` is every run-tree file the
 * session wrote or changed (byte-equal seeds skipped), plus session.json,
 * transcript-child.jsonl, handoff.json, captures/, meta.json.
 */
import * as fs from "node:fs";
import * as path from "node:path";
import type { SessionRecord, TranscriptEntry } from "../../../workflow/scripts/lib/session-trace";

export const RECORDING_ROOT: string = path.join(import.meta.dir, "recordings", "analysis-happy");
export const CASE_NAME = "analysis-happy";
export const SITE = "fixture-heating.test";
export const RUN_ID = "2026-10-13T00-00-00Z";

/** prior-disavow-lookup F1: second recorded case. `ask/` holds the first
 *  session (absent place, scripted operator answer recorded through
 *  record-prior-list.ts); `reuse/` holds a later run reusing the recorded
 *  place without asking; `prior-place/` snapshots the recorded place. */
export const PRIOR_ASK_ROOT: string = path.join(import.meta.dir, "recordings", "analysis-prior-ask");
export const RUN_ID_ASK = "2026-10-13T00-00-00Z";
export const RUN_ID_REUSE = "2026-10-14T00-00-00Z";
export const SKILL = "test-audit-backlink-portfolio";

export const CONSUMER_TOKEN = "<consumer>";

export interface RecordingMeta {
  case: string;
  capture_command: string;
  source: string;
  revision: string;
  recorded_at: string;
  claude_version: string;
  launch: { model: string; effort: string; skipPermissions: boolean };
  expected_child: { model: string; effort: string };
  session_id: string;
  wall_ms: number;
}

/** Deterministic-script-owned run-tree paths. The spine test re-runs these
 *  for real instead of overlaying the recorded copy, so an overlaid stale
 *  file could never shadow a broken stage. The disavow builder outputs are
 *  deterministic-owned but run after the agent overlay, since the builder
 *  consumes agent-written analysis inputs (link grades, marks). */
export const DETERMINISTIC_OWNED: readonly string[] = [
  "classification.csv",
  "cluster.csv",
  "analysis/shares.json",
  "analysis/clustered-anchors.json",
  "analysis/coverage-findings.json",
  "raw/toxic-links.csv",
  "raw/toxic-links-summary.json",
  "disavow.txt",
  "disavow-tld-aggressive.txt",
  "disavow-cumulative.txt",
];

/** Owned files compared by value, not bytes: `generated_at` varies per run. */
export const TIME_VARYING_OWNED: readonly string[] = ["raw/toxic-links-summary.json"];

/** Deterministic files produced by the pre-overlay stages (rebuild,
 *  coverage). The disavow builder stage runs after overlayAll(). */
export const PRE_OVERLAY_OWNED: readonly string[] = [
  "classification.csv",
  "cluster.csv",
  "analysis/shares.json",
  "analysis/clustered-anchors.json",
  "analysis/coverage-findings.json",
];

/** Hook ledger files the session leaves behind that are not audit artifacts. */
const LEDGER_FILES: readonly RegExp[] = [/^unit-outcomes\.json(\.lock)?$/];

export const meta = (): RecordingMeta =>
  JSON.parse(fs.readFileSync(path.join(RECORDING_ROOT, "meta.json"), "utf8")) as RecordingMeta;

export const session = (): SessionRecord =>
  JSON.parse(fs.readFileSync(path.join(RECORDING_ROOT, "session.json"), "utf8")) as SessionRecord;

export const handoff = (): Record<string, unknown> =>
  JSON.parse(fs.readFileSync(path.join(RECORDING_ROOT, "handoff.json"), "utf8")) as Record<string, unknown>;

export const childEntries = (): TranscriptEntry[] =>
  fs.readFileSync(path.join(RECORDING_ROOT, "transcript-child.jsonl"), "utf8")
    .split("\n")
    .filter((line) => line.trim() !== "")
    .map((line) => JSON.parse(line) as TranscriptEntry);

/** Restore a recorded file's `<consumer>` token to the live workspace root. */
export const restoreConsumerPaths = (text: string, workspaceRoot: string): string =>
  text.split(CONSUMER_TOKEN).join(workspaceRoot);

/** Every recorded file under a subtree, run-tree relative. */
const listTree = (dir: string, prefix: string, into: string[]): string[] => {
  if (!fs.existsSync(dir)) return into;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix === "" ? entry.name : path.join(prefix, entry.name);
    if (entry.isDirectory()) listTree(path.join(dir, entry.name), rel, into);
    else if (entry.isFile()) into.push(rel);
  }
  return into;
};

export const BUILDER_INPUTS: readonly string[] = [
  "analysis/link-grades.json",
  "analysis/source-topicality-findings.json",
  "analysis/disavow-legit-marks.json",
];

/** prior-disavow-lookup: the fixed per-site place the capture seed and the
 *  replay prior-list case both write. Kept as constants so capture and
 *  replay can never drift apart. */
export const PRIOR_TXT: string = "# submitted 2026-10-01\ndomain:spine-prior.test\n";
export const PRIOR_YAML: string =
  'status: uploaded\nsource: "google-search-console"\ndate: "2026-10-01"\n';
export const PRIOR_PLACE_REL: string = path.join("seo", SITE, "disavow");

/** Seed the fixed per-site disavow place under a workspace root. */
export function seedPriorPlace(workspaceRoot: string): string {
  const place = path.join(workspaceRoot, PRIOR_PLACE_REL);
  fs.mkdirSync(place, { recursive: true });
  fs.writeFileSync(path.join(place, "prior.txt"), PRIOR_TXT);
  fs.writeFileSync(path.join(place, "prior.yaml"), PRIOR_YAML);
  return place;
}

export const inputFiles = (recordingRoot: string = RECORDING_ROOT): string[] =>
  listTree(path.join(recordingRoot, "input"), "", []);
export const outputFiles = (recordingRoot: string = RECORDING_ROOT): string[] =>
  listTree(path.join(recordingRoot, "output"), "", []).filter(
    (rel) => !LEDGER_FILES.some((re) => re.test(rel)),
  );
export const agentOutputs = (recordingRoot: string = RECORDING_ROOT): string[] =>
  outputFiles(recordingRoot).filter((rel) => !DETERMINISTIC_OWNED.includes(rel));

// competitor-brand-names leaf: extraction's site-level IO. The analysis
// session writes competitor_brands into seo/<site>/target-vocabulary.yaml,
// which lives outside the run tree; recordings mirror it under site-input/
// and site-output/ (files relative to seo/<site>/).
const siteRoot = (runRoot: string): string => path.join(runRoot, "..", "..");

const siteTree = (recordingRoot: string, sub: "site-input" | "site-output"): string[] =>
  listTree(path.join(recordingRoot, sub), "", []);

export const siteInputFiles = (recordingRoot = RECORDING_ROOT): string[] =>
  siteTree(recordingRoot, "site-input");
export const siteOutputFiles = (recordingRoot = RECORDING_ROOT): string[] =>
  siteTree(recordingRoot, "site-output");

const siteText = (recordingRoot: string, sub: "site-input" | "site-output", rel: string, workspaceRoot: string): string =>
  restoreConsumerPaths(fs.readFileSync(path.join(recordingRoot, sub, rel), "utf8"), workspaceRoot);

/** Seed the recorded site-level files (vocabulary) next to the run tree. */
export function seedSiteTree(runRoot: string, workspaceRoot: string, recordingRoot = RECORDING_ROOT): void {
  for (const rel of siteInputFiles(recordingRoot)) {
    const dest = path.join(siteRoot(runRoot), rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, siteText(recordingRoot, "site-input", rel, workspaceRoot));
  }
}

/** Replay the extraction stage's writes before the rebuild stage: overlay the
 *  recorded site-output files and merge the recorded manifest's
 *  competitor_brands block into the seeded manifest. Absent trees or an
 *  absent field mean the recorded session reused saved brands — a no-op. */
export function overlayExtraction(runRoot: string, workspaceRoot: string, recordingRoot = RECORDING_ROOT): void {
  for (const rel of siteOutputFiles(recordingRoot)) {
    const dest = path.join(siteRoot(runRoot), rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, siteText(recordingRoot, "site-output", rel, workspaceRoot));
  }
  const recordedManifest = path.join(recordingRoot, "output", "manifest.json");
  if (!fs.existsSync(recordedManifest)) return;
  const brands = (JSON.parse(fs.readFileSync(recordedManifest, "utf8")) as { competitor_brands?: unknown })
    .competitor_brands;
  if (brands === undefined) return;
  const manifestPath = path.join(runRoot, "manifest.json");
  const seeded = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as Record<string, unknown>;
  seeded.competitor_brands = brands;
  fs.writeFileSync(manifestPath, JSON.stringify(seeded, null, 2) + "\n");
}

/** Copy the recorded seeded run tree into `runRoot` under a temp workspace.
 *  The capture seeds the fixed per-site prior place before launch, so the
 *  replay workspace seeds it too — the place sits outside the recorded run
 *  tree and cannot come from `input/`. */
export function seedRunAt(
  workspaceRoot: string,
  recordingRoot: string,
  site: string,
  runId: string,
): { runRoot: string; manifestPath: string } {
  const runRoot = path.join(workspaceRoot, "seo", site, "backlink-pulls", runId);
  fs.mkdirSync(runRoot, { recursive: true });
  seedPriorPlace(workspaceRoot);
  for (const rel of inputFiles(recordingRoot)) {
    const src = path.join(recordingRoot, "input", rel);
    const dest = path.join(runRoot, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, restoreConsumerPaths(fs.readFileSync(src, "utf8"), workspaceRoot));
  }
  return { runRoot, manifestPath: path.join(runRoot, "manifest.json") };
}

export function seedRun(workspaceRoot: string): { runRoot: string; manifestPath: string } {
  return seedRunAt(workspaceRoot, RECORDING_ROOT, SITE, RUN_ID);
}

/** Overlay one recorded agent-written output into the live run root. */
export function overlayOutput(
  runRoot: string,
  rel: string,
  workspaceRoot: string,
  recordingRoot: string = RECORDING_ROOT,
): void {
  const src = path.join(recordingRoot, "output", rel);
  const dest = path.join(runRoot, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, restoreConsumerPaths(fs.readFileSync(src, "utf8"), workspaceRoot));
}

/** Overlay every recorded agent-written output (never the deterministic set). */
export function overlayAll(runRoot: string, workspaceRoot: string, recordingRoot: string = RECORDING_ROOT): void {
  for (const rel of agentOutputs(recordingRoot)) overlayOutput(runRoot, rel, workspaceRoot, recordingRoot);
}
