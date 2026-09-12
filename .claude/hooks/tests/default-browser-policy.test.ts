#!/usr/bin/env bun

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { scanDefaultBrowserPolicy } from '../infrastructure/default-browser-policy';
import { test, expect } from 'bun:test';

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

