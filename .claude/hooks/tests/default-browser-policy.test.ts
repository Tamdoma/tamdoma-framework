#!/usr/bin/env bun

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { scanDefaultBrowserPolicy } from '../infrastructure/default-browser-policy';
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
  const result = scanDefaultBrowserPolicy(process.cwd());
  expect(result.violations.length === 0, `expected zero violations; got ${JSON.stringify(result.violations)}`).toBe(true);
  console.log(`    ${result.summary}`);
});

test('fixture path stays excluded during the normal scan', () => {
  const result = scanDefaultBrowserPolicy(process.cwd());
  expect(!result.violations.some(hit => hit.filePath === '.claude/hooks/tests/fixtures/bypass-case.md'), 'fixture should stay excluded by the default allowlist').toBe(true);
});

test('fixture is flagged when its allowlist entry is force-disabled for the selftest', () => {
  const result = scanDefaultBrowserPolicy(process.cwd(), {
    forceScanPaths: ['.claude/hooks/tests/fixtures/bypass-case.md'],
  });
  const hit = result.violations.find(violation => violation.filePath === '.claude/hooks/tests/fixtures/bypass-case.md');
  expect(hit !== undefined, `expected fixture violation; got ${JSON.stringify(result.violations)}`).toBe(true);
  expect(hit!.expectedReplacement.includes('connectors/browser-automation'), 'expected replacement should point at the connector').toBe(true);
});

test('synthetic root discovers every added scanner surface and both MCP schemas', () => {
  withScannerFixture('scanner-positive', rootDir => {
    const result = scanDefaultBrowserPolicy(rootDir);
    const violationPaths = new Set(result.violations.map(violation => violation.filePath));
    for (const expectedPath of [
      '.claude/workspaces/site/blueprints/red-team.md',
      '.claude/workspaces/site/scripts/red-team.ts',
      '.claude/scripts/red-team.ts',
      '.claude/browser-packs/red-team/pack.md',
      '.claude/docs/red-team.md',
      '.claude/docs/webfetch-prescription.md',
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

test('literal WebFetch declarations and prescriptions stay bounded to instruction surfaces', () => {
  withScannerFixture('scanner-positive', rootDir => {
    const result = scanDefaultBrowserPolicy(rootDir);
    const hits = result.violations.filter(violation => violation.filePath === '.claude/docs/webfetch-prescription.md');
    expect(hits.length === 2, `expected declaration and prescription hits; got ${JSON.stringify(hits)}`).toBe(true);
  });
  withScannerFixture('scanner-negative', rootDir => {
    const result = scanDefaultBrowserPolicy(rootDir);
    expect(!result.violations.some(violation => violation.filePath === '.claude/docs/webfetch-guidance.md'), 'prohibition and historical examples should stay clean').toBe(true);
  });
});

test('non-executable docs context and evidenced carve-outs remain clean', () => {
  withScannerFixture('scanner-negative', rootDir => {
    const result = scanDefaultBrowserPolicy(rootDir);
    expect(result.violations.length === 0, `expected clean negative fixture; got ${JSON.stringify(result.violations)}`).toBe(true);
  });
});

test('MCP boundary failures name the source registry path', () => {
  withScannerFixture('scanner-malformed', rootDir => {
    let message = '';
    try {
      scanDefaultBrowserPolicy(rootDir);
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
    scanDefaultBrowserPolicy(liveRoot);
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
      scanDefaultBrowserPolicy(rootDir);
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
        scanResult = scanDefaultBrowserPolicy(rootDir);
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
