/**
 * v2-resume.test.ts (blueprint-route brief 2, criterion 1 / plan C6)
 *
 * Legacy resume path intact alongside v2:
 * - a state.md carrying blueprint: satellite-network @ blueprint_version 1.0.0
 *   with the index at a post-content phase resolves the same phase name through
 *   the real phase-sequence validator as the base manifest does at
 *   $AKROGON_BASE (git show).
 * - a legacy per-site phase (per-site-build) dispatched through the
 *   real orchestrator-wrapper + phase-input map runs, records, and a resumed
 *   dispatch reports 'skipped: already complete' against ledger input hashes.
 *
 * Hermetic: every write lands under a per-file TAMDOMA_TEST_SPEC_ROOT; the repo
 * is read-only (manifest, SKILL.md, git show). setTestSpecRoot is used instead
 * of createTempProjectRoot because bun shares module state across test files
 * in one invocation: rebinding CLAUDE_PROJECT_DIR would leave a stale
 * memoized repoRoot() for whatever runs next, while rootSpecDir() reads the
 * env var at call time.
 */

import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, beforeAll, expect, test } from 'bun:test';
import { extractFrontmatter, isFrontmatterError } from '../../../../hooks/infrastructure/frontmatter-utils';
import { resetTestSpecRoot, rootSpecDir, setTestSpecRoot } from '../../../../hooks/infrastructure/paths';
import { resolveCanonicalPhaseTarget, validatePhaseSequence } from '../../../../hooks/validation/validate-phase-sequence';
import { satelliteConfigFixture } from '../../../../hooks/tests/harness/satellite-config-fixture';
import { writeActiveWorkspaceState } from '../../../../hooks/tests/harness/state-fixtures';
import { networkConfigPath, networkLedgerPath } from '../lib/network-paths';
import {
  SatelliteNetworkOrchestratorWrapper,
  decidePhaseRun
} from '../scripts/orchestrator-wrapper';
import { readNetworkLedger, type NetworkLedger } from '../scripts/satellite-ledger';

const REPO = join(import.meta.dir, '..', '..', '..', '..', '..');
const AKROGON_BASE = process.env.AKROGON_BASE ?? 'HEAD';
const NETWORK_ID = 'v2-resume-2026-q2';
const LEGACY_BLUEPRINT = 'satellite-network';
// per-site-build sits past the content phases (index 11 of 19) and its
// phase-input-map inputs are all siteRoot-relative, so every fixture file
// lives under the temp spec root. Phases that read ledger.json itself can
// never skip on resume: the completion append changes the ledger hash.
const LEGACY_PHASE = 'per-site-build';
const LEGACY_SKILL = 'dev-build-astro';

let specRoot = '';
let originalCwd = '';

function spec(): string {
  return rootSpecDir();
}

function wsStatePath(): string {
  return join(spec(), 'workspaces', 'seo', 'orchestrator', 'state.md');
}

function writeJson(path: string, value: object): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(value, null, 2), 'utf8');
}

function writeWorkspaceState(phase: string, phaseIndex: number): void {
  writeFileSync(
    wsStatePath(),
    '---\nmode: blueprint\nblueprint: ' + LEGACY_BLUEPRINT + '\nblueprint_version: "1.0.0"\n' +
    'workflow_state: phase_active\nphase: ' + phase + '\ncurrent_phase_index: ' + phaseIndex + '\n' +
    'phase_entered_at: 1\nblueprint_bindings: {}\nselected_extension_ids: []\n---\n\n# state\n',
    'utf8'
  );
}

function basePhaseName(index: number): string {
  const content = execFileSync(
    'git',
    ['-C', REPO, 'show', AKROGON_BASE + ':.claude/workspaces/seo/blueprints/satellite-network.md'],
    { encoding: 'utf8' }
  );
  const frontmatter = extractFrontmatter(content);
  if (!frontmatter || isFrontmatterError(frontmatter)) {
    throw new Error('base manifest frontmatter unreadable at ' + AKROGON_BASE);
  }
  const phases = frontmatter.phases as Array<{ name: string }>;
  return phases[index].name;
}

beforeAll(() => {
  specRoot = mkdtempSync(join(tmpdir(), 'v2-resume-spec-'));
  setTestSpecRoot(specRoot);
  originalCwd = process.cwd();
  // orchestrator-wrapper reads phase-input-map.json via a cwd-relative path.
  process.chdir(REPO);
  writeActiveWorkspaceState(join(spec(), 'orchestrator', 'state.md'), 'seo');
  mkdirSync(join(spec(), 'workspaces', 'seo', 'orchestrator'), { recursive: true });
  writeJson(networkConfigPath(NETWORK_ID), satelliteConfigFixture({ network_id: NETWORK_ID }));
  writeJson(networkLedgerPath(NETWORK_ID), {
    _schema_version: '0.3.0',
    network_id: NETWORK_ID,
    config_hash: 'hash',
    current_state: 'approved',
    created_at: '2026-05-10T00:00:00.000Z',
    updated_at: '2026-05-10T00:00:00.000Z',
    sites: [{
      site_id: 'site-1',
      site_type: 'info_or_blog',
      current_state: 'building',
      artifact_root: 'seo/satellite-network/' + NETWORK_ID + '/site-1',
      domain: null,
      drip_state: 'pending',
      drip_last_run_ts: null,
      last_updated_at: '2026-05-10T00:00:00.000Z'
    }],
    phase_log: [],
    drip_history: [],
    teardown: null,
    indexing: [],
    operator_intents: []
  });
});

afterAll(() => {
  process.chdir(originalCwd);
  resetTestSpecRoot();
  rmSync(specRoot, { recursive: true, force: true });
});

test('legacy blueprint index resolves the same phase name as the base manifest', () => {
  const baseContent = execFileSync(
    'git',
    ['-C', REPO, 'show', AKROGON_BASE + ':.claude/workspaces/seo/blueprints/satellite-network.md'],
    { encoding: 'utf8' }
  );
  const baseFrontmatter = extractFrontmatter(baseContent);
  const basePhases = (baseFrontmatter as { phases: Array<{ name: string }> }).phases;
  const index = basePhases.findIndex((phase) => phase.name === LEGACY_PHASE);
  expect(index).toBeGreaterThan(0);
  // Sanity: an index past the content phases of the legacy route.
  expect(basePhases[index - 1].name).toBe('per-site-content-weave');
  expect(basePhases[index].name).toBe(LEGACY_PHASE);

  writeWorkspaceState(LEGACY_PHASE, index);

  const target = resolveCanonicalPhaseTarget({ phaseName: LEGACY_PHASE, skillName: LEGACY_SKILL });
  expect(target.kind).toBe('resolved');
  if (target.kind !== 'resolved') return;
  expect(target.phase.name).toBe(basePhaseName(index));
  expect(target.phase.name).toBe(LEGACY_PHASE);

  const sequence = validatePhaseSequence({ skillName: LEGACY_SKILL, phaseName: LEGACY_PHASE });
  expect(sequence.allowed).toBe(true);
});

test('legacy per-site phase resumes idempotently through orchestrator-wrapper + phase-input map', async () => {
  const siteRoot = join(spec(), 'workspaces', 'seo', 'satellite-network', NETWORK_ID, 'sites', 'site-1');
  writeJson(join(siteRoot, '04-content', 'pages', 'index.md'), { page: 'home' });
  writeJson(join(siteRoot, '05-design-system', 'tokens.yaml'), { tokens: true });
  writeJson(join(siteRoot, '06-images', 'manifest.json'), { images: [] });
  const wrapper = new SatelliteNetworkOrchestratorWrapper(async () => {});

  const first = await wrapper.decideAndRecordPhaseRun(NETWORK_ID, 'site-1', LEGACY_PHASE, siteRoot, '2026-05-11T00:00:00.000Z');
  expect(first.shouldRun).toBe(true);

  await wrapper.recordPhaseCompletion(NETWORK_ID, 'site-1', LEGACY_PHASE, {
    inputHash: first.inputHash,
    outputHash: 'out',
    deliverables: []
  }, '2026-05-11T00:00:01.000Z');

  const second = await decidePhaseRun(NETWORK_ID, 'site-1', LEGACY_PHASE, siteRoot);
  expect(second.shouldRun).toBe(false);

  const secondRecorded = await wrapper.decideAndRecordPhaseRun(NETWORK_ID, 'site-1', LEGACY_PHASE, siteRoot, '2026-05-11T00:00:02.000Z');
  expect(secondRecorded.reason).toBe('skipped: already complete');

  const ledger: NetworkLedger = await readNetworkLedger(NETWORK_ID);
  const site = ledger.sites.find((entry) => entry.site_id === 'site-1');
  expect(site?.current_state).toBe('built');
  const statuses = ledger.phase_log.filter((entry) => entry.phase === LEGACY_PHASE).map((entry) => entry.status);
  expect(statuses).toEqual(['completed', 'skipped']);
});

test('v2 phase stays out of the legacy sequence (phase belongs to satellite-network-v2 only)', () => {
  // network-build exists only in the v2 manifest; against the legacy blueprint
  // the real resolver must refuse it rather than silently accept a new phase.
  const target = resolveCanonicalPhaseTarget({ phaseName: 'network-build', skillName: 'dev-render-satellite' });
  expect(target.kind).toBe('unresolved');
});
