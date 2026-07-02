#!/usr/bin/env bun

import { scanDefaultBrowserPolicy } from '../infrastructure/default-browser-policy';
import { test, finish } from './harness/test-harness';
import { assert } from './harness/asserts';

console.log('\nDefault Browser Policy Tests');
console.log('='.repeat(50));

test('repo tree has zero default-browser-policy violations', () => {
  const result = scanDefaultBrowserPolicy(process.cwd());
  assert(result.violations.length === 0, `expected zero violations; got ${JSON.stringify(result.violations)}`);
  console.log(`    ${result.summary}`);
});

test('fixture path stays excluded during the normal scan', () => {
  const result = scanDefaultBrowserPolicy(process.cwd());
  assert(
    !result.violations.some(hit => hit.filePath === '.claude/hooks/tests/fixtures/bypass-case.md'),
    'fixture should stay excluded by the default allowlist'
  );
});

test('fixture is flagged when its allowlist entry is force-disabled for the selftest', () => {
  const result = scanDefaultBrowserPolicy(process.cwd(), {
    forceScanPaths: ['.claude/hooks/tests/fixtures/bypass-case.md'],
  });
  const hit = result.violations.find(violation => violation.filePath === '.claude/hooks/tests/fixtures/bypass-case.md');
  assert(hit !== undefined, `expected fixture violation; got ${JSON.stringify(result.violations)}`);
  assert(hit!.expectedReplacement.includes('connectors/browser-automation'), 'expected replacement should point at the connector');
});

finish();
