# F4 recorded output comparison

This one-time capture compares the real collector and ranker against base `2f647d651ca62a73da15d6f192a02f695bd9f42a`, using the existing `setPagespeedRuntimeForTests` replay seam. It creates an ordinary temporary project, replays the committed PSI and CrUX responses, and compares all three emitted files byte for byte. It adds no permanent test or runner.

The candidate is the worktree fixture folder for before/after, or a temporary copy with `render-blocking-insight` removed for the deliberate break. Output artifacts are retained in the sibling `f4-output-before/`, `f4-output-after/` and `f4-output-break/` folders. The scratch executable is deleted after this pass. Its exact source follows.

The first red run used `assert.equal(after[index], before[index], ...)`, which printed a large string diff. Later runs use the equivalent `assert.ok(after[index] === before[index], ...)` to keep failure output short. The inputs, product calls, artifacts and equality condition are the same.

Invocation: `akrogon run-check --name <label> -- bun <temporary-script> /home/ivan/.akrogon/worktrees/framework/deploy-trim-area <candidate-fixture-directory> <artifact-directory>`.

```typescript
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import collect from "/home/ivan/.akrogon/worktrees/framework/deploy-trim-area/integrations/pagespeed/commands/collect";
import { setPagespeedRuntimeForTests } from "/home/ivan/.akrogon/worktrees/framework/deploy-trim-area/integrations/pagespeed/shared";
import { getSeoSiteArtifactRoot } from "/home/ivan/.akrogon/worktrees/framework/deploy-trim-area/integrations/seo-spider/shared";
import { rankPagespeed } from "/home/ivan/.akrogon/worktrees/framework/deploy-trim-area/.claude/skills/test-audit-technical-seo/scripts/rank-pagespeed";
import type { IntegrationContext } from "/home/ivan/.akrogon/worktrees/framework/deploy-trim-area/integrations/_internal/types";

const repo: string = process.argv[2];
const candidateDir: string = process.argv[3];
const evidenceDir: string = process.argv[4];
const base: string = "2f647d651ca62a73da15d6f192a02f695bd9f42a";
const names: readonly string[] = ["recorded-psi-200.json", "recorded-psi-404-warning.json"];
const artifacts: readonly string[] = ["pagespeed.json", "pagespeed-samples.json", "pagespeed-ranked.json"];
const fixtureDir: string = join(repo, "integrations/tests/fixtures/pagespeed");
const project: string = mkdtempSync(join(tmpdir(), "psi-output-project-"));
const priorRoot: string | undefined = process.env.CLAUDE_PROJECT_DIR;
process.env.CLAUDE_PROJECT_DIR = project;
mkdirSync(join(project, ".claude/workspaces/seo"), { recursive: true });
copyFileSync(join(repo, ".claude/workspaces/seo/manifest.yaml"), join(project, ".claude/workspaces/seo/manifest.yaml"));
const site: string = "fixture-output-proof";
const run: string = "2026-10-13T12-00-00Z-deadbeef";
const ctx: IntegrationContext = {
  integration: "pagespeed",
  profile: "local",
  args: { site, run },
  artifactDir: project,
  apiKey: "FIXTURE-ONLY-KEY",
  apiKeyEnv: "PAGESPEED_API_KEY",
  envValues: { PAGESPEED_API_KEY: "FIXTURE-ONLY-KEY" },
  settings: {},
  missingCredentialEnv: null,
  config: { integration: "pagespeed", status: "active", commands: ["collect"] }
};
const crux: string = readFileSync(join(fixtureDir, "recorded-crux-200.json"), "utf8");

async function outputs(body: string, destination: string): Promise<string[]> {
  const dir: string = join(getSeoSiteArtifactRoot(site), "crawls", run);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(join(dir, "raw"), { recursive: true });
  copyFileSync(join(fixtureDir, "internal_all.csv"), join(dir, "raw/internal_all.csv"));
  setPagespeedRuntimeForTests({
    fetch: async (input: RequestInfo | URL): Promise<Response> =>
      new Response(String(input).includes("chromeuxreport") ? crux : body, { status: 200, headers: { "content-type": "application/json" } }),
    sleep: async (): Promise<void> => {},
    now: (): Date => new Date("2026-10-13T12:00:00Z")
  });
  await collect(ctx);
  rankPagespeed(dir);
  mkdirSync(destination, { recursive: true });
  return artifacts.map((name: string): string => {
    const content: string = readFileSync(join(dir, name), "utf8");
    writeFileSync(join(destination, name), content);
    return content;
  });
}

try {
  for (const name of names) {
    const baseline: string = execFileSync("git", ["show", base + ":integrations/tests/fixtures/pagespeed/" + name], { cwd: repo, encoding: "utf8" });
    const before: string[] = await outputs(baseline, join(evidenceDir, name, "base"));
    const after: string[] = await outputs(readFileSync(join(candidateDir, name), "utf8"), join(evidenceDir, name, "candidate"));
    for (const [index, artifact] of artifacts.entries()) {
      console.log(JSON.stringify({ fixture: name, artifact, equal: before[index] === after[index] }));
      assert.ok(after[index] === before[index], name + ": " + artifact + " changed");
    }
  }
} finally {
  setPagespeedRuntimeForTests(null);
  if (priorRoot === undefined) delete process.env.CLAUDE_PROJECT_DIR;
  else process.env.CLAUDE_PROJECT_DIR = priorRoot;
  rmSync(project, { recursive: true, force: true });
}

```

