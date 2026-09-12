#!/usr/bin/env bun
/**
 * Log Route Validation Tests
 *
 * Validates the Route: line contract in validate-log-route.ts.
 */

import * as path from 'path';
import * as fs from 'fs';
import { assertEqual, assertContains } from './harness/asserts';
import { createTempProjectRoot } from './harness/temp-project-root';

const project = createTempProjectRoot('log-route-');
const tempRoot = project.root;

function writeSkill(name: string, frontmatter: string, subroutines: Record<string, string>): void {
  const skillDir = path.join(tempRoot, '.claude', 'skills', name);
  fs.mkdirSync(skillDir, { recursive: true });
  fs.writeFileSync(path.join(skillDir, 'SKILL.md'), frontmatter, 'utf8');
  for (const [id, rel] of Object.entries(subroutines)) {
    const file = path.join(skillDir, 'subroutines', rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, '# stub\n', 'utf8');
  }
}

// dev-test-skill: routes map + flat (phases/one.md) and nested (phases/two/SKILL.md) subroutines
writeSkill('dev-test-skill', `---
name: dev-test-skill
routes:
  default:
    - phases/one
    - phases/two
  quick:
    - phases/one
---
# stub
`, {
  'phases/one': 'phases/one.md',
  'phases/two': 'phases/two/SKILL.md'
});

// dev-nosub-skill: no subroutines dir, no routes -> whole-skill valid
writeSkill('dev-nosub-skill', `---
name: dev-nosub-skill
---
# stub
`, {});

const registry = require('../infrastructure/skill-registry') as typeof import('../infrastructure/skill-registry');
registry.invalidateCache();

const { validateLogRoute } = require('../validation/validate-log-route') as typeof import('../validation/validate-log-route');

let passed = 0;
let failed = 0;
const results: Array<{ name: string; status: string; error?: string }> = [];

function test(name: string, fn: () => void): void {
  try {
    fn();
    passed++;
    results.push({ name, status: 'PASS' });
    console.log(`  \u2713 ${name}`);
  } catch (e) {
    failed++;
    results.push({ name, status: 'FAIL', error: (e as Error).message });
    console.log(`  \u2717 ${name}`);
    console.log(`    Error: ${(e as Error).message}`);
  }
}

function logPath(skill: string): string {
  return path.join(tempRoot, '.spec', 'development', 'logs', skill, '2026-01-01-task.md');
}

function workspaceLogPath(skill: string): string {
  return path.join(tempRoot, '.spec', 'workspaces', 'ws-1', 'logs', 'development', skill, '2026-01-01-task.md');
}

function logContent(routeLine: string | null): string {
  const route = routeLine === null ? '' : `${routeLine}\n\n`;
  return `---
skill: dev-test-skill
status: success
---

# Execution Log: Run

${route}## Summary

Did the thing.

## Deliverables

- /.spec/development/deliverables/dev-test-skill/out.md
`;
}

console.log('\nLog Route Validation Tests');
console.log('='.repeat(50));

try {
  test('1. Non-log path no-ops', () => {
    const result = validateLogRoute(path.join(tempRoot, 'src', 'file.ts'), 'Route: bogus');
    assertEqual(result.allowed, true, 'Non-log path should be allowed');
  });

  test('2. Valid named route is allowed', () => {
    const result = validateLogRoute(logPath('dev-test-skill'), logContent('Route: default'));
    assertEqual(result.allowed, true, 'Declared route name should be allowed');
  });

  test('3. Valid local-plan is allowed (flat + nested resolution)', () => {
    const result = validateLogRoute(logPath('dev-test-skill'), logContent('Route: local-plan: phases/one, phases/two'));
    assertEqual(result.allowed, true, 'local-plan with resolvable ids should be allowed');
  });

  test('4. whole-skill allowed when skill has no subroutines dir', () => {
    const result = validateLogRoute(logPath('dev-nosub-skill'), logContent('Route: whole-skill'));
    assertEqual(result.allowed, true, 'whole-skill should be allowed without subroutines dir');
  });

  test('5. Missing Route line blocks with log-route-missing', () => {
    const result = validateLogRoute(logPath('dev-test-skill'), logContent(null));
    assertEqual(result.allowed, false, 'Missing Route line should block');
    assertContains(result.message ?? '', 'log-route-missing', 'Block should name log-route-missing');
  });

  test('6. Unknown route blocks with log-route-unknown and lists declared routes', () => {
    const result = validateLogRoute(logPath('dev-test-skill'), logContent('Route: bogus'));
    assertEqual(result.allowed, false, 'Unknown route should block');
    assertContains(result.message ?? '', 'log-route-unknown', 'Block should name log-route-unknown');
    assertContains(result.message ?? '', 'default', 'Message should list declared route names');
    assertContains(result.message ?? '', 'quick', 'Message should list declared route names');
  });

  test('7. Missing subroutine file blocks with log-route-file-missing naming the id', () => {
    const result = validateLogRoute(logPath('dev-test-skill'), logContent('Route: local-plan: phases/one, phases/missing'));
    assertEqual(result.allowed, false, 'Missing subroutine file should block');
    assertContains(result.message ?? '', 'log-route-file-missing', 'Block should name log-route-file-missing');
    assertContains(result.message ?? '', 'phases/missing', 'Message should name the missing id');
  });

  test('8. Unknown skill blocks with log-route-skill-unknown', () => {
    const result = validateLogRoute(logPath('dev-ghost-skill'), logContent('Route: default'));
    assertEqual(result.allowed, false, 'Unknown skill should block');
    assertContains(result.message ?? '', 'log-route-skill-unknown', 'Block should name log-route-skill-unknown');
  });

  test('9. whole-skill blocked when skill has subroutines and non-empty routes', () => {
    const result = validateLogRoute(logPath('dev-test-skill'), logContent('Route: whole-skill'));
    assertEqual(result.allowed, false, 'whole-skill should block when routes resolve non-empty');
  });

  test('10. Workspace log path without Route blocks with log-route-missing', () => {
    const result = validateLogRoute(workspaceLogPath('dev-test-skill'), logContent(null));
    assertEqual(result.allowed, false, 'Workspace log without Route line should block');
    assertContains(result.message ?? '', 'log-route-missing', 'Block should name log-route-missing');
  });

  test('11. Workspace log path with valid Route is allowed', () => {
    const result = validateLogRoute(workspaceLogPath('dev-test-skill'), logContent('Route: default'));
    assertEqual(result.allowed, true, 'Workspace log with declared route should be allowed');
  });

  test('12. Workspace log path with unknown route blocks with log-route-unknown', () => {
    const result = validateLogRoute(workspaceLogPath('dev-test-skill'), logContent('Route: bogus'));
    assertEqual(result.allowed, false, 'Workspace log with unknown route should block');
    assertContains(result.message ?? '', 'log-route-unknown', 'Block should name log-route-unknown');
    assertContains(result.message ?? '', 'default', 'Message should list declared routes for the named skill');
  });
} finally {
  project.cleanup();
}

console.log('\n' + '='.repeat(50));
console.log(`Log Route Validation Tests: ${passed} passed, ${failed} failed out of ${passed + failed} tests`);

if (failed > 0) {
  console.log('\nFailed tests:');
  results.filter(r => r.status === 'FAIL').forEach(r => {
    console.log(`  - ${r.name}: ${r.error}`);
  });
  process.exit(1);
} else {
  console.log('\nAll log route validation tests passed!');
  process.exit(0);
}
