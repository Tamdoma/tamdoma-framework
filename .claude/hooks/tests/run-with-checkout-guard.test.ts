import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync, type SpawnSyncReturns } from 'child_process';
import { describe, expect, test } from 'bun:test';

const sourceRoot = path.resolve(__dirname, '../../..');

describe('checkout-guard', () => {

const checkoutGuardScript = path.join(sourceRoot, '.claude', 'hooks', 'scripts', 'run-with-checkout-guard.ts');

interface CheckoutRepo {
  readonly root: string;
}

function withCheckoutRepo(run: (repo: CheckoutRepo) => void): void {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'checkout-guard-'));
  try {
    spawnSync('git', ['init', '-q', '.'], { cwd: root });
    fs.writeFileSync(path.join(root, '.gitignore'), '.spec/\n.temp/\nnode_modules/\n');
    fs.writeFileSync(path.join(root, 'tracked.txt'), 'original');
    spawnSync('git', ['add', '-A'], { cwd: root });
    spawnSync(
      'git',
      ['-c', 'user.email=fixture@example.com', '-c', 'user.name=fixture', 'commit', '-qm', 'init'],
      { cwd: root }
    );
    run({ root });
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

function runCheckoutGuard(repo: CheckoutRepo, code: string, cwd?: string): SpawnSyncReturns<string> {
  return spawnSync(
    'bun',
    [checkoutGuardScript, '--', '--', 'bun', '-e', code],
    { cwd: cwd ?? repo.root, env: { ...process.env, CLAUDE_PROJECT_DIR: repo.root }, encoding: 'utf8' }
  );
}

test('a child write to a tracked file fails the run and names the path', () => {
  withCheckoutRepo((repo) => {
    const result = runCheckoutGuard(repo, `require('fs').writeFileSync('tracked.txt','changed')`);

    expect(result.status, 'tracked write guard status').toBe(1);
    expect(result.stderr, 'tracked write diagnostic').toContain('tracked.txt');
  });
});

test('a second write to an already modified tracked file fails and names the path', () => {
  withCheckoutRepo((repo) => {
    fs.writeFileSync(path.join(repo.root, 'tracked.txt'), 'pre-modified');

    const result = runCheckoutGuard(repo, `require('fs').writeFileSync('tracked.txt','modified-again')`);

    expect(result.status, 'second write guard status').toBe(1);
    expect(result.stderr, 'second write diagnostic').toContain('tracked.txt');
  });
});

test('a deleted tracked file fails and names the path', () => {
  withCheckoutRepo((repo) => {
    const result = runCheckoutGuard(repo, `require('fs').unlinkSync('tracked.txt')`);

    expect(result.status, 'deleted tracked file guard status').toBe(1);
    expect(result.stderr, 'deleted tracked file diagnostic').toContain('tracked.txt');
  });
});

test('restoring an already modified tracked file fails and names the path', () => {
  withCheckoutRepo((repo) => {
    fs.writeFileSync(path.join(repo.root, 'tracked.txt'), 'pre-modified');

    const result = runCheckoutGuard(repo, `require('child_process').execFileSync('git',['restore','tracked.txt'])`);

    expect(result.status, 'restored tracked file guard status').toBe(1);
    expect(result.stderr, 'restored tracked file diagnostic').toContain('tracked.txt');
  });
});

test('a new untracked file fails and names the path, including inside a new directory', () => {
  withCheckoutRepo((repo) => {
    const result = runCheckoutGuard(
      repo,
      `const fs=require('fs');fs.writeFileSync('planted.txt','x');fs.mkdirSync('fresh/nested',{recursive:true});fs.writeFileSync('fresh/nested/deep.txt','x')`
    );

    expect(result.status, 'untracked write guard status').toBe(1);
    expect(result.stderr, 'top-level planted file should be named').toContain('planted.txt');
    expect(result.stderr, 'file inside the new directory should be named').toContain('fresh/nested/deep.txt');
  });
});

test('a new file under .spec/ fails and names the path', () => {
  withCheckoutRepo((repo) => {
    const specDir = path.join(repo.root, '.spec');
    const result = runCheckoutGuard(
      repo,
      `const fs=require('fs');const p=${JSON.stringify(specDir)};fs.mkdirSync(p+'/orchestrator',{recursive:true});fs.writeFileSync(p+'/orchestrator/state.md','x')`
    );

    expect(result.status, '.spec write guard status').toBe(1);
    expect(result.stderr, '.spec file diagnostic').toContain('.spec/orchestrator/state.md');
  });
});

test('a new ignored file fails and names the path', () => {
  withCheckoutRepo((repo) => {
    const result = runCheckoutGuard(
      repo,
      `const fs=require('fs');fs.mkdirSync('.temp',{recursive:true});fs.writeFileSync('.temp/planted','x')`
    );

    expect(result.status, 'ignored write guard status').toBe(1);
    expect(result.stderr, 'ignored file diagnostic').toContain('.temp/planted');
  });
});

test('a clean child exit status passes through unchanged', () => {
  withCheckoutRepo((repo) => {
    const result = runCheckoutGuard(repo, 'process.exit(0)');

    expect(result.status, 'clean child guard status').toBe(0);
    expect(result.stderr.includes('checkout-guard'), 'clean run should not report checkout drift').toBe(false);
  });
});

test('pre-existing drift is not blamed and a failing child exit passes through', () => {
  withCheckoutRepo((repo) => {
    fs.writeFileSync(path.join(repo.root, 'tracked.txt'), 'pre-modified');
    fs.writeFileSync(path.join(repo.root, 'pre-untracked.txt'), 'old');

    const result = runCheckoutGuard(repo, 'process.exit(23)');

    expect(result.status, 'failing child guard status').toBe(23);
    expect(result.stderr.includes('tracked.txt'), 'pre-modified tracked file should not be blamed').toBe(false);
    expect(result.stderr.includes('pre-untracked.txt'), 'pre-existing untracked file should not be blamed').toBe(false);
  });
});

test('a failed git read on the checkout fails the run naming the git command and its error', () => {
  const plain = fs.mkdtempSync(path.join(os.tmpdir(), 'checkout-guard-nogit-'));
  try {
    const result = spawnSync(
      'bun',
      [checkoutGuardScript, '--', '--', 'bun', '-e', 'process.exit(0)'],
      { cwd: plain, env: { ...process.env, CLAUDE_PROJECT_DIR: plain }, encoding: 'utf8' }
    );

    expect(result.status, 'non-git checkout guard status').toBe(1);
    expect(result.stderr, 'git failure diagnostic').toContain('git');
    expect(result.stderr, 'git stderr should surface').toContain('repository');
  } finally {
    fs.rmSync(plain, { recursive: true, force: true });
  }
});

test('hooks:selftest runs under the checkout guard', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(sourceRoot, 'package.json'), 'utf8')) as {
    scripts: Record<string, string>;
  };

  expect(manifest.scripts['hooks:selftest'], 'hooks:selftest body').toBe(
    'bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json ./.claude/hooks/tests'
  );
});

});
