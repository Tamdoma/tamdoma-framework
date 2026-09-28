/**
 * v2-resume.test.ts (remove-legacy-route chunk U7, plan D15 / brief-7)
 *
 * Negative suite for the retired legacy route:
 * - the v1 phase id per-site-build does not resolve through
 *   resolveCanonicalPhaseTarget: the active blueprint is
 *   satellite-network-v2, which does not declare it, and the deleted v1
 *   manifest can no longer back it.
 * - selecting blueprint "satellite-network" through enter-blueprint.ts
 *   fails with the same BLUEPRINT_UNAVAILABLE text as a gibberish name:
 *   the deleted manifest routes the legacy name onto the
 *   missing-manifest path.
 * - the admin-satellite-resume SKILL offers no force-reset mode and no
 *   --from-phase input.
 *
 * Hermetic: every write lands under a per-file TAMDOMA_TEST_SPEC_ROOT; the
 * repo is read-only (blueprint manifests, SKILL.md). setTestSpecRoot is
 * used instead of createTempProjectRoot because bun shares module state
 * across test files in one invocation: rebinding CLAUDE_PROJECT_DIR would
 * leave a stale memoized repoRoot() for whatever runs next, while
 * rootSpecDir() reads the env var at call time.
 */

import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, beforeAll, expect, test } from 'bun:test';
import { resetTestSpecRoot, rootSpecDir, setTestSpecRoot } from '../../../../hooks/infrastructure/paths';
import { resolveCanonicalPhaseTarget } from '../../../../hooks/validation/validate-phase-sequence';
import { writeActiveWorkspaceState } from '../../../../hooks/tests/harness/state-fixtures';

const REPO = join(import.meta.dir, '..', '..', '..', '..', '..');
const ENTER_CLI = join(REPO, '.claude/workflow/scripts/enter-blueprint.ts');
const RESUME_SKILL = join(REPO, '.claude/skills/admin-satellite-resume/SKILL.md');
const GONE_BLUEPRINT = 'satellite-network';
const GIBBERISH_BLUEPRINT = 'zzz-nonexistent-blueprint-u7';
const V2_BLUEPRINT = 'satellite-network-v2';
const RETIRED_PHASE = 'per-site-build';
const RETIRED_SKILL = 'dev-build-astro';

let specRoot = '';
let previousSpecRoot = '';

function spec(): string {
  return rootSpecDir();
}

function wsStatePath(): string {
  return join(spec(), 'workspaces', 'seo', 'orchestrator', 'state.md');
}

function writeBlueprintState(blueprint: string): void {
  mkdirSync(dirname(wsStatePath()), { recursive: true });
  writeFileSync(
    wsStatePath(),
    '---\nmode: blueprint\nblueprint: ' + blueprint + '\nblueprint_version: "2.0.0"\n' +
    'workflow_state: phase_active\nphase: foundation-init\ncurrent_phase_index: 0\n' +
    'phase_entered_at: 1\nblueprint_bindings: {}\nselected_extension_ids: []\n---\n\n# state\n',
    'utf8'
  );
}

function runEnterBlueprint(blueprint: string): { status: number | null; stdout: string; stderr: string } {
  const result = spawnSync(process.execPath, [ENTER_CLI, blueprint], {
    encoding: 'utf8',
    timeout: 30000,
    env: {
      ...process.env,
      CLAUDE_PROJECT_DIR: REPO,
      TAMDOMA_TEST_SPEC_ROOT: spec()
    }
  });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

beforeAll(() => {
  previousSpecRoot = process.env.TAMDOMA_TEST_SPEC_ROOT ?? '';
  specRoot = mkdtempSync(join(tmpdir(), 'v2-resume-spec-'));
  setTestSpecRoot(specRoot);
  writeActiveWorkspaceState(join(spec(), 'orchestrator', 'state.md'), 'seo');
  writeBlueprintState(V2_BLUEPRINT);
});

afterAll(() => {
  // bun shares module state across test files in one invocation: hand the
  // preload's spec root back instead of deleting the var, so later files'
  // spawned CLIs still resolve a spec root.
  if (previousSpecRoot) {
    setTestSpecRoot(previousSpecRoot);
  } else {
    resetTestSpecRoot();
  }
  rmSync(specRoot, { recursive: true, force: true });
});

test('the retired v1 phase id does not resolve through resolveCanonicalPhaseTarget', () => {
  const target = resolveCanonicalPhaseTarget({ phaseName: RETIRED_PHASE, skillName: RETIRED_SKILL });
  expect(target.kind === 'unresolved', 'per-site-build must not resolve against the v2 manifest').toBe(true);
  if (target.kind !== 'unresolved') return;
  expect(target.reason === 'unknown-phase', 'the retired phase id is absent from satellite-network-v2').toBe(true);
});

test('selecting blueprint satellite-network fails like any unknown name', () => {
  const gone = runEnterBlueprint(GONE_BLUEPRINT);
  expect(gone.status === 1, `satellite-network entry should be refused: ${gone.stdout}${gone.stderr}`).toBe(true);
  expect(gone.stderr).toContain('BLUEPRINT_UNAVAILABLE: could not read phases for blueprint "satellite-network"');

  const gibberish = runEnterBlueprint(GIBBERISH_BLUEPRINT);
  expect(gibberish.status === 1, 'a gibberish blueprint name should be refused').toBe(true);
  const normalize = (stderr: string): string =>
    stderr.replace(GONE_BLUEPRINT, '<name>').replace(GIBBERISH_BLUEPRINT, '<name>');
  expect(normalize(gone.stderr) === normalize(gibberish.stderr), 'the deleted blueprint must fail with byte-identical BLUEPRINT_UNAVAILABLE text as a missing blueprint').toBe(true);
});

test('admin-satellite-resume offers no force-reset mode and no --from-phase', () => {
  const skill = readFileSync(RESUME_SKILL, 'utf8');
  expect(!/--from-phase/.test(skill), 'the resume SKILL must not offer a --from-phase input').toBe(true);
  expect(!/force[-_ ]?reset/i.test(skill), 'the resume SKILL must not offer a force-reset mode').toBe(true);
});
