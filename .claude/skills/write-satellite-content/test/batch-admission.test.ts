import { afterAll, beforeAll, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { normalizeInvocation } from "../../../hooks/infrastructure/enforcement/normalize";
import handoffSchema from "../../../hooks/infrastructure/enforcement/rules/handoff-schema";
import {
  resetWorkspaceCache,
  rootSpecDir,
  setTestSpecRoot,
} from "../../../hooks/infrastructure/paths";

// AC8.4: route-aware admission. Each new-route handoff plus a legacy handoff
// runs the real inject-context script and the real handoff-schema enforcement
// rule. Handoff args use the framework "/..." repo-root-relative convention
// (parseHandoffFile treats a leading slash as repo-relative, never absolute);
// the spec root is an explicit tmp dir. Run with "bun test <file>".

const REPO = path.resolve(__dirname, "../../../..");
const INJECT = path.join(
  REPO,
  ".claude/skills/_shared/scripts/inject-context.ts"
);
const FIXTURE_DIR =
  ".claude/skills/write-satellite-content/test/fixtures/writer-handoff-no-layout-key";
const NETWORK_ROOT = "seo/satellite-network/test-net";
const HANDOFF_DIR = ".temp/batch-admission";

let specRoot = "";
let savedSpecRoot: string | undefined;

function handoffPath(name: string): string {
  return "/" + HANDOFF_DIR + "/" + name + ".json";
}

function writeHandoff(name: string, handoff: Record<string, unknown>): string {
  const file = path.join(REPO, HANDOFF_DIR, name + ".json");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(handoff, null, 2) + "\n");
  return handoffPath(name);
}

function setup(): void {
  specRoot = fs.mkdtempSync(path.join(os.tmpdir(), "batch-admission-spec-"));
  savedSpecRoot = process.env.TAMDOMA_TEST_SPEC_ROOT;
  setTestSpecRoot(specRoot);
  const statePath = path.join(rootSpecDir(), "orchestrator", "state.md");
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  fs.writeFileSync(statePath, "---\nworkspace: seo\n---\n", "utf8");
  resetWorkspaceCache();

  writeHandoff("gate", GATE_HANDOFF);
  writeHandoff("prep", networkHandoff("admission-prep", "prep", {}));
  writeHandoff("finalize", networkHandoff("admission-finalize", "finalize", {}));
  writeHandoff(
    "verify",
    networkHandoff("admission-verify", "verify", {
      gate_handoff_path: handoffPath("gate"),
    })
  );
  writeHandoff("legacy", legacyHandoff(LEGACY_INPUTS));
  const missingPersona = { ...LEGACY_INPUTS } as Record<string, unknown>;
  delete missingPersona.persona_path;
  writeHandoff("legacy-missing-persona", legacyHandoff(missingPersona));
  writeHandoff("batch", BATCH_HANDOFF);
}

function cleanup(): void {
  if (savedSpecRoot === undefined) delete process.env.TAMDOMA_TEST_SPEC_ROOT;
  else process.env.TAMDOMA_TEST_SPEC_ROOT = savedSpecRoot;
  fs.rmSync(path.join(REPO, HANDOFF_DIR), { recursive: true, force: true });
  fs.rmSync(specRoot, { recursive: true, force: true });
  resetWorkspaceCache();
}

beforeAll(setup);
afterAll(cleanup);

function injectContext(
  skill: string,
  file: string
): { exit: number; stdout: string; stderr: string } {
  const proc = spawnSync("bun", [INJECT, skill, file], {
    cwd: REPO,
    encoding: "utf8",
  });
  return {
    exit: proc.status ?? 1,
    stdout: proc.stdout ?? "",
    stderr: proc.stderr ?? "",
  };
}

function enforce(file: string, skill: string): { code: string; message: string }[] {
  const invocation = normalizeInvocation("Skill", {
    skill,
    args: file,
  });
  const result = handoffSchema.run(invocation, { phase: "pre", sessionId: null });
  expect(result).not.toBeInstanceOf(Promise);
  return (result as { blocks: { code: string; message: string }[] }).blocks;
}

const BASE_INPUTS = {
  network_config_path: `${FIXTURE_DIR}/satellite-network-config.json`,
  providers_path: `${FIXTURE_DIR}/providers.json`,
  banned_token_path: `${FIXTURE_DIR}/banned-tokens.json`,
  universal_voice_bans_path: `${FIXTURE_DIR}/universal-voice-bans.json`,
};

const BASE_VERIFIED = [
  "network_config_path",
  "providers_path",
  "banned_token_path",
  "universal_voice_bans_path",
];

function networkHandoff(
  id: string,
  mode: string,
  extraInputs: Record<string, unknown>
): Record<string, unknown> {
  const inputs = {
    mode,
    ...BASE_INPUTS,
    network_id: "test-net",
    network_root: NETWORK_ROOT,
    ...extraInputs,
  };
  return {
    $schema: "handoff-v1",
    id,
    mode: "direct",
    skill: "write-satellite-content",
    route: mode,
    inputs,
    verified_inputs: Object.keys(inputs).filter(
      (key) => key !== "network_id" && key !== "mode"
    ),
    outputs: {
      log_path: ".temp/batch-admission/logs/" + id + ".md",
      deliverable_dir: NETWORK_ROOT + "/",
    },
  };
}

const GATE_HANDOFF = {
  $schema: "handoff-v1",
  id: "admission-gate-handoff",
  mode: "direct",
  skill: "write-satellite-content",
  inputs: {},
  outputs: {},
};

function legacyHandoff(inputs: Record<string, unknown>): Record<string, unknown> {
  return {
    $schema: "handoff-v1",
    id: "admission-legacy",
    mode: "direct",
    skill: "write-satellite-content",
    inputs,
    verified_inputs: [
      "persona_path",
      "sitemap_path",
      "link_plan_path",
      "dilutors_path",
      "output_dir",
      ...BASE_VERIFIED,
    ],
    outputs: {
      log_path: ".temp/batch-admission/logs/admission-legacy.md",
      deliverable_dir: NETWORK_ROOT + "/site-1/04-content/",
    },
  };
}

const LEGACY_INPUTS = {
  mode: "per-site",
  persona_path: `${FIXTURE_DIR}/persona.json`,
  sitemap_path: `${FIXTURE_DIR}/sitemap.json`,
  link_plan_path: `${FIXTURE_DIR}/link-plan.json`,
  dilutors_path: `${FIXTURE_DIR}/dilutors.json`,
  output_dir: NETWORK_ROOT + "/site-1/04-content",
  ...BASE_INPUTS,
};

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
  id: "admission-batch",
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
    log_path: ".spec/workspaces/seo/orchestrator/logs/admission-batch.md",
  },
  work: { batchId: "b1", parallel_max: 4, items: BATCH_ITEMS },
};

for (const route of ["prep", "finalize", "verify"]) {
  test(`inject-context admits ${route} handoff and injects its phase subroutine`, () => {
    const result = injectContext("write-satellite-content", handoffPath(route));
    expect(result.stderr).toBe("");
    expect(result.exit).toBe(0);
    expect(result.stdout).toContain(`## Subroutine: phases/${route}`);
  });
}

test("inject-context admits the batch handoff with only the mapped page-kind subroutines", () => {
  const result = injectContext("write-satellite-batch", handoffPath("batch"));
  expect(result.stderr).toBe("");
  expect(result.exit).toBe(0);
  expect(result.stdout).toContain("## Subroutine: targeted/page-kind-service");
  expect(result.stdout).toContain("## Subroutine: targeted/page-kind-about");
  expect(result.stdout).not.toContain("## Subroutine: phases/");
});

for (const route of ["prep", "finalize", "verify"]) {
  test(`handoff-schema admits ${route} handoff without the five per-site keys`, () => {
    expect(enforce(handoffPath(route), "write-satellite-content")).toEqual([]);
  });
}

test("handoff-schema admits the legacy mode per-site handoff", () => {
  expect(enforce(handoffPath("legacy"), "write-satellite-content")).toEqual([]);
});

test("handoff-schema refuses the legacy handoff missing persona_path", () => {
    const blocks = enforce(
      handoffPath("legacy-missing-persona"),
      "write-satellite-content"
    );
    expect(blocks.length).toBeGreaterThan(0);
    expect(
      blocks.some(
        (block) =>
          block.code === "handoff-schema-invalid" &&
          block.message.includes("persona_path")
    )
  ).toBe(true);
});

test("handoff-schema refuses a network route missing network_id", () => {
    const handoff = networkHandoff("admission-prep-no-id", "prep", {});
    const inputs = { ...(handoff.inputs as Record<string, unknown>) };
    delete inputs.network_id;
    const file = writeHandoff("prep-no-id", { ...handoff, inputs });
    const blocks = enforce(file, "write-satellite-content");
    expect(
      blocks.some(
        (block) =>
          block.code === "handoff-schema-invalid" &&
          block.message.includes("network_id")
      )
  ).toBe(true);
});

test("handoff-schema admits the batch handoff", () => {
  expect(enforce(handoffPath("batch"), "write-satellite-batch")).toEqual([]);
});
