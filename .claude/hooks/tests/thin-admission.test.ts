/**
 * thin-admission.test.ts
 *
 * Proves thin admission (plan D1-D4) through validateHandoffSchema on a private
 * .claude mirror: the receiving contract is the route's first entry, admission
 * keeps envelope, type and enum checks, drops verified_inputs and path existence,
 * and refuses a route whose receiving file is missing or unparseable with
 * RECEIVING_CONTRACT_UNLOADABLE.
 */

import { afterAll, beforeAll, expect, test } from 'bun:test';
import * as fs from 'fs';
import * as path from 'path';
import { rootSpecPath } from '../infrastructure/paths';
import { invalidateCache as invalidateSkillRegistryCache } from '../infrastructure/skill-registry';
import { validateHandoffSchema } from '../validation/validate-handoff-schema';
import { writeActiveWorkspaceState } from './harness/state-fixtures';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';
import { resetRepoRootCache } from '../../skills/_shared/libraries/repo-paths';

const SOURCE_ROOT: string = path.resolve(__dirname, '../../..');
const UNLOADABLE_SKILL = 'test-thin-unloadable';
const NO_INPUTS_SKILL = 'test-thin-no-inputs';
const NETWORK_ID = 'net-2026-09';

let project: TempProjectRoot;

function copyClaudeMirror(sourceRoot: string, destRoot: string): void {
  fs.cpSync(
    path.join(sourceRoot, '.claude', 'skills'),
    path.join(destRoot, '.claude', 'skills'),
    {
      recursive: true,
      filter: (src: string): boolean => {
        const relative: string = path.relative(path.join(sourceRoot, '.claude'), src).split(path.sep).join('/');
        const skillPart: string = relative.replace(/^skills\//, '');
        if (!skillPart.includes('/')) return true;
        return skillPart.startsWith('_shared/')
          || skillPart.endsWith('/SKILL.md')
          || skillPart.split('/')[1] === 'subroutines';
      }
    }
  );
  for (const subtree of ['schemas', 'workspaces', 'extensions']) {
    fs.cpSync(path.join(sourceRoot, '.claude', subtree), path.join(destRoot, '.claude', subtree), { recursive: true });
  }
  for (const subtree of ['.spec-template', 'templates', 'orchestrator.md']) {
    fs.cpSync(
      path.join(sourceRoot, '.claude', 'workflow', subtree),
      path.join(destRoot, '.claude', 'workflow', subtree),
      { recursive: true }
    );
  }
}

function writeMirrorFile(relative: string, content: string): void {
  const filePath: string = path.join(project.root, relative);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

function writeFixtureSkills(): void {
  writeMirrorFile(`.claude/skills/${UNLOADABLE_SKILL}/SKILL.md`, `---
name: ${UNLOADABLE_SKILL}
version: "1.0.0"
description: Temporary receiving-contract fixture skill.
argument-kind: handoff
output-type: log
routes:
  missing:
    - phases/not-present
  unparseable:
    - phases/broken
---

# Unloadable Fixture
`);
  writeMirrorFile(`.claude/skills/${UNLOADABLE_SKILL}/subroutines/phases/broken.md`, `---
name: broken
parent_skill: ${UNLOADABLE_SKILL}
inputs:
  required:
    - key: report_path
      type: path
      description: "missing close quote
---

# Broken Fixture
`);
  writeMirrorFile(`.claude/skills/${NO_INPUTS_SKILL}/SKILL.md`, `---
name: ${NO_INPUTS_SKILL}
version: "1.0.0"
description: Temporary fixture skill with no declared inputs.
argument-kind: handoff
output-type: log
routes:
  default: []
---

# No Inputs Fixture
`);
}

beforeAll(() => {
  project = createTempProjectRoot('thin-admission-');
  copyClaudeMirror(SOURCE_ROOT, project.root);
  resetRepoRootCache();
  writeFixtureSkills();
  invalidateSkillRegistryCache();
  writeActiveWorkspaceState(rootSpecPath('orchestrator', 'state.md'), 'seo');
});

afterAll(() => {
  project.cleanup();
  resetRepoRootCache();
  invalidateSkillRegistryCache();
});

function makeDirectHandoff(skill: string, route: string, inputs: Record<string, unknown>, outputs: Record<string, string>): Record<string, unknown> {
  return {
    $schema: 'handoff-v1',
    id: `thin-admission-${skill}-${route}`,
    skill,
    mode: 'direct',
    route,
    objective: 'Verify thin admission.',
    inputs,
    outputs,
    user_confirmation: { proceed: true }
  };
}

function satellitePrepInputs(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  const networkRoot = `seo/satellite-network/${NETWORK_ID}`;
  const inputs: Record<string, unknown> = {
    mode: 'prep',
    network_config_path: `${networkRoot}/00-network/satellite-network-config.json`,
    providers_path: `${networkRoot}/00-network/providers.json`,
    network_id: NETWORK_ID,
    network_root: networkRoot,
    ...overrides
  };
  return Object.fromEntries(Object.entries(inputs).filter(([, value]) => value !== undefined));
}

function satellitePrepHandoff(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return makeDirectHandoff('write-satellite-content', 'prep', satellitePrepInputs(overrides), {
    deliverable_dir: `seo/satellite-network/${NETWORK_ID}/`,
    log_path: '.spec/workspaces/seo/logs/writing/write-satellite-content/2026-11-12-thin-admission.md'
  });
}

function logHandoff(skill: string, route: string): Record<string, unknown> {
  return makeDirectHandoff(skill, route, {}, { log_path: `.spec/workspaces/seo/logs/testing/${skill}/2026-11-12-thin-admission.md` });
}

test('write-satellite-content prep handoff with every declared input and no verified_inputs is valid on non-existent paths', () => {
  const handoff = satellitePrepHandoff();
  for (const key of ['network_config_path', 'providers_path']) {
    const value = (handoff.inputs as Record<string, string>)[key];
    expect(fs.existsSync(path.join(project.root, value)), `${key} must not exist for this case`).toBe(false);
  }
  expect('verified_inputs' in handoff, 'Handoff must not carry verified_inputs').toBe(false);
  const result = validateHandoffSchema(handoff, 'write-satellite-content');
  expect(result.valid, `Expected admission: ${JSON.stringify(result.errors)}`).toBe(true);
});

test('write-satellite-content prep handoff missing network_id is invalid and names it', () => {
  const result = validateHandoffSchema(satellitePrepHandoff({ network_id: undefined }), 'write-satellite-content');
  expect(result.valid, 'Missing network_id must be refused').toBe(false);
  expect(
    result.errors.some((error: string): boolean => error.includes('Missing required input: network_id')),
    `Expected a missing network_id error, got: ${JSON.stringify(result.errors)}`
  ).toBe(true);
});

test('write-satellite-content prep handoff with mode bogus is invalid', () => {
  const result = validateHandoffSchema(satellitePrepHandoff({ mode: 'bogus' }), 'write-satellite-content');
  expect(result.valid, 'Out-of-enum mode must be refused').toBe(false);
  expect(
    result.errors.some((error: string): boolean => error.includes('mode') && error.includes('bogus')),
    `Expected an enum error naming mode and bogus, got: ${JSON.stringify(result.errors)}`
  ).toBe(true);
});

test('write-content prep route does not require inputs only its second entry declares', () => {
  writeActiveWorkspaceState(rootSpecPath('orchestrator', 'state.md'), 'website');
  try {
    const handoff = makeDirectHandoff('write-content', 'prep', {
      ia_path: '.spec/workspaces/website/deliverables/architecture/ia/acme/ia.md',
      spec_output_path: '.spec/workspaces/website/context/writing/acme/unit-specs/',
      output_path: '.spec/workspaces/website/deliverables/writing/pages/acme/',
      meta_mapping_path: '.spec/workspaces/website/deliverables/architecture/ia/acme/meta-mapping.md',
      page_plan_path: '.spec/workspaces/website/deliverables/architecture/ia/acme/page-plan.yaml',
      wireframes_path: '.spec/workspaces/website/deliverables/architecture/wireframes/acme/'
    }, {
      deliverable_dir: '.spec/workspaces/website/deliverables/writing/pages/acme/',
      log_path: '.spec/workspaces/website/logs/writing/write-content/2026-11-12-thin-admission.md'
    });
    const result = validateHandoffSchema(handoff, 'write-content');
    for (const key of ['project', 'spec_path', 'batch_assignments_path']) {
      expect(
        result.errors.some((error: string): boolean => error.includes(`Missing required input: ${key}`)),
        `${key} is declared only by prep/init-manifest and must not be required: ${JSON.stringify(result.errors)}`
      ).toBe(false);
    }
    expect(result.valid, `Expected admission on the first entry contract: ${JSON.stringify(result.errors)}`).toBe(true);
  } finally {
    writeActiveWorkspaceState(rootSpecPath('orchestrator', 'state.md'), 'seo');
  }
});

test('route whose receiving subroutine file is missing is refused with RECEIVING_CONTRACT_UNLOADABLE', () => {
  const result = validateHandoffSchema(logHandoff(UNLOADABLE_SKILL, 'missing'), UNLOADABLE_SKILL);
  expect(result.valid, 'Missing receiving file must be refused').toBe(false);
  const error = result.errors.find((candidate: string): boolean => candidate.includes('RECEIVING_CONTRACT_UNLOADABLE'));
  expect(error !== undefined, `Expected RECEIVING_CONTRACT_UNLOADABLE, got: ${JSON.stringify(result.errors)}`).toBe(true);
  for (const part of [UNLOADABLE_SKILL, 'missing', 'phases/not-present']) {
    expect(error?.includes(part), `Error should name ${part}: ${error}`).toBe(true);
  }
});

test('route whose receiving subroutine frontmatter does not parse is refused with RECEIVING_CONTRACT_UNLOADABLE', () => {
  const result = validateHandoffSchema(logHandoff(UNLOADABLE_SKILL, 'unparseable'), UNLOADABLE_SKILL);
  expect(result.valid, 'Unparseable receiving file must be refused').toBe(false);
  const error = result.errors.find((candidate: string): boolean => candidate.includes('RECEIVING_CONTRACT_UNLOADABLE'));
  expect(error !== undefined, `Expected RECEIVING_CONTRACT_UNLOADABLE, got: ${JSON.stringify(result.errors)}`).toBe(true);
  for (const part of [UNLOADABLE_SKILL, 'unparseable', 'phases/broken']) {
    expect(error?.includes(part), `Error should name ${part}: ${error}`).toBe(true);
  }
});

test('a skill that declares no inputs is admitted on the envelope checks', () => {
  const result = validateHandoffSchema(logHandoff(NO_INPUTS_SKILL, 'default'), NO_INPUTS_SKILL);
  expect(result.valid, `Expected admission: ${JSON.stringify(result.errors)}`).toBe(true);
});
