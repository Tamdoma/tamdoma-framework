import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync, type SpawnSyncReturns } from 'child_process';
import { collectFrameworkVerifyEvidence, reachableScriptNames } from '../../workflow/scripts/contracts-verify';
import { afterAll, describe, expect, test } from 'bun:test';

const sourceRoot = path.resolve(__dirname, '../../..');
const akrogonBase = process.env.AKROGON_BASE ?? 'HEAD';
const guardCommand = 'bun .claude/hooks/scripts/run-with-root-state-guard.ts -- --';
const fastBaseline = [
  'hooks:parity',
  'hooks:selftest',
  'contracts:verify',
  'hooks:typecheck',
  'hooks:typecheck:state-fixtures',
  'skills:typecheck',
  'fingerprint:typecheck',
  'lint',
  'validators:verify-secret-env',
  'validators:verify-secret-env-index'
];

interface PackageManifest {
  scripts: Record<string, string>;
}

const cleanupPaths: string[] = [];

afterAll(() => {
  for (const cleanupPath of cleanupPaths) {
    fs.rmSync(cleanupPath, { recursive: true, force: true });
  }
});

function fixtureRoot(prefix: string, scripts: Record<string, string>): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  cleanupPaths.push(root);
  fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ scripts }), 'utf8');
  return root;
}

function manifestAt(ref: string): PackageManifest {
  const show = ref === 'worktree'
    ? { status: 0, stdout: fs.readFileSync(path.join(sourceRoot, 'package.json'), 'utf8'), stderr: '' }
    : spawnSync('git', ['show', `${ref}:package.json`], { cwd: sourceRoot, encoding: 'utf8' });
  if (show.status !== 0) {
    throw new Error(`git show ${ref}:package.json failed: ${show.stderr}`);
  }
  return JSON.parse(show.stdout) as PackageManifest;
}

function script(manifest: PackageManifest, name: string): string {
  const value = manifest.scripts[name];
  if (!value) {
    throw new Error(`Missing package script: ${name}`);
  }
  return value;
}

// Pure composition aliases (bodies made only of bun run invocations, e.g. base
// hooks:verify:core) are preserved by their member commands, not by their name.
function isCompositionAlias(value: string): boolean {
  const segments = value.split('&&').map((segment) => segment.trim()).filter((segment) => segment !== '');
  return segments.length > 0 && segments.every((segment) => {
    const tokens = segment.split(/\s+/);
    return tokens[0] === 'bun'
      && tokens[1] === 'run'
      && tokens.slice(2).every((token) => token !== '' && !/^[&|;<>()]/.test(token));
  });
}

function effectiveSteps(manifest: PackageManifest, rootScript: string): Set<string> {
  const steps = new Set<string>();
  for (const name of reachableScriptNames(manifest.scripts, rootScript)) {
    if (name !== rootScript && !isCompositionAlias(manifest.scripts[name])) {
      steps.add(name);
    }
  }
  return steps;
}

function setDiff(left: Set<string>, right: Set<string>): string[] {
  return [...left].filter((name) => !right.has(name));
}

describe('verify-aliases', () => {

const current = manifestAt('worktree');
const base = manifestAt(akrogonBase);

test('framework:verify:fast is one sequential no-exit-on-error list of exactly the baseline', () => {
  expect(
    script(current, 'framework:verify:fast'),
    'framework:verify:fast body'
  ).toBe(`bun run --sequential --no-exit-on-error ${fastBaseline.join(' ')}`);
});

test('framework:verify closure equals fast closure unioned with base framework:verify:core closure', () => {
  const reached = effectiveSteps(current, 'framework:verify');
  const expected = new Set<string>([
    ...effectiveSteps(current, 'framework:verify:fast'),
    ...effectiveSteps(base, 'framework:verify:core')
  ]);
  const missing = setDiff(expected, reached);
  const extra = setDiff(reached, expected);

  expect(missing, `steps reachable from ${akrogonBase} framework:verify:core missing from framework:verify`).toEqual([]);
  expect(extra, 'steps reachable from framework:verify that base framework:verify:core never reached').toEqual([]);
});

test('sequential no-exit-on-error run names every failing step and exits non-zero', () => {
  const root = fixtureRoot('verify-aliases-reporting-', {
    'framework:verify': 'bun run --sequential --no-exit-on-error ok-one bad-two ok-three bad-four',
    'ok-one': 'exit 0',
    'bad-two': 'exit 1',
    'ok-three': 'exit 0',
    'bad-four': 'exit 1'
  });

  const result: SpawnSyncReturns<string> = spawnSync('bun', ['run', 'framework:verify'], { cwd: root, encoding: 'utf8' });
  const output = result.stdout + result.stderr;

  expect(result.status, 'run with two failing steps should exit non-zero').not.toBe(0);
  expect(output, 'run output should name bad-two').toContain('bad-two');
  expect(output, 'run output should name bad-four').toContain('bad-four');
});

test('traversal reaches scripts inside --sequential and --parallel lists and their .claude leaf paths', () => {
  // On the base version this fails: collectFrameworkVerifyEvidence was not
  // exported, and the traversal captured "--sequential" as a script name
  // instead of the names listed after the flag.
  const root = fixtureRoot('verify-aliases-traversal-', {
    'framework:verify': 'bun run --sequential --no-exit-on-error seq-group par-group',
    'seq-group': 'bun run --sequential --no-exit-on-error seq-leaf',
    'par-group': 'bun run --parallel --no-exit-on-error par-leaf-a par-leaf-b',
    'seq-leaf': 'bun .claude/hooks/validation/seq-leaf.ts',
    'par-leaf-a': 'bun .claude/hooks/validation/par-leaf-a.ts',
    'par-leaf-b': 'bun .claude/skills/fixture-skill/scripts/par-leaf-b.ts'
  });
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')) as PackageManifest;

  const reachable = reachableScriptNames(manifest.scripts, 'framework:verify');
  for (const name of ['seq-group', 'par-group', 'seq-leaf', 'par-leaf-a', 'par-leaf-b']) {
    expect(reachable.has(name), `reachableScriptNames should include ${name}`).toBe(true);
  }

  const evidence = collectFrameworkVerifyEvidence(root);
  for (const evidencePath of [
    '.claude/hooks/validation/seq-leaf.ts',
    '.claude/hooks/validation/par-leaf-a.ts',
    '.claude/skills/fixture-skill/scripts/par-leaf-b.ts'
  ]) {
    expect(evidence.has(evidencePath), `evidence should include ${evidencePath}`).toBe(true);
  }
});

test('framework:verify stays wrapped by the root-state guard over fast plus core', () => {
  // Sentinel-change behavior is proven by the run-with-root-state-guard describe
  // in run-with-root-state-guard.test.ts; this asserts the guarded wrapper text.
  expect(
    script(current, 'framework:verify'),
    'framework:verify body'
  ).toBe(`${guardCommand} bun run --sequential --no-exit-on-error framework:verify:fast framework:verify:core`);
});

});
