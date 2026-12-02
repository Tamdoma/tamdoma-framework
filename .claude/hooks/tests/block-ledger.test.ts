/**
 * BLOCK LEDGER TESTS
 *
 * Spawned-hook and spawned-CLI proof that every refusal appends one line to
 * <git common dir>/tamdoma-blocks.jsonl. Fixtures are temp git repos with a
 * linked worktree, so the ledger read back is the shared common-dir file.
 */

import { spawnSync, type SpawnSyncReturns } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, describe, expect, test } from 'bun:test';
import { verifyContracts, type ContractsReport } from '../../workflow/scripts/contracts-verify';
import { renderLogFactsContract } from '../infrastructure/log-facts';

const SOURCE_ROOT = path.resolve(__dirname, '..', '..', '..');
const PRETOOL_SKILL = path.join(SOURCE_ROOT, '.claude', 'hooks', 'pretool', 'pretool-skill.ts');
const BASH_LEASE = path.join(SOURCE_ROOT, '.claude', 'hooks', 'pretool', 'pretool-bash-lease.ts');
const CONTRACTS_VERIFY = path.join(SOURCE_ROOT, '.claude', 'workflow', 'scripts', 'contracts-verify.ts');
const LEDGER_FILE = 'tamdoma-blocks.jsonl';

const HANDOFF_REL = '.spec/workspaces/website/orchestrator/handoffs/next-phase.json';
const LOG_REL = '.spec/workspaces/website/logs/testing/test-resume-gate/2026-11-12-next-phase.md';
const GUARD_DECISIONS_REL = '.spec/workspaces/website/orchestrator/effort-guard-decisions.jsonl';

type LedgerLine = Record<string, unknown>;

interface Repo {
  main: string;
  worktree: string;
  ledger: string;
}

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

function makeRepo(tree: Record<string, string> = { 'README.md': '# fixture\n' }): Repo {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'block-ledger-'));
  cleanup.push(base);
  const main = path.join(base, 'main');
  fs.mkdirSync(main);
  git(main, ['init', '-q', '-b', 'main']);
  for (const [rel, content] of Object.entries(tree)) writeFile(main, rel, content);
  git(main, ['add', '-A']);
  git(main, ['-c', 'user.email=t@t', '-c', 'user.name=t', 'commit', '-q', '-m', 'fixture']);
  const worktree = path.join(base, 'wt');
  git(main, ['worktree', 'add', '-q', worktree]);
  return { main, worktree, ledger: path.join(fs.realpathSync(main), '.git', LEDGER_FILE) };
}

function readLedger(repo: Repo): LedgerLine[] {
  if (!fs.existsSync(repo.ledger)) return [];
  return fs.readFileSync(repo.ledger, 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as LedgerLine);
}

function hookEnv(root: string, extra: Record<string, string> = {}): Record<string, string> {
  return {
    ...(process.env as Record<string, string>),
    CLAUDE_PROJECT_DIR: root,
    TAMDOMA_TEST_SPEC_ROOT: path.join(root, '.spec'),
    TAMDOMA_TEST_MODE: 'true',
    ...extra
  };
}

function spawnHook(hook: string, root: string, payload: unknown, extra: Record<string, string> = {}): SpawnSyncReturns<string> {
  return spawnSync('bun', [hook], {
    cwd: root,
    input: JSON.stringify(payload),
    encoding: 'utf8',
    timeout: 30000,
    env: hookEnv(root, extra)
  });
}

function writeSkillFixture(root: string, workflowState: string = 'ready'): void {
  writeFile(root, '.claude/skills/test-resume-gate/SKILL.md', `---
name: test-resume-gate
version: "1.0.0"
description: "Fixture skill for block ledger tests"
model: claude-opus-5-5
effort: medium
context: fork
argument-kind: handoff
output-type: log
---

# test-resume-gate
`);
  writeFile(root, '.spec/orchestrator/state.md', '---\nworkspace: website\nlast_updated: null\n---\n\n# Root State\n');
  writeFile(root, '.spec/workspaces/website/orchestrator/state.md', `---
mode: direct
workspace: website
workflow_state: ${workflowState}
phase: next-phase
active_agent: null
blocked: false
last_updated: 2026-05-24T10:00:00.000Z
---

# Workspace State
`);
  writeFile(root, HANDOFF_REL, `${JSON.stringify({
    $schema: 'handoff-v1',
    id: 'next-phase',
    mode: 'direct',
    skill: 'test-resume-gate',
    inputs: {},
    outputs: { log_path: LOG_REL },
    user_confirmation: { proceed: false }
  }, null, 2)}\n`);
}

function resumeDispatchBlock(root: string, sessionId: string, toolUseId: string): SpawnSyncReturns<string> {
  writeSkillFixture(root, 'awaiting_operator_resume');
  return spawnHook(PRETOOL_SKILL, root, {
    tool_name: 'Skill',
    tool_input: { skill: 'test-resume-gate', args: HANDOFF_REL },
    session_id: sessionId,
    tool_use_id: toolUseId
  });
}

function selectionWriterBlock(root: string, extra: Record<string, string> = {}): SpawnSyncReturns<string> {
  return spawnHook(BASH_LEASE, root, {
    tool_name: 'Bash',
    tool_input: { command: 'bun .claude/skills/design-create-mockup/scripts/select-mockup.ts --variant a' },
    agent_id: 'agent-fork-1'
  }, extra);
}

describe('hook blocks append to the common-dir ledger', () => {
  test('C1/C2: a PreToolUse refusal in a linked worktree and in the registered checkout lands in one file', () => {
    // The DONE-log collision guard is deleted, so the
    // cross-worktree case exercises the surviving resume-dispatch block —
    // the fixture holds an awaiting_operator_resume workspace with no
    // resume-state artifact, so admission refuses on resume_state_artifact.
    const repo = makeRepo();
    const fromWorktree = resumeDispatchBlock(repo.worktree, 'sess-ledger', 'tu-ledger-1');
    expect(fromWorktree.status, fromWorktree.stderr).toBe(2);
    expect(fromWorktree.stderr).toContain('[tamdoma][BLOCK][resume-dispatch]');

    const afterWorktree = readLedger(repo);
    expect(afterWorktree.length, 'one line per refusal').toBe(1);
    const line = afterWorktree[0];
    expect(typeof line.ts).toBe('string');
    expect(line.source).toBe('hook');
    expect(line.rule).toBe('resume-dispatch');
    expect(line.code).toBe('resume-dispatch');
    expect(line.skill).toBe('test-resume-gate');
    expect(line.session).toBe('sess-ledger');
    expect(line.attempt).toBe('tu-ledger-1');
    expect(String(line.file)).toContain('next-phase.json');
    expect(String(line.diagnostic), 'the block message names rule and predicate').toContain('resume-dispatch');
    expect(String(line.diagnostic)).toContain('resume_state_artifact');

    const fromMain = resumeDispatchBlock(repo.main, 'sess-ledger', 'tu-ledger-2');
    expect(fromMain.status, fromMain.stderr).toBe(2);
    const afterMain = readLedger(repo);
    expect(afterMain.length, 'registered checkout appends to the same file').toBe(2);
    expect(afterMain[1].attempt).toBe('tu-ledger-2');
  });

  test('C1: an allowed call appends nothing', () => {
    const repo = makeRepo();
    const result = spawnHook(PRETOOL_SKILL, repo.worktree, {
      tool_name: 'Skill',
      tool_input: { skill: 'not-a-framework-skill', args: '' },
      session_id: 'sess-allow',
      tool_use_id: 'tu-allow'
    });
    expect(result.status, result.stderr).toBe(0);
    expect(readLedger(repo)).toEqual([]);
  });

  test('C2: a bash-lease refusal outside the engine appends its rule and code', () => {
    const repo = makeRepo();
    const result = selectionWriterBlock(repo.worktree);
    expect(result.status, result.stderr).toBe(2);
    const lines = readLedger(repo);
    expect(lines.length).toBe(1);
    expect(lines[0].rule).toBe('bash-lease');
    expect(lines[0].code).toBe('selection-writer');
    expect(String(lines[0].diagnostic)).toContain('selection-writer');
    expect(String(lines[0].diagnostic)).toMatch(/\bRead\b/);
    expect(String(lines[0].diagnostic)).toMatch(/\bGrep\b/);
  });

  test('C4: an unwritable ledger still refuses and names the path and error', () => {
    const repo = makeRepo();
    fs.mkdirSync(repo.ledger);
    const result = selectionWriterBlock(repo.worktree);
    expect(result.status, 'refusal survives a ledger write failure').toBe(2);
    expect(result.stderr).toContain('[tamdoma][BLOCK][selection-writer]');
    expect(result.stderr).toContain(repo.ledger);
    expect(result.stderr).toContain('EISDIR');
  });

  test('C5: lines carry the test-run marker, from the env or the test preload', () => {
    const repo = makeRepo();
    expect(selectionWriterBlock(repo.worktree, { TAMDOMA_TEST_RUN: 'label-x' }).status).toBe(2);
    expect(selectionWriterBlock(repo.worktree).status).toBe(2);
    const lines = readLedger(repo);
    expect(lines.map((line) => line.test_run)).toEqual(['label-x', 'bun-test']);
  });

  test('C6: an effort-guard refusal points to its unchanged decision record', () => {
    const repo = makeRepo();
    const root = repo.worktree;
    writeSkillFixture(root);
    const inline = fs.readFileSync(path.join(SOURCE_ROOT, '.claude', 'skills', 'admin-factory-update', 'SKILL.md'), 'utf8');
    writeFile(root, '.claude/skills/admin-factory-update/SKILL.md', inline.replace(/^model: /m, 'context: fork\nmodel: '));
    const transcript = path.join(root, '.temp', 'transcripts', 'guard.jsonl');
    writeFile(root, path.relative(root, transcript), JSON.stringify({
      type: 'assistant',
      sessionId: 'sess-guard',
      version: '2.1.280',
      message: { role: 'assistant', content: [{ type: 'tool_use', id: 'tu-guard', name: 'Skill', input: {} }] }
    }) + '\n');
    const result = spawnHook(PRETOOL_SKILL, root, {
      tool_name: 'Skill',
      tool_input: { skill: 'admin-factory-update', args: '--check' },
      session_id: 'sess-guard',
      tool_use_id: 'tu-guard',
      transcript_path: transcript
    });
    expect(result.status, result.stderr).toBe(2);
    expect(result.stderr).toContain('[tamdoma][BLOCK][effort-pin-missing]');

    const records = fs.readFileSync(path.join(root, GUARD_DECISIONS_REL), 'utf8').trim().split('\n').map((l) => JSON.parse(l) as Record<string, unknown>);
    expect(records.length).toBe(1);
    expect(Object.keys(records[0]).sort()).toEqual(
      ['schema', 'recorded_at', 'session_id', 'tool_use_id', 'skill', 'worker', 'decision', 'reason', 'detail', 'slot_claimed'].sort()
    );

    const lines = readLedger(repo);
    expect(lines.length).toBe(1);
    expect(lines[0].rule).toBe('effort-guard');
    expect(lines[0].code).toBe('effort-pin-missing');
    expect(String(lines[0].diagnostic)).toContain('effort-guard-decisions.jsonl');
    expect(String(lines[0].diagnostic)).toContain(String(records[0].recorded_at));
  });
});

describe('contracts-verify findings append to the common-dir ledger', () => {
  function countFindings(report: ContractsReport): number {
    return report.coverageFindings.length
      + report.skillFrontmatter.length
      + report.handoffInputDeclarations.length
      + report.singularReferenceHits.length
      + (report.skillDependencies.stale ? 1 : 0)
      + (report.logFactsContract.stale ? 1 : 0);
  }

  test('C3: one line per finding with kind, file and sha', () => {
    const repo = makeRepo({
      'package.json': JSON.stringify({ scripts: { 'contracts:verify': 'bun .claude/workflow/scripts/contracts-verify.ts' } }),
      '.claude/skills/_shared/log-facts-contract.md': renderLogFactsContract(),
      '.claude/skills/test-bad/SKILL.md': '---\nname: test-bad\nmodel: claude-opus-5-5\ndisable-model-invocation: true\n---\n\n# test-bad\n'
    });
    const expected = countFindings(verifyContracts(repo.main));
    expect(expected, 'fixture must produce findings').toBeGreaterThan(0);
    const sha = git(repo.main, ['rev-parse', 'HEAD']);

    const result = spawnSync('bun', [CONTRACTS_VERIFY, '--root', repo.main], { cwd: repo.main, encoding: 'utf8', timeout: 60000 });
    expect(result.status, result.stderr).toBe(1);
    const lines = readLedger(repo).filter((line) => line.source === 'contracts-verify');
    expect(lines.length).toBe(expected);
    for (const line of lines) {
      expect(typeof line.kind).toBe('string');
      expect(line.sha).toBe(sha);
      expect(line.test_run).toBe('bun-test');
      expect('file' in line).toBe(true);
    }
    expect(lines.some((line) => line.file === '.claude/skills/test-bad/SKILL.md')).toBe(true);
  });

  test('C3: singular-reference findings retain their file paths', () => {
    const file: string = '.claude/workflow/legacy-dispatch.md';
    const repo: Repo = makeRepo({
      '.claude/workflow/skill-dependencies.yaml': fs.readFileSync(path.join(SOURCE_ROOT, '.claude/workflow/skill-dependencies.yaml'), 'utf8'),
      '.claude/skills/_shared/log-facts-contract.md': renderLogFactsContract(),
      [file]: `Use ${['handoff', 'subroutine'].join('.')} for dispatch.\n`
    });
    const sha: string = git(repo.main, ['rev-parse', 'HEAD']);
    const result: SpawnSyncReturns<string> = spawnSync('bun', [CONTRACTS_VERIFY, '--root', repo.main], {
      cwd: repo.main,
      encoding: 'utf8',
      timeout: 60000
    });
    expect(result.status, result.stderr).toBe(1);
    const lines: LedgerLine[] = readLedger(repo).filter((line) => line.kind === 'singular-subroutine-reference');
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ source: 'contracts-verify', kind: 'singular-subroutine-reference', file, sha, test_run: 'bun-test' });
  });

  test('C3: a clean run appends nothing', () => {
    const label = `clean-${process.pid}-${Date.now()}`;
    const ledger = path.join(git(SOURCE_ROOT, ['rev-parse', '--path-format=absolute', '--git-common-dir']), LEDGER_FILE);
    const result = spawnSync('bun', [CONTRACTS_VERIFY, '--root', SOURCE_ROOT], {
      cwd: SOURCE_ROOT,
      encoding: 'utf8',
      timeout: 120000,
      env: { ...(process.env as Record<string, string>), TAMDOMA_TEST_RUN: label }
    });
    expect(result.status, result.stderr).toBe(0);
    const tagged = fs.existsSync(ledger)
      ? fs.readFileSync(ledger, 'utf8').split('\n').filter((line) => line.includes(`"${label}"`))
      : [];
    expect(tagged).toEqual([]);
  });
});
