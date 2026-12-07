import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync, type SpawnSyncReturns } from 'child_process';
import { afterAll, expect, test } from 'bun:test';

// verify-aliases.test.ts — staged-runner cases only. The static wiring
// cases this file carried on main are replaced by the cheap wiring check
// (.claude/hooks/scripts/check-verify-wiring.ts, wiring 3a with T2). What
// stays here is what only a run can show: the staged runner's lane
// attribution, failure reporting, and ordering behavior, plus the one
// static fact that framework:verify is wrapped by the root-state guard
// once with cheap before core. verify-scope-gate adds its cases in this
// file (slots/scoped-leaf-review-B.md D11).

const sourceRoot = path.resolve(__dirname, '../../..');
const stageRunner = path.join(sourceRoot, '.claude', 'hooks', 'scripts', 'run-verify-stages.ts');
const spacedHolder = fs.mkdtempSync(path.join(os.tmpdir(), 'spaced checkout '));
fs.symlinkSync(sourceRoot, path.join(spacedHolder, 'checkout'));
const spacedRunner = path.join(spacedHolder, 'checkout', path.relative(sourceRoot, stageRunner));
const guardCommand = 'bun .claude/hooks/scripts/run-with-root-state-guard.ts -- --';
const stagedRunnerInvocation = 'bun .claude/hooks/scripts/run-verify-stages.ts';

const cleanupPaths: string[] = [spacedHolder];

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

test('framework:verify stays wrapped by the root-state guard over the staged runner', () => {
  // Sentinel-change behavior is proven by the run-with-root-state-guard describe
  // in run-with-root-state-guard.test.ts; this asserts the guarded wrapper
  // properties: one guard, the staged runner, cheap before core, no hooks:verify.
  const value = (JSON.parse(fs.readFileSync(path.join(sourceRoot, 'package.json'), 'utf8')) as {
    scripts: Record<string, string>;
  }).scripts['framework:verify'];
  expect(value.split(guardCommand).length - 1, 'framework:verify guard count').toBe(1);
  const rest = value.slice(value.indexOf(guardCommand) + guardCommand.length).trim();
  expect(rest.startsWith(`${stagedRunnerInvocation} -- `), 'framework:verify should invoke the staged runner').toBe(true);
  expect(rest.includes('bun run framework:verify:cheap'), 'framework:verify should invoke cheap').toBe(true);
  expect(rest.includes('bun run framework:verify:core'), 'framework:verify should invoke core').toBe(true);
  expect(rest.indexOf('bun run framework:verify:cheap') < rest.indexOf('bun run framework:verify:core'), 'cheap should be ordered before core').toBe(true);
  expect(value.includes('hooks:verify'), 'framework:verify should not invoke hooks:verify').toBe(false);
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

test('a red cheap stage stops the staged verify run before core starts', () => {
  const root = fixtureRoot('verify-stages-cheap-red-', {
    'cheap': 'bun run --sequential --no-exit-on-error cheap-ok cheap-bad-a cheap-bad-b',
    'core': 'bun run --sequential --no-exit-on-error core-ran',
    'cheap-ok': 'exit 0',
    'cheap-bad-a': 'exit 1',
    'cheap-bad-b': 'exit 1',
    'core-ran': 'bun -e "require(\'fs\').writeFileSync(\'core-ran.txt\',\'x\')"'
  });

  const result: SpawnSyncReturns<string> = spawnSync('bun', [spacedRunner, '--', 'bun', 'run', 'cheap', '--', 'bun', 'run', 'core'], { cwd: root, encoding: 'utf8' });
  expect(spacedRunner, 'runner is reached through a directory path containing a space').toContain(' ');
  const output = result.stdout + result.stderr;

  expect(result.status, 'verify with a red cheap stage should exit non-zero').not.toBe(0);
  expect(output, 'run output should name cheap-bad-a').toContain('cheap-bad-a');
  expect(output, 'run output should name cheap-bad-b').toContain('cheap-bad-b');
  expect(output, 'cheap stage line should report exit code').toMatch(/verify-stage cheap wall_time=\S+s exit_code=1/);
  expect(output, 'core stage line should report not_run').toContain('verify-stage core not_run');
  expect(output, 'output should state core did not run').toContain('core did not run: cheap failed');
  expect(fs.existsSync(path.join(root, 'core-ran.txt')), 'core script should not have run').toBe(false);
});

test('a green cheap stage plus one red core lane runs every core lane and exits non-zero', () => {
  const root = fixtureRoot('verify-stages-core-red-', {
    'cheap': 'bun run --sequential --no-exit-on-error cheap-ok',
    'core': 'bun run --sequential --no-exit-on-error core-a core-bad core-b',
    'cheap-ok': 'exit 0',
    'core-a': 'bun -e "require(\'fs\').writeFileSync(\'core-a.txt\',\'x\')"',
    'core-bad': 'exit 7',
    'core-b': 'bun -e "require(\'fs\').writeFileSync(\'core-b.txt\',\'x\')"'
  });

  const result: SpawnSyncReturns<string> = spawnSync('bun', [spacedRunner, '--', 'bun', 'run', 'cheap', '--', 'bun', 'run', 'core'], { cwd: root, encoding: 'utf8' });
  const output = result.stdout + result.stderr;

  expect(result.status, 'verify with a red core lane should exit non-zero').toBe(7);
  expect(output, 'run output should name core-bad').toContain('core-bad');
  expect(output, 'cheap stage line should report success').toMatch(/verify-stage cheap wall_time=\S+s exit_code=0/);
  expect(output, 'core stage line should report exit code').toMatch(/verify-stage core wall_time=\S+s exit_code=7/);
  expect(fs.existsSync(path.join(root, 'core-a.txt')), 'core lane before the failure should have run').toBe(true);
  expect(fs.existsSync(path.join(root, 'core-b.txt')), 'core lane after the failure should have run').toBe(true);
});

test('a green staged verify run prints a wall time and exit code line per stage', () => {
  const root = fixtureRoot('verify-stages-green-', {
    'cheap': 'bun run --sequential --no-exit-on-error cheap-ok',
    'core': 'bun run --sequential --no-exit-on-error core-ok',
    'cheap-ok': 'exit 0',
    'core-ok': 'exit 0'
  });

  const result: SpawnSyncReturns<string> = spawnSync('bun', [spacedRunner, '--', 'bun', 'run', 'cheap', '--', 'bun', 'run', 'core'], { cwd: root, encoding: 'utf8' });
  const output = result.stdout + result.stderr;

  expect(result.status, 'green staged verify run status').toBe(0);
  expect(output, 'cheap stage line should report wall time and exit code').toMatch(/verify-stage cheap wall_time=\S+s exit_code=0/);
  expect(output, 'core stage line should report wall time and exit code').toMatch(/verify-stage core wall_time=\S+s exit_code=0/);
  expect(output, 'green run should print no not_run lines').not.toContain('not_run');
});

test('the staged verify runner rejects a command line with no stage groups', () => {
  const result: SpawnSyncReturns<string> = spawnSync('bun', [stageRunner], { encoding: 'utf8' });

  expect(result.status, 'no-stages wrapper status').toBe(1);
  expect(result.stderr, 'no-stages usage error').toContain('Usage: run-verify-stages.ts -- <command> [args...]');
});

test('the staged runner sets the K1 refusal surface for its lanes', () => {
  // scoped-collapse K1: custom runners never load the test preload, so the
  // verify runner puts the k1-stubs directory first on PATH and sets the
  // refusal flag itself. bun run then prepends the lane's own
  // node_modules/.bin, so what is provable here is that a tool absent from
  // that bin resolves to the stub — the in-process refusal flag covers the
  // launcher spellings regardless of PATH order.
  const root = fixtureRoot('verify-stages-k1-', {
    'cheap': 'bun run --sequential --no-exit-on-error probe',
    'probe': 'sh -c "echo flag=$TAMDOMA_REFUSE_BUILD_BOOT_BROWSER resolved=$(which astro)"',
  });

  const result: SpawnSyncReturns<string> = spawnSync('bun', [stageRunner, '--', 'bun', 'run', 'cheap'], {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, PATH: `${path.join(sourceRoot, 'node_modules', '.bin')}:${process.env.PATH}` },
  });
  const output = result.stdout + result.stderr;
  expect(result.status, output).toBe(0);
  expect(output, 'K1 flag is set for lanes').toContain('flag=1');
  const resolved = output.match(/resolved=(\S+)/);
  expect(resolved !== null && resolved[1].endsWith(path.join('.claude', 'hooks', 'k1-stubs', 'astro')), 'astro resolves to the k1 stub inside a lane').toBe(true);
});

// ---------------------------------------------------------------------------
// verify-scope-gate cases (the verify-scope-gate leaf, brief criteria 2-7).
// Wrong outcome each case catches, named per test: a gate that clean-skips a
// lane it must not skip, a lane skipped in fact, a missing or wrong record
// line, or a gate error reaching verify's exit. Each case builds the
// smallest scratch tree that shows it: two lanes of one trivial test each,
// one helper file outside both lanes, imported, spawned or read.
// ---------------------------------------------------------------------------

type ScratchRun = {
  status: number | null;
  stdout: string;
  stderr: string;
  output: string;
};

function scratchGit(root: string, args: string[]): void {
  const result = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8' });
  if (result.status !== 0) throw new Error(`git ${args.join(' ')} failed: ${result.stderr}`);
}

function writeScratch(root: string, rel: string, content: string): void {
  const target = path.join(root, rel);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content, 'utf8');
}

// The canonical two-lane tree: alpha's test imports, spawns and reads files
// outside both lane folders; beta is self-contained. run-fixtures.ts is the
// spawned script (criterion 3's spawned-script edge); fixture.yaml is read
// by literal path (the file-read edge); helper.ts is the import edge.
function buildCanonicalScratch(root: string): void {
  fs.mkdirSync(root, { recursive: true });
  scratchGit(root, ['init', '-q', '-b', 'main']);
  scratchGit(root, ['config', 'user.email', 'scratch@test']);
  scratchGit(root, ['config', 'user.name', 'scratch']);
  writeScratch(root, 'package.json', JSON.stringify({
    scripts: {
      'framework:verify:cheap': 'exit 0',
      'framework:verify:core': 'bun run --parallel --no-exit-on-error test:lane-alpha test:lane-beta',
      'test:lane-alpha': 'bun test --timeout=10000 ./.claude/skills/alpha/test/',
      'test:lane-beta': 'bun test --timeout=10000 ./.claude/skills/beta/test/'
    }
  }));
  writeScratch(root, '.claude/skills/alpha/test/alpha.test.ts', [
    "import { test, expect } from 'bun:test';",
    "import { spawnSync } from 'node:child_process';",
    "import { helper } from '../../shared-lib/helper';",
    "import { fixtureText } from '../../shared-lib/fixture-reader';",
    "test('alpha case', () => {",
    '  expect(helper()).toBe(1);',
    '  expect(fixtureText().length).toBeGreaterThan(0);',
    "  expect(spawnSync(process.execPath, ['.claude/skills/shared-lib/run-fixtures.ts']).status).toBe(0);",
    '});'
  ].join('\n'));
  writeScratch(root, '.claude/skills/shared-lib/run-fixtures.ts', [
    "const value = 1;",
    'export {};',
    'console.log(value);'
  ].join('\n'));
  writeScratch(root, '.claude/skills/shared-lib/helper.ts', 'export function helper(): number { return 1; }');
  writeScratch(root, '.claude/skills/shared-lib/fixture-reader.ts', [
    "import { readFileSync } from 'fs';",
    "import { join } from 'path';",
    'export function fixtureText(): string {',
    "  return readFileSync(join(__dirname, 'fixture.yaml'), 'utf8');",
    '}'
  ].join('\n'));
  writeScratch(root, '.claude/skills/shared-lib/fixture.yaml', 'fixture: true');
  writeScratch(root, '.claude/skills/beta/test/beta.test.ts', [
    "import { test, expect } from 'bun:test';",
    "test('beta case', () => { expect(2).toBe(2); });"
  ].join('\n'));
  scratchGit(root, ['add', '-A']);
  scratchGit(root, ['commit', '-qm', 'base']);
}

function cloneScratch(template: string, prefix: string): string {
  const copy = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  cleanupPaths.push(copy);
  spawnSync('cp', ['-r', `${template}/.`, copy], { encoding: 'utf8' });
  return copy;
}

function commitScratch(root: string, message: string): void {
  scratchGit(root, ['add', '-A']);
  scratchGit(root, ['commit', '-qm', message]);
}

function runStagedScratch(root: string, env: Record<string, string | undefined>): ScratchRun {
  const cleanEnv: Record<string, string> = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (value !== undefined) cleanEnv[key] = value;
  }
  for (const [key, value] of Object.entries(env)) {
    if (value === undefined) delete cleanEnv[key];
    else cleanEnv[key] = value;
  }
  const result = spawnSync('bun', [
    stageRunner, '--', 'bun', 'run', 'framework:verify:cheap', '--', 'bun', 'run', 'framework:verify:core'
  ], { cwd: root, encoding: 'utf8', env: cleanEnv });
  const stdout = result.stdout ?? '';
  const stderr = result.stderr ?? '';
  return { status: result.status, stdout, stderr, output: `${stdout}\n${stderr}` };
}

const scopeTemplate = fs.mkdtempSync(path.join(os.tmpdir(), 'verify-scope-template-'));
cleanupPaths.push(scopeTemplate);
buildCanonicalScratch(scopeTemplate);

test('scope gate prints run all with base-unset when AKROGON_BASE is unset and skips nothing', () => {
  // wrong outcome: a scratch run with no base that clean-skips a lane
  const root = cloneScratch(scopeTemplate, 'verify-scope-unset-');
  const result = runStagedScratch(root, { AKROGON_BASE: undefined });
  expect(result.output, 'run-all line with its reason').toContain('verify-scope: run all: base-unset');
  expect(result.output, 'no lane may be listed as would-skip').not.toContain('verify-scope: would-skip test:lane-');
  expect(result.output, 'both lanes still execute').toContain('test:lane-alpha');
  expect(result.output, 'record line holds the reason').toMatch(/verify-scope: record .*reason=base-unset/);
});

test('scope gate prints run all with base-empty when AKROGON_BASE is empty', () => {
  // wrong outcome: an empty base treated as a diffable commit
  const root = cloneScratch(scopeTemplate, 'verify-scope-empty-');
  const result = runStagedScratch(root, { AKROGON_BASE: '' });
  expect(result.output).toContain('verify-scope: run all: base-empty');
  expect(result.output).not.toContain('verify-scope: would-skip test:lane-');
});

test('scope gate prints run all with diff-failed when the base does not resolve', () => {
  // wrong outcome: an unresolvable base read as an empty diff, skipping every lane
  const root = cloneScratch(scopeTemplate, 'verify-scope-diff-failed-');
  const result = runStagedScratch(root, { AKROGON_BASE: 'deadbeefdeadbeefdeadbeefdeadbeefdeadbeef' });
  expect(result.output).toContain('verify-scope: run all: diff-failed');
  expect(result.output).not.toContain('verify-scope: would-skip test:lane-');
});

test('scope gate prints run all with base-equals-head on the akrogon base-compare pass', () => {
  // wrong outcome: akrogon's base-compare pass (HEAD equals AKROGON_BASE,
  // akrogon/src/verify.ts) skipping lanes and falsely clearing the leaf
  const root = cloneScratch(scopeTemplate, 'verify-scope-equals-');
  const head = spawnSync('git', ['-C', root, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).stdout.trim();
  const result = runStagedScratch(root, { AKROGON_BASE: head });
  expect(result.output).toContain('verify-scope: run all: base-equals-head');
  expect(result.output).not.toContain('verify-scope: would-skip test:lane-');
});

test('scope gate prints run all with diff-empty when the diff is empty', () => {
  // wrong outcome: an empty diff (base ahead of HEAD) read as license to skip
  const root = cloneScratch(scopeTemplate, 'verify-scope-diff-empty-');
  writeScratch(root, '.claude/skills/shared-lib/extra.ts', 'export {};');
  commitScratch(root, 'ahead');
  const base = spawnSync('git', ['-C', root, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).stdout.trim();
  scratchGit(root, ['reset', '-q', '--hard', 'HEAD~1']);
  const result = runStagedScratch(root, { AKROGON_BASE: base });
  expect(result.output).toContain('verify-scope: run all: diff-empty');
  expect(result.output).not.toContain('verify-scope: would-skip test:lane-');
});

test('scope gate prints run all on one changed path under each covered root', () => {
  // wrong outcome: a change under a shared root letting any lane skip
  const cases: Array<{ path: string; content: string }> = [
    { path: '.claude/hooks/touched.ts', content: 'export {};' },
    { path: '.claude/skills/_shared/touched.ts', content: 'export {};' },
    { path: '.claude/workflow/touched.ts', content: 'export {};' },
    { path: 'package.json', content: '' },
    { path: 'bun.lock', content: 'touched' }
  ];
  for (const change of cases) {
    const root = cloneScratch(scopeTemplate, `verify-scope-covered-${change.path.replace(/[^\w]/g, '-')}-`);
    if (change.path === 'package.json') {
      const manifest = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')) as { scripts: Record<string, string> };
      manifest.scripts['scratch-extra'] = 'exit 0';
      writeScratch(root, 'package.json', JSON.stringify(manifest));
    } else {
      writeScratch(root, change.path, change.content);
    }
    commitScratch(root, 'touch covered root');
    const base = spawnSync('git', ['-C', root, 'rev-parse', 'HEAD~1'], { encoding: 'utf8' }).stdout.trim();
    const result = runStagedScratch(root, { AKROGON_BASE: base });
    expect(result.output, `run all reason for ${change.path}`).toContain('verify-scope: run all: covered-root');
    expect(result.output, `no would-skip lane for ${change.path}`).not.toContain('verify-scope: would-skip test:lane-');
  }
});

test('a change reached only by an import keeps the importing lane out of would-skip', () => {
  // wrong outcome: an import-only edge invisible to the gate, so a lane
  // whose test behavior depends on the changed file would skip
  const root = cloneScratch(scopeTemplate, 'verify-scope-import-');
  writeScratch(root, '.claude/skills/shared-lib/helper.ts', 'export function helper(): number { return 1; } // touched');
  commitScratch(root, 'touch helper');
  const base = spawnSync('git', ['-C', root, 'rev-parse', 'HEAD~1'], { encoding: 'utf8' }).stdout.trim();
  const result = runStagedScratch(root, { AKROGON_BASE: base });
  expect(result.output, 'alpha runs (it imports the changed file)').not.toContain('verify-scope: would-skip test:lane-alpha');
  expect(result.output, 'beta is the only would-skip lane').toContain('verify-scope: would-skip test:lane-beta');
  expect(result.output, 'beta is the only would-skip lane listed').not.toContain('verify-scope: would-skip test:lane-alpha');
});

test('a change reached only by a spawned-script path keeps the spawning lane out of would-skip', () => {
  // wrong outcome: spawned scripts invisible to the gate (the 184-file
  // cross-skill spawn problem the guardrail names)
  const root = cloneScratch(scopeTemplate, 'verify-scope-spawn-');
  writeScratch(root, '.claude/skills/shared-lib/run-fixtures.ts', 'export {}; // touched');
  commitScratch(root, 'touch spawned script');
  const base = spawnSync('git', ['-C', root, 'rev-parse', 'HEAD~1'], { encoding: 'utf8' }).stdout.trim();
  const result = runStagedScratch(root, { AKROGON_BASE: base });
  expect(result.output, 'alpha runs (its test spawns the changed script)').not.toContain('verify-scope: would-skip test:lane-alpha');
  expect(result.output, 'beta is would-skip').toContain('verify-scope: would-skip test:lane-beta');
});

test('a change reached only by a file-path read keeps the reading lane out of would-skip', () => {
  // wrong outcome: literal file-path reads invisible to the gate
  const root = cloneScratch(scopeTemplate, 'verify-scope-read-');
  writeScratch(root, '.claude/skills/shared-lib/fixture.yaml', 'fixture: changed');
  commitScratch(root, 'touch fixture');
  const base = spawnSync('git', ['-C', root, 'rev-parse', 'HEAD~1'], { encoding: 'utf8' }).stdout.trim();
  const result = runStagedScratch(root, { AKROGON_BASE: base });
  expect(result.output, 'alpha runs (its test reads the changed fixture)').not.toContain('verify-scope: would-skip test:lane-alpha');
  expect(result.output, 'beta is would-skip').toContain('verify-scope: would-skip test:lane-beta');
});

test('a deleted dependency is found by comparing both trees and never clean-skipped', () => {
  // wrong outcome: the deleted file absent from the HEAD graph, so nothing
  // reaches it and the lane skips exactly when its dependency vanished
  const root = cloneScratch(scopeTemplate, 'verify-scope-delete-');
  scratchGit(root, ['rm', '-q', '.claude/skills/shared-lib/helper.ts']);
  writeScratch(root, '.claude/skills/alpha/test/alpha.test.ts', [
    "import { test, expect } from 'bun:test';",
    "test('alpha case', () => { expect(1).toBe(1); });"
  ].join('\n'));
  commitScratch(root, 'delete helper');
  const base = spawnSync('git', ['-C', root, 'rev-parse', 'HEAD~1'], { encoding: 'utf8' }).stdout.trim();
  const result = runStagedScratch(root, { AKROGON_BASE: base });
  expect(result.output, 'alpha runs (the deleted file was in its base-tree set)').not.toContain('verify-scope: would-skip test:lane-alpha');
  expect(result.output, 'beta is would-skip').toContain('verify-scope: would-skip test:lane-beta');
});

test('a renamed dependency is found on both sides of the rename', () => {
  // wrong outcome: the rename visible only under its new path, so the lane
  // set built from the old tree never matches and the lane skips
  const root = cloneScratch(scopeTemplate, 'verify-scope-rename-');
  scratchGit(root, ['mv', '.claude/skills/shared-lib/helper.ts', '.claude/skills/shared-lib/helper-renamed.ts']);
  writeScratch(root, '.claude/skills/alpha/test/alpha.test.ts', [
    "import { test, expect } from 'bun:test';",
    "import { helper } from '../../shared-lib/helper-renamed';",
    "test('alpha case', () => { expect(helper()).toBe(1); });"
  ].join('\n'));
  commitScratch(root, 'rename helper');
  const base = spawnSync('git', ['-C', root, 'rev-parse', 'HEAD~1'], { encoding: 'utf8' }).stdout.trim();
  const result = runStagedScratch(root, { AKROGON_BASE: base });
  expect(result.output, 'alpha runs (the rename touches its dependency on both sides)').not.toContain('verify-scope: would-skip test:lane-alpha');
  expect(result.output, 'beta is would-skip').toContain('verify-scope: would-skip test:lane-beta');
});

test('a changed path inside a lane with unresolved scan edges prints run all with reason unresolved', () => {
  // wrong outcome: a clean skip printed where the gate cannot resolve the
  // scan (the brief's explicit `unresolved` plant)
  const root = cloneScratch(scopeTemplate, 'verify-scope-unresolved-');
  writeScratch(root, '.claude/skills/beta/test/beta.test.ts', [
    "import { test, expect } from 'bun:test';",
    "test('beta case', async () => {",
    '  const mod = await import(process.argv[1] ?? "node:fs");',
    '  expect(typeof mod).toBe("object");',
    '});'
  ].join('\n'));
  writeScratch(root, '.claude/skills/beta/data.json', '{"touched": true}');
  commitScratch(root, 'unresolved scan plus beta change');
  const base = spawnSync('git', ['-C', root, 'rev-parse', 'HEAD~1'], { encoding: 'utf8' }).stdout.trim();
  const result = runStagedScratch(root, { AKROGON_BASE: base });
  expect(result.output, 'run all with reason unresolved').toContain('verify-scope: run all: unresolved');
  expect(result.output, 'no lane may clean-skip').not.toContain('verify-scope: would-skip test:lane-');
});

test('the gate skips nothing: the lanes core runs are the same with the gate as without it', () => {
  // wrong outcome: the log-only gate altering which lanes execute (criterion 4)
  const root = cloneScratch(scopeTemplate, 'verify-scope-noskip-');
  writeScratch(root, '.claude/skills/alpha/data.json', '{"touched": true}');
  commitScratch(root, 'touch alpha area');
  const base = spawnSync('git', ['-C', root, 'rev-parse', 'HEAD~1'], { encoding: 'utf8' }).stdout.trim();

  const withGate = runStagedScratch(root, { AKROGON_BASE: base });
  expect(withGate.output, 'beta is the would-skip lane on this diff').toContain('verify-scope: would-skip test:lane-beta');

  // without the gate: the same core runner invoked directly
  const plain = spawnSync('bun', ['run', 'framework:verify:core'], { cwd: root, encoding: 'utf8' });
  const plainOutput = `${plain.stdout}\n${plain.stderr}`;

  for (const lane of ['test:lane-alpha', 'test:lane-beta']) {
    expect(withGate.output, `${lane} executes under the gate`).toMatch(new RegExp(`${lane.replace(/:/g, '\\s*:\\s*')}\\s*\\|`));
    expect(plainOutput, `${lane} executes without the gate`).toContain(`${lane}`);
    expect(withGate.output, `${lane} ran its tests under the gate`).toContain('Ran 1 test');
  }
  expect(withGate.status, 'the gated run stays green when the lanes are green').toBe(0);
  expect(plain.status, 'the ungated run is green too').toBe(0);
});

test('a planted failing test in a lane the diff does not reach prints wrong_skip true with its exit', () => {
  // wrong outcome: the measurement that guards the whole feature missing a
  // real wrong skip, or misreading a lane failure (criterion 5)
  const root = cloneScratch(scopeTemplate, 'verify-scope-wrongskip-');
  writeScratch(root, '.claude/skills/beta/test/beta.test.ts', [
    "import { test, expect } from 'bun:test';",
    "test('beta case', () => { expect(2).toBe(99); });"
  ].join('\n'));
  commitScratch(root, 'beta starts failing on its own');
  writeScratch(root, '.claude/skills/alpha/data.json', '{"touched": true}');
  commitScratch(root, 'alpha-only change');
  const base = spawnSync('git', ['-C', root, 'rev-parse', 'HEAD~1'], { encoding: 'utf8' }).stdout.trim();
  const result = runStagedScratch(root, { AKROGON_BASE: base });
  expect(result.status, 'verify exits non-zero (the failure is real)').not.toBe(0);
  expect(result.output, 'beta is the would-skip lane').toContain('verify-scope: would-skip test:lane-beta');
  expect(result.output, 'the record marks the wrong skip').toMatch(/verify-scope: record .*wrong_skip=true/);
  expect(result.output, 'the record holds beta’s non-zero exit').toMatch(/lane_exits=\[test:lane-beta:[1-9]/);
  expect(result.output, 'the record is one line with base, head, reason and unplaced').toMatch(
    /verify-scope: record base=[0-9a-f]{40} head=[0-9a-f]{40} reason=none would_skip=\[test:lane-beta\] lane_exits=\[[^\]]*\] unplaced=\[[^\]]*\]/
  );
  expect(result.output, 'the failure attribution is possible').toMatch(/attributable=true/);
  expect(result.output, 'the scanner lines akrogon reads are unchanged').toMatch(/\(fail\) beta case/);
});

test('a clean run prints wrong_skip false', () => {
  // wrong outcome: clean lands misrecorded as wrong skips, corrupting the 50-land count
  const root = cloneScratch(scopeTemplate, 'verify-scope-cleanrecord-');
  writeScratch(root, '.claude/skills/alpha/data.json', '{"touched": true}');
  commitScratch(root, 'touch alpha area');
  const base = spawnSync('git', ['-C', root, 'rev-parse', 'HEAD~1'], { encoding: 'utf8' }).stdout.trim();
  const result = runStagedScratch(root, { AKROGON_BASE: base });
  expect(result.status).toBe(0);
  expect(result.output).toMatch(/verify-scope: record .*wrong_skip=false/);
  expect(result.output).toMatch(/lane_exits=\[test:lane-beta:0\]/);
  expect(result.output).toMatch(/attributable=true/);
});

test('attribution works under TAMDOMA_VERIFY_JOBS with a failure only in a lane that was not would-skip', () => {
  // wrong outcome: a failure in the lane that ran misattributed or the land
  // wrongly counted as a wrong skip; and the whole mechanic unreadable when
  // the jobs lane expansion is on (criterion 5's both-modes requirement)
  const root = cloneScratch(scopeTemplate, 'verify-scope-jobs-');
  writeScratch(root, '.claude/skills/alpha/data.json', '{"touched": true}');
  writeScratch(root, '.claude/skills/alpha/test/alpha.test.ts', [
    "import { test, expect } from 'bun:test';",
    "test('alpha case', () => { expect(1).toBe(2); });"
  ].join('\n'));
  commitScratch(root, 'alpha change plus failing alpha test');
  const base = spawnSync('git', ['-C', root, 'rev-parse', 'HEAD~1'], { encoding: 'utf8' }).stdout.trim();
  const result = runStagedScratch(root, { AKROGON_BASE: base, TAMDOMA_VERIFY_JOBS: '2' });
  expect(result.status, 'verify exits non-zero').not.toBe(0);
  expect(result.output, 'beta is the would-skip lane').toContain('verify-scope: would-skip test:lane-beta');
  expect(result.output, 'alpha failed but was not would-skip: no wrong skip').toMatch(/wrong_skip=false/);
  expect(result.output, 'the failure is attributable under the jobs expansion').toMatch(/attributable=true/);
  expect(result.output, 'beta’s exit records as a pass').toMatch(/lane_exits=\[test:lane-beta:0\]/);
  expect(result.output, 'the akrogon failure-scanner lines stay unchanged in jobs mode').toMatch(/\(fail\) alpha case/);
});

test('attribution works without TAMDOMA_VERIFY_JOBS for a failing title and an exit-only failure', () => {
  // wrong outcome: attribution depending on the jobs expansion, which lands
  // never set — the brief requires both modes (criterion 5)
  const root = cloneScratch(scopeTemplate, 'verify-scope-nojobs-');
  writeScratch(root, '.claude/skills/beta/test/beta.test.ts', [
    "import { test, expect } from 'bun:test';",
    "test('beta case', () => { expect(2).toBe(99); });"
  ].join('\n'));
  commitScratch(root, 'beta starts failing on its own');
  writeScratch(root, '.claude/skills/alpha/data.json', '{"touched": true}');
  commitScratch(root, 'alpha-only change');
  const base = spawnSync('git', ['-C', root, 'rev-parse', 'HEAD~1'], { encoding: 'utf8' }).stdout.trim();
  const env: Record<string, string | undefined> = { AKROGON_BASE: base, TAMDOMA_VERIFY_JOBS: undefined };
  const result = runStagedScratch(root, env);
  expect(result.status).not.toBe(0);
  expect(result.output).toMatch(/wrong_skip=true/);
  expect(result.output).toMatch(/attributable=true/);
  expect(result.output).toMatch(/lane_exits=\[test:lane-beta:[1-9]/);
});

test('a core failure with no lane evidence prints attributable false', () => {
  // wrong outcome: a land whose lanes cannot be attributed counting toward
  // the 50 either way — the brief requires it not to count (criterion 5)
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'verify-scope-unattributable-'));
  cleanupPaths.push(root);
  scratchGit(root, ['init', '-q', '-b', 'main']);
  scratchGit(root, ['config', 'user.email', 'scratch@test']);
  scratchGit(root, ['config', 'user.name', 'scratch']);
  writeScratch(root, 'package.json', JSON.stringify({
    scripts: {
      'framework:verify:cheap': 'exit 0',
      'framework:verify:core': 'bun run --parallel --no-exit-on-error test:lane-alpha mystery',
      'test:lane-alpha': 'bun test --timeout=10000 ./alpha-test/',
      'mystery': 'sh -c "echo nothing-with-a-failure-shape; exit 3"'
    }
  }));
  writeScratch(root, 'alpha-test/alpha.test.ts', "import { test, expect } from 'bun:test';\ntest('alpha case', () => { expect(1).toBe(1); });");
  scratchGit(root, ['add', '-A']);
  scratchGit(root, ['commit', '-qm', 'base']);
  writeScratch(root, 'alpha-test/data.json', '{"touched": true}');
  scratchGit(root, ['add', '-A']);
  scratchGit(root, ['commit', '-qm', 'touch']);
  const base = spawnSync('git', ['-C', root, 'rev-parse', 'HEAD~1'], { encoding: 'utf8' }).stdout.trim();
  const result = runStagedScratch(root, { AKROGON_BASE: base });
  expect(result.status, 'the mystery member fails so verify is red').not.toBe(0);
  expect(result.output, 'a member outside every lane unit leaves the land unattributable').toMatch(/attributable=false/);
});

test('a gate error prints run all with the error and verify goes on unchanged', () => {
  // wrong outcome: a gate bug changing verify's exit or swallowing the run
  // (criterion 6) — the plant drives the debug seam that simulates an
  // unexpected throw inside the gate
  const root = cloneScratch(scopeTemplate, 'verify-scope-gateerror-');
  writeScratch(root, '.claude/skills/alpha/data.json', '{"touched": true}');
  commitScratch(root, 'touch alpha area');
  const base = spawnSync('git', ['-C', root, 'rev-parse', 'HEAD~1'], { encoding: 'utf8' }).stdout.trim();
  const result = runStagedScratch(root, { AKROGON_BASE: base, TAMDOMA_SCOPE_GATE_DEBUG_THROW: '1' });
  expect(result.output, 'run all with the error').toMatch(/verify-scope: run all: error/);
  expect(result.output, 'the error message is printed').toContain('scope gate debug throw');
  expect(result.output, 'the stack reaches stderr').toMatch(/verify-scope: error stack: Error/);
  expect(result.output, 'no lane is listed as would-skip').not.toContain('verify-scope: would-skip test:lane-');
  expect(result.status, 'verify itself is unaffected: green lanes, exit 0').toBe(0);
  expect(result.output, 'core still ran').toMatch(/verify-stage framework:verify:core wall_time=\S+s exit_code=0/);
});
