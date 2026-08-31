#!/usr/bin/env bun
/**
 * Satellite Token Edge Registration Tests
 *
 * The producer-to-consumer token-path edge must be a registered blocking blueprint contract,
 * and the consumer declarations it protects must stay exactly where they already are.
 */

import * as fs from 'fs';
import * as path from 'path';

import { test, finish } from './harness/test-harness';
import { assert, assertContains, assertDeepEqual } from './harness/asserts';

const REPO_ROOT = path.resolve(__dirname, '../../..');
const BLUEPRINT = '.claude/workspaces/seo/blueprints/satellite-network.md';
const INPUT_MAP = '.claude/workspaces/seo/satellite-network/phase-input-map.json';
const README = '.claude/workspaces/seo/satellite-network/README.md';

function read(repoRelative: string): string {
  return fs.readFileSync(path.join(REPO_ROOT, repoRelative), 'utf8');
}

function phaseContractRows(): string[] {
  const blueprint = read(BLUEPRINT);
  const section = blueprint.slice(blueprint.indexOf('## Phase Contracts'));
  return section
    .split(/\r?\n/)
    .filter((line) => line.startsWith('|') && line.includes('per-site-design-system'));
}

test('a blocking contract row registers the design-system to image-bootstrap token edge', () => {
  const row = phaseContractRows().find(
    (line) => line.includes('per-site-design-system') && line.includes('per-site-image-bootstrap')
  );
  assert(row !== undefined, 'the token-path edge must have a Phase Contracts row');
  assertContains(row!, 'skill-gate-script', 'the edge must be enforced by the gate script');
  assertContains(row!, 'satellite-tokens-schema', 'the edge must block at the token gate');
  assert(/PCC-SAT-\d{3}/.test(row!), 'the edge must carry a PCC-SAT failure code');
});

test('the consumer declarations are unchanged by this leaf', () => {
  const map = JSON.parse(read(INPUT_MAP)) as Record<string, string[]>;
  assertDeepEqual(
    map['per-site-image-bootstrap'],
    ['01-persona/persona.json', '02-schema/schema.json', '05-design-system/tokens.yaml'],
    'image bootstrap inputs must stay as declared'
  );
  assertDeepEqual(
    map['per-site-build'],
    ['04-content/pages', '05-design-system/tokens.yaml', '06-images'],
    'build inputs must stay as declared'
  );
  assert(
    !JSON.stringify(map).includes('design-scratch'),
    'no phase may declare the scratch folder as an input'
  );
});

test('the network README names one satellite token home and rules out the scratch folder', () => {
  const readme = read(README);
  // The README's headings are lowercase in the live file, so the section is located
  // case-insensitively and bounded by the next top-level heading.
  const start = readme.toLowerCase().indexOf('## per-site folder ownership');
  assert(start >= 0, 'the README must carry a per-site folder ownership section');
  const nextHeading = readme.indexOf('\n## ', start + 4);
  const section = readme.slice(start, nextHeading < 0 ? undefined : nextHeading);
  assertContains(section, '05-design-system', 'the ownership table must keep the token folder');
  assertContains(
    section.toLowerCase(),
    'not a valid phase result',
    'the ownership section must state that scratch output is not a phase result'
  );
});

finish();
