/**
 * Log Route Validation Tests
 *
 * Validates the Route: line contract in validate-log-route.ts.
 */

import * as path from 'path';
import * as fs from 'fs';
import { afterAll, expect, test } from 'bun:test';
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
argument-kind: handoff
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

// dev-ws-skill: declares a non-empty whole-skill route with subroutines -> whole-skill valid
writeSkill('dev-ws-skill', `---
name: dev-ws-skill
argument-kind: handoff
routes:
  whole-skill:
    - phases/one
---
# stub
`, {
  'phases/one': 'phases/one.md'
});

// dev-nosub-skill: no subroutines dir, no routes -> whole-skill valid
writeSkill('dev-nosub-skill', `---
name: dev-nosub-skill
argument-kind: handoff
---
# stub
`, {});

const registry = require('../infrastructure/skill-registry') as typeof import('../infrastructure/skill-registry');
registry.invalidateCache();

const { validateLogRoute } = require('../validation/validate-log-route') as typeof import('../validation/validate-log-route');

function logPath(skill: string): string {
  return path.join(tempRoot, '.spec', 'development', 'logs', skill, '2026-01-01-task.md');
}

function workspaceLogPath(skill: string): string {
  return path.join(tempRoot, '.spec', 'workspaces', 'ws-1', 'logs', 'development', skill, '2026-01-01-task.md');
}

function logContent(routeLine: string | null, coverage: string | null = 'Coverage: complete'): string {
  const route = routeLine === null ? '' : `${routeLine}\n\n`;
  const coverageLine = coverage === null ? '' : `${coverage}\n`;
  return `---
skill: dev-test-skill
status: success
---

# Execution Log: Run

${route}## Summary

Did the thing.

${coverageLine}
## Deliverables

- /.spec/development/deliverables/dev-test-skill/out.md
`;
}

afterAll(() => {
  project.cleanup();
});

  test('1. Non-log path no-ops', () => {
    const result = validateLogRoute(path.join(tempRoot, 'src', 'file.ts'), 'Route: bogus');
    expect(result.allowed, 'Non-log path should be allowed').toBe(true);
  });

  test('2. Valid named route is allowed', () => {
    const result = validateLogRoute(logPath('dev-test-skill'), logContent('Route: default'));
    expect(result.allowed, 'Declared route name should be allowed').toBe(true);
  });

  test('3. Valid local-plan is allowed (flat + nested resolution)', () => {
    const result = validateLogRoute(logPath('dev-test-skill'), logContent('Route: local-plan: phases/one, phases/two'));
    expect(result.allowed, 'local-plan with resolvable ids should be allowed').toBe(true);
  });

  test('4. whole-skill allowed when skill has no subroutines dir', () => {
    const result = validateLogRoute(logPath('dev-nosub-skill'), logContent('Route: whole-skill'));
    expect(result.allowed, 'whole-skill should be allowed without subroutines dir').toBe(true);
  });

  test('5. Missing Route line blocks with log-route-missing', () => {
    const result = validateLogRoute(logPath('dev-test-skill'), logContent(null));
    expect(result.allowed, 'Missing Route line should block').toBe(false);
    expect(result.message ?? '', 'Block should name log-route-missing').toContain('log-route-missing');
  });

  test('6. Unknown route blocks with log-route-unknown and lists declared routes', () => {
    const result = validateLogRoute(logPath('dev-test-skill'), logContent('Route: bogus'));
    expect(result.allowed, 'Unknown route should block').toBe(false);
    expect(result.message ?? '', 'Block should name log-route-unknown').toContain('log-route-unknown');
    expect(result.message ?? '', 'Message should list declared route names').toContain('default');
    expect(result.message ?? '', 'Message should list declared route names').toContain('quick');
  });

  test('7. Missing subroutine file blocks with log-route-file-missing naming the id', () => {
    const result = validateLogRoute(logPath('dev-test-skill'), logContent('Route: local-plan: phases/one, phases/missing'));
    expect(result.allowed, 'Missing subroutine file should block').toBe(false);
    expect(result.message ?? '', 'Block should name log-route-file-missing').toContain('log-route-file-missing');
    expect(result.message ?? '', 'Message should name the missing id').toContain('phases/missing');
  });

  test('8. Unknown skill blocks with log-route-skill-unknown', () => {
    const result = validateLogRoute(logPath('dev-ghost-skill'), logContent('Route: default'));
    expect(result.allowed, 'Unknown skill should block').toBe(false);
    expect(result.message ?? '', 'Block should name log-route-skill-unknown').toContain('log-route-skill-unknown');
  });

  test('9. whole-skill resolves only the whole-skill route, never default', () => {
    const result = validateLogRoute(logPath('dev-test-skill'), logContent('Route: whole-skill'));
    expect(result.allowed, 'whole-skill should resolve empty and be allowed when undeclared').toBe(true);
  });

  test('9b. whole-skill blocked when declared and resolving non-empty', () => {
    const result = validateLogRoute(logPath('dev-ws-skill'), logContent('Route: whole-skill'));
    expect(result.allowed, 'whole-skill should block when the declared route resolves non-empty').toBe(false);
    expect(result.message ?? '', 'Block should name log-route-unknown').toContain('log-route-unknown');
  });

  test('10. Workspace log path without Route blocks with log-route-missing', () => {
    const result = validateLogRoute(workspaceLogPath('dev-test-skill'), logContent(null));
    expect(result.allowed, 'Workspace log without Route line should block').toBe(false);
    expect(result.message ?? '', 'Block should name log-route-missing').toContain('log-route-missing');
  });

  test('11. Workspace log path with valid Route is allowed', () => {
    const result = validateLogRoute(workspaceLogPath('dev-test-skill'), logContent('Route: default'));
    expect(result.allowed, 'Workspace log with declared route should be allowed').toBe(true);
  });

  test('12. Workspace log path with unknown route blocks with log-route-unknown', () => {
    const result = validateLogRoute(workspaceLogPath('dev-test-skill'), logContent('Route: bogus'));
    expect(result.allowed, 'Workspace log with unknown route should block').toBe(false);
    expect(result.message ?? '', 'Block should name log-route-unknown').toContain('log-route-unknown');
    expect(result.message ?? '', 'Message should list declared routes for the named skill').toContain('default');
  });

  test('13. Missing Coverage line blocks with log-coverage-missing', () => {
    const result = validateLogRoute(logPath('dev-test-skill'), logContent('Route: default', null));
    expect(result.allowed, 'Missing Coverage line should block').toBe(false);
    expect(result.message ?? '', 'Block should name log-coverage-missing').toContain('log-coverage-missing');
  });

  test('14. Coverage: complete is allowed', () => {
    const result = validateLogRoute(logPath('dev-test-skill'), logContent('Route: default', 'Coverage: complete'));
    expect(result.allowed, 'Coverage: complete should be allowed').toBe(true);
  });

  test('15. Empty Coverage value blocks with log-coverage-shape', () => {
    const result = validateLogRoute(logPath('dev-test-skill'), logContent('Route: default', 'Coverage:'));
    expect(result.allowed, 'Empty Coverage value should block').toBe(false);
    expect(result.message ?? '', 'Block should name log-coverage-shape').toContain('log-coverage-shape');
  });

  test('16. Two Coverage lines block with log-coverage-shape', () => {
    const result = validateLogRoute(logPath('dev-test-skill'), logContent('Route: default', 'Coverage: complete\nCoverage: complete'));
    expect(result.allowed, 'Two Coverage lines should block').toBe(false);
    expect(result.message ?? '', 'Block should name log-coverage-shape').toContain('log-coverage-shape');
  });

  test('17. Unknown Coverage value blocks with log-coverage-shape', () => {
    const result = validateLogRoute(logPath('dev-test-skill'), logContent('Route: default', 'Coverage: bogus'));
    expect(result.allowed, 'Unknown Coverage value should block').toBe(false);
    expect(result.message ?? '', 'Block should name log-coverage-shape').toContain('log-coverage-shape');
  });

  test('18. Non-empty line after Coverage inside Summary blocks with log-coverage-not-last', () => {
    const result = validateLogRoute(logPath('dev-test-skill'), logContent('Route: default', 'Coverage: complete\nTrailing line'));
    expect(result.allowed, 'Coverage not last inside Summary should block').toBe(false);
    expect(result.message ?? '', 'Block should name log-coverage-not-last').toContain('log-coverage-not-last');
  });

  test('19. Coverage: residue with an obligation is allowed', () => {
    const result = validateLogRoute(logPath('dev-test-skill'), logContent('Route: default', 'Coverage: residue: header checks'));
    expect(result.allowed, 'Coverage: residue with an obligation should be allowed').toBe(true);
  });

  test('20. Coverage line outside the Summary region blocks with log-coverage-missing', () => {
    const result = validateLogRoute(logPath('dev-test-skill'), logContent('Route: default\n\nCoverage: complete', null));
    expect(result.allowed, 'Coverage before ## Summary should block').toBe(false);
    expect(result.message ?? '', 'Block should name log-coverage-missing').toContain('log-coverage-missing');
  });
