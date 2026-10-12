/**
 * run-identity.test.ts
 *
 * Owner file for the backlink-run-identity leaf criteria 1, 6 and 7, tested at
 * the resolver's real boundary: CLI invocation in a temp workspace.
 * - criterion 1: new-audit mode prints site_slug and run_id; the slug is the
 *   backlink normalization (or an accepted override); two calls give the same
 *   slug and different run_ids.
 * - criterion 6: new mode refuses a run folder that already holds a manifest;
 *   resume mode returns the manifest's recorded identity and refuses identity
 *   that disagrees with the manifest path.
 * - criterion 7: a missing target-vocabulary.yaml exits non-zero before
 *   dispatch, prints the expected path and the template content, and leaves
 *   the working tree unchanged.
 */

import { expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

const repoRoot = resolve(import.meta.dir, "../../../../..");
const resolver = join(repoRoot, ".claude/skills/test-audit-backlink-portfolio/scripts/resolve-run-identity.ts");

const VOCAB = "brand_tokens: [fixture]\nservice_tokens: [repair]\nbody_scrape_sentinels: [sentinel]\n";

interface RunResult { code: number; stdout: string; stderr: string }

function runResolver(args: string[]): RunResult {
  const proc = Bun.spawnSync(["bun", resolver, ...args], {
    cwd: repoRoot,
    env: { ...process.env },
    stdout: "pipe",
    stderr: "pipe",
  });
  return { code: proc.exitCode ?? -1, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
}

function workspace(): string {
  return mkdtempSync(join(tmpdir(), "backlink-run-identity-"));
}

function seedVocabulary(root: string, siteSlug: string): void {
  mkdirSync(join(root, "seo", siteSlug), { recursive: true });
  writeFileSync(join(root, "seo", siteSlug, "target-vocabulary.yaml"), VOCAB, "utf8");
}

function seedManifest(root: string, siteSlug: string, runId: string): string {
  const runDir = join(root, "seo", siteSlug, "backlink-pulls", runId);
  mkdirSync(runDir, { recursive: true });
  const manifestPath = join(runDir, "manifest.json");
  writeFileSync(manifestPath, `${JSON.stringify({ run_id: runId, site_slug: siteSlug, target_url: `https://${siteSlug}/` }, null, 2)}\n`, "utf8");
  return manifestPath;
}

function treeSnapshot(root: string): string {
  const entries: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir).sort()) {
      const full = join(dir, entry);
      entries.push(statSync(full).isDirectory() ? `${full}/` : full);
      if (statSync(full).isDirectory()) walk(full);
    }
  };
  walk(root);
  return entries.join("\n");
}

test("new audit prints site_slug and run_id; same slug across calls, fresh run_ids", () => {
  const root = workspace();
  try {
    seedVocabulary(root, "example.com");
    const first = runResolver(["--root", root, "--target-url", "https://www.example.com/path?q=1"]);
    expect(first.code, `first call failed: ${first.stderr}`).toBe(0);
    const firstJson = JSON.parse(first.stdout) as { site_slug: string; run_id: string };
    expect(firstJson.site_slug).toBe("example.com");
    expect(firstJson.run_id.length).toBeGreaterThan(0);

    const second = runResolver(["--root", root, "--target-url", "https://www.example.com/path?q=1"]);
    expect(second.code, `second call failed: ${second.stderr}`).toBe(0);
    const secondJson = JSON.parse(second.stdout) as { site_slug: string; run_id: string };
    expect(secondJson.site_slug).toBe("example.com");
    expect(secondJson.run_id).not.toBe(firstJson.run_id);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("new audit normalizes a bare domain with a port", () => {
  const root = workspace();
  try {
    seedVocabulary(root, "example.com");
    const result = runResolver(["--root", root, "--target-url", "example.com:443/path"]);
    expect(result.code, `bare domain with port failed: ${result.stderr}`).toBe(0);
    const identity = JSON.parse(result.stdout) as { site_slug: string; run_id: string };
    expect(identity.site_slug).toBe("example.com");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("new audit accepts a multi-segment-TLD site_slug override", () => {
  const root = workspace();
  try {
    seedVocabulary(root, "acme.co.uk");
    const result = runResolver(["--root", root, "--target-url", "https://www.acme.co.uk", "--site-slug", "acme.co.uk"]);
    expect(result.code, `override call failed: ${result.stderr}`).toBe(0);
    const json = JSON.parse(result.stdout) as { site_slug: string };
    expect(json.site_slug).toBe("acme.co.uk");

    const bad = runResolver(["--root", root, "--target-url", "https://example.com", "--site-slug", "other.test"]);
    expect(bad.code, `unrelated override should be refused: ${bad.stdout}`).not.toBe(0);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("new audit refuses a run folder that already holds a manifest", () => {
  const root = workspace();
  try {
    seedVocabulary(root, "example.com");
    seedManifest(root, "example.com", "existing-run");
    const result = runResolver(["--root", root, "--target-url", "https://example.com", "--run-id", "existing-run"]);
    expect(result.code, `occupied run folder should be refused: ${result.stdout}`).not.toBe(0);
    expect(`${result.stdout}\n${result.stderr}`).toContain("RUN_FOLDER_OCCUPIED");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("resume mode returns the identity recorded in the manifest", () => {
  const root = workspace();
  try {
    const manifestPath = seedManifest(root, "fixture.test", "2026-04-29T12-00-00Z");
    const result = runResolver(["--manifest", manifestPath]);
    expect(result.code, `resume failed: ${result.stderr}`).toBe(0);
    const json = JSON.parse(result.stdout) as { site_slug: string; run_id: string };
    expect(json.site_slug).toBe("fixture.test");
    expect(json.run_id).toBe("2026-04-29T12-00-00Z");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("resume mode refuses a manifest whose recorded identity disagrees with its path", () => {
  const root = workspace();
  try {
    const manifestPath = seedManifest(root, "fixture.test", "2026-04-29T12-00-00Z");
    writeFileSync(manifestPath, `${JSON.stringify({ run_id: "different-run", site_slug: "fixture.test" }, null, 2)}\n`, "utf8");
    const badRunId = runResolver(["--manifest", manifestPath]);
    expect(badRunId.code, `run_id/path mismatch should be refused: ${badRunId.stdout}`).not.toBe(0);
    expect(`${badRunId.stdout}\n${badRunId.stderr}`).toContain("MANIFEST_IDENTITY_MISMATCH");

    writeFileSync(manifestPath, `${JSON.stringify({ run_id: "2026-04-29T12-00-00Z", site_slug: "other.test" }, null, 2)}\n`, "utf8");
    const badSlug = runResolver(["--manifest", manifestPath]);
    expect(badSlug.code, `site_slug/path mismatch should be refused: ${badSlug.stdout}`).not.toBe(0);
    expect(`${badSlug.stdout}\n${badSlug.stderr}`).toContain("MANIFEST_IDENTITY_MISMATCH");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("missing vocabulary exits non-zero before dispatch, prints path and template, tree unchanged", () => {
  const root = workspace();
  try {
    const before = treeSnapshot(root);
    const result = runResolver(["--root", root, "--target-url", "https://example.com"]);
    expect(result.code, `missing vocabulary should be refused: ${result.stdout}`).not.toBe(0);
    const combined = `${result.stdout}\n${result.stderr}`;
    expect(combined).toContain(join("seo", "example.com", "target-vocabulary.yaml"));
    expect(combined).toContain("brand_tokens");
    expect(combined).toContain("service_tokens");
    expect(combined).toContain("body_scrape_sentinels");
    expect(treeSnapshot(root), "resolver wrote to the working tree").toBe(before);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
