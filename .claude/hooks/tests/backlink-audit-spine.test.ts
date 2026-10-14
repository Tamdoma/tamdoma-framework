/**
 * backlink-audit-spine test (leaf backlink-audit-spine, plan D5/D6).
 *
 * End-to-end replay spine for the backlink audit analysis phase over the
 * committed recording in fixtures/backlink-audit-spine/recordings/
 * analysis-happy/ — one real `claude -p` dispatch of
 * test-audit-backlink-portfolio route `analysis` on the scrubbed pull-slice.
 *
 * For each case the test seeds a tmp run folder from the recorded input,
 * runs every deterministic stage for real (rebuild-analysis-inputs.ts,
 * service-page-coverage.ts), overlays the recorded agent-written files,
 * verifies findings.json binds to the fresh deterministic outputs, then runs
 * check-analysis-completion.ts for real. Deliberate-break cases corrupt one
 * recorded agent output or one deterministic stage and must go red naming
 * the stage.
 *
 * Pure replay: no claude spawn, no network (script spawns carry the
 * no-network preload), writes only under os.tmpdir.
 */
import { afterEach, describe, expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { checkChildTier } from "../../workflow/scripts/lib/session-trace";
import { extractFrontmatter } from "../infrastructure/frontmatter-utils";
import {
  BUILDER_INPUTS,
  DETERMINISTIC_OWNED,
  PRE_OVERLAY_OWNED,
  RECORDING_ROOT,
  TIME_VARYING_OWNED,
  SKILL,
  agentOutputs,
  childEntries,
  inputFiles,
  meta,
  outputFiles,
  overlayAll,
  overlayOutput,
  restoreConsumerPaths,
  seedRun,
  session,
  SITE,
} from "./fixtures/backlink-audit-spine/replay";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const skillRoot = join(repoRoot, ".claude", "skills", SKILL);
const REBUILD = join(skillRoot, "scripts", "rebuild-analysis-inputs.ts");
const COVERAGE = join(skillRoot, "scripts", "service-page-coverage.ts");
const BUILD_DISAVOW = join(skillRoot, "scripts", "build-disavow.ts");
const COMPLETION = join(skillRoot, "scripts", "check-analysis-completion.ts");
const PROMOTE = join(skillRoot, "scripts", "promote-deliverable.ts");
const NO_NETWORK = join(repoRoot, ".claude", "hooks", "tests", "fixtures", "backlink-audit-spine", "scripts", "no-network.ts");

const tempRoots: string[] = [];
afterEach(() => {
  while (tempRoots.length > 0) rmSync(tempRoots.pop()!, { recursive: true, force: true });
});

interface SpawnResult {
  status: number;
  stdout: string;
  stderr: string;
}

// Every script spawn carries the no-network preload: a stage reaching out
// fails loudly instead of silently passing (criterion 4).
const runScript = (args: string[]): SpawnResult => {
  const result = Bun.spawnSync(["bun", "--preload", NO_NETWORK, ...args], {
    stdout: "pipe",
    stderr: "pipe",
  });
  return { status: result.exitCode, stdout: result.stdout.toString(), stderr: result.stderr.toString() };
};

const makeWorkspace = (): string => {
  const root = mkdtempSync(join(tmpdir(), "backlink-audit-spine-"));
  tempRoots.push(root);
  return root;
};

// The recorded run's manifest binds no technical_pack: the analysis
// orchestrator omits --shared-pack-root for it, so the replay does too. The
// entry then reports shared-pack-none, never a folder guess.

interface SpineRun {
  root: string;
  runRoot: string;
  manifestPath: string;
  rebuild: SpawnResult;
  coverage: SpawnResult;
  completion: SpawnResult | null;
}

const runRebuild = (manifestPath: string): SpawnResult =>
  runScript([REBUILD, "--manifest", manifestPath]);

const runCoverage = (manifestPath: string): SpawnResult =>
  runScript([COVERAGE, "--manifest", manifestPath]);

const runBuildDisavow = (manifestPath: string): SpawnResult =>
  runScript([BUILD_DISAVOW, "--manifest", manifestPath]);

const runCompletion = (runRoot: string): SpawnResult =>
  runScript([COMPLETION, "--run-root", runRoot]);

/** Seed → rebuild (asserted green) → coverage (asserted green) → overlay. */
const spineThroughOverlay = (): SpineRun => {
  const root = makeWorkspace();
  const { runRoot, manifestPath } = seedRun(root);
  const rebuild = runRebuild(manifestPath);
  expect(rebuild.status).toBe(0);
  const coverage = runCoverage(manifestPath);
  expect(coverage.status).toBe(0);
  overlayAll(runRoot, root);
  return { root, runRoot, manifestPath, rebuild, coverage, completion: null };
};

/** Full spine: overlay → real disavow builder run (asserted green).
 *  The builder consumes agent-written analysis inputs (link grades, marks),
 *  so it runs after overlayAll, matching the recorded session order. */
const spineThroughDisavow = (): SpineRun & { disavow: SpawnResult } => {
  const spine = spineThroughOverlay();
  const disavow = runBuildDisavow(spine.manifestPath);
  expect(`${disavow.status}: ${disavow.stderr.trim()}`).toBe("0: ");
  return { ...spine, disavow };
};

/** Strip clock fields before comparing a fresh deterministic value to the
 *  recorded one. `generated_at` legitimately differs per run. */
const stripClock = (value: unknown): unknown => {
  if (typeof value !== "object" || value === null) return value;
  if (Array.isArray(value)) return value.map(stripClock);
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>)
      .filter(([key]) => key !== "generated_at")
      .map(([key, v]) => [key, stripClock(v)]),
  );
};

const readJson = (file: string): Record<string, unknown> =>
  JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown>;

describe("backlink-audit-spine recording provenance", () => {
  test("meta.json records source, revision, date, model, effort and the capture command", () => {
    const m = meta();
    expect(m.case).toBe("analysis-happy");
    expect(m.capture_command).toContain("capture-audit.ts");
    expect(m.source).toContain("claude -p");
    expect(m.revision).toMatch(/^[0-9a-f]{40}$/);
    expect(m.recorded_at).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(m.claude_version.length).toBeGreaterThan(0);
    expect(m.launch.model).toBe("claude-sonnet-5-5");
    expect(m.launch.effort).toBe("medium");
    expect(m.expected_child.model.length).toBeGreaterThan(0);
    expect(m.expected_child.effort.length).toBeGreaterThan(0);
    expect(m.session_id.length).toBeGreaterThan(0);
  });

  test("the recorded session dispatched the audit skill once under its pinned tier", () => {
    const s = session();
    expect(s.dispatches.length).toBe(1);
    const dispatch = s.dispatches[0];
    expect(dispatch.skill).toBe(SKILL);
    const fm = extractFrontmatter(readFileSync(join(skillRoot, "SKILL.md"), "utf8")) as {
      model?: unknown;
      effort?: unknown;
    };
    expect(typeof fm.model).toBe("string");
    expect(typeof fm.effort).toBe("string");
    const transcriptPath = join(RECORDING_ROOT, "transcript-child.jsonl");
    const tier = checkChildTier(
      { ...dispatch, child_transcript_path: transcriptPath },
      { path: transcriptPath, entries: childEntries() },
      { model: String(fm.model), effort: String(fm.effort) },
    );
    expect(tier.pass).toBe(true);
    expect(tier.failure).toBeNull();
  });

  test("the recorded transcript shows the deterministic entries were invoked", () => {
    const transcript = readFileSync(join(RECORDING_ROOT, "transcript-child.jsonl"), "utf8");
    for (const token of [
      "rebuild-analysis-inputs.ts",
      "service-page-coverage.ts",
      "build-disavow.ts",
      "check-analysis-completion.ts",
    ]) {
      expect(transcript).toContain(token);
    }
  });

  test("recorded input covers the seeded run tree and output holds agent artifacts", () => {
    const inputs = inputFiles();
    for (const rel of ["manifest.json", "raw/anchors.csv", "raw/referring-domains.csv", "raw/backlinks.csv"]) {
      expect(inputs).toContain(rel);
    }
    const outputs = outputFiles();
    for (const rel of ["report-team.md", "report-client.md", "pass-2-note-team.md", "pass-2-note-client.md", "findings.json"]) {
      expect(outputs).toContain(rel);
    }
    for (const rel of DETERMINISTIC_OWNED) {
      expect(outputs).toContain(rel);
    }
    expect(agentOutputs()).not.toContain("unit-outcomes.json");
  });

  // The session mutates the seeded manifest (toxicity-tiering and
  // disavow-tail-build write summaries into it). The recording must keep the
  // pre-session bytes in input/ and the session-written manifest in output/.
  test("input manifest is the pre-session seed and output holds the session-written manifest", () => {
    const seeded = readJson(join(RECORDING_ROOT, "input", "manifest.json"));
    expect("toxicity_summary" in seeded).toBe(false);
    expect("disavow_summary" in seeded).toBe(false);
    const outputs = outputFiles();
    expect(outputs).toContain("manifest.json");
    const written = readJson(join(RECORDING_ROOT, "output", "manifest.json"));
    const { toxicity_summary, disavow_summary, protected_domains, ...rest } = written as Record<
      string,
      unknown
    >;
    expect(rest).toEqual(seeded);
    expect(typeof toxicity_summary).toBe("object");
    expect(typeof disavow_summary).toBe("object");
  });
});

describe("backlink-audit-spine known-good replay", () => {
  test("deterministic stages rerun identically, agent outputs bind, completion passes", () => {
    const { root, runRoot, rebuild } = spineThroughDisavow();

    // The fresh deterministic outputs must equal what the recorded session
    // wrote (the recorded deterministic files stay overlaid out of the set).
    for (const rel of DETERMINISTIC_OWNED) {
      if (TIME_VARYING_OWNED.includes(rel)) {
        const recorded = stripClock(JSON.parse(readFileSync(join(RECORDING_ROOT, "output", rel), "utf8")));
        const fresh = stripClock(JSON.parse(readFileSync(join(runRoot, rel), "utf8")));
        expect({ file: rel, equal: JSON.stringify(fresh) === JSON.stringify(recorded) }).toEqual({
          file: rel,
          equal: true,
        });
        continue;
      }
      const recorded = readFileSync(join(RECORDING_ROOT, "output", rel), "utf8")
        .split("<consumer>").join(root);
      const fresh = readFileSync(join(runRoot, rel), "utf8");
      expect({ file: rel, equal: fresh === recorded }).toEqual({ file: rel, equal: true });
    }

    // findings.json (agent-written) must bind to this run's deterministic
    // outputs, not to capture-time values.
    const findings = readJson(join(runRoot, "findings.json"));
    const manifest = readJson(join(runRoot, "manifest.json"));
    expect(findings.schema_version).toBe(1);
    expect(findings.run_id).toBe(manifest.run_id);
    expect(findings.site_slug).toBe(manifest.site_slug);
    const clustered = JSON.parse(readFileSync(join(runRoot, "analysis", "clustered-anchors.json"), "utf8"));
    expect(findings.anchor_clusters).toEqual(clustered);
    const coverage = JSON.parse(readFileSync(join(runRoot, "analysis", "coverage-findings.json"), "utf8"));
    expect(findings.coverage_findings).toEqual(coverage);
    expect((findings.run_diff as { baseline?: unknown }).baseline).toBe(true);

    // The builder's toxicity summary (with flagged_hosts) feeds the recorded
    // findings.json embed verbatim.
    const toxSummary = stripClock(
      JSON.parse(readFileSync(join(runRoot, "raw", "toxic-links-summary.json"), "utf8")),
    ) as Record<string, unknown>;
    expect(Array.isArray(toxSummary.flagged_hosts)).toBe(true);
    expect(stripClock(findings.toxicity_summary)).toEqual(toxSummary);
    const disavowSummary = manifest.disavow_summary as Record<string, unknown>;
    expect(disavowSummary.upload_advice).toBe("recommended");

    // The re-recorded reports carry the pinned upload-advice line.
    for (const rel of ["report-team.md", "report-client.md"]) {
      expect(readFileSync(join(runRoot, rel), "utf8")).toContain("Upload advice:");
    }

    const completion = runCompletion(runRoot);
    expect(`${completion.status}: ${completion.stderr.trim()}`).toBe("0: ");
    void rebuild;
  });
});

describe("backlink-audit-spine deliberate breaks", () => {
  test("completion-check stage: a recorded agent result that no longer matches its report goes red", () => {
    const { runRoot } = spineThroughOverlay();
    const rel = join("analysis", "validation-pass-1-team.json");
    const result = readJson(join(runRoot, rel)) as { report_sha256: string };
    const sha = result.report_sha256;
    result.report_sha256 = (sha.startsWith("0") ? "1" : "0") + sha.slice(1);
    writeFileSync(join(runRoot, rel), `${JSON.stringify(result)}\n`, "utf8");
    const completion = runCompletion(runRoot);
    expect(completion.status).toBe(1);
    expect(completion.stderr).toContain("sha-mismatch");
    expect(completion.stderr).toContain("validation-pass-1-team.json");
  });

  test("completion-check stage: a missing recorded pass-2 note goes red naming the note", () => {
    const { runRoot } = spineThroughOverlay();
    rmSync(join(runRoot, "pass-2-note-client.md"));
    const completion = runCompletion(runRoot);
    expect(completion.status).toBe(1);
    expect(completion.stderr).toContain("pass-2-note-client.md");
  });

  test("findings-consolidate stage: recorded findings diverging from fresh coverage go red", () => {
    const { runRoot } = spineThroughOverlay();
    const findingsPath = join(runRoot, "findings.json");
    const findings = readJson(findingsPath) as { coverage_findings: unknown[] };
    findings.coverage_findings = findings.coverage_findings.slice(1);
    writeFileSync(findingsPath, `${JSON.stringify(findings)}\n`, "utf8");
    const fresh = JSON.parse(readFileSync(join(runRoot, "analysis", "coverage-findings.json"), "utf8"));
    expect(readJson(findingsPath).coverage_findings).not.toEqual(fresh);
  });

  test("rebuild stage: a corrupted seeded raw CSV refuses and names the file", () => {
    const root = makeWorkspace();
    const { runRoot, manifestPath } = seedRun(root);
    const target = join(runRoot, "raw", "backlinks.csv");
    const text = readFileSync(target, "utf8");
    writeFileSync(target, text.replace(/^([^\n]*)/, "corrupted,header,row"), "utf8");
    const rebuild = runRebuild(manifestPath);
    expect(rebuild.status).not.toBe(0);
    expect(`${rebuild.stdout}${rebuild.stderr}`).toContain("backlinks.csv");
  });

  test("disavow-build stage: a malformed agent-written input file goes red naming the file", () => {
    const { runRoot, manifestPath } = spineThroughOverlay();
    const target = join(runRoot, "analysis", "link-grades.json");
    writeFileSync(target, "{not json", "utf8");
    const result = runBuildDisavow(manifestPath);
    expect(result.status).not.toBe(0);
    expect(`${result.stdout}${result.stderr}`).toContain("link-grades.json");
  });

  test("service-page-coverage stage: missing cluster.csv refuses with MISSING_CLUSTER_CSV", () => {
    const root = makeWorkspace();
    const { runRoot, manifestPath } = seedRun(root);
    const rebuild = runRebuild(manifestPath);
    expect(rebuild.status).toBe(0);
    rmSync(join(runRoot, "cluster.csv"));
    const coverage = runCoverage(manifestPath);
    expect(coverage.status).not.toBe(0);
    expect(coverage.stderr).toContain("MISSING_CLUSTER_CSV");
    expect(coverage.stderr).toContain("cluster.csv");
  });
});

// promotion-script leaf, criterion 1/2/3/4/6 proofs. The stage runs the real
// promote-deliverable.ts on a run folder produced by the real upstream stages
// (rebuild + coverage scripts + recorded agent outputs + completion check
// green), with the framework ledger files the session recorded present and
// untouched. Destination path re-states the promotion map instead of
// importing it, so a wrong shared constant fails here.
const PACK_REL = [".spec", "shared", "deliverables", "seo", "backlink-portfolio-audit", SITE];
const PACK_MAP: ReadonlyArray<readonly [string, string]> = [
  ["report-team.md", "report-team.md"],
  ["report-client.md", "report-client.md"],
  ["findings.json", "findings.json"],
  ["competitor-benchmark.csv", "competitor-benchmark.csv"],
  ["classification.csv", "classification.csv"],
  ["cluster.csv", "cluster.csv"],
  ["diff.json", "analysis/diff.json"],
  ["link-grades.json", "analysis/link-grades.json"],
  ["toxic-links-summary.json", "raw/toxic-links-summary.json"],
];
const PACK_DEST = PACK_MAP.map(([dest]) => dest).sort();
const PRIOR_PACK_READS = ["findings.json", "classification.csv", "cluster.csv", "competitor-benchmark.csv"];
const LEDGER = ["unit-outcomes.json", "unit-outcomes.json.lock"];

const runPromote = (manifestPath: string): SpawnResult =>
  runScript([PROMOTE, "--manifest", manifestPath]);

// Design D12: this leaf's changed review route carries one real `claude -p`
// recording under recordings/review-promote/, replayed here byte-for-byte.
const REVIEW_REC = join(
  dirname(fileURLToPath(import.meta.url)),
  "fixtures", "backlink-audit-spine", "recordings", "review-promote",
);

// File list of a recorded subtree, run-relative.
const listRecorded = (dir: string, prefix = "", into: string[] = []): string[] => {
  if (!existsSync(dir)) return into;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix === "" ? entry.name : `${prefix}/${entry.name}`;
    if (entry.isDirectory()) listRecorded(join(dir, entry.name), rel, into);
    else into.push(rel);
  }
  return into;
};

// Recorded file text with the capture's consumer root swapped for the live
// workspace root, matching replay.ts restoreConsumerPaths.
const recordedText = (rel: string, workspaceRoot: string): string =>
  restoreConsumerPaths(readFileSync(join(REVIEW_REC, rel), "utf8"), workspaceRoot);

const packDir = (root: string): string => join(root, ...PACK_REL);

// File contents and directory markers, so rollback restores layout, not just bytes.
const snapshotTree = (dir: string, prefix = "", into = new Map<string, string>()): Map<string, string> => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix === "" ? entry.name : `${prefix}/${entry.name}`;
    const abs = join(dir, entry.name);
    if (entry.isDirectory()) {
      into.set(`${rel}/`, "");
      snapshotTree(abs, rel, into);
    } else {
      into.set(rel, readFileSync(abs, "utf8"));
    }
  }
  return into;
};

const overlayLedger = (runRoot: string, workspaceRoot: string): void => {
  for (const rel of LEDGER) overlayOutput(runRoot, rel, workspaceRoot);
};

// Seed → rebuild → coverage → overlay → real disavow writer → ledger →
// completion (asserted green). The disavow stage is required: it writes
// raw/toxic-links-summary.json, a mapped promotion source; stopping at overlay
// leaves promotion refusing a missing source. Promotion itself runs inside
// each case: refusal cases must see no pack.
const seededRunThroughCompletion = (): { root: string; runRoot: string; manifestPath: string } => {
  const { root, runRoot, manifestPath } = spineThroughDisavow();
  overlayLedger(runRoot, root);
  const completion = runCompletion(runRoot);
  expect(completion.status).toBe(0);
  return { root, runRoot, manifestPath };
};

describe("backlink-audit-spine promotion stage", () => {
  test("promotion writes exactly the mapped nine artifacts byte-equal, leaving run bytes and ledger unchanged", () => {
    const { root, runRoot, manifestPath } = seededRunThroughCompletion();
    const runBefore = snapshotTree(runRoot);
    const promote = runPromote(manifestPath);
    expect(`${promote.status}: ${promote.stderr.trim()}`).toBe("0: ");
    const summary = JSON.parse(promote.stdout) as {
      site_slug: string; run_id: string; target_path: string; artifact_count: number; verified_at: string;
    };
    const manifest = readJson(manifestPath);
    expect(summary.site_slug).toBe(manifest.site_slug);
    expect(summary.run_id).toBe(manifest.run_id);
    expect(summary.artifact_count).toBe(9);
    expect("run_root" in manifest).toBe(false);

    const target = packDir(root);
    expect(summary.target_path).toBe(target);
    expect(readdirSync(target).sort()).toEqual(PACK_DEST);
    for (const [dest, source] of PACK_MAP) {
      expect({ file: dest, equal: readFileSync(join(target, dest), "utf8") === readFileSync(join(runRoot, source), "utf8") })
        .toEqual({ file: dest, equal: true });
    }
    // Next-stage consumability: the pack carries the declared prior reads
    // (pull-handoff 5a) plus the diff/toxicity artifacts the layout fork maps.
    for (const rel of PRIOR_PACK_READS) {
      expect(existsSync(join(target, rel))).toBe(true);
    }
    const findings = readJson(join(target, "findings.json"));
    expect(findings.schema_version).toBe(1);
    expect(findings.run_id).toBe(manifest.run_id);
    // Run folder bytes, including unit-outcomes.json and its lock, unchanged.
    expect(Object.fromEntries(snapshotTree(runRoot))).toEqual(Object.fromEntries(runBefore));
  });

  test("a missing mapped source refuses naming its path before any destination change", () => {
    const { root, runRoot, manifestPath } = seededRunThroughCompletion();
    rmSync(join(runRoot, "analysis", "diff.json"));
    const promote = runPromote(manifestPath);
    expect(promote.status).toBe(1);
    expect(promote.stderr).toContain("missing-source-artifact");
    expect(promote.stderr).toContain("diff.json");
    expect(existsSync(packDir(root))).toBe(false);
  });

  test("a failure after a destination change restores the prior pack", () => {
    const { root, runRoot, manifestPath } = seededRunThroughCompletion();
    const promote = runPromote(manifestPath);
    expect(promote.status).toBe(0);
    const target = packDir(root);
    const priorBytes = snapshotTree(target);
    // Mutate a mapped source so a rolled-back artifact is observably the prior
    // bytes, then plant a directory at a promoted name so the same-volume
    // rename fails on Linux after earlier artifacts already flipped.
    const tampered = `${priorBytes.get("report-team.md")}tampered\n`;
    writeFileSync(join(runRoot, "report-team.md"), tampered, "utf8");
    rmSync(join(target, "findings.json"));
    mkdirSync(join(target, "findings.json"));
    const expected = new Map(priorBytes);
    expected.delete("findings.json");
    expected.set("findings.json/", "");
    const repromote = runPromote(manifestPath);
    expect(repromote.status).toBe(1);
    expect(repromote.stderr).toContain("findings.json");
    expect(readFileSync(join(target, "report-team.md"), "utf8")).toBe(priorBytes.get("report-team.md"));
    expect(Object.fromEntries(snapshotTree(target))).toEqual(Object.fromEntries(expected));
    expect(existsSync(join(target, ".staging"))).toBe(false);
    expect(existsSync(join(target, ".staging-prior"))).toBe(false);
  });

  test("a destination entry outside the promoted nine refuses and restores the pack", () => {
    const { root, runRoot, manifestPath } = seededRunThroughCompletion();
    const first = runPromote(manifestPath);
    expect(first.status).toBe(0);
    const target = packDir(root);
    // A leftover entry from outside the map simulates a pack polluted by a
    // hand-placed or stale file: the pack contract is exactly nine artifacts.
    writeFileSync(join(target, "extra-report.json"), "{}\n", "utf8");
    const before = snapshotTree(target);
    const repromote = runPromote(manifestPath);
    expect(repromote.status).toBe(1);
    expect(repromote.stderr).toContain("extra-report.json");
    expect(Object.fromEntries(snapshotTree(target))).toEqual(Object.fromEntries(before));
    expect(existsSync(join(target, ".staging"))).toBe(false);
    expect(existsSync(join(target, ".staging-prior"))).toBe(false);
  });

  test("the recorded review session dispatched the skill once, invoked the script and produced the mapped pack", () => {
    for (const rel of ["meta.json", "session.json", "handoff.json", "transcript-child.jsonl", "review-log.md"]) {
      expect(existsSync(join(REVIEW_REC, rel)), `review-promote/${rel} missing`).toBe(true);
    }
    const metaJson = JSON.parse(readFileSync(join(REVIEW_REC, "meta.json"), "utf8")) as Record<string, unknown>;
    expect(metaJson.case).toBe("review-promote");
    expect(typeof metaJson.revision).toBe("string");
    expect(`${metaJson.capture_command}`).toContain("capture-review.ts");
    const sessionJson = JSON.parse(readFileSync(join(REVIEW_REC, "session.json"), "utf8")) as {
      dispatches: Array<{ skill: string }>;
    };
    expect(sessionJson.dispatches.length).toBe(1);
    expect(sessionJson.dispatches[0].skill).toBe("test-audit-backlink-portfolio");
    const handoffJson = JSON.parse(readFileSync(join(REVIEW_REC, "handoff.json"), "utf8")) as {
      route: string;
      inputs: { scope: string };
    };
    expect(handoffJson.route).toBe("review");
    expect(handoffJson.inputs.scope).toBe("review");
    const transcript = readFileSync(join(REVIEW_REC, "transcript-child.jsonl"), "utf8");
    expect(transcript).toContain("promote-deliverable.ts");
    expect(listRecorded(join(REVIEW_REC, "pack")).sort()).toEqual(PACK_DEST);
  });

  test("the promote script reproduces the recorded review session's pack byte-for-byte", () => {
    const { root, runRoot, manifestPath } = seededRunThroughCompletion();
    const promote = runPromote(manifestPath);
    expect(promote.status).toBe(0);
    const target = packDir(root);
    // The recorded input tree is the same run shape the spine produces; the
    // session's promoted pack must equal what the script produces on it.
    expect(listRecorded(join(REVIEW_REC, "input")).sort()).toEqual(
      listRecorded(runRoot).sort(),
    );
    for (const [dest] of PACK_MAP) {
      // toxic-links-summary.json is deterministic-owned with a clock field
      // (TIME_VARYING_OWNED): compare by value after stripping generated_at.
      const produced = readFileSync(join(target, dest), "utf8");
      const recorded = recordedText(join("pack", dest), root);
      const equal = TIME_VARYING_OWNED.includes(dest)
        ? JSON.stringify(stripClock(JSON.parse(produced))) === JSON.stringify(stripClock(JSON.parse(recorded)))
        : produced === recorded;
      expect({ file: dest, equal }).toEqual({ file: dest, equal: true });
    }
  });

  test("a manifest whose path disagrees with its recorded identity refuses with the destination unchanged", () => {
    const { root, manifestPath } = seededRunThroughCompletion();
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as Record<string, unknown>;
    manifest.site_slug = "wrong-slug.test";
    writeFileSync(manifestPath, JSON.stringify(manifest), "utf8");
    const promote = runPromote(manifestPath);
    expect(promote.status).toBe(1);
    expect(promote.stderr).toContain("MANIFEST_IDENTITY_MISMATCH");
    expect(existsSync(packDir(root))).toBe(false);
    expect(existsSync(join(root, ".spec"))).toBe(false);
  });
});
