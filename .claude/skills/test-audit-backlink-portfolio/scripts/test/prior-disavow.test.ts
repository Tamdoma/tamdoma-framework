/**
 * prior-disavow.test.ts
 *
 * Owner file for the prior-disavow-lookup leaf criteria 2 and 3, tested at
 * the scripts' real boundary: CLI invocation in a temp workspace seeded with
 * a manifest-shaped run folder.
 * - resolve-prior-disavow.ts reports `absent` (no prior.txt and no
 *   prior.yaml), `present` (both files) and `none` (recorded status: none).
 * - record-prior-list.ts writes the operator's answer to the fixed place:
 *   uploaded/draft copy the supplied file to prior.txt; `none` writes
 *   prior.yaml only. A missing --file on a non-none status refuses.
 * - record-prior-upload.ts copies disavow-cumulative.txt to prior.txt and
 *   stamps prior.yaml status uploaded with the date; a missing cumulative
 *   file refuses, and an existing place stays untouched by a refusal.
 */

import { afterEach, describe, expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

const repoRoot = resolve(import.meta.dir, "../../../../..");
const scriptsDir = join(repoRoot, ".claude/skills/test-audit-backlink-portfolio/scripts");
const RESOLVE = join(scriptsDir, "resolve-prior-disavow.ts");
const RECORD_LIST = join(scriptsDir, "record-prior-list.ts");
const RECORD_UPLOAD = join(scriptsDir, "record-prior-upload.ts");

const SITE = "fixture-prior.test";
const RUN_ID = "2026-10-20T00-00-00Z";

interface RunResult {
  code: number;
  stdout: string;
  stderr: string;
}

const runScript = (script: string, args: string[]): RunResult => {
  const proc = Bun.spawnSync(["bun", script, ...args], {
    cwd: repoRoot,
    env: { ...process.env },
    stdout: "pipe",
    stderr: "pipe",
  });
  return { code: proc.exitCode ?? -1, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
};

const tempRoots: string[] = [];
afterEach(() => {
  while (tempRoots.length > 0) rmSync(tempRoots.pop()!, { recursive: true, force: true });
});

const seedRun = (): { root: string; manifestPath: string; runRoot: string; place: string } => {
  const root = mkdtempSync(join(tmpdir(), "prior-disavow-"));
  tempRoots.push(root);
  const runRoot = join(root, "seo", SITE, "backlink-pulls", RUN_ID);
  mkdirSync(join(runRoot, "raw"), { recursive: true });
  const manifestPath = join(runRoot, "manifest.json");
  writeFileSync(
    manifestPath,
    JSON.stringify({ run_id: RUN_ID, site_slug: SITE, target_url: `https://${SITE}/` }) + "\n",
    "utf8",
  );
  return { root, manifestPath, runRoot, place: join(root, "seo", SITE, "disavow") };
};

const writePlace = (place: string, meta: { status: string; source: string; date: string }, lines?: string[]): void => {
  mkdirSync(place, { recursive: true });
  writeFileSync(place + "/prior.yaml", `status: ${meta.status}\nsource: ${meta.source}\ndate: ${meta.date}\n`, "utf8");
  if (lines !== undefined) writeFileSync(place + "/prior.txt", lines.join("\n") + "\n", "utf8");
};

describe("resolve-prior-disavow", () => {
  test("reports absent when the place holds nothing", () => {
    const { manifestPath } = seedRun();
    const result = runScript(RESOLVE, ["--manifest", manifestPath]);
    expect(`${result.code}: ${result.stderr.trim()}`).toBe("0: ");
    expect(JSON.parse(result.stdout).state).toBe("absent");
  });

  test("reports present with status and source when both files exist", () => {
    const { manifestPath, place } = seedRun();
    writePlace(place, { status: "uploaded", source: "gsc", date: "2026-09-01" }, ["domain:old.test"]);
    const result = runScript(RESOLVE, ["--manifest", manifestPath]);
    expect(`${result.code}: ${result.stderr.trim()}`).toBe("0: ");
    const out = JSON.parse(result.stdout);
    expect(out.state).toBe("present");
    expect(out.status).toBe("uploaded");
    expect(out.source).toBe("gsc");
  });

  test("reports none for a recorded status:none answer", () => {
    const { manifestPath, place } = seedRun();
    writePlace(place, { status: "none", source: "operator answer", date: "2026-10-01" });
    const result = runScript(RESOLVE, ["--manifest", manifestPath]);
    expect(`${result.code}: ${result.stderr.trim()}`).toBe("0: ");
    expect(JSON.parse(result.stdout).state).toBe("none");
  });
});

describe("record-prior-list", () => {
  test("writes the supplied list and status to the fixed place", () => {
    const { root, manifestPath, place } = seedRun();
    const supplied = join(root, "supplied.txt");
    writeFileSync(supplied, "domain:uploaded-spam.test\n", "utf8");
    const result = runScript(RECORD_LIST, [
      "--manifest", manifestPath,
      "--status", "uploaded",
      "--file", supplied,
      "--source", "google-search-console",
      "--date", "2026-10-20",
    ]);
    expect(`${result.code}: ${result.stderr.trim()}`).toBe("0: ");
    expect(readFileSync(join(place, "prior.txt"), "utf8")).toContain("domain:uploaded-spam.test");
    const meta = readFileSync(join(place, "prior.yaml"), "utf8");
    expect(meta).toContain("status: uploaded");
    expect(meta).toContain("google-search-console");
    expect(meta).toContain("2026-10-20");
  });

  test("status none writes prior.yaml only", () => {
    const { manifestPath, place } = seedRun();
    const result = runScript(RECORD_LIST, [
      "--manifest", manifestPath,
      "--status", "none",
      "--source", "operator answer",
      "--date", "2026-10-20",
    ]);
    expect(`${result.code}: ${result.stderr.trim()}`).toBe("0: ");
    expect(readFileSync(join(place, "prior.yaml"), "utf8")).toContain("status: none");
    expect(existsSync(join(place, "prior.txt"))).toBe(false);
  });

  test("refuses a missing --file on a non-none status", () => {
    const { manifestPath, place } = seedRun();
    const result = runScript(RECORD_LIST, [
      "--manifest", manifestPath,
      "--status", "uploaded",
      "--file", join(dirname(manifestPath), "no-such.txt"),
      "--source", "google-search-console",
      "--date", "2026-10-20",
    ]);
    expect(result.code).not.toBe(0);
    expect(existsSync(place)).toBe(false);
  });
});

describe("record-prior-upload", () => {
  test("copies the cumulative file as uploaded with the date", () => {
    const { runRoot, manifestPath, place } = seedRun();
    writeFileSync(join(runRoot, "disavow-cumulative.txt"), "# header\ndomain:spam.test\n", "utf8");
    const result = runScript(RECORD_UPLOAD, ["--manifest", manifestPath]);
    expect(`${result.code}: ${result.stderr.trim()}`).toBe("0: ");
    expect(readFileSync(join(place, "prior.txt"), "utf8")).toBe("# header\ndomain:spam.test\n");
    const meta = readFileSync(join(place, "prior.yaml"), "utf8");
    expect(meta).toContain("status: uploaded");
    expect(meta).toContain(`backlink-pulls/${RUN_ID}`);
    expect(meta).toMatch(/date: ["']?\d{4}-\d{2}-\d{2}/);
  });

  test("refuses when the cumulative file is missing and leaves the place absent", () => {
    const { manifestPath, place } = seedRun();
    const result = runScript(RECORD_UPLOAD, ["--manifest", manifestPath]);
    expect(result.code).not.toBe(0);
    expect(existsSync(place)).toBe(false);
  });
});
