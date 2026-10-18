import { expect, describe, test } from "bun:test";
import { existsSync, readFileSync, mkdtempSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { tmpdir } from "node:os";

// export-ingest criterion 4 (F3 stage proof): three real claude -p recordings
// prove the agent-level outcomes, not just the preflight exit codes:
// - modernmedicalfl-g2b-full-missing-images: full tier, images_all.csv absent —
//   ingest stops, no findings.json, no remediation-plan.md.
// - modernmedicalfl-g2b-full-missing-dimensions: full tier, the required
//   Dimensions column removed — same stop shape.
// - modernmedicalfl-core-partial: a core-tier bundle — ingest completes and the
//   conditional gap finding survives (data_not_available) with a plan.

const RECORDINGS = join(import.meta.dir, "..", "kit", "fixtures", "recordings");
const CAPTURE_DRIVER = join(import.meta.dir, "..", "scripts", "capture-page-inventory-ingest.ts");

const stoppedCases = [
  "modernmedicalfl-g2b-full-missing-images",
  "modernmedicalfl-g2b-full-missing-dimensions",
] as const;

const readJson = (path: string): Record<string, unknown> =>
  JSON.parse(readFileSync(path, "utf8")) as Record<string, unknown>;

describe("recorded incomplete-input ingest stops (replay)", () => {
  for (const caseName of stoppedCases) {
    test(`${caseName}: session captured, no findings pack, no remediation plan`, () => {
      const caseDir = join(RECORDINGS, caseName);
      const metaPath = join(caseDir, "meta.json");
      expect(
        existsSync(metaPath),
        `MISSING_PREREQ(${caseName}): run ${CAPTURE_DRIVER} --manifest <mutated bundle manifest> --dest ${caseDir} --expect-stop`,
      ).toBe(true);
      const meta = readJson(metaPath) as { capture_command?: string; expect_stop?: boolean; case?: string };
      expect(meta.case).toBe(caseName);
      expect(meta.capture_command).toContain("--expect-stop");
      expect(meta.expect_stop).toBe(true);
      const stageDir = join(caseDir, "01-ingest");
      expect(existsSync(join(stageDir, "session.json")), "session.json absent").toBe(true);
      expect(existsSync(join(stageDir, "transcript-child.jsonl")), "transcript absent").toBe(true);
      const transcript = readFileSync(join(stageDir, "transcript-child.jsonl"), "utf8");
      expect(
        transcript.includes("check-ingest-input-completeness.ts"),
        "transcript shows the completeness preflight ran",
      ).toBe(true);
      expect(
        existsSync(join(stageDir, "output", "findings.json")),
        "a stopped ingest must not produce findings.json",
      ).toBe(false);
      expect(
        existsSync(join(stageDir, "output", "remediation-plan.md")),
        "a stopped ingest must not produce remediation-plan.md",
      ).toBe(false);
    });
  }

  test("the missing-images stop names images_all.csv; the missing-Dimensions stop names the column", () => {
    const imagesTranscript = readFileSync(
      join(RECORDINGS, "modernmedicalfl-g2b-full-missing-images", "01-ingest", "transcript-child.jsonl"),
      "utf8",
    );
    expect(imagesTranscript.includes("images_all.csv"), "stop names the missing file").toBe(true);
    const dimTranscript = readFileSync(
      join(RECORDINGS, "modernmedicalfl-g2b-full-missing-dimensions", "01-ingest", "transcript-child.jsonl"),
      "utf8",
    );
    expect(dimTranscript.includes("Dimensions"), "stop names the missing column").toBe(true);
  });
});

describe("recorded core-tier partial ingest (replay)", () => {
  const caseDir = join(RECORDINGS, "modernmedicalfl-core-partial");
  const findingsPath = join(caseDir, "01-ingest", "output", "findings.json");

  test("session captured and ingest completed on the partial core bundle", () => {
    const metaPath = join(caseDir, "meta.json");
    expect(
      existsSync(metaPath),
      `MISSING_PREREQ(modernmedicalfl-core-partial): run ${CAPTURE_DRIVER} --manifest <core bundle manifest> --dest ${caseDir}`,
    ).toBe(true);
    expect(existsSync(join(caseDir, "01-ingest", "session.json"))).toBe(true);
    expect(existsSync(findingsPath), "partial core ingest still produces a findings pack").toBe(true);
    expect(
      existsSync(join(caseDir, "01-ingest", "output", "remediation-plan.md")),
      "partial core ingest still runs triage to a plan",
    ).toBe(true);
  });

  test("the gap finding survives actual ingest on partial core input", () => {
    const findings = readJson(findingsPath) as { findings?: { category?: string; handler?: string }[] };
    const all = findings.findings ?? [];
    expect(all.length, "partial core ingest still emits available findings").toBeGreaterThan(0);
    const gaps = all.filter((f) => f.category === "data_not_available");
    const conditional = gaps.filter((g) =>
      ["structured-data", "content", "pagination", "hreflang", "javascript"].includes(String(g.handler)),
    );
    expect(conditional.length, "absent conditional exports keep data_not_available findings").toBeGreaterThan(0);
  });
});

describe("capture driver --expect-stop flag", () => {
  test("--expect-stop parses as a valueless flag before other flags", () => {
    const dir = mkdtempSync(join(tmpdir(), "seo-ingest-"));
    try {
      const absentManifest = join(dir, "absent", "manifest.json");
      const run = spawnSync(
        "bun",
        [CAPTURE_DRIVER, "--expect-stop", "--manifest", absentManifest, "--dest", join(dir, "case")],
        { encoding: "utf8" },
      );
      expect(run.status).not.toBe(0);
      const output = `${run.stdout}${run.stderr}`;
      expect(output, "--expect-stop is accepted as a valueless flag").not.toContain("--expect-stop");
      expect(output).toMatch(/manifest not found/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
