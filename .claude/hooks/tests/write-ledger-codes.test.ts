/**
 * WRITE/EDIT LEDGER CODE TESTS (block-ledger-codes criteria 1-2)
 *
 * Spawned `.claude/hooks/index.ts` proof that every Write/Edit refusal
 * appends one row to the common-dir block ledger whose `code` is the bracket
 * code of its message (or the hook name when the message carries none), and
 * that the printed refusal begins `[tamdoma][BLOCK][<that code>]`. Fixtures
 * are temp git repos; the ledger lands in `<root>/.git/tamdoma-blocks.jsonl`.
 */

import { spawnSync, type SpawnSyncReturns } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, describe, expect, test } from 'bun:test';
import { copySkillDefinitions } from './harness/skill-definitions';

const SOURCE_ROOT = path.resolve(__dirname, '..', '..', '..');
const INDEX_HOOK = path.join(SOURCE_ROOT, '.claude', 'hooks', 'index.ts');
const LEDGER_FILE = 'tamdoma-blocks.jsonl';

const cleanup: string[] = [];
afterAll(() => {
  for (const dir of cleanup) fs.rmSync(dir, { recursive: true, force: true });
});

function git(cwd: string, args: string[]): string {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')} failed in ${cwd}: ${r.stderr}`);
  return r.stdout.trim();
}

interface WriteRepo {
  root: string;
  ledger: string;
}

function makeWriteRepo(): WriteRepo {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'write-ledger-codes-'));
  cleanup.push(root);
  git(root, ['init', '-q', '-b', 'main']);
  fs.writeFileSync(path.join(root, 'README.md'), '# fixture\n');
  git(root, ['add', '-A']);
  git(root, ['-c', 'user.email=t@t', '-c', 'user.name=t', 'commit', '-q', '-m', 'fixture']);
  copySkillDefinitions(SOURCE_ROOT, root);
  for (const subtree of [['workspaces'], ['schemas'], ['workflow'], ['extensions'], ['browser-packs']]) {
    fs.cpSync(path.join(SOURCE_ROOT, '.claude', ...subtree), path.join(root, '.claude', ...subtree), { recursive: true });
  }
  return { root, ledger: path.join(fs.realpathSync(root), '.git', LEDGER_FILE) };
}

function writeRootState(root: string, workspace: string | null): void {
  const statePath = path.join(root, '.spec', 'orchestrator', 'state.md');
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  // config.md must exist before the first spawned run: without it
  // ensureSpecExists copies .spec-template over the fixture .spec and the
  // template's empty workspace: replaces this state.md (batch-scratch-admission
  // fixture precedent), clobbering the workspace the case pins.
  fs.writeFileSync(path.join(root, '.spec', 'config.md'), '---\nmode: direct\n---\n\n# Config\n', 'utf8');
  fs.writeFileSync(statePath, `---\nworkspace: ${workspace ?? ''}\n---\n\n# Root State\n`, 'utf8');
}

function readLedger(repo: WriteRepo): Array<Record<string, unknown>> {
  if (!fs.existsSync(repo.ledger)) return [];
  return fs.readFileSync(repo.ledger, 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as Record<string, unknown>);
}

function spawnWrite(repo: WriteRepo, relPath: string, content: string): SpawnSyncReturns<string> {
  return spawnSync('bun', [INDEX_HOOK], {
    cwd: repo.root,
    input: JSON.stringify({
      hook_event_name: 'PreToolUse',
      tool_name: 'Write',
      // String concat, not path.join: a `..` segment must survive into the
      // hook payload for the traversal refusal to see it.
      tool_input: { file_path: repo.root + '/' + relPath, content },
      session_id: 'sess-write-ledger',
      tool_use_id: 'tu-write-ledger'
    }),
    encoding: 'utf8',
    timeout: 30000,
    env: {
      ...(process.env as Record<string, string>),
      CLAUDE_PROJECT_DIR: repo.root,
      TAMDOMA_TEST_SPEC_ROOT: path.join(repo.root, '.spec'),
      TAMDOMA_TEST_MODE: 'true'
    }
  });
}

interface RefusalCase {
  label: string;
  relPath: string;
  content: string;
  workspace: string | null;
  code: string;
}

const SELECTION_TAMPERED_STATE = [
  '---',
  'mode: direct',
  'selected_artifact_path: .spec/x.html',
  'selected_artifact_hash: deadbeef',
  '---',
  '# state',
  ''
].join('\n');

const ENTRY_CASES: RefusalCase[] = [
  // Bracket-code cases: the validator's message already carries a bracket
  // code that differs from the hook name index.ts records it under.
  {
    label: 'orchestrator-write',
    relPath: '.spec/design/deliverables/mockups/foo.txt',
    content: 'x\n',
    workspace: null,
    code: 'orchestrator-write'
  },
  {
    label: 'user-phase-write',
    relPath: '.spec/shared/business/ledger-case.yaml',
    content: 'x: 1\n',
    workspace: null,
    code: 'user-phase-write'
  },
  // Hook-name fallback cases: messages without a bracket code.
  {
    label: 'deploy-accounts',
    relPath: '.spec/shared/infrastructure/deploy-accounts.yaml',
    content: '_schema_version: "1.0.0"\naccounts:\n  - label: "production"\n    cf_account_id_env: lowercase-bad\n',
    workspace: null,
    code: 'deploy-accounts'
  },
  {
    label: 'batch',
    relPath: '.spec/user/batch-001.md',
    content: 'batch body without a boundary marker\n',
    workspace: null,
    code: 'batch'
  },
  {
    label: 'partner-identity',
    relPath: '.spec/shared/infrastructure/partner.yaml',
    content: '_schema_version: "1.0.0"\nname: master\n',
    workspace: null,
    code: 'partner-identity'
  },
  {
    label: 'selection-fields',
    relPath: '.spec/orchestrator/state.md',
    content: SELECTION_TAMPERED_STATE,
    workspace: null,
    code: 'selection-fields'
  },
  // Criterion 2: entry-reachable spec-path refusals carry their own codes.
  {
    label: 'spec-path-traversal',
    relPath: '.spec/user/../evil.txt',
    content: 'x\n',
    workspace: null,
    code: 'spec-path-traversal'
  },
  {
    label: 'spec-path-cross-workspace',
    relPath: '.spec/workspaces/otherws/user/x.txt',
    content: 'x\n',
    workspace: 'website',
    code: 'spec-path-cross-workspace'
  },
  {
    label: 'spec-path-no-active-workspace',
    relPath: '.spec/workspaces/nowherezz/user/x.txt',
    content: 'x\n',
    workspace: null,
    code: 'spec-path-no-active-workspace'
  },
  {
    label: 'spec-path-malformed-namespace',
    relPath: '.spec/workspaces/website',
    content: 'x\n',
    workspace: 'website',
    code: 'spec-path-malformed'
  },
  {
    label: 'spec-path-framework-owned',
    relPath: '.spec/orchestrator/foo.txt',
    content: 'x\n',
    workspace: null,
    code: 'spec-path-framework-owned'
  },
  {
    label: 'spec-path-malformed-structured',
    relPath: '.spec/design/context/foo/bar/baz.txt',
    content: 'x\n',
    workspace: null,
    code: 'spec-path-malformed'
  },
  {
    label: 'spec-path-malformed-typo',
    relPath: '.spec/shared/deliverable/design/skill/x.txt',
    content: 'x\n',
    workspace: null,
    code: 'spec-path-malformed'
  },
  {
    label: 'spec-path-malformed-category-first',
    relPath: '.spec/workspaces/website/design/context/proj/unit-specs/x.yaml',
    content: 'x: 1\n',
    workspace: 'website',
    code: 'spec-path-malformed'
  }
];

describe('criteria 1-2: every entry refusal writes one ledger row with its own code and prints the prefix', () => {
  for (const entry of ENTRY_CASES) {
    test(`${entry.label}: exit 2, message begins [tamdoma][BLOCK][${entry.code}], one ledger row with that code`, () => {
      const repo = makeWriteRepo();
      writeRootState(repo.root, entry.workspace);
      const result = spawnWrite(repo, entry.relPath, entry.content);

      expect(result.status, `stderr: ${result.stderr}`).toBe(2);
      const lines = readLedger(repo);
      expect(lines.length, `${entry.label}: exactly one ledger row`).toBe(1);
      expect(lines[0].source).toBe('hook');
      expect(lines[0].code, `${entry.label}: ledger code`).toBe(entry.code);

      const diagnostic = String(lines[0].diagnostic);
      expect(diagnostic.startsWith(`[tamdoma][BLOCK][${entry.code}]`), `${entry.label}: diagnostic begins with the prefix`).toBe(true);
      expect(result.stderr).toContain(`[tamdoma][BLOCK][${entry.code}]`);
    });
  }

  test('spec-path refusals keep the BLOCKED: text after the prefix', () => {
    const repo = makeWriteRepo();
    writeRootState(repo.root, null);
    const result = spawnWrite(repo, '.spec/user/../evil.txt', 'x\n');
    expect(result.status, `stderr: ${result.stderr}`).toBe(2);
    const lines = readLedger(repo);
    expect(lines.length).toBe(1);
    const diagnostic = String(lines[0].diagnostic);
    expect(diagnostic.startsWith('[tamdoma][BLOCK][spec-path-traversal] BLOCKED:')).toBe(true);
    expect(diagnostic).toContain('Path traversal segment');
  });
});

describe('criterion 2: spec-path refusal messages carry their code, protection and form families', () => {
  const { decideSpecPath } = require('../validation/validate-spec-path') as typeof import('../validation/validate-spec-path');
  const categories: ReadonlySet<string> = new Set(['design', 'writing', 'testing', 'administration']);

  interface SpecCase {
    label: string;
    path: string;
    workspace: string | null;
    code: string;
    fragment: string;
  }

  const SPEC_CASES: SpecCase[] = [
    { label: 'traversal', path: '.spec/user/../evil.txt', workspace: null, code: 'spec-path-traversal', fragment: '..' },
    { label: 'cross-workspace', path: '.spec/workspaces/otherws/user/x.txt', workspace: 'website', code: 'spec-path-cross-workspace', fragment: 'Cross-workspace write targets' },
    { label: 'no-active-workspace', path: '.spec/workspaces/nowherezz/user/x.txt', workspace: null, code: 'spec-path-no-active-workspace', fragment: 'while no workspace is active' },
    { label: 'malformed-namespace', path: '.spec/workspaces/website', workspace: 'website', code: 'spec-path-malformed', fragment: 'Malformed workspace runtime namespace path' },
    { label: 'framework-owned', path: '.spec/orchestrator/foo.txt', workspace: null, code: 'spec-path-framework-owned', fragment: 'Malformed framework-owned orchestrator path' },
    { label: 'malformed-structured', path: '.spec/design/context/foo/bar/baz.txt', workspace: null, code: 'spec-path-malformed', fragment: 'Malformed structured context path' },
    { label: 'typo', path: '.spec/shared/deliverable/design/skill/x.txt', workspace: null, code: 'spec-path-malformed', fragment: 'Known structured-path typo' },
    { label: 'category-first', path: '.spec/workspaces/website/design/context/proj/unit-specs/x.yaml', workspace: 'website', code: 'spec-path-malformed', fragment: 'Category-first workspace runtime layout' },
    // Entry-shadowed at Write/Edit (orchestrator-work claims log lanes first);
    // proven at the validator surface, recorded in plan.md.
    { label: 'unregistered-category', path: '.spec/nowherezz/logs/someskill/2026-01-01-x.md', workspace: null, code: 'spec-path-unregistered-category', fragment: 'Unregistered category' }
  ];

  for (const specCase of SPEC_CASES) {
    test(`${specCase.label}: message begins [tamdoma][BLOCK][${specCase.code}] BLOCKED: and holds its family text`, () => {
      const result = decideSpecPath(specCase.path, specCase.workspace, categories);
      expect(result.allowed, `${specCase.label} must refuse`).toBe(false);
      expect(result.message.startsWith(`[tamdoma][BLOCK][${specCase.code}] BLOCKED:`), `${specCase.label} prefix: ${result.message.slice(0, 120)}`).toBe(true);
      expect(result.message).toContain(specCase.fragment);
    });
  }
});

describe('criterion 1: validator-produced refusal messages begin with their prefix', () => {
  test('validateStateTransition refusal begins [tamdoma][BLOCK][state-transition]', () => {
    // Spawned in the fixture repo: detectRepoRoot throws when CLAUDE_PROJECT_DIR
    // and cwd resolve to different checkouts (learnings 2026-10-10), so the
    // validator cannot be env-pinned in this test process.
    const repo = makeWriteRepo();
    const validator = path.join(SOURCE_ROOT, '.claude', 'hooks', 'validation', 'validate-state-transition.ts');
    const probe = [
      'const { validateStateTransition } = require(process.argv[1]);',
      'const prev = \'---\\nworkflow_state: ready\\n---\\n# state\\n\';',
      'const next = \'---\\nworkflow_state: initializing\\n---\\n# state\\n\';',
      'const result = validateStateTransition(prev, next, \'state.md\');',
      'console.log(JSON.stringify(result));'
    ].join('\n');
    const run = spawnSync('bun', ['-e', probe, validator], {
      cwd: repo.root,
      encoding: 'utf8',
      timeout: 30000,
      env: {
        ...(process.env as Record<string, string>),
        CLAUDE_PROJECT_DIR: repo.root,
        TAMDOMA_TEST_SPEC_ROOT: path.join(repo.root, '.spec')
      }
    });
    expect(run.status, `probe stderr: ${run.stderr}`).toBe(0);
    const result = JSON.parse(run.stdout.trim()) as { allowed: boolean; message: string };
    expect(result.allowed, 'ready -> initializing is an invalid transition').toBe(false);
    expect(result.message.startsWith('[tamdoma][BLOCK][state-transition]'), `prefix: ${result.message.slice(0, 120)}`).toBe(true);
  });

  test('validateBatch refusal begins [tamdoma][BLOCK][batch]', () => {
    const { validateBatch } = require('../validation/validate-batch') as typeof import('../validation/validate-batch');
    const result = validateBatch('.spec/user/batch-001.md', 'batch body without a boundary marker\n');
    expect(result.allowed).toBe(false);
    expect((result.message ?? '').startsWith('[tamdoma][BLOCK][batch]'), `prefix: ${(result.message ?? '').slice(0, 120)}`).toBe(true);
  });

  test('validatePartnerIdentity refusal begins [tamdoma][BLOCK][partner-identity]', () => {
    const { validatePartnerIdentity } = require('../validation/validate-partner-identity') as typeof import('../validation/validate-partner-identity');
    const result = validatePartnerIdentity('.spec/shared/infrastructure/partner.yaml', '_schema_version: "1.0.0"\nname: master\n');
    expect(result.allowed).toBe(false);
    expect(result.message.startsWith('[tamdoma][BLOCK][partner-identity]'), `prefix: ${result.message.slice(0, 120)}`).toBe(true);
  });
});
