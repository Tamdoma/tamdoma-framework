#!/usr/bin/env bun

import { execFileSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { detectScanIdentity, scanDefaultBrowserPolicy } from '../infrastructure/default-browser-policy';
import { ReleaseIdentityMissing } from '../../skills/admin-factory-update/scripts/run-factory-update';
import { test, expect, spyOn } from 'bun:test';

console.log('\nDefault Browser Policy Tests');
console.log('='.repeat(50));

function withScannerFixture(name: string, run: (rootDir: string) => void): void {
  const rootDir = fs.mkdtempSync(path.join(os.tmpdir(), 'default-browser-policy-'));
  const fixtureDir = path.join(__dirname, 'fixtures', 'browser-policy', name);
  fs.cpSync(fixtureDir, rootDir, { recursive: true });
  try {
    run(rootDir);
  } finally {
    fs.rmSync(rootDir, { recursive: true, force: true });
  }
}

test('repo tree has zero default-browser-policy violations', () => {
  const result = scanDefaultBrowserPolicy(process.cwd(), { identity: detectScanIdentity(process.cwd()) });
  expect(result.violations.length === 0, `expected zero violations; got ${JSON.stringify(result.violations)}`).toBe(true);
  console.log(`    ${result.summary}`);
});

test('fixture path stays excluded during the normal scan', () => {
  const result = scanDefaultBrowserPolicy(process.cwd(), { identity: 'source' });
  expect(!result.violations.some(hit => hit.filePath === '.claude/hooks/tests/fixtures/bypass-case.md'), 'fixture should stay excluded by the default allowlist').toBe(true);
});

test('fixture is flagged when its allowlist entry is force-disabled for the selftest', () => {
  const result = scanDefaultBrowserPolicy(process.cwd(), {
    identity: 'source',
    forceScanPaths: ['.claude/hooks/tests/fixtures/bypass-case.md'],
  });
  const hit = result.violations.find(violation => violation.filePath === '.claude/hooks/tests/fixtures/bypass-case.md');
  expect(hit !== undefined, `expected fixture violation; got ${JSON.stringify(result.violations)}`).toBe(true);
  expect(hit!.expectedReplacement.includes('connectors/browser-automation'), 'expected replacement should point at the connector').toBe(true);
});

test('synthetic root discovers every added scanner surface and both MCP schemas', () => {
  withScannerFixture('scanner-positive', rootDir => {
    const result = scanDefaultBrowserPolicy(rootDir, { identity: 'source' });
    const violationPaths = new Set(result.violations.map(violation => violation.filePath));
    for (const expectedPath of [
      '.claude/workspaces/site/blueprints/red-team.md',
      '.claude/workspaces/site/scripts/red-team.ts',
      '.claude/scripts/red-team.ts',
      '.claude/browser-packs/red-team/pack.md',
      '.claude/docs/red-team.md',
      '.claude/mcp-tools.json',
      '.mcp.json',
    ]) {
      expect(violationPaths.has(expectedPath), `expected discovery violation for ${expectedPath}`).toBe(true);
    }
    const rootMcpViolation = result.violations.find(violation => violation.filePath === '.mcp.json');
    expect(rootMcpViolation !== undefined, 'expected generic-key MCP execution shape to name .mcp.json').toBe(true);
    expect(rootMcpViolation!.lineContent.includes('"devtools"'), 'expected generic MCP key in the source-path violation').toBe(true);
  });
});

test('hero-first-paint gate is allowlisted and reported as a sanctioned exception', () => {
  const result = scanDefaultBrowserPolicy(process.cwd(), { identity: 'source' });
  const gatePath = '.claude/skills/dev-build-astro/scripts/verify-first-paint.js';
  expect(fs.existsSync(path.join(process.cwd(), gatePath)), 'gate script missing').toBe(true);
  expect(!result.violations.some(v => v.filePath === gatePath),
    'allowlisted gate script produced a violation').toBe(true);
  expect(result.sanctioned.some(hit => hit.filePath === gatePath && hit.doc === '.claude/docs/browser-default.md#documented-exceptions'),
    `sanctioned output should name the gate and its doc entry; got ${JSON.stringify(result.sanctioned)}`).toBe(true);
  expect(result.summary.includes(gatePath),
    `summary should name the sanctioned gate; got ${result.summary}`).toBe(true);
});

test('playwright control code outside the documented exception still violates', () => {
  withScannerFixture('scanner-positive', rootDir => {
    const target = path.join(rootDir, '.claude', 'skills', 'dev-build-astro', 'scripts', 'verify-copycat.js');
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(path.join(__dirname, 'fixtures', 'browser-policy', 'copycat-playwright.js'), target);
    const result = scanDefaultBrowserPolicy(rootDir, { identity: 'source' });
    const hit = result.violations.find(v => v.filePath === '.claude/skills/dev-build-astro/scripts/verify-copycat.js');
    expect(hit !== undefined,
      `expected copycat playwright file flagged; got ${JSON.stringify(result.violations)}`).toBe(true);
  });
});

test('literal WebFetch declarations and prescriptions are allowed', () => {
  withScannerFixture('scanner-positive', rootDir => {
    const result = scanDefaultBrowserPolicy(rootDir, { identity: 'source' });
    const hits = result.violations.filter(violation => violation.filePath === '.claude/docs/webfetch-prescription.md');
    expect(hits.length === 0, `expected no WebFetch prescription hits; got ${JSON.stringify(hits)}`).toBe(true);
  });
  withScannerFixture('scanner-negative', rootDir => {
    const result = scanDefaultBrowserPolicy(rootDir, { identity: 'source' });
    expect(!result.violations.some(violation => violation.filePath === '.claude/docs/webfetch-guidance.md'), 'prohibition and historical examples should stay clean').toBe(true);
  });
});

test('non-executable docs context and evidenced carve-outs remain clean', () => {
  withScannerFixture('scanner-negative', rootDir => {
    const result = scanDefaultBrowserPolicy(rootDir, { identity: 'source' });
    expect(result.violations.length === 0, `expected clean negative fixture; got ${JSON.stringify(result.violations)}`).toBe(true);
  });
});

test('MCP boundary failures name the source registry path', () => {
  withScannerFixture('scanner-malformed', rootDir => {
    let message = '';
    try {
      scanDefaultBrowserPolicy(rootDir, { identity: 'source' });
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message.includes('.mcp.json: invalid JSON'), `expected path-specific parse failure; got ${message}`).toBe(true);
  });
});


test('each scan root is walked exactly once on the live repo and at most once on fixtures', () => {
  const roots = ['skills', 'hooks', 'workflow', 'browser-packs', 'workspaces', 'scripts', 'docs'];
  const liveRoot = process.cwd();
  const liveSpy = spyOn(fs, 'readdirSync');
  let liveCalls: string[] = [];
  try {
    scanDefaultBrowserPolicy(liveRoot, { identity: detectScanIdentity(liveRoot) });
    liveCalls = (liveSpy.mock.calls as unknown as [string][]).map(call => call[0]);
  } finally {
    liveSpy.mockRestore();
  }
  for (const name of roots) {
    const expected = path.join(liveRoot, '.claude', name);
    const count = liveCalls.filter(dir => dir === expected).length;
    expect(count === 1, 'expected ' + name + ' walked once on live repo; got ' + count).toBe(true);
  }
  withScannerFixture('scanner-positive', rootDir => {
    const fixtureSpy = spyOn(fs, 'readdirSync');
    let fixtureCalls: string[] = [];
    try {
      scanDefaultBrowserPolicy(rootDir, { identity: 'source' });
      fixtureCalls = (fixtureSpy.mock.calls as unknown as [string][]).map(call => call[0]);
    } finally {
      fixtureSpy.mockRestore();
    }
    for (const name of roots) {
      const expected = path.join(rootDir, '.claude', name);
      const count = fixtureCalls.filter(dir => dir === expected).length;
      expect(count <= 1, 'expected ' + name + ' walked at most once on fixture; got ' + count).toBe(true);
    }
  });
});

function violationSignature(violation: { filePath: string; lineNumber: number; expectedReplacement: string }): string {
  return violation.filePath + ':' + violation.lineNumber + ' -> ' + violation.expectedReplacement;
}

test('fixture scans match the captured file set and violation signatures', () => {
  const snapshotPath = path.join(__dirname, 'fixtures', 'browser-policy', 'scan-snapshot.json');
  const snapshot = JSON.parse(fs.readFileSync(snapshotPath, 'utf8')) as Record<string, { scannedFiles: string[]; violations: Array<{ filePath: string; lineNumber: number; expectedReplacement: string }>; filesScanned: number }>;
  for (const fixtureName of ['scanner-positive', 'scanner-negative']) {
    withScannerFixture(fixtureName, rootDir => {
      const spy = spyOn(fs, 'readFileSync');
      let scannedFiles: string[] = [];
      let scanResult: ReturnType<typeof scanDefaultBrowserPolicy> | undefined = undefined;
      try {
        scanResult = scanDefaultBrowserPolicy(rootDir, { identity: 'source' });
        scannedFiles = (spy.mock.calls as unknown as [string][]).map(call => {
          const p = call[0];
          if (typeof p === 'string' && p.startsWith(rootDir + path.sep)) {
            return path.relative(rootDir, p).split(path.sep).join('/');
          }
          return String(p);
        });
      } finally {
        spy.mockRestore();
      }
      const expected = snapshot[fixtureName];
      expect(scannedFiles).toEqual(expected.scannedFiles);
      expect(scanResult!.violations.map(violationSignature)).toEqual(expected.violations.map(violationSignature));
      expect(scanResult!.filesScanned).toBe(expected.filesScanned);
    });
  }
});

// --- Consumer fixtures: git scratch repos in os.tmpdir(), never in this repo.

type GitTryResult = { ok: boolean; stdout: string; stderr: string; status: number | null };

type ExecFailure = Error & { status?: number | null; stdout?: string | null; stderr?: string | null };

const gitTry = (cwd: string, args: readonly string[]): GitTryResult => {
  try {
    const stdout = execFileSync('git', args as string[], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    return { ok: true, stdout, stderr: '', status: 0 };
  } catch (error) {
    const failure = error as ExecFailure;
    return {
      ok: false,
      stdout: failure.stdout === undefined || failure.stdout === null ? '' : String(failure.stdout),
      stderr: failure.stderr === undefined || failure.stderr === null ? '' : String(failure.stderr),
      status: failure.status === undefined ? null : failure.status,
    };
  }
};

const git = (cwd: string, args: readonly string[]): string => {
  const result = gitTry(cwd, args);
  if (!result.ok) {
    throw new Error('git ' + args.join(' ') + ' failed (status ' + String(result.status) + '): ' + result.stderr.slice(0, 2000));
  }
  return result.stdout.trim();
};

const commitAll = (cwd: string, message: string): string => {
  git(cwd, ['add', '-A']);
  git(cwd, ['commit', '-m', message]);
  return git(cwd, ['rev-parse', 'HEAD']);
};

const writeFixtureFile = (root: string, repoRelativePath: string, content: string): void => {
  const target = path.join(root, repoRelativePath);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content);
};

function withConsumerRepo(run: (rootDir: string) => void): void {
  const rootDir = fs.mkdtempSync(path.join(os.tmpdir(), 'default-browser-policy-consumer-'));
  try {
    execFileSync('git', ['init', '-b', 'main'], { cwd: rootDir, stdio: ['ignore', 'pipe', 'pipe'] });
    git(rootDir, ['config', 'user.email', 'fixtures@example.com']);
    git(rootDir, ['config', 'user.name', 'Fixture Runner']);
    git(rootDir, ['config', 'core.autocrlf', 'false']);
    git(rootDir, ['config', 'commit.gpgsign', 'false']);
    run(rootDir);
  } finally {
    fs.rmSync(rootDir, { recursive: true, force: true });
  }
}

// The relay path is joined at runtime so this source file stays clean under
// the policy scan it exercises.
const RELAY_DOC_LINE = 'See ' + ['.claude', 'services', 'browser-automation', 'relay.md'].join('/') + ' for the old path.';

test('consumer scan routes consumer-only relay docs to migration findings and keeps shipped-file hits blocking', () => {
  withConsumerRepo(rootDir => {
    writeFixtureFile(rootDir, '.claude/docs/shipped.md', '# Shipped doc\n\n' + RELAY_DOC_LINE + '\n');
    writeFixtureFile(rootDir, '.claude/docs/clean.md', '# Clean doc\n\nNothing browser related here.\n');
    const installedSha = commitAll(rootDir, 'v1 installed tree');
    writeFixtureFile(rootDir, '.claude/docs/legacy-unchanged.md', '# Legacy doc\n\n' + RELAY_DOC_LINE + '\n');
    writeFixtureFile(rootDir, '.claude/docs/legacy-changed.md', '# Changed doc\n\n' + RELAY_DOC_LINE + '\n');
    commitAll(rootDir, 'v2 consumer-only docs');
    writeFixtureFile(rootDir, '.claude/docs/legacy-changed.md', '# Changed doc\n\nConsumer edited prose.\n\n' + RELAY_DOC_LINE + '\n');
    commitAll(rootDir, 'v3 consumer edits a consumer-only doc');
    writeFixtureFile(rootDir, '.claude/installed-release', installedSha + '\n');
    const result = scanDefaultBrowserPolicy(rootDir, { identity: 'consumer' });
    expect(result.violations.map(violation => violation.filePath)).toEqual(['.claude/docs/shipped.md']);
    const findingPaths = result.migrationFindings.map(finding => finding.filePath).sort();
    expect(findingPaths).toEqual(['.claude/docs/legacy-changed.md', '.claude/docs/legacy-unchanged.md']);
    for (const finding of result.migrationFindings) {
      expect(finding.expectedReplacement.includes('connectors/browser-automation'), 'expected connector replacement; got ' + JSON.stringify(finding)).toBe(true);
    }
  });
});

test('consumer scan without a readable installed-release marker throws ReleaseIdentityMissing', () => {
  for (const [label, marker] of [['absent marker', null], ['garbage marker', 'not-a-sha']] as const) {
    withConsumerRepo(rootDir => {
      writeFixtureFile(rootDir, '.claude/docs/plain.md', '# Plain\n');
      commitAll(rootDir, 'seed');
      if (marker !== null) {
        writeFixtureFile(rootDir, '.claude/installed-release', marker + '\n');
      }
      let thrown: unknown;
      try {
        scanDefaultBrowserPolicy(rootDir, { identity: 'consumer' });
      } catch (error) {
        thrown = error;
      }
      expect(thrown instanceof ReleaseIdentityMissing, label + ' should raise ReleaseIdentityMissing; got ' + String(thrown)).toBe(true);
    });
  }
});

test('consumer scan with an unreadable marker throws ReleaseIdentityMissing', () => {
  withConsumerRepo(rootDir => {
    fs.mkdirSync(path.join(rootDir, '.claude', 'installed-release'), { recursive: true });
    expect(() => scanDefaultBrowserPolicy(rootDir, { identity: 'consumer' })).toThrow(ReleaseIdentityMissing);
  });
});
