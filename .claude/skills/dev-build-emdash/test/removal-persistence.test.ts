import { afterEach, expect, test } from "bun:test";
import { detachRm } from "./helpers/dev-boot";
import { rm } from "node:fs/promises";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { copyFixture } from "./helpers/index";
import type { ConversionReceipt } from "../scripts/export";

const HERE = import.meta.dir;
const WRITE_PROFILE = path.join(HERE, "..", "scripts", "write-profile.ts");
const BUILD_SEED = path.join(HERE, "..", "scripts", "build-seed.ts");
const FILL_LOCAL = path.join(HERE, "..", "scripts", "fill-local.ts");
const EXPORT = path.join(HERE, "..", "scripts", "export.ts");

process.env["TEST_EMDASH_FOOTER_LABEL"] = "F10 Removal Footer";
process.env["TEST_EMDASH_SENDER_DOMAIN"] = "mail.f10-removal.invalid";

const scratchParents: string[] = [];

function trackScratch(dest: string): string {
  scratchParents.push(path.dirname(dest));
  return dest;
}

afterEach(async () => {
  while (scratchParents.length > 0) {
    const parent = scratchParents.pop() as string;
    detachRm(parent);
  }
});

interface RunResult {
  exitCode: number | null;
  out: string;
}

function run(script: string, args: string[]): RunResult {
  const proc = Bun.spawnSync([process.execPath, script, ...args], {
    stdout: "pipe",
    stderr: "pipe",
    env: { ...process.env },
  });
  return { exitCode: proc.exitCode, out: proc.stdout.toString() + "\n" + proc.stderr.toString() };
}

// F10: the documented targeted/apply-change action reruns write-profile on an
// already-converted project. The rerun removes nothing that is already gone,
// so it must keep the persisted pending deletions in the export receipt.
test("targeted rerun keeps conversion removals in the receipt", async () => {
  const wallStart = Date.now();
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));

  const profileArgs = [
    "--project", projectDir,
    "--deploy-config", path.join(projectDir, "inputs", "deploy.yaml"),
    "--analytics-config", path.join(projectDir, "inputs", "analytics-config.yaml"),
    "--registry", path.join(projectDir, "inputs", "deploy-registry.json"),
    "--composition-maps", path.join(projectDir, "inputs", "composition-maps"),
  ];

  const first = run(WRITE_PROFILE, profileArgs);
  expect(first.out).toContain("write-profile: ok");
  expect(first.exitCode).toBe(0);
  const firstRemoved = JSON.parse(readFileSync(path.join(projectDir, ".emdash", "removed-paths.json"), "utf8")) as string[];
  expect(firstRemoved).toContain("src/pages/about.astro");
  expect(firstRemoved).toContain("dist/index.html");

  const seed = run(BUILD_SEED, [
    "--project", projectDir,
    "--composition-maps", path.join(projectDir, "inputs", "composition-maps"),
    "--redirect-map", path.join(projectDir, "inputs", "approved-redirect-map.json"),
  ]);
  expect(seed.exitCode).toBe(0);
  const fill = run(FILL_LOCAL, ["--project", projectDir]);
  expect(fill.exitCode).toBe(0);

  // The supported pre-import edit: targeted src/data change, then rerun the
  // conversion profile step (B's targeted-rerun sequence).
  const homeJson = path.join(projectDir, "src", "data", "pages", "home.json");
  const home = JSON.parse(readFileSync(homeJson, "utf8")) as { sections: { hero: { heading: string } } };
  home.sections.hero.heading = "Pre-import edited hero heading";
  writeFileSync(homeJson, JSON.stringify(home, null, 2) + "\n");

  const rerun = run(WRITE_PROFILE, profileArgs);
  expect(rerun.out).toContain("write-profile: ok");
  expect(rerun.exitCode).toBe(0);

  const evidenceDir = path.join(path.dirname(projectDir), "evidence");
  const exported = run(EXPORT, ["--project", projectDir, "--evidence-dir", evidenceDir]);
  expect(exported.exitCode).toBe(0);

  const receipt = JSON.parse(readFileSync(path.join(evidenceDir, "conversion-receipt.json"), "utf8")) as ConversionReceipt;
  expect(receipt.removed_paths).toContain("src/pages/about.astro");
  expect(receipt.removed_paths).toContain("dist/index.html");
  expect(receipt.removed_paths).toEqual(firstRemoved);
  for (const rel of receipt.removed_paths) {
    expect(existsSync(path.join(projectDir, rel))).toBe(false);
    expect(receipt.written_paths).not.toContain(rel);
  }

  console.log("removal-persistence e2e wall seconds: " + String(Math.round((Date.now() - wallStart) / 1000)));
}, 600000);
