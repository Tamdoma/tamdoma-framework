#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void): void {
  try {
    fn();
    passed++;
    console.log(`  PASS ${name}`);
  } catch (error) {
    failed++;
    console.log(`  FAIL ${name}`);
    console.log(`    ${(error as Error).message}`);
  }
}

function read(relativePath: string): string {
  return fs.readFileSync(path.join(process.cwd(), relativePath), 'utf8');
}

function assertContains(actual: string, expected: string, message: string): void {
  if (!actual.includes(expected)) {
    throw new Error(`${message}: missing ${JSON.stringify(expected)}`);
  }
}

function assertNotContains(actual: string, unexpected: string, message: string): void {
  if (actual.includes(unexpected)) {
    throw new Error(`${message}: found ${JSON.stringify(unexpected)}`);
  }
}

console.log('\nExtension Selection Flow Tests\n');

test('shared procedure owns common resolution and structured state writes', () => {
  const content = read('.claude/skills/_shared/subroutines/mapping/extension-selection.md');
  assertContains(content, 'blueprint-resolution.ts', 'shared procedure should cite blueprint resolver');
  assertContains(content, 'extension_points[]', 'shared procedure should read extension_points');
  assertContains(content, '.claude/extensions/<id>/extension.yaml', 'shared procedure should define manifest convention');
  assertContains(content, 'manifest `description`', 'shared procedure should use manifest description');
  assertContains(content, 'state-workspace.schema.yaml', 'shared procedure should validate workspace state');
  assertContains(content, 'Do not edit state by direct string surgery', 'shared procedure should forbid string surgery');
});

test('initial blueprint selection writes selected ids without log rows', () => {
  const content = read('.claude/skills/admin-select-blueprint/SKILL.md');
  assertContains(content, 'selected_extension_ids', 'blueprint selection should write selected ids');
  assertContains(content, 'Do not append `extension_selection_log` rows during initial blueprint selection.', 'initial ask should be log-free');
  assertContains(content, 'active_agent: null', 'state recipe should match workspace schema field name');
  assertNotContains(content, 'active_skill: null', 'state recipe should not keep stale active_skill example');
});

test('delta skill records exactly one log row per applied change', () => {
  const content = read('.claude/skills/admin-select-extensions/SKILL.md');
  assertContains(content, 'Append exactly one log row', 'delta skill should append one row');
  assertContains(content, 'action: add', 'delta skill should record add action');
  assertContains(content, 'action: remove', 'delta skill should record remove action');
  assertContains(content, 'Do not append a log row when no change is applied.', 'no-change branch should stay log-free');
  assertContains(content, 'real current UTC timestamp from the runtime clock', 'timestamp source should be real runtime time');
});

test('post-boundary refusal is terminal and names mini-blueprint path', () => {
  const content = read('.claude/skills/admin-select-extensions/SKILL.md');
  assertContains(content, 'This refusal is terminal.', 'boundary refusal should be terminal');
  assertContains(content, '/admin-design-mini-blueprint', 'boundary refusal should name mini-blueprint escape hatch');
  assertContains(content, 'do not append', 'boundary refusal should avoid partial log writes');
});

test('reference index covers new selection surfaces', () => {
  const content = read('.claude/docs/reference-index.md');
  assertContains(content, '.claude/skills/admin-select-extensions/', 'index should cover new admin skill');
  assertContains(content, '.claude/skills/_shared/subroutines/mapping/extension-selection.md', 'index should cover shared procedure');
  assertContains(content, '.claude/hooks/tests/test-extension-selection-flow.ts', 'index should cover selection-flow test');
});

test('startup and compact resume re-read extension selections from workspace state', () => {
  const startup = read('.claude/workflow/orchestrator/startup.md');
  assertContains(startup, 'selected_extension_ids', 'startup should recover selected ids');
  assertContains(startup, 'extension_selection_log', 'startup should recover selection log');
  assertContains(startup, 'freshly-read workspace runtime `state.md`', 'startup should name fresh workspace state source');
  assertContains(startup, 'Do not reconstruct selected', 'startup should reject summary reconstruction');

  const stateAndModes = read('.claude/workflow/orchestrator/state-and-modes.md');
  assertContains(stateAndModes, "specPath('orchestrator', 'state.md')", 'state-and-modes should name specPath source');
  assertContains(stateAndModes, 'conversation summaries and `resume-state.md` never become their source of truth', 'state-and-modes should exclude resume summaries as source');

  const template = read('.claude/workflow/templates/workspace-state-template.md');
  assertContains(template, 'selected_extension_ids: []', 'workspace state template should seed selected ids');
  assertContains(template, 'extension_selection_log: []', 'workspace state template should seed selection log');
  assertContains(template, 'Startup and resume recover selected extensions', 'workspace state template should document resume path');

  const compactResume = read('.claude/workflow/orchestrator/compact-boundary-resume.md');
  assertContains(compactResume, 'Keep `selected_extension_ids` and `extension_selection_log` from the freshly-read workspace runtime `state.md`', 'compact resume should preserve workspace-state source');
});

console.log(`\nResults: ${passed} passed, ${failed} failed\n`);

if (failed > 0) {
  process.exit(1);
}
