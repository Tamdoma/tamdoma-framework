/**
 * TYPED ENTRY REFUSAL TESTS
 *
 * Proves typed-entry-refusal: a typed slash command resolving, by name or
 * alias, to a registered skill whose argument-kind is handoff is blocked at
 * UserPromptExpansion; positional, kindless and unknown commands expand.
 *
 * Name, alias and kind are read from this repo's real skill registry, never
 * copied into the test. The real registry has no kindless skill today, so the
 * no-valid-kind case runs the hook against a scratch root holding one fixture
 * skill whose argument-kind the registry parses to null.
 */

import { afterAll, describe, expect, test } from 'bun:test';
import { spawnSync, type SpawnSyncReturns } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { getSkillRegistry } from '../infrastructure/skill-registry';
import { copySkillDefinitions } from './harness/skill-definitions';

const SOURCE_ROOT = process.cwd();
const HOOK = path.join(SOURCE_ROOT, '.claude', 'hooks', 'userprompt', 'typed-entry.ts');
const KINDLESS_SKILL = 'test-kindless';

// The refusal writes one block-ledger row (block-ledger-codes criterion 3), so
// the hook runs against a temporary git repo holding the real skill registry:
// the row lands in the fixture's own common dir instead of the operator ledger.
function git(cwd: string, args: string[]): void {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')} failed in ${cwd}: ${r.stderr}`);
}

const fixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'typed-entry-ledger-'));
git(fixtureRoot, ['init', '-q', '-b', 'main']);
fs.writeFileSync(path.join(fixtureRoot, 'README.md'), '# fixture\n');
git(fixtureRoot, ['add', '-A']);
git(fixtureRoot, ['-c', 'user.email=t@t', '-c', 'user.name=t', 'commit', '-q', '-m', 'fixture']);
copySkillDefinitions(SOURCE_ROOT, fixtureRoot);
const LEDGER_PATH = path.join(fs.realpathSync(fixtureRoot), '.git', 'tamdoma-blocks.jsonl');

function readLedgerRows(): Array<Record<string, unknown>> {
  if (!fs.existsSync(LEDGER_PATH)) return [];
  return fs.readFileSync(LEDGER_PATH, 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as Record<string, unknown>);
}

const registry = getSkillRegistry();

function pickSkill(kind: 'handoff' | 'positional'): string {
  const skill = registry.skills.find((s) => s.argumentKind === kind);
  if (!skill) throw new Error(`registry has no ${kind} skill to drive this test`);
  return skill.name;
}

function pickAlias(): { alias: string; canonical: string } {
  const skill = registry.skills.find((s) => s.argumentKind === 'handoff' && s.aliases.length > 0);
  if (!skill) throw new Error('registry has no handoff skill with an alias to drive this test');
  return { alias: skill.aliases[0], canonical: skill.name };
}

const HANDOFF_NAME = pickSkill('handoff');
const POSITIONAL_NAME = pickSkill('positional');
const ALIAS = pickAlias();
const UNKNOWN_NAME = 'meta-no-such-skill-typed-entry';

const kindlessRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'typed-entry-kindless-'));
fs.mkdirSync(path.join(kindlessRoot, '.claude', 'skills', KINDLESS_SKILL), { recursive: true });
fs.writeFileSync(
  path.join(kindlessRoot, '.claude', 'skills', KINDLESS_SKILL, 'SKILL.md'),
  ['---', `name: ${KINDLESS_SKILL}`, 'argument-kind: bogus', '---', '', '# Fixture', ''].join('\n'),
  'utf8'
);
afterAll(() => {
  fs.rmSync(kindlessRoot, { recursive: true, force: true });
  fs.rmSync(fixtureRoot, { recursive: true, force: true });
});

function runHook(commandName: string, commandArgs: string, projectDir: string = fixtureRoot): SpawnSyncReturns<string> {
  return spawnSync('bun', [HOOK], {
    input: JSON.stringify({
      hook_event_name: 'UserPromptExpansion',
      session_id: 'sess-typed-entry',
      command_name: commandName,
      command_args: commandArgs,
      command_source: 'projectSettings',
      expansion_type: 'slash_command',
      permission_mode: 'default',
      prompt: `/${commandName} ${commandArgs}`
    }),
    encoding: 'utf8',
    timeout: 30000,
    cwd: projectDir,
    env: {
      ...process.env,
      CLAUDE_PROJECT_DIR: projectDir
    }
  });
}

function expectBlock(result: SpawnSyncReturns<string>, skillName: string): void {
  expect(result.status, `expected exit 0, stderr=${result.stderr}`).toBe(0);
  const reply = JSON.parse(result.stdout) as { decision?: string; reason?: string };
  expect(reply.decision).toBe('block');
  expect(reply.reason ?? '', 'reason names the resolved skill').toContain(skillName);
  expect(reply.reason ?? '', 'reason points at the Skill tool').toContain('Skill tool');
  expect(result.stderr).toContain('[tamdoma][BLOCK]');
}

// Criterion 3: a typed-entry refusal appends exactly one ledger row with its
// code, naming the resolved skill and the session, while its exit code and
// JSON answer stay what they were (proven by expectBlock above).
function expectBlockWithLedger(result: SpawnSyncReturns<string>, skillName: string, rowsBefore: number): void {
  expectBlock(result, skillName);
  const rows = readLedgerRows();
  expect(rows.length, 'a typed refusal appends exactly one ledger row').toBe(rowsBefore + 1);
  const row = rows[rows.length - 1];
  expect(row.source).toBe('hook');
  expect(row.code, 'the ledger row carries the refusal code').toBe('typed-entry');
  expect(row.skill, 'the ledger row names the resolved skill').toBe(skillName);
  expect(row.session).toBe('sess-typed-entry');
  expect(String(row.diagnostic), 'the diagnostic carries the refusal text').toContain('Skill tool');
}

function expectPass(result: SpawnSyncReturns<string>, label: string): void {
  expect(result.status, `${label}: expected exit 0, stderr=${result.stderr}`).toBe(0);
  expect(result.stdout, `${label}: no block reply`).not.toContain('"decision":"block"');
  expect(result.stdout, `${label}: no block reply`).not.toContain('"decision": "block"');
}

function expectPassWithoutLedger(result: SpawnSyncReturns<string>, label: string, rowsBefore: number): void {
  expectPass(result, label);
  expect(readLedgerRows().length, `${label}: an expanded command writes no ledger row`).toBe(rowsBefore);
}

describe('typed-entry-refusal', () => {
  test('typed handoff skill by name is blocked before expansion', () => {
    // rowsBefore captured before the hook runs: argument evaluation order
    // would otherwise capture it after the ledger write lands, making the
    // +1 assertion unreachable under any correct implementation.
    const rowsBefore = readLedgerRows().length;
    expectBlockWithLedger(runHook(HANDOFF_NAME, 'handoffs/run.json'), HANDOFF_NAME, rowsBefore);
  });

  test('typed handoff skill by alias is blocked and names the resolved skill', () => {
    const rowsBefore = readLedgerRows().length;
    expectBlockWithLedger(runHook(ALIAS.alias, 'handoffs/run.json'), ALIAS.canonical, rowsBefore);
  });

  test('typed positional skill expands as before', () => {
    const rowsBefore: number = readLedgerRows().length;
    expectPassWithoutLedger(runHook(POSITIONAL_NAME, ''), 'positional', rowsBefore);
  });

  test('typed /admin-mini-blueprint expands', () => {
    const entry = registry.skills.find((s) => s.name === 'admin-mini-blueprint');
    expect(entry?.argumentKind, 'admin-mini-blueprint is a registered positional skill').toBe('positional');
    const rowsBefore: number = readLedgerRows().length;
    expectPassWithoutLedger(runHook('admin-mini-blueprint', 'add a pricing page'), 'entry command', rowsBefore);
  });

  test('skill with no valid argument kind expands as before', () => {
    expectPass(runHook(KINDLESS_SKILL, '', kindlessRoot), 'no valid argument-kind');
  });

  test('command naming no registered skill expands as before', () => {
    const rowsBefore: number = readLedgerRows().length;
    expectPassWithoutLedger(runHook(UNKNOWN_NAME, ''), 'unregistered', rowsBefore);
  });
});
