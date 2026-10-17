#!/usr/bin/env bun

import { createHash } from "crypto";
import { readdirSync, readFileSync } from "fs";
import { join } from "path";

// Pinned canned-output verifier (plan D2/D3): each tracked canned dir must
// hold exactly one file per prompt template, named sha256(template bytes),
// with content matching the C1 contract in
// .claude/workflow/scripts/fixtures/satellite-update-replay/fixtures-verify.test.ts.
// Stale canned sets must fail here, not be regenerated over.

const skillRoot = join(".claude", "skills", "write-satellite-publish-cadence");
const templateDir = join(skillRoot, "kit", "prompt-templates");
const templates = [
  "new-article",
  "refresh-without-rewrite",
  "internal-linking",
  "outbound-authority-linking",
  "dilutor-refresh"
] as const;
const cannedDirs = [
  join(skillRoot, "test", "fixtures", "satellite-network", "drip-cadence-fixture", ".spec", "workspaces", "seo", "satellite-network", "canned-llm-output"),
  join(".claude", "workflow", "scripts", "fixtures", "satellite-update-replay", "canned-llm-output")
] as const;

type CannedFile = {
  readonly _schema_version?: unknown;
  readonly prompt_template?: unknown;
  readonly prompt_hash?: unknown;
  readonly model_used?: unknown;
  readonly suggestions?: unknown;
};

const templateHash = (name: string): string =>
  createHash("sha256").update(readFileSync(join(templateDir, `${name}.md`))).digest("hex");

const expected = templates.map((name) => ({ name, hash: templateHash(name) }));
const expectedNames = new Set(expected.map((entry) => `${entry.hash}.json`));
const failures: string[] = [];

for (const cannedDir of cannedDirs) {
  let actual: string[];
  try {
    actual = readdirSync(cannedDir).filter((file) => file.endsWith(".json"));
  } catch {
    failures.push(`canned dir missing or unreadable for templates ${templates.join(", ")}: ${cannedDir}`);
    continue;
  }
  for (const { name, hash } of expected) {
    if (!actual.includes(`${hash}.json`)) {
      failures.push(`missing canned file for template ${name}: expected ${cannedDir}/${hash}.json`);
    }
  }
  const extras = actual.filter((file) => !expectedNames.has(file));
  if (extras.length > 0) {
    failures.push(`unexpected canned files for templates ${templates.join(", ")} in ${cannedDir}: ${extras.join(", ")}`);
  }
  for (const { name, hash } of expected) {
    const path = join(cannedDir, `${hash}.json`);
    if (!actual.includes(`${hash}.json`)) continue;
    let canned: CannedFile;
    try {
      canned = JSON.parse(readFileSync(path, "utf8")) as CannedFile;
    } catch {
      failures.push(`canned file for template ${name} is not valid JSON: ${path}`);
      continue;
    }
    if (canned._schema_version !== "1.0.0") {
      failures.push(`canned file for template ${name} in ${cannedDir} has _schema_version ${JSON.stringify(canned._schema_version)}`);
    }
    if (canned.prompt_template !== name) {
      failures.push(`canned file for template ${name} in ${cannedDir} has prompt_template ${JSON.stringify(canned.prompt_template)}`);
    }
    if (canned.prompt_hash !== hash) {
      failures.push(`canned file for template ${name} in ${cannedDir} has prompt_hash ${JSON.stringify(canned.prompt_hash)}, expected ${hash}`);
    }
    if (typeof canned.model_used !== "string") {
      failures.push(`canned file for template ${name} in ${cannedDir} has non-string model_used`);
    }
    if (!Array.isArray(canned.suggestions) || canned.suggestions.length === 0) {
      failures.push(`canned file for template ${name} in ${cannedDir} has missing or empty suggestions`);
    } else if (canned.suggestions.some((suggestion) => typeof suggestion !== "object" || suggestion === null || typeof (suggestion as { readonly idea_id?: unknown }).idea_id !== "string")) {
      failures.push(`canned file for template ${name} in ${cannedDir} has a suggestion without a string idea_id`);
    }
  }
}

if (failures.length > 0) {
  console.error(JSON.stringify({ status: "fail", failures }, null, 2));
  console.error("run bun .claude/skills/write-satellite-publish-cadence/scripts/regenerate-fixture.ts .claude/skills/write-satellite-publish-cadence/test/fixtures/satellite-network/drip-cadence-fixture .claude/workflow/scripts/fixtures/satellite-update-replay/canned-llm-output to regenerate the canned sets");
  process.exit(1);
}

console.log(JSON.stringify({ status: "pass" }, null, 2));
