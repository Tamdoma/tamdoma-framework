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

export const inputFiles = (): string[] => listTree(path.join(RECORDING_ROOT, "input"), "", []);
export const outputFiles = (): string[] =>
  listTree(path.join(RECORDING_ROOT, "output"), "", []).filter(
    (rel) => !LEDGER_FILES.some((re) => re.test(rel)),
  );
export const agentOutputs = (): string[] =>
  outputFiles().filter((rel) => !DETERMINISTIC_OWNED.includes(rel));

/** Copy the recorded seeded run tree into `runRoot` under a temp workspace.
 *  The capture seeds the fixed per-site prior place before launch, so the
 *  replay workspace seeds it too — the place sits outside the recorded run
 *  tree and cannot come from `input/`. */
export function seedRun(workspaceRoot: string): { runRoot: string; manifestPath: string } {
  const runRoot = path.join(workspaceRoot, "seo", SITE, "backlink-pulls", RUN_ID);
  fs.mkdirSync(runRoot, { recursive: true });
  seedPriorPlace(workspaceRoot);
  for (const rel of inputFiles()) {
    const src = path.join(RECORDING_ROOT, "input", rel);
    const dest = path.join(runRoot, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, restoreConsumerPaths(fs.readFileSync(src, "utf8"), workspaceRoot));
  }
  return { runRoot, manifestPath: path.join(runRoot, "manifest.json") };
}

/** Overlay one recorded agent-written output into the live run root. */
export function overlayOutput(runRoot: string, rel: string, workspaceRoot: string): void {
  const src = path.join(RECORDING_ROOT, "output", rel);
  const dest = path.join(runRoot, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, restoreConsumerPaths(fs.readFileSync(src, "utf8"), workspaceRoot));
}

/** Overlay every recorded agent-written output (never the deterministic set). */
export function overlayAll(runRoot: string, workspaceRoot: string): void {
  for (const rel of agentOutputs()) overlayOutput(runRoot, rel, workspaceRoot);
}
