import { mkdirSync, rmSync, writeFileSync, readFileSync, cpSync, symlinkSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { afterAll, beforeEach, expect, test } from 'bun:test';
import { createTempProjectRoot } from './harness/temp-project-root';
import { satelliteConfigFixture } from './harness/satellite-config-fixture';

const sourceRoot = resolve(__dirname, '../../..');
const nodeModulesRoot = dirname(dirname(require.resolve('js-yaml/package.json')));
const project = createTempProjectRoot('manual-gate-entry-');
const tempRoot = project.root;
for (const subtree of [
  ['workspaces', 'seo'],
  ['extensions'],
  ['schemas'],
  ['skills', 'admin-satellite-approve']
]) {
  cpSync(
    join(sourceRoot, '.claude', ...subtree),
    join(tempRoot, '.claude', ...subtree),
    { recursive: true }
  );
}
symlinkSync(
  nodeModulesRoot,
  join(tempRoot, 'node_modules'),
  'junction'
);

const { armManualCheckpointGate, getCheckpointGate, readHookState, withProgression, advanceFromChecked, applyPendingCheckpointToStateContent, enterBlueprintChecked, resolveCheckpointGate } = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
const { parseEffectivePhases, parseBlueprintPhases } = require('../infrastructure/phase-actor') as typeof import('../infrastructure/phase-actor');
const phaseIndex = (name: string): number => parseBlueprintPhases('seo/satellite-network-v2')!.findIndex((phase) => phase?.name === name);
const { approveSatelliteGate } = require('../../skills/admin-satellite-approve/scripts/resolve-gate') as typeof import('../../skills/admin-satellite-approve/scripts/resolve-gate');
const { stableJsonForHash } = require('../infrastructure/hash-canonical') as typeof import('../infrastructure/hash-canonical');
const { networkConfigPath, networkDeployReadinessPath, networkLedgerPath, networkArtifactRoot } = require('../../workspaces/seo/satellite-network/lib/network-paths') as typeof import('../../workspaces/seo/satellite-network/lib/network-paths');
const { buildRecordPath, currentBuildInputHashes, writeBuildRecord } = require('../../skills/_shared/libraries/build-record') as typeof import('../../skills/_shared/libraries/build-record');
const { treeHash } = require('../../skills/_shared/libraries/tree-hash') as typeof import('../../skills/_shared/libraries/tree-hash');
const { writeSiteReview } = require('../../skills/_shared/libraries/satellite-review-records') as typeof import('../../skills/_shared/libraries/satellite-review-records');
const { createHash } = require('node:crypto') as typeof import('node:crypto');
type HookStateData = import('../infrastructure/hook-state-core').HookStateData;
type ProgressionOutcome<R> = import('../infrastructure/hook-state-checkpoint').ProgressionOutcome<R>;

const PROMPT_HOOK = join(sourceRoot, '.claude', 'hooks', 'userprompt', 'userprompt-controls.ts');
function runPrompt(prompt: string): void {
  const reply = spawnSync('bun', [PROMPT_HOOK], {
    input: JSON.stringify({ hook_event_name: 'UserPromptSubmit', session_id: 'manual-gate-entry-test', prompt }),
    env: { ...process.env },
    cwd: tempRoot,
    encoding: 'utf8',
    timeout: 30000
  });
  if (reply.status !== 0) throw new Error('prompt hook failed: ' + String(reply.stderr));
}

const rootStateMdPath = join(tempRoot, '.spec', 'orchestrator', 'state.md');
const stateMdPath = join(tempRoot, '.spec', 'workspaces', 'seo', 'orchestrator', 'state.md');
const networkId = 'fixture-network-2026-q2';
const NOW_ISO = '2026-05-11T00:00:00.000Z';

const sha256File = (p: string): string =>
  createHash('sha256').update(require('node:fs').existsSync(p) ? readFileSync(p) : Buffer.from('')).digest('hex');

function writeJson(path: string, value: object): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, stableJsonForHash(value as never), 'utf8');
}

function writeWorkspaceStateMd(content: string): void {
  mkdirSync(dirname(stateMdPath), { recursive: true });
  writeFileSync(stateMdPath, content, 'utf8');
  require('../infrastructure/paths').resetWorkspaceCache();
}

// Root bootstrap picks workspace 'seo'; the workspace tuple is what the
// progression writer rewrites.
function writeStateMd(phase: string, phaseIndex: number): void {
  mkdirSync(dirname(rootStateMdPath), { recursive: true });
  writeFileSync(join(tempRoot, '.spec', 'config.md'), `---
mode: blueprint
---
`, 'utf8');
  writeFileSync(rootStateMdPath, `---
workspace: seo
---

# Root State
`, 'utf8');
  writeWorkspaceStateMd(`---
mode: blueprint
blueprint: satellite-network-v2
phase: ${phase}
current_phase_index: ${phaseIndex}
phase_entered_at: 1750000000000
active_skill:
---

# State
`);
}

// Minimal readiness/config rows: the ledger itself is written by
// writeRendererNetwork below.
function writeNetworkFixture(): void {
  writeJson(networkConfigPath(networkId), satelliteConfigFixture({
    network_id: networkId,
    audit_evidence_ttl_days: 30
  }));
  writeJson(networkDeployReadinessPath(networkId), {
    overall_status: 'pass',
    network_audit_completed_at: '2026-05-10T00:00:00.000Z'
  });
}

// ---------- 2-site renderer evidence (pattern copied from resolve-gate.test.ts) ----------

const RENDERER_SITES = ['site-1', 'site-2'];
const REVIEW_REGIONS = ['chrome', 'main'] as const;

async function writeRendererSite(siteId: string): Promise<string> {
  const siteRoot = join(networkArtifactRoot(networkId), siteId);
  const dist = join(siteRoot, '07-build', 'dist');
  writeJson(join(siteRoot, '01-persona', 'persona.json'), { business_name: siteId });
  writeJson(join(siteRoot, '03-ia', 'sitemap.json'), {
    site_id: siteId,
    pages: [{ url_path: '/', page_kind: 'home' }]
  });
  writeJson(join(siteRoot, '02-schema', 'schema.json'), {});
  writeJson(join(siteRoot, '04-content', 'link-plan.json'), {});
  writeJson(join(siteRoot, '04-content', 'dilutors.json'), {});
  writeJson(join(siteRoot, '04-content', 'weave-manifest.json'), {});
  writeJson(join(siteRoot, '04-content', 'pages', 'home.json'), { url_path: '/' });
  writeJson(join(siteRoot, '05-design-system', 'tokens.yaml'), {});
  writeJson(join(siteRoot, '06-images', 'image-manifest.json'), {});
  writeJson(join(siteRoot, '07-build', 'variant-assignment.json'), {});
  require('node:fs').mkdirSync(dist, { recursive: true });
  writeFileSync(join(dist, 'index.html'), '<html><body>' + siteId + '</body></html>', 'utf8');
  const distHash = await treeHash(dist, []);
  await writeBuildRecord(siteRoot, {
    _schema_version: '1.0.0',
    site_id: siteId,
    renderer_version: '1.0.0',
    site_url: 'https://' + siteId + '.renderer.example',
    dist_tree_hash: distHash,
    input_hashes: await currentBuildInputHashes(siteRoot),
  });
  writeJson(join(siteRoot, '08-audit', 'per-site-comparison-payload.json'), {
    _schema_version: '3.1.0',
    source_artifact_hashes: { dist_tree_hash: distHash }
  });
  writeJson(join(siteRoot, '08-review', 'capture', 'manifest.json'), { site_id: siteId });
  return siteRoot;
}

async function writeRendererNetwork(): Promise<void> {
  rmSync(networkArtifactRoot(networkId), { recursive: true, force: true });
  const distHashes: Record<string, string> = {};
  for (const siteId of RENDERER_SITES) distHashes[siteId] = await treeHash(join(await writeRendererSite(siteId), '07-build', 'dist'), []);
  writeJson(networkLedgerPath(networkId), {
    _schema_version: '0.4.0',
    network_id: networkId,
    config_hash: 'hash',
    current_state: 'awaiting_approval',
    created_at: '2026-05-10T00:00:00.000Z',
    updated_at: '2026-05-10T00:00:00.000Z',
    sites: RENDERER_SITES.map((siteId) => ({
      site_id: siteId,
      site_type: 'info_or_blog',
      current_state: 'audited',
      artifact_root: 'seo/satellite-network/' + networkId + '/' + siteId,
      domain: { mode: 'new', name: siteId + '.renderer.example', status: 'planned' },
      drip_state: 'pending',
      drip_last_run_ts: null,
      last_updated_at: '2026-05-10T00:00:00.000Z'
    })),
    phase_log: RENDERER_SITES.map((siteId) => ({
      phase: 'site-render',
      site_id: siteId,
      started_at: '2026-05-10T00:00:00.000Z',
      completed_at: '2026-05-10T00:00:00.000Z',
      status: 'completed',
      input_hash: 'recorded',
      output_hash: distHashes[siteId],
      deliverables: [],
      error: null
    })),
    drip_history: [],
    teardown: null,
    indexing: [],
    operator_intents: [],
    update_cycles: []
  });
  writeJson(networkConfigPath(networkId), satelliteConfigFixture({
    network_id: networkId,
    audit_evidence_ttl_days: 30,
    sites: RENDERER_SITES.map((siteId) => ({
      site_id: siteId,
      site_type: 'info_or_blog' as const,
      working_title: siteId,
      persona_angle: 'fixture',
      target_city: 'Tucson',
      region: 'AZ',
      target_keywords: ['fixture'],
      domain: { mode: 'new' as const, preferred_name: siteId + '.renderer.example' }
    }))
  }));
  writeJson(networkDeployReadinessPath(networkId), {
    overall_status: 'pass',
    network_audit_completed_at: '2026-05-10T00:00:00.000Z'
  });
}

async function writeRendererReviews(): Promise<void> {
  const roots: Record<string, string> = {};
  for (const siteId of RENDERER_SITES) roots[siteId] = join(networkArtifactRoot(networkId), siteId);
  const manifestHash = (siteId: string) => sha256File(join(roots[siteId], '08-review', 'capture', 'manifest.json'));
  for (const siteId of RENDERER_SITES) {
    await writeSiteReview(roots[siteId], {
      _schema_version: '1.0.0',
      site_id: siteId,
      build_record_hash: sha256File(buildRecordPath(roots[siteId])),
      dist_tree_hash: await treeHash(join(roots[siteId], '07-build', 'dist'), []),
      capture_manifest_hash: manifestHash(siteId),
      review_session_id: 'renderer-' + siteId,
      p1: [{ url_path: '/', width: 360, state: 'default', result: 'pass', evidence: [] }],
      result: 'pass',
      findings: []
    });
  }
  writeJson(join(networkArtifactRoot(networkId), '08-review', 'repairs.json'), {
    blueprint: 'satellite-network-v2',
    output_dir: '/seo/satellite-network/' + networkId,
    units_per_batch: 10,
    gate_handoff_id: 'gate',
    repairs: [],
    review_results: RENDERER_SITES.map((siteId) => ({
      site_id: siteId,
      result: 'pass',
      evidence_path: siteId + '/08-review/site-review.json',
      build_record_hash: sha256File(buildRecordPath(roots[siteId])),
      dist_tree_hash: JSON.parse(readFileSync(join(roots[siteId], '08-review', 'site-review.json'), 'utf8')).dist_tree_hash as string,
      capture_manifest_hash: manifestHash(siteId)
    })),
    p2_coverage: REVIEW_REGIONS.map((region) => ({
      sites: RENDERER_SITES,
      page_kind: 'home',
      region,
      covered_by: RENDERER_SITES[0]
    }))
  });
}

// Mirrors the advance-phase.ts decide tail: checked advance, then arm the
// manual checkpoint gate for the entered phase inside the same write.
type AdvanceOutcome =
  | { status: 'advanced'; from: string; to: string }
  | { status: 'unavailable' }
  | { status: 'not-advanced'; detail: string };

function replayAdvance(): AdvanceOutcome {
  return withProgression<AdvanceOutcome>((state, snapshot, content): ProgressionOutcome<AdvanceOutcome> => {
    const resolution = parseEffectivePhases(snapshot);
    if (resolution.status !== 'resolved') {
      return { result: { status: 'unavailable' }, write: null };
    }
    const advancement = advanceFromChecked(snapshot.phase ?? '', resolution.phases, snapshot, content);
    if (advancement.status !== 'advanced' || !advancement.write) {
      return { result: { status: 'not-advanced', detail: advancement.status }, write: null };
    }
    const enteredIndex = resolution.phases.findIndex((phase) => phase.name === advancement.to);
    const armed = enteredIndex < 0
      ? null
      : armManualCheckpointGate(state, resolution.blueprint, resolution.phases, enteredIndex, advancement.enteredAt);
    return {
      result: { status: 'advanced', from: advancement.from, to: advancement.to },
      write: (c: string) => {
        const next = advancement.write!(c);
        if (next === null) return null;
        return armed ? applyPendingCheckpointToStateContent(next, armed) : next;
      }
    };
  });
}

// ---------- synthetic blueprints for consecutive / negative cases ----------

function writeSkillMd(name: string): void {
  const dir = join(tempRoot, '.claude', 'skills', name);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'SKILL.md'), [
    '---',
    'name: ' + name,
    'description: manual-gate-entry fixture skill',
    'argument-kind: handoff',
    'output-type: log',
    '---',
    '# ' + name,
    ''
  ].join('\n'));
}

function writeBlueprint(file: string, frontmatter: string): void {
  const dir = join(tempRoot, '.claude', 'workspaces', 'seo', 'blueprints');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, file), '---\n' + frontmatter + '---\n# body\n');
}

function writeSyntheticBlueprints(): void {
  writeSkillMd('test-mg-worker');
  writeBlueprint('test-manual-chain.md', [
    'blueprint: test-manual-chain',
    'phases:',
    '  - name: gate-a',
    '    skill: manual',
    '    checkpoint: true',
    '  - name: gate-b',
    '    skill: manual',
    '    checkpoint: true',
    '  - name: done',
    '    skill: test-mg-worker',
    ''
  ].join('\n'));
  writeBlueprint('test-manual-plain.md', [
    'blueprint: test-manual-plain',
    'phases:',
    '  - name: plain',
    '    skill: manual',
    '  - name: done',
    '    skill: test-mg-worker',
    ''
  ].join('\n'));
}

function readWorkspaceFrontmatter(): Record<string, unknown> {
  const raw = readFileSync(stateMdPath, 'utf8');
  const fm = raw.split('---')[1];
  const out: Record<string, unknown> = {};
  for (const line of fm.split('\n')) {
    const m = line.match(/^([A-Za-z_][A-Za-z0-9_]*):\s*(.*)$/);
    if (m) out[m[1]] = m[2];
  }
  return out;
}

beforeEach(() => {
  rmSync(join(tempRoot, '.spec'), { recursive: true, force: true });
  rmSync(join(tempRoot, 'seo'), { recursive: true, force: true });
  require('../infrastructure/paths').resetWorkspaceCache();
  writeNetworkFixture();
  writeStateMd('network-review-verify', phaseIndex('network-review-verify'));
});

afterAll(() => {
  require('../infrastructure/paths').resetWorkspaceCache();
  project.cleanup();
});

test('replay: v2 advance from network-review-verify arms network-human-gate, then approveSatelliteGate clears it', async () => {
  await writeRendererNetwork();
  await writeRendererReviews();

  const advance = replayAdvance();
  expect(advance.status).toBe('advanced');
  expect(advance.status === 'advanced' && advance.to).toBe('network-human-gate');

  const gate = getCheckpointGate();
  expect(gate).not.toBeNull();
  expect(gate?.blueprint).toBe('satellite-network-v2');
  expect(gate?.phase).toBe('network-human-gate');
  expect(gate?.phaseIndex).toBe(phaseIndex('network-human-gate'));
  expect(gate?.skill).toBe('manual');
  expect(gate?.status).toBe('awaiting_user');
  expect(gate?.resolvedAt).toBeNull();
  expect(typeof gate?.createdAt).toBe('number');

  const fm = readWorkspaceFrontmatter();
  expect(fm.phase).toBe('network-human-gate');
  expect(fm.current_phase_index).toBe(String(phaseIndex('network-human-gate')));
  expect(readFileSync(stateMdPath, 'utf8').includes('## Pending Checkpoint')).toBe(true);

  runPrompt('approve the network');
  await approveSatelliteGate(networkId, NOW_ISO, { max_network_spend: 500, max_account_spend: 200 },
    { kind: 'stamp', stampedGate: readHookState(true).checkpoint_gate as import('../infrastructure/hook-state').StampedCheckpointGate },
    { earlyCheck: async () => ({ ok: true as const, verified: [], problems: [] as [] }) });

  expect(getCheckpointGate()).toBeNull();
  const ledger = JSON.parse(readFileSync(networkLedgerPath(networkId), 'utf8')) as {
    gate_opened_at?: string;
    current_state: string;
    purchase_approval?: { max_network_spend: number; max_account_spend: number; sites: { site_id: string; name: string }[] };
  };
  expect(ledger.gate_opened_at).toBe(NOW_ISO);
  expect(ledger.current_state).toBe('approved');
  expect(ledger.purchase_approval?.sites.map((site) => site.name)).toEqual(RENDERER_SITES.map((siteId) => siteId + '.renderer.example'));
  const after = readWorkspaceFrontmatter();
  expect(after.phase).toBe('per-site-domain-purchase');
  expect(after.current_phase_index).toBe(String(phaseIndex('per-site-domain-purchase')));
});

test('consecutive manual checkpoints: entry arms gate-a, approving it arms gate-b pending', () => {
  writeSyntheticBlueprints();

  const entry = withProgression<import('../infrastructure/hook-state').BlueprintEntryResult>((state, snapshot, content) =>
    enterBlueprintChecked(state, snapshot, content, { blueprint: 'test-manual-chain', bindings: {}, atPhase: null }));
  expect(entry.status).toBe('entered');
  expect(entry.status === 'entered' && entry.phase).toBe('gate-a');

  const first = getCheckpointGate();
  expect(first).not.toBeNull();
  expect(first?.blueprint).toBe('test-manual-chain');
  expect(first?.phase).toBe('gate-a');
  expect(first?.phaseIndex).toBe(0);
  expect(first?.skill).toBe('manual');
  expect(first?.status).toBe('awaiting_user');

  runPrompt('approve gate-a');
  const stampedGate = readHookState(true).checkpoint_gate as import('../infrastructure/hook-state').StampedCheckpointGate;
  const resolution = resolveCheckpointGate({ action: 'approve', phase: 'gate-a', owner: 'approve-checkpoint', proof: { kind: 'stamp', stampedGate } });
  expect(resolution.status).toBe('resolved');
  expect(resolution.status === 'resolved' && resolution.advancement?.status === 'advanced').toBe(true);

  const second = getCheckpointGate();
  expect(second).not.toBeNull();
  expect(second?.blueprint).toBe('test-manual-chain');
  expect(second?.phase).toBe('gate-b');
  expect(second?.phaseIndex).toBe(1);
  expect(second?.skill).toBe('manual');
  expect(second?.status).toBe('awaiting_user');
  expect(second?.resolvedAt).toBeNull();

  const fm = readWorkspaceFrontmatter();
  expect(fm.phase).toBe('gate-b');
  expect(fm.current_phase_index).toBe('1');
  const body = readFileSync(stateMdPath, 'utf8');
  expect(body.includes('phase: gate-b')).toBe(true);
  expect(body.includes('status: awaiting_user')).toBe(true);
});

test('stale readiness halts approval and keeps the armed gate pending', async () => {
  await writeRendererNetwork();
  await writeRendererReviews();
  writeJson(networkDeployReadinessPath(networkId), {
    overall_status: 'pass',
    network_audit_completed_at: '2026-04-01T00:00:00.000Z'
  });

  const advance = replayAdvance();
  expect(advance.status).toBe('advanced');
  expect(getCheckpointGate()?.phase).toBe('network-human-gate');

  await expect(approveSatelliteGate(networkId, NOW_ISO, { max_network_spend: 500, max_account_spend: 200 }, { kind: 'recorded_intent', recordedAt: NOW_ISO }))
    .rejects.toThrow('SATELLITE_APPROVAL_STALE_AUDIT');

  const gate = getCheckpointGate();
  expect(gate).not.toBeNull();
  expect(gate?.phase).toBe('network-human-gate');
  expect(gate?.status).toBe('awaiting_user');
  const ledger = JSON.parse(readFileSync(networkLedgerPath(networkId), 'utf8')) as { current_state: string; gate_opened_at?: string };
  expect(ledger.current_state).toBe('awaiting_approval');
  expect(ledger.gate_opened_at).toBeUndefined();
  expect(readWorkspaceFrontmatter().phase).toBe('network-human-gate');
});

test('manual non-checkpoint phase entry arms no gate', () => {
  writeSyntheticBlueprints();

  const entry = withProgression<import('../infrastructure/hook-state').BlueprintEntryResult>((state, snapshot, content) =>
    enterBlueprintChecked(state, snapshot, content, { blueprint: 'test-manual-plain', bindings: {}, atPhase: null }));
  expect(entry.status).toBe('entered');
  expect(entry.status === 'entered' && entry.phase).toBe('plain');

  expect(getCheckpointGate()).toBeNull();
  expect(readWorkspaceFrontmatter().phase).toBe('plain');
});

test('re-arming the same manual checkpoint entry returns null and keeps createdAt', () => {
  writeSyntheticBlueprints();

  const entry = withProgression<import('../infrastructure/hook-state').BlueprintEntryResult>((state, snapshot, content) =>
    enterBlueprintChecked(state, snapshot, content, { blueprint: 'test-manual-chain', bindings: {}, atPhase: null }));
  expect(entry.status).toBe('entered');
  if (entry.status !== 'entered') throw new Error('entry refused');
  const first = getCheckpointGate();
  expect(first?.phase).toBe('gate-a');

  const rearmed = withProgression<null | { createdAt: number }>((state) => ({
    result: armManualCheckpointGate(state, 'test-manual-chain', parseBlueprintPhases('test-manual-chain')!, 0, entry.enteredAt)
      ? { createdAt: state.checkpoint_gate!.createdAt }
      : null,
    write: null
  }));
  expect(rearmed).toBeNull();
  expect(getCheckpointGate()?.createdAt).toBe(first?.createdAt);
});
