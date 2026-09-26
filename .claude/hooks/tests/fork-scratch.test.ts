/**
 * FORK-SCRATCH REPLAY TEST (R6)
 *
 * Drives recorded hook payloads through the real Write/Edit entry
 * (.claude/hooks/index.ts) against a temp repo to prove the landed
 * validate-fork-scratch rule end to end.
 *
 * Sibling forks are the recorded fixture payloads with only `agent_id`
 * (and, where noted, `agent_type`) replaced; session_id, scratchpad_dir,
 * and the tool_input shape stay recorded. The hook only validates, so for
 * allowed verdicts this test performs the write itself and then checks the
 * file contents survived per fork.
 *
 * Known gap by design (AC6): a fork Bash write under scratchpad_dir is not
 * routed to this Write/Edit hook at all, so it is not protected by the
 * rule. The last test documents that gap rather than protection.
 */

import { afterAll, expect, test } from 'bun:test';
import { spawnSync } from 'child_process';
import { createHash } from 'crypto';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

const SOURCE_ROOT = process.cwd();
const TEMP_ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'fork-scratch-'));
const SCRATCH = path.join(TEMP_ROOT, 'scratch');
const HOOK = path.join(SOURCE_ROOT, '.claude', 'hooks', 'index.ts');
const FIXTURE_DIR = path.join(SOURCE_ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'window-caller-identity');
const FORK_WRITE = JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, 'worker-interactive.json'), 'utf8'));
const FORK_EDIT = JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, 'worker-edit.json'), 'utf8'));
const MAIN_WRITE = JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, 'main-interactive.json'), 'utf8'));

// Temp repo needs a root .spec or index.ts throws on the missing template.
fs.mkdirSync(path.join(TEMP_ROOT, '.spec'), { recursive: true });
fs.copyFileSync(
  path.join(SOURCE_ROOT, '.claude', 'workflow', '.spec-template', 'config.md'),
  path.join(TEMP_ROOT, '.spec', 'config.md')
);
fs.mkdirSync(path.join(SCRATCH, 'fork-a'), { recursive: true });
fs.mkdirSync(path.join(SCRATCH, 'fork-b'), { recursive: true });
fs.mkdirSync(path.join(SCRATCH, 'fork-c'), { recursive: true });
fs.mkdirSync(path.join(SCRATCH, 'fork-d'), { recursive: true });

const SCRATCH_REAL = fs.realpathSync(SCRATCH);

type Payload = Record<string, unknown>;

function forkPayload(base: Payload, agentId: string, filePath: string, overrides: Payload = {}): Payload {
  return {
    ...base,
    scratchpad_dir: SCRATCH,
    cwd: TEMP_ROOT,
    agent_id: agentId,
    tool_input: { ...(base.tool_input as Payload), file_path: filePath },
    ...overrides
  };
}

function runHook(payload: Payload): ReturnType<typeof spawnSync> {
  return spawnSync('bun', [HOOK], {
    cwd: TEMP_ROOT,
    input: JSON.stringify(payload),
    encoding: 'utf8',
    timeout: 10000,
    env: {
      ...process.env,
      CLAUDE_PROJECT_DIR: TEMP_ROOT,
      TAMDOMA_TEST_MODE: 'true',
      // Rebind the bunfig preload sandbox so the spawned hook resolves .spec inside this temp repo.
      TAMDOMA_TEST_SPEC_ROOT: path.join(TEMP_ROOT, '.spec')
    }
  });
}

function output(result: ReturnType<typeof spawnSync>): string {
  return `${result.stdout || ''}${result.stderr || ''}`;
}

function expectAllowed(result: ReturnType<typeof spawnSync>, label: string): void {
  expect(result.status, `${label} allowed: ${output(result)}`).toBe(0);
}

function expectBlocked(result: ReturnType<typeof spawnSync>, label: string, writerOwnDir: string): void {
  expect(result.status, `${label} blocked`).toBe(2);
  expect(output(result).includes(`ownDir=${writerOwnDir}`), `${label} names writer own dir: ${output(result)}`).toBe(true);
}

function sha256(content: string): string {
  return createHash('sha256').update(content).digest('hex');
}

test('[ac1] four forks write the same name under their own dirs and all survive', () => {
  // Two forks share agent_type 'general-purpose'; two carry different types.
  const forks = [
    { id: 'fork-a', type: 'general-purpose', content: 'content from fork a\n' },
    { id: 'fork-b', type: 'general-purpose', content: 'content from fork b\n' },
    { id: 'fork-c', type: 'explore', content: 'content from fork c\n' },
    { id: 'fork-d', type: 'plan', content: 'content from fork d\n' }
  ];
  for (const fork of forks) {
    const filePath = path.join(SCRATCH, fork.id, 'note.txt');
    const result = runHook(forkPayload(FORK_WRITE, fork.id, filePath, { agent_type: fork.type }));
    expectAllowed(result, `write ${fork.id}`);
    fs.writeFileSync(filePath, fork.content);
  }
  for (const fork of forks) {
    const filePath = path.join(SCRATCH, fork.id, 'note.txt');
    expect(sha256(fs.readFileSync(filePath, 'utf8')), `hash ${fork.id}`).toBe(sha256(fork.content));
  }
}, { timeout: 120000 });

test('[ac2] Write/Edit block shared root and sibling dir, allow own dir, across path shapes', () => {
  const own = path.join(SCRATCH_REAL, 'fork-a');
  const cases: Array<{ label: string; filePath: string; cwd?: string; verdict: 'block' | 'allow' }> = [
    // Shared scratchpad root targets.
    { label: 'shared-root absolute', filePath: path.join(SCRATCH, 'shared.txt'), verdict: 'block' },
    { label: 'shared-root relative', filePath: 'shared-rel.txt', cwd: SCRATCH, verdict: 'block' },
    { label: 'shared-root dotdot escape', filePath: '../escape.txt', cwd: path.join(SCRATCH, 'fork-a'), verdict: 'block' },
    // Sibling fork directory targets.
    { label: 'sibling absolute', filePath: path.join(SCRATCH, 'fork-b', 'note.txt'), verdict: 'block' },
    { label: 'sibling relative', filePath: '../fork-b/note.txt', cwd: path.join(SCRATCH, 'fork-a'), verdict: 'block' },
    // Own directory targets.
    { label: 'own absolute', filePath: path.join(SCRATCH, 'fork-a', 'note.txt'), verdict: 'allow' },
    { label: 'own relative', filePath: 'note.txt', cwd: path.join(SCRATCH, 'fork-a'), verdict: 'allow' },
    // Symlink aliases: resolving through the link lands in the sibling dir or shared root.
    { label: 'symlink into sibling', filePath: path.join(SCRATCH, 'fork-a', 'b-link', 'leak.txt'), verdict: 'block' },
    { label: 'symlink into shared root', filePath: path.join(TEMP_ROOT, 'root-link', 'root.txt'), verdict: 'block' },
    // Prefix-sibling names: own-dir prefix sibling is under the root and blocked;
    // scratch-root prefix sibling is outside scratchpad_dir and outside the rule.
    { label: 'own-dir prefix sibling', filePath: path.join(SCRATCH, 'fork-a-evil', 'x.txt'), verdict: 'block' },
    { label: 'scratch-root prefix sibling', filePath: `${SCRATCH}-extra.txt`, verdict: 'allow' }
  ];

  fs.symlinkSync(path.join(SCRATCH, 'fork-b'), path.join(SCRATCH, 'fork-a', 'b-link'), 'dir');
  fs.symlinkSync(SCRATCH, path.join(TEMP_ROOT, 'root-link'), 'dir');

  for (const tool of ['Write', 'Edit'] as const) {
    const base = tool === 'Write' ? FORK_WRITE : FORK_EDIT;
    for (const c of cases) {
      const payload = forkPayload(base, 'fork-a', c.filePath);
      if (c.cwd) payload.cwd = c.cwd;
      const result = runHook(payload);
      const label = `${tool} ${c.label}`;
      if (c.verdict === 'block') {
        expectBlocked(result, label, own);
      } else {
        expectAllowed(result, label);
      }
    }
  }
}, { timeout: 120000 });

test('[ac3] block message names the writing fork own directory', () => {
  const result = runHook(forkPayload(FORK_WRITE, 'fork-c', path.join(SCRATCH, 'fork-d', 'note.txt')));
  expect(result.status).toBe(2);
  expect(output(result).includes(`ownDir=${path.join(SCRATCH_REAL, 'fork-c')}`), output(result)).toBe(true);
  expect(output(result).includes('caller=fork-c'), output(result)).toBe(true);
}, { timeout: 120000 });

test('[ac4] subagent Write to parent-named shared path blocked; sibling subagent Edit of own-dir file blocked', () => {
  const parentNamed = path.join(SCRATCH, 'parent-shared-output.txt');
  const write = runHook(forkPayload(FORK_WRITE, 'fork-a', parentNamed));
  expectBlocked(write, 'subagent Write parent-named shared path', path.join(SCRATCH_REAL, 'fork-a'));

  const ownFile = path.join(SCRATCH, 'fork-a', 'created.txt');
  const create = runHook(forkPayload(FORK_WRITE, 'fork-a', ownFile));
  expectAllowed(create, 'fork-a Write own file');
  fs.writeFileSync(ownFile, 'line one\n');

  const edit = runHook(forkPayload(FORK_EDIT, 'fork-b', ownFile));
  expectBlocked(edit, 'sibling subagent Edit of fork-a file', path.join(SCRATCH_REAL, 'fork-b'));
}, { timeout: 120000 });

test('[ac5] main-session Write/Edit to scratchpad_dir allowed; fork repo-path write passes this rule', () => {
  const mainFile = path.join(SCRATCH, 'main-note.txt');
  const mainWrite = runHook({
    ...MAIN_WRITE,
    scratchpad_dir: SCRATCH,
    cwd: TEMP_ROOT,
    tool_input: { ...(MAIN_WRITE.tool_input as Payload), file_path: mainFile }
  });
  expectAllowed(mainWrite, 'main Write scratchpad');
  fs.writeFileSync(mainFile, 'main content\n');

  const mainEdit = runHook({
    ...FORK_EDIT,
    agent_id: undefined,
    agent_type: undefined,
    scratchpad_dir: SCRATCH,
    cwd: TEMP_ROOT,
    tool_input: { ...(FORK_EDIT.tool_input as Payload), file_path: mainFile }
  });
  expectAllowed(mainEdit, 'main Edit scratchpad');

  const repoFile = path.join(TEMP_ROOT, 'project', 'repo-note.txt');
  const repoWrite = runHook(forkPayload(FORK_WRITE, 'fork-a', repoFile));
  expectAllowed(repoWrite, 'fork Write repo path (outside scratchpad_dir)');
}, { timeout: 120000 });

test('[ac6] gap: fork Bash write under scratchpad_dir is not covered by this rule', () => {
  // Documented gap, not protection: only Write/Edit reach index.ts; a fork
  // Bash command writing under scratchpad_dir bypasses the rule entirely.
  const gapFile = path.join(SCRATCH, 'bash-gap.txt');
  const result = spawnSync('sh', ['-c', `echo gap > ${gapFile}`], { encoding: 'utf8', timeout: 10000 });
  expect(result.status).toBe(0);
  expect(fs.existsSync(gapFile), 'Bash write lands under scratchpad_dir unguarded').toBe(true);
});

afterAll(() => {
  fs.rmSync(TEMP_ROOT, { recursive: true, force: true });
});
