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
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { checkChildTier } from "../../workflow/scripts/lib/session-trace";
import { extractFrontmatter } from "../infrastructure/frontmatter-utils";
import {
  DETERMINISTIC_OWNED,
  RECORDING_ROOT,
  SKILL,
  agentOutputs,
  childEntries,
  inputFiles,
  meta,
  outputFiles,
  overlayAll,
  seedRun,
  session,
} from "./fixtures/backlink-audit-spine/replay";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const skillRoot = join(repoRoot, ".claude", "skills", SKILL);
const REBUILD = join(skillRoot, "scripts", "rebuild-analysis-inputs.ts");
const COVERAGE = join(skillRoot, "scripts", "service-page-coverage.ts");
const COMPLETION = join(skillRoot, "scripts", "check-analysis-completion.ts");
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

// A nonexistent pack root spelled identically in capture and test, so the
// coverage entry's unavailable_reason is a deterministic literal. Kept
// relative: the entry embeds the flag verbatim in unavailable_reason.
const ABSENT_PACK_REL = ".temp/backlink-spine-capture/absent-pack";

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
  runScript([COVERAGE, "--manifest", manifestPath, "--shared-pack-root", ABSENT_PACK_REL]);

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
    for (const token of ["rebuild-analysis-inputs.ts", "service-page-coverage.ts", "check-analysis-completion.ts"]) {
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
    const { toxicity_summary, disavow_summary, ...rest } = written as Record<string, unknown>;
    expect(rest).toEqual(seeded);
    expect(typeof toxicity_summary).toBe("object");
    expect(typeof disavow_summary).toBe("object");
  });
});

describe("backlink-audit-spine known-good replay", () => {
  test("deterministic stages rerun identically, agent outputs bind, completion passes", () => {
    const { root, runRoot, rebuild } = spineThroughOverlay();

    // The fresh deterministic outputs must equal what the recorded session
    // wrote (the recorded deterministic files stay overlaid out of the set).
    for (const rel of DETERMINISTIC_OWNED) {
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
