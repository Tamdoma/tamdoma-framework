/**
 * init-run-manifest.test.ts
 *
 * Owner file for the backlink-run-identity leaf criterion 5, tested at the
 * script's real boundary: CLI invocation in a temp workspace.
 * - manifest initialization creates the run folder, raw/ and the skeleton
 *   manifest bound to the supplied identity.
 * - against a run folder that already holds a manifest it refuses and leaves
 *   that manifest byte-identical.
 * - with explicit --resume it keeps the recorded identity; a manifest whose
 *   recorded identity disagrees with the bound inputs is refused.
 */

import { expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const repoRoot = resolve(import.meta.dir, "../../../../..");
const initScript = join(repoRoot, ".claude/skills/test-audit-backlink-portfolio/scripts/init-run-manifest.ts");

interface RunResult { code: number; stdout: string; stderr: string }

function runInit(args: string[]): RunResult {
  const proc = Bun.spawnSync(["bun", initScript, ...args], {
    cwd: repoRoot,
    env: { ...process.env },
    stdout: "pipe",
    stderr: "pipe",
  });
  return { code: proc.exitCode ?? -1, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
}

function workspace(): string {
  return mkdtempSync(join(tmpdir(), "backlink-init-manifest-"));
}

function seedManifest(root: string, siteSlug: string, runId: string): { manifestPath: string; before: string } {
  const runDir = join(root, "seo", siteSlug, "backlink-pulls", runId);
  mkdirSync(runDir, { recursive: true });
  const manifestPath = join(runDir, "manifest.json");
  const content = `${JSON.stringify({ run_id: runId, site_slug: siteSlug, target_url: `https://${siteSlug}/`, marker: "pre-existing" }, null, 2)}\n`;
  writeFileSync(manifestPath, content, "utf8");
  return { manifestPath, before: content };
}

const baseArgs = (root: string): string[] => [
  "--root", root,
  "--site-slug", "example.com",
  "--run-id", "2026-10-12T09-00-00Z-ab12",
  "--target-url", "https://example.com",
];

test("init creates run folder, raw dir and skeleton manifest bound to the identity", () => {
  const root = workspace();
  try {
    const result = runInit(baseArgs(root));
    expect(result.code, `init failed: ${result.stderr}`).toBe(0);
    const runDir = join(root, "seo", "example.com", "backlink-pulls", "2026-10-12T09-00-00Z-ab12");
    expect(existsSync(join(runDir, "raw")), "raw/ should exist").toBe(true);
    const manifest = JSON.parse(readFileSync(join(runDir, "manifest.json"), "utf8")) as Record<string, unknown>;
    expect(manifest.site_slug).toBe("example.com");
    expect(manifest.run_id).toBe("2026-10-12T09-00-00Z-ab12");
    expect(manifest.target_url).toBe("https://example.com/");
    expect(manifest.input_source).toBeNull();
    expect(manifest.toxicity_window_days).toBe(90);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("init refuses an existing manifest and leaves it byte-identical", () => {
  const root = workspace();
  try {
    const { manifestPath, before } = seedManifest(root, "example.com", "2026-10-12T09-00-00Z-ab12");
    const result = runInit(baseArgs(root));
    expect(result.code, `existing manifest should be refused: ${result.stdout}`).not.toBe(0);
    expect(`${result.stdout}\n${result.stderr}`).toContain("MANIFEST_EXISTS");
    expect(readFileSync(manifestPath, "utf8"), "manifest must be byte-identical").toBe(before);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("explicit --resume keeps the recorded identity and writes nothing", () => {
  const root = workspace();
  try {
    const { manifestPath, before } = seedManifest(root, "example.com", "2026-10-12T09-00-00Z-ab12");
    const result = runInit([...baseArgs(root), "--resume"]);
    expect(result.code, `resume should succeed: ${result.stderr}`).toBe(0);
    expect(readFileSync(manifestPath, "utf8"), "resume must not rewrite the manifest").toBe(before);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("--resume refuses when bound inputs disagree with the recorded identity", () => {
  const root = workspace();
  try {
    const { manifestPath, before } = seedManifest(root, "example.com", "2026-10-12T09-00-00Z-ab12");
    const result = runInit([
      "--root", root,
      "--site-slug", "example.com",
      "--run-id", "different-run",
      "--target-url", "https://example.com",
      "--resume",
    ]);
    expect(result.code, `identity mismatch should be refused: ${result.stdout}`).not.toBe(0);
    expect(`${result.stdout}\n${result.stderr}`).toContain("IDENTITY_MISMATCH");
    expect(readFileSync(manifestPath, "utf8"), "refusal must not touch the manifest").toBe(before);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
