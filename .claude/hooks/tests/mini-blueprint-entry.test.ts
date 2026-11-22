/**
 * MINI-BLUEPRINT ENTRY TESTS (leaf: mini-blueprint-entry)
 *
 * Proves the typed /admin-mini-blueprint entry's drafting contract:
 *
 * - The runbook's `## Planner Log Location` section names both supported
 *   planner log locations with the resolver-filled basename form, and log
 *   paths built by that rule from requests with capitals, spaces and
 *   underscores are accepted by decideSpecPath and decideSkillOutputPath.
 *   Session-Crash Resume step 1 points at that section instead of naming a
 *   path of its own.
 * - `handoff-resolver.ts draft admin-design-mini-blueprint --mode direct
 *   --existing-handoff <file>` resolves with no missing fields in a root
 *   with an active workspace and in one without.
 * - Typed text holding quotes, newlines and path-looking text reaches the
 *   drafted handoff's `inputs.operator_prompt` byte for byte and changes no
 *   other handoff field.
 * - The entry SKILL.md routes through the runbook, and the runbook's
 *   approval section precedes the section that writes phase handoffs.
 */

import * as fs from 'fs';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { afterAll, describe, test, expect } from 'bun:test';
import { createTempProjectRoot } from './harness/temp-project-root';
import { copySkillDefinitions } from './harness/skill-definitions';

const SOURCE_ROOT = path.resolve(__dirname, '../../..');
const ENTRY_SKILL = path.join(SOURCE_ROOT, '.claude/skills/admin-mini-blueprint/SKILL.md');
const RUNBOOK = path.join(SOURCE_ROOT, '.claude/workflow/orchestrator/mini-blueprint-plan.md');
const RESOLVER = path.join(SOURCE_ROOT, '.claude/hooks/infrastructure/handoff-resolver.ts');
const COMMANDS_DOC = '.claude/docs/commands.md';
const LLM_DOC = '.claude/docs/llm-context.md';
const SHAPE_CONTRACT = '.claude/workflow/skill-shape-contract.md';

const project = createTempProjectRoot('mini-blueprint-entry-');
const tempRoot = project.root;
copySkillDefinitions(SOURCE_ROOT, tempRoot);
for (const subtree of [['workspaces'], ['extensions'], ['schemas'], ['workflow']]) {
  fs.cpSync(
    path.join(SOURCE_ROOT, '.claude', ...subtree),
    path.join(tempRoot, '.claude', ...subtree),
    { recursive: true }
  );
}

const { decideSpecPath } = require('../validation/validate-spec-path') as typeof import('../validation/validate-spec-path');
const { decideSkillOutputPath } = require('../validation/validate-orchestrator-work') as typeof import('../validation/validate-orchestrator-work');
const { PREFIX_TO_CATEGORY } = require('../infrastructure/skill-registry') as typeof import('../infrastructure/skill-registry');
const LOG_CATEGORIES: ReadonlySet<string> = new Set(Object.values(PREFIX_TO_CATEGORY));

function assertContains(haystack: string, needle: string, msg: string): void {
  if (!haystack.includes(needle)) {
    throw new Error(`${msg}: expected content to contain ${JSON.stringify(needle)}`);
  }
}

function readSource(relativePath: string): string {
  return fs.readFileSync(path.join(SOURCE_ROOT, relativePath), 'utf8');
}

function plannerLogSection(runbook: string): string {
  const sectionMatch = runbook.match(/## Planner Log Location\n([\s\S]*?)(?=\n## |$)/);
  if (!sectionMatch) {
    throw new Error('runbook has no `## Planner Log Location` section');
  }
  return sectionMatch[1];
}

const WORKSPACE_NAME = 'website';

interface SpawnedResolver {
  status: number | null;
  stdout: string;
  stderr: string;
}

function runResolver(handoffPath: string): SpawnedResolver {
  return spawnSync('bun', [RESOLVER, 'draft', 'admin-design-mini-blueprint', '--mode', 'direct', '--existing-handoff', handoffPath], {
    cwd: tempRoot,
    encoding: 'utf8',
    env: process.env
  });
}

function writeRootState(workspace: string | null): void {
  const statePath = path.join(tempRoot, '.spec', 'orchestrator', 'state.md');
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  fs.writeFileSync(statePath, `---\nworkspace: ${workspace ?? ''}\n---\n`, 'utf8');
}

function draftDir(): string {
  const dir = path.join(tempRoot, '.temp', 'mini-blueprint-entry');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

describe('mini-blueprint-entry', () => {
  test('runbook assigns log_path to the resolver and its built path passes the write judges', () => {
    const section = plannerLogSection(readSource('.claude/workflow/orchestrator/mini-blueprint-plan.md'));
    assertContains(section, 'outputs.log_path', 'the section names the handoff output key');
    assertContains(section, 'resolver', 'the section assigns the value to the resolver');

    const runbook = readSource('.claude/workflow/orchestrator/mini-blueprint-plan.md');
    const crashStep = runbook.split('## Session-Crash Resume')[1]?.split('\n## ')[0] ?? '';
    assertContains(crashStep, 'Planner Log Location', 'Session-Crash Resume step points at the log-location section');

    const { logBasename } = require('../infrastructure/skill-registry') as typeof import('../infrastructure/skill-registry');
    for (const id of ['mini-blueprint-plan-add-pricing-page', 'mini-blueprint-plan-new--faq_section']) {
      for (const built of [
        `.spec/workspaces/${WORKSPACE_NAME}/logs/administration/admin-design-mini-blueprint/${logBasename(id)}`,
        `.spec/administration/logs/admin-design-mini-blueprint/${logBasename(id)}`
      ]) {
        const spec = decideSpecPath(built, WORKSPACE_NAME, LOG_CATEGORIES);
        expect(spec.allowed, `decideSpecPath must allow ${built}: ${spec.message}`).toBe(true);
        const output = decideSkillOutputPath(built, WORKSPACE_NAME);
        expect(output.blocked === true, `decideSkillOutputPath must allow ${built}: ${output.message ?? 'blocked'}`).toBe(false);
      }
    }
  });

  test('planner draft resolves with an active workspace and without one, and the resolver supplies log_path', () => {
    writeRootState(null);
    const handoffFile = path.join(draftDir(), 'planner-handoff.json');
    fs.writeFileSync(handoffFile, JSON.stringify({
      $schema: 'handoff-v1',
      id: 'mini-blueprint-entry-test',
      mode: 'direct',
      skill: 'admin-design-mini-blueprint',
      inputs: { operator_prompt: 'Add Pricing_Page' }
    }, null, 2), 'utf8');

    for (const workspace of [WORKSPACE_NAME, null]) {
      writeRootState(workspace);
      const result = runResolver(handoffFile);
      expect(result.status, `resolver exits 0 with workspace=${workspace}: ${result.stderr}`).toBe(0);
      const report = JSON.parse(result.stdout);
      expect(report.missing_fields, `no missing fields with workspace=${workspace}: ${result.stdout}`).toEqual([]);
      expect(report.status, `report status with workspace=${workspace}`).toBe('RESOLVED');
      const logPath = report.draft_handoff.outputs.log_path as string;
      const lane = workspace === null
        ? `/.spec/administration/logs/admin-design-mini-blueprint/`
        : `/.spec/workspaces/${workspace}/logs/administration/admin-design-mini-blueprint/`;
      expect(
        new RegExp(`^${lane.replace(/\//g, '\\/')}\\d{4}-\\d{2}-\\d{2}-[a-z0-9-]+\\.md$`).test(logPath),
        `resolved outputs.log_path is the canonical planner path: ${logPath}`
      ).toBe(true);
      expect(
        logPath.includes('mini-blueprint-entry-test'),
        `resolved log_path is keyed by the handoff id: ${logPath}`
      ).toBe(true);
    }
    writeRootState(null);
  });

  test('hostile typed text reaches operator_prompt byte for byte and changes no other field', () => {
    const hostile = '"add a page"\n../../.spec/config.md';
    writeRootState(WORKSPACE_NAME);
    const filePath = path.join(draftDir(), 'hostile-handoff.json');
    const handoff = {
      $schema: 'handoff-v1',
      id: 'hostile-text-fixture',
      mode: 'direct',
      skill: 'admin-design-mini-blueprint',
      objective: 'plan one walk',
      inputs: { operator_prompt: hostile },
      outputs: { log_path: '.spec/workspaces/website/logs/administration/admin-design-mini-blueprint/2026-11-12-hostile.md' }
    };
    fs.writeFileSync(filePath, JSON.stringify(handoff, null, 2), 'utf8');

    const result = runResolver(filePath);
    expect(result.status, `resolver exits 0: ${result.stderr}`).toBe(0);
    const report = JSON.parse(result.stdout);
    expect(report.status, 'resolver reports RESOLVED').toBe('RESOLVED');
    const drafted = report.draft_handoff;
    expect(drafted.inputs.operator_prompt, 'typed text survives byte for byte').toBe(hostile);
    expect(drafted.outputs.log_path, 'log_path passes through unchanged').toBe(handoff.outputs.log_path);
    expect(drafted.objective, 'objective passes through unchanged').toBe(handoff.objective);
    expect(drafted.mode, 'mode passes through unchanged').toBe(handoff.mode);
    expect(drafted.id, 'id passes through unchanged').toBe(handoff.id);
    expect(Object.keys(drafted.inputs), 'no input keys added').toEqual(['operator_prompt']);
  });

  test('the entry routes through the runbook approval step before any phase handoff', () => {
    const skill = fs.readFileSync(ENTRY_SKILL, 'utf8');
    assertContains(skill, 'mini-blueprint-plan.md', 'entry SKILL.md points at the mini-blueprint runbook');
    assertContains(skill, 'Skill tool', 'entry SKILL.md dispatches through the Skill tool');

    const runbook = readSource('.claude/workflow/orchestrator/mini-blueprint-plan.md');
    const approvalIndex = runbook.indexOf('## Plan Approval');
    const handoffIndex = runbook.indexOf('## Handoff Construction');
    expect(approvalIndex >= 0, 'runbook has a Plan Approval section').toBe(true);
    expect(handoffIndex >= 0, 'runbook has a Handoff Construction section').toBe(true);
    expect(approvalIndex < handoffIndex, 'approval precedes handoff writing in the runbook').toBe(true);
  });

  test('runbook drafts every walk phase handoff through draft --mode direct and closes reviews at the Repair Lane (walk-gates-carry-phase criterion 7)', () => {
    const runbook = readSource('.claude/workflow/orchestrator/mini-blueprint-plan.md');
    const walking = runbook.split('## Plan Walking')[1]?.split('\n## ')[0] ?? '';
    expect(walking !== '', 'runbook has a Plan Walking section').toBe(true);
    assertContains(walking, 'draft --mode direct', 'every walk phase handoff is drafted through draft --mode direct');
    assertContains(walking, 'Design Request Walk', 'the Design Request Walk exception is named');
    assertContains(walking, 'repairs: []', 'a walk review closes on a fresh run that writes repairs: []');
    assertContains(walking, 'Repair Lane', 'the close rule points at parallel.md Repair Lane');
    assertContains(walking, 'auto-advances after deterministic verification passes', 'the auto-advance claim survives for non-review phases');
    const autoLine = runbook.split('\n').find((l) => l.includes('auto-advances after deterministic verification passes')) ?? '';
    expect(autoLine, 'the auto-advance claim names which phases it covers: ' + autoLine).toMatch(/non-review|non-repair|except/i);
  });

  test('the docs and shape contract carry the entry', () => {
    assertContains(readSource(COMMANDS_DOC), '/admin-mini-blueprint', 'commands.md names the typed entry');
    assertContains(readSource(LLM_DOC), 'admin-mini-blueprint', 'llm-context.md names the typed entry');
    assertContains(readSource(SHAPE_CONTRACT), 'positional', 'shape contract carries the inline dispatching-entry shape');
    assertContains(readSource(SHAPE_CONTRACT), 'dispatch', 'shape contract names the dispatching-entry shape');
  });
});

afterAll(() => {
  project.cleanup();
});
