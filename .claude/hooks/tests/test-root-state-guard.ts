#!/usr/bin/env bun

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync, type SpawnSyncReturns } from 'child_process';
import { assertContains, assertEqual, assertFalse, assertTrue } from './harness/asserts';
import { finish, test } from './harness/test-harness';

const sourceRoot = path.resolve(__dirname, '../../..');
const guardScript = path.join(sourceRoot, '.claude', 'hooks', 'scripts', 'run-with-root-state-guard.ts');

function withProjectRoot(run: (root: string, sentinelPath: string) => void): void {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'root-state-guard-'));
  try {
    run(root, path.join(root, '.spec', 'orchestrator', 'state.md'));
  } finally {
    fs.rmSync(root, { recursive: true });
  }
}

function runGuard(root: string, command: string, args: string[]): SpawnSyncReturns<string> {
  return spawnSync('bun', [guardScript, '--', '--', command, ...args], {
    cwd: sourceRoot,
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

    assertEqual(result.status, 0, 'unchanged-present guard status');
    assertTrue(fs.readFileSync(sentinelPath).equals(original), 'present sentinel bytes should remain exact');
  });
});

test('absent sentinel remains absent when child leaves it unchanged', () => {
  withProjectRoot((root, sentinelPath) => {
    const result = runBun(root, 'process.exit(0)');

    assertEqual(result.status, 0, 'unchanged-absent guard status');
    assertFalse(fs.existsSync(sentinelPath), 'absent sentinel should remain absent');
  });
});

test('missing command separator is rejected with the usage error', () => {
  withProjectRoot((root) => {
    const result = spawnSync('bun', [guardScript, 'bun', '-e', 'process.exit(0)'], {
      cwd: sourceRoot,
      env: { ...process.env, CLAUDE_PROJECT_DIR: root },
      encoding: 'utf8'
    });

    assertEqual(result.status, 1, 'missing-separator guard status');
    assertContains(result.stderr, 'Usage: run-with-root-state-guard.ts -- <command> [args...]', 'missing-separator usage error');
  });
});

test('modified sentinel fails without restoring original bytes', () => {
  withProjectRoot((root, sentinelPath) => {
    writeSentinel(sentinelPath, 'original');
    const result = runBun(root, `require('fs').writeFileSync(${JSON.stringify(sentinelPath)}, 'changed')`);

    assertEqual(result.status, 1, 'modified sentinel guard status');
    assertContains(result.stderr, 'bytes changed', 'modified sentinel diagnostic');
    assertEqual(fs.readFileSync(sentinelPath, 'utf8'), 'changed', 'guard should not restore modified bytes');
  });
});

test('deleted sentinel fails without recreating it', () => {
  withProjectRoot((root, sentinelPath) => {
    writeSentinel(sentinelPath, 'original');
    const result = runBun(root, `require('fs').unlinkSync(${JSON.stringify(sentinelPath)})`);

    assertEqual(result.status, 1, 'deleted sentinel guard status');
    assertContains(result.stderr, 'was present and was deleted', 'deleted sentinel diagnostic');
    assertFalse(fs.existsSync(sentinelPath), 'guard should not recreate deleted sentinel');
  });
});

test('materialized sentinel fails without deleting it', () => {
  withProjectRoot((root, sentinelPath) => {
    const result = runBun(
      root,
      `const fs=require('fs');const path=require('path');fs.mkdirSync(path.dirname(${JSON.stringify(sentinelPath)}),{recursive:true});fs.writeFileSync(${JSON.stringify(sentinelPath)},'created')`
    );

    assertEqual(result.status, 1, 'materialized sentinel guard status');
    assertContains(result.stderr, 'was absent and was materialized', 'materialized sentinel diagnostic');
    assertEqual(fs.readFileSync(sentinelPath, 'utf8'), 'created', 'guard should not delete materialized sentinel');
  });
});

test('zero-byte present sentinel is distinct from absence and changed bytes', () => {
  withProjectRoot((root, sentinelPath) => {
    writeSentinel(sentinelPath, Buffer.alloc(0));
    const result = runBun(root, `require('fs').writeFileSync(${JSON.stringify(sentinelPath)}, Buffer.from([1]))`);

    assertEqual(result.status, 1, 'zero-byte mutation guard status');
    assertContains(result.stderr, 'bytes changed', 'zero-byte mutation diagnostic');
  });
});

test('unchanged child nonzero status is preserved', () => {
  withProjectRoot((root) => {
    const result = runBun(root, 'process.exit(23)');

    assertEqual(result.status, 23, 'child nonzero status');
    assertFalse(result.stderr.includes('preservation violation'), 'unchanged child failure should not report state drift');
  });
});

test('child nonzero plus sentinel mutation reports both facts once', () => {
  withProjectRoot((root, sentinelPath) => {
    writeSentinel(sentinelPath, 'original');
    const result = runBun(
      root,
      `require('fs').writeFileSync(${JSON.stringify(sentinelPath)}, 'changed');process.exit(23)`
    );

    assertEqual(result.status, 1, 'combined failure guard status');
    assertContains(result.stderr, 'bytes changed; child exited with code 23', 'combined failure diagnostic');
    assertEqual(
      result.stderr.split('Root activation sentinel preservation violation').length - 1,
      1,
      'combined failure should emit one preservation diagnostic'
    );
  });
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

    assertEqual(result.status, 1, 'terminated mutation guard status');
    assertContains(result.stderr, 'bytes changed', 'terminated child should still report sentinel mutation');
    assertContains(result.stderr, childFact, 'terminated child diagnostic should report normalized child outcome');
    assertEqual(
      occurrenceCount(result.stderr, 'Root activation sentinel preservation violation'),
      1,
      'terminated mutation should emit one preservation diagnostic'
    );
    assertEqual(
      occurrenceCount(result.stderr, childFact),
      1,
      'terminated mutation should emit the child outcome once'
    );
  });
});

test('unchanged terminated child preserves the direct normalized outcome', () => {
  withProjectRoot((root) => {
    const terminationCode = `process.kill(process.pid, 'SIGTERM')`;
    const direct = runDirectBun(terminationCode);
    const guarded = runBun(root, terminationCode);

    assertEqual(
      normalizedTermination(guarded),
      normalizedTermination(direct),
      'guarded termination outcome should match direct child outcome'
    );
    assertFalse(guarded.stderr.includes('preservation violation'), 'unchanged terminated child should not report state drift');
  });
});

test('child cwd remains the repository while the guarded root comes from CLAUDE_PROJECT_DIR', () => {
  withProjectRoot((root) => {
    assertFalse(root === sourceRoot, 'guarded root should be distinct from repository cwd');
    const result = runBun(
      root,
      `if(process.cwd()!==${JSON.stringify(sourceRoot)})process.exit(41);if(process.env.CLAUDE_PROJECT_DIR!==${JSON.stringify(root)})process.exit(42)`
    );

    assertEqual(result.status, 0, 'separated cwd and guarded-root status');
  });
});

test('spawn error is reported after unchanged-state comparison', () => {
  withProjectRoot((root) => {
    const result = runGuard(root, '__missing-root-state-guard-command__', []);

    assertEqual(result.status, 1, 'spawn error guard status');
    assertContains(result.stderr, 'child spawn failed', 'spawn error diagnostic');
  });
});

test('destructive child fails both guarded public package entry points', () => {
  withProjectRoot((root, sentinelPath) => {
    const scriptsDir = path.join(root, '.claude', 'hooks', 'scripts');
    const infrastructureDir = path.join(root, '.claude', 'hooks', 'infrastructure');
    const repoPathsDir = path.join(root, '.claude', 'skills', '_shared', 'libraries', 'repo-paths');
    fs.mkdirSync(scriptsDir, { recursive: true });
    fs.mkdirSync(infrastructureDir, { recursive: true });
    fs.mkdirSync(repoPathsDir, { recursive: true });
    fs.copyFileSync(guardScript, path.join(scriptsDir, 'run-with-root-state-guard.ts'));
    fs.copyFileSync(
      path.join(sourceRoot, '.claude', 'hooks', 'infrastructure', 'paths.ts'),
      path.join(infrastructureDir, 'paths.ts')
    );
    fs.copyFileSync(
      path.join(sourceRoot, '.claude', 'skills', '_shared', 'libraries', 'repo-paths', 'index.ts'),
      path.join(repoPathsDir, 'index.ts')
    );
    for (const dependency of ['frontmatter-utils.ts', 'hook-logger.ts']) {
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
          'framework:verify': 'bun .claude/hooks/scripts/run-with-root-state-guard.ts -- -- bun run framework:verify:core',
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
      assertEqual(result.status, 1, `${publicScript} destructive fixture status`);
      assertContains(result.stderr, 'was absent and was materialized', `${publicScript} guard diagnostic`);
      assertTrue(fs.existsSync(sentinelPath), `${publicScript} guard should remain detection-only`);
    }
  });
});

finish();
