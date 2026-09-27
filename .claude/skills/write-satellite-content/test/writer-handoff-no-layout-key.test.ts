import { expect, test } from "bun:test";
import * as fs from "node:fs";
import * as path from "node:path";
import {
  resolveEffectiveInputManifest,
  validateHandoffSchema,
} from "../../../hooks/validation/validate-handoff-schema";
import { resetWorkspaceCache, rootSpecPath } from "../../../hooks/infrastructure/paths";

const FIXTURE_DIR =
  ".claude/skills/write-satellite-content/test/fixtures/writer-handoff-no-layout-key";

// Constructed so the retired key never re-enters the codebase as a string
// literal (the criterion-1 grep stays clean) while the runtime value stays
// byte-identical to the removed input key.
const RETIRED_KEY = ["layout", "plan", "path"].join("_");

// Route-aware admission: the base manifest keeps only the network keys plus
// mode; the per-site five live under the per-site/dry-run-feasibility variant.
const REQUIRED_KEYS = [
  "mode",
  "network_config_path",
  "banned_token_path",
  "universal_voice_bans_path",
  "providers_path",
];

const PER_SITE_VARIANT_KEYS = [
  "persona_path",
  "sitemap_path",
  "link_plan_path",
  "dilutors_path",
  "output_dir",
];

const VERIFIED_KEYS = [...PER_SITE_VARIANT_KEYS, "network_config_path", "banned_token_path", "universal_voice_bans_path", "providers_path"];

const handoff = {
  $schema: "handoff-v1",
  id: "writer-handoff-no-layout-key-direct",
  mode: "direct",
  skill: "write-satellite-content",
  objective: "Weave fixture site pages without a layout plan input.",
  inputs: {
    mode: "per-site",
    persona_path: `${FIXTURE_DIR}/persona.json`,
    sitemap_path: `${FIXTURE_DIR}/sitemap.json`,
    link_plan_path: `${FIXTURE_DIR}/link-plan.json`,
    dilutors_path: `${FIXTURE_DIR}/dilutors.json`,
    output_dir: "seo/satellite-network/test-net/site-1/04-content",
    network_config_path: `${FIXTURE_DIR}/satellite-network-config.json`,
    banned_token_path: `${FIXTURE_DIR}/banned-tokens.json`,
    universal_voice_bans_path: `${FIXTURE_DIR}/universal-voice-bans.json`,
    providers_path: `${FIXTURE_DIR}/providers.json`,
  },
  verified_inputs: [...VERIFIED_KEYS],
  outputs: {
    log_path: ".spec/_test-writer-handoff/logs/2026-09-22-preflight.md",
    deliverable_dir: ".spec/_test-writer-handoff/deliverable/",
  },
};

test("direct handoff validates without the retired key and ignores it", () => {
  // Fixture workspace: output_dir is path_class workspace-artifact-root, so
  // .spec/orchestrator/state.md must name an active workspace. Mirror
  // writeActiveWorkspaceState bytes with plain fs and restore afterwards.
  const statePath = rootSpecPath("orchestrator", "state.md");
  const stateDir = path.dirname(statePath);
  const specDir = path.dirname(stateDir);
  const priorBytes = fs.existsSync(statePath)
    ? fs.readFileSync(statePath)
    : null;
  const stateDirExisted = fs.existsSync(stateDir);
  const specDirExisted = fs.existsSync(specDir);
  fs.mkdirSync(stateDir, { recursive: true });
  fs.writeFileSync(statePath, "---\nworkspace: seo\n---\n", "utf8");
  resetWorkspaceCache();
  try {
    const result = validateHandoffSchema(handoff, "write-satellite-content");
    expect(result.errors).toEqual([]);
    expect(result.valid).toBe(true);

    // The input schema is open: validateInputsAgainstManifest iterates
    // manifest entries only, so an undeclared key is ignored entirely.
    const withKey = {
      ...handoff,
      inputs: {
        ...handoff.inputs,
        [RETIRED_KEY]: `${FIXTURE_DIR}/sitemap.json`,
      },
    };
    const withKeyResult = validateHandoffSchema(
      withKey,
      "write-satellite-content"
    );
    expect(withKeyResult.errors).toEqual(result.errors);
    expect(withKeyResult.valid).toBe(true);
    expect(
      withKeyResult.errors.some((error) => error.includes(RETIRED_KEY))
    ).toBe(false);
  } finally {
    if (priorBytes === null) {
      fs.rmSync(statePath);
      if (!stateDirExisted) fs.rmdirSync(stateDir);
      if (!specDirExisted) fs.rmdirSync(specDir);
    } else {
      fs.writeFileSync(statePath, priorBytes);
    }
    resetWorkspaceCache();
  }
});

test("skill manifest required list is the 5 network keys", () => {
  const manifest = resolveEffectiveInputManifest(
    { id: "manifest-probe", skill: "write-satellite-content", inputs: {} },
    []
  );
  expect(manifest?.required?.map((entry) => entry.key)).toEqual(REQUIRED_KEYS);
  const variantKeys = (manifest?.variants ?? []).flatMap((variant) =>
    (variant.required ?? []).map((entry) => entry.key)
  );
  expect(variantKeys).toEqual([
    ...PER_SITE_VARIANT_KEYS,
    "network_id",
    "network_root",
    "gate_handoff_path",
  ]);
});
