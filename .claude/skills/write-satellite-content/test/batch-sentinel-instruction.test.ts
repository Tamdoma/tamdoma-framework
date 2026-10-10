import { afterAll, beforeAll, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

// AC2/AC3: the body-link sentinel rule lives only in the batch worker SKILL and
// reaches the rendered batch context. Renders write-satellite-batch via the
// slot path (inject-context --render) against a batch handoff fixture, then
// checks every meta-batch-slot-N SKILL.md stays free of the sentinel literal.
// The sentinel literal is concatenated below so this file never self-matches
// (D5). Run with "bun test <file>".

const REPO = path.resolve(__dirname, "../../../..");
const INJECT = path.join(
  REPO,
  ".claude/skills/_shared/scripts/inject-context.ts"
);
const SENTINEL = "[[" + "BODY_LINK" + "_HOST]]";
const HANDOFF_DIR = "batch-sentinel";
const NETWORK_ROOT = "seo/satellite-network/test-net";

const BATCH_ITEMS = [
  {
    unit_id: "site-1/service",
    unit_type: "service",
    group: "site-1",
    path: "/" + NETWORK_ROOT + "/site-1/04-content/pages/service.md",
    spec_path: NETWORK_ROOT + "/site-1/04-content/briefs/service.json",
    evidence_path: NETWORK_ROOT + "/site-1/04-content/evidence/service.json",
  },
  {
    unit_id: "site-1/about",
    unit_type: "about",
    group: "site-1",
    review_only: true,
    path: "/" + NETWORK_ROOT + "/site-1/04-content/pages/about.md",
    spec_path: NETWORK_ROOT + "/site-1/04-content/briefs/about.json",
    evidence_path: NETWORK_ROOT + "/site-1/04-content/evidence/about.json",
  },
];

const BATCH_HANDOFF = {
  $schema: "handoff-v1",
  id: "sentinel-batch",
  mode: "blueprint",
  skill: "write-satellite-batch",
  blueprint: "satellite-network-v2",
  phase: "content-writing",
  objective: "Write every unit named in this content batch.",
  inputs: {
    batch_id: 1,
    manifest_path:
      "/.spec/workspaces/seo/satellite-network/test-net/content-handoffs/_content-manifest.yaml",
    batch_assignments_path:
      "/.spec/workspaces/seo/satellite-network/test-net/_batch-assignments.yaml",
    output_path: "/" + NETWORK_ROOT + "/",
  },
  verified_inputs: ["manifest_path", "batch_assignments_path", "output_path"],
  outputs: {
    deliverable_dir: "/" + NETWORK_ROOT + "/",
    log_path: ".spec/workspaces/seo/orchestrator/logs/sentinel-batch.md",
  },
  work: { batchId: "b1", parallel_max: 4, items: BATCH_ITEMS },
};

// The handoff file lives under a spec-root mkdtemp so "/.spec/..." args
// resolve inside it and nothing writes under the checkout.
const HANDOFF_ARG = "/.spec/" + HANDOFF_DIR + "/batch.json";

let specRoot = "";
let savedSpecRoot: string | undefined;

function setup(): void {
  specRoot = fs.mkdtempSync(path.join(os.tmpdir(), "batch-sentinel-spec-"));
  savedSpecRoot = process.env.TAMDOMA_TEST_SPEC_ROOT;
  const file = path.join(specRoot, HANDOFF_DIR, "batch.json");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(BATCH_HANDOFF, null, 2) + "\n");
}

function cleanup(): void {
  if (savedSpecRoot === undefined) delete process.env.TAMDOMA_TEST_SPEC_ROOT;
  else process.env.TAMDOMA_TEST_SPEC_ROOT = savedSpecRoot;
  fs.rmSync(specRoot, { recursive: true, force: true });
}

beforeAll(setup);
afterAll(cleanup);

function render(slot: string): { exit: number; stdout: string; stderr: string } {
  const proc = spawnSync("bun", [INJECT, "--render", slot, HANDOFF_ARG], {
    cwd: REPO,
    encoding: "utf8",
    env: { ...process.env, TAMDOMA_TEST_SPEC_ROOT: specRoot },
  });
  return {
    exit: proc.status ?? 1,
    stdout: proc.stdout ?? "",
    stderr: proc.stderr ?? "",
  };
}

test("rendered batch worker carries the body-link sentinel rule", () => {
  const rendered = render("meta-batch-slot-1");
  expect(rendered.stderr).toBe("");
  expect(rendered.exit).toBe(0);
  expect(rendered.stdout).toContain("client_link.position");
  expect(rendered.stdout).toContain("`body`");
  expect(rendered.stdout).toContain("exactly one `" + SENTINEL + "` sentinel");
  expect(rendered.stdout).toContain("host spot");
  expect(rendered.stdout).toContain("refusal in the evidence draft");
  expect(rendered.stdout).toContain("per-site");
  expect(rendered.stdout).toContain("## Subroutine:");
});

test("meta-batch-slot SKILL.md files stay free of the sentinel literal", () => {
  for (const n of [1, 2, 3, 4, 5]) {
    const slotMd = fs.readFileSync(
      path.join(REPO, `.claude/skills/meta-batch-slot-${n}/SKILL.md`),
      "utf8"
    );
    expect(slotMd).not.toContain(SENTINEL);
  }
});
