import { expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const GATE: string = fileURLToPath(new URL("../scripts/verify-sitemap.js", import.meta.url));
const FIXTURE: string = fileURLToPath(new URL("../scripts/fixtures/sitemap/base-file-pass", import.meta.url));

test("social image URLs missing the configured base fail the gate", () => {
  const project: string = mkdtempSync(join(tmpdir(), "social-image-base-"));
  try {
    cpSync(FIXTURE, project, { recursive: true });
    const dist: string = join(project, "dist");
    const imageUrl: string = new URL("/og-image.jpg", "https://example.com").href;
    for (const name of readdirSync(dist).filter((name: string): boolean => name.endsWith(".html"))) {
      const file: string = join(dist, name);
      writeFileSync(file, readFileSync(file, "utf8").replaceAll("https://example.com/docs/og-image.jpg", imageUrl));
    }
    const result = spawnSync(process.execPath, [GATE, project, "--dist-root", dist], { encoding: "utf8" });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("/about:og:image:" + imageUrl);
    expect(result.stderr).toContain("fix=");
  } finally {
    rmSync(project, { recursive: true, force: true });
  }
});
