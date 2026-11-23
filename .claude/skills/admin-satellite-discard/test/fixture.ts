// Shared two-site fixture for admin-satellite-discard tests (D9; briefs 2+
// extend additively). Builds a temp project root: control root (0.4.0 ledger
// plus config) under .spec, artifact root <root>/seo/satellite-network/<net>,
// deployed snapshots via publishSnapshotIn(<root>/.spec), and review bytes (build record,
// site review, capture manifest, envelope) kept mutually consistent.
//
// Script subprocesses get CLAUDE_PROJECT_DIR=<root> and
// TAMDOMA_TEST_SPEC_ROOT=<root>/.spec plus a .claude symlink to the real repo
// so blueprint parsing (satellite-network-v2 phase list) resolves.

import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createTempProjectRoot, type TempProjectRoot } from '../../../hooks/tests/harness/temp-project-root';
import type { CheckpointGateState } from '../../../hooks/infrastructure/hook-state-core';
import { parseBlueprintPhases } from '../../../hooks/infrastructure/phase-actor';
import { satelliteConfigFixture } from '../../../hooks/tests/harness/satellite-config-fixture';
import { currentBuildInputHashes, writeBuildRecord, buildRecordFileHash, SITE_RENDER_PHASE } from '../../_shared/libraries/build-record';
import { treeHash } from '../../_shared/libraries/tree-hash';
import { writeSiteReview } from '../../_shared/libraries/satellite-review-records';
import { publishSnapshotIn, type SnapshotMeta } from '../../../workspaces/seo/satellite-network/lib/deployed-snapshot';
import type { GateIntent, UpdateCycle } from '../../../workspaces/seo/satellite-network/lib/update-cycle';
import type { NetworkLedger, PhaseLogEntry, SatelliteNetworkConfig, SiteLedger } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';

export const REPO = join(import.meta.dir, '..', '..', '..', '..');
export const DISCARD_SCRIPT = join(REPO, '.claude', 'skills', 'admin-satellite-discard', 'scripts', 'discard-update.ts');
export const APPROVE_SCRIPT = join(REPO, '.claude', 'skills', 'admin-satellite-approve', 'scripts', 'resolve-gate.ts');
export const REJECT_SCRIPT = join(REPO, '.claude', 'skills', 'admin-satellite-reject', 'scripts', 'resolve-gate.ts');

export const FIXTURE_NOW = '2026-10-01T12:00:00.000Z';
// Phase indexes come from the satellite-network-v2 phase list, so gate-state
// and boundRun fixtures follow the blueprint when phases are added.
export function v2PhaseIndex(name: string): number {
  const index: number | undefined = parseBlueprintPhases('seo/satellite-network-v2')?.findIndex((phase) => phase.name === name);
  if (index === undefined || index < 0) throw new Error(`satellite-network-v2 has no phase ${name}`);
  return index;
}
export const GATE_PHASE_INDEX: number = v2PhaseIndex('network-human-gate');
export const INTENT_RECORDED_AT = '2026-09-20T00:00:00.000Z';
export const REVIEWED_RENDER_HASH = 'f'.repeat(64);
const SUGGESTIONS_HASH = 'e'.repeat(64);
const DISCARD_REASON = 'operator discard';

export interface FixtureSite {
  site_id: string;
  ledger_state: string;
  // review bindings recorded at publish time; the discard restore returns the
  // site to exactly these bytes/hashes.
  revision: string;
  dist_tree_hash: string;
  snapshot_build_record_hash: string;
  snapshot_capture_manifest_hash: string;
}

export interface CliResult {
  code: number;
  stdout: string;
  stderr: string;
}

export interface FixtureOptions {
  networkId?: string;
  // sites open in the last update cycle; default both
  openSites?: string[];
  // ledger site rows to halt before the run; default none
  haltedSites?: string[];
  // write the satellite-network-v2 state.md bound to this network with
  // current_phase_index < network-human-gate; default absent
  boundRun?: boolean;
  // cycle entries recorded 'discarded' (post-discard state, no cycle bytes)
  closedSites?: string[];
  // ledger/config domain marked new+planned so the approve path needs caps
  newDomainSites?: string[];
  // brief-3: write a 0.3.0 ledger (update_cycles key absent); default 0.4.0
  frozenLedger?: boolean;
  // brief-3: write no update_cycles at all (0.4.0 ledger without a cycle)
  noCycle?: boolean;
}

export interface DiscardFixture {
  project: TempProjectRoot;
  networkId: string;
  specRoot: string;
  controlRoot: string;
  artifactRoot: string;
  sites: FixtureSite[];
  siteRoot(siteId: string): string;
  ledgerPath(): string;
  readLedger(): NetworkLedger;
  writeLedger(ledger: NetworkLedger): void;
  readConfig(): SatelliteNetworkConfig;
  envelopePath(): string;
  snapshotTreeRoot(siteId: string): string;
  // brief-2 intent-approve helpers
  hookStatePath(): string;
  stateMdPath(): string;
  readGate(): CheckpointGateState | null;
  writeGate(status?: string, options?: { approvalSkill?: string }): void;
  // Stamp the armed awaiting_user gate through the real UserPromptSubmit
  // hook; approve call sites refuse an unstamped gate.
  stampGate(prompt?: string): void;
  writeGatePhase(options?: { phaseIndex?: number; phase?: string; enteredAtMs?: number }): void;
  recordGateIntent(options?: { recordedAt?: string; discardSites?: string[]; intentSites?: string[]; distDriftSites?: string[] }): Promise<GateIntent>;
  rebuildCycleSite(siteId: string): Promise<void>;
  rereview(options?: { failSites?: string[] }): Promise<void>;
  runDiscard(siteId: string, reason?: string): CliResult;
  runApprove(args?: string[]): CliResult;
  runApproveIntent(extraArgs?: string[]): CliResult;
  // brief-3 reject helpers
  runReject(sites: string[], reason?: string): CliResult;
  runEval(code: string): CliResult;
}

export function writeJson(path: string, value: object): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(value, null, 2) + '\n', 'utf8');
}

const hexFile = (path: string, content: string): void => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content, 'utf8');
};

// One fixture client link, emitted on the home page exactly the way assembly
// writes it into the manifest entry.
const FIXTURE_CLIENT_LINK = {
  url: 'https://client.example/',
  anchor_type: 'branded',
  anchor_text: 'Client Home'
};
const BODY_LINK_SENTINEL = '[[BODY_LINK_HOST]]';

// The bound body_sha256 exactly as assembly computes it: sha256 of
// '\n' + injected.trimStart(), where injected is the session body with its
// sentinel replaced by the emitted client link (or the body untouched).
const boundBodyHash = (sessionBody: string, clientLink: typeof FIXTURE_CLIENT_LINK | null): string => {
  const emitted = `[${FIXTURE_CLIENT_LINK.anchor_text}](${FIXTURE_CLIENT_LINK.url})`;
  const injected = clientLink === null ? sessionBody : sessionBody.replace(BODY_LINK_SENTINEL, emitted);
  return createHash('sha256').update('\n' + injected.trimStart()).digest('hex');
};

function siteFiles(siteRoot: string, siteId: string): void {
  hexFile(join(siteRoot, '01-persona', 'persona.json'), JSON.stringify({ site_id: siteId, persona: 'Fixture Publisher' }));
  hexFile(join(siteRoot, '02-schema', 'schema.json'), JSON.stringify({ site_id: siteId, schema: 'fixture' }));
  hexFile(join(siteRoot, '03-ia', 'sitemap.json'), JSON.stringify({
    site_id: siteId,
    pages: [{ url_path: '/', page_kind: 'home' }, { url_path: '/about', page_kind: 'about' }]
  }));
  hexFile(join(siteRoot, '04-content', 'link-plan.json'), JSON.stringify({ site_id: siteId }));
  hexFile(join(siteRoot, '04-content', 'dilutors.json'), JSON.stringify({ site_id: siteId, dilutors: [] }));
  // Body-binding rows: the weave manifest's bindable pages, their session
  // bodies (home carries the client-link sentinel) and evidence generation
  // hashes, all recomputed through the assembly formula.
  const homeSessionBody = '# ' + siteId + ' home prose. ' + BODY_LINK_SENTINEL + '\n';
  const aboutSessionBody = '# ' + siteId + ' about prose.\n';
  const bodyRows: { slug: string; kind: string; sessionBody: string; clientLink: typeof FIXTURE_CLIENT_LINK | null }[] = [
    { slug: 'home', kind: 'home', sessionBody: homeSessionBody, clientLink: FIXTURE_CLIENT_LINK },
    { slug: 'about', kind: 'about', sessionBody: aboutSessionBody, clientLink: null }
  ];
  const manifestPages = bodyRows.map((row) => {
    const hash = boundBodyHash(row.sessionBody, row.clientLink);
    hexFile(join(siteRoot, '04-content', 'bodies', row.slug + '.body.md'), row.sessionBody);
    hexFile(join(siteRoot, '04-content', 'evidence', row.slug + '.json'), JSON.stringify({
      _schema_version: '1.0.0',
      slug: row.slug,
      generation: { source: 'session', session_id: 'session-1', tool_use_id: 'toolu-1', body_sha256: hash }
    }));
    return {
      slug: row.slug,
      kind: row.kind,
      generation: { source: 'session', session_id: 'session-1', tool_use_id: 'toolu-1', body_sha256: hash },
      links: row.clientLink === null ? [] : [{
        kind: 'client',
        anchor_text: row.clientLink.anchor_text,
        anchor_type: row.clientLink.anchor_type,
        target_url: row.clientLink.url,
        position: 'body'
      }],
      anchor_judgments_body_sha256: hash,
      anchor_judgments: []
    };
  });
  hexFile(join(siteRoot, '04-content', 'weave-manifest.json'), JSON.stringify({
    _schema_version: '1.0.0',
    site_id: siteId,
    placed_dilutor_urls: [],
    pages: manifestPages
  }));
  hexFile(join(siteRoot, '04-content', 'pages', 'index.md'), '# ' + siteId + ' home\n');
  hexFile(join(siteRoot, '04-content', 'pages', 'about.md'), '# ' + siteId + ' about\n');
  hexFile(join(siteRoot, '05-design-system', 'tokens.yaml'), 'color: navy\n');
  hexFile(join(siteRoot, '06-images', 'hero.png.bytes'), 'png-bytes-' + siteId);
  hexFile(join(siteRoot, '07-build', 'variant-assignment.json'), JSON.stringify({ site_id: siteId, slots: {} }));
  hexFile(join(siteRoot, '07-build', 'dist', 'index.html'), '<html>' + siteId + ' home</html>');
  hexFile(join(siteRoot, '07-build', 'dist', 'about', 'index.html'), '<html>' + siteId + ' about</html>');
  hexFile(join(siteRoot, '08-audit', 'per-site-comparison-payload.json'), '{}'); // dist hash stamped below
  hexFile(join(siteRoot, '08-review', 'capture', 'manifest.json'), JSON.stringify({ site_id: siteId, captures: ['home-360'] }));
  hexFile(join(siteRoot, '09-maintenance', 'notes.json'), JSON.stringify({ site_id: siteId, note: 'maintenance survives' }));
  hexFile(join(siteRoot, '09-deploy', 'deploy_log.json'), JSON.stringify({ site_id: siteId }));
}

const fileSha = (path: string): string => createHash('sha256').update(readFileSync(path)).digest('hex');

async function buildSite(specRoot: string, networkId: string, siteId: string, artifactRoot: string, revision: string): Promise<FixtureSite> {
  const siteRoot = join(artifactRoot, siteId);
  siteFiles(siteRoot, siteId);
  const distHash = await treeHash(join(siteRoot, '07-build', 'dist'), []);
  await writeBuildRecord(siteRoot, {
    _schema_version: '1.0.0',
    site_id: siteId,
    renderer_version: 'fixture-renderer-1',
    site_url: 'https://' + siteId + '.example',
    dist_tree_hash: distHash,
    input_hashes: await currentBuildInputHashes(siteRoot),
  });
  const recordHash = await buildRecordFileHash(siteRoot);
  const manifestHash = fileSha(join(siteRoot, '08-review', 'capture', 'manifest.json'));
  hexFile(join(siteRoot, '08-audit', 'per-site-comparison-payload.json'), JSON.stringify({
    source_artifact_hashes: { dist_tree_hash: distHash }
  }));
  await writeSiteReview(siteRoot, {
    _schema_version: '1.0.0',
    site_id: siteId,
    build_record_hash: recordHash,
    dist_tree_hash: distHash,
    capture_manifest_hash: manifestHash,
    review_session_id: 'fixture-review-1',
    p1: [{ url_path: '/', width: 360, result: 'pass', evidence: [] }],
    result: 'pass',
    findings: []
  });
  const meta: Omit<SnapshotMeta, 'tree_hash'> = {
    revision,
    dist_tree_hash: distHash,
    version_id: 'v-' + siteId,
    deployed_at: FIXTURE_NOW
  };
  await publishSnapshotIn(specRoot, networkId, siteId, siteRoot, meta);
  return {
    site_id: siteId,
    ledger_state: 'live',
    revision,
    dist_tree_hash: distHash,
    snapshot_build_record_hash: recordHash,
    snapshot_capture_manifest_hash: manifestHash
  };
}

// Post-snapshot drift: cycle work that discard must erase.
function addCycleBytes(siteRoot: string, siteId: string): void {
  hexFile(join(siteRoot, '04-content', 'pages', 'update-draft.md'), '# draft for ' + siteId + '\n');
  hexFile(join(siteRoot, '07-build', 'dist', 'update-draft', 'index.html'), '<html>draft</html>');
  hexFile(join(siteRoot, '09-maintenance', 'session.json'), JSON.stringify({ cycle: 'update-1' }));
}

function ledgerFor(networkId: string, sites: FixtureSite[], openSites: string[], closedSites: string[], haltedSites: string[], newDomainSites: string[]): NetworkLedger {
  const halted = new Set(haltedSites);
  const newDomain = new Set(newDomainSites);
  const closed = new Set(closedSites);
  const rows: SiteLedger[] = sites.map((site) => ({
    site_id: site.site_id,
    site_type: 'info_or_blog',
    current_state: halted.has(site.site_id) ? 'halted' : newDomain.has(site.site_id) ? 'approved' : site.ledger_state,
    artifact_root: 'seo/satellite-network/' + networkId + '/' + site.site_id,
    domain: newDomain.has(site.site_id)
      ? { mode: 'new', name: site.site_id + '.example', status: 'planned' }
      : { mode: 'existing', name: site.site_id + '.example', status: 'configured' },
    drip_state: 'pending',
    drip_last_run_ts: null,
    last_updated_at: FIXTURE_NOW,
    ...(halted.has(site.site_id) ? { halt_reason: DISCARD_REASON } : {})
  }));
  const renderEntries: PhaseLogEntry[] = sites.map((site) => ({
    phase: SITE_RENDER_PHASE,
    site_id: site.site_id,
    started_at: FIXTURE_NOW,
    completed_at: FIXTURE_NOW,
    status: 'completed',
    input_hash: '0'.repeat(64),
    output_hash: REVIEWED_RENDER_HASH,
    deliverables: [],
    error: null
  }));
  // A discarded site carries the discard reconcile entries (D2): a completed
  // site-render whose output_hash is the restored dist hash, then the
  // update-discard entry. The restore returns the snapshot bytes, so the
  // restored hash equals the baseline dist_tree_hash.
  for (const site of sites.filter((entry) => closed.has(entry.site_id))) {
    renderEntries.push({
      phase: SITE_RENDER_PHASE,
      site_id: site.site_id,
      started_at: FIXTURE_NOW,
      completed_at: FIXTURE_NOW,
      status: 'completed',
      input_hash: REVIEWED_RENDER_HASH,
      output_hash: site.dist_tree_hash,
      deliverables: [],
      error: null
    }, {
      phase: 'update-discard',
      site_id: site.site_id,
      started_at: FIXTURE_NOW,
      completed_at: FIXTURE_NOW,
      status: 'completed',
      input_hash: REVIEWED_RENDER_HASH,
      output_hash: site.dist_tree_hash,
      deliverables: [],
      error: DISCARD_REASON
    });
  }
  const open = new Set(openSites);
  const cycle: UpdateCycle = {
    cycle_id: 'cycle-1',
    opened_at: FIXTURE_NOW,
    sites: sites.filter((site) => open.has(site.site_id) || closed.has(site.site_id)).map((site) => ({
      site_id: site.site_id,
      suggestions_sha256: SUGGESTIONS_HASH,
      baseline_revision: site.revision,
      baseline_dist_tree_hash: site.dist_tree_hash,
      ideas: [],
      state: open.has(site.site_id) ? 'open' as const : 'discarded' as const
    })),
    gate_intent: null
  };
  return {
    _schema_version: '0.4.0',
    network_id: networkId,
    config_hash: 'fixture-config-hash',
    current_state: 'live',
    created_at: FIXTURE_NOW,
    updated_at: FIXTURE_NOW,
    sites: rows,
    phase_log: renderEntries,
    drip_history: null,
    teardown: null,
    indexing: null,
    operator_intents: null,
    update_cycles: [cycle]
  };
}

function writeWorkspaceState(specRoot: string, networkId: string, phase = 'review-prep', phaseIndex: number = v2PhaseIndex(phase), enteredAtMs = 1759358400000): void {
  hexFile(join(specRoot, 'workspaces', 'seo', 'orchestrator', 'state.md'), [
    '---',
    'mode: blueprint',
    'blueprint: satellite-network-v2',
    'blueprint_bindings:',
    '  network_id: ' + networkId,
    'phase: ' + phase,
    'current_phase_index: ' + phaseIndex,
    'phase_entered_at: ' + enteredAtMs,
    '---',
    ''
  ].join('\n'));
}

export async function createFixture(options: FixtureOptions = {}): Promise<DiscardFixture> {
  const project = createTempProjectRoot('discard-update-');
  const networkId = options.networkId ?? 'discard-fixture-2026-q4';
  const specRoot = join(project.root, '.spec');
  const controlRoot = join(specRoot, 'workspaces', 'seo', 'satellite-network', networkId);
  const artifactRoot = join(project.root, 'seo', 'satellite-network', networkId);
  symlinkSync(join(REPO, '.claude'), join(project.root, '.claude'), 'dir');
  mkdirSync(controlRoot, { recursive: true });
  mkdirSync(artifactRoot, { recursive: true });
  hexFile(join(specRoot, 'orchestrator', 'state.md'), '---\nworkspace: seo\n---\n');
  if (options.boundRun === true) writeWorkspaceState(specRoot, networkId);

  const revisions = { 'site-1': 'a'.repeat(64), 'site-2': 'b'.repeat(64) } as Record<string, string>;
  const sites: FixtureSite[] = [
    await buildSite(specRoot, networkId, 'site-1', artifactRoot, revisions['site-1']),
    await buildSite(specRoot, networkId, 'site-2', artifactRoot, revisions['site-2'])
  ];
  for (const siteId of options.openSites ?? ['site-1', 'site-2']) {
    addCycleBytes(join(artifactRoot, siteId), siteId);
  }
  const newDomain = new Set(options.newDomainSites ?? []);
  const config = satelliteConfigFixture({
    network_id: networkId,
    audit_evidence_ttl_days: 30,
    sites: sites.map((site, index) => ({
      site_id: site.site_id,
      site_type: 'info_or_blog' as const,
      working_title: site.site_id + ' Fixture',
      persona_angle: 'Fixture publisher',
      target_city: index === 0 ? 'Chicago' : 'Evanston',
      target_keywords: ['fixture keyword'],
      domain: newDomain.has(site.site_id)
        ? { mode: 'new' as const, preferred_name: site.site_id + '.example' }
        : { mode: 'existing' as const, preferred_name: site.site_id + '.example' }
    }))
  });
  writeJson(join(controlRoot, 'satellite-network-config.json'), config);
  const ledger = ledgerFor(networkId, sites, options.openSites ?? ['site-1', 'site-2'], options.closedSites ?? [], options.haltedSites ?? [], options.newDomainSites ?? []);
  if (options.noCycle === true || options.frozenLedger === true) {
    const { update_cycles: _cycles, ...withoutCycles } = ledger;
    writeJson(join(controlRoot, 'ledger.json'), options.frozenLedger === true ? { ...withoutCycles, _schema_version: '0.3.0' } : withoutCycles);
  } else {
    writeJson(join(controlRoot, 'ledger.json'), ledger);
  }
  writeJson(join(artifactRoot, '08-review', 'repairs.json'), {
    blueprint: 'satellite-network-v2',
    output_dir: '',
    units_per_batch: 10,
    gate_handoff_id: 'network-review-verify-gate-r1',
    repairs: [],
    review_results: sites.map((site) => ({
      site_id: site.site_id,
      result: 'pass',
      evidence_path: '08-review/site-review.json',
      build_record_hash: site.snapshot_build_record_hash,
      dist_tree_hash: site.dist_tree_hash,
      capture_manifest_hash: site.snapshot_capture_manifest_hash
    })),
    p2_coverage: []
  });
  // Audit freshness is creation-relative: the approve gate compares this stamp
  // with the real clock under the configured TTL, so the fixture must not
  // reuse FIXTURE_NOW here (unlike every historical record above).
  writeJson(join(artifactRoot, '09-network', 'network-deploy-readiness.json'), {
    overall_status: 'pass',
    network_audit_completed_at: new Date().toISOString()
  });

  const env = (): NodeJS.ProcessEnv => ({
    ...process.env,
    CLAUDE_PROJECT_DIR: project.root,
    TAMDOMA_TEST_SPEC_ROOT: specRoot
  });
  const run = (script: string, args: string[]): CliResult => {
    const result = spawnSync(process.execPath, [script, ...args], {
      cwd: REPO,
      encoding: 'utf8',
      env: env()
    });
    return { code: result.status ?? -1, stdout: result.stdout ?? '', stderr: result.stderr ?? '' };
  };

  const fixture: DiscardFixture = {
    project,
    networkId,
    specRoot,
    controlRoot,
    artifactRoot,
    sites,
    siteRoot(siteId) { return join(artifactRoot, siteId); },
    ledgerPath() { return join(controlRoot, 'ledger.json'); },
    readLedger() { return JSON.parse(readFileSync(join(controlRoot, 'ledger.json'), 'utf8')) as NetworkLedger; },
    writeLedger(ledger) { writeJson(join(controlRoot, 'ledger.json'), ledger); },
    readConfig() { return JSON.parse(readFileSync(join(controlRoot, 'satellite-network-config.json'), 'utf8')) as SatelliteNetworkConfig; },
    envelopePath() { return join(artifactRoot, '08-review', 'repairs.json'); },
    snapshotTreeRoot(siteId) { return join(controlRoot, 'deployed', siteId, 'revisions', revisions[siteId], 'tree'); },
    hookStatePath() { return join(specRoot, 'workspaces', 'seo', 'orchestrator', '.hook-state.json'); },
    stateMdPath() { return join(specRoot, 'workspaces', 'seo', 'orchestrator', 'state.md'); },
    readGate() {
      if (!existsSync(fixture.hookStatePath())) return null;
      const state = JSON.parse(readFileSync(fixture.hookStatePath(), 'utf8')) as { checkpoint_gate?: CheckpointGateState };
      return state.checkpoint_gate ?? null;
    },
    writeGate(status = 'awaiting_user', options: { approvalSkill?: string } = {}) {
      const gate: CheckpointGateState = {
        blueprint: 'satellite-network-v2',
        phase: 'network-human-gate',
        phaseIndex: GATE_PHASE_INDEX,
        skill: 'manual',
        scope: null,
        status,
        createdAt: Date.now(),
        resolvedAt: status === 'awaiting_user' ? null : Date.now(),
        override: null,
        ...(options.approvalSkill !== undefined ? { approval_skill: options.approvalSkill } : {})
      };
      writeJson(fixture.hookStatePath(), { checkpoint_gate: gate });
    },
    stampGate(prompt = 'approve the network') {
      const hook = join(REPO, '.claude', 'hooks', 'userprompt', 'userprompt-controls.ts');
      const reply = spawnSync(process.execPath, [hook], {
        input: JSON.stringify({ hook_event_name: 'UserPromptSubmit', session_id: 'discard-fixture', prompt }),
        env: env(),
        cwd: project.root,
        encoding: 'utf8'
      });
      if (reply.status !== 0) {
        throw new Error('prompt hook failed (exit ' + reply.status + '): ' + reply.stderr);
      }
    },
    writeGatePhase(opts: { phaseIndex?: number; phase?: string; enteredAtMs?: number } = {}) {
      writeWorkspaceState(specRoot, networkId, opts.phase ?? 'network-human-gate', opts.phaseIndex ?? GATE_PHASE_INDEX, opts.enteredAtMs ?? Date.now());
    },
    async recordGateIntent(opts: { recordedAt?: string; discardSites?: string[]; intentSites?: string[]; distDriftSites?: string[] } = {}) {
      const drifted = new Set(opts.distDriftSites ?? []);
      const sites = [];
      for (const siteId of opts.intentSites ?? ['site-2']) {
        sites.push({
          site_id: siteId,
          build_record_hash: await buildRecordFileHash(fixture.siteRoot(siteId)),
          dist_tree_hash: drifted.has(siteId) ? '0'.repeat(64) : await treeHash(join(fixture.siteRoot(siteId), '07-build', 'dist'), [])
        });
      }
      const intent: GateIntent = {
        recorded_at: opts.recordedAt ?? INTENT_RECORDED_AT,
        reason: DISCARD_REASON,
        discard_sites: opts.discardSites ?? ['site-1'],
        halt_sites: [],
        sites
      };
      const ledger = fixture.readLedger();
      const cycles = ledger.update_cycles as UpdateCycle[];
      cycles[cycles.length - 1].gate_intent = intent;
      fixture.writeLedger(ledger);
      return intent;
    },
    // Simulates the cycle's network-build for an open site: record file, audit
    // payload, site review, and the ledger's site-render output_hash all move
    // to the current dist tree hash.
    async rebuildCycleSite(siteId) {
      const siteRoot = fixture.siteRoot(siteId);
      const distHash = await treeHash(join(siteRoot, '07-build', 'dist'), []);
      await writeBuildRecord(siteRoot, {
        _schema_version: '1.0.0',
        site_id: siteId,
        renderer_version: 'fixture-renderer-2',
        site_url: 'https://' + siteId + '.example',
        dist_tree_hash: distHash,
        input_hashes: await currentBuildInputHashes(siteRoot),
      });
      const recordHash = await buildRecordFileHash(siteRoot);
      const manifestHash = fileSha(join(siteRoot, '08-review', 'capture', 'manifest.json'));
      writeJson(join(siteRoot, '08-audit', 'per-site-comparison-payload.json'), {
        source_artifact_hashes: { dist_tree_hash: distHash }
      });
      await writeSiteReview(siteRoot, {
        _schema_version: '1.0.0',
        site_id: siteId,
        build_record_hash: recordHash,
        dist_tree_hash: distHash,
        capture_manifest_hash: manifestHash,
        review_session_id: 'fixture-review-2',
        p1: [{ url_path: '/', width: 360, result: 'pass', evidence: [] }],
            result: 'pass',
        findings: []
      });
      const ledger = fixture.readLedger();
      const render = ledger.phase_log.filter((entry) => entry.site_id === siteId && entry.phase === SITE_RENDER_PHASE && entry.status === 'completed').at(-1);
      if (render !== undefined) render.output_hash = distHash;
      fixture.writeLedger(ledger);
    },
    // Re-reviewed envelope over live bytes: every site listed gets a
    // review_results entry hashed from the current files; pairs among the
    // listed sites get p2_coverage rows for each shared page kind and region.
    async rereview(opts: { failSites?: string[] } = {}) {
      const failing = new Set(opts.failSites ?? []);
      const results = [];
      for (const site of fixture.sites) {
        const siteRoot = fixture.siteRoot(site.site_id);
        results.push({
          site_id: site.site_id,
          result: failing.has(site.site_id) ? 'fail' : 'pass',
          evidence_path: '08-review/site-review.json',
          build_record_hash: await buildRecordFileHash(siteRoot),
          dist_tree_hash: await treeHash(join(siteRoot, '07-build', 'dist'), []),
          capture_manifest_hash: fileSha(join(siteRoot, '08-review', 'capture', 'manifest.json'))
        });
      }
      const sitemap = (siteId: string): { page_kind: string }[] =>
        (JSON.parse(readFileSync(join(fixture.siteRoot(siteId), '03-ia', 'sitemap.json'), 'utf8')) as { pages: { page_kind: string }[] }).pages;
      const p2: { sites: [string, string]; page_kind: string; region: string; covered_by: string }[] = [];
      for (let left = 0; left < fixture.sites.length; left += 1) {
        for (let right = left + 1; right < fixture.sites.length; right += 1) {
          const a = fixture.sites[left].site_id;
          const b = fixture.sites[right].site_id;
          const shared = sitemap(a).map((page) => page.page_kind).filter((kind) => sitemap(b).some((page) => page.page_kind === kind));
          for (const kind of shared) {
            for (const region of ['chrome', 'main']) {
              p2.push({ sites: [a, b], page_kind: kind, region, covered_by: a });
            }
          }
        }
      }
      writeJson(fixture.envelopePath(), {
        blueprint: 'satellite-network-v2',
        output_dir: '',
        units_per_batch: 10,
        gate_handoff_id: 'network-review-verify-gate-r2',
        repairs: [],
        review_results: results,
        p2_coverage: p2
      });
    },
    runDiscard(siteId, reason = DISCARD_REASON) { return run(DISCARD_SCRIPT, [networkId, siteId, reason]); },
    runApprove(args = [networkId]) { return run(APPROVE_SCRIPT, args); },
    runApproveIntent(extraArgs = []) { return run(APPROVE_SCRIPT, ['--from-recorded-intent', networkId, ...extraArgs]); },
    runReject(sites, reason = DISCARD_REASON) { return run(REJECT_SCRIPT, [networkId, reason, ...sites]); },
    runEval(code) { return run('-e', [code]); }
  };
  return fixture;
}

// sha256 of "relpath:digest" lines over every regular file under root, sorted
// (deployed-snapshot byte format). Used for pre/post zero-byte comparisons.
export function treeDigest(root: string): string {
  const entries: string[] = [];
  const walk = (dir: string): void => {
    if (!existsSync(dir)) return;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile()) entries.push(join(dir, entry.name));
    }
  };
  walk(root);
  const lines = entries
    .map((file) => file.slice(root.length + 1).split('\\').join('/') + ':' + fileSha(file))
    .sort();
  return createHash('sha256').update(lines.join('\n')).digest('hex');
}
