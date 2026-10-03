import { expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const skillRoot: string = path.resolve(import.meta.dir, "../..");
const repoRoot: string = path.resolve(skillRoot, "../../..");

test("EmDash cache and worker responses pass with fixture dependencies initially absent", (): void => {
  const scratch: string = mkdtempSync(path.join(tmpdir(), "emdash-cold-install-"));
  const skillCopy: string = path.join(scratch, ".claude/skills/dev-build-astro");
  try {
    const ancestors: [string, string][] = [["", ".claude"], [".claude", "skills"], [".claude/skills", "dev-build-astro"]];
    for (const [directory, copiedChild] of ancestors) {
      const destination: string = path.join(scratch, directory);
      mkdirSync(destination, { recursive: true });
      for (const entry of readdirSync(path.join(repoRoot, directory))) {
        if (entry === "package.json" && directory === "") continue;
        if (entry === copiedChild) continue;
        symlinkSync(path.join(repoRoot, directory, entry), path.join(destination, entry));
      }
    }
    cpSync(skillRoot, skillCopy, {
      recursive: true,
      filter: (source: string): boolean => !["node_modules", ".astro", "dist", ".wrangler", "cold-install.test.ts"].includes(path.basename(source)),
    });
    cpSync(path.join(repoRoot, "package.json"), path.join(scratch, "package.json"));
    const suiteCopy: string = path.join(skillCopy, "test/emdash-kit");
    // Recreate the cache-before-worker discovery order of the real cold failure.
    const testFiles: string[] = readdirSync(suiteCopy).filter((file: string): boolean => file.endsWith(".test.ts") || file.endsWith(".spec.ts")).sort().reverse();
    const sources: string[] = testFiles.map((file: string): string => readFileSync(path.join(suiteCopy, file), "utf8"));
    for (const file of testFiles) rmSync(path.join(suiteCopy, file));
    for (const [index, file] of testFiles.entries()) writeFileSync(path.join(suiteCopy, file), sources[index]);
    const result: ReturnType<typeof spawnSync> = spawnSync("bun", ["run", "test:emdash-kit"], {
      cwd: scratch,
      encoding: "utf8",
    });
    expect(result.error).toBeUndefined();
    expect({ status: result.status, output: result.stdout + result.stderr }).toMatchObject({ status: 0 });
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}, 60_000);
