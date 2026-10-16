import { afterEach, expect, test } from "bun:test";
import { rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { collectConvertFitFindings } from "../scripts/lib/convert-fit";
import { copyFixture } from "./helpers/index";

const HERE = import.meta.dir;
const WRITE_PROFILE = path.join(HERE, "..", "scripts", "write-profile.ts");

const scratchParents: string[] = [];

afterEach(async () => {
  while (scratchParents.length > 0) {
    const parent = scratchParents.pop() as string;
    await rm(parent, { recursive: true, force: true });
  }
});

process.env["TEST_EMDASH_FOOTER_LABEL"] = "CF Footer";
process.env["TEST_EMDASH_SENDER_DOMAIN"] = "mail.cf.invalid";

function collect(projectDir: string) {
  return collectConvertFitFindings({
    projectDir,
    deployConfigPath: path.join(projectDir, "inputs", "deploy.yaml"),
    compositionMapsDir: path.join(projectDir, "inputs", "composition-maps"),
    offerSlug: null,
  });
}

function runWriteProfile(projectDir: string): { exitCode: number | null } {
  const proc = Bun.spawnSync([process.execPath, WRITE_PROFILE,
    "--project", projectDir,
    "--deploy-config", path.join(projectDir, "inputs", "deploy.yaml"),
    "--analytics-config", path.join(projectDir, "inputs", "analytics-config.yaml"),
    "--registry", path.join(projectDir, "inputs", "deploy-registry.json"),
    "--composition-maps", path.join(projectDir, "inputs", "composition-maps"),
  ], { stdout: "pipe", stderr: "pipe", env: { ...process.env } });
  return { exitCode: proc.exitCode };
}

test("the current-kit fixture has zero findings", async () => {
  const projectDir = await copyFixture("fixture", os.tmpdir());
  scratchParents.push(path.dirname(projectDir));
  expect(collect(projectDir)).toEqual([]);
});

test("a converted fixture rerun has zero findings", async () => {
  const projectDir = await copyFixture("fixture", os.tmpdir());
  scratchParents.push(path.dirname(projectDir));
  const run = runWriteProfile(projectDir);
  expect(run.exitCode).toBe(0);
  expect(collect(projectDir)).toEqual([]);
}, 120000);
