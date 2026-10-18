import { expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const RUN_GATES = fileURLToPath(new URL("../../scripts/run-gates.ts", import.meta.url));
const CRAWL_PASS = fileURLToPath(new URL("./fixtures/crawl-pass", import.meta.url));

function scratchCopy(): string {
  const dir = mkdtempSync(join(tmpdir(), "run-gates-"));
  cpSync(CRAWL_PASS, dir, { recursive: true });
  return dir;
}

function runGates(project: string): { status: number | null; stdout: string } {
  const result = spawnSync(process.execPath, [RUN_GATES, "--project", project, "--dist-root", join(project, "dist-emdash")], {
    encoding: "utf8",
  });
  return { status: result.status, stdout: result.stdout };
}

test(
  "run-gates exits 0 on the test crawl dir",
  () => {
    const project = scratchCopy();
    try {
      const result = runGates(project);
      expect(result.status).toBe(0);
      expect(result.stdout).toContain("17 pass, 0 fail, 0 skip");
      expect(result.stdout).toContain("emdash-compare: pass");
    } finally {
      rmSync(project, { recursive: true, force: true });
    }
  },
  { timeout: 120000 },
);

test(
  "run-gates exits non-zero naming the failed gate",
  () => {
    const project = scratchCopy();
    try {
      rmSync(join(project, "dist-emdash", "404.html"));
      const result = runGates(project);
      expect(result.status).toBe(1);
      expect(result.stdout).toContain("default-404: FAIL");
    } finally {
      rmSync(project, { recursive: true, force: true });
    }
  },
  { timeout: 120000 },
);

test(
  "run-gates reports two independent gate failures in one run",
  () => {
    const project = scratchCopy();
    try {
      rmSync(join(project, "dist-emdash", "404.html"));
      rmSync(join(project, "dist-emdash", "sitemap.xml"));
      const result = runGates(project);
      expect(result.status).toBe(1);
      expect(result.stdout).toContain("default-404: FAIL");
      expect(result.stdout).toContain("sitemap-shape: FAIL");
    } finally {
      rmSync(project, { recursive: true, force: true });
    }
  },
  { timeout: 120000 },
);
