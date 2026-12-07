/**
 * The one fast conversion-input case of the original static-parity file:
 * the write-profile CLI refuses a title-form mix naming the pages. Every
 * booted-server parity case of this file was deleted in cut-heavy-emdash
 * (build/boot/browser cut).
 */
import { afterEach, expect, test } from "bun:test";
import { readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { copyFixture } from "./helpers/index";
import { detachRm } from "./helpers/dev-boot";

const HERE = import.meta.dir;

const scratch: string[] = [];

function trackScratch(dir: string): string {
  scratch.push(dir);
  return dir;
}

afterEach(async () => {
  while (scratch.length > 0) detachRm(scratch.pop() as string);
});

interface RunResult {
  exitCode: number;
  out: string;
}

function run(script: string, args: string[]): RunResult {
  const proc = Bun.spawnSync(["bun", "run", script, ...args], { cwd: HERE, stdout: "pipe", stderr: "pipe" });
  return { exitCode: proc.exitCode, out: proc.stdout.toString() + proc.stderr.toString() };
}

const WRITE_PROFILE = path.join(HERE, "..", "scripts", "write-profile.ts");

function conversionArgs(projectDir: string): string[] {
  return [
    "--project", projectDir,
    "--deploy-config", path.join(projectDir, "inputs", "deploy.yaml"),
    "--analytics-config", path.join(projectDir, "inputs", "analytics-config.yaml"),
    "--registry", path.join(projectDir, "inputs", "deploy-registry.json"),
    "--composition-maps", path.join(projectDir, "inputs", "composition-maps"),
  ];
}

test("a static build mixing title forms stops at convert-fit naming the pages", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  const suffix = " | Fixture Site";
  // Only /about loses the suffix: one page bare, every other page suffixed.
  const about = path.join(projectDir, "dist", "about.html");
  const html = readFileSync(about, "utf8");
  writeFileSync(about, html.replace(/<title>([^<]*)<\/title>/, (_all, title: string) => {
    return "<title>" + (title.endsWith(suffix) ? title.slice(0, -suffix.length) : title) + "</title>";
  }));
  const profile = run(WRITE_PROFILE, conversionArgs(projectDir));
  expect(profile.exitCode).not.toBe(0);
  expect(profile.out).toContain("/about");
  expect(profile.out).toContain("TITLE_FORM");
  expect(profile.out).toContain("/locations/north-town");
});
