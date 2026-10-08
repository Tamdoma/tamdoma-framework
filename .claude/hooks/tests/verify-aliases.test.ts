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

function directTokens(value: string): string[] {
  const tokens: string[] = [];
  for (const segment of value.split('&&').map((part) => part.trim()).filter((part) => part !== '')) {
    const parts = segment.split(/\s+/);
    if (parts[0] === 'bun' && parts[1] === 'run') {
      for (const token of parts.slice(2)) {
        if (token !== '' && !token.startsWith('--')) tokens.push(token);
      }
    }
  }
  return tokens;
}

const heavyLanes: string[] = [
  'test:render-satellite',
  'test:variant-review',
  'test:cf-workers-deploy',
  'test:audit-satellite-network'
];

describe('verify-aliases', () => {

const current = manifestAt('worktree');
const base = manifestAt(akrogonBase);

test('framework:verify:fast is one sequential no-exit-on-error list of exactly the baseline', () => {
  expect(
    script(current, 'framework:verify:fast'),
    'framework:verify:fast body'
  ).toBe(`bun run --sequential --no-exit-on-error ${fastBaseline.join(' ')}`);
});

test('framework:verify closure preserves fast baseline and base framework:verify:core steps', () => {
  const reached = effectiveSteps(current, 'framework:verify');
  const expected = new Set<string>([
    ...effectiveSteps(current, 'framework:verify:fast'),
    ...[...effectiveSteps(base, 'framework:verify:core')].flatMap((name) =>
      isCompositionAlias(script(current, name)) ? [...effectiveSteps(current, name)] : [name]
    )
  ]);
  const missing = setDiff(expected, reached);

  expect(missing, `steps reachable from ${akrogonBase} framework:verify:core missing from framework:verify`).toEqual([]);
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

test('framework:verify:core is five lanes with each script reached exactly once', () => {
  const laneRoots = directTokens(script(current, 'framework:verify:core'));
  expect([...new Set(laneRoots)].sort(), 'core direct members').toEqual([...heavyLanes, 'framework:verify:rest'].sort());

  const counts = new Map<string, string[]>();
  for (const root of laneRoots) {
    for (const name of reachableScriptNames(current.scripts, root)) {
      counts.set(name, [...(counts.get(name) ?? []), root]);
    }
  }
  const duplicated = [...counts.entries()]
    .filter(([, roots]) => roots.length > 1)
    .map(([name, roots]) => `${name} via ${roots.join(', ')}`);
  expect(duplicated, 'scripts reached from two lanes').toEqual([]);

  const union = new Set([...counts.keys(), 'framework:verify:core']);
  const coreClosure = reachableScriptNames(current.scripts, 'framework:verify:core');
  expect([...union].sort(), 'lane union plus core').toEqual([...coreClosure].sort());
});

test('parallel no-exit-on-error run names every failing lane script and exits non-zero', () => {
  const root = fixtureRoot('verify-aliases-parallel-', {
    'par-verify': 'bun run --parallel --no-exit-on-error lane-a lane-b',
    'lane-a': 'bun run --sequential --no-exit-on-error a-ok-before a-bad a-ok-after',
    'lane-b': 'bun run --sequential --no-exit-on-error b-ok-before b-bad b-ok-after',
    'a-ok-before': 'exit 0',
    'a-bad': 'exit 1',
    'a-ok-after': 'exit 0',
    'b-ok-before': 'exit 0',
    'b-bad': 'exit 1',
    'b-ok-after': 'exit 0'
  });

  const result: SpawnSyncReturns<string> = spawnSync('bun', ['run', 'par-verify'], { cwd: root, encoding: 'utf8' });
  const output = result.stdout + result.stderr;

  expect(result.status, 'run with two failing lanes should exit non-zero').not.toBe(0);
  expect(output, 'run output should name a-bad').toContain('a-bad');
  expect(output, 'run output should name b-bad').toContain('b-bad');
  expect(output, 'lane-a should run a-ok-after').toContain('a-ok-after');
  expect(output, 'lane-b should run b-ok-after').toContain('b-ok-after');
});

test('emdash-kit install, unit and e2e stay in one lane in today order', () => {
  const restDirect = directTokens(script(current, 'framework:verify:rest'));
  const kitIndex = restDirect.indexOf('test:emdash-kit');
  const e2eIndex = restDirect.indexOf('test:e2e:emdash-kit');
  expect(kitIndex, 'test:emdash-kit in rest').not.toBe(-1);
  expect(e2eIndex, 'test:e2e:emdash-kit in rest').not.toBe(-1);
  expect(kitIndex < e2eIndex, 'install/unit before e2e').toBe(true);

  const segments = script(current, 'test:emdash-kit').split('&&');
  const installIndex = segments.findIndex((segment) => segment.includes('bun install'));
  const unitIndex = segments.findIndex((segment) => segment.includes('bun test'));
  expect(installIndex, 'install segment present').not.toBe(-1);
  expect(unitIndex > installIndex, 'unit after install').toBe(true);
});

});
