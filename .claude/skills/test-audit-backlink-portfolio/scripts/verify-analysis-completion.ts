import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

// Drives scripts/check-analysis-completion.ts over run folders seeded from the
// recorded validator session under kit/fixtures/recordings/pass-two-review-notes/.
// Clean case replays the recorded notes and source-citation results with no
// pass-1 file in the run root; each failure case mutates one artifact and
// asserts the failing path is named on stderr.

const scriptDir = dirname(fileURLToPath(import.meta.url));
const skillRoot = dirname(scriptDir);
const checker = join(scriptDir, "check-analysis-completion.ts");
const seedDir = join(skillRoot, "kit", "fixtures", "recordings", "pass-two-review-notes", "run-artifacts");
const reportSourceDir = join(skillRoot, "kit", "fixtures", "validation", "anti-ai-smell", "01-clean-both-reports");

const runArtifacts = [
  "report-team.md",
  "report-client.md",
  "pass-2-note-team.md",
  "pass-2-note-client.md",
  "analysis/source-citation-team.json",
  "analysis/source-citation-client.json",
];

let failures = 0;
const fail = (message: string): void => {
  failures += 1;
  process.stderr.write(`FAIL: ${message}\n`);
};

const runChecker = (runRoot: string): { status: number; output: string } => {
  const result = spawnSync("bun", [checker, "--run-root", runRoot], { encoding: "utf8" });
  const output = `${result.stdout ?? ""}${result.stderr ?? ""}`;
  if (result.error) return { status: -1, output: `${output}${String(result.error)}` };
  return { status: result.status ?? -1, output };
};

const buildRun = (mutate: (runRoot: string) => void): string => {
  const runRoot = mkdtempSync(join(tmpdir(), "analysis-completion-"));
  for (const rel of ["report-team.md", "report-client.md"]) {
    copyFileSync(join(reportSourceDir, rel), join(runRoot, rel));
  }
  for (const rel of runArtifacts.slice(2)) {
    const dest = join(runRoot, rel);
    mkdirSync(dirname(dest), { recursive: true });
    copyFileSync(join(seedDir, rel), dest);
  }
  // The recorded validator session predates the sourcing_calls contract;
  // stamp a valid record onto the replayed results without editing captures.
  const sourcingCall = {
    claim: "percentage-range claim in report",
    call: "supported",
    reason: "resolver-backed citation present",
    evidence: "[ahrefs-anchor-study-2020-04-03] resolves",
  };
  for (const side of ["team", "client"]) {
    const target = join(runRoot, "analysis", `source-citation-${side}.json`);
    const data = JSON.parse(readFileSync(target, "utf8")) as Record<string, unknown>;
    data.sourcing_calls = [sourcingCall];
    writeFileSync(target, `${JSON.stringify(data, null, 2)}\n`);
  }
  mutate(runRoot);
  return runRoot;
};

const requireSeed = (): boolean => {
  const missing = runArtifacts.slice(2).filter((rel) => !existsSync(join(seedDir, rel)));
  for (const rel of missing) fail(`missing recording seed: ${join(seedDir, rel)}`);
  return missing.length === 0;
};

const expectPass = (): void => {
  const runRoot = buildRun(() => {});
  const { status, output } = runChecker(runRoot);
  if (status !== 0) fail(`clean run: expected exit 0, got ${status}: ${output.trim()}`);
  rmSync(runRoot, { recursive: true, force: true });
};

const expectFailNaming = (name: string, namedPath: string, mutate: (runRoot: string) => void): void => {
  const runRoot = buildRun(mutate);
  const { status, output } = runChecker(runRoot);
  if (status === 0) fail(`${name}: expected nonzero exit`);
  if (!output.includes(namedPath)) fail(`${name}: output does not name ${namedPath}: ${output.trim()}`);
  rmSync(runRoot, { recursive: true, force: true });
};

type ValidationFinding = {
  target_report: string;
  line: number;
  case: string;
  matched_text: string;
  detail: Record<string, string>;
  rule_id?: string;
};

const expectFindingDetails = (): void => {
  const cases: readonly { stem: string; fixture: string }[] = [
    { stem: "source-citation", fixture: "source-citation-check/02-team-citation-miss" },
  ];
  for (const { stem, fixture } of cases) {
    const { failures: findings } = JSON.parse(
      readFileSync(join(skillRoot, "kit", "fixtures", "validation", fixture, "expected.json"), "utf8"),
    ) as { failures: ValidationFinding[] };
    const runRoot: string = buildRun((root: string): void => {
      const target: string = join(root, "analysis", `${stem}-team.json`);
      const result = JSON.parse(readFileSync(target, "utf8")) as {
        report: string; status: string; findings: ValidationFinding[]; report_sha256: string;
      };
      writeFileSync(target, `${JSON.stringify({ ...result, status: "fail", findings })}\n`);
    });
    const { status, output } = runChecker(runRoot);
    if (status !== 1) fail(`${stem} finding: expected exit 1, got ${status}`);
    for (const finding of findings) {
      const values: string[] = [finding.target_report, String(finding.line), finding.case, finding.matched_text, ...Object.values(finding.detail)];
      if (finding.rule_id !== undefined) values.push(finding.rule_id);
      for (const value of values) {
        if (!output.includes(value)) fail(`${stem} finding: output omits ${value}: ${output.trim()}`);
      }
    }
    rmSync(runRoot, { recursive: true, force: true });
  }
};

const checkRetiredArtifacts = (): void => {
  const stability = join(skillRoot, "kit", "fixtures", "validation", "anti-ai-smell", "pass-2-stability.json");
  if (existsSync(stability)) fail(`HALT-mode stability artifact remains: ${stability}`);
};

const main = (): void => {
  checkRetiredArtifacts();
  if (!requireSeed()) {
    process.stderr.write(`${failures} failure(s)\n`);
    process.exit(1);
  }
  expectPass();
  expectFindingDetails();
  expectFailNaming("fail status", "analysis/source-citation-team.json", (root) => {
    const target = join(root, "analysis/source-citation-team.json");
    const data = JSON.parse(readFileSync(target, "utf8")) as Record<string, unknown>;
    data.status = "fail";
    writeFileSync(target, `${JSON.stringify(data, null, 2)}\n`);
  });
  expectFailNaming("non-empty findings", "analysis/source-citation-client.json", (root) => {
    const target = join(root, "analysis/source-citation-client.json");
    const data = JSON.parse(readFileSync(target, "utf8")) as Record<string, unknown>;
    data.findings = [{ case: "MISSING_KEY", matched_text: "[no-such-key]", line: 4, target_report: "report-client.md" }];
    writeFileSync(target, `${JSON.stringify(data, null, 2)}\n`);
  });
  expectFailNaming("missing note", "pass-2-note-team.md", (root) => {
    rmSync(join(root, "pass-2-note-team.md"));
  });
  expectFailNaming("empty note", "pass-2-note-client.md", (root) => {
    writeFileSync(join(root, "pass-2-note-client.md"), "");
  });
  expectFailNaming("missing result", "analysis/source-citation-team.json", (root) => {
    rmSync(join(root, "analysis/source-citation-team.json"));
  });
  expectFailNaming("empty result", "analysis/source-citation-client.json", (root) => {
    writeFileSync(join(root, "analysis/source-citation-client.json"), "");
  });
  expectFailNaming("malformed result", "analysis/source-citation-client.json", (root) => {
    writeFileSync(join(root, "analysis/source-citation-client.json"), "{not json\n");
  });
  expectFailNaming("missing sourcing_calls", "analysis/source-citation-team.json", (root) => {
    const target = join(root, "analysis/source-citation-team.json");
    const data = JSON.parse(readFileSync(target, "utf8")) as Record<string, unknown>;
    delete data.sourcing_calls;
    writeFileSync(target, `${JSON.stringify(data, null, 2)}\n`);
  });
  expectFailNaming("sourcing_calls not an array", "analysis/source-citation-client.json", (root) => {
    const target = join(root, "analysis/source-citation-client.json");
    const data = JSON.parse(readFileSync(target, "utf8")) as Record<string, unknown>;
    data.sourcing_calls = {};
    writeFileSync(target, `${JSON.stringify(data, null, 2)}\n`);
  });
  expectFailNaming("sourcing_calls invalid call state", "analysis/source-citation-team.json", (root) => {
    const target = join(root, "analysis/source-citation-team.json");
    const data = JSON.parse(readFileSync(target, "utf8")) as { sourcing_calls: Record<string, unknown>[] } & Record<string, unknown>;
    data.sourcing_calls[0].call = "maybe";
    writeFileSync(target, `${JSON.stringify(data, null, 2)}\n`);
  });
  expectFailNaming("sourcing_calls blank reason", "analysis/source-citation-client.json", (root) => {
    const target = join(root, "analysis/source-citation-client.json");
    const data = JSON.parse(readFileSync(target, "utf8")) as { sourcing_calls: Record<string, unknown>[] } & Record<string, unknown>;
    data.sourcing_calls[0].reason = "  ";
    writeFileSync(target, `${JSON.stringify(data, null, 2)}\n`);
  });
  expectFailNaming("result sha mismatch", "analysis/source-citation-client.json", (root) => {
    const target = join(root, "analysis/source-citation-client.json");
    const data = JSON.parse(readFileSync(target, "utf8")) as Record<string, unknown>;
    data.report_sha256 = "0".repeat(64);
    writeFileSync(target, `${JSON.stringify(data, null, 2)}\n`);
  });
  expectFailNaming("note sha mismatch", "pass-2-note-team.md", (root) => {
    const target = join(root, "pass-2-note-team.md");
    const text = readFileSync(target, "utf8").replace(/report_sha256: [0-9a-f]{64}/, `report_sha256: ${"1".repeat(64)}`);
    if (!text.includes("1".repeat(64))) {
      writeFileSync(target, `${text}\nreport_sha256: ${"1".repeat(64)}\n`);
    } else {
      writeFileSync(target, text);
    }
  });
  expectFailNaming("report changed after binding", "report-team.md", (root) => {
    writeFileSync(join(root, "report-team.md"), `${readFileSync(join(root, "report-team.md"), "utf8")}\nEdited after review.\n`);
  });
  if (failures > 0) {
    process.stderr.write(`${failures} failure(s)\n`);
    process.exit(1);
  }
  process.stdout.write("analysis completion verification passed\n");
};

main();
