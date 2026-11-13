/**
 * REFUSAL-NO-BREAK TESTS (leaf criterion 1)
 *
 * Spawned pretool-skill proof that a handoff-schema refusal blocks with its
 * existing code and appends its block-ledger line, but records no
 * hard_breaks fact and no hard-break triage problem. Fixtures are temp git
 * repos; the ledger lands in the repo's common dir and hook state under
 * TAMDOMA_TEST_SPEC_ROOT.
 */

import { spawnSync, type SpawnSyncReturns } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, describe, expect, test } from 'bun:test';

const SOURCE_ROOT = path.resolve(__dirname, '..', '..', '..');
const PRETOOL_SKILL = path.join(SOURCE_ROOT, '.claude', 'hooks', 'pretool', 'pretool-skill.ts');
const LEDGER_FILE = 'tamdoma-blocks.jsonl';
const HANDOFF_REL = '.spec/orchestrator/handoffs/dispatch.json';

const cleanup: string[] = [];
afterAll(() => {
  for (const dir of cleanup) fs.rmSync(dir, { recursive: true, force: true });
});

function git(cwd: string, args: string[]): string {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')} failed in ${cwd}: ${r.stderr}`);
  return r.stdout.trim();
}

function writeFile(root: string, rel: string, content: string): void {
  const full = path.join(root, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, 'utf8');
}

function makeRepo(): { root: string; ledger: string; state: string } {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'refusal-no-break-'));
  cleanup.push(root);
  git(root, ['init', '-q', '-b', 'main']);
  return {
    root,
    ledger: path.join(fs.realpathSync(root), '.git', LEDGER_FILE),
    state: path.join(root, '.spec', 'orchestrator', '.hook-state.json')
  };
}

function readLedger(repo: { ledger: string }): Array<Record<string, unknown>> {
  if (!fs.existsSync(repo.ledger)) return [];
  return fs.readFileSync(repo.ledger, 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as Record<string, unknown>);
}

function readHookState(repo: { state: string }): Record<string, unknown> {
  if (!fs.existsSync(repo.state)) return {};
  return JSON.parse(fs.readFileSync(repo.state, 'utf8')) as Record<string, unknown>;
}

function spawnHook(root: string, payload: unknown): SpawnSyncReturns<string> {
  return spawnSync('bun', [PRETOOL_SKILL], {
    cwd: root,
    input: JSON.stringify(payload),
    encoding: 'utf8',
    timeout: 30000,
    env: {
      ...(process.env as Record<string, string>),
      CLAUDE_PROJECT_DIR: root,
      TAMDOMA_TEST_SPEC_ROOT: path.join(root, '.spec'),
      TAMDOMA_TEST_MODE: 'true'
    }
  });
}

function skillMd(name: string): string {
  return [
    '---',
    'name: ' + name,
    'version: "1.0.0"',
    'description: "Fixture skill for refusal-no-break"',
    'argument-kind: handoff',
    'output-type: log',
    '---',
    '',
    '# ' + name,
    ''
  ].join('\n');
}

function expectNoBreakRecorded(state: Record<string, unknown>, label: string): void {
  expect(Object.keys((state.hard_breaks as Record<string, unknown>) ?? {}).length, `${label}: no hard_breaks fact`).toBe(0);
  const problems = Object.values((state.triage_problems as Record<string, { kind?: string }>) ?? {});
  expect(problems.filter((problem) => problem.kind === 'hard-break').length, `${label}: no hard-break problem`).toBe(0);
}

describe('criterion 1: a handoff-schema refusal blocks and appends its ledger line, with no hard-break', () => {
  test('refusal-no-break: handoff-invalid records the block, the ledger line and no break', () => {
    const repo = makeRepo();
    writeFile(repo.root, '.claude/skills/test-rnb-skill/SKILL.md', skillMd('test-rnb-skill'));
    writeFile(repo.root, '.spec/orchestrator/state.md', '---\nmode: direct\n---\n# state\n');
    // Rule load requires the shipped schemas (validate-handoff-schema's
    // load-time operator-invariant read); the enforcement engine fails
    // closed without them.
    fs.cpSync(path.join(SOURCE_ROOT, '.claude', 'schemas'), path.join(repo.root, '.claude', 'schemas'), { recursive: true });

    const result = spawnHook(repo.root, {
      tool_name: 'Skill',
      tool_input: { skill: 'test-rnb-skill', args: '.spec/orchestrator/handoffs/missing.json' }
    });

    expect(result.status, result.stderr).toBe(2);
    expect(result.stderr).toContain('[tamdoma][BLOCK][handoff-invalid]');

    const lines = readLedger(repo);
    expect(lines.length, 'one ledger line per refusal').toBe(1);
    expect(lines[0].source).toBe('hook');
    expect(lines[0].rule).toBe('handoff-schema');
    expect(lines[0].code).toBe('handoff-invalid');
    expect(lines[0].skill).toBe('test-rnb-skill');
    expect(String(lines[0].file)).toContain('missing.json');

    expectNoBreakRecorded(readHookState(repo), 'handoff-invalid');
  });

  test('refusal-no-break: skill-not-allowed-in-phase records the block, the ledger line and no break', () => {
    const repo = makeRepo();
    // The wrong skill and the phase-assigned skill both need registry entries;
    // the blueprint and schemas mirror the phase-advance fixture shape.
    writeFile(repo.root, '.claude/skills/test-rnb-phase/SKILL.md', skillMd('test-rnb-phase'));
    writeFile(repo.root, '.claude/skills/test-rnb-wrong/SKILL.md', skillMd('test-rnb-wrong'));
    writeFile(repo.root, '.claude/workspaces/global/manifest.yaml',
      'name: global\nscope: global\ndefault_planning_root: .spec/workspaces/global/\n');
    writeFile(repo.root, '.claude/workspaces/global/blueprints/test-rnb-bp.md', [
      '---',
      'blueprint: test-rnb-bp',
      'workspace_package: global',
      'workspace_scope: global',
      'artifact_root: testing/',
      'planning_root: /testing/plans/',
      'phases:',
      '  - name: a1',
      '    skill: test-rnb-phase',
      '  - name: a2',
      '    skill: test-rnb-phase',
      '---',
      '# body',
      ''
    ].join('\n'));
    fs.cpSync(path.join(SOURCE_ROOT, '.claude', 'schemas'), path.join(repo.root, '.claude', 'schemas'), { recursive: true });
    writeFile(repo.root, '.spec/orchestrator/state.md', [
      '---',
      'mode: blueprint',
      'blueprint: test-rnb-bp',
      'phase: a1',
      'current_phase_index: 0',
      'phase_entered_at: 1000',
      '---',
      '# state',
      ''
    ].join('\n'));
    writeFile(repo.root, HANDOFF_REL, JSON.stringify({
      $schema: 'handoff-v1',
      id: 'h-rnb-wrong',
      mode: 'blueprint',
      skill: 'test-rnb-wrong',
      blueprint: 'test-rnb-bp',
      phase: 'a2',
      objective: 'wrong-skill dispatch for phase a2',
      inputs: {},
      outputs: { log_path: '.spec/testing/logs/test-rnb-wrong/2026-11-12-h-rnb-wrong.md' }
    }, null, 2));

    const result = spawnHook(repo.root, {
      tool_name: 'Skill',
      tool_input: { skill: 'test-rnb-wrong', args: HANDOFF_REL }
    });

    expect(result.status, result.stderr).toBe(2);
    expect(result.stderr).toContain('[tamdoma][BLOCK][handoff-schema-invalid]');
    expect(result.stderr).toContain('skill-not-allowed-in-phase');

    const lines = readLedger(repo);
    expect(lines.length, 'one ledger line per refusal').toBe(1);
    expect(lines[0].rule).toBe('handoff-schema');
    expect(lines[0].code).toBe('handoff-schema-invalid');
    expect(lines[0].skill).toBe('test-rnb-wrong');
    expect(String(lines[0].diagnostic)).toContain('skill-not-allowed-in-phase');

    expectNoBreakRecorded(readHookState(repo), 'skill-not-allowed-in-phase');
  });
});
