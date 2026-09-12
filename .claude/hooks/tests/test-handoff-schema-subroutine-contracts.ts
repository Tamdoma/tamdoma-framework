#!/usr/bin/env bun
/**
 * Handoff Schema Route Contract Validation Tests
 *
 * Tests effective manifest resolution in validate-handoff-schema.ts:
 * - Route-resolved subroutine frontmatter inputs merge into the effective manifest
 * - Entries without frontmatter inputs fall through to the skill manifest
 * - Removed envelope fields (subroutines/libraries/deliverable_path) are rejected
 * - Output posture comes from skill output-type, never per-subroutine frontmatter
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
  resolveEffectiveInputManifest,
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
  resolveRouteEntries
} = require('../infrastructure/subroutine-registry') as typeof import('../infrastructure/subroutine-registry');
const {
  getSkillContextLoadingContract,
  invalidateCache: invalidateSkillRegistryCache
} = require('../infrastructure/skill-registry') as typeof import('../infrastructure/skill-registry');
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
  { mode: 'blueprint', targets: 'non-empty', declaration: 'none', expectedDispatchValid: false, expectedDiagnostic: 'handoff-subroutines-removed' },
  { mode: 'blueprint', targets: 'omitted', declaration: 'declared', expectedDispatchValid: true, expectedDiagnostic: null },
  { mode: 'blueprint', targets: 'non-empty', declaration: 'declared', expectedDispatchValid: false, expectedDiagnostic: 'handoff-subroutines-removed' },
  { mode: 'direct', targets: 'omitted', declaration: 'none', expectedDispatchValid: true, expectedDiagnostic: null },
  { mode: 'direct', targets: 'non-empty', declaration: 'none', expectedDispatchValid: false, expectedDiagnostic: 'handoff-subroutines-removed' },
  { mode: 'direct', targets: 'omitted', declaration: 'declared', expectedDispatchValid: true, expectedDiagnostic: null },
  { mode: 'direct', targets: 'non-empty', declaration: 'declared', expectedDispatchValid: false, expectedDiagnostic: 'handoff-subroutines-removed' }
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
    ...(encoding.declaration === 'declared' ? { route: 'fixture-route' } : {})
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
    outputs: { deliverable_dir: '.spec/testing/deliverables/', log_path: `.spec/testing/logs/${id}.md` },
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

const ROUTE_FIXTURE_SKILL = 'test-route-fixture';
const ROUTE_FIXTURE_DIR = path.join(repoRoot(), '.claude', 'skills', ROUTE_FIXTURE_SKILL);
const ROUTE_FIXTURE_BLUEPRINT = 'strategy/route-fixture';
const ROUTE_FIXTURE_PHASE = 'route-fixture-phase';

const PARITY_SUBROUTINE_IDS: string[] = [
  'report/parity-directory-test',
  'report/parity-placeholder-test',
  'report/parity-unparseable-test',
  'report/build-report'
];
const PROVENANCE_SUBROUTINE_IDS = [
  'validation/provenance-producer-test',
  'validation/provenance-consumer-test',
  'validation/provenance-directory-test',
  'validation/provenance-placeholder-test',
  'validation/provenance-precondition-test',
  'validation/provenance-variant-test',
  'validation/provenance-unparseable-test',
  'validation/not-present'
];

function routeFixturePhase(route: string): ParsedPhase {
  return {
    name: ROUTE_FIXTURE_PHASE,
    skill: ROUTE_FIXTURE_SKILL,
    checkpoint: false,
    actor: 'skill',
    scope: null,
    parallelizable: false,
    parallel_with: null,
    route
  };
}

function routeFixtureContext(route: string): ReturnType<typeof createHandoffValidationContext> {
  return createHandoffValidationContext(() => resolvedEffectivePhases(ROUTE_FIXTURE_BLUEPRINT, [routeFixturePhase(route)]));
}

function writeRouteFixtureSkill(): void {
  fs.mkdirSync(path.join(ROUTE_FIXTURE_DIR, 'subroutines', 'report'), { recursive: true });
  fs.mkdirSync(path.join(ROUTE_FIXTURE_DIR, 'subroutines', 'validation'), { recursive: true });
  fs.writeFileSync(path.join(ROUTE_FIXTURE_DIR, 'SKILL.md'), `---
name: ${ROUTE_FIXTURE_SKILL}
version: "1.0.0"
description: Temporary route-resolution fixture skill.
output-type: log
routes:
  provenance:
    - validation/provenance-producer-test
    - validation/provenance-consumer-test
  provenance-reversed:
    - validation/provenance-consumer-test
    - validation/provenance-producer-test
  provenance-directory:
    - validation/provenance-directory-test
    - validation/provenance-consumer-test
  provenance-precondition:
    - validation/provenance-precondition-test
    - validation/provenance-consumer-test
  provenance-variant:
    - validation/provenance-producer-test
    - validation/provenance-variant-test
  provenance-missing:
    - validation/provenance-producer-test
    - validation/not-present
  provenance-unparseable:
    - validation/provenance-unparseable-test
    - validation/provenance-consumer-test
  parity-directory:
    - report/parity-directory-test
  parity-placeholder:
    - report/parity-placeholder-test
  parity-unparseable:
    - report/parity-unparseable-test
  parity-union:
    - report/build-report
    - report/parity-directory-test
---

# Route Fixture
`, 'utf8');
  invalidateSkillRegistryCache();
}

function cleanupRouteFixtureSkill(): void {
  fs.rmSync(ROUTE_FIXTURE_DIR, { recursive: true, force: true });
  invalidateSkillRegistryCache();
}

function paritySubroutinePath(subroutineId: string): string {
  return path.join(ROUTE_FIXTURE_DIR, 'subroutines', `${subroutineId}.md`);
}

function writeParitySubroutine(subroutineId: string, outputsWrittenPath: string): void {
  const filePath = paritySubroutinePath(subroutineId);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `---
name: ${subroutineId}
parent_skill: ${ROUTE_FIXTURE_SKILL}
description: Temporary parity test subroutine.
outputs_written:
  - path: "${outputsWrittenPath}"
    description: Temporary parity output
---

# Temporary Parity Test Subroutine
`, 'utf8');
}

function writeParityBuildReport(): void {
  fs.copyFileSync(
    path.join(repoRoot(), '.claude', 'skills', 'test-audit-journey-strategy', 'subroutines', 'report', 'build-report.md'),
    paritySubroutinePath('report/build-report')
  );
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

function writeProvenanceSubroutine(subroutineId: string, inputs: string, outputPath?: string): void {
  const filePath = path.join(ROUTE_FIXTURE_DIR, 'subroutines', `${subroutineId}.md`);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `---
name: ${subroutineId}
parent_skill: ${ROUTE_FIXTURE_SKILL}
inputs:
${inputs}
${outputPath === undefined ? '' : `outputs_written:\n  - path: "${outputPath}"\n` }---

# Provenance Fixture
`, 'utf8');
}

function writeUnparseableProvenanceSubroutine(): void {
  const filePath = path.join(ROUTE_FIXTURE_DIR, 'subroutines', 'validation/provenance-unparseable-test.md');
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

function makeProvenanceHandoff(route: string, inputOverrides: Record<string, unknown> = {}): Record<string, unknown> {
  const deliverableDir = createPlaceholderDir('provenance').replace(/\/$/, '');
  const externalPath = createPlaceholder('provenance-external.json');
  const findingsPath = `${deliverableDir}/findings.json`;
  return {
    $schema: 'handoff-v1',
    id: 'in-phase-provenance',
    skill: ROUTE_FIXTURE_SKILL,
    mode: 'blueprint',
    blueprint: ROUTE_FIXTURE_BLUEPRINT,
    phase: ROUTE_FIXTURE_PHASE,
    objective: 'Verify in-phase input provenance.',
    inputs: { deliverable_dir: deliverableDir, findings_path: findingsPath, external_path: externalPath, ...inputOverrides },
    outputs: { log_path: '.spec/_test-subroutine-contracts/provenance.log' },
    verified_inputs: ['deliverable_dir', 'findings_path', 'external_path'],
    user_confirmation: { proceed: true }
  };
}

function routeEntriesFor(route: string): string[] {
  return resolveRouteEntries(ROUTE_FIXTURE_SKILL, routeFixturePhase(route)).entries;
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
  verifiedInputs.push('business_data_path');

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

function makeFallbackSubroutineHandoff(inputOverrides: Record<string, unknown> = {}): Record<string, unknown> {
  const handoff = makeSkillManifestHandoff(inputOverrides);
  (handoff as any).verified_inputs = ['output_path', 'ia_path', 'wireframes_path'];
  return handoff;
}

function makeFakeSkillHandoff(): Record<string, unknown> {
  return {
    $schema: 'handoff-v1',
    id: 'subroutine-fake-skill',
    skill: FAKE_SKILL_NAME,
    mode: 'direct',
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

type OutputPathKey = 'log_path' | 'deliverable_dir';

function makeOutputPathPolicyHandoff(key: OutputPathKey, value: string): Record<string, unknown> {
  const outputs: Record<string, string> = {
    log_path: '.spec/test/logs/path-policy.md',
    deliverable_dir: '.spec/test/deliverables/'
  };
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

function makeLogSkillPostureHandoff(skill: string): Record<string, unknown> {
  return {
    $schema: 'handoff-v1',
    id: `${skill}-output-posture`,
    skill,
    mode: 'direct',
    inputs: {},
    outputs: {
      log_path: `.spec/administration/logs/${skill}/posture.md`
    },
    user_confirmation: { proceed: true }
  };
}

function makeAstroArtifactRootHandoff(outputPath: string): Record<string, unknown> {
  return {
    $schema: 'handoff-v1',
    id: 'workspace-artifact-root',
    skill: 'dev-build-astro',
    mode: 'direct',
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
      deliverable_dir: '.spec/development/deliverables/test-subroutine-contracts/',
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

const JOURNEY_FIXTURE_BLUEPRINT = 'strategy/journey-parity-fixture';
const JOURNEY_FIXTURE_PHASE = 'journey-parity-phase';

function journeyPhase(route: string, skill = 'test-audit-journey-strategy'): ParsedPhase {
  return {
    name: JOURNEY_FIXTURE_PHASE,
    skill,
    checkpoint: false,
    actor: 'skill',
    scope: null,
    parallelizable: false,
    parallel_with: null,
    route
  };
}

function journeyContext(route: string, skill = 'test-audit-journey-strategy'): ReturnType<typeof createHandoffValidationContext> {
  return createHandoffValidationContext(() => resolvedEffectivePhases(JOURNEY_FIXTURE_BLUEPRINT, [journeyPhase(route, skill)]));
}

function makeJourneyStrategyHandoff(
  outputs: Record<string, unknown>,
  inputOverrides: Record<string, unknown> = {}
): Record<string, unknown> {
  const runPath = createPlaceholderDir('journey-strategy-acme');
  return {
    $schema: 'handoff-v1',
    id: 'journey-strategy-report',
    skill: 'test-audit-journey-strategy',
    mode: 'blueprint',
    blueprint: JOURNEY_FIXTURE_BLUEPRINT,
    phase: JOURNEY_FIXTURE_PHASE,
    objective: 'Verify route output parity.',
    inputs: {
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

function makeRouteFixtureParityHandoff(
  route: string,
  outputs: Record<string, unknown>,
  inputOverrides: Record<string, unknown> = {}
): Record<string, unknown> {
  const runPath = createPlaceholderDir('route-fixture-acme');
  return {
    $schema: 'handoff-v1',
    id: `route-fixture-${route}`,
    skill: ROUTE_FIXTURE_SKILL,
    mode: 'blueprint',
    blueprint: ROUTE_FIXTURE_BLUEPRINT,
    phase: ROUTE_FIXTURE_PHASE,
    objective: 'Verify route output parity.',
    inputs: {
      client_slug: 'acme',
      run_path: runPath,
      ...inputOverrides
    },
    outputs: {
      log_path: '.spec/_test-subroutine-contracts/parity.log',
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
writeRouteFixtureSkill();
process.on('exit', cleanupRouteFixtureSkill);

let subroutineRequiredInputs: ParsedInput[];
let routeRequiredInputs: ParsedInput[];
let outputsWrittenEntries: ParsedOutputWritten[];
let sharedOutputsWrittenEntries: ParsedOutputWritten[];
try {
  subroutineRequiredInputs = parseSubroutineRequiredInputs(SKILL_NAME, STRUCTURE_A_SUBROUTINE_ID);
  const defaultRouteManifest = resolveEffectiveInputManifest(
    { skill: SKILL_NAME, inputs: {} },
    resolveRouteEntries(SKILL_NAME, null).entries
  );
  routeRequiredInputs = (defaultRouteManifest?.required ?? [])
    .filter((entry) => typeof entry?.key === 'string' && typeof entry?.type === 'string')
    .map((entry) => ({
      key: entry.key,
      type: entry.type,
      description: typeof entry.description === 'string' ? entry.description : 'no description'
    }));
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

test('removed envelope fields are rejected with their named errors', () => {
  const base = makeLogSkillPostureHandoff('admin-activate-partner');
  const withSubroutines = validateHandoffSchema({ ...base, subroutines: ['phases/fixture-target'] }, 'admin-activate-partner');
  assertContains(withSubroutines.errors, 'handoff-subroutines-removed', 'Carried subroutines should name the removal error');
  const withLibraries = validateHandoffSchema({ ...base, libraries: ['libraries/x.md'] }, 'admin-activate-partner');
  assertContains(withLibraries.errors, 'handoff-libraries-removed', 'Carried libraries should name the removal error');
  const withDeliverablePath = validateHandoffSchema(
    { ...base, outputs: { ...base.outputs, deliverable_path: '.spec/test/deliverables/x.md' } },
    'admin-activate-partner'
  );
  assertContains(withDeliverablePath.errors, 'handoff-deliverable-path-removed', 'Carried deliverable_path should name the removal error');
});

test('output posture comes from the skill output-type, never the subroutine catalog', () => {
  for (const skill of ['admin-activate-partner', 'admin-activate-workspace']) {
    const result = validateHandoffSchema(makeLogSkillPostureHandoff(skill), skill);
    assertNotContains(result.errors, 'Missing outputs.deliverable_dir', `${skill} log posture should need only log_path`);
    assertEqual(result.valid, true, `${skill} log-only handoff should validate: ${JSON.stringify(result.errors)}`);
  }

  const verifyHandoff = makeLogSkillPostureHandoff('test-verify');
  verifyHandoff.inputs = { phase_handoff_path: createPlaceholder('phase-handoff.json') };
  verifyHandoff.verified_inputs = ['phase_handoff_path'];
  const verifyResult = validateHandoffSchema(verifyHandoff, 'test-verify');
  assertNotContains(verifyResult.errors, 'Missing outputs.deliverable_dir', 'test-verify log posture should need only log_path');
  assertEqual(verifyResult.valid, true, `test-verify log-only handoff should validate: ${JSON.stringify(verifyResult.errors)}`);

  for (const skill of ['dev-lens-connector']) {
    const result = validateHandoffSchema(makeLogSkillPostureHandoff(skill), skill);
    assertContains(result.errors, 'Missing outputs.deliverable_dir', `${skill} artifact posture should retain the deliverable requirement`);
  }

  for (const skill of ['dev-build-astro', 'test-content-quality']) {
    const result = validateHandoffSchema(makeLogSkillPostureHandoff(skill), skill);
    assertNotContains(result.errors, 'Missing outputs.deliverable_dir', `${skill} is output-type log and needs only log_path`);
  }
});

test('log-skill batch work still requires deliverable_dir', () => {
  const handoff = makeLogSkillPostureHandoff('admin-activate-workspace');
  handoff.work = { items: ['fixture'] };
  const result = validateHandoffSchema(handoff, 'admin-activate-workspace');
  assertContains(result.errors, 'work.items requires outputs.deliverable_dir', 'Batch requirements should remain below the skill-posture exemption');
});

test('default route manifests retain required-input enforcement', () => {
  const handoff = makeLogSkillPostureHandoff('dev-lens-connector');
  handoff.outputs = {
    log_path: '.spec/development/logs/dev-lens-connector/posture.md',
    deliverable_dir: '.spec/development/deliverables/lens-posture/'
  };
  const result = validateHandoffSchema(handoff, 'dev-lens-connector');
  assertContains(result.errors, 'Missing required input: project_name', 'Default route provision manifest should require project_name');
  assertContains(result.errors, 'Missing required input: mockup_host', 'Default route provision manifest should require mockup_host');
});

test('subroutine catalog discovery is recursive, Markdown-only, and excludes underscore-prefixed skills', () => {
  const fixtureRoot = path.join(tempRoot, '.temp', 'subroutine-catalog-fixture');
  const skillsRoot = path.join(fixtureRoot, '.claude', 'skills');
  fs.mkdirSync(path.join(skillsRoot, 'admin-empty', 'subroutines', 'nested'), { recursive: true });
  fs.mkdirSync(path.join(skillsRoot, 'admin-text', 'subroutines', 'nested'), { recursive: true });
  fs.writeFileSync(path.join(skillsRoot, 'admin-text', 'subroutines', 'nested', 'README.txt'), 'not canonical\n', 'utf8');
  for (const skill of ['admin-nested', '_template', '_private']) {
    const filePath = path.join(skillsRoot, skill, 'subroutines', 'phases', 'deep.md');
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, '# Deep\n', 'utf8');
  }
  try {
    const files = canonicalSubroutineMarkdownFiles(fixtureRoot);
    assertEqual(files.length, 1, `Expected only one canonical Markdown file: ${JSON.stringify(files)}`);
    assertEqual(files[0].skill, 'admin-nested', 'Nested canonical file should retain skill identity');
    assertEqual(files[0].subroutine, 'phases/deep', 'Nested canonical file should retain subroutine identity');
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
console.log('Default route: merged subroutine manifests');

test('handoff satisfying the default route manifest passes validation', () => {
  const handoff = makeSubroutineHandoff(routeRequiredInputs);
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertEqual(result.valid, true, `Should pass validation. Errors: ${JSON.stringify(result.errors)}`);
  assertEqual(result.errors.length, 0, `Should have no errors. Got: ${JSON.stringify(result.errors)}`);
});

test('default route manifest enforces verified_inputs for path inputs', () => {
  const handoff = makeSubroutineHandoff(routeRequiredInputs, {}, {}, false);
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertContains(result.errors, 'verified_inputs is required', 'Route manifest should enforce verified_inputs for path inputs');
});

test('default route handoff result includes warnings array', () => {
  const handoff = makeSubroutineHandoff(routeRequiredInputs);
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertTrue(Array.isArray(result.warnings), 'Should have warnings array');
});

console.log('');
console.log('Default route with missing required input:');

test('handoff missing first route required input fails', () => {
  const firstInput = routeRequiredInputs[0];
  const handoff = makeSubroutineHandoff(routeRequiredInputs, {
    [firstInput.key]: undefined
  });
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertEqual(result.valid, false, 'Should fail validation');
  assertContains(result.errors, `Missing required input: ${firstInput.key}`, `Should mention missing input ${firstInput.key}`);
});

test('handoff with null route required input fails', () => {
  const firstInput = routeRequiredInputs[0];
  const handoff = makeSubroutineHandoff(routeRequiredInputs, {
    [firstInput.key]: null
  });
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertEqual(result.valid, false, 'Should fail validation');
  assertContains(result.errors, `Missing required input: ${firstInput.key}`, `Should mention missing input ${firstInput.key}`);
});

test('handoff with empty string route required input fails', () => {
  const firstInput = routeRequiredInputs[0];
  const handoff = makeSubroutineHandoff(routeRequiredInputs, {
    [firstInput.key]: ''
  });
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertEqual(result.valid, false, 'Should fail validation');
  assertContains(result.errors, `Invalid path for input ${firstInput.key}: path cannot be empty`, `Should reject empty path input ${firstInput.key}`);
});

test('handoff with multiple missing route inputs reports all', () => {
  const overrides: Record<string, unknown> = {};
  const missingKeys: string[] = [];

  for (let i = 0; i < Math.min(2, routeRequiredInputs.length); i++) {
    overrides[routeRequiredInputs[i].key] = undefined;
    missingKeys.push(routeRequiredInputs[i].key);
  }

  const handoff = makeSubroutineHandoff(routeRequiredInputs, overrides);
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertEqual(result.valid, false, 'Should fail validation');
  for (const key of missingKeys) {
    assertContains(result.errors, key, `Should mention missing input ${key}`);
  }
});

test('error message includes input description from the resolved manifest', () => {
  const firstInput = routeRequiredInputs[0];
  const handoff = makeSubroutineHandoff(routeRequiredInputs, {
    [firstInput.key]: undefined
  });
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertContains(result.errors, firstInput.description, `Error should include the description "${firstInput.description}"`);
});

console.log('');
console.log('Route entries without frontmatter inputs fall through to the skill manifest');

test('route entries without inputs fall back to the skill manifest', () => {
  const handoff = makeFallbackSubroutineHandoff({
    ia_path: undefined
  });
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertEqual(result.valid, false, 'Should fail validation');
  assertContains(result.errors, 'ia_path', 'Should mention missing ia_path from skill manifest');
});

test('route entries without inputs pass with all skill manifest inputs', () => {
  const handoff = makeFallbackSubroutineHandoff();
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertNotContains(result.errors, 'Missing required input: output_path', 'Should not complain about output_path');
  assertNotContains(result.errors, 'Missing required input: ia_path', 'Should not complain about ia_path');
  assertNotContains(result.errors, 'Missing required input: wireframes_path', 'Should not complain about wireframes_path');
});

test('skill manifest still enforces verified_inputs after fallthrough', () => {
  const handoff = makeFallbackSubroutineHandoff();
  delete (handoff as any).verified_inputs;
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertContains(result.errors, 'verified_inputs is required', 'Should enforce verified_inputs after falling through to the skill manifest');
});

console.log('');
console.log('Skill without manifest:');

test('handoff for non-existent skill passes gracefully', () => {
  const handoff = makeFakeSkillHandoff();
  const result = validateHandoffSchema(handoff, FAKE_SKILL_NAME);
  assertEqual(result.valid, true, `Should pass validation. Errors: ${JSON.stringify(result.errors)}`);
  assertEqual(result.errors.length, 0, `Should have no errors. Got: ${JSON.stringify(result.errors)}`);
});

test('handoff for skill without manifest has no manifest errors', () => {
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
  const handoff = makeProvenanceHandoff('provenance');
  const findingsPath = (handoff.inputs as Record<string, string>).findings_path;
  assertEqual(fs.existsSync(path.join(repoRoot(), findingsPath)), false, 'Forward target must not be materialized by the fixture');
  const result = validateHandoffSchema(handoff, ROUTE_FIXTURE_SKILL, routeFixtureContext('provenance'));
  assertNotContains(result.errors, 'findings_path" references non-existent file', 'Matched earlier output should exempt existence only');
  assertEqual(result.valid, true, `Matched provenance handoff should validate: ${JSON.stringify(result.errors)}`);
});

test('later producer does not satisfy an earlier consumer', () => {
  writeBasicProvenancePair();
  const handoff = makeProvenanceHandoff('provenance-reversed');
  const result = validateHandoffSchema(handoff, ROUTE_FIXTURE_SKILL, routeFixtureContext('provenance-reversed'));
  assertContains(result.errors, 'findings_path" references non-existent file', 'Reversed order must retain existence enforcement');
});

test('different earlier file output reports candidates and retains existence enforcement', () => {
  writeBasicProvenancePair();
  const handoff = makeProvenanceHandoff(
    'provenance',
    { findings_path: `${createPlaceholderDir('provenance')}other.json` }
  );
  const result = validateHandoffSchema(handoff, ROUTE_FIXTURE_SKILL, routeFixtureContext('provenance'));
  assertContains(result.errors, 'findings_path" references non-existent file', 'Unmatched target must retain existence enforcement');
  assertContains(result.errors, 'earlier declared outputs considered', 'Mismatch should name the candidates considered');
  assertContains(result.errors, 'provenance-producer-test', 'Candidate diagnostic should name the producer');
});

test('directory-shaped earlier declaration grants provenance to contained inputs', () => {
  writeProvenanceSubroutine('validation/provenance-directory-test', `  required:
    - key: deliverable_dir
      type: path
`, '[deliverable_dir]/');
  writeProvenanceSubroutine('validation/provenance-consumer-test', `  required:
    - key: findings_path
      type: path
  `);
  const handoff = makeProvenanceHandoff('provenance-directory');
  const result = validateHandoffSchema(handoff, ROUTE_FIXTURE_SKILL, routeFixtureContext('provenance-directory'));
  assertEqual(resolveInPhaseInputKeys(handoff, routeEntriesFor('provenance-directory')).has('findings_path'), true, 'Directory-shaped output should grant provenance to contained inputs');
  assertNotContains(result.errors, 'findings_path" references non-existent file', 'Provenanced findings path should skip existence enforcement');
});

test('unresolved earlier output placeholder does not grant provenance', () => {
  writeBasicProvenancePair('[missing_key]/findings.json');
  const handoff = makeProvenanceHandoff('provenance');
  const result = validateHandoffSchema(handoff, ROUTE_FIXTURE_SKILL, routeFixtureContext('provenance'));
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
  const handoff = makeProvenanceHandoff('provenance-precondition');
  assertEqual(resolveInPhaseInputKeys(handoff, routeEntriesFor('provenance-precondition')).has('findings_path'), false, 'Earlier precondition must exclude the key');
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
  const handoff = makeProvenanceHandoff('provenance-variant', { gate: 'inactive' });
  assertEqual(resolveInPhaseInputKeys(handoff, routeEntriesFor('provenance-variant')).has('findings_path'), false, 'Inactive variant must not contribute provenance');
});

test('missing subroutine manifest does not fall back to the skill manifest for provenance', () => {
  writeProvenanceSubroutine('validation/provenance-producer-test', `  required:
    - key: deliverable_dir
      type: path
  `, '[deliverable_dir]/findings.json');
  const handoff = makeProvenanceHandoff('provenance-missing');
  assertEqual(resolveInPhaseInputKeys(handoff, routeEntriesFor('provenance-missing')).has('findings_path'), false, 'Missing manifest contributes no required inputs, so no provenance keys');
});

test('unparseable producer frontmatter grants no provenance and retains its parity diagnostic', () => {
  writeUnparseableProvenanceSubroutine();
  writeProvenanceSubroutine('validation/provenance-consumer-test', `  required:
    - key: findings_path
      type: path
`);
  const handoff = makeProvenanceHandoff('provenance-unparseable');
  const result = validateHandoffSchema(handoff, ROUTE_FIXTURE_SKILL, routeFixtureContext('provenance-unparseable'));
  assertContains(result.errors, 'subroutine-outputs-written-unparseable', 'Unparseable producer should retain the parity diagnostic');
  assertContains(result.errors, 'findings_path" references non-existent file', 'Unparseable producer must not grant provenance');
});

test('path traversal remains blocked for an otherwise matched in-phase input', () => {
  writeBasicProvenancePair('[deliverable_dir]/../findings.json');
  const handoff = makeProvenanceHandoff(
    'provenance',
    { findings_path: '.spec/_test-subroutine-contracts/provenance/../findings.json' }
  );
  const result = validateHandoffSchema(handoff, ROUTE_FIXTURE_SKILL, routeFixtureContext('provenance'));
  assertContains(result.errors, 'path traversal', 'Existence exemption must retain path security');
});

test('unrelated absent required path remains blocked', () => {
  writeBasicProvenancePair();
  const handoff = makeProvenanceHandoff(
    'provenance',
    { external_path: '.spec/_test-subroutine-contracts/missing-external.json' }
  );
  const result = validateHandoffSchema(handoff, ROUTE_FIXTURE_SKILL, routeFixtureContext('provenance'));
  assertContains(result.errors, 'external_path" references non-existent file', 'External precondition must still exist before dispatch');
});

console.log('');
console.log('Route-resolved subroutine output parity:');

test('route output parity accepts a deliverable_dir covering the report file', () => {
  const handoff = makeJourneyStrategyHandoff({
    deliverable_dir: '.spec/workspaces/strategy/deliverables/audit/journey-strategy/acme/'
  });
  const result = validateHandoffSchema(handoff, 'test-audit-journey-strategy', journeyContext('report'));
  assertNotContains(result.errors, 'output-parity-mismatch', 'Covering report directory should satisfy outputs_written');
  assertEqual(result.valid, true, `Expected matching report handoff to validate. Errors: ${JSON.stringify(result.errors)}`);
});

test('route output parity rejects report subdirectory drift for file authority', () => {
  const handoff = makeJourneyStrategyHandoff({
    deliverable_dir: '.spec/workspaces/strategy/deliverables/audit/journey-strategy/acme/report/'
  });
  const result = validateHandoffSchema(handoff, 'test-audit-journey-strategy', journeyContext('report'));
  assertContains(result.errors, 'output-parity-mismatch', 'Drifted report directory should not satisfy file authority');
  assertContains(result.errors, 'outputs.deliverable_dir', 'Mismatch should name the handoff output field');
  assertContains(result.errors, '.spec/workspaces/strategy/deliverables/audit/journey-strategy/acme/report.md', 'Mismatch should name the normalized candidate');
});

test('route output parity accepts containment for directory-shaped authority', () => {
  writeParitySubroutine('report/parity-directory-test', '.spec/workspaces/strategy/deliverables/audit/journey-strategy/[client_slug]/');
  const handoff = makeRouteFixtureParityHandoff('parity-directory', {
    deliverable_dir: '.spec/workspaces/strategy/deliverables/audit/journey-strategy/acme/report/'
  });
  const result = validateHandoffSchema(handoff, ROUTE_FIXTURE_SKILL, routeFixtureContext('parity-directory'));
  assertContains(result.errors, 'output-parity-mismatch', 'A deliverable_dir inside the declared directory should not cover it');
  const covering = makeRouteFixtureParityHandoff('parity-directory', {
    deliverable_dir: '.spec/workspaces/strategy/deliverables/audit/journey-strategy/acme/'
  });
  const coveringResult = validateHandoffSchema(covering, ROUTE_FIXTURE_SKILL, routeFixtureContext('parity-directory'));
  assertNotContains(coveringResult.errors, 'output-parity-mismatch', 'Directory-shaped authority should allow the declared directory itself');
  assertEqual(coveringResult.valid, true, `Expected covering directory-shaped handoff to validate. Errors: ${JSON.stringify(coveringResult.errors)}`);
});

test('route output parity rejects unresolved outputs_written placeholders', () => {
  writeParitySubroutine('report/parity-placeholder-test', '.spec/workspaces/strategy/deliverables/audit/journey-strategy/[missing_key]/report.md');
  const handoff = makeRouteFixtureParityHandoff('parity-placeholder', {
    deliverable_dir: '.spec/workspaces/strategy/deliverables/audit/journey-strategy/acme/'
  });
  const result = validateHandoffSchema(handoff, ROUTE_FIXTURE_SKILL, routeFixtureContext('parity-placeholder'));
  assertContains(result.errors, 'subroutine-output-placeholder-unresolved', 'Unresolved placeholder should block dispatch');
  assertContains(result.errors, '[missing_key]', 'Error should name the unresolved placeholder key');
});

test('route output parity requires every union candidate inside deliverable_dir', () => {
  writeParityBuildReport();
  writeParitySubroutine('report/parity-directory-test', '.spec/workspaces/strategy/deliverables/audit/journey-strategy/[client_slug]/');
  const handoff = makeRouteFixtureParityHandoff('parity-union', {
    deliverable_dir: '.spec/workspaces/strategy/deliverables/audit/journey-strategy/acme/'
  });
  const result = validateHandoffSchema(handoff, ROUTE_FIXTURE_SKILL, routeFixtureContext('parity-union'));
  assertNotContains(result.errors, 'output-parity-mismatch', 'A deliverable_dir covering every route candidate should satisfy parity');
  assertEqual(result.valid, true, `Expected multi-entry union handoff to validate. Errors: ${JSON.stringify(result.errors)}`);
});

test('route output parity rejects unparseable outputs_written frontmatter', () => {
  writeUnparseableParitySubroutine();
  const handoff = makeRouteFixtureParityHandoff('parity-unparseable', {
    deliverable_dir: '.spec/workspaces/strategy/deliverables/audit/journey-strategy/acme/'
  });
  const result = validateHandoffSchema(handoff, ROUTE_FIXTURE_SKILL, routeFixtureContext('parity-unparseable'));
  assertContains(result.errors, 'subroutine-outputs-written-unparseable', 'Unparseable outputs_written should block dispatch');
  assertContains(result.errors, 'report/parity-unparseable-test', 'Error should name the route subroutine');
});

console.log('');
console.log('Edge cases:');

test('carried subroutines are rejected regardless of their values', () => {
  for (const value of [
    ['units/not-a-real-subroutine'],
    ['not-a-partitioned-id'],
    [` ${STRUCTURE_A_SUBROUTINE_ID}`],
    [STRUCTURE_A_PARTIAL_SUBROUTINE_ID, STRUCTURE_A_PARTIAL_SUBROUTINE_ID],
    [STRUCTURE_B_SUBROUTINE_ID]
  ]) {
    const handoff = makeSkillManifestHandoff();
    (handoff as any).subroutines = value;
    const result = validateHandoffSchema(handoff, SKILL_NAME);
    assertContains(result.errors, 'handoff-subroutines-removed', `Should reject carried subroutines ${JSON.stringify(value)}`);
  }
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

  const iaPhase = {
    name: 'information-architecture',
    skill: 'arch-create-ia',
    checkpoint: false,
    actor: 'skill',
    scope: null,
    parallelizable: false,
    parallel_with: null,
    route: 'national-brand'
  } satisfies ParsedPhase;
  const iaContext = createHandoffValidationContext(() =>
    resolvedEffectivePhases('website/national-brand-website', [iaPhase])
  );
  const validationResult = validateHandoffSchema(handoff, 'arch-create-ia', iaContext);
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
  // The injection rule resolves the route from live effective-phase state; without a
  // matching live blueprint it falls back to the skill's default route.
  const routeEntries = resolveRouteEntries('arch-create-ia', null).entries;
  const expectedLibraries = new Set([...contract.always, ...routeEntries.flatMap((target) => contract.subroutines[target] ?? [])]);
  assertEqual(
    prompt.split('### Library:').length - 1,
    expectedLibraries.size,
    'Expected one injected library section per always+selected-subroutine library from .claude/skills/arch-create-ia/SKILL.md for .claude/workspaces/website/blueprints/national-brand-website.md'
  );
});

writeBlueprintState();

test('blueprint handoff carrying subroutines is rejected', () => {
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
  assertContains(result.errors, 'handoff-subroutines-removed', 'Should reject carried subroutines in blueprint mode');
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

test('blueprint phase assigned to another skill blocks with skill-not-allowed-in-phase', () => {
  const handoff = {
    $schema: 'handoff-v1',
    id: 'phase-skill-mismatch',
    skill: 'test-audit-technical-seo',
    mode: 'blueprint',
    blueprint: 'website/local-business-website',
    phase: 'wireframing',
    objective: 'Verify skill/phase binding.',
    inputs: {},
    outputs: {
      deliverable_dir: '.spec/testing/deliverables/seo/',
      log_path: '.spec/testing/logs/seo-skill-mismatch.md'
    },
    user_confirmation: { proceed: true }
  };
  const result = validateHandoffSchema(handoff, 'test-audit-technical-seo');
  assertContains(result.errors, 'skill-not-allowed-in-phase', 'Should block a phase assigned to another skill');
});

test('blueprint phase scope mismatch blocks with phase-scope-mismatch', () => {
  const handoff = {
    $schema: 'handoff-v1',
    id: 'phase-scope-mismatch',
    skill: 'test-audit-technical-seo',
    mode: 'blueprint',
    blueprint: 'website/local-business-website',
    phase: 'seo-planning',
    scope: 'wrong-scope',
    objective: 'Verify scope binding.',
    inputs: {},
    outputs: {
      deliverable_dir: '.spec/testing/deliverables/seo/',
      log_path: '.spec/testing/logs/seo-scope-mismatch.md'
    },
    user_confirmation: { proceed: true }
  };
  const result = validateHandoffSchema(handoff, 'test-audit-technical-seo');
  assertContains(result.errors, 'phase-scope-mismatch', 'Should block a carried scope the phase does not declare');
});

test('blueprint phase route must exist in the skill routes map', () => {
  const unknownRoutePhase = {
    name: 'route-fixture-phase',
    skill: 'test-audit-technical-seo',
    checkpoint: false,
    actor: 'skill',
    scope: null,
    parallelizable: false,
    parallel_with: null,
    route: 'not-a-route'
  } satisfies ParsedPhase;
  const context = createHandoffValidationContext(() =>
    resolvedEffectivePhases('website/route-fixture', [unknownRoutePhase])
  );
  const handoff = {
    $schema: 'handoff-v1',
    id: 'phase-route-unknown',
    skill: 'test-audit-technical-seo',
    mode: 'blueprint',
    blueprint: 'website/route-fixture',
    phase: 'route-fixture-phase',
    objective: 'Verify route binding.',
    inputs: {},
    outputs: {
      deliverable_dir: '.spec/testing/deliverables/seo/',
      log_path: '.spec/testing/logs/seo-route-unknown.md'
    },
    user_confirmation: { proceed: true }
  };
  const result = validateHandoffSchema(handoff, 'test-audit-technical-seo', context);
  assertContains(result.errors, 'phase-route-unknown', 'Should block a route absent from the skill routes map');
  assertContains(result.errors, 'not-a-route', 'Should name the unknown route');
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
  const firstInput = routeRequiredInputs[0];
  const handoff = makeSubroutineHandoff(routeRequiredInputs, {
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
  const handoff = makeSubroutineHandoff(routeRequiredInputs, {}, {
    user_confirmation: { proceed: false }
  });
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertEqual(result.valid, true, `Should accept compatibility metadata. Errors: ${JSON.stringify(result.errors)}`);
});

test('subroutine handoff accepts omitted confirmation metadata', () => {
  const handoff = makeSubroutineHandoff(routeRequiredInputs);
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
    const handoff = makeSubroutineHandoff(routeRequiredInputs, {}, {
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
    const handoff = makeSubroutineHandoff(routeRequiredInputs, {}, { id: invalidId.value });
    const result = validateHandoffSchema(handoff, SKILL_NAME);
    assertContains(result.errors, invalidId.expected, `Expected identity error for ${JSON.stringify(invalidId.value)}`);
  }
});

test('handoff identity accepts an opaque 200-character map key', () => {
  const handoff = makeSubroutineHandoff(routeRequiredInputs, {}, { id: 'x'.repeat(200) });
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertEqual(result.valid, true, `Expected bounded opaque ID to pass. Errors: ${JSON.stringify(result.errors)}`);
});

test('subroutine handoff still enforces output path policy', () => {
  const handoff = makeSubroutineHandoff(routeRequiredInputs, {}, {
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
  for (const key of ['log_path', 'deliverable_dir'] as const) {
    for (const value of ['.spec/path-policy/out.md', '/.spec/path-policy/out.md', '.temp/path-policy/out.md', '/.temp/path-policy/out.md']) {
      const result = validateHandoffSchema(makeOutputPathPolicyHandoff(key, value), FAKE_SKILL_NAME);
      assertEqual(result.valid, true, `${key} should accept ${value}: ${JSON.stringify(result.errors)}`);
    }
  }
});

test('active named workspace root accepts only deliverable keys in all normalized forms', () => {
  writeWorkspaceState('website');
  for (const key of ['deliverable_dir'] as const) {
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
    for (const key of ['deliverable_dir'] as const) {
      const result = validateHandoffSchema(makeOutputPathPolicyHandoff(key, testCase.value), FAKE_SKILL_NAME);
      assertContains(result.errors, `Invalid output path for outputs.${key}`, `${key} should reject ${testCase.value}`);
    }
  }
});

test('seo workspace accepts seo root deliverables but not seo logs', () => {
  writeWorkspaceState('seo');
  for (const key of ['deliverable_dir'] as const) {
    const result = validateHandoffSchema(makeOutputPathPolicyHandoff(key, 'seo/'), FAKE_SKILL_NAME);
    assertEqual(result.valid, true, `${key} should accept seo/: ${JSON.stringify(result.errors)}`);
  }
  const logResult = validateHandoffSchema(makeOutputPathPolicyHandoff('log_path', 'seo/logs/run.md'), FAKE_SKILL_NAME);
  assertContains(logResult.errors, 'Invalid output path for outputs.log_path', 'seo log_path should remain restricted');
});

test('default route handoff with all inputs removed fails for each input', () => {
  const overrides: Record<string, unknown> = {};
  for (const input of routeRequiredInputs) {
    overrides[input.key] = undefined;
  }
  const handoff = makeSubroutineHandoff(routeRequiredInputs, overrides);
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

test('default route manifest enforces workspace descent for classed inputs', () => {
  writeWorkspaceState('website');
  const result = validateHandoffSchema(
    makeAstroArtifactRootHandoff('site/'),
    'dev-build-astro'
  );
  assertContains(result.errors, 'expected website/', 'Route manifest should enforce its path class');
});

test('default route requires output_path instead of defaulting to repository root', () => {
  writeWorkspaceState('website');
  const handoff = makeAstroArtifactRootHandoff('website/project');
  delete (handoff.inputs as Record<string, unknown>).output_path;
  handoff.verified_inputs = [];
  const result = validateHandoffSchema(handoff, 'dev-build-astro');
  assertContains(result.errors, 'Missing required input: output_path', 'Omitted output_path should fail before worker execution');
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

test('removed rules are absent from the engine registry and rules directory', () => {
  const rulesDir = path.join(sourceRoot, '.claude', 'hooks', 'infrastructure', 'enforcement', 'rules');
  const ruleFiles = fs.readdirSync(rulesDir).filter((entry) => entry.endsWith('.ts'));
  assertEqual(ruleFiles.includes('subroutine-output-posture.ts'), false, 'subroutine-output-posture rule file must be deleted');
  const { getApplicableRules } = require('../infrastructure/enforcement/engine');
  const ruleIds = getApplicableRules('Skill', 'pre').map((rule: { id: string }) => rule.id);
  assertEqual(ruleIds.includes('subroutine-output-posture'), false, 'subroutine-output-posture must not be registered');
});

test('pretool-skill creates declared output directories before enforcement', () => {
  const { spawnSync } = require('child_process');
  const handoffPath = '.spec/_test-pretool-skill-dirs/handoff.json';
  fs.mkdirSync(path.join(tempRoot, '.spec', '_test-pretool-skill-dirs'), { recursive: true });
  fs.writeFileSync(path.join(tempRoot, handoffPath), JSON.stringify({
    $schema: 'handoff-v1',
    id: 'pretool-skill-dir-creation',
    skill: 'test-verify',
    mode: 'direct',
    inputs: { phase_handoff_path: handoffPath },
    outputs: {
      deliverable_dir: '.spec/_test-pretool-skill-dirs/deliverables/',
      log_path: '.spec/_test-pretool-skill-dirs/logs/run.md'
    },
    verified_inputs: ['phase_handoff_path'],
    user_confirmation: { proceed: true }
  }), 'utf8');

  const result = spawnSync('bun', [path.join(sourceRoot, '.claude', 'hooks', 'pretool', 'pretool-skill.ts')], {
    cwd: tempRoot,
    input: JSON.stringify({
      tool_name: 'Skill',
      tool_input: { skill: 'test-verify', args: handoffPath }
    }),
    encoding: 'utf8',
    timeout: 15000,
    env: {
      ...process.env,
      CLAUDE_PROJECT_DIR: tempRoot,
      TAMDOMA_TEST_SPEC_ROOT: path.join(tempRoot, '.spec'),
      TAMDOMA_TEST_MODE: 'true'
    }
  });

  assertEqual(
    fs.existsSync(path.join(tempRoot, '.spec', '_test-pretool-skill-dirs', 'deliverables')),
    true,
    `deliverable_dir must be created by pretool-skill: ${result.stderr}`
  );
  assertEqual(
    fs.existsSync(path.join(tempRoot, '.spec', '_test-pretool-skill-dirs', 'logs')),
    true,
    'log_path parent must be created by pretool-skill'
  );
});

cleanupTestDir();
cleanupFixture();
finish();
