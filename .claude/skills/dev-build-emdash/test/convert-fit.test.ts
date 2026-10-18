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

async function withSections(projectDir: string, file: string, sections: Array<Record<string, unknown>>): Promise<void> {
  const page = "/" + file.replace(/\.json$/, "");
  await Bun.write(
    path.join(projectDir, "inputs", "composition-maps", "custom", file),
    JSON.stringify({ $schema: "composition-v1", page, pageType: "CUSTOM", title: file, sections }, null, 2),
  );
}

async function withComponent(projectDir: string, name: string): Promise<void> {
  await Bun.write(
    path.join(projectDir, "src", "components", name + ".astro"),
    "---\nconst props = Astro.props;\n---\n<div>{JSON.stringify(props)}</div>\n",
  );
}

test("two components under one registry key are a ROLE_COMPONENT_FORK finding", async () => {
  const projectDir = await copyFixture("fixture", os.tmpdir());
  scratchParents.push(path.dirname(projectDir));
  await withComponent(projectDir, "comp-split-body");
  await withSections(projectDir, "fork.json", [
    { order: 1, component: "comp-split-body", shape: "body-prose", content_source: "story" },
  ]);
  const fork = collect(projectDir).find((finding) => finding.code === "ROLE_COMPONENT_FORK");
  expect(fork).toBeDefined();
  expect(fork?.detail).toContain("body-prose");
  expect(fork?.detail).toContain("comp-section-body");
  expect(fork?.detail).toContain("comp-split-body");
});

test("a recorded worker.uploads finding keeps the static runtime until old upload links keep working", async () => {
  const projectDir = await copyFixture("fixture", os.tmpdir());
  scratchParents.push(path.dirname(projectDir));
  const overlay = path.join(HERE, "negative", "write-profile", "WORKER_UPLOADS", "files");
  await Bun.write(
    path.join(projectDir, "inputs", "deploy.yaml"),
    await Bun.file(path.join(overlay, "inputs", "deploy.yaml")).text(),
  );
  const finding = collect(projectDir).find((entry) => entry.code === "WORKER_UPLOADS");
  expect(finding).toBeDefined();
  expect(finding?.detail).toContain("fixture-uploads");
  expect(finding?.fix).toContain("keep the static runtime");
  expect(finding?.fix).toContain("old upload links");
  expect(finding?.fix).not.toContain("remove");
});

test("two different hero components are the same finding under the hero key", async () => {
  const projectDir = await copyFixture("fixture", os.tmpdir());
  scratchParents.push(path.dirname(projectDir));
  await withComponent(projectDir, "comp-hero-alt");
  await withSections(projectDir, "alt-hero.json", [
    { order: 1, component: "comp-hero-alt", shape: "hero", content_source: "hero" },
  ]);
  const fork = collect(projectDir).find((finding) => finding.code === "ROLE_COMPONENT_FORK");
  expect(fork).toBeDefined();
  expect(fork?.detail).toContain("comp-hero");
  expect(fork?.detail).toContain("comp-hero-alt");
});

test("a role shared between a page component and the grouped offer is not a fork", async () => {
  const projectDir = await copyFixture("fixture", os.tmpdir());
  scratchParents.push(path.dirname(projectDir));
  await withComponent(projectDir, "comp-offer-body");
  await withSections(projectDir, "spring-sale.json", [
    { order: 1, component: "comp-offer-body", shape: "body-prose", content_source: "story" },
  ]);
  const input = {
    projectDir,
    deployConfigPath: path.join(projectDir, "inputs", "deploy.yaml"),
    compositionMapsDir: path.join(projectDir, "inputs", "composition-maps"),
    offerSlug: "spring-sale",
  };
  expect(collectConvertFitFindings(input).some((finding) => finding.code === "ROLE_COMPONENT_FORK")).toBe(false);
});
