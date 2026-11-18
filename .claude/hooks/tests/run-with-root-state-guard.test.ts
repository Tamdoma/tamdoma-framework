import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawn, spawnSync, type ChildProcess, type SpawnSyncReturns } from 'child_process';
import { describe, expect, test } from 'bun:test';

const sourceRoot = path.resolve(__dirname, '../../..');

describe('verify-script-graph', () => {

interface PackageManifest {
  scripts: Record<string, string>;
}

const manifest = JSON.parse(fs.readFileSync(path.join(sourceRoot, 'package.json'), 'utf8')) as PackageManifest;
const guardCommand = 'bun .claude/hooks/scripts/run-with-root-state-guard.ts -- --';

function script(name: string): string {
  const value = manifest.scripts[name];
  if (!value) {
    throw new Error(`Missing package script: ${name}`);
  }
  return value;
}

function occurrences(value: string, needle: string): number {
  return value.split(needle).length - 1;
}

function hasMember(value: string, name: string): boolean {
  return value.split(/\s*&&\s*|\s+/).includes(name);
}

function invokesPublicHooksVerify(value: string): boolean {
  return /(?:^|&&\s*)bun run hooks:verify(?:\s|&&|$)/.test(value);
}

function invokesPublicFrameworkVerify(value: string): boolean {
  return /(?:^|&&\s*)bun run framework:verify(?:\s|&&|$)/.test(value);
}

test('public and core verification script names all exist', () => {
  for (const name of ['hooks:verify', 'hooks:verify:core', 'framework:verify', 'framework:verify:cheap', 'framework:verify:core']) {
    expect(typeof manifest.scripts[name] === 'string', `${name} should exist`).toBe(true);
  }
});

test('hooks public wrapper invokes one guard over only hooks core', () => {
  const value = script('hooks:verify');
  expect(occurrences(value, guardCommand), 'hooks public guard count').toBe(1);
  expect(value, 'hooks public script').toBe(`${guardCommand} bun run hooks:verify:core`);
  expect(value.includes('framework:verify'), 'hooks public wrapper should not invoke framework verification').toBe(false);
});

test('framework public wrapper invokes one guard over the staged fast/core runner', () => {
  const value = script('framework:verify');
  expect(occurrences(value, guardCommand), 'framework public guard count').toBe(1);
  const rest = value.slice(value.indexOf(guardCommand) + guardCommand.length).trim();
  expect(rest.startsWith('bun .claude/hooks/scripts/run-verify-stages.ts -- '), 'framework public script should invoke the staged runner').toBe(true);
  expect(rest.includes('bun run framework:verify:cheap'), 'cheap stage should be invoked').toBe(true);
  expect(rest.includes('bun run framework:verify:core'), 'core stage should be invoked').toBe(true);
  expect(rest.indexOf('bun run framework:verify:cheap') < rest.indexOf('bun run framework:verify:core'), 'cheap stage should be ordered before core').toBe(true);
  expect(value.includes('hooks:verify'), 'framework public wrapper should not invoke hooks verification directly').toBe(false);
});

test('framework core is one bun run stage script without chained wrappers', () => {
  const value = script('framework:verify:core');
  expect(/^bun run --(?:parallel|sequential)\s/.test(value), 'framework core stage runner').toBe(true);
  expect(value.includes('bun run hooks:verify:core'), 'framework core should not invoke hooks core wrapper').toBe(false);
  expect(hasMember(value, 'framework:verify'), 'framework core should not invoke framework verification').toBe(false);
  expect(hasMember(value, 'framework:verify:cheap'), 'framework core should not invoke framework cheap').toBe(false);
  expect(value.includes('&&'), 'framework core should not chain commands').toBe(false);
  expect(invokesPublicHooksVerify(value), 'framework core should not call public hooks wrapper').toBe(false);
  expect(value.includes(guardCommand), 'framework core should not invoke the guard').toBe(false);
});

test('core scripts never call public verification wrappers', () => {
  for (const name of ['hooks:verify:core', 'framework:verify:core']) {
    const value = script(name);
    expect(invokesPublicHooksVerify(value), `${name} should not call public hooks wrapper`).toBe(false);
    expect(invokesPublicFrameworkVerify(value), `${name} should not call public framework wrapper`).toBe(false);
    expect(value.includes(guardCommand), `${name} should not call guard directly`).toBe(false);
  }
});

test('framework cheap is the lone stage before core and runs its members under a bun run stage runner', () => {
  const value = script('framework:verify:cheap');
  expect(/^bun run --(?:parallel|sequential)\s/.test(value), 'framework cheap stage runner').toBe(true);
});

test('hooks core keeps standalone hooks typecheck', () => {
  expect(hasMember(script('hooks:verify:core'), 'hooks:typecheck'), 'hooks core standalone typecheck').toBe(true);
});

});

describe('root-state-guard', () => {


const guardScript = path.join(sourceRoot, '.claude', 'hooks', 'scripts', 'run-with-root-state-guard.ts');

function withProjectRoot(run: (root: string, sentinelPath: string) => void): void {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'root-state-guard-'));
  try {
    run(root, path.join(root, '.spec', 'orchestrator', 'state.md'));
  } finally {
    fs.rmSync(root, { recursive: true });
  }
}

function sandboxGuard(root: string, sharedParent: string): string {
  const dir: string = path.join(root, '.guard');
  fs.mkdirSync(dir, { recursive: true });
  const consumer: string = fs.readFileSync(path.join(sourceRoot, '.claude/workflow/scripts/lib/context-acceptance-consumer.ts'), 'utf8')
    .replace(/export const CONSUMER_ROOT = .*;/, 'export const CONSUMER_ROOT = ' + JSON.stringify(path.join(sharedParent, 'consumer')) + ';');
  fs.writeFileSync(path.join(dir, 'consumer.ts'), consumer);
  fs.copyFileSync(
    path.join(sourceRoot, '.claude/workflow/scripts/lib/consumer-exclusions.ts'),
    path.join(dir, 'consumer-exclusions.ts')
  );
  const guard: string = fs.readFileSync(guardScript, 'utf8')
    .replace("'../infrastructure/paths'", JSON.stringify(path.join(sourceRoot, '.claude/hooks/infrastructure/paths')))
    .replace("'../../workflow/scripts/lib/context-acceptance-consumer'", "'./consumer'")
    .replace("'./checkout-guard-shared'", JSON.stringify(path.join(sourceRoot, '.claude/hooks/scripts/checkout-guard-shared.ts')));
  const file: string = path.join(dir, 'guard.ts');
  fs.writeFileSync(file, guard);
  return file;
}

function runGuard(root: string, command: string, args: string[], cwd: string = sourceRoot, sharedParent: string = path.join(root, '.temp', 'proof-34b')): SpawnSyncReturns<string> {
  return spawnSync('bun', [sandboxGuard(root, sharedParent), '--', '--', command, ...args], {
    cwd,
    env: { ...process.env, CLAUDE_PROJECT_DIR: root },
    encoding: 'utf8'
  });
}

function runBun(root: string, code: string): SpawnSyncReturns<string> {
  return runGuard(root, 'bun', ['-e', code]);
}

function runDirectBun(code: string): SpawnSyncReturns<string> {
  return spawnSync('bun', ['-e', code], {
    cwd: sourceRoot,
    env: process.env,
    encoding: 'utf8'
  });
}

function normalizedTermination(result: SpawnSyncReturns<string>): string {
  return result.signal ? `signal:${result.signal}` : `status:${result.status}`;
}

function childTerminationFact(result: SpawnSyncReturns<string>): string {
  return result.signal
    ? `child terminated by signal ${result.signal}`
    : `child exited with code ${result.status}`;
}

function occurrenceCount(value: string, needle: string): number {
  return value.split(needle).length - 1;
}

function writeSentinel(sentinelPath: string, content: Buffer | string): void {
  fs.mkdirSync(path.dirname(sentinelPath), { recursive: true });
  fs.writeFileSync(sentinelPath, content);
}

test('present sentinel remains byte-identical when child leaves it unchanged', () => {
  withProjectRoot((root, sentinelPath) => {
    const original = Buffer.from([0x00, 0xff, 0x41]);
    writeSentinel(sentinelPath, original);

    const result = runBun(root, 'process.exit(0)');

    expect(result.status, 'unchanged-present guard status').toBe(0);
    expect(fs.readFileSync(sentinelPath).equals(original), 'present sentinel bytes should remain exact').toBe(true);
  });
});

test('absent sentinel remains absent when child leaves it unchanged', () => {
  withProjectRoot((root, sentinelPath) => {
    const result = runBun(root, 'process.exit(0)');

    expect(result.status, 'unchanged-absent guard status').toBe(0);
    expect(fs.existsSync(sentinelPath), 'absent sentinel should remain absent').toBe(false);
  });
});

test('missing command separator is rejected with the usage error', () => {
  withProjectRoot((root) => {
    const result = spawnSync('bun', [guardScript, 'bun', '-e', 'process.exit(0)'], {
      cwd: sourceRoot,
      env: { ...process.env, CLAUDE_PROJECT_DIR: root },
      encoding: 'utf8'
    });

    expect(result.status, 'missing-separator guard status').toBe(1);
    expect(result.stderr, 'missing-separator usage error').toContain('Usage: run-with-root-state-guard.ts -- <command> [args...]');
  });
});

test('modified sentinel fails without restoring original bytes', () => {
  withProjectRoot((root, sentinelPath) => {
    writeSentinel(sentinelPath, 'original');
    const result = runBun(root, `require('fs').writeFileSync(${JSON.stringify(sentinelPath)}, 'changed')`);

    expect(result.status, 'modified sentinel guard status').toBe(1);
    expect(result.stderr, 'modified sentinel diagnostic').toContain('bytes changed');
    expect(fs.readFileSync(sentinelPath, 'utf8'), 'guard should not restore modified bytes').toBe('changed');
  });
});

test('deleted sentinel fails without recreating it', () => {
  withProjectRoot((root, sentinelPath) => {
    writeSentinel(sentinelPath, 'original');
    const result = runBun(root, `require('fs').unlinkSync(${JSON.stringify(sentinelPath)})`);

    expect(result.status, 'deleted sentinel guard status').toBe(1);
    expect(result.stderr, 'deleted sentinel diagnostic').toContain('was present and was deleted');
    expect(fs.existsSync(sentinelPath), 'guard should not recreate deleted sentinel').toBe(false);
  });
});

test('materialized sentinel fails without deleting it', () => {
  withProjectRoot((root, sentinelPath) => {
    const result = runBun(
      root,
      `const fs=require('fs');const path=require('path');fs.mkdirSync(path.dirname(${JSON.stringify(sentinelPath)}),{recursive:true});fs.writeFileSync(${JSON.stringify(sentinelPath)},'created')`
    );

    expect(result.status, 'materialized sentinel guard status').toBe(1);
    expect(result.stderr, 'materialized sentinel diagnostic').toContain('was absent and was materialized');
    expect(fs.readFileSync(sentinelPath, 'utf8'), 'guard should not delete materialized sentinel').toBe('created');
  });
});

test('zero-byte present sentinel is distinct from absence and changed bytes', () => {
  withProjectRoot((root, sentinelPath) => {
    writeSentinel(sentinelPath, Buffer.alloc(0));
    const result = runBun(root, `require('fs').writeFileSync(${JSON.stringify(sentinelPath)}, Buffer.from([1]))`);

    expect(result.status, 'zero-byte mutation guard status').toBe(1);
    expect(result.stderr, 'zero-byte mutation diagnostic').toContain('bytes changed');
  });
});

test('unchanged child nonzero status is preserved', () => {
  withProjectRoot((root) => {
    const result = runBun(root, 'process.exit(23)');

    expect(result.status, 'child nonzero status').toBe(23);
    expect(result.stderr.includes('preservation violation'), 'unchanged child failure should not report state drift').toBe(false);
  });
});

test('child nonzero plus sentinel mutation reports both facts once', () => {
  withProjectRoot((root, sentinelPath) => {
    writeSentinel(sentinelPath, 'original');
    const result = runBun(
      root,
      `require('fs').writeFileSync(${JSON.stringify(sentinelPath)}, 'changed');process.exit(23)`
    );

    expect(result.status, 'combined failure guard status').toBe(1);
    expect(result.stderr, 'combined failure diagnostic').toContain('bytes changed; child exited with code 23');
    expect(result.stderr.split('Root activation sentinel preservation violation').length - 1, 'combined failure should emit one preservation diagnostic').toBe(1);
  });
});

test('guard run sweeps a free lane under the sandboxed proof-34b parent', () => {
  withProjectRoot((root, sentinelPath) => {
    const parent = path.join(root, '.temp', 'proof-34b');
    const lane = path.join(parent, 'consumer-dead');
    fs.mkdirSync(lane, { recursive: true });
    fs.writeFileSync(path.join(lane, 'leftover.txt'), 'crashed run');
    fs.writeFileSync(parent + '/consumer-dead.flock', '');
    writeSentinel(sentinelPath, 'original');

    const result = runBun(root, `process.exit(0)`);

    expect(result.status, 'guard run status').toBe(0);
    expect(fs.existsSync(path.join(lane, 'leftover.txt')), 'free lane was swept before the child ran').toBe(false);
  });
});


test('worktree guard sweeps shared lanes and preserves a held shared lane', async (): Promise<void> => {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), 'guard-worktree-'));
  const project: string = path.join(root, 'worktree');
  const shared: string = path.join(root, 'main', '.temp', 'proof-34b');
  const free: string = path.join(shared, 'free');
  const held: string = path.join(shared, 'held');
  const ready: string = path.join(root, 'ready');
  fs.mkdirSync(project);
  for (const lane of [free, held]) {
    fs.mkdirSync(lane, { recursive: true });
    fs.writeFileSync(path.join(lane, 'leftover'), 'crashed consumer');
    fs.writeFileSync(lane + '.flock', '');
  }
  const holder: ChildProcess = spawn('flock', ['--close', held + '.flock', 'sh', '-c', 'touch "$1" && exec sleep 30', 'sh', ready]);
  try {
    const deadline: number = Date.now() + 10000;
    while (!fs.existsSync(ready)) {
      if (Date.now() > deadline) throw new Error('Shared lane holder did not acquire flock');
      await Bun.sleep(10);
    }
    const first: SpawnSyncReturns<string> = runGuard(project, 'bun', ['-e', 'process.exit(0)'], sourceRoot, shared);
    expect(first.status, first.stderr).toBe(0);
    expect(fs.readdirSync(free)).toEqual([]);
    expect(fs.readdirSync(held)).toEqual(['leftover']);
    const stopped: Promise<void> = new Promise((resolve): void => { holder.once('exit', (): void => resolve()); });
    holder.kill('SIGKILL');
    await stopped;
    const second: SpawnSyncReturns<string> = runGuard(project, 'bun', ['-e', 'process.exit(0)'], sourceRoot, shared);
    expect(second.status, second.stderr).toBe(0);
    expect(fs.readdirSync(held)).toEqual([]);
  } finally {
    if (holder.exitCode === null && holder.signalCode === null) {
      const stopped: Promise<void> = new Promise((resolve): void => { holder.once('exit', (): void => resolve()); });
      holder.kill('SIGKILL');
      await stopped;
    }
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('terminated child mutation reports state drift and the normalized child outcome once', () => {
  withProjectRoot((root, sentinelPath) => {
    const terminationCode = `process.kill(process.pid, 'SIGTERM')`;
    const direct = runDirectBun(terminationCode);
    const childFact = childTerminationFact(direct);
    writeSentinel(sentinelPath, 'original');

    const result = runBun(
      root,
      `require('fs').writeFileSync(${JSON.stringify(sentinelPath)}, 'changed');${terminationCode}`
    );

    expect(result.status, 'terminated mutation guard status').toBe(1);
    expect(result.stderr, 'terminated child should still report sentinel mutation').toContain('bytes changed');
    expect(result.stderr, 'terminated child diagnostic should report normalized child outcome').toContain(childFact);
    expect(occurrenceCount(result.stderr, 'Root activation sentinel preservation violation'), 'terminated mutation should emit one preservation diagnostic').toBe(1);
    expect(occurrenceCount(result.stderr, childFact), 'terminated mutation should emit the child outcome once').toBe(1);
  });
});

test('unchanged terminated child preserves the direct normalized outcome', () => {
  withProjectRoot((root) => {
    const terminationCode = `process.kill(process.pid, 'SIGTERM')`;
    const direct = runDirectBun(terminationCode);
    const guarded = runBun(root, terminationCode);

    expect(normalizedTermination(guarded), 'guarded termination outcome should match direct child outcome').toBe(normalizedTermination(direct));
    expect(guarded.stderr.includes('preservation violation'), 'unchanged terminated child should not report state drift').toBe(false);
  });
});

test('child cwd remains the repository while the guarded root comes from CLAUDE_PROJECT_DIR', () => {
  withProjectRoot((root) => {
    expect(root === sourceRoot, 'guarded root should be distinct from repository cwd').toBe(false);
    const result = runBun(
      root,
      `if(process.cwd()!==${JSON.stringify(sourceRoot)})process.exit(41);if(process.env.CLAUDE_PROJECT_DIR!==${JSON.stringify(root)})process.exit(42)`
    );

    expect(result.status, 'separated cwd and guarded-root status').toBe(0);
  });
});

test('spawn error is reported after unchanged-state comparison', () => {
  withProjectRoot((root) => {
    const result = runGuard(root, '__missing-root-state-guard-command__', []);

    expect(result.status, 'spawn error guard status').toBe(1);
    expect(result.stderr, 'spawn error diagnostic').toContain('child spawn failed');
  });
});

test('destructive child fails both guarded public package entry points', () => {
  withProjectRoot((root, sentinelPath) => {
    const scriptsDir = path.join(root, '.claude', 'hooks', 'scripts');
    const infrastructureDir = path.join(root, '.claude', 'hooks', 'infrastructure');
    const repoPathsDir = path.join(root, '.claude', 'skills', '_shared', 'libraries', 'repo-paths');
    const consumerLibDir = path.join(root, '.claude', 'workflow', 'scripts', 'lib');
    fs.mkdirSync(scriptsDir, { recursive: true });
    fs.mkdirSync(infrastructureDir, { recursive: true });
    fs.mkdirSync(repoPathsDir, { recursive: true });
    fs.mkdirSync(consumerLibDir, { recursive: true });
    fs.copyFileSync(guardScript, path.join(scriptsDir, 'run-with-root-state-guard.ts'));
    fs.copyFileSync(
      path.join(sourceRoot, '.claude', 'hooks', 'scripts', 'checkout-guard-shared.ts'),
      path.join(scriptsDir, 'checkout-guard-shared.ts')
    );
    fs.copyFileSync(
      path.join(sourceRoot, '.claude', 'workflow', 'scripts', 'lib', 'context-acceptance-consumer.ts'),
      path.join(consumerLibDir, 'context-acceptance-consumer.ts')
    );
    fs.copyFileSync(
      path.join(sourceRoot, '.claude', 'workflow', 'scripts', 'lib', 'consumer-exclusions.ts'),
      path.join(consumerLibDir, 'consumer-exclusions.ts')
    );
    const copiedConsumer: string = path.join(consumerLibDir, 'context-acceptance-consumer.ts');
    fs.writeFileSync(copiedConsumer, fs.readFileSync(copiedConsumer, 'utf8')
      .replace(/export const CONSUMER_ROOT = .*;/, 'export const CONSUMER_ROOT = ' + JSON.stringify(path.join(root, '.temp/proof-34b/consumer')) + ';'));

    fs.copyFileSync(
      path.join(sourceRoot, '.claude', 'hooks', 'scripts', 'run-verify-stages.ts'),
      path.join(scriptsDir, 'run-verify-stages.ts')
    );
    fs.copyFileSync(
      path.join(sourceRoot, '.claude', 'hooks', 'infrastructure', 'paths.ts'),
      path.join(infrastructureDir, 'paths.ts')
    );
    fs.copyFileSync(
      path.join(sourceRoot, '.claude', 'skills', '_shared', 'libraries', 'repo-paths', 'index.ts'),
      path.join(repoPathsDir, 'index.ts')
    );
    for (const dependency of ['frontmatter-utils.ts', 'hook-logger.ts', 'block-ledger.ts']) {
      fs.copyFileSync(
        path.join(sourceRoot, '.claude', 'hooks', 'infrastructure', dependency),
        path.join(infrastructureDir, dependency)
      );
    }
    fs.writeFileSync(
      path.join(root, 'destructive.ts'),
      `import * as fs from 'fs';\nimport * as path from 'path';\nconst target = path.join(process.env.CLAUDE_PROJECT_DIR!, '.spec', 'orchestrator', 'state.md');\nfs.mkdirSync(path.dirname(target), { recursive: true });\nfs.writeFileSync(target, 'destructive fixture');\n`,
      'utf8'
    );
    fs.writeFileSync(
      path.join(root, 'package.json'),
      JSON.stringify({
        scripts: {
          'hooks:verify': 'bun .claude/hooks/scripts/run-with-root-state-guard.ts -- -- bun run hooks:verify:core',
          'hooks:verify:core': 'bun destructive.ts',
          'framework:verify': 'bun .claude/hooks/scripts/run-with-root-state-guard.ts -- -- bun .claude/hooks/scripts/run-verify-stages.ts -- bun run framework:verify:cheap -- bun run framework:verify:core',
          'framework:verify:cheap': 'bun destructive.ts && exit 3',
          'framework:verify:core': 'bun destructive.ts'
        }
      }),
      'utf8'
    );

    for (const publicScript of ['hooks:verify', 'framework:verify']) {
      fs.rmSync(sentinelPath, { force: true });
      const result = spawnSync('bun', ['run', publicScript], {
        cwd: root,
        env: {
          ...process.env,
          CLAUDE_PROJECT_DIR: root,
          NODE_PATH: path.resolve(path.dirname(require.resolve('js-yaml/package.json')), '..')
        },
        encoding: 'utf8'
      });
      expect(result.status, `${publicScript} destructive fixture status`).toBe(1);
      expect(result.stderr, `${publicScript} guard diagnostic`).toContain('was absent and was materialized');
      if (publicScript === 'framework:verify') {
        expect(result.stderr, `${publicScript} should report the red stage child`).toContain('child exited with code 3');
        expect(result.stdout, `${publicScript} should not run core after red cheap`).toContain('verify-stage framework:verify:core not_run');
      }
      expect(fs.existsSync(sentinelPath), `${publicScript} guard should remain detection-only`).toBe(true);
    }
  });
});

const stageRunner = path.join(sourceRoot, '.claude', 'hooks', 'scripts', 'run-verify-stages.ts');

interface StageRunResult {
  status: number | null;
  signal: NodeJS.Signals | null;
  output: string;
}

// Waits for `readyFile` (the stage child's start marker), kills the detached
// process group with `signal`, then collects the wrapper's outcome.
function killStagedRun(root: string, signal: NodeJS.Signals, readyFile: string): Promise<StageRunResult> {
  return new Promise((resolve, reject) => {
    const child: ChildProcess = spawn(
      'bun',
      [stageRunner, '--', 'bun', 'sleep.ts', '--', 'bun', 'run', 'second'],
      { cwd: root, detached: true, stdio: ['ignore', 'pipe', 'pipe'] }
    );
    let output = '';
    const append = (chunk: Buffer): void => { output += chunk.toString(); };
    child.stdout?.on('data', append);
    child.stderr?.on('data', append);
    let killed = false;
    const poll = setInterval(() => {
      if (killed || child.pid === undefined || !fs.existsSync(readyFile)) return;
      killed = true;
      process.kill(-child.pid, signal);
    }, 25);
    child.on('close', (status: number | null, exitSignal: NodeJS.Signals | null) => {
      clearInterval(poll);
      resolve({ status, signal: exitSignal, output });
    });
    child.on('error', (error: Error) => {
      clearInterval(poll);
      reject(error);
    });
  });
}

function stagedSignalFixture(): { root: string; readyFile: string } {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'verify-stages-signal-'));
  const readyFile = path.join(root, 'stage-started.txt');
  fs.writeFileSync(
    path.join(root, 'sleep.ts'),
    `import * as fs from 'fs';\nfs.writeFileSync(${JSON.stringify(readyFile)}, 'started');\nawait new Promise(() => {});\n`,
    'utf8'
  );
  fs.writeFileSync(
    path.join(root, 'package.json'),
    JSON.stringify({ scripts: { 'second': 'exit 0' } }),
    'utf8'
  );
  return { root, readyFile };
}

for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  test(`process-group ${signal} prints the stage line and re-raises the signal`, async () => {
    const { root, readyFile } = stagedSignalFixture();
    try {
      const result = await killStagedRun(root, signal, readyFile);

      expect(result.signal, `wrapper should terminate by ${signal}`).toBe(signal);
      expect(result.output, 'stage line should name the trapped signal').toContain(`signal=${signal}`);
      expect(result.output, 'skipped stage should report not_run').toContain('verify-stage second not_run');
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  }, 15000);
}

test('a stage child killed alone prints its signal line and exits non-zero', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'verify-stages-child-kill-'));
  try {
    const result = await new Promise<StageRunResult>((resolve, reject) => {
      const child: ChildProcess = spawn(
        'bun',
        [stageRunner, '--', 'bun', '-e', 'process.kill(process.pid,\'SIGTERM\')', '--', 'bun', 'run', 'second'],
        { cwd: root, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, TAMDOMA_VERIFY_JOBS: '2' } }
      );
      let output = '';
      const append = (chunk: Buffer): void => { output += chunk.toString(); };
      child.stdout?.on('data', append);
      child.stderr?.on('data', append);
      child.on('close', (status: number | null, signal: NodeJS.Signals | null) => resolve({ status, signal, output }));
      child.on('error', reject);
    });

    expect(result.output, 'stage line should name the child signal').toMatch(/verify-stage \S+ wall_time=\S+s signal=SIGTERM/);
    expect(result.output, 'skipped stage should report not_run').toContain('verify-stage second not_run');
    expect(result.signal === null && result.status !== 0, 'wrapper should exit non-zero without re-raising').toBe(true);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}, 15000);

function laneTimelineScripts(stageName: string, mode: string, lanes: string[], sleepMs: number): Record<string, string> {
  const scripts: Record<string, string> = {};
  scripts[stageName] = `bun run --${mode} --no-exit-on-error ${lanes.join(' ')}`;
  for (const lane of lanes) {
    scripts[lane] = `bun -e "const s=Date.now();setTimeout(()=>{require('fs').writeFileSync('${lane}.txt','s:'+s+',e:'+Date.now())},${sleepMs})"`;
  }
  return scripts;
}

function lanePeak(root: string, lanes: string[]): number {
  const spans = lanes.map((lane) => {
    const row = fs.readFileSync(path.join(root, `${lane}.txt`), 'utf8').match(/s:(\d+),e:(\d+)/);
    if (!row) throw new Error(`lane ${lane} wrote no timeline`);
    return { s: Number(row[1]), e: Number(row[2]) };
  });
  return Math.max(...spans.map(({ s }) => spans.filter((t) => t.s <= s && s < t.e).length));
}

test('parallel --no-exit-on-error waits for slow child and preserves failing exit code', () => {
  withProjectRoot((root) => {
    fs.writeFileSync(
      path.join(root, 'package.json'),
      JSON.stringify({
        scripts: {
          'verify:core': 'bun run --parallel --no-exit-on-error fail-fast slow-ok',
          'fail-fast': 'bun -e "process.exit(7)"',
          'slow-ok': 'bun -e "setTimeout(()=>require(\'fs\').writeFileSync(\'slow-done.txt\',\'done\'),1500)"'
        }
      }),
      'utf8'
    );

    const result = runGuard(root, 'bun', ['run', 'verify:core'], root);

    expect(result.status, '--no-exit-on-error should preserve failing exit code 7').toBe(7);
    expect(fs.existsSync(path.join(root, 'slow-done.txt')), '--no-exit-on-error should wait for slow child side effect').toBe(true);
    expect(result.stderr.includes('preservation violation'), '--no-exit-on-error run should not report state drift').toBe(false);
  });
}, 20000);

function laneFixture(run: (root: string, scripts: Record<string, string>) => void): void {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'verify-lane-limit-'));
  try {
    run(root, {});
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

function runStageRunner(root: string, env: Record<string, string | undefined>, ...stageArgs: string[]): SpawnSyncReturns<string> {
  return spawnSync('bun', [stageRunner, '--', ...stageArgs], {
    cwd: root,
    env: { ...process.env, ...env },
    encoding: 'utf8'
  });
}

test('TAMDOMA_VERIFY_JOBS caps running lanes, runs every lane and preserves the failing exit code', () => {
  laneFixture((root) => {
    const lanes = ['lane-a', 'lane-b', 'lane-c', 'lane-d', 'fail-lane'];
    const scripts = laneTimelineScripts('par', 'parallel', lanes.slice(0, 4), 1500);
    scripts['par'] = 'bun run --parallel --no-exit-on-error ' + lanes.join(' ');
    scripts['fail-lane'] = 'bun -e "process.exit(7)"';
    fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ scripts }), 'utf8');

    const result = runStageRunner(root, { TAMDOMA_VERIFY_JOBS: '2' }, 'bun', 'run', 'par');

    expect(result.status, 'limited run should preserve the failing lane exit code').toBe(7);
    expect(result.stdout + result.stderr, 'limited run should name the failing lane').toContain('fail-lane');
    expect(lanePeak(root, lanes.slice(0, 4)), 'running lanes should never exceed the limit').toBeLessThanOrEqual(2);
    for (const lane of lanes.slice(0, 4)) {
      expect(fs.existsSync(path.join(root, `${lane}.txt`)), `${lane} should have run to completion`).toBe(true);
    }
  });
}, 30000);

for (const bad of ['0', '-1', 'abc']) {
  test(`TAMDOMA_VERIFY_JOBS=${JSON.stringify(bad)} stops the run before any lane starts naming the variable and value`, () => {
    laneFixture((root) => {
      const scripts = {
        'par': 'bun run --parallel --no-exit-on-error lane-a lane-b',
        'lane-a': 'bun -e "require(\'fs\').writeFileSync(\'lane-a.txt\',\'x\')"',
        'lane-b': 'bun -e "require(\'fs\').writeFileSync(\'lane-b.txt\',\'x\')"'
      };
      fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ scripts }), 'utf8');

      const result = runStageRunner(root, { TAMDOMA_VERIFY_JOBS: bad }, 'bun', 'run', 'par');

      expect(result.status, 'invalid limit should exit non-zero').not.toBe(0);
      expect(result.stderr, 'error should name the variable').toContain('TAMDOMA_VERIFY_JOBS');
      expect(result.stderr, 'error should name the value').toContain(bad);
      expect(fs.existsSync(path.join(root, 'lane-a.txt')), 'lane-a must not have started').toBe(false);
      expect(fs.existsSync(path.join(root, 'lane-b.txt')), 'lane-b must not have started').toBe(false);
    });
  }, 15000);
}

test('without TAMDOMA_VERIFY_JOBS every parallel lane starts without waiting', () => {
  laneFixture((root) => {
    const lanes = ['lane-a', 'lane-b', 'lane-c'];
    fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ scripts: laneTimelineScripts('par', 'parallel', lanes, 1500) }), 'utf8');

    const result = runStageRunner(root, { TAMDOMA_VERIFY_JOBS: undefined }, 'bun', 'run', 'par');

    expect(result.status, 'unlimited run should pass').toBe(0);
    expect(lanePeak(root, lanes), 'unset should start every lane at once').toBe(3);
  });
}, 30000);

test('TAMDOMA_VERIFY_JOBS runs a sequential stage one lane at a time in order', () => {
  laneFixture((root) => {
    const scripts = {
      'seq': 'bun run --sequential --no-exit-on-error seq-a seq-b',
      'seq-a': `bun -e "const s=Date.now();setTimeout(()=>{require('fs').writeFileSync('seq-a.txt','s:'+s+',e:'+Date.now());require('fs').appendFileSync('order.txt','a\\n')},1500)"`,
      'seq-b': `bun -e "require('fs').writeFileSync('seq-b.txt','s:'+Date.now()+',e:'+Date.now());require('fs').appendFileSync('order.txt','b\\n')"`
    };
    fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ scripts }), 'utf8');

    const result = runStageRunner(root, { TAMDOMA_VERIFY_JOBS: '2' }, 'bun', 'run', 'seq');

    expect(result.status, 'sequential limited run should pass').toBe(0);
    expect(fs.readFileSync(path.join(root, 'order.txt'), 'utf8'), 'lanes should run in declaration order').toBe('a\nb\n');
    expect(lanePeak(root, ['seq-a', 'seq-b']), 'sequential stage should run one lane at a time').toBeLessThanOrEqual(1);
  });
}, 30000);

for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  for (const target of ['process-group', 'runner'] as const) {
  test(`${target} ${signal} under the lane limit stops running lanes and starts no queued lane`, async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'verify-lane-limit-signal-'));
    try {
      const scripts = {
        'par': 'bun run --parallel --no-exit-on-error lane-a lane-b',
        'lane-a': 'bun -e "require(\'fs\').writeFileSync(\'a-start.txt\',\'x\');setTimeout(()=>{require(\'fs\').writeFileSync(\'a-done.txt\',\'x\')},8000)"',
        'lane-b': 'bun -e "require(\'fs\').writeFileSync(\'b-start.txt\',\'x\')"'
      };
      fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ scripts }), 'utf8');
      const readyFile = path.join(root, 'a-start.txt');

      const result = await new Promise<StageRunResult>((resolve, reject) => {
        const child: ChildProcess = spawn(
          'bun',
          [stageRunner, '--', 'bun', 'run', 'par'],
          { cwd: root, detached: true, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, TAMDOMA_VERIFY_JOBS: '1' } }
        );
        let output = '';
        const append = (chunk: Buffer): void => { output += chunk.toString(); };
        child.stdout?.on('data', append);
        child.stderr?.on('data', append);
        let killed = false;
        const poll = setInterval(() => {
          if (killed || child.pid === undefined || !fs.existsSync(readyFile)) return;
          killed = true;
          process.kill(target === 'process-group' ? -child.pid : child.pid, signal);
        }, 25);
        child.on('close', (status: number | null, exitSignal: NodeJS.Signals | null) => {
          clearInterval(poll);
          resolve({ status, signal: exitSignal, output });
        });
        child.on('error', (error: Error) => {
          clearInterval(poll);
          reject(error);
        });
      });

      expect(result.signal, `wrapper should terminate by ${signal}`).toBe(signal);
      expect(result.output, 'stage line should name the trapped signal').toContain(`signal=${signal}`);
      expect(fs.existsSync(path.join(root, 'b-start.txt')), 'queued lane must not have started').toBe(false);
      expect(fs.existsSync(path.join(root, 'a-done.txt')), 'running lane must not have finished').toBe(false);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  }, 15000);
  }
}


});

describe('check-scratch', () => {

const scratchGuardScript = path.join(sourceRoot, '.claude', 'hooks', 'scripts', 'run-with-root-state-guard.ts');

function withScratchRepo(run: (root: string, sentinelPath: string) => void): void {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'check-scratch-guard-'));
  try {
    spawnSync('git', ['init', '-q', '.'], { cwd: root });
    run(root, path.join(root, '.spec', 'orchestrator', 'state.md'));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

function writeScratchGitignore(root: string, lines: string[]): void {
  fs.writeFileSync(path.join(root, '.gitignore'), `${lines.join('\n')}\n`);
}

function runScratchGuard(root: string, code: string): SpawnSyncReturns<string> {
  return spawnSync(
    'bun',
    [scratchGuardScript, '--', '--', '--check-scratch', 'bun', '-e', code],
    { cwd: root, env: { ...process.env, CLAUDE_PROJECT_DIR: root }, encoding: 'utf8' }
  );
}

test('new ignored file fails the run and names the path even when the child exits 0', () => {
  withScratchRepo((root) => {
    writeScratchGitignore(root, ['.temp/']);

    const result = runScratchGuard(
      root,
      `const fs=require('fs');fs.mkdirSync('.temp',{recursive:true});fs.writeFileSync('.temp/planted','x')`
    );

    expect(result.status, 'planted ignored file guard status').toBe(1);
    expect(result.stderr, 'planted ignored file diagnostic').toContain('new ignored entries under');
    expect(result.stderr, 'planted ignored file should name .temp/planted').toContain('.temp/planted');
    expect(result.stderr, 'planted ignored file should name the collapsed ignored dir').toContain('.temp');
  });
});

test('pre-existing ignored entries are not blamed while a new child inside them is', () => {
  withScratchRepo((root) => {
    writeScratchGitignore(root, ['.temp/']);
    fs.mkdirSync(path.join(root, '.temp'), { recursive: true });
    fs.writeFileSync(path.join(root, '.temp', 'keep'), 'old');

    const clean = runScratchGuard(root, 'process.exit(0)');
    expect(clean.status, 'untouched pre-existing ignored entries should pass').toBe(0);
    expect(clean.stderr.includes('new ignored entries'), 'clean run should not report ignored drift').toBe(false);

    const result = runScratchGuard(
      root,
      `require('fs').writeFileSync('.temp/planted','x')`
    );

    expect(result.status, 'new child in pre-existing ignored dir guard status').toBe(1);
    expect(result.stderr, 'new child should be named').toContain('.temp/planted');
    expect(result.stderr.includes('.temp/keep'), 'pre-existing child should not be blamed').toBe(false);
  });
});

test('node_modules and .pi-command-logs leftovers are excluded from the sensor', () => {
  withScratchRepo((root) => {
    writeScratchGitignore(root, ['node_modules/', '.pi-command-logs/', '.temp/']);

    const result = runScratchGuard(
      root,
      `const fs=require('fs');for(const dir of ['node_modules/pkg','.pi-command-logs']){fs.mkdirSync(dir,{recursive:true});}fs.writeFileSync('node_modules/pkg/index.js','x');fs.writeFileSync('.pi-command-logs/run.log','x')`
    );

    expect(result.status, 'excluded leftovers guard status').toBe(0);
    expect(result.stderr.includes('new ignored entries'), 'excluded leftovers should not report ignored drift').toBe(false);
  });
});

function gitCommit(root: string, message: string): void {
  spawnSync(
    'git',
    ['-c', 'user.email=fixture@example.com', '-c', 'user.name=fixture', 'commit', '-qm', message],
    { cwd: root }
  );
}

function withSpacedScratchRepo(run: (root: string) => void): void {
  const parent = fs.mkdtempSync(path.join(os.tmpdir(), 'check-scratch spaced-'));
  const root = path.join(parent, 'repo root');
  try {
    fs.mkdirSync(root);
    spawnSync('git', ['init', '-q', '.'], { cwd: root });
    writeScratchGitignore(root, ['*.tmp', '.temp/']);
    fs.writeFileSync(path.join(root, 'a b.tmp'), 'x');
    fs.writeFileSync(path.join(root, 'c\td.tmp'), 'x');
    fs.writeFileSync(path.join(root, 'é.tmp'), 'x');
    fs.writeFileSync(path.join(root, 'tracked.txt'), 'original');
    spawnSync('git', ['add', '.gitignore', 'tracked.txt'], { cwd: root });
    gitCommit(root, 'init');
    run(root);
  } finally {
    fs.rmSync(parent, { recursive: true, force: true });
  }
}

test('a spaced repo with spaced ignored entries passes a clean child', () => {
  withSpacedScratchRepo((root) => {
    const result = runScratchGuard(root, 'process.exit(0)');

    expect(result.status, 'clean spaced-repo guard status').toBe(0);
    expect(result.stderr.includes('new ignored entries'), 'clean spaced run should not report ignored drift').toBe(false);
  });
});

test('a new ignored file named with a space fails and names its path', () => {
  withSpacedScratchRepo((root) => {
    const result = runScratchGuard(
      root,
      `require('fs').writeFileSync('notes a.tmp','x')`
    );

    expect(result.status, 'spaced ignored write guard status').toBe(1);
    expect(result.stderr, 'spaced ignored file diagnostic').toContain('new ignored entries');
    expect(result.stderr, 'spaced ignored file should be named').toContain('notes a.tmp');
  });
});

test('a staged rename whose source begins "!! " passes a clean child', () => {
  withScratchRepo((root) => {
    writeScratchGitignore(root, ['.temp/']);
    fs.writeFileSync(path.join(root, '!! source.txt'), 'x');
    spawnSync('git', ['add', '--', '!! source.txt'], { cwd: root });
    gitCommit(root, 'bang file');
    spawnSync('git', ['mv', '--', '!! source.txt', 'renamed.txt'], { cwd: root });

    const result = runScratchGuard(root, 'process.exit(0)');

    expect(result.status, 'staged rename guard status').toBe(0);
    expect(result.stderr.includes('new ignored entries'), 'staged rename should not report ignored drift').toBe(false);
  });
});

test('a non-git cwd fails before the child runs naming the git status command', () => {
  const plain = fs.mkdtempSync(path.join(os.tmpdir(), 'check-scratch-nogit-'));
  const marker = path.join(plain, 'child-ran.txt');
  try {
    const result = spawnSync(
      'bun',
      [scratchGuardScript, '--', '--', '--check-scratch', 'bun', '-e',
        `require('fs').writeFileSync('child-ran.txt','x');process.exit(0)`],
      { cwd: plain, env: { ...process.env, CLAUDE_PROJECT_DIR: plain }, encoding: 'utf8' }
    );

    expect(result.status, 'non-git cwd guard status').toBe(1);
    expect(result.stderr, 'non-git diagnostic names the git command').toContain('git status --porcelain=v1 -z --ignored');
    expect(result.stderr, 'non-git diagnostic names the git error').toContain('not a git repository');
    expect(fs.existsSync(marker), 'the child must not run after a failed snapshot').toBe(false);
  } finally {
    fs.rmSync(plain, { recursive: true, force: true });
  }
});

test('a failed toplevel lookup fails before the child runs naming git rev-parse', () => {
  withScratchRepo((root) => {
    writeScratchGitignore(root, ['.temp/']);
    const bin = path.join(root, 'shim-bin');
    fs.mkdirSync(bin, { recursive: true });
    fs.writeFileSync(
      path.join(bin, 'git'),
      '#!/bin/sh\nif [ "$1" = rev-parse ]; then echo broken toplevel >&2; exit 3; fi\nexec /usr/bin/git "$@"\n'
    );
    fs.chmodSync(path.join(bin, 'git'), 0o755);
    const marker = path.join(root, 'child-ran.txt');

    const result = spawnSync(
      'bun',
      [scratchGuardScript, '--', '--', '--check-scratch', 'bun', '-e',
        `require('fs').writeFileSync('child-ran.txt','x');process.exit(0)`],
      { cwd: root, env: { ...process.env, CLAUDE_PROJECT_DIR: root, PATH: `${bin}:${process.env.PATH}` }, encoding: 'utf8' }
    );

    expect(result.status, 'rev-parse failure guard status').toBe(1);
    expect(result.stderr, 'toplevel failure diagnostic names the git command').toContain('git rev-parse --show-toplevel');
    expect(result.stderr, 'toplevel failure diagnostic names the error').toContain('broken toplevel');
    expect(fs.existsSync(marker), 'the child must not run after a failed snapshot').toBe(false);
  });
});

test('the sensor reports together with the sentinel violation in one diagnostic', () => {
  withScratchRepo((root, sentinelPath) => {
    writeScratchGitignore(root, ['.temp/']);
    const code = [
      `const fs=require('fs');const path=require('path');`,
      `fs.mkdirSync('.temp',{recursive:true});fs.writeFileSync('.temp/planted','x');`,
      `fs.mkdirSync(path.dirname(${JSON.stringify(sentinelPath)}),{recursive:true});`,
      `fs.writeFileSync(${JSON.stringify(sentinelPath)},'created')`
    ].join('');

    const result = runScratchGuard(root, code);

    expect(result.status, 'combined violation guard status').toBe(1);
    expect(result.stderr, 'sentinel violation should still report').toContain('was absent and was materialized');
    expect(result.stderr, 'scratch violation should name the planted path').toContain('.temp/planted');
    expect(result.stderr.split('preservation violation').length - 1, 'sentinel violation should emit once').toBe(1);
    expect(result.stderr.split('new ignored entries').length - 1, 'scratch violation should emit once').toBe(1);
  });
});

test('without the flag a new ignored file leaves behavior untouched', () => {
  withScratchRepo((root) => {
    writeScratchGitignore(root, ['.temp/']);
    const result = spawnSync(
      'bun',
      [scratchGuardScript, '--', '--', 'bun', '-e',
        `const fs=require('fs');fs.mkdirSync('.temp',{recursive:true});fs.writeFileSync('.temp/planted','x')`],
      { cwd: root, env: { ...process.env, CLAUDE_PROJECT_DIR: root }, encoding: 'utf8' }
    );

    expect(result.status, 'flag-off ignored leftover guard status').toBe(0);
    expect(result.stderr.includes('new ignored entries'), 'flag-off run should not report ignored drift').toBe(false);
  });
});

test('the sensor exits 1 even when the child itself fails non-zero', () => {
  withScratchRepo((root) => {
    writeScratchGitignore(root, ['.temp/']);

    const result = runScratchGuard(
      root,
      `const fs=require('fs');fs.mkdirSync('.temp',{recursive:true});fs.writeFileSync('.temp/planted','x');process.exit(23)`
    );

    expect(result.status, 'failing child plus scratch violation status').toBe(1);
    expect(result.stderr, 'scratch violation should report').toContain('.temp/planted');
    expect(result.stderr, 'child failure should be reported once').toContain('child exited with code 23');
  });
});

});
