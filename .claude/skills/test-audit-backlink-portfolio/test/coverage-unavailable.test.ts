import { afterEach, describe, expect, test } from "bun:test";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// Criterion proof: the coverage entry is the real boundary. Workspaces are the
// pull-slice fixture copied into mkdtemp, extended with the rebuild entry's
// real outputs and the recorded no-inventory technical pack.
const skillRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const pullSlice = join(skillRoot, "kit", "fixtures", "pull-slice");
const noInventoryPack = join(skillRoot, "kit", "fixtures", "coverage", "no-inventory-pack", "findings.json");
const rebuildEntry = join(skillRoot, "scripts", "rebuild-analysis-inputs.ts");
const coverageEntry = join(skillRoot, "scripts", "service-page-coverage.ts");
const recordings = join(skillRoot, "kit", "fixtures", "recordings", "coverage-unavailable-guard");
const noNetworkPreload = join(dirname(fileURLToPath(import.meta.url)), "_helpers", "no-network.ts");

const tempRoots: string[] = [];

const SITE = "fixture-heating.test";
const RUN = "2026-10-13T00-00-00Z";
const SKILL = "test-audit-backlink-portfolio";

afterEach(() => {
  while (tempRoots.length > 0) rmSync(tempRoots.pop()!, { recursive: true, force: true });
});

interface SpawnResult {
  status: number;
  stdout: string;
  stderr: string;
}

const spawn = (args: string[], cwd?: string): SpawnResult => {
  const result = Bun.spawnSync(args, { cwd, stdout: "pipe", stderr: "pipe" });
  return { status: result.exitCode, stdout: result.stdout.toString(), stderr: result.stderr.toString() };
};

// A run folder shaped like production: pull-slice inputs, then the real
// rebuild entry writes cluster.csv beside manifest.json. Returns paths.
const makeRun = (): { runRoot: string; manifestPath: string } => {
  const root = mkdtempSync(join(tmpdir(), "coverage-guard-"));
  tempRoots.push(root);
  const runRoot = join(root, "seo", SITE, "backlink-pulls", RUN);
  mkdirSync(runRoot, { recursive: true });
  cpSync(join(pullSlice, "raw"), join(runRoot, "raw"), { recursive: true });
  cpSync(join(pullSlice, "manifest.json"), join(runRoot, "manifest.json"));
  const manifestPath = join(runRoot, "manifest.json");
  const rebuilt = spawn(["bun", rebuildEntry, "--manifest", manifestPath]);
  expect(rebuilt.status).toBe(0);
  return { runRoot, manifestPath };
};

const clusterCsv = (runRoot: string): Array<Record<string, string>> => {
  const [header, ...rows] = readFileSync(join(runRoot, "cluster.csv"), "utf8").trim().split("\n");
  const cols = header.split(",");
  return rows.map((row) => Object.fromEntries(row.split(",").map((cell, i) => [cols[i], cell])));
};

const readFindings = (runRoot: string): Array<Record<string, unknown>> => {
  const parsed = JSON.parse(readFileSync(join(runRoot, "analysis", "coverage-findings.json"), "utf8"));
  return Array.isArray(parsed) ? parsed : (parsed.coverage_findings ?? parsed);
};

describe("service-page-coverage entry", () => {
  test("refuses without --manifest and when cluster.csv is absent", () => {
    const missing = spawn(["bun", coverageEntry]);
    expect(missing.status).not.toBe(0);

    const root = mkdtempSync(join(tmpdir(), "coverage-guard-"));
    tempRoots.push(root);
    const runRoot = join(root, "seo", SITE, "backlink-pulls", RUN);
    mkdirSync(runRoot, { recursive: true });
    cpSync(join(pullSlice, "manifest.json"), join(runRoot, "manifest.json"));
    const noCsv = spawn(["bun", coverageEntry, "--manifest", join(runRoot, "manifest.json")]);
    expect(noCsv.status).not.toBe(0);
    expect(noCsv.stderr).toContain("cluster.csv");
  });

  // A supplied pack is verified before it is read: the fixture pack carries
  // no provenance.target_host, so it is refused LEGACY_PACK like any legacy
  // pack. The verify refusal ends sourcing, it does not end the run.
  test("a legacy supplied pack is refused and reported unavailable", () => {
    const { runRoot, manifestPath } = makeRun();
    const packDir = join(dirname(manifestPath), "pack");
    mkdirSync(packDir, { recursive: true });
    cpSync(noInventoryPack, join(packDir, "findings.json"));

    const result = spawn(["bun", coverageEntry, "--manifest", manifestPath, "--shared-pack-root", packDir]);
    expect(result.status).toBe(0);
    for (const finding of readFindings(runRoot)) {
      expect(finding.coverage_status).toBe("unavailable");
      expect(`${finding.unavailable_reason}`).toContain("shared-pack-refused:LEGACY_PACK");
    }
  });

  // Declared-provenance copy of the same fixture: provenance.target_host set
  // to the manifest's normalized target host so verifyPack accepts it, then
  // the inventory probe still reports unavailable.
  const provenancePack = (dir: string): string => {
    mkdirSync(dir, { recursive: true });
    const findings = JSON.parse(readFileSync(noInventoryPack, "utf8")) as Record<string, unknown>;
    findings.provenance = { target_host: "fixture-heating.test" };
    writeFileSync(join(dir, "findings.json"), `${JSON.stringify(findings)}\n`, "utf8");
    return dir;
  };

  test("every cluster is unavailable with reason and no seed or severity on the no-inventory pack", () => {
    const { runRoot, manifestPath } = makeRun();
    const packDir = provenancePack(join(dirname(manifestPath), "pack"));

    const result = spawn(["bun", coverageEntry, "--manifest", manifestPath, "--shared-pack-root", packDir]);
    expect(result.status).toBe(0);

    const findings = readFindings(runRoot);
    const clusters = clusterCsv(runRoot);
    expect(findings.length).toBe(clusters.length);
    for (const row of clusters) {
      const finding = findings.find((f) => f.cluster_signature === row.cluster_signature);
      expect(finding).toBeDefined();
      expect(finding!.cluster_id).toBe(row.normalized_label);
      expect(finding!.cluster_anchor_count).toBe(Number(row.link_count));
      expect(finding!.coverage_status).toBe("unavailable");
      expect(finding!.source_used).toBe("unavailable");
      expect(finding!.service_page_count).toBe(0);
      expect(finding!.service_page_urls).toEqual([]);
      expect(typeof finding!.unavailable_reason).toBe("string");
      expect(`${finding!.unavailable_reason}`).toContain("page_inventory");
      expect("severity" in finding!).toBe(false);
      expect("recommendation_seed" in finding!).toBe(false);
    }
  });

  test("missing pack findings is refused PACK_MISSING and reported unavailable", () => {
    const { runRoot, manifestPath } = makeRun();
    const absentDir = join(runRoot, "no-such-pack");
    const result = spawn(["bun", coverageEntry, "--manifest", manifestPath, "--shared-pack-root", absentDir]);
    expect(result.status).toBe(0);
    for (const finding of readFindings(runRoot)) {
      expect(finding.coverage_status).toBe("unavailable");
      expect(`${finding.unavailable_reason}`).toContain("shared-pack-refused:PACK_MISSING");
    }
  });

  test("a recorded binding is re-verified on read and drift is refused PACK_CHANGED", () => {
    const { runRoot, manifestPath } = makeRun();
    const packDir = provenancePack(join(dirname(dirname(dirname(dirname(runRoot)))), ".spec", "packs", "audited"));
    const findings = JSON.parse(readFileSync(manifestPath, "utf8")) as Record<string, unknown>;
    const { createHash } = require("node:crypto") as typeof import("node:crypto");
    findings.technical_pack = {
      root: ".spec/packs/audited",
      findings_sha256: createHash("sha256").update(readFileSync(join(packDir, "findings.json"))).digest("hex"),
      target_host: "fixture-heating.test",
    };
    writeFileSync(manifestPath, `${JSON.stringify(findings, null, 2)}\n`, "utf8");

    const result = spawn(["bun", coverageEntry, "--manifest", manifestPath]);
    expect(result.status).toBe(0);
    for (const finding of readFindings(runRoot)) {
      expect(`${finding.unavailable_reason}`).toContain("page_inventory");
    }

    // Deliberate break: replay drift — the recorded pack bytes change after
    // binding. The second read must refuse the recorded sha.
    const mutated = JSON.parse(readFileSync(join(packDir, "findings.json"), "utf8")) as Record<string, unknown>;
    mutated.__drift = true;
    writeFileSync(join(packDir, "findings.json"), `${JSON.stringify(mutated)}\n`, "utf8");
    const drifted = spawn(["bun", coverageEntry, "--manifest", manifestPath]);
    expect(drifted.status).toBe(0);
    for (const finding of readFindings(runRoot)) {
      expect(`${finding.unavailable_reason}`).toContain("shared-pack-refused:PACK_CHANGED");
    }
  });

  test("a --shared-pack-root that differs from the recorded binding refuses PACK_MISMATCH", () => {
    const { runRoot, manifestPath } = makeRun();
    const packDir = provenancePack(join(dirname(dirname(dirname(dirname(runRoot)))), ".spec", "packs", "audited"));
    const findings = JSON.parse(readFileSync(manifestPath, "utf8")) as Record<string, unknown>;
    const { createHash } = require("node:crypto") as typeof import("node:crypto");
    findings.technical_pack = {
      root: ".spec/packs/audited",
      findings_sha256: createHash("sha256").update(readFileSync(join(packDir, "findings.json"))).digest("hex"),
      target_host: "fixture-heating.test",
    };
    writeFileSync(manifestPath, `${JSON.stringify(findings, null, 2)}\n`, "utf8");
    const result = spawn(["bun", coverageEntry, "--manifest", manifestPath, "--shared-pack-root", join(runRoot, "elsewhere")]);
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain("PACK_MISMATCH");
  });

  test("makes no network request and reads no sitemap", () => {
    const { runRoot, manifestPath } = makeRun();
    const packDir = provenancePack(join(runRoot, "pack-with-sitemap"));
    // A sitemap file inside the pack must be ignored; a fetch to the target
    // must be impossible (preload replaces fetch/net/dgram with throwing stubs).
    writeFileSync(join(packDir, "sitemap.xml"), "<urlset xmlns='http://www.sitemaps.org/schemas/sitemap/0.9'></urlset>\n");

    const result = spawn(
      ["bun", "--preload", noNetworkPreload, coverageEntry, "--manifest", manifestPath, "--shared-pack-root", packDir],
    );
    expect(result.status).toBe(0);
    for (const finding of readFindings(runRoot)) {
      expect(finding.coverage_status).toBe("unavailable");
      expect(finding.service_page_urls).toEqual([]);
    }
  });
});

// Standing-design replay: changed stage docs carry one real claude -p capture
// each; the replay asserts the recorded evidence, never hand-patched bytes.
const RECORDED_STAGES: Array<{
  name: string;
  route: string;
  tokens: string[];
  outputs: string[];
}> = [
  { name: "service-page-coverage", route: "service-page-coverage", tokens: ["service-page-coverage.ts"], outputs: ["analysis/coverage-findings.json"] },
  { name: "diff-vs-prior-run", route: "diff-vs-prior-run", tokens: ["unavailable"], outputs: ["analysis/diff.json"] },
  { name: "render-team-report", route: "render-team-report", tokens: ["report-team.md"], outputs: ["report-team.md"] },
  { name: "render-client-report", route: "render-client-report", tokens: ["report-client.md"], outputs: ["report-client.md"] },
  { name: "whole-skill-analysis", route: "analysis", tokens: ["service-page-coverage.ts"], outputs: ["analysis/coverage-findings.json"] },
];

const SEED_PHRASES = [
  "add-service-page-small-cluster",
  "add-service-page-medium-cluster",
  "add-service-page-large-cluster",
  "expand-thin-coverage-small-cluster",
  "expand-thin-coverage-medium-cluster",
  "expand-thin-coverage-large-cluster",
];

describe("coverage-unavailable-guard recordings", () => {
  for (const stage of RECORDED_STAGES) {
    test(`recorded ${stage.name} stage carries dispatch evidence and unavailable output`, () => {
      const rec = join(recordings, stage.name);
      for (const rel of ["session.json", "transcript-child.jsonl", "handoff.json", "meta.json"]) {
        expect(existsSync(join(rec, rel)), `${stage.name}/${rel} missing`).toBe(true);
      }
      const session = JSON.parse(readFileSync(join(rec, "session.json"), "utf8")) as {
        dispatches: Array<{ skill: string }>;
      };
      expect(session.dispatches.length).toBe(1);
      expect(session.dispatches[0].skill).toBe(SKILL);
      const handoff = JSON.parse(readFileSync(join(rec, "handoff.json"), "utf8")) as { route: string };
      expect(handoff.route).toBe(stage.route);
      const transcript = readFileSync(join(rec, "transcript-child.jsonl"), "utf8");
      for (const token of stage.tokens) expect(transcript).toContain(token);
      for (const rel of stage.outputs) {
        expect(existsSync(join(rec, "output", rel)), `${stage.name}/output/${rel} missing`).toBe(true);
      }
    });
  }

  test("recorded coverage output carries unavailable rows with reasons", () => {
    const text = readFileSync(join(recordings, "service-page-coverage", "output", "analysis", "coverage-findings.json"), "utf8");
    const findings = JSON.parse(text) as Array<Record<string, unknown>>;
    expect(findings.length).toBeGreaterThan(0);
    for (const finding of findings) {
      expect(finding.coverage_status).toBe("unavailable");
      expect(typeof finding.unavailable_reason).toBe("string");
      expect("severity" in finding).toBe(false);
      expect("recommendation_seed" in finding).toBe(false);
    }
  });

  test("recorded diff reports unavailable states, never as changes", () => {
    const diff = JSON.parse(readFileSync(join(recordings, "diff-vs-prior-run", "output", "analysis", "diff.json"), "utf8")) as {
      service_page_coverage: Record<string, { current_state: string; prior_state: string; changed: boolean }>;
    };
    const entries = Object.entries(diff.service_page_coverage);
    expect(entries.length).toBeGreaterThan(0);
    expect(entries.some(([, v]) => v.current_state === "unavailable" || v.prior_state === "unavailable")).toBe(true);
    for (const [, v] of entries) {
      if (v.current_state === "unavailable" || v.prior_state === "unavailable") expect(v.changed).toBe(false);
    }
  });

  for (const report of ["report-team.md", "report-client.md"]) {
    test(`recorded ${report} shows each unavailable cluster with its reason and no build advice`, () => {
      const stage = report === "report-team.md" ? "render-team-report" : "render-client-report";
      const text = readFileSync(join(recordings, stage, "output", report), "utf8");
      expect(text).toMatch(/unavailable/i);
      expect(text).toContain("page_inventory");
      const coverage = JSON.parse(
        readFileSync(join(recordings, stage, "input", "analysis", "coverage-findings.json"), "utf8"),
      ) as Array<Record<string, unknown>>;
      for (const finding of coverage) {
        expect(text).toContain(`${finding.cluster_id}`);
        expect(text).toContain(`${finding.unavailable_reason}`);
      }
      for (const seed of SEED_PHRASES) expect(text).not.toContain(seed);
    });
  }

  test("recorded integrated reports show each unavailable cluster with its reason", () => {
    const coverage = JSON.parse(
      readFileSync(join(recordings, "whole-skill-analysis", "output", "analysis", "coverage-findings.json"), "utf8"),
    ) as Array<Record<string, unknown>>;
    expect(coverage.length).toBeGreaterThan(0);
    for (const report of ["report-team.md", "report-client.md"]) {
      const text = readFileSync(join(recordings, "whole-skill-analysis", "output", report), "utf8");
      for (const finding of coverage) {
        expect(text).toContain(`${finding.cluster_id}`);
        expect(text).toContain(`${finding.unavailable_reason}`);
      }
    }
  });
});

// prior-disavow-lookup criterion 3: one real claude -p recording of route
// review proves the upload-confirmation stage calls record-prior-upload.ts
// and lands status: uploaded at the fixed per-site place.
describe("prior-disavow-lookup recordings", () => {
  const reviewRecording = join(recordings, "..", "prior-disavow-lookup", "review-upload-confirm");

  test("recorded review stage carries dispatch evidence and the upload record", () => {
    for (const rel of ["session.json", "transcript-child.jsonl", "handoff.json", "meta.json"]) {
      expect(existsSync(join(reviewRecording, rel)), `review-upload-confirm/${rel} missing`).toBe(true);
    }
    const session = JSON.parse(readFileSync(join(reviewRecording, "session.json"), "utf8")) as {
      dispatches: Array<{ skill: string }>;
    };
    expect(session.dispatches.length).toBe(1);
    expect(session.dispatches[0].skill).toBe(SKILL);
    const handoff = JSON.parse(readFileSync(join(reviewRecording, "handoff.json"), "utf8")) as { route: string };
    expect(handoff.route).toBe("review");
    const transcript = readFileSync(join(reviewRecording, "transcript-child.jsonl"), "utf8");
    expect(transcript).toContain("record-prior-upload.ts");
    const meta = readFileSync(join(reviewRecording, "prior-place", "prior.yaml"), "utf8");
    expect(meta).toContain("status: uploaded");
    const prior = readFileSync(join(reviewRecording, "prior-place", "prior.txt"), "utf8");
    expect(prior).toContain("domain:");
  });

  // prior-disavow-lookup F2 (criterion 3's negative half): a recorded review
  // session with no upload confirmation must leave the seeded prior place
  // byte-identical; the transcript never reaches record-prior-upload.ts.
  test("review without upload confirmation leaves the fixed place unchanged", () => {
    const declined = join(recordings, "..", "prior-disavow-lookup", "review-upload-declined");
    for (const rel of ["session.json", "transcript-child.jsonl", "handoff.json", "meta.json"]) {
      expect(existsSync(join(declined, rel)), `review-upload-declined/${rel} missing`).toBe(true);
    }
    const handoff = JSON.parse(readFileSync(join(declined, "handoff.json"), "utf8")) as {
      route: string;
      inputs: Record<string, unknown>;
    };
    expect(handoff.route).toBe("review");
    expect(handoff.inputs.disavow_upload_confirmed).toBe(false);
    // Zero EXECUTIONS of the record script: injected docs name it and a
    // declining child may narrate the skip, so only Bash tool_use commands
    // executing it count.
    const executions = readFileSync(join(declined, "transcript-child.jsonl"), "utf8")
      .split("\n")
      .filter((line) => line.trim() !== "")
      .map((line) => JSON.parse(line) as { message?: { content?: Array<{ type?: string; name?: string; input?: { command?: string } }> } })
      .flatMap((entry) => entry.message?.content ?? [])
      .filter((block) => block.type === "tool_use" && block.name === "Bash")
      .filter((block) => (block.input?.command ?? "").includes("record-prior-upload.ts"));
    expect(executions.length).toBe(0);
    for (const name of ["prior.txt", "prior.yaml"]) {
      const before = readFileSync(join(declined, "prior-place-input", name));
      const after = readFileSync(join(declined, "prior-place", name));
      expect(after.equals(before), `prior-place/${name} changed without confirmation`).toBe(true);
    }
    const seededYaml = readFileSync(join(declined, "prior-place-input", "prior.yaml"), "utf8");
    expect(seededYaml).toContain("status: draft-not-submitted");
  });
});
