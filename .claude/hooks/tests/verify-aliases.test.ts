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
