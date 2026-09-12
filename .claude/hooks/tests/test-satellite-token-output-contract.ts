#!/usr/bin/env bun
/**
 * Satellite Token Output Contract Tests
 *
 * The satellite design-system dispatch must resolve workspace ownership from its own
 * finalize subroutine, so the producer writes the site's 05-design-system folder instead
 * of being intercepted by the skill manifest's shared promotion.
 */

import * as fs from 'fs';
import * as path from 'path';

import { test, finish } from './harness/test-harness';
import { assert, assertEqual, assertContains } from './harness/asserts';
import { createTempProjectRoot } from './harness/temp-project-root';
import { resolveEffectiveOwnership } from '../infrastructure/shared-promotion';

const REPO_ROOT = path.resolve(__dirname, '../../..');
const SITE_ROOT = 'seo/satellite-network/example-network/example-site';
const PRODUCER_SKILL = '.claude/skills/design-create-design-system/SKILL.md';
const SUBROUTINE = '.claude/skills/design-create-design-system/subroutines/finalize/satellite-tokens.md';
const BLUEPRINT = '.claude/workspaces/seo/blueprints/satellite-network.md';

// Route resolution needs a blueprint phase carrying route: satellite. The
// shipped satellite-network blueprint is intentionally unconverted, so the
// test stages a temp workspace package with an equivalent fixture blueprint.
const WORKSPACE = '__satellite-token-test__';
const project = createTempProjectRoot('satellite-token-contract-');
const tempRoot = project.root;

fs.cpSync(
  path.join(REPO_ROOT, '.claude', 'skills', 'design-create-design-system'),
  path.join(tempRoot, '.claude', 'skills', 'design-create-design-system'),
  { recursive: true }
);

const packageDir = path.join(tempRoot, '.claude', 'workspaces', WORKSPACE);
fs.mkdirSync(path.join(packageDir, 'blueprints'), { recursive: true });
fs.writeFileSync(
  path.join(packageDir, 'manifest.yaml'),
  `name: ${WORKSPACE}\nscope: named\ndefault_artifact_root: ${WORKSPACE}/\ndefault_planning_root: .spec/workspaces/${WORKSPACE}/\n`,
  'utf8'
);
fs.writeFileSync(
  path.join(packageDir, 'blueprints', 'satellite-network.md'),
  [
    '---',
    'name: satellite-network',
    'version: "1.0.0"',
    'type: blueprint',
    `workspace_package: ${WORKSPACE}`,
    'workspace_scope: named',
    `artifact_root: ${WORKSPACE}/`,
    `planning_root: .spec/workspaces/${WORKSPACE}/`,
    'phases:',
    '  - name: per-site-design-system',
    '    skill: design-create-design-system',
    '    checkpoint: false',
    '    route: satellite',
    '---',
    ''
  ].join('\n'),
  'utf8'
);

const rootStateDir = path.join(tempRoot, '.spec', 'orchestrator');
fs.mkdirSync(rootStateDir, { recursive: true });
fs.writeFileSync(path.join(rootStateDir, 'state.md'), `---\nworkspace: ${WORKSPACE}\n---\n`, 'utf8');
const workspaceStateDir = path.join(tempRoot, '.spec', 'workspaces', WORKSPACE, 'orchestrator');
fs.mkdirSync(workspaceStateDir, { recursive: true });
fs.writeFileSync(
  path.join(workspaceStateDir, 'state.md'),
  '---\nmode: blueprint\nblueprint: satellite-network\nphase: per-site-design-system\n---\n',
  'utf8'
);

function read(repoRelative: string): string {
  return fs.readFileSync(path.join(REPO_ROOT, repoRelative), 'utf8');
}

function satelliteHandoff(): Record<string, unknown> {
  return {
    $schema: 'handoff-v1',
    id: 'satellite-token-output-contract',
    skill: 'design-create-design-system',
    mode: 'blueprint',
    blueprint: 'satellite-network',
    phase: 'per-site-design-system',
    inputs: { output_path: SITE_ROOT },
    outputs: { deliverable_dir: `${SITE_ROOT}/05-design-system` }
  };
}

test('the satellite finalize subroutine declares workspace ownership of the site token folder', () => {
  const source = read(SUBROUTINE);
  assertContains(source, 'ownership: workspace', 'satellite-tokens must declare workspace ownership');
  assertContains(source, '[output_path]/05-design-system', 'satellite-tokens must write the site token folder');
});

test('a satellite handoff selecting that subroutine resolves workspace ownership from the subroutine', () => {
  const resolved = resolveEffectiveOwnership(satelliteHandoff() as never);
  assertEqual(resolved.ownership, 'workspace', 'satellite dispatch must be workspace-owned');
  assertEqual(resolved.source, 'subroutine', 'ownership must come from the subroutine, not the manifest');
});

test('the same skill on the default route keeps shared ownership for the client-brand dispatch', () => {
  const clientHandoff = {
    $schema: 'handoff-v1',
    id: 'client-brand-dispatch',
    skill: 'design-create-design-system',
    mode: 'direct',
    inputs: { output_path: '.spec/workspaces/website/deliverables/design/systems/acme' },
    outputs: { deliverable_dir: '.spec/workspaces/website/deliverables/design/systems/acme' }
  };
  const resolved = resolveEffectiveOwnership(clientHandoff as never);
  assertEqual(resolved.ownership, 'shared', 'the client-brand dispatch must stay shared');
  assertEqual(resolved.source, 'subroutine', 'shared ownership must come from the default route brand-tokens subroutine');
});

test('the shared producer input keeps no workspace-artifact-root path class', () => {
  const producer = read(PRODUCER_SKILL);
  const frontmatter = producer.slice(0, producer.indexOf('\n---', 4));
  const outputPathEntry = frontmatter.slice(
    frontmatter.indexOf('- key: output_path'),
    frontmatter.indexOf('- key: business_name')
  );
  assert(
    !outputPathEntry.includes('path_class'),
    'path_class would refuse the client-brand deliverable location, which is not under the active workspace root'
  );
});

test('the blueprint selects the satellite route on the per-site-design-system phase', () => {
  const blueprint = read(BLUEPRINT);
  const phaseBlock = blueprint.slice(
    blueprint.indexOf('- name: per-site-design-system'),
    blueprint.indexOf('- name: per-site-design-system-impeccable-audit')
  );
  assertContains(phaseBlock, 'finalize/satellite-tokens', 'the phase entry must select the satellite finalize subroutine');
});

test('the producer documents the satellite token home beside the client-brand home', () => {
  const producer = read(PRODUCER_SKILL);
  const sectionStart = producer.indexOf('### Deliverable Location');
  const outputSection = producer.slice(sectionStart, producer.indexOf('### ', sectionStart + 4));
  assertContains(outputSection, '05-design-system', 'the producer must name the satellite token home');
  assertContains(outputSection, 'deliverables/design/systems', 'the producer must keep the client-brand home');
});

project.cleanup();
finish();
