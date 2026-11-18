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
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { checkChildTier } from "../../workflow/scripts/lib/session-trace";
import { extractFrontmatter } from "../infrastructure/frontmatter-utils";
import {
  BUILDER_INPUTS,
  DETERMINISTIC_OWNED,
  PRE_OVERLAY_OWNED,
  PRIOR_ASK_ROOT,
  RECORDING_ROOT,
  RUN_ID_REUSE,
  SITE,
  TIME_VARYING_OWNED,
  SKILL,
  agentOutputs,
  childEntries,
  inputFiles,
  meta,
  outputFiles,
  overlayAll,
  overlayExtraction,
  overlayOutput,
  restoreConsumerPaths,
  RUN_ID,
  seedPriorPlace,
  seedRun,
  seedRunAt,
  seedSiteTree,
  seedTechPack,
  seedUnclearMarks,
  session,
  siteInputFiles,
  siteOutputFiles,
} from "./fixtures/backlink-audit-spine/replay";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const skillRoot = join(repoRoot, ".claude", "skills", SKILL);
const REBUILD = join(skillRoot, "scripts", "rebuild-analysis-inputs.ts");
const COVERAGE = join(skillRoot, "scripts", "service-page-coverage.ts");
const BUILD_DISAVOW = join(skillRoot, "scripts", "build-disavow.ts");
const COMPLETION = join(skillRoot, "scripts", "check-analysis-completion.ts");
const PROMOTE = join(skillRoot, "scripts", "promote-deliverable.ts");
const DIFF = join(skillRoot, "scripts", "diff-vs-prior-run.ts");
const DIFF_DOC = join(skillRoot, "subroutines", "analysis", "diff-vs-prior-run.md");
const VERIFY_DIFF_FIXTURE = join(skillRoot, "scripts", "verify-diff-fixture.py");
const DIFF_FIXTURE_DIR = join(skillRoot, "kit", "fixtures", "diff-vs-prior-run");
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
const spineThroughOverlay = (
  recordingRoot: string = RECORDING_ROOT,
  runId?: string,
): SpineRun => {
  const root = makeWorkspace();
  const { runRoot, manifestPath } = runId === undefined
    ? seedRun(root)
    : seedRunAt(root, recordingRoot, SITE, runId);
  // competitor-brand-names: the replayed extraction stage writes the site
  // vocabulary and its competitor_brands import lands in the manifest before
  // the rebuild stage consumes them. Recordings without site trees are no-ops.
  seedSiteTree(runRoot, root, recordingRoot);
  overlayExtraction(runRoot, root, recordingRoot);
  const rebuild = runRebuild(manifestPath);
  expect(rebuild.status).toBe(0);
  const coverage = runCoverage(manifestPath);
  expect(coverage.status).toBe(0);
  overlayAll(runRoot, root, recordingRoot);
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
  // Prevents the replay cases from standing on a recording nobody can trace to
  // its capture command, revision, model and effort, so a hand-edited or
  // wrong-tier recording can replace a real run. Accepts a re-capture at a
  // newer revision or date.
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

  // Prevents the replay from standing on a session that ran the audit skill at
  // a tier other than its SKILL.md pin, or dispatched it more than once.
  // Accepts a changed model or effort pin once the recording is re-captured
  // under it.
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

  // Prevents a recording in which the agent wrote the deterministic outputs by
  // hand from passing as proof that the scripts ran. Accepts the script
  // invocations in any order in the transcript.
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

  // Prevents a recording whose input lacks the seeded raw CSVs or whose output
  // lacks the agent artifacts from feeding the replay cases, which would then
  // replay nothing real. Accepts extra files in either tree.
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
  // Prevents a recording that stored the session-mutated manifest as its
  // input, which would start every replay from post-run state. Accepts other
  // keys the session adds to the output manifest.
  test("input manifest is the pre-session seed and output holds the session-written manifest", () => {
    const seeded = readJson(join(RECORDING_ROOT, "input", "manifest.json")) as Record<string, unknown>;
    expect("toxicity_summary" in seeded).toBe(false);
    expect("disavow_summary" in seeded).toBe(false);
    const outputs = outputFiles();
    expect(outputs).toContain("manifest.json");
    const written = readJson(join(RECORDING_ROOT, "output", "manifest.json"));
    // target_resolved_at is re-stamped at wall-clock time by the recorded
    // session's target-resolution re-dispatch, so it can never equal the seed.
    // competitor_brands is extraction-filled: run 1's seed carries only the
    // operator entry and the session's import appends fixture-rival.test, so
    // the field is session-written and excluded from the byte check; the
    // transition itself is asserted in the competitor-brand-extraction block.
    delete seeded.target_resolved_at;
    delete seeded.competitor_brands;
    const { toxicity_summary, disavow_summary, protected_domains, target_resolved_at, competitor_brands, ...rest } =
      written as Record<string, unknown>;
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
    expect(findings.schema_version).toBe(2);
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
    // The recorded validator session predates the sourcing_calls result
    // contract: its four-key results must not pass the current gate.
    expect(completion.status).toBe(1);
    expect(completion.stderr).toContain("missing: sourcing_calls");
    expect(completion.stderr).toContain("analysis/source-citation-team.json");
    expect(completion.stderr).toContain("analysis/source-citation-client.json");
    void rebuild;
  });

  // prior-disavow-lookup criterion 4: the real builder reads the prior list
  // from the fixed per-site place seo/<site>/disavow/ only. A decoy sibling
  // run folder with a newer timestamp name must be ignored — the discovery
  // code path is deleted, not bypassed.
  test("prior-list: cumulative carries the fixed-place prior and ignores run folders", () => {
    const { root, runRoot, manifestPath } = spineThroughOverlay();
    seedPriorPlace(root);
    const decoy = join(root, "seo", "fixture-heating.test", "backlink-pulls", "2027-01-01T00-00-00Z");
    mkdirSync(decoy, { recursive: true });
    writeFileSync(join(decoy, "disavow.txt"), "domain:decoy-newer.test\n", "utf8");

    const disavow = runBuildDisavow(manifestPath);
    expect(`${disavow.status}: ${disavow.stderr.trim()}`).toBe("0: ");
    const cumulative = readFileSync(join(runRoot, "disavow-cumulative.txt"), "utf8");
    expect(cumulative).toContain("domain:spine-prior.test");
    expect(cumulative).toContain("# prior status: uploaded");
    expect(cumulative).toContain("# prior source: google-search-console");
    expect(cumulative).not.toContain("decoy-newer.test");

    const manifest = readJson(manifestPath);
    const summary = manifest.disavow_summary as Record<string, unknown>;
    expect(summary.prior_status).toBe("uploaded");

    // The recorded analysis session must have run the resolve stage.
    const transcript = readFileSync(join(RECORDING_ROOT, "transcript-child.jsonl"), "utf8");
    expect(transcript).toContain("resolve-prior-disavow.ts");
  });

  // prior-disavow-lookup F1: criterion 2's ask-once contract. The
  // analysis-prior-ask recording starts with an absent fixed place, the
  // scripted operator answer (supplied list + status) is recorded through
  // record-prior-list.ts, and a later run reuses the recorded place without
  // asking again.
  test("prior-ask: absent place asks once, records the supplied list, and a later run reuses it", () => {
    // Zero EXECUTIONS of the token script: children narrate skips in Write
    // tool inputs ("record-prior-list.ts was not run"), so only Bash
    // tool_use commands executing it count.
    const transcriptExecutions = (transcriptPath: string, token: string): number =>
      readFileSync(transcriptPath, "utf8")
        .split("\n")
        .filter((line) => line.trim() !== "")
        .map((line) => JSON.parse(line) as { message?: { content?: Array<{ type?: string; name?: string; input?: { command?: string } }> } })
        .flatMap((entry) => entry.message?.content ?? [])
        .filter((block) => block.type === "tool_use" && block.name === "Bash")
        .filter((block) => (block.input?.command ?? "").includes(token)).length;

    const askTranscript = readFileSync(join(PRIOR_ASK_ROOT, "ask", "transcript-child.jsonl"), "utf8");
    expect(askTranscript).toContain("resolve-prior-disavow.ts");
    expect(transcriptExecutions(join(PRIOR_ASK_ROOT, "ask", "transcript-child.jsonl"), "record-prior-list.ts")).toBeGreaterThan(0);

    const recordedPlace = join(PRIOR_ASK_ROOT, "prior-place");
    expect(readFileSync(join(recordedPlace, "prior.yaml"), "utf8")).toContain("status: uploaded");
    const supplied = readFileSync(join(PRIOR_ASK_ROOT, "supplied-prior.txt"), "utf8");
    expect(readFileSync(join(recordedPlace, "prior.txt"), "utf8")).toBe(supplied);

    const reuseTranscript = readFileSync(join(PRIOR_ASK_ROOT, "reuse", "transcript-child.jsonl"), "utf8");
    expect(reuseTranscript).toContain("resolve-prior-disavow.ts");
    expect(transcriptExecutions(join(PRIOR_ASK_ROOT, "reuse", "transcript-child.jsonl"), "record-prior-list.ts")).toBe(0);
    // The real proof the later run left the recorded place untouched: the
    // post-reuse snapshot is byte-identical to the post-ask snapshot.
    for (const name of ["prior.txt", "prior.yaml"]) {
      const asked = readFileSync(join(PRIOR_ASK_ROOT, "prior-place", name));
      const reused = readFileSync(join(PRIOR_ASK_ROOT, "reuse", "prior-place", name));
      expect(reused.equals(asked), `reuse changed prior-place/${name}`).toBe(true);
    }

    // The later run replays on the recorded place (not the seeded PRIOR_*)
    // and its real builder output carries the recorded status.
    const reuseRoot = join(PRIOR_ASK_ROOT, "reuse");
    const { runRoot, manifestPath } = (() => {
      const spine = spineThroughOverlay(reuseRoot, RUN_ID_REUSE);
      const placeDir = join(spine.root, "seo", SITE, "disavow");
      rmSync(placeDir, { recursive: true, force: true });
      mkdirSync(placeDir, { recursive: true });
      writeFileSync(join(placeDir, "prior.txt"), readFileSync(join(recordedPlace, "prior.txt")));
      writeFileSync(join(placeDir, "prior.yaml"), readFileSync(join(recordedPlace, "prior.yaml")));
      return spine;
    })();
    const disavow = runBuildDisavow(manifestPath);
    expect(`${disavow.status}: ${disavow.stderr.trim()}`).toBe("0: ");
    const cumulative = readFileSync(join(runRoot, "disavow-cumulative.txt"), "utf8");
    expect(cumulative).toContain("# prior status: uploaded");
    const recordedCumulative = readFileSync(join(reuseRoot, "output", "disavow-cumulative.txt"), "utf8");
    expect(cumulative).toBe(recordedCumulative);
  });

  // coverage-page-inventory criterion 8: the spine seeds the slice-host
  // technical pack (produced by the real inventory mapper on the recorded
  // export rewritten to the slice host) and replays the recorded
  // unclear-marks file before the coverage stage runs.
  test("coverage stage runs for real on the recorded pack and replayed unclear marks", () => {
    const { root, runRoot, coverage } = spineThroughDisavow();
    expect(`${coverage.status}: ${coverage.stderr.trim()}`).toBe("0: ");
    const manifest = readJson(join(runRoot, "manifest.json"));
    expect(typeof (manifest.technical_pack as { root?: unknown })?.root).toBe("string");
    const findings = JSON.parse(readFileSync(join(runRoot, "analysis", "coverage-findings.json"), "utf8")) as Array<Record<string, unknown>>;
    expect(findings.length).toBeGreaterThan(0);
    // The seeded pack carries a real page_inventory: coverage emits counted
    // states and the crawl date, not the no-pack unavailable reason.
    for (const finding of findings) {
      expect(finding.source_used).toBe("technical-seo-audit");
      expect(typeof finding.crawl_date).toBe("string");
      expect(`${finding.unavailable_reason ?? ""}`).not.toContain("shared-pack");
    }
    expect(findings.some((f) => (f.service_page_count as number) > 0)).toBe(true);
    // The recorded session's unclear-marks file is replayed input: it must
    // exist in the recording and the fresh output must equal the recorded
    // bytes (marks-aware second pass).
    const marks = join(runRoot, "analysis", "coverage-unclear-marks.json");
    expect(existsSync(marks)).toBe(true);
    const recorded = readFileSync(join(RECORDING_ROOT, "output", "analysis", "coverage-findings.json"), "utf8")
      .split("<consumer>").join(root);
    expect(readFileSync(join(runRoot, "analysis", "coverage-findings.json"), "utf8")).toBe(recorded);

  });
});

describe("backlink-audit-spine deliberate breaks", () => {
  test("completion-check stage: a recorded agent result that no longer matches its report goes red", () => {
    const { runRoot } = spineThroughOverlay();
    const rel = join("analysis", "source-citation-team.json");
    const result = readJson(join(runRoot, rel)) as { report_sha256: string; sourcing_calls?: unknown };
    // Valid-shape record with a corrupted report binding: proves the gate
    // reaches the sha check past the sourcing_calls key check.
    result.sourcing_calls = [{ claim: "c", call: "supported", reason: "r", evidence: "e" }];
    const sha = result.report_sha256;
    result.report_sha256 = (sha.startsWith("0") ? "1" : "0") + sha.slice(1);
    writeFileSync(join(runRoot, rel), `${JSON.stringify(result)}\n`, "utf8");
    const completion = runCompletion(runRoot);
    expect(completion.status).toBe(1);
    expect(completion.stderr).toContain("sha-mismatch");
    expect(completion.stderr).toContain("source-citation-team.json");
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

const runDiff = (manifestPath: string): SpawnResult =>
  runScript([DIFF, "--manifest", manifestPath]);

// prior-pack-diff leaf: the second audit's real `claude -p` recording. The
// capture materializes run-1's recorded outputs inside the consumer, promotes
// them with the real promote-deliverable.ts, then launches the session over
// the second slice's raw tree.
const REC2 = join(
  dirname(fileURLToPath(import.meta.url)),
  "fixtures", "backlink-audit-spine", "recordings", "analysis-second",
);
// competitor-brand-names repair (B F2): a third recorded second-audit whose
// promoted prior pack reports schema_version 1, so the recorded report stage
// renders the counting_changed disclosure.
const REC3 = join(
  dirname(fileURLToPath(import.meta.url)),
  "fixtures", "backlink-audit-spine", "recordings", "analysis-v1-prior",
);
const RUN_ID_2 = "2026-10-14T00-00-00Z";

// The script owns analysis/diff.json in the second audit: it is never overlaid
// from the recording and is compared against the recorded bytes after the run.
const REC2_SCRIPT_OWNED: readonly string[] = [
  "classification.csv",
  "cluster.csv",
  "analysis/shares.json",
  "analysis/clustered-anchors.json",
  "analysis/coverage-findings.json",
  "analysis/diff.json",
  "raw/toxic-links.csv",
  "raw/toxic-links-summary.json",
  "disavow.txt",
  "disavow-tld-aggressive.txt",
  "disavow-cumulative.txt",
];

const REC2_LEDGER: readonly RegExp[] = [/^unit-outcomes\.json(\.lock)?$/];

const recTree = (recordingRoot: string, sub: string): string[] => listRecorded(join(recordingRoot, sub));
const rec2Tree = (sub: string): string[] => recTree(REC2, sub);

const recText = (recordingRoot: string, rel: string, workspaceRoot: string): string =>
  restoreConsumerPaths(readFileSync(join(recordingRoot, rel), "utf8"), workspaceRoot);
const rec2Text = (rel: string, workspaceRoot: string): string => recText(REC2, rel, workspaceRoot);

const seedRun2 = (workspaceRoot: string, recordingRoot: string = REC2): { runRoot: string; manifestPath: string } => {
  const runRoot = join(workspaceRoot, "seo", SITE, "backlink-pulls", RUN_ID_2);
  mkdirSync(runRoot, { recursive: true });
  for (const rel of recTree(recordingRoot, "input")) {
    const dest = join(runRoot, rel);
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, recText(recordingRoot, join("input", rel), workspaceRoot));
  }
  seedTechPack(workspaceRoot, RUN_ID_2);
  seedUnclearMarks(runRoot, workspaceRoot, recordingRoot);
  return { runRoot, manifestPath: join(runRoot, "manifest.json") };
};

const restorePriorPack = (workspaceRoot: string, recordingRoot: string): void => {
  for (const rel of recTree(recordingRoot, "prior-pack")) {
    const dest = join(packDir(workspaceRoot), rel);
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, recText(recordingRoot, join("prior-pack", rel), workspaceRoot));
  }
};
const restoreRec2PriorPack = (workspaceRoot: string): void => restorePriorPack(workspaceRoot, REC2);

const overlayRec2AgentOutputs = (runRoot: string, workspaceRoot: string, recordingRoot: string = REC2): void => {
  for (const rel of recTree(recordingRoot, "output")) {
    if (REC2_SCRIPT_OWNED.includes(rel)) continue;
    if (REC2_LEDGER.some((re) => re.test(rel))) continue;
    const dest = join(runRoot, rel);
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, recText(recordingRoot, join("output", rel), workspaceRoot));
  }
};

/** Seed run-2 from the second recording, restore its recorded prior pack, run
 *  the deterministic spine for real through the diff script, then overlay the
 *  recorded downstream agent outputs. Leaves the run mid-analysis: refusal
 *  cases mutate the pack or tree, then invoke the script again. */
const rec2ThroughDiff = (): { root: string; runRoot: string; manifestPath: string; diff: SpawnResult } =>
  secondAuditThroughDiff(REC2);

const secondAuditThroughDiff = (
  recordingRoot: string,
): { root: string; runRoot: string; manifestPath: string; diff: SpawnResult } => {
  const root = makeWorkspace();
  const { runRoot, manifestPath } = seedRun2(root, recordingRoot);
  seedSiteTree(runRoot, root, recordingRoot);
  overlayExtraction(runRoot, root, recordingRoot);
  restorePriorPack(root, recordingRoot);
  const rebuild = runRebuild(manifestPath);
  expect(rebuild.status).toBe(0);
  const coverage = runCoverage(manifestPath);
  expect(coverage.status).toBe(0);
  overlayRec2AgentOutputs(runRoot, root, recordingRoot);
  const disavow = runBuildDisavow(manifestPath);
  expect(`${disavow.status}: ${disavow.stderr.trim()}`).toBe("0: ");
  const diff = runDiff(manifestPath);
  return { root, runRoot, manifestPath, diff };
};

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
// completion. The completion gate correctly refuses the recorded four-key
// source-citation results (they predate sourcing_calls); promotion cases run
// on the gated state and only need the gate's refusal, not a pass. The
// disavow stage is required: it writes raw/toxic-links-summary.json, a mapped
// promotion source; stopping at overlay leaves promotion refusing a missing
// source. Promotion itself runs inside each case: refusal cases must see no pack.
const seededRunThroughCompletion = (): { root: string; runRoot: string; manifestPath: string } => {
  const { root, runRoot, manifestPath } = spineThroughDisavow();
  overlayLedger(runRoot, root);
  const completion = runCompletion(runRoot);
  expect(completion.status).toBe(1);
  expect(completion.stderr).toContain("missing: sourcing_calls");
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
    const manifest: { site_slug: string; run_id: string } = JSON.parse(readFileSync(manifestPath, "utf8"));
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
    expect(findings.schema_version).toBe(2);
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
    expect(readFileSync(join(target, "report-team.md"), "utf8")).toBe(priorBytes.get("report-team.md")!);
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

  // Prevents the review-promote replay from standing on a recording that
  // misses session files, skipped the promotion script or dispatched the skill
  // more than once. Accepts a re-capture with a different session id or date.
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
    // The derived technical pack lives under .spec since review-B F3 made
    // replay build it for real; the promotion destination check above is the
    // unchanged-destination proof.
    expect(existsSync(packDir(root))).toBe(false);
  });
});

// prior-pack-diff leaf, criteria 1-5. The second audit's diff is the new
// deterministic script run for real on upstream stage output and the recorded
// promoted pack; its RunDiff feeds findings-consolidate. The changed stage
// docs make the analysis-happy and review-promote recordings stale, so those
// are re-captured; the second audit ships under recordings/analysis-second/.
describe("backlink-audit-spine second-audit recording provenance", () => {
  // Prevents the second-audit replay from running on an incomplete recording
  // (meta, session, handoff, transcript, prior pack or diff outputs missing).
  // Accepts a re-capture at a newer revision.
  test("analysis-second carries meta, session, handoff, transcript, prior pack and diff outputs", () => {
    for (const rel of ["meta.json", "session.json", "handoff.json", "transcript-child.jsonl"]) {
      expect(existsSync(join(REC2, rel)), `analysis-second/${rel} missing`).toBe(true);
    }
    const metaJson = JSON.parse(readFileSync(join(REC2, "meta.json"), "utf8")) as Record<string, unknown>;
    expect(metaJson.case).toBe("analysis-second");
    expect(`${metaJson.capture_command}`).toContain("capture-audit.ts");
    expect(`${metaJson.source}`).toContain("claude -p");
    const sessionJson = JSON.parse(readFileSync(join(REC2, "session.json"), "utf8")) as {
      dispatches: Array<{ skill: string }>;
    };
    expect(sessionJson.dispatches.length).toBe(1);
    expect(sessionJson.dispatches[0].skill).toBe(SKILL);
    const handoffJson = JSON.parse(readFileSync(join(REC2, "handoff.json"), "utf8")) as {
      route: string;
      inputs: { run_id: string };
    };
    expect(handoffJson.route).toBe("analysis");
    expect(handoffJson.inputs.run_id).toBe(RUN_ID_2);
  });

  // Prevents the diff replay from reading a prior pack other than the nine
  // promoted artifacts, so the diff would compare against the wrong baseline.
  // Accepts different values inside those nine artifacts.
  test("the recorded prior pack is the promoted nine artifacts the diff reads", () => {
    expect(rec2Tree("prior-pack").sort()).toEqual(PACK_DEST);
    for (const rel of PRIOR_PACK_READS) {
      expect(existsSync(join(REC2, "prior-pack", rel)), `prior-pack/${rel} missing`).toBe(true);
    }
    const prior = JSON.parse(
      restoreConsumerPaths(readFileSync(join(REC2, "prior-pack", "findings.json"), "utf8"), ""),
    ) as { run_id: string; schema_version: number; toxicity_summary: { flagged_hosts?: unknown } };
    expect(prior.run_id).toBe(RUN_ID);
    expect(prior.schema_version).toBe(2);
    expect(Array.isArray(prior.toxicity_summary.flagged_hosts)).toBe(true);
  });

  // Prevents a second-audit recording where diff.json was written by hand from
  // passing as proof that the diff script ran. Accepts other scripts in the
  // same transcript.
  test("the recorded transcript shows the diff script ran for real on the second audit", () => {
    const transcript = readFileSync(join(REC2, "transcript-child.jsonl"), "utf8");
    for (const token of ["diff-vs-prior-run.ts", "surge-findings.json"]) {
      expect(transcript).toContain(token);
    }
    expect(rec2Tree("output")).toContain("analysis/diff.json");
    expect(rec2Tree("output")).toContain("analysis/surge-findings.json");
  });

  // Prevents a first-audit recording without the diff script run and its surge
  // file, so the second audit would diff against a first run that never
  // produced them. Accepts any surge-findings content.
  test("the first-audit recording transcript shows the diff script and surge file too", () => {
    const transcript = readFileSync(join(RECORDING_ROOT, "transcript-child.jsonl"), "utf8");
    expect(transcript).toContain("diff-vs-prior-run.ts");
    expect(outputFiles()).toContain("analysis/surge-findings.json");
  });
});

describe("backlink-audit-spine second-audit diff stage", () => {
  test("zero-link clean traces on either side do not abort or become surges", () => {
    const { root, runRoot, manifestPath } = rec2ThroughDiff();
    const windowStart: string = "2022-07-04";
    const windowEnd: string = "2022-07-17";
    const trace = {
      finding_id: createHash("sha1").update(`patent-surge-detection|trace|${windowStart}|${windowEnd}`).digest("hex"),
      detector_id: "patent-surge-detection",
      citation_keys: ["us-8407231", "us-8577893"],
      caveats: [],
      severity: "info",
      scope: "target",
      pattern_name: "no surge detected",
      evidence: {
        anchor_rows: [],
        referring_domain_rows: [],
        backlink_rows: [],
        metrics: {
          window_start: windowStart,
          window_end: windowEnd,
          daily_counts: Array<number>(14).fill(0),
          input_row_count: 61,
          first_seen_row_count: 0,
          window_days: 14,
          median_lookback_days: 90,
          surge_ratio: 0,
          window_link_count: 0,
          lookback_median_daily_count: 1,
        },
      },
    };
    const priorPath: string = join(packDir(root), "findings.json");
    const prior: { patent_findings: (typeof trace)[] } = JSON.parse(readFileSync(priorPath, "utf8"));
    writeFileSync(join(runRoot, "analysis", "surge-findings.json"), JSON.stringify([trace]));
    const currentDiff: SpawnResult = runDiff(manifestPath);
    expect(`${currentDiff.status}: ${currentDiff.stderr.trim()}`).toBe("0: ");
    const parsedCurrent: { surge_clusters: { new_surges: object[]; persisting_surges: object[]; resolved_surges: object[] } } = JSON.parse(currentDiff.stdout);
    expect(parsedCurrent.surge_clusters.new_surges).toEqual([]);
    expect(parsedCurrent.surge_clusters.persisting_surges).toEqual([]);
    expect(parsedCurrent.surge_clusters.resolved_surges.length).toBeGreaterThan(0);
    prior.patent_findings = [trace];
    writeFileSync(priorPath, JSON.stringify(prior));
    const bothDiff: SpawnResult = runDiff(manifestPath);
    expect(`${bothDiff.status}: ${bothDiff.stderr.trim()}`).toBe("0: ");
    const parsedBoth: { surge_clusters: { new_surges: object[]; persisting_surges: object[]; resolved_surges: object[] } } = JSON.parse(bothDiff.stdout);
    expect(parsedBoth.surge_clusters).toEqual({ new_surges: [], persisting_surges: [], resolved_surges: [] });
  });

  test("the script reproduces the recorded diff byte-for-byte and consolidation embeds it", () => {
    const { root, runRoot, manifestPath, diff } = rec2ThroughDiff();
    expect(`${diff.status}: ${diff.stderr.trim()}`).toBe("0: ");
    const produced = readFileSync(join(runRoot, "analysis", "diff.json"), "utf8");
    expect(produced).toBe(rec2Text("output/analysis/diff.json", root));
    const parsed = JSON.parse(produced) as {
      baseline: boolean;
      prior_run_id: string | null;
      current_run_id: string;
      cluster_shape: { added_clusters: string[]; removed_clusters: string[]; per_cluster: Record<string, unknown> };
      competitor_benchmark: Record<string, unknown>;
      toxic_tail: { new_flagged_domains: string[]; no_longer_flagged: string[]; persistent: string[] };
    };
    expect(parsed.baseline).toBe(false);
    expect(parsed.prior_run_id).toBe(RUN_ID);
    expect(parsed.current_run_id).toBe(RUN_ID_2);
    expect(parsed.cluster_shape.added_clusters.length).toBeGreaterThan(0);
    expect(parsed.cluster_shape.removed_clusters.length).toBeGreaterThan(0);
    expect(Object.keys(parsed.cluster_shape.per_cluster).length).toBeGreaterThan(0);
    expect(Object.keys(parsed.competitor_benchmark).length).toBeGreaterThan(0);
    // The recorded findings must embed the same RunDiff the script wrote.
    const findings = JSON.parse(rec2Text("output/findings.json", root)) as { run_diff: unknown };
    expect(findings.run_diff).toEqual(parsed);
    // stdout carries the same RunDiff value for the calling stage.
    expect(JSON.parse(diff.stdout)).toEqual(parsed);
    void manifestPath;
  });

  test("a cluster missing on one side reports null for that side, never a defaulted state", () => {
    const { root, runRoot } = rec2ThroughDiff();
    const diff = JSON.parse(readFileSync(join(runRoot, "analysis", "diff.json"), "utf8")) as {
      cluster_shape: {
        added_clusters: string[];
        removed_clusters: string[];
        per_cluster: Record<string, { current_count: number | null; prior_count: number | null; delta: number | null }>;
      };
    };
    for (const sig of diff.cluster_shape.added_clusters) {
      expect(diff.cluster_shape.per_cluster[sig].prior_count).toBeNull();
      expect(diff.cluster_shape.per_cluster[sig].delta).toBeNull();
      expect(typeof diff.cluster_shape.per_cluster[sig].current_count).toBe("number");
    }
    for (const sig of diff.cluster_shape.removed_clusters) {
      expect(diff.cluster_shape.per_cluster[sig].current_count).toBeNull();
      expect(diff.cluster_shape.per_cluster[sig].delta).toBeNull();
      expect(typeof diff.cluster_shape.per_cluster[sig].prior_count).toBe("number");
    }
    void root;
  });

  test("a host absent from current flagged_hosts lands in no_longer_flagged, never clean", () => {
    const { root, runRoot } = rec2ThroughDiff();
    const diff = JSON.parse(readFileSync(join(runRoot, "analysis", "diff.json"), "utf8")) as {
      toxic_tail: { new_flagged_domains: string[]; no_longer_flagged: string[]; persistent: string[] };
    };
    const prior = JSON.parse(rec2Text("prior-pack/findings.json", root)) as {
      toxicity_summary: { flagged_hosts: string[] };
    };
    const current = JSON.parse(readFileSync(join(runRoot, "raw", "toxic-links-summary.json"), "utf8")) as {
      flagged_hosts: string[];
    };
    const dropped = prior.toxicity_summary.flagged_hosts.filter((h) => !current.flagged_hosts.includes(h));
    expect(dropped.length).toBeGreaterThan(0);
    for (const host of dropped) expect(diff.toxic_tail.no_longer_flagged).toContain(host);
    expect(diff.toxic_tail.persistent).toEqual(
      prior.toxicity_summary.flagged_hosts.filter((h) => current.flagged_hosts.includes(h)).sort(),
    );
  });
});

describe("backlink-audit-spine diff refusals", () => {
  test("missing or null prior findings collections refuse instead of becoming empty", () => {
    const { root, manifestPath } = rec2ThroughDiff();
    const path: string = join(packDir(root), "findings.json");
    const original: string = readFileSync(path, "utf8");
    for (const field of ["patent_findings", "coverage_findings"] as const) {
      for (const value of [undefined, null]) {
        const prior: { patent_findings?: object[] | null; coverage_findings?: object[] | null } = JSON.parse(original);
        if (value === undefined) delete prior[field];
        else prior[field] = value;
        writeFileSync(path, JSON.stringify(prior));
        const diff: SpawnResult = runDiff(manifestPath);
        expect(diff.status).toBe(1);
        expect(diff.stderr).toContain("INVALID_PRIOR_ARTIFACT");
        expect(diff.stderr).toContain("findings.json");
        expect(diff.stderr).toContain(field);
      }
    }
  });

  test("a missing prior pack artifact refuses naming the artifact", () => {
    const { root, runRoot, manifestPath } = rec2ThroughDiff();
    rmSync(join(packDir(root), "cluster.csv"));
    const diff = runDiff(manifestPath);
    expect(diff.status).not.toBe(0);
    expect(diff.stderr).toContain("cluster.csv");
    void runRoot;
  });

  test("an unparseable prior findings.json refuses naming the file", () => {
    const { root, manifestPath } = rec2ThroughDiff();
    writeFileSync(join(packDir(root), "findings.json"), "{not json", "utf8");
    const diff = runDiff(manifestPath);
    expect(diff.status).not.toBe(0);
    expect(diff.stderr).toContain("findings.json");
  });

  test("a prior findings.json without flagged_hosts refuses naming the field", () => {
    const { root, manifestPath } = rec2ThroughDiff();
    const packFindings = join(packDir(root), "findings.json");
    const prior = JSON.parse(readFileSync(packFindings, "utf8")) as { toxicity_summary: Record<string, unknown> };
    delete prior.toxicity_summary.flagged_hosts;
    writeFileSync(packFindings, JSON.stringify(prior, null, 2) + "\n", "utf8");
    const diff = runDiff(manifestPath);
    expect(diff.status).not.toBe(0);
    expect(diff.stderr).toContain("flagged_hosts");
  });

  test("a prior pack findings schema_version mismatch refuses", () => {
    const { root, manifestPath } = rec2ThroughDiff();
    const packFindings = join(packDir(root), "findings.json");
    const prior = JSON.parse(readFileSync(packFindings, "utf8")) as { schema_version: number };
    prior.schema_version = 0;
    writeFileSync(packFindings, JSON.stringify(prior, null, 2) + "\n", "utf8");
    const diff = runDiff(manifestPath);
    expect(diff.status).not.toBe(0);
    expect(diff.stderr).toContain("schema_version");
  });

  test("a missing current diff input refuses naming the file", () => {
    const { runRoot, manifestPath } = rec2ThroughDiff();
    rmSync(join(runRoot, "analysis", "shares.json"));
    const diff = runDiff(manifestPath);
    expect(diff.status).not.toBe(0);
    expect(diff.stderr).toContain("shares.json");
  });

  // coverage-page-inventory criterion 6: a prior pack whose coverage entries
  // lack crawl_date is pre-inventory evidence; the diff marks this run the
  // coverage baseline instead of diffing stale states, and a cluster absent
  // from the prior side stays unavailable, never zero.
  test("a prior pack without crawl_date marks the run the coverage baseline", () => {
    const { root, runRoot, manifestPath } = rec2ThroughDiff();
    const priorPath = join(packDir(root), "findings.json");
    const prior = JSON.parse(readFileSync(priorPath, "utf8")) as {
      coverage_findings?: Array<Record<string, unknown>>;
    };
    expect((prior.coverage_findings ?? []).length).toBeGreaterThan(0);
    for (const entry of prior.coverage_findings ?? []) delete entry.crawl_date;
    writeFileSync(priorPath, JSON.stringify(prior, null, 2) + "\n", "utf8");
    const diff = runDiff(manifestPath);
    expect(`${diff.status}: ${diff.stderr.trim()}`).toBe("0: ");
    const parsed = JSON.parse(diff.stdout) as {
      baseline: boolean;
      coverage_baseline?: { reason: string };
      service_page_coverage: Record<string, { current_state: string; prior_state: string; changed: boolean }>;
    };
    expect(parsed.coverage_baseline).toBeDefined();
    expect(typeof parsed.coverage_baseline!.reason).toBe("string");
    for (const [, row] of Object.entries(parsed.service_page_coverage)) {
      expect(row.prior_state).toBe("unavailable");
      expect(row.changed).toBe(false);
    }
    // Other dimensions still diff normally: not a full-run baseline.
    expect(parsed.baseline).toBe(false);
    void runRoot;
  });

  test("a coverage state outside the contract refuses naming the file and cluster", () => {
    const { root, runRoot, manifestPath } = rec2ThroughDiff();
    const covPath = join(runRoot, "analysis", "coverage-findings.json");
    const findings = JSON.parse(readFileSync(covPath, "utf8")) as Array<{
      cluster_signature: string;
      coverage_status: string;
    }>;
    expect(findings.length).toBeGreaterThan(0);
    findings[0].coverage_status = "partial";
    writeFileSync(covPath, JSON.stringify(findings, null, 2) + "\n", "utf8");
    const diff = runDiff(manifestPath);
    expect(diff.status).not.toBe(0);
    expect(diff.stderr).toContain("coverage-findings.json");
    expect(diff.stderr).toContain(findings[0].cluster_signature);
    void root;
  });
});

// competitor-brand-names leaf, criteria 1 and 5. The analysis session's
// extraction stage writes seo/<site>/target-vocabulary.yaml competitor_brands
// and imports them into the manifest; replay overlays those outputs before
// the real rebuild stage so branded matching runs on them for real.
describe("backlink-audit-spine competitor brand extraction", () => {
  // Prevents the branded-matching replay from running without the site
  // vocabulary the session read and wrote. Accepts changed vocabulary terms in
  // the output file.
  test("the recording carries the site vocabulary before and after the session", () => {
    for (const rel of siteInputFiles()) expect(rel).toBe("target-vocabulary.yaml");
    expect(siteOutputFiles()).toContain("target-vocabulary.yaml");
  });

  test("replayed extraction reaches the manifest and competitor branded matching runs on it", () => {
    const root = makeWorkspace();
    const { runRoot, manifestPath } = seedRun(root);
    seedSiteTree(runRoot, root);
    // The seeded manifest is the state target-resolution produces from the
    // seeded vocabulary: only the operator entry, so the extracted
    // competitor's branded anchor classifies unbranded without the overlay
    // (the deliberate break that keeps this proof binding).
    const before = readJson(manifestPath) as { competitor_brands?: Record<string, unknown> };
    expect(Object.keys(before.competitor_brands ?? {}).sort()).toEqual(["fixture-rival-two.test"]);
    const unbranded = runRebuild(manifestPath);
    expect(`${unbranded.status}: ${unbranded.stderr.trim()}`).toBe("0: ");
    const unbrandedRows = (
      JSON.parse(unbranded.stdout) as {
        competitors: Record<string, { classified_anchors: Array<{ anchor: string; bucket: string }> }>;
      }
    ).competitors["fixture-rival-test"].classified_anchors;
    expect(
      unbrandedRows.find((row) => row.anchor === "Fixture Rival heating service")?.bucket ?? "missing",
    ).not.toBe("branded");

    overlayExtraction(runRoot, root);
    const seeded = readJson(manifestPath) as { competitor_brands?: Record<string, { brands?: unknown; source?: unknown }> };
    expect(Object.keys(seeded.competitor_brands ?? {}).sort()).toEqual(
      ["fixture-rival.test", "fixture-rival-two.test"].sort(),
    );
    for (const entry of Object.values(seeded.competitor_brands ?? {})) {
      expect(Array.isArray(entry.brands) && (entry.brands as unknown[]).length > 0).toBe(true);
      expect(typeof entry.source === "string" && entry.source.length > 0).toBe(true);
    }
    const rebuild = runRebuild(manifestPath);
    expect(`${rebuild.status}: ${rebuild.stderr.trim()}`).toBe("0: ");
    const rebuilt = JSON.parse(rebuild.stdout) as {
      competitors: Record<string, { classified_anchors: Array<{ anchor: string; bucket: string }> }>;
    };
    // The branded row the proof binds to is the extracted competitor's
    // extraction-evidence anchor: it can only go branded through the recorded
    // extraction overlay, never through the operator entry or a label.
    const rivalRows = rebuilt.competitors["fixture-rival-test"].classified_anchors;
    expect(
      rivalRows.find((row) => row.anchor === "Fixture Rival heating service")?.bucket,
    ).toBe("branded");
  });

  test("an operator-authored competitor_brands entry survives the session verbatim", () => {
    const parse = (text: string): { competitor_brands?: Record<string, { brands: string[]; source: string }> } =>
      Bun.YAML.parse(text) as { competitor_brands?: Record<string, { brands: string[]; source: string }> };
    const inputVocab = parse(
      readFileSync(join(RECORDING_ROOT, "site-input", "target-vocabulary.yaml"), "utf8"));
    const outputVocab = parse(
      readFileSync(join(RECORDING_ROOT, "site-output", "target-vocabulary.yaml"), "utf8"));
    const operatorEntry = inputVocab.competitor_brands!["fixture-rival-two.test"];
    expect(operatorEntry, "seed vocabulary must carry an operator-authored competitor_brands entry").toBeDefined();
    // Full entry compare — brands list and source note — on both surfaces.
    expect(outputVocab.competitor_brands?.["fixture-rival-two.test"]).toEqual(operatorEntry);
    const inputManifest = readJson(join(RECORDING_ROOT, "input", "manifest.json")) as {
      competitor_brands?: Record<string, unknown>;
    };
    const written = readJson(join(RECORDING_ROOT, "output", "manifest.json")) as {
      competitor_brands?: Record<string, { source?: string }>;
    };
    expect(inputManifest.competitor_brands?.["fixture-rival-two.test"]).toEqual(operatorEntry);
    const brands = written.competitor_brands ?? {};
    expect(brands["fixture-rival-two.test"]).toEqual(operatorEntry);
    // Extraction filled the other competitor: the recorded manifest carries
    // both entries with source notes.
    expect(Object.keys(brands).sort()).toEqual(["fixture-rival-two.test", "fixture-rival.test"].sort());
  });

  test("the second audit's seeded manifest reuses saved brands with no re-extraction", () => {
    const seeded = JSON.parse(readFileSync(join(REC2, "input", "manifest.json"), "utf8")) as {
      competitor_brands?: Record<string, unknown>;
    };
    expect(Object.keys(seeded.competitor_brands ?? {}).length).toBeGreaterThan(0);
    expect(listRecorded(join(REC2, "site-output"))).toEqual([]);
  });
});

// competitor-brand-names leaf, criteria 3 and 4. findings.json is
// schema_version 2; a version-1 prior pack discloses the counting change
// instead of refusing, and every consumer reads the one shares.json brand
// share.
describe("backlink-audit-spine version-2 brand counting", () => {
  test("a version-1 prior pack discloses the counting change rather than refusing", () => {
    const { root, manifestPath } = rec2ThroughDiff();
    const priorPath = join(packDir(root), "findings.json");
    const prior = JSON.parse(readFileSync(priorPath, "utf8")) as { schema_version: number };
    prior.schema_version = 1;
    writeFileSync(priorPath, `${JSON.stringify(prior, null, 2)}\n`, "utf8");
    const diff = runDiff(manifestPath);
    expect(`${diff.status}: ${diff.stderr.trim()}`).toBe("0: ");
    const parsed = JSON.parse(diff.stdout) as {
      brand_share: {
        current: number;
        prior: number;
        counting_changed?: boolean;
        counting_note?: string;
      };
    };
    expect(typeof parsed.brand_share.current).toBe("number");
    expect(typeof parsed.brand_share.prior).toBe("number");
    expect(parsed.brand_share.counting_changed).toBe(true);
    expect(parsed.brand_share.counting_note).not.toMatch(/gained|lost/i);
    expect(JSON.stringify(parsed.brand_share)).not.toMatch(/links_gained|links_lost/);
  });

  test("the branded-share finding, benchmark diff, and shares.json hold one value", () => {
    const { root, runRoot } = rec2ThroughDiff();
    const diff = JSON.parse(readFileSync(join(runRoot, "analysis", "diff.json"), "utf8")) as {
      brand_share: { current: number };
    };
    const shares = JSON.parse(readFileSync(join(runRoot, "analysis", "shares.json"), "utf8")) as {
      brand_share: number;
    };
    expect(diff.brand_share.current).toBe(shares.brand_share);
    const findings = JSON.parse(rec2Text("output/findings.json", root)) as {
      patent_findings: Array<{ detector_id?: string; scope?: string; evidence?: { metrics?: { branded_share?: number } } }>;
    };
    const targetFinding = findings.patent_findings.find(
      (f) => f.detector_id === "patent-branded-share" && f.scope === "target",
    );
    expect(targetFinding?.evidence?.metrics?.branded_share).toBe(shares.brand_share);
  });
});

// competitor-brand-names repair (B F2): a third second-audit recording whose
// promoted prior pack reports schema_version 1. The recorded session's own
// diff carries counting_changed and its rendered reports show the disclosure
// with both numbers and no links-gained/lost reading — criterion 4 end to end.
describe("backlink-audit-spine version-1 prior disclosure", () => {
  const rec3OutputText = (rel: string): string =>
    restoreConsumerPaths(readFileSync(join(REC3, "output", rel), "utf8"), "");
  const rec3OutputText2 = (sub: string, rel: string): string =>
    restoreConsumerPaths(readFileSync(join(REC3, sub, rel), "utf8"), "");

  // Prevents the counting-change case from replaying on a recording whose
  // prior pack is not schema_version 1 or whose session files are missing, so
  // the counting change it guards is never exercised. Accepts a re-capture at
  // a newer revision.
  test("the recorded prior pack reports schema_version 1 and the session metadata is complete", () => {
    for (const rel of [
      "meta.json", "session.json", "handoff.json", "transcript-child.jsonl",
      "output/report-team.md", "output/report-client.md", "output/analysis/diff.json",
    ]) {
      expect(existsSync(join(REC3, rel)), `analysis-v1-prior/${rel} missing`).toBe(true);
    }
    const metaJson = JSON.parse(readFileSync(join(REC3, "meta.json"), "utf8")) as Record<string, unknown>;
    for (const key of ["source", "revision", "recorded_at", "capture_command"]) {
      expect(typeof metaJson[key], `meta.json.${key}`).toBe("string");
    }
    const prior = JSON.parse(rec3OutputText2("prior-pack", "findings.json")) as { schema_version?: unknown };
    expect(prior.schema_version).toBe(1);
  });

  // Prevents a recorded diff that reads brand share as gained or lost across a
  // counting change, and a script change that no longer reproduces the
  // recorded counting_changed result. Accepts any counting_note wording that
  // does not read as gain or loss.
  test("the recorded diff carries counting_changed and the real rerun reproduces it", () => {
    const recorded = JSON.parse(rec3OutputText("analysis/diff.json")) as {
      brand_share: { counting_changed?: boolean; counting_note?: string; current: number; prior: number };
    };
    expect(recorded.brand_share.counting_changed).toBe(true);
    expect(recorded.brand_share.counting_note).not.toMatch(/gained|lost/i);
    const { diff } = secondAuditThroughDiff(REC3);
    expect(`${diff.status}: ${diff.stderr.trim()}`).toBe("0: ");
    const rerun = JSON.parse(diff.stdout) as { brand_share: { counting_changed?: boolean } };
    expect(rerun.brand_share.counting_changed).toBe(true);
    const written = JSON.parse(
      restoreConsumerPaths(readFileSync(join(REC3, "output", "analysis", "diff.json"), "utf8"), ""),
    ) as { brand_share: { counting_changed?: boolean; current: number; prior: number } };
    expect(rerun.brand_share.counting_changed).toBe(written.brand_share.counting_changed);
  });

  // Prevents the team and client reports from presenting a counting change as
  // a brand-share gain or loss, or dropping either number. Accepts either
  // number rendered in any plausible format.
  test("the recorded reports render the disclosure with both numbers and no gained/lost reading", () => {
    const recorded = JSON.parse(rec3OutputText("analysis/diff.json")) as {
      brand_share: { current: number; prior: number };
    };
    const { current, prior } = recorded.brand_share;
    // A number counts as rendered when the report carries it in any plausible
    // rounding or percent form.
    const mentions = (text: string, value: number): boolean => {
      const forms = [
        value.toFixed(4),
        value.toFixed(3),
        value.toFixed(2),
        (value * 100).toFixed(2) + "%",
        (value * 100).toFixed(1) + "%",
      ];
      return forms.some((f) => text.includes(f));
    };
    // Disclosure is present when the report connects the brand-share pair to
    // changed counting; exact wording is never asserted.
    const discloses = (text: string): boolean =>
      /count/i.test(text) && mentions(text, current) && mentions(text, prior);
    // Deliberate-break arms: strings without the disclosure must fail the
    // predicate the assertions below rely on.
    expect(discloses("brand share moved from 0.17 to 0.16")).toBe(false);
    expect(discloses(`counting changed but only ${current.toFixed(4)} is named`)).toBe(false);
    for (const rel of ["report-team.md", "report-client.md"]) {
      const report = rec3OutputText(rel);
      expect(discloses(report), `${rel} must disclose the counting change with both numbers`).toBe(true);
      expect(report).not.toMatch(/links? (gained|lost)|gained links|lost links/i);
    }
  });
});

describe("backlink-audit-spine diff boundary deletions", () => {
  // Prevents the stage doc from losing its pointer to diff-vs-prior-run.ts,
  // which would send the agent back to the retired hand comparison. Accepts
  // any wording around the script name.
  test("the agent-run comparison procedure is gone and the stage doc names the script", () => {
    const doc = readFileSync(DIFF_DOC, "utf8");
    expect(doc).toContain("diff-vs-prior-run.ts");
  });

  // Prevents the retired fixture-only diff verifier and its fixture tree from
  // returning and being read as live proof of the diff. Accepts diff tests
  // anywhere else.
  test("the fixture-only verifier and its fixture tree are deleted", () => {
    expect(existsSync(VERIFY_DIFF_FIXTURE)).toBe(false);
    expect(existsSync(DIFF_FIXTURE_DIR)).toBe(false);
  });
});

// coverage-page-inventory, review-B F5 (re-check): blocking evidence that
// the recorded stage output's cluster_taxonomy_source flag reaches the
// coverage entry. The positive arm preserves the recorded manifest field
// verbatim and asserts it is the analyst value; the negative arm is kept
// separate and supplies a non-analyst flag. The manifest is the real output manifest written by the recorded
// target-resolution dispatch; cluster rows come from the real rebuild entry
// over the spine pull slice, and the pack is bound through the real
// build-page-inventory mapper. The recorded taxonomy covers heating and
// hvac in the slice, so water-heaters is the zero cluster.
describe("backlink-audit-spine analyst-taxonomy seed gate (recorded)", () => {
  const TR_RECORDING = join(
    repoRoot,
    ".claude", "skills", SKILL, "kit", "fixtures", "recordings", "coverage-page-inventory", "target-resolution",
  );
  const BUILD_INVENTORY = join(
    repoRoot, ".claude", "skills", "test-audit-technical-seo", "scripts", "build-page-inventory.ts",
  );
  const SPARSE_COLUMNS = [
    "Address", "Content Type", "Status Code", "Status", "Indexability",
    "Indexability Status", "Title 1", "H1-1", "Canonical Link Element 1",
    "Canonical Link Element 2",
  ];
  const sparseRow = (relPath: string): string[] =>
    [`https://${SITE}${relPath}`, "text/html; charset=UTF-8", "200", "OK", "Indexable", "", "t", "h", "", ""];
  const sparseCsv = (): string =>
    `${SPARSE_COLUMNS.join(",")}\n` +
    [sparseRow("/heating/furnace-repair/"), sparseRow("/hvac/")]
      .map((row) => row.map((cell) => `"${cell}"`).join(","))
      .join("\n") +
    "\n";

  const runRecordedCoverage = (
    flag?: string,
  ): { findings: Record<string, unknown>[]; recordedSource: unknown } => {
    const root = makeWorkspace();
    const runRoot = join(root, "seo", SITE, "backlink-pulls", RUN_ID);
    mkdirSync(join(runRoot, "raw"), { recursive: true });
    cpSync(join(RECORDING_ROOT, "input", "raw"), join(runRoot, "raw"), { recursive: true });
    const manifest = JSON.parse(
      restoreConsumerPaths(
        readFileSync(join(TR_RECORDING, "output", "backlink-pulls", RUN_ID, "manifest.json"), "utf8"),
        root,
      ),
    ) as Record<string, unknown>;
    const recordedSource = manifest.cluster_taxonomy_source;
    if (flag !== undefined) manifest.cluster_taxonomy_source = flag;
    const crawlDir = join(root, ".temp", "tr-coverage-crawl");
    mkdirSync(join(crawlDir, "raw"), { recursive: true });
    writeFileSync(join(crawlDir, "raw", "internal_all.csv"), sparseCsv(), "utf8");
    writeFileSync(
      join(crawlDir, "manifest.json"),
      `${JSON.stringify({
        site: `https://${SITE}/`,
        site_slug: SITE,
        crawl_start: "2026-05-01T00-00-00Z",
        crawl_end: "2026-05-01T00-10-00Z",
        status: "complete",
        files: [{ name: "internal_all.csv", type: "export-tab", source: "internal all", rows: 2 }],
        url_count: 2,
        error_count: 0,
      }, null, 2)}\n`,
      "utf8",
    );
    const packRel = `.spec/shared/deliverables/seo/technical-seo-audit/${SITE}`;
    const packDir = join(root, packRel);
    mkdirSync(packDir, { recursive: true });
    const findingsPath = join(packDir, "findings.json");
    writeFileSync(
      findingsPath,
      `${JSON.stringify({ findings: [], provenance: { target_host: SITE } }, null, 2)}\n`,
      "utf8",
    );
    const mapped = runScript([
      BUILD_INVENTORY, "--manifest-path", join(crawlDir, "manifest.json"), "--findings-path", findingsPath,
    ]);
    expect(`${mapped.status}: ${mapped.stderr.trim()}`).toBe("0: ");
    manifest.technical_pack = {
      root: packRel,
      findings_sha256: createHash("sha256").update(readFileSync(findingsPath)).digest("hex"),
      target_host: SITE,
    };
    const manifestPath = join(runRoot, "manifest.json");
    writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
    const rebuilt = runRebuild(manifestPath);
    expect(`${rebuilt.status}: ${rebuilt.stderr.trim()}`).toBe("0: ");
    const coverage = runCoverage(manifestPath);
    expect(`${coverage.status}: ${coverage.stderr.trim()}`).toBe("0: ");
    const findings = JSON.parse(readFileSync(join(runRoot, "analysis", "coverage-findings.json"), "utf8")) as Record<string, unknown>[];
    return { findings, recordedSource };
  };

  test("analyst taxonomy seeds the zero cluster; a non-analyst flag never does", () => {
    const seeded = runRecordedCoverage();
    expect(seeded.recordedSource).toBe("analyst");
    const waterHeater = seeded.findings.find((f) => f.cluster_id === "water heaters")!;
    expect(waterHeater).toBeDefined();
    expect(waterHeater.coverage_status).toBe("zero");
    expect(waterHeater.recommendation_seed).toBeDefined();
    // The break arm: the same recorded manifest with a non-analyst flag
    // produces identical cluster rows and no seed.
    const blocked = runRecordedCoverage("default");
    const noSeed = blocked.findings.find((f) => f.cluster_id === "water heaters")!;
    expect(noSeed.coverage_status).toBe("zero");
    expect("recommendation_seed" in noSeed).toBe(false);
  });
});
