/**
 * Handoff Route Lookup Tests
 *
 * In-process coverage for resolveHandoffPhaseDetailed / resolveHandoffPhase /
 * resolveHandoffRouteEntries against a temp repo root carrying a synthetic
 * global blueprint with duplicate phase-name shapes:
 * - dup/test-verify scope a + dup/test-verify scope b: ambiguous without
 *   scope, resolves with scope
 * - dup2/test-verify + dup2/dev-build-astro: resolves by skill split
 * - explicit-root isolation: the blueprint resolves only under the temp root
 *
 * State goes into the preload-provided sandbox spec root; repo reads use the
 * explicit { repoRoot } option, never CLAUDE_PROJECT_DIR juggling.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, afterEach, describe, expect, test } from 'bun:test';

import {
  resetRepoRootCache,
  setRepoRootOverride
} from '../../skills/_shared/libraries/repo-paths';
import { resetWorkspaceCache, rootSpecDir } from '../infrastructure/paths';
import { invalidateCache as invalidateSkillCache } from '../infrastructure/skill-registry';
import {
  resolveHandoffPhaseDetailed,
  resolveHandoffPhase,
  resolveHandoffRouteEntries,
  type HandoffRouteCarrier
} from '../infrastructure/handoff-route';

const BLUEPRINT = 'handoff-route-dup-proof';
const DUP_OPTS = { repoRoot: fs.mkdtempSync(path.join(os.tmpdir(), 'handoff-route-')) };

function writeFile(targetPath: string, content: string): void {
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  fs.writeFileSync(targetPath, content, 'utf8');
}

writeFile(path.join(DUP_OPTS.repoRoot, '.claude', 'workspaces', 'global', 'manifest.yaml'), `name: global
scope: global
default_artifact_root: null
default_planning_root: .spec/workspaces/global/
`);
// Skill manifests planted under the temp root so repo-root-bound route
// resolution (resolveHandoffRouteEntries reads skills through the bound root)
// sees the same skills the blueprint names.
writeFile(path.join(DUP_OPTS.repoRoot, '.claude', 'skills', 'test-verify', 'SKILL.md'), `---
name: test-verify
description: test verify fixture
output-type: log
argument-kind: handoff
routes:
  writing:
    - verify/content-writing-coverage
    - verify/proper-noun-consistency
---

# Test Verify
`);
writeFile(path.join(DUP_OPTS.repoRoot, '.claude', 'skills', 'test-repair-batch', 'SKILL.md'), `---
name: test-repair-batch
description: test repair batch fixture
output-type: log
argument-kind: handoff
---

# Test Repair Batch
`);
writeFile(path.join(DUP_OPTS.repoRoot, '.claude', 'workspaces', 'global', 'blueprints', `${BLUEPRINT}.md`), `---
name: ${BLUEPRINT}
version: "1.0.0"
workspace_package: global
workspace_scope: global
artifact_root: ${BLUEPRINT}/
planning_root: .spec/workspaces/global/
phases:
  - name: dup
    skill: test-verify
    scope: a
  - name: dup
    skill: test-verify
    scope: b
  - name: dup2
    skill: test-verify
  - name: dup2
    skill: dev-build-astro
  - name: gate
    skill: test-verify
    route: writing
    repairs_with: test-repair-batch
---

# Handoff Route Duplicate Proof
`);

const STATE_PATH = path.join(rootSpecDir(), 'orchestrator', 'state.md');

function writeState(frontmatter: string): void {
  writeFile(STATE_PATH, `---\n${frontmatter}\n---\n\n# State\n`);
  resetWorkspaceCache();
}

function writeDupProofState(): void {
  writeState(`mode: blueprint\nblueprint: ${BLUEPRINT}`);
}

function carrier(fields: Omit<HandoffRouteCarrier, 'mode' | 'blueprint'>): HandoffRouteCarrier {
  return { mode: 'blueprint', blueprint: BLUEPRINT, ...fields };
}

afterAll(() => {
  fs.rmSync(STATE_PATH, { force: true });
  fs.rmSync(DUP_OPTS.repoRoot, { recursive: true, force: true });
  resetWorkspaceCache();
});

describe('resolveHandoffPhaseDetailed duplicate names', () => {
  test('dup without scope is ambiguous naming phase, count, blueprint, and scope need', () => {
    writeDupProofState();
    const resolution = resolveHandoffPhaseDetailed(
      carrier({ phase: 'dup' }),
      'test-verify',
      DUP_OPTS
    );
    expect(resolution.status).toBe('ambiguous');
    if (resolution.status !== 'ambiguous') return;
    expect(resolution.reason).toContain('"dup"');
    expect(resolution.reason).toContain('2 phases');
    expect(resolution.reason).toContain(BLUEPRINT);
    expect(resolution.reason).toContain('scope');
  });

  test('dup with scope a resolves to the scope a phase', () => {
    writeDupProofState();
    const resolution = resolveHandoffPhaseDetailed(
      carrier({ phase: 'dup', scope: 'a' }),
      'test-verify',
      DUP_OPTS
    );
    expect(resolution.status).toBe('resolved');
    if (resolution.status !== 'resolved') return;
    expect(resolution.phase.name).toBe('dup');
    expect(resolution.phase.scope).toBe('a');
    expect(resolution.phase.skill).toBe('test-verify');
  });

  test('dup with scope b resolves to the scope b phase', () => {
    writeDupProofState();
    const resolution = resolveHandoffPhaseDetailed(
      carrier({ phase: 'dup', scope: 'b' }),
      'test-verify',
      DUP_OPTS
    );
    expect(resolution.status).toBe('resolved');
    if (resolution.status !== 'resolved') return;
    expect(resolution.phase.name).toBe('dup');
    expect(resolution.phase.scope).toBe('b');
  });

  test('dup2 with skill test-verify resolves to the test-verify phase', () => {
    writeDupProofState();
    const resolution = resolveHandoffPhaseDetailed(
      carrier({ phase: 'dup2', skill: 'test-verify' }),
      'test-verify',
      DUP_OPTS
    );
    expect(resolution.status).toBe('resolved');
    if (resolution.status !== 'resolved') return;
    expect(resolution.phase.name).toBe('dup2');
    expect(resolution.phase.skill).toBe('test-verify');
  });

  test('dup2 with skill dev-build-astro resolves to the dev-build-astro phase', () => {
    writeDupProofState();
    const resolution = resolveHandoffPhaseDetailed(
      carrier({ phase: 'dup2', skill: 'dev-build-astro' }),
      'dev-build-astro',
      DUP_OPTS
    );
    expect(resolution.status).toBe('resolved');
    if (resolution.status !== 'resolved') return;
    expect(resolution.phase.name).toBe('dup2');
    expect(resolution.phase.skill).toBe('dev-build-astro');
  });

  test('unknown phase is not-found naming the phase and blueprint', () => {
    writeDupProofState();
    const resolution = resolveHandoffPhaseDetailed(
      carrier({ phase: 'no-such-phase' }),
      'test-verify',
      DUP_OPTS
    );
    expect(resolution.status).toBe('not-found');
    if (resolution.status !== 'not-found') return;
    expect(resolution.reason).toContain('no-such-phase');
    expect(resolution.reason).toContain(BLUEPRINT);
  });
});

describe('wrapper behavior', () => {
  test('resolveHandoffPhase returns the phase for a resolving carrier', () => {
    writeState('mode: blueprint\nblueprint: fixture-extension-proof');
    const phase = resolveHandoffPhase({
      mode: 'blueprint',
      blueprint: 'fixture-extension-proof',
      phase: 'fixture-final-check',
      skill: 'test-verify'
    });
    expect(phase?.name).toBe('fixture-final-check');
    expect(phase?.skill).toBe('test-verify');
  });

  test('resolveHandoffPhase returns null for ambiguous, not-found, and non-blueprint carriers', () => {
    writeDupProofState();
    expect(resolveHandoffPhase(carrier({ phase: 'dup' }))).toBeNull();
    expect(resolveHandoffPhase(carrier({ phase: 'no-such-phase' }))).toBeNull();

    writeState('mode: direct');
    expect(resolveHandoffPhase({ mode: 'direct', phase: 'dup' })).toBeNull();
  });

  test('resolveHandoffRouteEntries returns a null route for an unresolvable carrier', () => {
    writeDupProofState();
    const resolved = resolveHandoffRouteEntries(
      carrier({ phase: 'dup', skill: 'test-verify' }),
      'test-verify'
    );
    expect(resolved.route).toBeNull();
    expect(resolved.entries).toEqual([]);
  });

  test('resolveHandoffRouteEntries honors an explicit route override', () => {
    writeDupProofState();
    const resolved = resolveHandoffRouteEntries(
      carrier({ phase: 'dup', skill: 'test-verify', route: 'writing' }),
      'test-verify'
    );
    expect(resolved.route).toBe('writing');
    expect(resolved.entries).toEqual([
      'verify/content-writing-coverage',
      'verify/proper-noun-consistency'
    ]);
  });
});

// repair-skill-admission criterion 7: an admitted repairs_with repair carrier
// resolves the gate phase but inherits no route from it.
describe('repair-skill-admission route ownership', () => {
  // resolveHandoffRouteEntries resolves the carrier under the bound repo
  // root; bind the temp root (and invalidate the cached skill registry, which
  // is not keyed by root) so the carrier actually resolves the gate phase
  // instead of passing no-route assertions by staying unresolved.
  afterEach(() => {
    resetRepoRootCache();
    invalidateSkillCache();
  });

  function entriesFor(fields: Parameters<typeof carrier>[0], skill: string) {
    resetRepoRootCache();
    setRepoRootOverride(DUP_OPTS.repoRoot);
    invalidateSkillCache();
    return resolveHandoffRouteEntries(carrier(fields), skill);
  }

  test('the gate phase itself resolves for the repairs_with skill', () => {
    writeDupProofState();
    const resolution = resolveHandoffPhaseDetailed(
      carrier({ phase: 'gate', skill: 'test-repair-batch' }),
      'test-repair-batch',
      DUP_OPTS
    );
    expect(resolution.status, 'a repairs_with repair carrier resolves the named gate phase').toBe('resolved');
    if (resolution.status !== 'resolved') return;
    expect(resolution.phase.name).toBe('gate');
    expect(resolution.phase.route).toBe('writing');
  });

  test('the repair skill resolves no route or subroutine entries from the gate phase', () => {
    writeDupProofState();
    const resolved = entriesFor({ phase: 'gate', skill: 'test-repair-batch' }, 'test-repair-batch');
    expect(resolved.route, 'phase route stays the phase skill own').toBeNull();
    expect(resolved.entries).toEqual([]);
  });

  test('the phase own skill still resolves the gate phase route and entries', () => {
    writeDupProofState();
    const resolved = entriesFor({ phase: 'gate', skill: 'test-verify' }, 'test-verify');
    expect(resolved.route).toBe('writing');
    expect(resolved.entries).toEqual([
      'verify/content-writing-coverage',
      'verify/proper-noun-consistency'
    ]);
  });

  test('an explicit repair handoff route wins over the absent phase route', () => {
    writeDupProofState();
    const resolved = entriesFor({ phase: 'gate', skill: 'test-repair-batch', route: 'writing' }, 'test-repair-batch');
    expect(resolved.route).toBe('writing');
    expect(resolved.entries, 'the batch skill declares no such route so no entries resolve').toEqual([]);
  });
});

describe('blueprint identity at the route check', () => {
  // The identity rule resolves through the ambient repo root, so these use
  // the real fixture-extension-proof blueprint, not the temp-root synthetic.
  const FX = 'fixture-extension-proof';

  function detailed(fields: Omit<HandoffRouteCarrier, 'mode' | 'blueprint'> & { blueprint: string }) {
    return resolveHandoffPhaseDetailed(
      { mode: 'blueprint', ...fields },
      fields.skill ?? 'test-verify'
    );
  }

  test('qualified carrier against bare state resolves', () => {
    writeState('mode: blueprint\nblueprint: ' + FX);
    const resolution = detailed({ blueprint: 'global/' + FX, phase: 'fixture-final-check', skill: 'test-verify' });
    expect(resolution.status).toBe('resolved');
  });

  test('repo-path carrier against bare state resolves', () => {
    writeState('mode: blueprint\nblueprint: ' + FX);
    const resolution = detailed({
      blueprint: '.claude/workspaces/global/blueprints/' + FX + '.md',
      phase: 'fixture-final-check',
      skill: 'test-verify'
    });
    expect(resolution.status).toBe('resolved');
  });

  test('bare carrier against qualified state resolves', () => {
    writeState('mode: blueprint\nblueprint: global/' + FX);
    const resolution = detailed({ blueprint: FX, phase: 'fixture-final-check', skill: 'test-verify' });
    expect(resolution.status).toBe('resolved');
  });

  test('an unresolvable carrier stays blueprint-mismatch', () => {
    writeState('mode: blueprint\nblueprint: ' + FX);
    const resolution = detailed({ blueprint: 'global/no-such-blueprint', phase: 'fixture-final-check', skill: 'test-verify' });
    expect(resolution.status).toBe('blueprint-mismatch');
  });
});

describe('explicit-root isolation', () => {
  test('synthetic blueprint resolves with the temp root and is unavailable without it', () => {
    writeDupProofState();
    const withRoot = resolveHandoffPhaseDetailed(
      carrier({ phase: 'dup2', skill: 'dev-build-astro' }),
      'dev-build-astro',
      DUP_OPTS
    );
    expect(withRoot.status).toBe('resolved');

    const withoutRoot = resolveHandoffPhaseDetailed(
      carrier({ phase: 'dup2', skill: 'dev-build-astro' }),
      'dev-build-astro'
    );
    expect(withoutRoot.status).toBe('unavailable');
  });
});
