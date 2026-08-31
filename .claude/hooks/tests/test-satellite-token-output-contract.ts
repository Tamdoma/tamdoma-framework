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
import { resolveEffectiveOwnership } from '../infrastructure/shared-promotion';

const REPO_ROOT = path.resolve(__dirname, '../../..');
const SITE_ROOT = 'seo/satellite-network/example-network/example-site';
const PRODUCER_SKILL = '.claude/skills/design-create-design-system/SKILL.md';
const SUBROUTINE = '.claude/skills/design-create-design-system/subroutines/finalize/satellite-tokens.md';
const BLUEPRINT = '.claude/workspaces/seo/blueprints/satellite-network.md';

function read(repoRelative: string): string {
  return fs.readFileSync(path.join(REPO_ROOT, repoRelative), 'utf8');
}

function satelliteHandoff(): Record<string, unknown> {
  return {
    $schema: 'handoff-v1',
    id: 'satellite-token-output-contract',
    skill: 'design-create-design-system',
    mode: 'blueprint',
    subroutines: ['finalize/satellite-tokens'],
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

test('the same skill without the subroutine keeps shared ownership for the client-brand dispatch', () => {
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
  assertEqual(resolved.source, 'skill-manifest', 'shared ownership must still come from the manifest');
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

test('the blueprint selects the subroutine on the per-site-design-system phase', () => {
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

finish();
