/**
 * pack-selection.test.ts
 *
 * Owner file for the technical-pack-selection leaf, tested at the real
 * script boundary: select-technical-pack.ts and init-run-manifest.ts
 * invoked as CLIs against pack folders in a temp workspace.
 *
 * The sole fixture pack is the recorded real ingest output at
 * .claude/skills/test-audit-technical-seo/kit/fixtures/recordings/
 * technical-pack-selection/output/findings.json (a claude -p run of the
 * technical writer over the committed technical-seo-crawl input, target
 * host mdconsultingny.com). Legacy, wrong-site, second-match and
 * unparseable variants are derived in temp dirs per case.
 *
 * - exactly one recorded host match selects its pack; init records the
 *   pack root and findings sha256 whatever the folder spelling.
 * - two matches refuse silently picking (multiple), zero matches report
 *   none for the absence route.
 * - verify/init refuse a pack that is missing, unparseable, wrong-site,
 *   legacy, or whose findings bytes changed after recording.
 */

import { expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";

const repoRoot = resolve(import.meta.dir, "../../../..");
const selectScript = join(repoRoot, ".claude/skills/test-audit-backlink-portfolio/scripts/select-technical-pack.ts");
const initScript = join(repoRoot, ".claude/skills/test-audit-backlink-portfolio/scripts/init-run-manifest.ts");

const recordingFindings = join(
  repoRoot,
  ".claude/skills/test-audit-technical-seo/kit/fixtures/recordings/technical-pack-selection/output/findings.json",
);
const recordedHost = "mdconsultingny.com";

interface RunResult { code: number; stdout: string; stderr: string }

function run(script: string, args: string[]): RunResult {
  const proc = Bun.spawnSync(["bun", script, ...args], {
    cwd: repoRoot,
    env: { ...process.env },
    stdout: "pipe",
    stderr: "pipe",
  });
  return { code: proc.exitCode ?? -1, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
}

function workspace(): string {
  return mkdtempSync(join(tmpdir(), "pack-selection-"));
}

/** Copy the recorded real findings.json into <packRoot>/<dir>/findings.json. */
function writePack(packRoot: string, dir: string, findings: string): string {
  const packDir = join(packRoot, dir);
  mkdirSync(packDir, { recursive: true });
  writeFileSync(join(packDir, "findings.json"), findings, "utf8");
  return packDir;
}

function recordedFindings(): string {
  return readFileSync(recordingFindings, "utf8");
}

function findingsSha256(packDir: string): string {
  return createHash("sha256").update(readFileSync(join(packDir, "findings.json"))).digest("hex");
}

/** Recorded bytes with the whole provenance object removed: the legacy pack shape. */
function legacyFindings(): string {
  const parsed = JSON.parse(recordedFindings()) as Record<string, unknown>;
  delete parsed.provenance;
  return `${JSON.stringify(parsed, null, 2)}\n`;
}

function wrongSiteFindings(host: string): string {
  const parsed = JSON.parse(recordedFindings()) as Record<string, unknown>;
  const provenance = parsed.provenance as Record<string, unknown>;
  provenance.target_host = host;
  return `${JSON.stringify(parsed, null, 2)}\n`;
}

const select = (packRoot: string, host: string): RunResult =>
  run(selectScript, ["select", "--pack-root", packRoot, "--target-host", host]);

const verify = (packDir: string, host: string, expectSha?: string): RunResult =>
  run(selectScript, [
    "verify", "--pack", packDir, "--target-host", host,
    ...(expectSha === undefined ? [] : ["--expect-sha256", expectSha]),
  ]);

const init = (root: string, extra: string[] = []): RunResult =>
  run(initScript, [
    "--root", root,
    "--site-slug", recordedHost,
    "--run-id", "2026-10-12T09-00-00Z-ab12",
    "--target-url", `https://${recordedHost}`,
    ...extra,
  ]);

const manifestPath = (root: string): string =>
  join(root, "seo", recordedHost, "backlink-pulls", "2026-10-12T09-00-00Z-ab12", "manifest.json");

// Fixture precondition: the recording the whole suite reads is the real
// ingest output carrying the declared provenance contract.
test("recorded pack carries provenance.target_host", () => {
  expect(existsSync(recordingFindings), `recording missing: ${recordingFindings}`).toBe(true);
  const parsed = JSON.parse(recordedFindings()) as Record<string, unknown>;
  const provenance = parsed.provenance as Record<string, unknown> | undefined;
  expect(provenance?.target_host).toBe(recordedHost);
});

test("select returns the sole host match with path and sha256 whatever the folder spelling", () => {
  const root = workspace();
  try {
    const packRoot = join(root, "shared", "technical-seo-audit");
    const packDir = writePack(packRoot, "arbitrary-folder-name", recordedFindings());
    const result = select(packRoot, recordedHost);
    expect(result.code, `select failed: ${result.stderr}`).toBe(0);
    const out = JSON.parse(result.stdout) as Record<string, unknown>;
    expect(out.status).toBe("selected");
    expect(out.pack_root).toBe(packDir);
    expect(out.findings_sha256).toBe(findingsSha256(packDir));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("select reports multiple matches instead of silently picking", () => {
  const root = workspace();
  try {
    const packRoot = join(root, "packs");
    writePack(packRoot, "pack-one", recordedFindings());
    writePack(packRoot, "pack-two", recordedFindings());
    const result = select(packRoot, recordedHost);
    expect(result.code, `multiple must not exit clean: ${result.stdout}`).not.toBe(0);
    const out = JSON.parse(result.stdout) as { status?: string; candidates?: string[] };
    expect(out.status).toBe("multiple");
    expect(out.candidates?.length).toBe(2);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("select reports none and names legacy/excluded packs when nothing matches", () => {
  const root = workspace();
  try {
    const packRoot = join(root, "packs");
    // Legacy pack whose folder spells the target host exactly: still no match.
    writePack(packRoot, recordedHost, legacyFindings());
    writePack(packRoot, "other-site", wrongSiteFindings("other.example"));
    writePack(packRoot, "broken", "not json");
    const result = select(packRoot, recordedHost);
    expect(result.code, `none should exit clean: ${result.stderr}`).toBe(0);
    const out = JSON.parse(result.stdout) as {
      status?: string;
      packs?: Array<{ pack_root: string; reason: string }>;
    };
    expect(out.status).toBe("none");
    const reasons = new Map((out.packs ?? []).map((pack) => [pack.pack_root.split("/").pop(), pack.reason]));
    expect(reasons.get(recordedHost)).toBe("legacy");
    expect(reasons.get("other-site")).toBe("excluded");
    expect(reasons.get("broken")).toBe("unreadable");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("select reports none before any technical audit pack has been promoted", () => {
  const root: string = workspace();
  try {
    const packRoot: string = join(root, ".spec/shared/deliverables/seo/technical-seo-audit");
    const result: RunResult = select(packRoot, recordedHost);
    expect(result.code, `none should exit clean: ${result.stderr}`).toBe(0);
    expect(JSON.parse(result.stdout)).toEqual({ status: "none", packs: [] });
    expect(existsSync(packRoot)).toBe(false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("select never matches a legacy pack by folder spelling", () => {
  const root = workspace();
  try {
    const packRoot = join(root, "packs");
    writePack(packRoot, recordedHost, legacyFindings());
    const result = select(packRoot, recordedHost);
    expect(result.code).toBe(0);
    const out = JSON.parse(result.stdout) as Record<string, unknown>;
    expect(out.status).toBe("none");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("verify accepts the recorded pack and reports its findings sha256", () => {
  const root = workspace();
  try {
    const packDir = writePack(join(root, "packs"), "pack", recordedFindings());
    const result = verify(packDir, recordedHost, findingsSha256(packDir));
    expect(result.code, `verify failed: ${result.stderr}`).toBe(0);
    const out = JSON.parse(result.stdout) as Record<string, unknown>;
    expect(out.status).toBe("verified");
    expect(out.findings_sha256).toBe(findingsSha256(packDir));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("verify refuses a missing findings.json with PACK_MISSING", () => {
  const root = workspace();
  try {
    const packDir = join(root, "packs", "empty");
    mkdirSync(packDir, { recursive: true });
    const result = verify(packDir, recordedHost);
    expect(result.code).not.toBe(0);
    expect(`${result.stdout}\n${result.stderr}`).toContain("PACK_MISSING");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("verify refuses an unparseable findings.json with PACK_UNPARSEABLE", () => {
  const root = workspace();
  try {
    const packDir = writePack(join(root, "packs"), "broken", "not json");
    const result = verify(packDir, recordedHost);
    expect(result.code).not.toBe(0);
    expect(`${result.stdout}\n${result.stderr}`).toContain("PACK_UNPARSEABLE");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("verify refuses a pack recorded for another site with PACK_WRONG_SITE", () => {
  const root = workspace();
  try {
    const packDir = writePack(join(root, "packs"), "other", wrongSiteFindings("other.example"));
    const result = verify(packDir, recordedHost);
    expect(result.code).not.toBe(0);
    expect(`${result.stdout}\n${result.stderr}`).toContain("PACK_WRONG_SITE");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("verify refuses a legacy pack with LEGACY_PACK and the stated reason", () => {
  const root = workspace();
  try {
    const packDir = writePack(join(root, "packs"), recordedHost, legacyFindings());
    const result = verify(packDir, recordedHost);
    expect(result.code).not.toBe(0);
    const out = `${result.stdout}\n${result.stderr}`;
    expect(out).toContain("LEGACY_PACK");
    expect(out).toContain("missing-provenance-target-host");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("verify refuses a pack whose findings bytes differ from the recorded sha256", () => {
  const root = workspace();
  try {
    const packDir = writePack(join(root, "packs"), "pack", recordedFindings());
    const recorded = findingsSha256(packDir);
    // Replay drift: one byte changes after the manifest was recorded.
    const parsed = JSON.parse(recordedFindings()) as Record<string, unknown>;
    parsed.tampered = true;
    writeFileSync(join(packDir, "findings.json"), `${JSON.stringify(parsed, null, 2)}\n`, "utf8");
    const result = verify(packDir, recordedHost, recorded);
    expect(result.code).not.toBe(0);
    expect(`${result.stdout}\n${result.stderr}`).toContain("PACK_CHANGED");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("init --technical-pack records pack root and findings sha256 in the manifest", () => {
  const root = workspace();
  try {
    const packDir = writePack(join(root, "packs"), "some-folder", recordedFindings());
    const result = init(root, ["--technical-pack", packDir]);
    expect(result.code, `init failed: ${result.stderr}`).toBe(0);
    const manifest = JSON.parse(readFileSync(manifestPath(root), "utf8")) as {
      technical_pack?: { root?: string; findings_sha256?: string; target_host?: string };
    };
    expect(manifest.technical_pack?.findings_sha256).toBe(findingsSha256(packDir));
    expect(manifest.technical_pack?.target_host).toBe(recordedHost);
    expect(manifest.technical_pack?.root).toBe(relative(root, packDir));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("init without --technical-pack leaves technical_pack absent (absence route)", () => {
  const root = workspace();
  try {
    const result = init(root);
    expect(result.code, `init failed: ${result.stderr}`).toBe(0);
    const manifest = JSON.parse(readFileSync(manifestPath(root), "utf8")) as Record<string, unknown>;
    expect(manifest.technical_pack).toBeUndefined();
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("init refuses a supplied pack for another site", () => {
  const root = workspace();
  try {
    const packDir = writePack(join(root, "packs"), "other", wrongSiteFindings("other.example"));
    const result = init(root, ["--technical-pack", packDir]);
    expect(result.code).not.toBe(0);
    expect(`${result.stdout}\n${result.stderr}`).toContain("PACK_WRONG_SITE");
    expect(existsSync(manifestPath(root)), "refusal must not write a manifest").toBe(false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("init refuses a supplied legacy pack", () => {
  const root = workspace();
  try {
    const packDir = writePack(join(root, "packs"), recordedHost, legacyFindings());
    const result = init(root, ["--technical-pack", packDir]);
    expect(result.code).not.toBe(0);
    expect(`${result.stdout}\n${result.stderr}`).toContain("LEGACY_PACK");
    expect(existsSync(manifestPath(root)), "refusal must not write a manifest").toBe(false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("init --resume refuses replay when the recorded pack's findings bytes changed", () => {
  const root = workspace();
  try {
    const packDir = writePack(join(root, "packs"), "pack", recordedFindings());
    const first = init(root, ["--technical-pack", packDir]);
    expect(first.code, `init failed: ${first.stderr}`).toBe(0);
    const parsed = JSON.parse(recordedFindings()) as Record<string, unknown>;
    parsed.tampered = true;
    writeFileSync(join(packDir, "findings.json"), `${JSON.stringify(parsed, null, 2)}\n`, "utf8");
    const resumed = init(root, ["--technical-pack", packDir, "--resume"]);
    expect(resumed.code).not.toBe(0);
    expect(`${resumed.stdout}\n${resumed.stderr}`).toContain("PACK_CHANGED");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

// ingest-runner criterion 4: select-technical-pack accepts the pack the new
// ingest script writes for a committed crawl bundle — provenance.target_host
// resolves, and verify records the findings sha256.
test("select and verify accept the ingest script's pack on the G2b bundle", () => {
  const root = workspace();
  try {
    const g2b = join(repoRoot, ".claude/skills/test-audit-technical-seo/kit/fixtures/modernmedicalfl-g2b-full");
    const crawl = join(root, "crawl");
    cpSync(g2b, crawl, { recursive: true });
    const packRoot = join(root, "packs");
    const packDir = join(packRoot, "scripted");
    mkdirSync(packDir, { recursive: true });
    const ingest = run(join(repoRoot, ".claude/skills/test-audit-technical-seo/scripts/ingest-spider-findings.ts"), [
      "--manifest-path", join(crawl, "manifest.json"),
      "--findings-path", join(packDir, "findings.json"),
    ]);
    expect(ingest.code, `ingest failed: ${ingest.stderr}`).toBe(0);

    const selected = select(packRoot, "modernmedicalfl.com");
    expect(selected.code, `select failed: ${selected.stderr}`).toBe(0);
    const out = JSON.parse(selected.stdout) as Record<string, unknown>;
    expect(out.status).toBe("selected");
    expect(out.pack_root).toBe(packDir);
    expect(out.findings_sha256).toBe(findingsSha256(packDir));

    const verified = verify(packDir, "modernmedicalfl.com", findingsSha256(packDir));
    expect(verified.code, `verify failed: ${verified.stderr}`).toBe(0);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("init --resume honors a recorded absence when a matching pack was promoted later", () => {
  const root = workspace();
  try {
    const first = init(root);
    expect(first.code, `init failed: ${first.stderr}`).toBe(0);
    // A technical audit promoted after this run must not reselect: the
    // recorded absence is the run's identity.
    writePack(join(root, ".spec", "shared", "deliverables", "seo", "technical-seo-audit"), recordedHost, recordedFindings());
    const resumed = init(root, ["--resume"]);
    expect(resumed.code, `resume failed: ${resumed.stderr}`).toBe(0);
    const manifest = JSON.parse(readFileSync(manifestPath(root), "utf8")) as Record<string, unknown>;
    expect(manifest.technical_pack).toBeUndefined();
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("init --resume verifies the recorded pack by itself from a different cwd", () => {
  const root = workspace();
  try {
    const packDir = writePack(join(root, ".spec", "shared", "deliverables", "seo", "technical-seo-audit"), recordedHost, recordedFindings());
    const first = init(root, ["--technical-pack", packDir]);
    expect(first.code, `init failed: ${first.stderr}`).toBe(0);
    // Resume without --technical-pack: checkResume resolves the recorded
    // root-relative path against --root and re-verifies host and sha256.
    // The setup subroutine supplies no --technical-pack on resume.
    const resumed = init(root, ["--resume"]);
    expect(resumed.code, `resume failed: ${resumed.stderr}`).toBe(0);
    const manifest = JSON.parse(readFileSync(manifestPath(root), "utf8")) as {
      technical_pack?: { root?: string };
    };
    expect(manifest.technical_pack?.root).toBe(relative(root, packDir));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
