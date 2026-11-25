/**
 * Log Route Validation Tests (log-facts-reader)
 *
 * The gate judges the proposed log bytes, not the disk revision. Pending-write
 * semantics are proven by spawning `bun .claude/hooks/index.ts` with real
 * PreToolUse Write/Edit payloads after opening a declared-output window and
 * writing the handoff JSON in the temp project root. Pure-function cases keep
 * path classification and the whole-skill rule.
 */

import { spawnSync } from 'child_process';
import * as path from 'path';
import * as fs from 'fs';
import { afterAll, describe, expect, test } from 'bun:test';
import { createTempProjectRoot } from './harness/temp-project-root';

const SOURCE_ROOT = path.resolve(__dirname, '../../..');
const project = createTempProjectRoot('log-route-');
const tempRoot = project.root;

// index.ts ensureSpecExists seeds .spec/ from .claude/workflow/.spec-template.
for (const subtree of ['workflow', 'schemas']) {
  fs.cpSync(
    path.join(SOURCE_ROOT, '.claude', subtree),
    path.join(tempRoot, '.claude', subtree),
    { recursive: true }
  );
}

function writeSkill(name: string, frontmatter: string, subroutines: Record<string, string>): void {
  const skillDir = path.join(tempRoot, '.claude', 'skills', name);
  fs.mkdirSync(skillDir, { recursive: true });
  fs.writeFileSync(path.join(skillDir, 'SKILL.md'), frontmatter, 'utf8');
  for (const [rel] of Object.entries(subroutines)) {
    const file = path.join(skillDir, 'subroutines', rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, '# stub\n', 'utf8');
  }
}

// dev-test-skill: routes map + flat (phases/one.md) and nested (phases/two/SKILL.md) subroutines
writeSkill('dev-test-skill', `---
name: dev-test-skill
argument-kind: handoff
output-type: log
routes:
  default:
    - phases/one
    - phases/two
  quick:
    - phases/one
---
# stub
`, {
  'phases/one.md': 'phases/one.md',
  'phases/two/SKILL.md': 'phases/two/SKILL.md'
});

// dev-ws-skill: declares a non-empty whole-skill route with subroutines -> whole-skill invalid
writeSkill('dev-ws-skill', `---
name: dev-ws-skill
argument-kind: handoff
output-type: log
routes:
  whole-skill:
    - phases/one
---
# stub
`, {
  'phases/one.md': 'phases/one.md'
});

// dev-nosub-skill: no subroutines dir, no routes -> whole-skill valid
writeSkill('dev-nosub-skill', `---
name: dev-nosub-skill
argument-kind: handoff
output-type: log
---
# stub
`, {});

// dev-bad-route-skill: declares a route entry with no subroutine file
writeSkill('dev-bad-route-skill', `---
name: dev-bad-route-skill
argument-kind: handoff
output-type: log
routes:
  default:
    - phases/ghost
---
# stub
`, {});

// dev-batch-skill: parent skill carries the subroutines a batch worker may plan
writeSkill('dev-parent-skill', `---
name: dev-parent-skill
---
# stub
`, {
  'targeted/unit-kind-one.md': 'targeted/unit-kind-one.md'
});
writeSkill('dev-batch-skill', `---
name: dev-batch-skill
batch:
  parent: dev-parent-skill
---
# stub
`, {});

const skillRegistry = require('../infrastructure/skill-registry') as typeof import('../infrastructure/skill-registry');
skillRegistry.invalidateCache();

const { validateLogRoute } = require('../validation/validate-log-route') as typeof import('../validation/validate-log-route');
const { openDeclaredOutputWindow } = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
const { TEST_SPEC_ROOT_ENV, normalizeRepoRelative } = require('../infrastructure/paths') as typeof import('../infrastructure/paths');

afterAll(() => {
  project.cleanup();
});

function hookEnv(): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env, CLAUDE_PROJECT_DIR: tempRoot, TAMDOMA_TEST_MODE: 'true' };
  env[TEST_SPEC_ROOT_ENV] = path.join(tempRoot, '.spec');
  return env;
}

function runHook(toolInput: Record<string, unknown>, toolName: 'Write' | 'Edit' = 'Write', agentId?: string): ReturnType<typeof spawnSync> {
  return spawnSync('bun', [path.join(SOURCE_ROOT, '.claude', 'hooks', 'index.ts')], {
    cwd: SOURCE_ROOT,
    input: JSON.stringify({ tool_name: toolName, tool_input: toolInput, ...(agentId === undefined ? {} : { agent_id: agentId }) }),
    encoding: 'utf8',
    timeout: 60000,
    env: hookEnv()
  });
}

function runWrite(logPath: string, content: string, agentId?: string): ReturnType<typeof spawnSync> {
  return runHook({ file_path: logPath, content }, 'Write', agentId);
}

function runEdit(logPath: string, oldString: string, newString: string): ReturnType<typeof spawnSync> {
  return runHook({ file_path: logPath, old_string: oldString, new_string: newString }, 'Edit');
}

function hookOutput(result: ReturnType<typeof spawnSync>): string {
  return `${result.stdout || ''}${result.stderr || ''}`;
}

function logRelPath(skill: string, name: string): string {
  return `.spec/development/logs/${skill}/2026-10-07-${name}.md`;
}

interface DispatchOptions {
  route?: string;
  unitIds?: string[];
}

// Writes the handoff JSON and opens the declared-output window plus a
// skill_dispatches record so logFactsContextForLogPath resolves the log path.
function dispatchLog(skill: string, id: string, opts: DispatchOptions = {}): { logPath: string; handoffPath: string } {
  const logPath = logRelPath(skill, id);
  const handoffRel = `.spec/orchestrator/handoffs/${id}.json`;
  const handoff: Record<string, unknown> = {
    id,
    skill,
    mode: 'direct',
    inputs: {},
    outputs: { log_path: `/${logPath}` }
  };
  if (opts.route !== undefined) handoff.route = opts.route;
  if (opts.unitIds !== undefined) {
    handoff.work = { items: opts.unitIds.map((unit_id) => ({ unit_id })) };
  }
  const handoffAbs = path.join(tempRoot, handoffRel);
  fs.mkdirSync(path.dirname(handoffAbs), { recursive: true });
  fs.writeFileSync(handoffAbs, JSON.stringify(handoff, null, 2), 'utf8');
  openDeclaredOutputWindow(normalizeRepoRelative(handoffRel), {
    handoff_path: handoffRel,
    exact_paths: [logPath],
    directory_roots: []
  }, Date.now(), { session_id: 't', skill, log_path: logPath });
  return { logPath, handoffPath: handoffRel };
}

function writeDiskLog(rel: string, content: string): void {
  const abs = path.join(tempRoot, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content, 'utf8');
}

function factsFrontmatter(extra = ''): string {
  return `---
skill: dev-test-skill
result: DONE
status: success
coverage: complete${extra ? `\n${extra}` : ''}
---

# Log
`;
}

function readFixture(name: string): string {
  return fs.readFileSync(
    path.join(SOURCE_ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'log-facts', name),
    'utf8'
  );
}

describe('pending-bytes gate through index.ts', () => {
  test('criterion 1: first Write of a valid-facts log is allowed while no file exists on disk', () => {
    const { logPath } = dispatchLog('dev-test-skill', 'first-write', { route: 'default' });
    expect(fs.existsSync(path.join(tempRoot, logPath)), 'precondition: no log on disk').toBe(false);
    const result = runWrite(logPath, factsFrontmatter());
    expect(result.status, `expected allow: ${hookOutput(result)}`).toBe(0);
  });

  test('criterion 2: Edit degrading valid facts is blocked although the disk revision is valid', () => {
    const { logPath } = dispatchLog('dev-test-skill', 'corrupt-edit');
    writeDiskLog(logPath, factsFrontmatter());
    const result = runEdit(logPath, 'coverage: complete', 'coverage:\n  residue: []');
    expect(result.status, 'expected block').toBe(2);
    const out = hookOutput(result);
    expect(out).toContain('log-facts-unresolved');
    expect(out).toContain('coverage');
  });

  test('criterion 3: Edit repairing an invalid disk log is allowed', () => {
    const { logPath } = dispatchLog('dev-test-skill', 'repair-edit');
    writeDiskLog(logPath, `---
skill: dev-test-skill
result: DONE
status: success
---

# Log
`);
    const result = runEdit(logPath, 'status: success', 'status: success\ncoverage: complete');
    expect(result.status, `expected allow: ${hookOutput(result)}`).toBe(0);
  });

  test('criterion 4: Write missing a dispatched unit id is blocked naming the id', () => {
    const { logPath } = dispatchLog('dev-test-skill', 'missing-unit', { unitIds: ['u1', 'u2'] });
    const content = factsFrontmatter('units:\n  - { unit_id: u1, result: done }');
    const result = runWrite(logPath, content);
    expect(result.status, 'expected block').toBe(2);
    const out = hookOutput(result);
    expect(out).toContain('log-facts-unresolved');
    expect(out).toContain('u2');
  });

  test('criterion 4: Write adding an undispatched unit id is blocked naming the id', () => {
    const { logPath } = dispatchLog('dev-test-skill', 'extra-unit', { unitIds: ['u1'] });
    const content = factsFrontmatter('units:\n  - { unit_id: u1, result: done }\n  - { unit_id: u9, result: done }');
    const result = runWrite(logPath, content);
    expect(result.status, 'expected block').toBe(2);
    expect(hookOutput(result)).toContain('u9');
  });

  test('criterion 5: a units[].result outside done|failed|not_run is blocked naming the value', () => {
    const { logPath } = dispatchLog('dev-test-skill', 'bad-unit-result', { unitIds: ['u1'] });
    const content = factsFrontmatter('units:\n  - { unit_id: u1, result: partial }');
    const result = runWrite(logPath, content);
    expect(result.status, 'expected block').toBe(2);
    const out = hookOutput(result);
    expect(out).toContain('partial');
    expect(out).toContain('u1');
  });

  test('criterion 6: #136 compact batch body with valid facts is allowed', () => {
    const { logPath } = dispatchLog('dev-test-skill', 'batch-136', { route: 'whole-skill', unitIds: ['u1', 'u2', 'u3'] });
    const result = runWrite(logPath, readFixture('batch-136.md'));
    expect(result.status, `expected allow: ${hookOutput(result)}`).toBe(0);
  });

  test('criterion 6: #142-style free-prose body with valid facts is allowed', () => {
    const { logPath } = dispatchLog('dev-test-skill', 'slot-audit-142', { route: 'default' });
    const result = runWrite(logPath, readFixture('slot-audit-142.md'));
    expect(result.status, `expected allow: ${hookOutput(result)}`).toBe(0);
  });

  test('criterion 6: old-format body is allowed through the conversion boundary', () => {
    const { logPath } = dispatchLog('dev-test-skill', 'old-format');
    const result = runWrite(logPath, readFixture('old-format.md'));
    expect(result.status, `expected allow: ${hookOutput(result)}`).toBe(0);
  });

  test('criterion 6: a log in neither format is blocked', () => {
    const { logPath } = dispatchLog('dev-test-skill', 'neither-format');
    const result = runWrite(logPath, readFixture('neither-format.md'));
    expect(result.status, 'expected block').toBe(2);
    const out = hookOutput(result);
    expect(out).toContain('log-facts-unresolved');
    expect(out).toContain('neither');
  });

  test('contradictory facts are blocked naming the fact', () => {
    const { logPath } = dispatchLog('dev-test-skill', 'contradictory');
    const result = runWrite(logPath, readFixture('contradictory.md'));
    expect(result.status, 'expected block').toBe(2);
    const out = hookOutput(result);
    expect(out).toContain('result');
    expect(out).toContain('status');
    expect(out).toContain('partial');
  });

  test('log path with no dispatched handoff context is blocked', () => {
    const result = runWrite(logRelPath('dev-test-skill', 'no-context'), factsFrontmatter());
    expect(result.status, 'expected block').toBe(2);
    expect(hookOutput(result)).toContain('log-facts-context-missing');
  });

  test('criterion 7: context route naming an unresolvable subroutine id blocks with log-route-file-missing', () => {
    const { logPath } = dispatchLog('dev-bad-route-skill', 'ghost-entry', { route: 'default' });
    const content = `---
skill: dev-bad-route-skill
result: DONE
status: success
coverage: complete
---

# Log
`;
    const result = runWrite(logPath, content);
    expect(result.status, 'expected block').toBe(2);
    const out = hookOutput(result);
    expect(out).toContain('log-route-file-missing');
    expect(out).toContain('phases/ghost');
  });

  test('criterion 7: local_plans id with no subroutine file blocks with log-route-file-missing', () => {
    const { logPath } = dispatchLog('dev-test-skill', 'ghost-plan');
    const content = factsFrontmatter('local_plans:\n  - phases/ghost');
    const result = runWrite(logPath, content);
    expect(result.status, 'expected block').toBe(2);
    const out = hookOutput(result);
    expect(out).toContain('log-route-file-missing');
    expect(out).toContain('phases/ghost');
  });

  test('batch skill local_plans accepts ids from its batch.parent subroutines', () => {
    const { logPath } = dispatchLog('dev-batch-skill', 'parent-plan');
    // log-facts requires the log's skill to match the dispatched skill, so
    // factsFrontmatter's dev-test-skill header cannot be reused here.
    const content = `---
skill: dev-batch-skill
result: DONE
status: success
coverage: complete
local_plans:
  - targeted/unit-kind-one
---

# Log
`;
    // A skill output write is only admitted as a dispatched agent inside
    // its declared window; the hook resolves agentId from the stdin payload.
    const result = runWrite(logPath, content, 'agent-parent-plan');
    expect(result.status, 'Write of a batch parent subroutine plan is allowed: ' + hookOutput(result)).toBe(0);
  });
  test('script-outcome-sidecar: free-text Write to the body of a log with a valid sidecar is allowed', () => {
    const { logPath } = dispatchLog('dev-test-skill', 'sidecar-free-write');
    writeDiskLog(logPath, '# content-verify net-2026-09\n\n## Summary\n\nverdict: pass\n');
    writeDiskLog(logPath + '.facts.yaml', 'skill: dev-test-skill\nresult: DONE\ncoverage: complete\nhandoff_id: sidecar-free-write\n');
    const result = runWrite(logPath, '# session notes\n\nthe verdict file was missing on the first pass; reran after seeding it.\n');
    expect(result.status, `expected allow: ${hookOutput(result)}`).toBe(0);
  });

  test('script-outcome-sidecar: Edit appending prose to a log with a valid sidecar is allowed', () => {
    const { logPath } = dispatchLog('dev-test-skill', 'sidecar-free-edit');
    writeDiskLog(logPath, '# content-verify\n\nverdict: fail\n');
    writeDiskLog(logPath + '.facts.yaml', 'skill: dev-test-skill\nresult: DONE\ncoverage: complete\nhandoff_id: sidecar-free-edit\n');
    const result = runEdit(logPath, 'verdict: fail', 'verdict: fail\n\nnotes: the two page findings route to paragraphs repairs.');
    expect(result.status, `expected allow: ${hookOutput(result)}`).toBe(0);
  });

  test('script-outcome-sidecar: the same free-text Write without a sidecar is still blocked', () => {
    const { logPath } = dispatchLog('dev-test-skill', 'sidecar-negative');
    writeDiskLog(logPath, '# content-verify\n');
    const result = runWrite(logPath, '# session notes\n\nfree prose with no facts at all\n');
    expect(result.status, 'expected block').toBe(2);
    expect(hookOutput(result)).toContain('log-facts-unresolved');
  });

  test('script-outcome-sidecar: a handoff-id-mismatched sidecar falls through to body parsing', () => {
    const { logPath } = dispatchLog('dev-test-skill', 'sidecar-mismatch');
    writeDiskLog(logPath, '# content-verify\n');
    writeDiskLog(logPath + '.facts.yaml', 'skill: dev-test-skill\nresult: DONE\ncoverage: complete\nhandoff_id: some-earlier-attempt\n');
    const result = runWrite(logPath, '# session notes\n\nfree prose with no facts at all\n');
    expect(result.status, 'expected block').toBe(2);
    expect(hookOutput(result)).toContain('log-facts-unresolved');
  });
});

describe('kept function checks', () => {
  test('non-log path no-ops', () => {
    const result = validateLogRoute(path.join(tempRoot, 'src', 'file.ts'), factsFrontmatter());
    expect(result.allowed, 'non-log path should be allowed').toBe(true);
  });

  test('empty content no-ops (unreconstructable Edit)', () => {
    const result = validateLogRoute('/' + logRelPath('dev-test-skill', 'empty'), '');
    expect(result.allowed, 'empty content should be allowed').toBe(true);
  });

  test('criterion 7: unknown skill blocks with log-route-skill-unknown before context lookup', () => {
    const result = validateLogRoute('/' + logRelPath('dev-ghost-skill', 'x'), factsFrontmatter());
    expect(result.allowed, 'unknown skill should block').toBe(false);
    expect(result.message ?? '', 'block should name log-route-skill-unknown').toContain('log-route-skill-unknown');
  });

  test('criterion 7: whole-skill is blocked when the declared route resolves non-empty', () => {
    const { logPath } = dispatchLog('dev-ws-skill', 'ws-nonempty', { route: 'whole-skill' });
    const result = validateLogRoute(logPath, `---
skill: dev-ws-skill
result: DONE
status: success
coverage: complete
---

# Log
`);
    expect(result.allowed, 'whole-skill with non-empty route should block').toBe(false);
    expect(result.message ?? '', 'block should name log-route-unknown').toContain('log-route-unknown');
  });

  test('whole-skill is allowed when the dispatch resolves empty or the skill has no subroutines', () => {
    const undersized = dispatchLog('dev-test-skill', 'ws-empty', { route: 'whole-skill' });
    const allowed = validateLogRoute(undersized.logPath, factsFrontmatter());
    expect(allowed.allowed, 'whole-skill resolving empty should be allowed').toBe(true);

    const noSub = dispatchLog('dev-nosub-skill', 'ws-nosub', { route: 'whole-skill' });
    const allowedNoSub = validateLogRoute(noSub.logPath, `---
skill: dev-nosub-skill
result: DONE
status: success
coverage: complete
---

# Log
`);
    expect(allowedNoSub.allowed, 'whole-skill without subroutines dir should be allowed').toBe(true);
  });
});
