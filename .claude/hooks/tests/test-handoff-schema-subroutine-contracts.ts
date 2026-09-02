#!/usr/bin/env bun
/**
 * Handoff Schema Subroutine Contract Validation Tests
 *
 * Tests effective manifest resolution in validate-handoff-schema.ts:
 * - Structure A (subroutine frontmatter with inputs) uses the subroutine manifest
 * - Structure A-partial (frontmatter without inputs) falls through to the skill manifest
 * - Structure B (no frontmatter) falls through to the skill manifest
 * - Handoff with plural subroutines for skill without manifest passes
 *
 * Reads the actual subroutine files to stay aligned with the source of truth.
 */

import * as fs from 'fs';
import * as path from 'path';
import { createTempProjectRoot } from './harness/temp-project-root';
import type { NormalizedInvocation, ParsedHandoff } from '../types';
import type { ParsedPhase } from '../infrastructure/phase-actor';
import type { ResumeStateFrontmatter } from '../validation/freshness-predicates';
import { test, finish } from './harness/test-harness';
import { assertEqual, assertTrue } from './harness/asserts';

const sourceRoot = path.resolve(__dirname, '../../..');
const project = createTempProjectRoot('handoff-schema-subroutine-contracts-');
const tempRoot = project.root;
for (const subtree of [['skills'], ['schemas'], ['workflow'], ['workspaces'], ['extensions']]) {
  fs.cpSync(
    path.join(sourceRoot, '.claude', ...subtree),
    path.join(tempRoot, '.claude', ...subtree),
    { recursive: true }
  );
}

const {
  createHandoffValidationContext,
  resolveInPhaseInputKeys,
  subroutineFileExists,
  validateHandoffSchema,
  validateNoFillInputValue
} = require('../validation/validate-handoff-schema') as typeof import('../validation/validate-handoff-schema');
const {
  predicateParkedHandoffRole,
  sha256Digest
} = require('../validation/freshness-predicates') as typeof import('../validation/freshness-predicates');
const {
  finalizeProvisionalSpawnAdmission,
  recordProvisionalSpawnAdmission,
  resetState
} = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
const { isActiveNamedWorkspaceArtifactPath } = require('../infrastructure/path-security') as typeof import('../infrastructure/path-security');
const {
  canonicalSubroutineMarkdownFiles,
  loadSubroutineHandoffOutputMode
} = require('../infrastructure/subroutine-registry') as typeof import('../infrastructure/subroutine-registry');
const { getSkillRegistry, getSkillContextLoadingContract } = require('../infrastructure/skill-registry') as typeof import('../infrastructure/skill-registry');
const {
  checkSubroutineOutputPosture,
  scanLiveSubroutineOutputPostures
} = require('../validation/validate-subroutine-output-posture') as typeof import('../validation/validate-subroutine-output-posture');
const libraryInjectionRule = require('../infrastructure/enforcement/rules/library-injection').default;
const { extractFrontmatter, isFrontmatterError } = require('../infrastructure/frontmatter-utils');
const { repoRoot, rootSpecPath } = require('../infrastructure/paths');
const pathsModule = require('../infrastructure/paths') as { resetWorkspaceCache: () => void };
const {
  resolvedEffectivePhases,
  writeActiveWorkspaceState
} = require('./harness/state-fixtures') as typeof import('./harness/state-fixtures');
const ROOT_STATE_PATH = rootSpecPath('orchestrator', 'state.md');
const WORKSPACE_STATE_PATH = rootSpecPath('workspaces', 'website', 'orchestrator', 'state.md');

function writeBlueprintState(): void {
  writeActiveWorkspaceState(ROOT_STATE_PATH, 'website');
  fs.mkdirSync(path.dirname(WORKSPACE_STATE_PATH), { recursive: true });
  fs.writeFileSync(WORKSPACE_STATE_PATH, `---
mode: blueprint
blueprint: website/local-business-website
phase: seo-planning
current_phase_index: 4
selected_extension_ids: []
---
`, 'utf8');
  pathsModule.resetWorkspaceCache();
}

function writeWorkspaceState(workspace: string | null): void {
  writeActiveWorkspaceState(ROOT_STATE_PATH, workspace);
}

function cleanupFixture(): void {
  pathsModule.resetWorkspaceCache();
  project.cleanup();
}

function assertContains(haystack: string[], needle: string, msg: string): void {
  const found = haystack.some((s: string) => s.includes(needle));
  if (!found) {
    throw new Error(`${msg}: expected errors to contain "${needle}", got: ${JSON.stringify(haystack)}`);
  }
}

function assertWarningContains(haystack: string[], needle: string, msg: string): void {
  const found = haystack.some((s: string) => s.includes(needle));
  if (!found) {
    throw new Error(`${msg}: expected warnings to contain "${needle}", got: ${JSON.stringify(haystack)}`);
  }
}

function assertNotContains(haystack: string[], needle: string, msg: string): void {
  const found = haystack.some((s: string) => s.includes(needle));
  if (found) {
    throw new Error(`${msg}: expected errors NOT to contain "${needle}", got: ${JSON.stringify(haystack)}`);
  }
}

interface ParsedInput {
  key: string;
  type: string;
  description: string;
}

interface ParsedOutputWritten {
  path: string;
  description: string;
  ownership: string | null;
}

type ParkDispatchRole = 'armed_gate' | 'reentry_reference';
type ParkDispatchTargetState = 'omitted' | 'non-empty';
type ParkDispatchDeclarationState = 'none' | 'declared';

interface ParkDispatchEncodingCase {
  mode: 'blueprint' | 'direct';
  targets: ParkDispatchTargetState;
  declaration: ParkDispatchDeclarationState;
  expectedDispatchValid: boolean;
  expectedDiagnostic: string | null;
}

const PARK_DISPATCH_BLUEPRINT = 'website/park-dispatch-fixture';
const PARK_DISPATCH_PHASE = 'park-dispatch-phase';
const PARK_DISPATCH_SKILL = 'test-park-dispatch-fixture';
const PARK_DISPATCH_TARGETS = ['phases/fixture-target'];
const PARK_DISPATCH_PHASE_BASE = {
  name: PARK_DISPATCH_PHASE,
  skill: PARK_DISPATCH_SKILL,
  checkpoint: false,
  actor: 'skill',
  scope: null,
  parallelizable: false,
  parallel_with: null
} satisfies ParsedPhase;
const PARK_DISPATCH_ROLES: ParkDispatchRole[] = ['armed_gate', 'reentry_reference'];
const PARK_DISPATCH_ENCODINGS: ParkDispatchEncodingCase[] = [
  { mode: 'blueprint', targets: 'omitted', declaration: 'none', expectedDispatchValid: true, expectedDiagnostic: null },
  { mode: 'blueprint', targets: 'non-empty', declaration: 'none', expectedDispatchValid: false, expectedDiagnostic: 'handoff-subroutines-without-phase-controller' },
  { mode: 'blueprint', targets: 'omitted', declaration: 'declared', expectedDispatchValid: false, expectedDiagnostic: 'phase-subroutines-not-carried' },
  { mode: 'blueprint', targets: 'non-empty', declaration: 'declared', expectedDispatchValid: true, expectedDiagnostic: null },
  { mode: 'direct', targets: 'omitted', declaration: 'none', expectedDispatchValid: true, expectedDiagnostic: null },
  { mode: 'direct', targets: 'non-empty', declaration: 'none', expectedDispatchValid: true, expectedDiagnostic: null },
  { mode: 'direct', targets: 'omitted', declaration: 'declared', expectedDispatchValid: true, expectedDiagnostic: null },
  { mode: 'direct', targets: 'non-empty', declaration: 'declared', expectedDispatchValid: true, expectedDiagnostic: null }
];

function parseSubroutineRequiredInputs(skillName: string, subroutineId: string): ParsedInput[] {
  const subroutinePath = path.join(repoRoot(), '.claude', 'skills', skillName, 'subroutines', `${subroutineId}.md`);

  if (!fs.existsSync(subroutinePath)) {
    throw new Error(`Subroutine file not found: ${subroutinePath}`);
  }

  const content = fs.readFileSync(subroutinePath, 'utf8');
  const fm = extractFrontmatter(content);
  if (!fm || isFrontmatterError(fm)) {
    throw new Error(`No valid YAML frontmatter found in: ${subroutinePath}`);
  }

  if (!fm.inputs || typeof fm.inputs !== 'object' || !Array.isArray(fm.inputs.required)) {
    throw new Error(`No required inputs block found in: ${subroutinePath}`);
  }

  const inputs = (fm.inputs.required as Array<Record<string, unknown>>)
    .filter(entry => typeof entry?.key === 'string' && typeof entry?.type === 'string')
    .map(entry => ({
      key: entry.key as string,
      type: entry.type as string,
      description: typeof entry.description === 'string' ? entry.description : 'no description'
    }));

  if (inputs.length === 0) {
    throw new Error(`No required inputs parsed from: ${subroutinePath}`);
  }

  return inputs;
}

function parseSubroutineOutputsWritten(skillName: string, subroutineId: string): ParsedOutputWritten[] {
  const subroutinePath = path.join(repoRoot(), '.claude', 'skills', skillName, 'subroutines', `${subroutineId}.md`);

  if (!fs.existsSync(subroutinePath)) {
    throw new Error(`Subroutine file not found: ${subroutinePath}`);
  }

  const content = fs.readFileSync(subroutinePath, 'utf8');
  const fm = extractFrontmatter(content);
  if (!fm || isFrontmatterError(fm)) {
    throw new Error(`No valid YAML frontmatter found in: ${subroutinePath}`);
  }

  if (!Array.isArray((fm as any).outputs_written)) {
    throw new Error(`No outputs_written block found in: ${subroutinePath}`);
  }

  return ((fm as any).outputs_written as Array<Record<string, unknown>>)
    .filter(entry => typeof entry?.path === 'string' && typeof entry?.description === 'string')
    .map(entry => ({
      path: entry.path as string,
      description: entry.description as string,
      ownership: typeof entry.ownership === 'string' ? entry.ownership : null
    }));
}

const TEST_DIR = rootSpecPath('_test-subroutine-contracts');
const SHARED_BUSINESS_DIR = rootSpecPath('shared', 'business');

function setupTestDir(): void {
  if (!fs.existsSync(TEST_DIR)) {
    fs.mkdirSync(TEST_DIR, { recursive: true });
  }
  if (!fs.existsSync(SHARED_BUSINESS_DIR)) {
    fs.mkdirSync(SHARED_BUSINESS_DIR, { recursive: true });
  }
}

function createPlaceholder(name: string): string {
  const filePath = path.join(TEST_DIR, name);
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, `# placeholder for ${name}\n`, 'utf8');
  }
  return `.spec/_test-subroutine-contracts/${name}`;
}

function createPlaceholderDir(name: string): string {
  const dirPath = path.join(TEST_DIR, name);
  fs.mkdirSync(dirPath, { recursive: true });
  return `.spec/_test-subroutine-contracts/${name}/`;
}

function runParkDispatchCell(encoding: ParkDispatchEncodingCase, role: ParkDispatchRole): void {
  const label = `mode=${encoding.mode} targets=${encoding.targets} declaration=${encoding.declaration} role=${role}`;
  const id = `park-${encoding.mode}-${encoding.targets}-${encoding.declaration}-${role}`;
  const phase = {
    ...PARK_DISPATCH_PHASE_BASE,
    ...(encoding.declaration === 'declared' ? { subroutines: [...PARK_DISPATCH_TARGETS] } : {})
  } satisfies ParsedPhase;
  const handoff = {
    $schema: 'handoff-v1',
    id,
    skill: PARK_DISPATCH_SKILL,
    mode: encoding.mode,
    blueprint: PARK_DISPATCH_BLUEPRINT,
    phase: PARK_DISPATCH_PHASE,
    objective: 'Verify dispatch-valid handoff shapes remain parkable.',
    inputs: {},
    outputs: { deliverable_path: `.spec/testing/deliverables/${id}.md`, log_path: `.spec/testing/logs/${id}.md` },
    ...(encoding.targets === 'non-empty' ? { subroutines: [...PARK_DISPATCH_TARGETS] } : {}),
    ...(role === 'armed_gate' ? { user_confirmation: { proceed: false } } : {})
  } satisfies ParsedHandoff;
  const candidatePath = `.spec/workspaces/website/orchestrator/handoffs/${id}.json`;
  const candidateContent = `${JSON.stringify(handoff, null, 2)}\n`;
  const absoluteCandidatePath = path.join(tempRoot, candidatePath);
  fs.mkdirSync(path.dirname(absoluteCandidatePath), { recursive: true });
  fs.writeFileSync(absoluteCandidatePath, candidateContent, 'utf8');
  if (role === 'reentry_reference') {
    recordProvisionalSpawnAdmission({ handoffId: id, source: 'confirmed-gate' });
    finalizeProvisionalSpawnAdmission(id);
  }
  const context = createHandoffValidationContext(() => resolvedEffectivePhases(PARK_DISPATCH_BLUEPRINT, [phase]));
  const dispatch = validateHandoffSchema(handoff, PARK_DISPATCH_SKILL, context);
  assertEqual(dispatch.valid, encoding.expectedDispatchValid, `${label}: unexpected dispatch verdict: ${JSON.stringify(dispatch.errors)}`);
  if (encoding.expectedDiagnostic !== null) {
    assertContains(dispatch.errors, encoding.expectedDiagnostic, `${label}: continuity diagnostic`);
  }
  const resumeState = {
    prepared_at: '2026-08-07T00:00:00.000Z',
    parked_handoff_role: role,
    last_green_verdicts: [],
    next_phase_handoff_path: candidatePath,
    next_phase_handoff_digest: sha256Digest(candidateContent)
  } satisfies ResumeStateFrontmatter;
  const park = predicateParkedHandoffRole(resumeState);
  assertTrue(!dispatch.valid || park.ok, `${label}: dispatch-valid handoff was not parkable: ${JSON.stringify(park)}`);
}

function cleanupTestDir(): void {
  if (fs.existsSync(TEST_DIR)) {
    fs.rmSync(TEST_DIR, { recursive: true, force: true });
  }
}

const TEMP_CONFLICT_SUBROUTINE = path.join(
  repoRoot(),
  '.claude',
  'skills',
  'design-create-design-system',
  'subroutines',
  'finalize',
  'workspace-conflict-test.md'
);

function writeConflictSubroutine(): void {
  fs.writeFileSync(TEMP_CONFLICT_SUBROUTINE, `---
name: finalize/workspace-conflict-test
parent_skill: design-create-design-system
description: Temporary test subroutine with workspace ownership.
outputs_written:
  - path: "[output_path]"
    description: Temporary conflicting ownership target
    ownership: workspace
---

# Temporary Test Subroutine
`, 'utf8');
}

function cleanupConflictSubroutine(): void {
  fs.rmSync(TEMP_CONFLICT_SUBROUTINE, { force: true });
}

const PARITY_SUBROUTINE_IDS: string[] = [
  'report/parity-directory-test',
  'report/parity-placeholder-test',
  'report/parity-unparseable-test'
];
const MALFORMED_OUTPUT_MODE_SUBROUTINE = 'connectors/malformed-output-mode-test';
const PROVENANCE_SUBROUTINE_IDS = [
  'validation/provenance-producer-test',
  'validation/provenance-consumer-test',
  'validation/provenance-directory-test',
  'validation/provenance-placeholder-test',
  'validation/provenance-precondition-test',
  'validation/provenance-variant-test',
  'validation/provenance-unparseable-test'
];

function paritySubroutinePath(subroutineId: string): string {
  return path.join(
    repoRoot(),
    '.claude',
    'skills',
    'test-audit-journey-strategy',
    'subroutines',
    `${subroutineId}.md`
  );
}

function writeParitySubroutine(subroutineId: string, outputsWrittenPath: string): void {
  const filePath = paritySubroutinePath(subroutineId);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `---
name: ${subroutineId}
parent_skill: test-audit-journey-strategy
description: Temporary parity test subroutine.
outputs_written:
  - path: "${outputsWrittenPath}"
    description: Temporary parity output
---

# Temporary Parity Test Subroutine
`, 'utf8');
}

function writeUnparseableParitySubroutine(): void {
  const filePath = paritySubroutinePath('report/parity-unparseable-test');
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `---
name: report/parity-unparseable-test
outputs_written:
  - path: "[client_slug]/report.md"
    description: "missing close quote
---

# Temporary Unparseable Parity Test Subroutine
`, 'utf8');
}

function cleanupParitySubroutines(): void {
  for (const subroutineId of PARITY_SUBROUTINE_IDS) {
    fs.rmSync(paritySubroutinePath(subroutineId), { force: true });
  }
}

function writeProvenanceSubroutine(subroutineId: string, inputs: string, outputPath?: string): void {
  const filePath = path.join(repoRoot(), '.claude', 'skills', 'test-audit-technical-seo', 'subroutines', `${subroutineId}.md`);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `---
name: ${subroutineId}
parent_skill: test-audit-technical-seo
inputs:
${inputs}
${outputPath === undefined ? '' : `outputs_written:\n  - path: "${outputPath}"\n` }---

# Provenance Fixture
`, 'utf8');
}

function writeUnparseableProvenanceSubroutine(): void {
  const filePath = path.join(repoRoot(), '.claude', 'skills', 'test-audit-technical-seo', 'subroutines', 'validation/provenance-unparseable-test.md');
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `---
name: validation/provenance-unparseable-test
inputs:
  required:
    - key: deliverable_dir
      type: path
outputs_written:
  - path: "[deliverable_dir]/findings.json"
    description: "missing close quote
---

# Provenance Fixture
`, 'utf8');
}

function cleanupProvenanceSubroutines(): void {
  for (const subroutineId of PROVENANCE_SUBROUTINE_IDS) {
    fs.rmSync(path.join(repoRoot(), '.claude', 'skills', 'test-audit-technical-seo', 'subroutines', `${subroutineId}.md`), { force: true });
  }
}

function makeProvenanceHandoff(subroutines: string[], inputOverrides: Record<string, unknown> = {}): HandoffObject {
  const deliverableDir = createPlaceholderDir('provenance').replace(/\/$/, '');
  const externalPath = createPlaceholder('provenance-external.json');
  const findingsPath = `${deliverableDir}/findings.json`;
  return {
    $schema: 'handoff-v1',
    id: 'in-phase-provenance',
    skill: 'test-audit-technical-seo',
    mode: 'direct',
    subroutines,
    inputs: { deliverable_dir: deliverableDir, findings_path: findingsPath, external_path: externalPath, ...inputOverrides },
    outputs: { log_path: '.spec/_test-subroutine-contracts/provenance.log', deliverable_path: findingsPath },
    verified_inputs: ['deliverable_dir', 'findings_path', 'external_path'],
    user_confirmation: { proceed: true }
  };
}

function writeMalformedOutputModeSubroutine(): void {
  const filePath = path.join(
    repoRoot(),
    '.claude',
    'skills',
    'dev-lens-connector',
    'subroutines',
    `${MALFORMED_OUTPUT_MODE_SUBROUTINE}.md`
  );
  fs.writeFileSync(filePath, `---
name: ${MALFORMED_OUTPUT_MODE_SUBROUTINE}
parent_skill: dev-lens-connector
handoff_output_mode: logs-only
inputs:
  required: []
---

# Malformed Output Mode Test
`, 'utf8');
}

function cleanupMalformedOutputModeSubroutine(): void {
  fs.rmSync(path.join(
    repoRoot(),
    '.claude',
    'skills',
    'dev-lens-connector',
    'subroutines',
    `${MALFORMED_OUTPUT_MODE_SUBROUTINE}.md`
  ), { force: true });
}

const SKILL_NAME = 'write-content';
const STRUCTURE_A_SUBROUTINE_ID = 'prep/extract-unit-specs';
const STRUCTURE_A_PARTIAL_SUBROUTINE_ID = 'units/core-homepage';
const STRUCTURE_B_SUBROUTINE_ID = 'conversion/cta-vectorization';
const FAKE_SKILL_NAME = 'test-subroutine-stub';
const OUTPUTS_WRITTEN_SKILL = 'arch-create-wireframe';
const OUTPUTS_WRITTEN_SUBROUTINE_ID = 'finalize/wireframe-merge';
const SHARED_OUTPUTS_WRITTEN_SKILL = 'design-create-design-system';
const SHARED_OUTPUTS_WRITTEN_SUBROUTINE_ID = 'finalize/brand-tokens';
const CANONICAL_PARTITION_CASES: Array<{ skill: string; subroutine: string }> = [
  { skill: 'dev-build-astro', subroutine: 'phases/mockup-analysis' },
  { skill: 'dev-build-astro', subroutine: 'analytics/apply-config' },
  { skill: 'dev-build-astro', subroutine: 'targeted/apply-change' },
  { skill: 'write-content', subroutine: 'units/service-page' },
  { skill: 'write-content', subroutine: 'batch/batch-writer' },
  { skill: 'design-create-design-system', subroutine: 'finalize/brand-tokens' },
  { skill: 'test-verify', subroutine: 'verify/component-coverage' }
];

function makeSubroutineHandoff(
  requiredInputs: ParsedInput[],
  inputOverrides: Record<string, unknown> = {},
  handoffOverrides: Record<string, unknown> = {},
  includeVerifiedInputs = true
): Record<string, unknown> {
  const inputs: Record<string, unknown> = {};
  const verifiedInputs: string[] = [];

  for (const input of requiredInputs) {
    if (input.type === 'path') {
      inputs[input.key] = createPlaceholder(`${input.key}.md`);
      verifiedInputs.push(input.key);
    } else if (input.type === 'string') {
      inputs[input.key] = `test-value-for-${input.key}`;
    } else {
      inputs[input.key] = `test-value-for-${input.key}`;
    }
  }

  inputs['business_data_path'] = '.spec/shared/business/';

  for (const [key, value] of Object.entries(inputOverrides)) {
    if (value === undefined) {
      delete inputs[key];
      continue;
    }
    inputs[key] = value;
  }

  return {
    $schema: 'handoff-v1',
    id: 'subroutine-structure-a',
    skill: SKILL_NAME,
    mode: 'direct',
    subroutines: [STRUCTURE_A_SUBROUTINE_ID],
    inputs,
    outputs: {
      deliverable_dir: '.spec/writing/deliverables/test-subroutine-contracts/',
      log_path: '.spec/writing/logs/write-content/test-subroutine.md'
    },
    ...(includeVerifiedInputs ? { verified_inputs: verifiedInputs } : {}),
    user_confirmation: { proceed: true },
    ...handoffOverrides
  };
}

function makeSkillManifestHandoff(inputOverrides: Record<string, unknown> = {}): Record<string, unknown> {
  const inputs: Record<string, unknown> = {
    output_path: createPlaceholder('output-path-dir.md'),
    ia_path: createPlaceholder('ia-deliverable.md'),
    wireframes_path: createPlaceholder('wireframes-dir.md'),
    business_data_path: '.spec/shared/business/'
  };

  for (const [key, value] of Object.entries(inputOverrides)) {
    if (value === undefined) {
      delete inputs[key];
      continue;
    }
    inputs[key] = value;
  }

  return {
    $schema: 'handoff-v1',
    id: 'subroutine-skill-manifest',
    skill: SKILL_NAME,
    mode: 'direct',
    inputs,
    outputs: {
      deliverable_dir: '.spec/writing/deliverables/test-subroutine-contracts/',
      log_path: '.spec/writing/logs/write-content/test-subroutine.md'
    },
    user_confirmation: { proceed: true }
  };
}

function makeFallbackSubroutineHandoff(subroutineId: string, inputOverrides: Record<string, unknown> = {}): Record<string, unknown> {
  const handoff = makeSkillManifestHandoff(inputOverrides);
  (handoff as any).subroutines = [subroutineId];
  (handoff as any).verified_inputs = ['output_path', 'ia_path', 'wireframes_path'];
  return handoff;
}

function makeFakeSkillHandoff(): Record<string, unknown> {
  return {
    $schema: 'handoff-v1',
    id: 'subroutine-fake-skill',
    skill: FAKE_SKILL_NAME,
    mode: 'direct',
    subroutines: ['prep/some-subroutine'],
    inputs: {
      some_input: 'some-value'
    },
    outputs: {
      deliverable_dir: '.spec/test/deliverables/',
      log_path: '.spec/test/logs/test.md'
    },
    user_confirmation: { proceed: true }
  };
}

type OutputPathKey = 'log_path' | 'deliverable_path' | 'deliverable_dir';

function makeOutputPathPolicyHandoff(key: OutputPathKey, value: string): Record<string, unknown> {
  const outputs: Record<string, string> = {
    log_path: '.spec/test/logs/path-policy.md',
    deliverable_path: '.spec/test/deliverables/path-policy.md'
  };
  if (key === 'deliverable_dir') {
    delete outputs.deliverable_path;
  }
  outputs[key] = value;

  return {
    $schema: 'handoff-v1',
    id: `output-path-policy-${key}`,
    skill: FAKE_SKILL_NAME,
    mode: 'direct',
    inputs: {},
    outputs,
    user_confirmation: { proceed: true }
  };
}

function makeLensOutputPostureHandoff(subroutines: unknown): Record<string, unknown> {
  return {
    $schema: 'handoff-v1',
    id: 'lens-output-posture',
    skill: 'dev-lens-connector',
    mode: 'direct',
    objective: 'Validate Lens output posture.',
    subroutines,
    inputs: {},
    outputs: {
      log_path: '.spec/development/logs/dev-lens-connector/posture.md'
    },
    user_confirmation: { proceed: true }
  };
}

function makeLogSkillPostureHandoff(skill: string, subroutines?: unknown): Record<string, unknown> {
  return {
    $schema: 'handoff-v1',
    id: `${skill}-output-posture`,
    skill,
    mode: 'direct',
    ...(subroutines === undefined ? {} : { subroutines }),
    inputs: {},
    outputs: {
      log_path: `.spec/administration/logs/${skill}/posture.md`
    },
    user_confirmation: { proceed: true }
  };
}

function makeAstroArtifactRootHandoff(outputPath: string, subroutines?: string[]): Record<string, unknown> {
  return {
    $schema: 'handoff-v1',
    id: 'workspace-artifact-root',
    skill: 'dev-build-astro',
    mode: 'direct',
    ...(subroutines ? { subroutines } : {}),
    inputs: {
      output_path: outputPath,
      project_name: 'test-project'
    },
    outputs: {
      deliverable_dir: '.spec/development/deliverables/test-subroutine-contracts/',
      log_path: '.spec/development/logs/dev-build-astro/test.md'
    },
    verified_inputs: ['output_path'],
    user_confirmation: { proceed: true }
  };
}

function makePagesDeployHandoff(networkRoot?: string): Record<string, unknown> {
  return {
    $schema: 'handoff-v1',
    id: 'workspace-artifact-root-optional',
    skill: 'dev-cf-pages-deploy',
    mode: 'direct',
    inputs: {
      deploy_mode: 'satellite',
      site_id: 'site-1',
      site_root: 'website/network/site-1',
      network_config_path: createPlaceholder('network-config.json'),
      ledger_path: createPlaceholder('ledger.json'),
      ...(networkRoot ? { network_root: networkRoot } : {})
    },
    outputs: {
      deliverable_path: '.spec/development/deliverables/test-subroutine-contracts/deploy.json',
      log_path: '.spec/development/logs/dev-cf-pages-deploy/test.md'
    },
    verified_inputs: [
      'site_root',
      'network_config_path',
      'ledger_path',
      ...(networkRoot ? ['network_root'] : [])
    ],
    user_confirmation: { proceed: true }
  };
}

function makeJourneyStrategyHandoff(
  subroutines: string[],
  outputs: Record<string, unknown>,
  inputOverrides: Record<string, unknown> = {}
): Record<string, unknown> {
  const runPath = createPlaceholderDir('journey-strategy-acme');
  return {
    $schema: 'handoff-v1',
    id: `journey-strategy-${subroutines.join('-')}`,
    skill: 'test-audit-journey-strategy',
    mode: 'direct',
    subroutines,
    inputs: {
      scope: 'report',
      client_slug: 'acme',
      run_path: runPath,
      business_data_path: '.spec/shared/business/',
      ...inputOverrides
    },
    outputs: {
      log_path: '.spec/workspaces/strategy/logs/test-audit-journey-strategy/parity.md',
      ...outputs
    },
    verified_inputs: ['run_path'],
    user_confirmation: { proceed: true }
  };
}

console.log('Handoff Schema Subroutine Contract Validation Tests');
console.log('====================================================');
console.log('');

setupTestDir();
process.on('exit', cleanupConflictSubroutine);
process.on('exit', cleanupParitySubroutines);
process.on('exit', cleanupMalformedOutputModeSubroutine);

let subroutineRequiredInputs: ParsedInput[];
let outputsWrittenEntries: ParsedOutputWritten[];
let sharedOutputsWrittenEntries: ParsedOutputWritten[];
try {
  subroutineRequiredInputs = parseSubroutineRequiredInputs(SKILL_NAME, STRUCTURE_A_SUBROUTINE_ID);
  console.log(`Parsed ${subroutineRequiredInputs.length} required inputs from ${SKILL_NAME}/${STRUCTURE_A_SUBROUTINE_ID}:`);
  for (const input of subroutineRequiredInputs) {
    console.log(`  - ${input.key} (${input.type}): ${input.description}`);
  }
  console.log('');

  outputsWrittenEntries = parseSubroutineOutputsWritten(OUTPUTS_WRITTEN_SKILL, OUTPUTS_WRITTEN_SUBROUTINE_ID);
  console.log(`Parsed ${outputsWrittenEntries.length} outputs_written entries from ${OUTPUTS_WRITTEN_SKILL}/${OUTPUTS_WRITTEN_SUBROUTINE_ID}`);
  sharedOutputsWrittenEntries = parseSubroutineOutputsWritten(SHARED_OUTPUTS_WRITTEN_SKILL, SHARED_OUTPUTS_WRITTEN_SUBROUTINE_ID);
  console.log(`Parsed ${sharedOutputsWrittenEntries.length} outputs_written entries from ${SHARED_OUTPUTS_WRITTEN_SKILL}/${SHARED_OUTPUTS_WRITTEN_SUBROUTINE_ID}`);
} catch (e) {
  console.log(`FATAL: Could not parse subroutine file: ${(e as Error).message}`);
  cleanupTestDir();
  cleanupFixture();
  process.exit(1);
}

test('structure A subroutine declares at least 3 required inputs', () => {
  assertTrue(subroutineRequiredInputs.length >= 3, `Expected at least 3 required inputs, got ${subroutineRequiredInputs.length}`);
});

test('outputs_written frontmatter accepts omitted ownership on project-local subroutines', () => {
  assertTrue(outputsWrittenEntries.length >= 1, 'Expected at least one outputs_written entry');
  assertEqual(outputsWrittenEntries[0].ownership, null, 'Expected omitted ownership on project-local outputs_written entry');
});

test('real brand-tokens subroutine opts into shared ownership', () => {
  assertTrue(sharedOutputsWrittenEntries.length >= 1, 'Expected at least one shared outputs_written entry');
  assertEqual(sharedOutputsWrittenEntries[0].ownership, 'shared', 'Expected shared ownership on real brand-tokens output');
});

test('handoff output mode loader distinguishes explicit log-only and absent default', () => {
  assertEqual(
    loadSubroutineHandoffOutputMode('dev-lens-connector', 'connectors/doctor').status,
    'log-only',
    'Doctor should declare explicit log-only posture'
  );
  assertEqual(
    loadSubroutineHandoffOutputMode('dev-lens-connector', 'connectors/provision').status,
    'absent-default',
    'Provision should retain the default deliverable posture'
  );
  assertEqual(
    loadSubroutineHandoffOutputMode('dev-lens-connector', 'connectors/not-present').status,
    'file-missing',
    'Missing subroutine should retain a distinct loader outcome'
  );
});

test('only a non-empty all-log-only selection exempts the handoff deliverable', () => {
  const logOnly = validateHandoffSchema(
    makeLensOutputPostureHandoff(['connectors/doctor']),
    'dev-lens-connector'
  );
  assertNotContains(logOnly.errors, 'Missing outputs.deliverable_path', 'Explicit all-log-only selection should exempt the deliverable');

  for (const [label, selection] of [
    ['empty', []],
    ['mixed', ['connectors/doctor', 'connectors/provision']],
    ['malformed selection', 'connectors/doctor'],
    ['undeclared', ['connectors/not-present']]
  ] as const) {
    const result = validateHandoffSchema(makeLensOutputPostureHandoff(selection), 'dev-lens-connector');
    assertContains(result.errors, 'Missing outputs.deliverable_path', `${label} selection should keep the deliverable requirement`);
  }

  const batch = makeLensOutputPostureHandoff(['connectors/doctor']);
  batch.work = { items: ['fixture'] };
  batch.outputs.deliverable_path = '.spec/development/deliverables/lens-posture/result.md';
  const batchResult = validateHandoffSchema(batch, 'dev-lens-connector');
  assertContains(batchResult.errors, 'work.items requires outputs.deliverable_dir', 'Batch requirements should remain unchanged');
  assertContains(batchResult.errors, 'Do not use outputs.deliverable_path with work.items', 'Batch deliverable_path prohibition should remain below the selected-target exemption');
});

const CATALOG_FREE_LOG_SKILLS: string[] = [
  'admin-activate-partner',
  'admin-activate-workspace',
  'admin-apply-framework-update',
  'admin-create-resume-state',
  'admin-design-mini-blueprint',
  'admin-satellite-approve',
  'admin-satellite-help',
  'admin-satellite-mark-handoff',
  'admin-satellite-reject',
  'admin-satellite-resume',
  'admin-satellite-status'
];

test('catalog-free log skill membership is pinned to the eleven reviewed admin skills', () => {
  const catalogSkills = new Set(canonicalSubroutineMarkdownFiles(tempRoot).map((entry) => entry.skill));
  const actual = getSkillRegistry().skills
    .filter((skill) => skill.outputType === 'log' && !catalogSkills.has(skill.name))
    .map((skill) => skill.name)
    .sort();
  assertEqual(JSON.stringify(actual), JSON.stringify(CATALOG_FREE_LOG_SKILLS), 'Catalog-free log skill membership changed');
});

test('no-selection posture exempts only catalog-free log skills', () => {
  for (const skill of CATALOG_FREE_LOG_SKILLS) {
    const result = validateHandoffSchema(makeLogSkillPostureHandoff(skill), skill);
    assertNotContains(result.errors, 'Missing outputs.deliverable_path', `${skill} membership should exempt the deliverable`);
  }

  for (const skill of ['dev-build-astro', 'test-verify', 'test-content-quality']) {
    const result = validateHandoffSchema(makeLogSkillPostureHandoff(skill), skill);
    assertContains(result.errors, 'Missing outputs.deliverable_path', `${skill} catalog should retain the deliverable requirement`);
  }
});

test('empty and non-Markdown catalog entries do not revoke no-selection log posture', () => {
  const catalogRoot = path.join(repoRoot(), '.claude', 'skills', 'admin-activate-workspace', 'subroutines');
  fs.mkdirSync(path.join(catalogRoot, 'nested'), { recursive: true });
  fs.writeFileSync(path.join(catalogRoot, 'nested', 'README.txt'), 'not canonical\n', 'utf8');
  try {
    const result = validateHandoffSchema(makeLogSkillPostureHandoff('admin-activate-workspace'), 'admin-activate-workspace');
    assertNotContains(result.errors, 'Missing outputs.deliverable_path', 'Empty and non-Markdown entries should remain catalog-free');
  } finally {
    fs.rmSync(catalogRoot, { recursive: true, force: true });
  }
});

test('a nested canonical Markdown file revokes no-selection log posture', () => {
  const catalogRoot = path.join(repoRoot(), '.claude', 'skills', 'admin-activate-workspace', 'subroutines');
  const filePath = path.join(catalogRoot, 'nested', 'first-target.md');
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, '# First Target\n', 'utf8');
  try {
    const result = validateHandoffSchema(makeLogSkillPostureHandoff('admin-activate-workspace'), 'admin-activate-workspace');
    assertContains(result.errors, 'Missing outputs.deliverable_path', 'First nested Markdown target should revoke the exemption');
  } finally {
    fs.rmSync(catalogRoot, { recursive: true, force: true });
  }
});

test('malformed no-selection shapes do not gain the skill-posture exemption', () => {
  for (const selection of ['phases/not-an-array', [null], ['']]) {
    const result = validateHandoffSchema(makeLogSkillPostureHandoff('admin-activate-workspace', selection), 'admin-activate-workspace');
    assertContains(result.errors, 'Missing outputs.deliverable_path', `Malformed selection ${JSON.stringify(selection)} should retain the deliverable requirement`);
  }
});

test('catalog-free no-selection batch work still requires deliverable_dir', () => {
  const handoff = makeLogSkillPostureHandoff('admin-activate-workspace');
  handoff.work = { items: ['fixture'] };
  handoff.outputs.deliverable_path = '.spec/administration/deliverables/admin-activate-workspace/result.md';
  const result = validateHandoffSchema(handoff, 'admin-activate-workspace');
  assertContains(result.errors, 'work.items requires outputs.deliverable_dir', 'Batch requirements should remain below the skill-posture exemption');
  assertContains(result.errors, 'Do not use outputs.deliverable_path with work.items', 'Batch deliverable_path prohibition should remain below the skill-posture exemption');
});

test('later selected subroutine manifests retain required-input enforcement', () => {
  const handoff = makeLensOutputPostureHandoff(['connectors/doctor', 'connectors/provision']);
  handoff.outputs = {
    log_path: '.spec/development/logs/dev-lens-connector/posture.md',
    deliverable_dir: '.spec/development/deliverables/lens-posture/'
  };
  const result = validateHandoffSchema(handoff, 'dev-lens-connector');
  assertContains(result.errors, 'Missing required input: project_name', 'Later provision manifest should require project_name');
  assertContains(result.errors, 'Missing required input: mockup_host', 'Later provision manifest should require mockup_host');
});

test('malformed explicit handoff output mode is an error and never an exemption', () => {
  writeMalformedOutputModeSubroutine();
  try {
    const result = validateHandoffSchema(
      makeLensOutputPostureHandoff([MALFORMED_OUTPUT_MODE_SUBROUTINE]),
      'dev-lens-connector'
    );
    assertContains(result.errors, 'Invalid handoff output mode', 'Malformed posture should surface its loader error');
    assertContains(result.errors, 'Missing outputs.deliverable_path', 'Malformed posture should keep the deliverable requirement');
  } finally {
    cleanupMalformedOutputModeSubroutine();
  }
});

test('malformed explicit handoff output mode remains an error when a deliverable is declared', () => {
  writeMalformedOutputModeSubroutine();
  try {
    const handoff = makeLensOutputPostureHandoff([MALFORMED_OUTPUT_MODE_SUBROUTINE]);
    handoff.outputs = {
      log_path: '.spec/development/logs/dev-lens-connector/posture.md',
      deliverable_path: '.spec/development/deliverables/lens-posture/result.md'
    };
    const result = validateHandoffSchema(handoff, 'dev-lens-connector');
    assertContains(result.errors, 'Invalid handoff output mode', 'A deliverable must not suppress malformed posture validation');
  } finally {
    cleanupMalformedOutputModeSubroutine();
  }
});

test('default deliverable posture does not hide a later malformed output mode', () => {
  writeMalformedOutputModeSubroutine();
  try {
    const result = validateHandoffSchema(
      makeLensOutputPostureHandoff(['connectors/provision', MALFORMED_OUTPUT_MODE_SUBROUTINE]),
      'dev-lens-connector'
    );
    assertContains(result.errors, 'Invalid handoff output mode', 'Every selected subroutine posture should be validated in order');
  } finally {
    cleanupMalformedOutputModeSubroutine();
  }
});

test('log-only posture rejects envelope deliverables but permits scratch outputs', () => {
  const scratch = checkSubroutineOutputPosture({
    skill: 'dev-lens-connector',
    subroutine: 'connectors/verify-closures',
    outputMode: 'log-only',
    outputs: [{ key: 'closure_audit', type: 'path' }]
  });
  assertEqual(scratch.length, 0, 'Scratch output should be allowed for log-only posture');
  const envelope = checkSubroutineOutputPosture({
    skill: 'dev-lens-connector',
    subroutine: 'connectors/invalid',
    outputMode: 'log-only',
    outputs: [{ key: 'deliverable_path', type: 'path' }]
  });
  assertEqual(envelope[0]?.code, 'LOG_ONLY_ENVELOPE_DELIVERABLE_DECLARED', 'Envelope deliverable should conflict with log-only posture');
  const malformed = checkSubroutineOutputPosture({
    skill: 'dev-lens-connector',
    subroutine: 'connectors/invalid',
    outputMode: 'logs-only',
    outputs: []
  });
  assertEqual(malformed[0]?.code, 'HANDOFF_OUTPUT_MODE_INVALID', 'Unknown posture should be invalid');
});

test('live subroutine output postures are internally consistent', () => {
  const findings = scanLiveSubroutineOutputPostures();
  assertEqual(findings.length, 0, `Expected live posture scan to pass: ${JSON.stringify(findings)}`);
});

test('posture discovery is recursive, Markdown-only, and excludes underscore-prefixed skills', () => {
  const fixtureRoot = path.join(tempRoot, '.temp', 'subroutine-catalog-fixture');
  const skillsRoot = path.join(fixtureRoot, '.claude', 'skills');
  fs.mkdirSync(path.join(skillsRoot, 'admin-empty', 'subroutines', 'nested'), { recursive: true });
  fs.mkdirSync(path.join(skillsRoot, 'admin-text', 'subroutines', 'nested'), { recursive: true });
  fs.writeFileSync(path.join(skillsRoot, 'admin-text', 'subroutines', 'nested', 'README.txt'), 'not canonical\n', 'utf8');
  for (const skill of ['admin-nested', '_template', '_private']) {
    const filePath = path.join(skillsRoot, skill, 'subroutines', 'phases', 'deep.md');
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, '---\nhandoff_output_mode: logs-only\n---\n# Deep\n', 'utf8');
  }
  try {
    const files = canonicalSubroutineMarkdownFiles(fixtureRoot);
    assertEqual(files.length, 1, `Expected only one canonical Markdown file: ${JSON.stringify(files)}`);
    assertEqual(files[0].skill, 'admin-nested', 'Nested canonical file should retain skill identity');
    assertEqual(files[0].subroutine, 'phases/deep', 'Nested canonical file should retain subroutine identity');
    const findings = scanLiveSubroutineOutputPostures(fixtureRoot);
    assertEqual(findings.length, 1, `Scanner should consume the same canonical discovery: ${JSON.stringify(findings)}`);
    assertEqual(findings[0].skill, 'admin-nested', 'Scanner should exclude underscore-prefixed fixtures');
  } finally {
    fs.rmSync(fixtureRoot, { recursive: true, force: true });
  }
});

test('canonical subroutine resolver accepts all supported partition paths on disk', () => {
  for (const testCase of CANONICAL_PARTITION_CASES) {
    assertTrue(
      subroutineFileExists(testCase.skill, testCase.subroutine),
      `Expected subroutine file to exist for ${testCase.skill}/${testCase.subroutine}`
    );
  }
});

console.log('');
console.log('Structure A: subroutine frontmatter with inputs');

test('handoff with structure A subroutine + all required inputs passes validation', () => {
  const handoff = makeSubroutineHandoff(subroutineRequiredInputs);
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertEqual(result.valid, true, `Should pass validation. Errors: ${JSON.stringify(result.errors)}`);
  assertEqual(result.errors.length, 0, `Should have no errors. Got: ${JSON.stringify(result.errors)}`);
});

test('real supported partition paths do not trigger subroutine file-not-found validation', () => {
  for (const testCase of CANONICAL_PARTITION_CASES) {
    const result = validateHandoffSchema({
      $schema: 'handoff-v1',
      id: `supported-partition-${testCase.id}`,
      skill: testCase.skill,
      mode: 'direct',
      subroutines: [testCase.subroutine],
      inputs: {},
      outputs: {
        deliverable_dir: '.spec/test/deliverables/',
        log_path: '.spec/test/logs/test.md'
      },
      user_confirmation: { proceed: true }
    }, testCase.skill);

    assertNotContains(
      result.errors,
      'Subroutine file not found',
      `Expected existing partition path to resolve for ${testCase.skill}/${testCase.subroutine}`
    );
  }
});

test('structure A subroutine enforces verified_inputs through the resolved manifest', () => {
  const handoff = makeSubroutineHandoff(subroutineRequiredInputs, {}, {}, false);
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertContains(result.errors, 'verified_inputs is required', 'Subroutine manifest should enforce verified_inputs for path inputs');
});

test('structure A subroutine result includes warnings array', () => {
  const handoff = makeSubroutineHandoff(subroutineRequiredInputs);
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertTrue(Array.isArray(result.warnings), 'Should have warnings array');
});

console.log('');
console.log('Structure A with missing required input:');

test('handoff with structure A subroutine + missing first required input fails', () => {
  const firstInput = subroutineRequiredInputs[0];
  const handoff = makeSubroutineHandoff(subroutineRequiredInputs, {
    [firstInput.key]: undefined
  });
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertEqual(result.valid, false, 'Should fail validation');
  assertContains(result.errors, `Missing required input: ${firstInput.key}`, `Should mention missing input ${firstInput.key}`);
});

test('handoff with structure A subroutine + null required input fails', () => {
  const firstInput = subroutineRequiredInputs[0];
  const handoff = makeSubroutineHandoff(subroutineRequiredInputs, {
    [firstInput.key]: null
  });
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertEqual(result.valid, false, 'Should fail validation');
  assertContains(result.errors, `Missing required input: ${firstInput.key}`, `Should mention missing input ${firstInput.key}`);
});

test('handoff with structure A subroutine + empty string required input fails', () => {
  const firstInput = subroutineRequiredInputs[0];
  const handoff = makeSubroutineHandoff(subroutineRequiredInputs, {
    [firstInput.key]: ''
  });
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertEqual(result.valid, false, 'Should fail validation');
  assertContains(result.errors, `Invalid path for input ${firstInput.key}: path cannot be empty`, `Should reject empty path input ${firstInput.key}`);
});

test('handoff with structure A subroutine + multiple missing inputs reports all', () => {
  const overrides: Record<string, unknown> = {};
  const missingKeys: string[] = [];

  for (let i = 0; i < Math.min(2, subroutineRequiredInputs.length); i++) {
    overrides[subroutineRequiredInputs[i].key] = undefined;
    missingKeys.push(subroutineRequiredInputs[i].key);
  }

  const handoff = makeSubroutineHandoff(subroutineRequiredInputs, overrides);
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertEqual(result.valid, false, 'Should fail validation');
  for (const key of missingKeys) {
    assertContains(result.errors, key, `Should mention missing input ${key}`);
  }
});

test('error message includes input description from the resolved manifest', () => {
  const firstInput = subroutineRequiredInputs[0];
  const handoff = makeSubroutineHandoff(subroutineRequiredInputs, {
    [firstInput.key]: undefined
  });
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertContains(result.errors, firstInput.description, `Error should include the description "${firstInput.description}"`);
});

console.log('');
console.log('Structure A-partial: frontmatter without inputs falls through to skill manifest');

test('structure A-partial subroutine falls through to skill manifest validation', () => {
  const handoff = makeFallbackSubroutineHandoff(STRUCTURE_A_PARTIAL_SUBROUTINE_ID, {
    ia_path: undefined
  });
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertEqual(result.valid, false, 'Should fail validation');
  assertContains(result.errors, 'ia_path', 'Should mention missing ia_path from skill manifest');
});

test('structure A-partial subroutine with all manifest inputs passes', () => {
  const handoff = makeFallbackSubroutineHandoff(STRUCTURE_A_PARTIAL_SUBROUTINE_ID);
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertNotContains(result.errors, 'Missing required input: output_path', 'Should not complain about output_path');
  assertNotContains(result.errors, 'Missing required input: ia_path', 'Should not complain about ia_path');
  assertNotContains(result.errors, 'Missing required input: wireframes_path', 'Should not complain about wireframes_path');
});

console.log('');
console.log('Structure B: no frontmatter falls through to skill manifest');

test('structure B subroutine falls through to skill manifest validation', () => {
  const handoff = makeFallbackSubroutineHandoff(STRUCTURE_B_SUBROUTINE_ID, {
    wireframes_path: undefined
  });
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertEqual(result.valid, false, 'Should fail validation');
  assertContains(result.errors, 'wireframes_path', 'Should mention missing wireframes_path from skill manifest');
});

test('structure B subroutine still enforces verified_inputs from the skill manifest', () => {
  const handoff = makeFallbackSubroutineHandoff(STRUCTURE_B_SUBROUTINE_ID);
  delete (handoff as any).verified_inputs;
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertContains(result.errors, 'verified_inputs is required', 'Should enforce verified_inputs after falling through to the skill manifest');
});

console.log('');
console.log('Plural subroutines with skill without manifest:');

test('handoff with plural subroutines for non-existent skill passes gracefully', () => {
  const handoff = makeFakeSkillHandoff();
  const result = validateHandoffSchema(handoff, FAKE_SKILL_NAME);
  assertEqual(result.valid, true, `Should pass validation. Errors: ${JSON.stringify(result.errors)}`);
  assertEqual(result.errors.length, 0, `Should have no errors. Got: ${JSON.stringify(result.errors)}`);
});

test('handoff with plural subroutines for skill without manifest has no subroutine errors', () => {
  const handoff = makeFakeSkillHandoff();
  const result = validateHandoffSchema(handoff, FAKE_SKILL_NAME);
  assertNotContains(result.errors, 'subroutine', 'Should not produce subroutine-related errors');
});

test('handoff with plural subroutines for skill without manifest has no manifest errors', () => {
  const handoff = makeFakeSkillHandoff();
  const result = validateHandoffSchema(handoff, FAKE_SKILL_NAME);
  assertNotContains(result.errors, 'Missing required input', 'Should not produce manifest-required input errors');
});

console.log('');
console.log('In-phase required path provenance:');

function writeBasicProvenancePair(producerOutput = '[deliverable_dir]/findings.json'): void {
  writeProvenanceSubroutine('validation/provenance-producer-test', `  required:
    - key: deliverable_dir
      type: path
`, producerOutput);
  writeProvenanceSubroutine('validation/provenance-consumer-test', `  required:
    - key: findings_path
      type: path
    - key: external_path
      type: path
`);
}

test('strictly earlier file output satisfies an absent required path input', () => {
  writeBasicProvenancePair();
  const handoff = makeProvenanceHandoff(['validation/provenance-producer-test', 'validation/provenance-consumer-test']);
  const findingsPath = (handoff.inputs as Record<string, string>).findings_path;
  assertEqual(fs.existsSync(path.join(repoRoot(), findingsPath)), false, 'Forward target must not be materialized by the fixture');
  const result = validateHandoffSchema(handoff, 'test-audit-technical-seo');
  assertNotContains(result.errors, 'findings_path" references non-existent file', 'Matched earlier output should exempt existence only');
  assertEqual(result.valid, true, `Matched provenance handoff should validate: ${JSON.stringify(result.errors)}`);
});

test('later producer does not satisfy an earlier consumer', () => {
  writeBasicProvenancePair();
  const handoff = makeProvenanceHandoff(['validation/provenance-consumer-test', 'validation/provenance-producer-test']);
  const result = validateHandoffSchema(handoff, 'test-audit-technical-seo');
  assertContains(result.errors, 'findings_path" references non-existent file', 'Reversed order must retain existence enforcement');
});

test('different earlier file output reports candidates and retains existence enforcement', () => {
  writeBasicProvenancePair();
  const handoff = makeProvenanceHandoff(
    ['validation/provenance-producer-test', 'validation/provenance-consumer-test'],
    { findings_path: `${createPlaceholderDir('provenance')}other.json` }
  );
  const result = validateHandoffSchema(handoff, 'test-audit-technical-seo');
  assertContains(result.errors, 'findings_path" references non-existent file', 'Unmatched target must retain existence enforcement');
  assertContains(result.errors, 'earlier declared outputs considered', 'Mismatch should name the candidates considered');
  assertContains(result.errors, 'provenance-producer-test', 'Candidate diagnostic should name the producer');
});

test('directory-shaped earlier declaration does not grant file provenance', () => {
  writeProvenanceSubroutine('validation/provenance-directory-test', `  required:
    - key: deliverable_dir
      type: path
`, '[deliverable_dir]/');
  writeProvenanceSubroutine('validation/provenance-consumer-test', `  required:
    - key: findings_path
      type: path
  `);
  const handoff = makeProvenanceHandoff(['validation/provenance-directory-test', 'validation/provenance-consumer-test']);
  const result = validateHandoffSchema(handoff, 'test-audit-technical-seo');
  assertEqual(resolveInPhaseInputKeys(handoff, handoff.subroutines ?? []).has('findings_path'), false, 'Directory containment must not grant provenance');
  assertContains(result.errors, 'findings_path" references non-existent file', 'Directory containment must retain existence enforcement');
});

test('unresolved earlier output placeholder does not grant provenance', () => {
  writeBasicProvenancePair('[missing_key]/findings.json');
  const handoff = makeProvenanceHandoff(['validation/provenance-producer-test', 'validation/provenance-consumer-test']);
  const result = validateHandoffSchema(handoff, 'test-audit-technical-seo');
  assertContains(result.errors, 'subroutine-output-placeholder-unresolved', 'Existing parity diagnostic should remain');
  assertContains(result.errors, 'findings_path" references non-existent file', 'Unresolved output must not grant provenance');
});

test('a producer that first requires the same key does not grant provenance', () => {
  writeProvenanceSubroutine('validation/provenance-precondition-test', `  required:
    - key: findings_path
      type: path
`, '[findings_path]');
  writeProvenanceSubroutine('validation/provenance-consumer-test', `  required:
    - key: findings_path
      type: path
  `);
  const handoff = makeProvenanceHandoff(['validation/provenance-precondition-test', 'validation/provenance-consumer-test']);
  assertEqual(resolveInPhaseInputKeys(handoff, handoff.subroutines ?? []).has('findings_path'), false, 'Earlier precondition must exclude the key');
});

test('inactive variant path input receives no provenance exemption', () => {
  writeProvenanceSubroutine('validation/provenance-producer-test', `  required:
    - key: deliverable_dir
      type: path
`, '[deliverable_dir]/findings.json');
  writeProvenanceSubroutine('validation/provenance-variant-test', `  required: []
  variants:
    - when:
        gate: active
      required:
        - key: findings_path
          type: path
  `);
  const handoff = makeProvenanceHandoff(['validation/provenance-producer-test', 'validation/provenance-variant-test'], { gate: 'inactive' });
  assertEqual(resolveInPhaseInputKeys(handoff, handoff.subroutines ?? []).has('findings_path'), false, 'Inactive variant must not contribute provenance');
});

test('missing subroutine manifest does not fall back to the skill manifest for provenance', () => {
  writeProvenanceSubroutine('validation/provenance-producer-test', `  required:
    - key: deliverable_dir
      type: path
  `, '[deliverable_dir]/findings.json');
  const handoff = makeProvenanceHandoff(['validation/provenance-producer-test', 'validation/not-present']);
  assertEqual(resolveInPhaseInputKeys(handoff, handoff.subroutines ?? []).has('findings_path'), false, 'Missing manifest must not use the skill fallback');
});

test('unparseable producer frontmatter grants no provenance and retains its parity diagnostic', () => {
  writeUnparseableProvenanceSubroutine();
  writeProvenanceSubroutine('validation/provenance-consumer-test', `  required:
    - key: findings_path
      type: path
`);
  const handoff = makeProvenanceHandoff(['validation/provenance-unparseable-test', 'validation/provenance-consumer-test']);
  const result = validateHandoffSchema(handoff, 'test-audit-technical-seo');
  assertContains(result.errors, 'subroutine-outputs-written-unparseable', 'Unparseable producer should retain the parity diagnostic');
  assertContains(result.errors, 'findings_path" references non-existent file', 'Unparseable producer must not grant provenance');
});

test('path traversal remains blocked for an otherwise matched in-phase input', () => {
  writeBasicProvenancePair('[deliverable_dir]/../findings.json');
  const handoff = makeProvenanceHandoff(
    ['validation/provenance-producer-test', 'validation/provenance-consumer-test'],
    { findings_path: '.spec/_test-subroutine-contracts/provenance/../findings.json' }
  );
  const result = validateHandoffSchema(handoff, 'test-audit-technical-seo');
  assertContains(result.errors, 'path traversal', 'Existence exemption must retain path security');
});

test('unrelated absent required path remains blocked', () => {
  writeBasicProvenancePair();
  const handoff = makeProvenanceHandoff(
    ['validation/provenance-producer-test', 'validation/provenance-consumer-test'],
    { external_path: '.spec/_test-subroutine-contracts/missing-external.json' }
  );
  const result = validateHandoffSchema(handoff, 'test-audit-technical-seo');
  assertContains(result.errors, 'external_path" references non-existent file', 'External precondition must still exist before dispatch');
});

console.log('');
console.log('Selected subroutine output parity:');

test('selected subroutine output parity accepts matching report-build deliverable_path', () => {
  const handoff = makeJourneyStrategyHandoff(
    ['report/build-report'],
    {
      deliverable_path: '.spec/workspaces/strategy/deliverables/audit/journey-strategy/acme/report.md'
    }
  );
  const result = validateHandoffSchema(handoff, 'test-audit-journey-strategy');
  assertNotContains(result.errors, 'subroutine-output-parity-mismatch', 'Matching report path should satisfy outputs_written');
  assertEqual(result.valid, true, `Expected matching report handoff to validate. Errors: ${JSON.stringify(result.errors)}`);
});

test('selected subroutine output parity rejects report subdirectory drift for file authority', () => {
  const handoff = makeJourneyStrategyHandoff(
    ['report/build-report'],
    {
      deliverable_dir: '.spec/workspaces/strategy/deliverables/audit/journey-strategy/acme/report/'
    }
  );
  const result = validateHandoffSchema(handoff, 'test-audit-journey-strategy');
  assertContains(result.errors, 'subroutine-output-parity-mismatch', 'Drifted report directory should not satisfy file authority');
  assertContains(result.errors, 'outputs.deliverable_dir', 'Mismatch should name the handoff output field');
  assertContains(result.errors, '.spec/workspaces/strategy/deliverables/audit/journey-strategy/acme/report.md', 'Mismatch should name the normalized candidate');
});

test('selected subroutine output parity accepts containment for directory-shaped authority', () => {
  writeParitySubroutine('report/parity-directory-test', '.spec/workspaces/strategy/deliverables/audit/journey-strategy/[client_slug]/');
  const handoff = makeJourneyStrategyHandoff(
    ['report/parity-directory-test'],
    {
      deliverable_dir: '.spec/workspaces/strategy/deliverables/audit/journey-strategy/acme/report/'
    }
  );
  const result = validateHandoffSchema(handoff, 'test-audit-journey-strategy');
  assertNotContains(result.errors, 'subroutine-output-parity-mismatch', 'Directory-shaped authority should allow contained directories');
  assertEqual(result.valid, true, `Expected directory-shaped handoff to validate. Errors: ${JSON.stringify(result.errors)}`);
});

test('selected subroutine output parity rejects unresolved outputs_written placeholders', () => {
  writeParitySubroutine('report/parity-placeholder-test', '.spec/workspaces/strategy/deliverables/audit/journey-strategy/[missing_key]/report.md');
  const handoff = makeJourneyStrategyHandoff(
    ['report/parity-placeholder-test'],
    {
      deliverable_path: '.spec/workspaces/strategy/deliverables/audit/journey-strategy/acme/report.md'
    }
  );
  const result = validateHandoffSchema(handoff, 'test-audit-journey-strategy');
  assertContains(result.errors, 'subroutine-output-placeholder-unresolved', 'Unresolved placeholder should block dispatch');
  assertContains(result.errors, '[missing_key]', 'Error should name the unresolved placeholder key');
});

test('selected subroutine output parity accepts a multi-entry union candidate boundary', () => {
  writeParitySubroutine('report/parity-directory-test', '.spec/workspaces/strategy/deliverables/audit/journey-strategy/[client_slug]/');
  const handoff = makeJourneyStrategyHandoff(
    ['report/build-report', 'report/parity-directory-test'],
    {
      deliverable_dir: '.spec/workspaces/strategy/deliverables/audit/journey-strategy/acme/report/'
    }
  );
  const result = validateHandoffSchema(handoff, 'test-audit-journey-strategy');
  assertNotContains(result.errors, 'subroutine-output-parity-mismatch', 'Any selected union candidate can satisfy the output');
  assertEqual(result.valid, true, `Expected multi-entry union handoff to validate. Errors: ${JSON.stringify(result.errors)}`);
});

test('selected subroutine output parity rejects unparseable outputs_written frontmatter', () => {
  writeUnparseableParitySubroutine();
  const handoff = makeJourneyStrategyHandoff(
    ['report/parity-unparseable-test'],
    {
      deliverable_path: '.spec/workspaces/strategy/deliverables/audit/journey-strategy/acme/report.md'
    }
  );
  const result = validateHandoffSchema(handoff, 'test-audit-journey-strategy');
  assertContains(result.errors, 'subroutine-outputs-written-unparseable', 'Unparseable outputs_written should block dispatch');
  assertContains(result.errors, 'report/parity-unparseable-test', 'Error should name the selected subroutine');
});

console.log('');
console.log('Edge cases:');

test('missing subroutine file blocks for known skills', () => {
  const handoff = makeSkillManifestHandoff();
  (handoff as any).subroutines = ['units/not-a-real-subroutine'];
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertContains(result.errors, 'Subroutine file not found', 'Should block missing subroutine files');
});

test('malformed subroutine values fail the partition/name contract', () => {
  const handoff = makeSkillManifestHandoff();
  (handoff as any).subroutines = ['not-a-partitioned-id'];
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertContains(result.errors, 'subroutine field must be in format', 'Should reject malformed subroutine values');
});

test('leading whitespace in plural subroutine blocks as malformed', () => {
  const handoff = makeSkillManifestHandoff();
  (handoff as any).subroutines = [` ${STRUCTURE_A_SUBROUTINE_ID}`];
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertContains(result.errors, 'subroutines[0]', 'Should report index for whitespace-padded target');
  assertContains(result.errors, 'subroutine field must be in format', 'Should reject leading whitespace instead of trimming');
});

test('trailing whitespace in plural subroutine blocks as malformed', () => {
  const handoff = makeSkillManifestHandoff();
  (handoff as any).subroutines = [`${STRUCTURE_A_SUBROUTINE_ID} `];
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertContains(result.errors, 'subroutines[0]', 'Should report index for whitespace-padded target');
  assertContains(result.errors, 'subroutine field must be in format', 'Should reject trailing whitespace instead of trimming');
});

test('duplicate plural subroutine entries block validation', () => {
  const handoff = makeSkillManifestHandoff();
  (handoff as any).subroutines = [STRUCTURE_A_PARTIAL_SUBROUTINE_ID, STRUCTURE_A_PARTIAL_SUBROUTINE_ID];
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertContains(result.errors, 'duplicates earlier entry', 'Should reject duplicate selected targets');
});

test('plural selected subroutine resolves canonical file', () => {
  const handoff = makeSkillManifestHandoff();
  (handoff as any).subroutines = [STRUCTURE_B_SUBROUTINE_ID];
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertNotContains(result.errors, 'Subroutine file not found', 'Plural subroutine should resolve the canonical file');
});

test('plural selected subroutines with conflicting output ownership block validation', () => {
  writeConflictSubroutine();
  const result = validateHandoffSchema({
    $schema: 'handoff-v1',
    id: 'ownership-conflict',
    skill: 'design-create-design-system',
    mode: 'direct',
    subroutines: ['finalize/brand-tokens', 'finalize/workspace-conflict-test'],
    inputs: {
      output_path: '.spec/workspaces/website/deliverables/design/brand-tokens/',
      business_data_path: '.spec/shared/business/'
    },
    outputs: {
      deliverable_dir: '.spec/workspaces/website/deliverables/design/brand-tokens/',
      log_path: '.spec/design/logs/design-create-design-system/conflict.md'
    },
    user_confirmation: { proceed: true }
  }, 'design-create-design-system');

  assertContains(result.errors, 'cross-entry-ownership-conflict', 'Should block conflicting plural ownership');
});

test('schema-valid national brand IA handoff composes with conditional library injection', () => {
  const handoff = {
    $schema: 'handoff-v1',
    id: 'national-brand-ia',
    skill: 'arch-create-ia',
    mode: 'blueprint',
    blueprint: 'website/national-brand-website',
    phase: 'information-architecture',
    objective: 'Design the national brand website information architecture',
    subroutines: [
      'detection/business-scope',
      'detection/business-model',
      'mapping/solution-hierarchy',
      'mapping/industry-verticals',
      'mapping/content-hub',
      'structure/url-design',
      'output/site-tree-diagram'
    ],
    inputs: {
      business_info_path: createPlaceholder('national-brand-business-info.md'),
      output_path: createPlaceholderDir('national-brand-ia-output')
    },
    outputs: {
      deliverable_dir: '.spec/workspaces/website/deliverables/architecture/ia/',
      log_path: '.spec/workspaces/website/logs/arch-create-ia/information-architecture.md'
    },
    verified_inputs: ['business_info_path', 'output_path'],
    user_confirmation: { proceed: true }
  } satisfies ParsedHandoff;

  const validationResult = validateHandoffSchema(handoff, 'arch-create-ia');
  assertEqual(
    validationResult.valid,
    true,
    `Expected the handoff coupled to .claude/workspaces/website/blueprints/national-brand-website.md and .claude/skills/arch-create-ia/SKILL.md to validate. Errors: ${JSON.stringify(validationResult.errors)}`
  );

  const handoffPath = '/.spec/orchestrator/handoffs/national-brand-ia.json';
  const absoluteHandoffPath = rootSpecPath('orchestrator', 'handoffs', 'national-brand-ia.json');
  fs.mkdirSync(path.dirname(absoluteHandoffPath), { recursive: true });
  fs.writeFileSync(absoluteHandoffPath, JSON.stringify(handoff), 'utf8');

  const invocation = {
    tool: 'Agent',
    skillName: 'arch-create-ia',
    skillNameFromText: null,
    subagentType: 'general-purpose',
    taskPrompt: 'Execute the national brand information architecture phase',
    handoffPath,
    handoff,
    skillPath: '.claude/skills/arch-create-ia/SKILL.md',
    filePath: null,
    content: null,
    model: null,
    command: null,
    raw: {}
  } satisfies NormalizedInvocation;
  const injectionResult = libraryInjectionRule.run(invocation, { phase: 'pre' });
  assertEqual(
    injectionResult.blocks.length,
    0,
    `Expected zero injection blocks for the handoff coupled to .claude/workspaces/website/blueprints/national-brand-website.md and .claude/skills/arch-create-ia/SKILL.md. Blocks: ${JSON.stringify(injectionResult.blocks)}`
  );
  assertEqual(
    injectionResult.notices.some((notice: { code: string }) => notice.code === 'library-injected'),
    true,
    'Expected library-injected notice for the national-brand blueprint and arch-create-ia skill coupling'
  );

  const prompt = String(injectionResult.updatedInput?.prompt || '');
  assertTrue(prompt.includes('<!-- BEGIN INJECTED LIBRARIES -->'), 'Expected injection start marker for the national-brand blueprint and arch-create-ia skill coupling');
  assertTrue(prompt.includes('<!-- END INJECTED LIBRARIES -->'), 'Expected injection end marker for the national-brand blueprint and arch-create-ia skill coupling');
  const contract = getSkillContextLoadingContract('arch-create-ia')!;
  const expectedLibraries = new Set([...contract.always, ...handoff.subroutines.flatMap((target) => contract.subroutines[target])]);
  assertEqual(
    prompt.split('### Library:').length - 1,
    expectedLibraries.size,
    'Expected one injected library section per always+selected-subroutine library from .claude/skills/arch-create-ia/SKILL.md for .claude/workspaces/website/blueprints/national-brand-website.md'
  );
});

writeBlueprintState();

test('blueprint phase subroutines must be carried verbatim', () => {
  const handoff = {
    $schema: 'handoff-v1',
    id: 'phase-subroutines-verbatim',
    skill: 'test-audit-technical-seo',
    mode: 'blueprint',
    blueprint: 'website/local-business-website',
    phase: 'seo-planning',
    scope: 'planning',
    subroutines: ['planning/schema-recommendation', 'planning/meta-tag-generation'],
    inputs: {
      scope: 'planning',
      ia_path: createPlaceholder('seo-ia.md')
    },
    outputs: {
      deliverable_dir: '.spec/testing/deliverables/seo/',
      log_path: '.spec/testing/logs/seo.md'
    },
    verified_inputs: ['ia_path'],
    user_confirmation: { proceed: true }
  };
  const result = validateHandoffSchema(handoff, 'test-audit-technical-seo');
  assertContains(result.errors, 'subroutines[0] mismatch', 'Should block ordered blueprint mismatch with index');
});

test('blueprint phase blocks whitespace-padded handoff target instead of normalizing it', () => {
  const handoff = {
    $schema: 'handoff-v1',
    id: 'phase-subroutines-whitespace',
    skill: 'test-audit-technical-seo',
    mode: 'blueprint',
    blueprint: 'website/local-business-website',
    phase: 'seo-planning',
    scope: 'planning',
    subroutines: [' planning/meta-tag-generation', 'planning/schema-recommendation'],
    inputs: {
      scope: 'planning',
      ia_path: createPlaceholder('seo-ia-whitespace.md')
    },
    outputs: {
      deliverable_dir: '.spec/testing/deliverables/seo/',
      log_path: '.spec/testing/logs/seo-whitespace.md'
    },
    verified_inputs: ['ia_path'],
    user_confirmation: { proceed: true }
  };
  const result = validateHandoffSchema(handoff, 'test-audit-technical-seo');
  assertEqual(result.valid, false, 'Should block whitespace-padded blueprint target');
  assertContains(result.errors, 'subroutine field must be in format', 'Should reject whitespace before continuity can normalize it');
});

test('blueprint phase with subroutines blocks omitted handoff targets', () => {
  const handoff = {
    $schema: 'handoff-v1',
    id: 'phase-subroutines-omitted',
    skill: 'test-audit-technical-seo',
    mode: 'blueprint',
    blueprint: 'website/local-business-website',
    phase: 'seo-planning',
    scope: 'planning',
    inputs: {
      scope: 'planning',
      ia_path: createPlaceholder('seo-ia-omitted.md')
    },
    outputs: {
      deliverable_dir: '.spec/testing/deliverables/seo/',
      log_path: '.spec/testing/logs/seo-omitted.md'
    },
    verified_inputs: ['ia_path'],
    user_confirmation: { proceed: true }
  };
  const result = validateHandoffSchema(handoff, 'test-audit-technical-seo');
  assertContains(result.errors, 'phase-subroutines-not-carried', 'Should block omitted handoff targets');
});

test('blueprint phase without subroutines blocks unexpected handoff targets', () => {
  const handoff = {
    $schema: 'handoff-v1',
    id: 'phase-subroutines-unexpected',
    skill: 'arch-create-wireframe',
    mode: 'blueprint',
    blueprint: 'website/local-business-website',
    phase: 'wireframing',
    subroutines: ['finalize/wireframe-merge'],
    inputs: {},
    outputs: {
      deliverable_dir: '.spec/testing/deliverables/wireframes/',
      log_path: '.spec/testing/logs/wireframes.md'
    },
    user_confirmation: { proceed: true }
  };
  const result = validateHandoffSchema(handoff, 'arch-create-wireframe');
  assertContains(result.errors, 'handoff-subroutines-without-phase-controller', 'Should block unexpected targets');
});

test('blueprint phase lookup failure blocks with phase-not-in-blueprint', () => {
  const handoff = {
    $schema: 'handoff-v1',
    id: 'phase-lookup-failure',
    skill: 'test-audit-technical-seo',
    mode: 'blueprint',
    blueprint: 'website/local-business-website',
    phase: 'not-a-real-phase',
    scope: 'planning',
    subroutines: ['planning/meta-tag-generation'],
    inputs: {
      scope: 'planning',
      ia_path: createPlaceholder('seo-ia-missing-phase.md')
    },
    outputs: {
      deliverable_dir: '.spec/testing/deliverables/seo/',
      log_path: '.spec/testing/logs/seo-missing-phase.md'
    },
    verified_inputs: ['ia_path'],
    user_confirmation: { proceed: true }
  };
  const result = validateHandoffSchema(handoff, 'test-audit-technical-seo');
  assertContains(result.errors, 'phase-not-in-blueprint', 'Should block unknown phase');
});

test('handoff blueprint mismatch blocks before effective continuity can be skipped', () => {
  const handoff = {
    $schema: 'handoff-v1',
    skill: 'test-audit-technical-seo',
    mode: 'blueprint',
    blueprint: 'website/national-brand-website',
    phase: 'not-a-real-phase',
    inputs: {},
    outputs: {
      deliverable_dir: '.spec/testing/deliverables/seo/',
      log_path: '.spec/testing/logs/seo-blueprint-mismatch.md'
    },
    user_confirmation: { proceed: true }
  };

  const result = validateHandoffSchema(handoff, 'test-audit-technical-seo');

  assertContains(result.errors, 'handoff-blueprint-mismatch', 'Should block state/handoff blueprint mismatch explicitly');
});

resetState();
test('every dispatch-valid encoding is parkable under both legal roles', () => {
  for (const encoding of PARK_DISPATCH_ENCODINGS) {
    for (const role of PARK_DISPATCH_ROLES) {
      runParkDispatchCell(encoding, role);
    }
  }
});
resetState();

test('placeholder values are rejected before type-specific validation', () => {
  const firstInput = subroutineRequiredInputs[0];
  const handoff = makeSubroutineHandoff(subroutineRequiredInputs, {
    [firstInput.key]: '[TODO: fill this]'
  });
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertContains(result.errors, `Invalid placeholder value for input ${firstInput.key}`, 'Should reject placeholder input values');
});

test('no-fill validator catches nested placeholder strings', () => {
  const error = validateNoFillInputValue({
    outer: {
      inner: 'TODO'
    }
  }, 'component_map');
  assertTrue(Boolean(error), 'Expected nested placeholder validation error');
  assertEqual(error, 'Invalid placeholder value for input component_map.outer.inner: "TODO"', 'Should report nested placeholder path');
});

test('no-fill validator blocks standalone "TBD"', () => {
  const error = validateNoFillInputValue('TBD', 'project_name');
  assertEqual(error, 'Invalid placeholder value for input project_name: "TBD"', 'Should block standalone TBD');
});

test('no-fill validator blocks standalone "placeholder"', () => {
  const error = validateNoFillInputValue('placeholder', 'project_name');
  assertEqual(error, 'Invalid placeholder value for input project_name: "placeholder"', 'Should block standalone placeholder');
});

test('no-fill validator blocks standalone "lorem ipsum"', () => {
  const error = validateNoFillInputValue('lorem ipsum', 'project_name');
  assertEqual(error, 'Invalid placeholder value for input project_name: "lorem ipsum"', 'Should block lorem ipsum filler');
});

test('no-fill validator allows real content', () => {
  const error = validateNoFillInputValue('real-value', 'project_name');
  assertEqual(error, null, 'Expected non-placeholder value to pass');
});

test('no-fill validator allows "Unknown Coffee Company"', () => {
  const error = validateNoFillInputValue('Unknown Coffee Company', 'project_name');
  assertEqual(error, null, 'Expected concrete value containing the word Unknown to pass');
});

test('no-fill validator allows standalone "unknown"', () => {
  const error = validateNoFillInputValue('unknown', 'project_name');
  assertEqual(error, null, 'Expected standalone unknown to pass');
});

test('no-fill validator allows JSON-serialized null string', () => {
  const error = validateNoFillInputValue('null', 'project_name');
  assertEqual(error, null, 'Expected JSON-serialized null string to pass');
});

test('subroutine handoff accepts optional false confirmation metadata', () => {
  const handoff = makeSubroutineHandoff(subroutineRequiredInputs, {}, {
    user_confirmation: { proceed: false }
  });
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertEqual(result.valid, true, `Should accept compatibility metadata. Errors: ${JSON.stringify(result.errors)}`);
});

test('subroutine handoff accepts omitted confirmation metadata', () => {
  const handoff = makeSubroutineHandoff(subroutineRequiredInputs);
  delete handoff.user_confirmation;
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertEqual(result.valid, true, `Should accept omitted compatibility metadata. Errors: ${JSON.stringify(result.errors)}`);
});

test('subroutine handoff rejects malformed present confirmation metadata', () => {
  const invalidValues: Array<{ value: unknown; expected: string }> = [
    { value: null, expected: 'must be an object' },
    { value: true, expected: 'must be an object' },
    { value: [], expected: 'must be an object' },
    { value: {}, expected: 'proceed must be a boolean' },
    { value: { proceed: 'true' }, expected: 'proceed must be a boolean' },
    { value: { proceed: true, confirmed_at: 7 }, expected: 'confirmed_at must be a string' }
  ];
  for (const invalid of invalidValues) {
    const handoff = makeSubroutineHandoff(subroutineRequiredInputs, {}, {
      user_confirmation: invalid.value
    });
    const result = validateHandoffSchema(handoff, SKILL_NAME);
    assertContains(result.errors, invalid.expected, `Expected confirmation error for ${JSON.stringify(invalid.value)}`);
  }
});

test('handoff identity rejects missing, blank, oversized, and control-character values', () => {
  const invalidIds: Array<{ value: unknown; expected: string }> = [
    { value: undefined, expected: 'Missing id' },
    { value: '   ', expected: 'Missing id' },
    { value: 'x'.repeat(201), expected: 'exceeds 200' },
    { value: 'bad\nid', expected: 'control characters' }
  ];
  for (const invalidId of invalidIds) {
    const handoff = makeSubroutineHandoff(subroutineRequiredInputs, {}, { id: invalidId.value });
    const result = validateHandoffSchema(handoff, SKILL_NAME);
    assertContains(result.errors, invalidId.expected, `Expected identity error for ${JSON.stringify(invalidId.value)}`);
  }
});

test('handoff identity accepts an opaque 200-character map key', () => {
  const handoff = makeSubroutineHandoff(subroutineRequiredInputs, {}, { id: 'x'.repeat(200) });
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertEqual(result.valid, true, `Expected bounded opaque ID to pass. Errors: ${JSON.stringify(result.errors)}`);
});

test('subroutine handoff still enforces output path policy', () => {
  const handoff = makeSubroutineHandoff(subroutineRequiredInputs, {}, {
    outputs: {
      deliverable_dir: '.claude/skills/bad-output/',
      log_path: '.spec/writing/logs/write-content/test.md'
    }
  });
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertEqual(result.valid, false, 'Should fail validation');
  assertContains(result.errors, 'outputs must target', 'Should still enforce output path policy');
});

test('every output key accepts bare and leading-slash spec and temp paths', () => {
  writeWorkspaceState('website');
  for (const key of ['log_path', 'deliverable_path', 'deliverable_dir'] as const) {
    for (const value of ['.spec/path-policy/out.md', '/.spec/path-policy/out.md', '.temp/path-policy/out.md', '/.temp/path-policy/out.md']) {
      const result = validateHandoffSchema(makeOutputPathPolicyHandoff(key, value), FAKE_SKILL_NAME);
      assertEqual(result.valid, true, `${key} should accept ${value}: ${JSON.stringify(result.errors)}`);
    }
  }
});

test('active named workspace root accepts only deliverable keys in all normalized forms', () => {
  writeWorkspaceState('website');
  for (const key of ['deliverable_path', 'deliverable_dir'] as const) {
    for (const value of ['website', 'website/', '/website', '/website/', 'website/project/out.md', '/website/project/out.md']) {
      const result = validateHandoffSchema(makeOutputPathPolicyHandoff(key, value), FAKE_SKILL_NAME);
      assertEqual(result.valid, true, `${key} should accept active root ${value}: ${JSON.stringify(result.errors)}`);
    }
  }

  for (const value of ['website', 'website/logs/run.md', '/website/logs/run.md']) {
    const result = validateHandoffSchema(makeOutputPathPolicyHandoff('log_path', value), FAKE_SKILL_NAME);
    assertContains(result.errors, 'only outputs.deliverable_path and outputs.deliverable_dir', `log_path should reject ${value}`);
  }
});

test('named output roots fail closed for inactive, global, missing, and arbitrary roots', () => {
  const cases: Array<{ workspace: string | null; value: string }> = [
    { workspace: 'website', value: 'seo/' },
    { workspace: 'website', value: 'websites/project' },
    { workspace: 'global', value: 'global/project' },
    { workspace: null, value: 'website/project' },
    { workspace: 'website', value: 'arbitrary/project' }
  ];
  for (const testCase of cases) {
    writeWorkspaceState(testCase.workspace);
    for (const key of ['deliverable_path', 'deliverable_dir'] as const) {
      const result = validateHandoffSchema(makeOutputPathPolicyHandoff(key, testCase.value), FAKE_SKILL_NAME);
      assertContains(result.errors, `Invalid output path for outputs.${key}`, `${key} should reject ${testCase.value}`);
    }
  }
});

test('seo workspace accepts seo root deliverables but not seo logs', () => {
  writeWorkspaceState('seo');
  for (const key of ['deliverable_path', 'deliverable_dir'] as const) {
    const result = validateHandoffSchema(makeOutputPathPolicyHandoff(key, 'seo/'), FAKE_SKILL_NAME);
    assertEqual(result.valid, true, `${key} should accept seo/: ${JSON.stringify(result.errors)}`);
  }
  const logResult = validateHandoffSchema(makeOutputPathPolicyHandoff('log_path', 'seo/logs/run.md'), FAKE_SKILL_NAME);
  assertContains(logResult.errors, 'Invalid output path for outputs.log_path', 'seo log_path should remain restricted');
});

test('structure A subroutine with all inputs removed fails for each input', () => {
  const overrides: Record<string, unknown> = {};
  for (const input of subroutineRequiredInputs) {
    overrides[input.key] = undefined;
  }
  const handoff = makeSubroutineHandoff(subroutineRequiredInputs, overrides);
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertEqual(result.valid, false, 'Should fail validation');
  for (const input of subroutineRequiredInputs) {
    assertContains(result.errors, input.key, `Should report missing input: ${input.key}`);
  }
});

test('dev-build-astro handoff without subroutine remains valid', () => {
  writeWorkspaceState('website');
  const handoff = {
    $schema: 'handoff-v1',
    id: 'dev-build-astro-no-subroutine',
    skill: 'dev-build-astro',
    mode: 'direct',
    inputs: {
      output_path: 'website/test-project',
      project_name: 'test-project',
      business_data_path: '.spec/shared/business/'
    },
    outputs: {
      deliverable_dir: '.spec/development/deliverables/test-subroutine-contracts/',
      log_path: '.spec/development/logs/dev-build-astro/test.md'
    },
    verified_inputs: ['output_path'],
    user_confirmation: { proceed: true }
  };

  const result = validateHandoffSchema(handoff, 'dev-build-astro');
  assertNotContains(result.errors, 'subroutine required', 'No-subroutine dev-build-astro handoff should stay allowed');
  assertEqual(result.valid, true, `Expected dev-build-astro handoff to validate. Errors: ${JSON.stringify(result.errors)}`);
});

test('workspace artifact root accepts the exact root and existing or future descendants', () => {
  writeWorkspaceState('website');
  fs.mkdirSync(path.join(repoRoot(), 'website', 'existing-project'), { recursive: true });
  for (const outputPath of ['website', 'website/', '/website', '/website/', 'website/existing-project', '/website/future-project']) {
    assertEqual(isActiveNamedWorkspaceArtifactPath(outputPath, tempRoot), true, `Shared predicate should accept ${outputPath}`);
    const result = validateHandoffSchema(makeAstroArtifactRootHandoff(outputPath), 'dev-build-astro');
    assertEqual(result.valid, true, `Expected ${outputPath} to pass without an existence requirement: ${JSON.stringify(result.errors)}`);
  }
  fs.rmSync(path.join(repoRoot(), 'website'), { recursive: true, force: true });
});

for (const outputPath of ['site/', 'websites/x', 'seo/', '.']) {
  test(`workspace artifact root rejects ${outputPath}`, () => {
    writeWorkspaceState('website');
    assertEqual(isActiveNamedWorkspaceArtifactPath(outputPath, tempRoot), false, `Shared predicate should reject ${outputPath}`);
    const result = validateHandoffSchema(makeAstroArtifactRootHandoff(outputPath), 'dev-build-astro');
    assertEqual(result.valid, false, `Expected ${outputPath} to be rejected`);
    assertTrue(
      result.errors.includes(`Invalid workspace artifact root for input output_path: expected website/ from /.spec/orchestrator/state.md, got: ${outputPath}`),
      `Mismatch diagnostic should remain byte-identical: ${JSON.stringify(result.errors)}`
    );
  });
}

test('workspace artifact root fails closed without an active workspace', () => {
  writeWorkspaceState(null);
  assertEqual(isActiveNamedWorkspaceArtifactPath('website/project', tempRoot), false, 'Shared predicate should reject without an active workspace');
  const result = validateHandoffSchema(makeAstroArtifactRootHandoff('website/project'), 'dev-build-astro');
  assertEqual(result.valid, false, 'Missing workspace should reject artifact-root paths');
  assertTrue(
    result.errors.includes('Invalid workspace artifact root for input output_path: /.spec/orchestrator/state.md does not name an active workspace; got: website/project'),
    `No-workspace diagnostic should remain byte-identical: ${JSON.stringify(result.errors)}`
  );
});

test('workspace artifact root rejects the global workspace', () => {
  writeWorkspaceState('global');
  assertEqual(isActiveNamedWorkspaceArtifactPath('global/project', tempRoot), false, 'Shared predicate should reject global scope');
  const result = validateHandoffSchema(makeAstroArtifactRootHandoff('global/project'), 'dev-build-astro');
  assertEqual(result.valid, false, 'Global workspace should reject physical artifact roots');
  assertTrue(
    result.errors.includes('Invalid workspace artifact root for input output_path: /.spec/orchestrator/state.md names global, which has no physical /global/ artifact root; got: global/project'),
    `Global diagnostic should remain byte-identical: ${JSON.stringify(result.errors)}`
  );
});

test('classed subroutine manifest enforces workspace descent', () => {
  writeWorkspaceState('website');
  const result = validateHandoffSchema(
    makeAstroArtifactRootHandoff('site/', ['phases/environment-check']),
    'dev-build-astro'
  );
  assertContains(result.errors, 'expected website/', 'Subroutine manifest should enforce its path class');
});

test('environment-check requires output_path instead of defaulting to repository root', () => {
  writeWorkspaceState('website');
  const handoff = makeAstroArtifactRootHandoff('website/project', ['phases/environment-check']);
  delete (handoff.inputs as Record<string, unknown>).output_path;
  handoff.verified_inputs = [];
  const result = validateHandoffSchema(handoff, 'dev-build-astro');
  assertContains(result.errors, 'Missing required input: output_path', 'Omitted output_path should fail before worker execution');
});

test('parent manifest fallback retains workspace artifact-root enforcement', () => {
  writeWorkspaceState('website');
  const result = validateHandoffSchema(
    makeAstroArtifactRootHandoff('site/', ['phases/verification-gates']),
    'dev-build-astro'
  );
  assertContains(result.errors, 'expected website/', 'Input-less subroutine frontmatter should fall back to the classed parent manifest');
});

test('provided optional workspace artifact roots are value-validated', () => {
  writeWorkspaceState('website');
  const provided = validateHandoffSchema(makePagesDeployHandoff('site/'), 'dev-cf-pages-deploy');
  assertContains(provided.errors, 'expected website/', 'Provided optional classed path should be validated');

  const omitted = validateHandoffSchema(makePagesDeployHandoff(), 'dev-cf-pages-deploy');
  assertEqual(omitted.valid, true, `Omitted optional classed path should not become required: ${JSON.stringify(omitted.errors)}`);
});

test('ordinary path inputs retain on-disk existence validation', () => {
  writeWorkspaceState('website');
  const handoff = makePagesDeployHandoff();
  (handoff.inputs as Record<string, unknown>).network_config_path = '.spec/_test-subroutine-contracts/missing-network-config.json';
  const result = validateHandoffSchema(handoff, 'dev-cf-pages-deploy');
  assertContains(result.errors, 'references non-existent file', 'Unclassed paths should retain existence checks');
});

test('global workspace handoff without classed inputs remains valid', () => {
  writeWorkspaceState('global');
  const result = validateHandoffSchema(makeFakeSkillHandoff(), FAKE_SKILL_NAME);
  assertEqual(result.valid, true, `Unclassed global handoff should keep working: ${JSON.stringify(result.errors)}`);
});

cleanupTestDir();
cleanupProvenanceSubroutines();
cleanupFixture();
finish();
