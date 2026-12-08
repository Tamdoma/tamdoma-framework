// data-led-pr-campaign row of the blueprint-essentials walk (leaf
// blueprint-walk-rows).
//
// This blueprint's non-manual phases name the skill `blepsis`, which no
// registered skill resolves to: the leaf 03p-pr-skill-contracts that owns
// the skill contract does not exist in the repo. That is the demonstrated
// missing hook this row records — the driver's phase walker cannot walk an
// unregistered skill, so the row proves every surface that does not depend
// on it through the same real machinery:
//
//   1. the manual checkpoints (angle review, final review) arm, stop the
//      chain and refuse advance naming the checkpoint rule, exactly the
//      approval boundary research QA and final copy sit behind;
//   2. the PCC-DLPR-003 contract validator — the one hook that exists —
//      accepts the research-build handoff bound to the row's recorded
//      artifacts and refuses the same handoff with each contract input
//      missing.
//
// The campaign artifacts are the contract umbrella's own shapes: angle
// options, research bundle and research QA are the shipped filled examples,
// the rest are the runtime-pack template shapes completed with the sample
// campaign's facts.

import { afterAll, beforeAll, expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { getSkillByName } from '../../infrastructure/skill-registry';
import { validateHandoffSchema } from '../../validation/validate-handoff-schema';
import {
  prepareWalkRoot,
  finishWalkRoot,
  readBlueprintPhases,
  seedWalkPhase,
  walkCheckpointPhase,
  rowDataFolder,
  type WalkRowDef,
  type WalkRoot
} from './driver';

// Per-row stub state: script-execution's stub blepsis writes one shared
// tmp file by default, and parallel lane rows race it; isolate per spec.
process.env.SCRIPT_EXECUTION_STUB_STATE = process.env.SCRIPT_EXECUTION_STUB_STATE ?? '/tmp/bwstub-data-led-pr-campaign.json';


const row: WalkRowDef = {
  workspace: 'seo',
  blueprint: 'data-led-pr-campaign',
  bindings: {
    campaign_client: 'acme-health',
    campaign_period: '2026-06'
  }
};

const CAMPAIGN_ROOT = '.spec/workspaces/seo/data-led-pr-campaign/acme-health/2026-06/';
const BLUEPRINT_REF = '.claude/workspaces/seo/blueprints/data-led-pr-campaign.md';

let walk: WalkRoot;
let previousCwd: string;

beforeAll((): void => {
  previousCwd = process.cwd();
  walk = prepareWalkRoot();
});

afterAll((): void => {
  finishWalkRoot(walk, previousCwd);
});

function plantCampaignTree(): void {
  const dataDir = rowDataFolder(row);
  const dest = path.join(process.cwd(), CAMPAIGN_ROOT);
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(path.join(dataDir, 'campaign'))) {
    fs.copyFileSync(path.join(dataDir, 'campaign', entry), path.join(dest, entry));
  }
  // The recorded ideation browser-run evidence the PCC contract reads.
  const runDir = path.join(process.cwd(), '.spec/workspaces/seo/browser-automation/runs/2026-06');
  fs.mkdirSync(runDir, { recursive: true });
  fs.copyFileSync(path.join(dataDir, 'browser-run-manifest.json'), path.join(runDir, 'manifest.json'));
  fs.mkdirSync(path.join(process.cwd(), '.spec/orchestrator'), { recursive: true });
  fs.writeFileSync(path.join(process.cwd(), '.spec/orchestrator/checkpoints.md'), '# Checkpoints\n');
  fs.mkdirSync(path.join(process.cwd(), '.spec/shared/business'), { recursive: true });
}

function researchBuildHandoff(inputs: Record<string, string>): Record<string, unknown> {
  return {
    $schema: 'handoff-v1',
    id: 'walk-data-led-pr-campaign-pr-research-build',
    skill: 'blepsis',
    mode: 'blueprint',
    blueprint: BLUEPRINT_REF,
    phase: 'pr-research-build',
    objective: 'Build source-backed research evidence for the operator-approved data-led PR angle.',
    inputs,
    outputs: {
      log_path: '.spec/workspaces/seo/logs/testing/blepsis/2026-12-08-walk-pr-research-build.md',
      deliverable_dir: '/' + CAMPAIGN_ROOT
    },
    verified_inputs: Object.keys(inputs),
    user_confirmation: { proceed: true }
  };
}

test('data-led-pr-campaign row proves the checkpoint chain and the PCC contract the missing skill cannot carry', (): void => {
  plantCampaignTree();

  // The demonstrated missing hook: the blueprint's non-manual phases name
  // blepsis, and no registered skill resolves to that name. Every blepsis
  // phase of the blueprint hits this boundary; nothing below fakes past it.
  expect(getSkillByName('blepsis')).toBeNull();
  const phases = readBlueprintPhases(row.workspace, row.blueprint);
  const blepsisPhases = phases.filter((phase) => phase.skill === 'blepsis');
  expect(blepsisPhases.length).toBeGreaterThan(0);
  expect(blepsisPhases.length).toBe(phases.length - phases.filter((phase) => phase.skill === 'manual').length);

  // The manual checkpoints are the approval boundary: angle approval before
  // research build, final review after recording. Each arms on entry, stops
  // the chain awaiting the operator, advance refuses naming the checkpoint
  // rule, and the operator approval path resolves the gate forward.
  for (const phaseName of ['pr-angle-review', 'pr-final-review']) {
    const index = phases.findIndex((phase) => phase.name === phaseName);
    seedWalkPhase(row, phases[index], index);
    const record = walkCheckpointPhase(row, phases[index], index);
    console.log('[' + phaseName + ']', JSON.stringify({ notes: record.notes, advancedTo: record.advancedTo }));
    expect(record.notes.some((note) => note === 'advance refused naming checkpoint rule'), phaseName + ' advance refusal').toBe(true);
    expect(record.checkpointStopped, phaseName + ' gate stopped the chain').toBe(true);
  }

  // PCC-DLPR-003 is the live blocking contract the schema validator owns:
  // the research-build handoff carries the angle options, the operator
  // approved angle, the checkpoint approval log and the ideation browser
  // evidence, and validation accepts it exactly as bound.
  const boundInputs: Record<string, string> = {
    business_data_path: '.spec/shared/business/',
    angle_options_path: CAMPAIGN_ROOT + 'angle-options.md',
    selected_angle_path: CAMPAIGN_ROOT + 'selected-angle.md',
    checkpoint_approval_log_path: '.spec/orchestrator/checkpoints.md',
    ideation_evidence_path: '.spec/workspaces/seo/browser-automation/runs/2026-06/manifest.json'
  };
  const accepted = validateHandoffSchema(researchBuildHandoff(boundInputs) as never, 'blepsis');
  expect(accepted.errors, 'bound handoff errors').toEqual([]);
  expect(accepted.valid).toBe(true);

  // The contract refuses the same handoff with each contract input missing:
  // research findings cannot pass into final copy without QA's upstream
  // evidence chain — the gate brief criterion 2 names for this blueprint.
  for (const missingInput of ['selected_angle_path', 'checkpoint_approval_log_path', 'ideation_evidence_path']) {
    const inputs = { ...boundInputs };
    delete inputs[missingInput];
    const refused = validateHandoffSchema(researchBuildHandoff(inputs) as never, 'blepsis');
    expect(refused.valid, missingInput + ' omission refuses').toBe(false);
    expect(refused.errors.some((error) => error.includes('Missing required PCC-DLPR-003 input: ' + missingInput))).toBe(true);
  }

  // The durable deliverable references the recording phase attests: the
  // campaign runtime artifacts sit at the deliverable root the blueprint
  // declares, including the QA-approved research bundle and the final copy.
  for (const artifact of ['research-bundle.md', 'research-qa.md', 'press-release.md', 'research-article.md', 'journalist-pitch.md']) {
    expect(fs.existsSync(path.join(process.cwd(), CAMPAIGN_ROOT, artifact)), artifact + ' at the campaign root').toBe(true);
  }
  const qa = fs.readFileSync(path.join(process.cwd(), CAMPAIGN_ROOT, 'research-qa.md'), 'utf8');
  expect(qa).toContain('status: approved');
});
