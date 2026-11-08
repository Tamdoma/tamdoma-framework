/**
 * UNIT TESTS — repo-paths.ts detectRepoRoot()
 *
 * Each case spawns a real child process (bun -e) so CLAUDE_PROJECT_DIR and
 * cwd are true process state, not in-process env mutation. The rule under
 * test: refuse only when CLAUDE_PROJECT_DIR AND cwd resolve to different
 * git checkouts; every other combination keeps the env-wins fallback chain.
 */

import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { expect, test } from 'bun:test';

const MODULE_PATH = path.join(__dirname, '../../skills/_shared/libraries/repo-paths/index.ts');
const CHECKOUT_ROOT = path.resolve(__dirname, '../../..');

const CODE =
  'import { detectRepoRoot } from ' + JSON.stringify(MODULE_PATH) + ';\n' +
  'try {\n' +
  '  console.log(detectRepoRoot());\n' +
  '} catch (e) {\n' +
  '  console.error("error: " + (e as Error).message);\n' +
  '  process.exit(3);\n' +
  '}\n';

const CODE_OVERRIDE =
  'import { detectRepoRoot, setRepoRootOverride } from ' + JSON.stringify(MODULE_PATH) + ';\n' +
  'try {\n' +
  '  setRepoRootOverride(process.env.TEST_OVERRIDE_ROOT!);\n' +
  '  console.log(detectRepoRoot());\n' +
  '} catch (e) {\n' +
  '  console.error("error: " + (e as Error).message);\n' +
  '  process.exit(3);\n' +
  '}\n';

// In-process env-change scenario for the env-keyed cache (brief criteria 1-3):
// one process warms the cache under env A, then rewrites/deletes/restores
// CLAUDE_PROJECT_DIR and re-reads repoRoot()/claudeDir() without a cache
// reset. Prints every observed read so the test can assert each line.
const CODE_ENV_KEYED =
  'import { detectRepoRoot, claudeDir, repoRoot, setRepoRootOverride, resetRepoRootCache } from ' + JSON.stringify(MODULE_PATH) + ';\n' +
  'const A = process.env.SCENARIO_A;\n' +
  'const B = process.env.SCENARIO_B;\n' +
  'const C = process.env.SCENARIO_C;\n' +
  'const O = process.env.SCENARIO_O;\n' +
  'try {\n' +
  '  if (A !== undefined) process.env.CLAUDE_PROJECT_DIR = A;\n' +
  '  else delete process.env.CLAUDE_PROJECT_DIR;\n' +
  '  console.log("warm=" + repoRoot());\n' +
  '  if (B === undefined) delete process.env.CLAUDE_PROJECT_DIR;\n' +
  '  else process.env.CLAUDE_PROJECT_DIR = B;\n' +
  '  try { console.log("afterB=" + repoRoot()); }\n' +
  '  catch (e) { console.log("afterB=error:" + (e as Error).message); }\n' +
  '  if (O !== undefined) {\n' +
  '    setRepoRootOverride(O);\n' +
  '    process.env.CLAUDE_PROJECT_DIR = A ?? C ?? O;\n' +
  '    console.log("afterOverrideEnv=" + repoRoot());\n' +
  '    console.log("overrideClaudeDir=" + claudeDir());\n' +
  '    if (B !== undefined) process.env.CLAUDE_PROJECT_DIR = B;\n' +
  '    else delete process.env.CLAUDE_PROJECT_DIR;\n' +
  '    console.log("afterEnvBack=" + repoRoot());\n' +
  '    console.log("claudeDirAfterBack=" + claudeDir());\n' +
  '    resetRepoRootCache();\n' +
  '    try { console.log("afterReset=" + repoRoot()); }\n' +
  '    catch (e) { console.log("afterReset=error:" + (e as Error).message); }\n' +
  '    process.exit(0);\n' +
  '  }\n' +
  '  if (C === undefined) delete process.env.CLAUDE_PROJECT_DIR;\n' +
  '  else process.env.CLAUDE_PROJECT_DIR = C;\n' +
  '  console.log("claudeDir=" + claudeDir());\n' +
  '  console.log("afterC=" + repoRoot());\n' +
  '} catch (e) {\n' +
  '  console.error("error: " + (e as Error).message);\n' +
  '  process.exit(3);\n' +
  '}\n';

interface DetectResult { status: number; stdout: string; stderr: string }

// projectDir undefined = the env name is absent from the child's env.
function runDetect(cwd: string, projectDir: string | undefined): DetectResult {
  const env = { ...process.env } as Record<string, string>;
  if (projectDir === undefined) {
    delete env.CLAUDE_PROJECT_DIR;
  } else {
    env.CLAUDE_PROJECT_DIR = projectDir;
  }
  const r = spawnSync(process.execPath, ['-e', CODE], {
    cwd,
    encoding: 'utf8',
    env
  });
  if (r.error) throw r.error;
  return { status: r.status ?? -1, stdout: r.stdout.trim(), stderr: r.stderr.trim() };
}

function gitInit(dir: string): string {
  const r = fs.mkdtempSync(path.join(os.tmpdir(), dir));
  const init = spawnSync('git', ['init', r], { encoding: 'utf8' });
  if (init.status !== 0) throw new Error('git init failed: ' + init.stderr);
  return r;
}

// Real git toplevel of a directory, or null when it is not inside a checkout.
function gitToplevel(dir: string): string | null {
  const r = spawnSync('git', ['rev-parse', '--show-toplevel'], { cwd: dir, encoding: 'utf8' });
  if (r.status !== 0) return null;
  return fs.realpathSync(r.stdout.trim());
}

test('env naming a different git checkout is refused, naming both paths', () => {
  const foreign = gitInit('repo-paths-foreign-');
  try {
    const r = runDetect(CHECKOUT_ROOT, foreign);
    expect(r.status, 'must refuse, stdout: ' + r.stdout).toBe(3);
    expect(r.stderr.includes(foreign), 'message must name the env dir: ' + r.stderr).toBe(true);
    const cwdTop = gitToplevel(CHECKOUT_ROOT);
    expect(cwdTop !== null && r.stderr.includes(cwdTop!), 'message must name the cwd toplevel: ' + r.stderr).toBe(true);
  } finally {
    fs.rmSync(foreign, { recursive: true, force: true });
  }
});

test('two foreign git roots: env root vs cwd root is refused', () => {
  const envRoot = gitInit('repo-paths-env-');
  const cwdRoot = gitInit('repo-paths-cwd-');
  try {
    const r = runDetect(cwdRoot, envRoot);
    expect(r.status, 'must refuse, stdout: ' + r.stdout).toBe(3);
    expect(r.stderr.includes(envRoot), 'message must name the env dir: ' + r.stderr).toBe(true);
    const cwdTop = gitToplevel(cwdRoot);
    expect(cwdTop !== null && r.stderr.includes(cwdTop!), 'message must name the cwd toplevel: ' + r.stderr).toBe(true);
  } finally {
    fs.rmSync(envRoot, { recursive: true, force: true });
    fs.rmSync(cwdRoot, { recursive: true, force: true });
  }
});

test('env equal to the cwd toplevel returns it', () => {
  const r = runDetect(CHECKOUT_ROOT, CHECKOUT_ROOT);
  expect(r.status, 'stderr: ' + r.stderr).toBe(0);
  expect(r.stdout).toBe(CHECKOUT_ROOT);
});

test('env unset inside the checkout returns the checkout root', () => {
  const r = runDetect(CHECKOUT_ROOT, undefined);
  expect(r.status, 'stderr: ' + r.stderr).toBe(0);
  expect(r.stdout).toBe(CHECKOUT_ROOT);
});

test('env naming a non-git dir returns it verbatim', () => {
  const plain = fs.mkdtempSync(path.join(os.tmpdir(), 'repo-paths-plain-'));
  try {
    const r = runDetect(CHECKOUT_ROOT, plain);
    expect(r.status, 'stderr: ' + r.stderr).toBe(0);
    expect(r.stdout).toBe(plain);
  } finally {
    fs.rmSync(plain, { recursive: true, force: true });
  }
});

test('env naming a subdirectory of the cwd checkout is accepted', () => {
  const subdir = path.join(CHECKOUT_ROOT, '.claude', 'hooks');
  const r = runDetect(CHECKOUT_ROOT, subdir);
  expect(r.status, 'stderr: ' + r.stderr).toBe(0);
  expect(r.stdout).toBe(subdir);
});

function runScenario(
  cwd: string,
  scenario: { a?: string; b?: string; c?: string; o?: string }
): DetectResult {
  const env = { ...process.env } as Record<string, string>;
  if (scenario.a !== undefined) env.SCENARIO_A = scenario.a;
  if (scenario.b !== undefined) env.SCENARIO_B = scenario.b;
  if (scenario.c !== undefined) env.SCENARIO_C = scenario.c;
  if (scenario.o !== undefined) env.SCENARIO_O = scenario.o;
  const r = spawnSync(process.execPath, ['-e', CODE_ENV_KEYED], {
    cwd,
    encoding: 'utf8',
    env
  });
  if (r.error) throw r.error;
  return { status: r.status ?? -1, stdout: r.stdout, stderr: r.stderr.trim() };
}

function scenarioLine(stdout: string, key: string): string | undefined {
  const prefix = key + '=';
  return stdout.split('\n').map((l) => l.trim()).find((l) => l.startsWith(prefix))?.slice(prefix.length);
}

test('cached root follows an env restore, a delete and a subdirectory env', () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'repo-paths-scenario-'));
  try {
    // warm under temp root, restore the checkout subdir env, then delete it:
    // each re-read resolves the current value, and claudeDir joins .claude
    // under the restored root as the first read after the restore.
    const subdir = path.join(CHECKOUT_ROOT, '.claude', 'hooks');
    const r = runScenario(CHECKOUT_ROOT, { a: temp, b: subdir });
    expect(r.status, 'stderr: ' + r.stderr).toBe(0);
    expect(scenarioLine(r.stdout, 'warm')).toBe(temp);
    expect(scenarioLine(r.stdout, 'afterB')).toBe(subdir);
    expect(scenarioLine(r.stdout, 'claudeDir')).toBe(path.join(CHECKOUT_ROOT, '.claude'));
    expect(scenarioLine(r.stdout, 'afterC')).toBe(CHECKOUT_ROOT);
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
});

test('a bound override wins across env changes until resetRepoRootCache', () => {
  const a = fs.mkdtempSync(path.join(os.tmpdir(), 'repo-paths-a-'));
  const b = fs.mkdtempSync(path.join(os.tmpdir(), 'repo-paths-b-'));
  const o = gitInit('repo-paths-override-');
  try {
    // env changes a -> b before the bind and a -> b while it is bound: the
    // override keeps answering repoRoot and claudeDir until the reset, which
    // resolves the current env.
    const r = runScenario(CHECKOUT_ROOT, { a, b, o });
    expect(r.status, 'stderr: ' + r.stderr).toBe(0);
    expect(scenarioLine(r.stdout, 'warm')).toBe(a);
    expect(scenarioLine(r.stdout, 'afterB')).toBe(b);
    expect(scenarioLine(r.stdout, 'afterOverrideEnv')).toBe(o);
    expect(scenarioLine(r.stdout, 'overrideClaudeDir')).toBe(path.join(o, '.claude'));
    expect(scenarioLine(r.stdout, 'afterEnvBack')).toBe(o);
    expect(scenarioLine(r.stdout, 'claudeDirAfterBack')).toBe(path.join(o, '.claude'));
    expect(scenarioLine(r.stdout, 'afterReset')).toBe(b);
  } finally {
    fs.rmSync(a, { recursive: true, force: true });
    fs.rmSync(b, { recursive: true, force: true });
    fs.rmSync(o, { recursive: true, force: true });
  }
});

test('an env change to a foreign checkout after caching raises the checkout-mismatch error', () => {
  const a = fs.mkdtempSync(path.join(os.tmpdir(), 'repo-paths-a-'));
  const foreign = gitInit('repo-paths-foreign-');
  try {
    const r = runScenario(CHECKOUT_ROOT, { a, b: foreign });
    expect(r.status, 'stderr: ' + r.stderr).toBe(0);
    expect(scenarioLine(r.stdout, 'warm')).toBe(a);
    const afterB = scenarioLine(r.stdout, 'afterB') ?? '';
    expect(afterB.startsWith('error:'), 'must refuse, got: ' + afterB).toBe(true);
    expect(afterB.includes(foreign), 'message must name the env checkout: ' + afterB).toBe(true);
    const cwdTop = gitToplevel(CHECKOUT_ROOT);
    expect(cwdTop !== null && afterB.includes(cwdTop!), 'message must name the cwd checkout: ' + afterB).toBe(true);
  } finally {
    fs.rmSync(a, { recursive: true, force: true });
    fs.rmSync(foreign, { recursive: true, force: true });
  }
});

test('an explicit setRepoRootOverride returns the bound root across a foreign cwd', () => {
  const bound = gitInit('repo-paths-bound-');
  const foreignCwd = gitInit('repo-paths-foreigncwd-');
  try {
    const r = spawnSync(process.execPath, ['-e', CODE_OVERRIDE], {
      cwd: foreignCwd,
      encoding: 'utf8',
      env: { ...process.env, TEST_OVERRIDE_ROOT: bound }
    });
    if (r.error) throw r.error;
    expect(r.status, 'stderr: ' + r.stderr).toBe(0);
    expect(r.stdout.trim()).toBe(bound);
  } finally {
    fs.rmSync(bound, { recursive: true, force: true });
    fs.rmSync(foreignCwd, { recursive: true, force: true });
  }
});
