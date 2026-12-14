/**
 * unit-path-authority Test
 *
 * Proves the leaf's five done-criteria: unit-outcomes resolves each unit's
 * output path and input paths from the manifest unit only, so recording and
 * re-checking hash the same identities.
 *
 * T1 runs the real design-prep.ts on a scratch fixture network (built site
 * named for redesign), records a worker log through the real evaluator, and
 * closes the phase through the real advance-phase.ts (criterion 1), with the
 * spec-tamper currency check inline (criterion 2).
 * T2 runs the real batch-lane.ts create and re-checks its manifest through
 * the same evaluator, guarding the lane that must behave exactly as before
 * (criterion 3).
 * T3 records an outcome under the old spelling (repo-relative item path,
 * output_dir-relative manifest spec_path), respells the manifest, and shows
 * the record dead: not current, listed by unfinishedUnits, never self-cured
 * (criterion 4).
 * T4 poisons a handoff item's path/spec_path and shows the manifest unit
 * still wins, plus a source-level check that unitPathOf's absoluteness
 * heuristic and the item overlay are gone (criterion 5).
 */

import * as fs from 'fs';
import * as path from 'path';
import { afterAll, beforeAll, expect, test } from 'bun:test';
import { load as loadYaml } from 'js-yaml';
import { createScratchRepo } from './harness/scratch-repo';

// The akrogon run-check wrapper exports a spec-root override for its own
// harness; these tests resolve .spec under the scratch repo only.
delete process.env.TAMDOMA_TEST_SPEC_ROOT;

const {
  evaluateAttempt,
  readOutcomes,
  unfinishedUnits,
  unitStatus,
  requestIdFor,
} = require('../../skills/_shared/scripts/unit-outcomes') as typeof import('../../skills/_shared/scripts/unit-outcomes');
const { setRepoRootOverride, resetRepoRootCache } = require('../../skills/_shared/libraries/repo-paths');

const SOURCE_ROOT = path.resolve(__dirname, '../../..');
const DESIGN_PREP = path.join(SOURCE_ROOT, '.claude/skills/design-satellite-homepage/scripts/design-prep.ts');
const BATCH_LANE = path.join(SOURCE_ROOT, '.claude/skills/_shared/scripts/batch-lane.ts');
const ADVANCE_PHASE = path.join(SOURCE_ROOT, '.claude/workflow/scripts/advance-phase.ts');
const UNIT_OUTCOMES_SRC = path.join(SOURCE_ROOT, '.claude/skills/_shared/scripts/unit-outcomes.ts');
const CONFIG_FIXTURE = path.join(
  SOURCE_ROOT,
  '.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/seed/control/satellite-network-config.json',
);
const SITEMAP_FIXTURE = path.join(
  SOURCE_ROOT,
  '.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/seed/artifact/site-1/03-ia/sitemap.json',
);

const scratch = createScratchRepo('unit-path-authority-');
const SITE = 'site-1';
const ENTERED_AT = Date.now() - 60000;

interface RunResult { code: number; stdout: string; stderr: string }

function run(scriptArgs: string[]): RunResult {
  const env: Record<string, string | undefined> = { ...process.env, CLAUDE_PROJECT_DIR: scratch.root };
  delete env.TAMDOMA_TEST_SPEC_ROOT;
  const proc = Bun.spawnSync([process.execPath, ...scriptArgs], {
    cwd: scratch.root,
    stdout: 'pipe',
    stderr: 'pipe',
    env,
  });
  return { code: proc.exitCode ?? -1, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
}

function writeText(rel: string, content: string): string {
  const abs = path.join(scratch.root, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
  return abs;
}

function writeJson(rel: string, value: unknown): string {
  return writeText(rel, JSON.stringify(value, null, 2) + '\n');
}

function readYaml(rel: string): Record<string, unknown> {
  return loadYaml(fs.readFileSync(path.join(scratch.root, rel), 'utf8')) as Record<string, unknown>;
}

function writeWorkerLog(logRel: string, skill: string, unitId: string, outputs: string[]): string {
  return writeText(logRel, [
    '---',
    'skill: ' + skill,
    'result: DONE',
    'coverage: complete',
    'units:',
    '  - unit_id: ' + unitId,
    '    result: done',
    outputs.length === 0 ? '    outputs: []' : '    outputs:\n' + outputs.map((o) => '      - ' + JSON.stringify(o)).join('\n'),
    '    findings: []',
    '---',
    '',
    '# worker log',
    '',
  ].join('\n'));
}

// A built site named for redesign: package manifest, build record, display
// copy, a network-level design request naming the site, and directions so
// prep runs the site stage directly.
function seedNetwork(net: string): { netRel: string } {
  const netRel = 'seo/satellite-network/' + net;
  const specNet = '.spec/workspaces/seo/satellite-network/' + net;
  const config = JSON.parse(fs.readFileSync(CONFIG_FIXTURE, 'utf8')) as Record<string, unknown>;
  config.network_id = net;
  const sites = config.sites as Record<string, unknown>[];
  sites.length = 1;
  sites[0] = { ...sites[0], site_id: SITE };
  writeJson(specNet + '/satellite-network-config.json', config);
  writeText(specNet + '/ledger.json', '{}\n');

  // Schema-current build record (build-record.schema.json): parseBuildRecord
  // halts on a bare record, and every packaged site reaching the chrome
  // migration loop hits loadSitemap, so the sitemap fixture comes along.
  const emptyHash = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
  writeJson(netRel + '/' + SITE + '/07-build/build-record.json', {
    _schema_version: '1.0.0',
    site_id: SITE,
    renderer_version: '1.12.0',
    site_url: 'https://' + SITE + '.test',
    dist_tree_hash: emptyHash,
    input_hashes: {
      persona: emptyHash,
      sitemap: emptyHash,
      page_schema: emptyHash,
      link_plan: emptyHash,
      dilutors: emptyHash,
      content: emptyHash,
      weave_manifest: emptyHash,
      tokens: emptyHash,
      images: emptyHash,
      variant_assignment: emptyHash,
    },
  });
  fs.mkdirSync(path.join(scratch.root, netRel, SITE, '03-ia'), { recursive: true });
  fs.copyFileSync(SITEMAP_FIXTURE, path.join(scratch.root, netRel, SITE, '03-ia', 'sitemap.json'));
  writeJson(netRel + '/' + SITE + '/06-images/photos.json', {
    _schema_version: '1.0.0', entries: [], _content_hashes: {},
  });
  writeJson(netRel + '/' + SITE + '/04-content/home-display.json', {
    schema_version: 1,
    headline: { text: 'Fixture headline', claims: [] },
    lines: [],
  });
  writeJson(netRel + '/' + SITE + '/05-design-system/site-design/manifest.json', {
    manifest_version: 2,
    cycle: 1,
    revision: 1,
    repairs_used: 0,
    templates: { home: 'templates/home.html' },
  });
  writeText(netRel + '/' + SITE + '/05-design-system/site-design/templates/home.html', '<main><h1>{{page.title}}</h1>{{{display.lines}}}{{{body}}}</main>');
  writeJson(netRel + '/00-network/homepage-design-request.json', { operator_named_sites: [SITE], operator_reasons: { [SITE]: 'operator reason for ' + SITE } });
  // The directions gate requires a non-empty idea for every page kind the
  // sitemap fixture uses (home, about, article, contact) and no extras.
  writeJson(netRel + '/00-network/homepage-directions.json', [
    {
      site_id: SITE,
      direction: 'direct',
      kinds: {
        home: 'Lead with the site promise.',
        about: 'Tell the practice story.',
        article: 'Answer the injury question.',
        contact: 'Make booking obvious.',
      },
      arrangements: {
        home: 'grid',
        about: 'split',
        article: 'one-column',
        contact: 'two-column',
      },
      lockup: 'integrated',
      pinning: 'sticky',
    },
  ]);
  return { netRel };
}

function seedOrchestrator(): void {
  writeText('.spec/orchestrator/state.md', '---\nworkspace: seo\n---\n# root\n');
  writeText('.spec/orchestrator/git-config.yaml', 'git_automation:\n  enabled: false\n');
  writeText('.spec/workspaces/seo/orchestrator/state.md', [
    '---',
    'mode: blueprint',
    'blueprint: satellite-network-v2',
    'phase: network-homepage-design',
    'current_phase_index: 9',
    'phase_entered_at: ' + ENTERED_AT,
    'blueprint_bindings:',
    '  network_id: "upa-net-2026-01"',
    '---',
    '# state',
    '',
  ].join('\n'));
  writeText('.spec/workspaces/seo/orchestrator/.hook-state.json', '{}\n');
}

function wsStateField(key: string): string | null {
  const content = fs.readFileSync(path.join(scratch.root, '.spec/workspaces/seo/orchestrator/state.md'), 'utf8');
  const match = content.match(new RegExp('^' + key + ': *(.*)$', 'm'));
  return match ? match[1].trim() : null;
}

function writeHookState(state: Record<string, unknown>): void {
  writeText('.spec/workspaces/seo/orchestrator/.hook-state.json', JSON.stringify(state, null, 2) + '\n');
}

beforeAll(() => {
  setRepoRootOverride(scratch.root);
});

afterAll(() => {
  resetRepoRootCache();
  scratch.cleanup();
});

test('design-prep + evaluator + advance-phase: manifest unit is the only identity', () => {
  const net = 'upa-net-2026-01';
  const { netRel } = seedNetwork(net);
  seedOrchestrator();

  const prep = run([DESIGN_PREP, net]);
  expect(prep.code, 'design-prep exit ' + prep.code + ': ' + prep.stderr).toBe(0);

  const manifestRel = netRel + '/00-network/homepage-design-manifest.yaml';
  const manifest = readYaml(manifestRel);
  const units = manifest.units as Record<string, unknown>[];
  const unit = units.find((u) => u.unit_id === SITE);
  expect(unit, 'manifest units: ' + JSON.stringify(units)).toBeDefined();
  const manifestDir = path.join(scratch.root, netRel, '00-network');

  const handoffRel = netRel + '/00-network/homepage-design-handoffs/' + SITE + '.json';
  const handoff = JSON.parse(fs.readFileSync(path.join(scratch.root, handoffRel), 'utf8')) as Record<string, unknown>;
  const items = (handoff.work as { items: Record<string, unknown>[] }).items;
  const item = items.find((i) => i.unit_id === SITE);
  expect(item, 'handoff items: ' + JSON.stringify(items)).toBeDefined();

  // One spelling: the manifest unit and the handoff item name the same spec,
  // and the item's path resolves to the manifest unit's path under output_dir.
  const specRel = netRel + '/00-network/homepage-design-specs/' + SITE + '.yaml';
  expect(unit!.spec_path).toBe(specRel);
  expect(item!.spec_path).toBe(specRel);
  expect(unit!.path).toBe(SITE + '/05-design-system/site-design/manifest.json');
  const artifactRel = netRel + '/' + (unit!.path as string);
  const artifactAbs = path.join(scratch.root, artifactRel);
  expect(String(item!.path).replace(/^\/+/, '')).toBe(artifactRel);

  // Worker lands the revision-2 package and reports done against it.
  writeJson(artifactRel, { manifest_version: 2, cycle: 1, revision: 2, repairs_used: 0 });
  const logRel = (handoff.outputs as { log_path: string }).log_path;
  writeWorkerLog(logRel, 'design-satellite-homepage', SITE, [String(item!.path)]);

  const outcomes = evaluateAttempt(handoffRel, logRel);
  const outcome = outcomes.find((u) => u.unit_id === SITE);
  expect(outcome?.disposition, JSON.stringify(outcome?.evidence)).toBe('complete');

  const requestId = requestIdFor(manifest as Parameters<typeof requestIdFor>[0]);
  let record = readOutcomes(manifestDir).requests[requestId]?.units[SITE];
  expect(record?.disposition).toBe('complete');
  expect(record?.current).toBe(true);
  expect(unfinishedUnits(manifestDir, manifest as Parameters<typeof unfinishedUnits>[1]).has(SITE)).toBe(false);
  expect(unitStatus(manifestDir, { unit_id: SITE })).toBe('complete');

  // Criterion 2: spec tamper voids the record; restoring the bytes restores it.
  const specAbs = path.join(scratch.root, specRel);
  const specBytes = fs.readFileSync(specAbs);
  fs.appendFileSync(specAbs, '# tamper\n');
  record = readOutcomes(manifestDir).requests[requestId]?.units[SITE];
  expect(record?.current).toBe(false);
  expect(unitStatus(manifestDir, { unit_id: SITE })).toBe('pending');
  expect(unfinishedUnits(manifestDir, manifest as Parameters<typeof unfinishedUnits>[1]).has(SITE)).toBe(true);
  fs.writeFileSync(specAbs, specBytes);
  expect(readOutcomes(manifestDir).requests[requestId]?.units[SITE]?.current).toBe(true);
  expect(unitStatus(manifestDir, { unit_id: SITE })).toBe('complete');

  // The admitted dispatch record, then the real phase close.
  writeHookState({
    skill_dispatches: {
      ['dispatch-' + SITE]: {
        session_id: 'session-upa',
        skill: 'design-satellite-homepage',
        handoff_path: handoffRel,
        log_path: logRel,
        window_key: 'dispatch-' + SITE,
        opened_at: ENTERED_AT + 1000,
        completed_at: ENTERED_AT + 2000,
      },
    },
  });
  const advance = run([ADVANCE_PHASE, '--from', 'network-homepage-design', '--manifest', manifestRel]);
  expect(advance.code, 'advance-phase stderr: ' + advance.stderr).toBe(0);
  expect(advance.stdout).toContain('network-homepage-design -> network-build');
  expect(wsStateField('phase')).toBe('network-build');
});

test('batch-lane create manifest records and re-checks complete/current as before', () => {
  const dir = '.temp/unit-path-authority/batch-lane';
  const outAbs = path.join(scratch.root, dir, 'out');
  const specAbs = path.join(scratch.root, dir, 'specs/u1.yaml');
  writeText(dir + '/specs/u1.yaml', 'unit_id: u1\n');
  writeText(dir + '/manifest.yaml', [
    'blueprint: test-blueprint',
    'output_dir: out',
    'units:',
    '- unit_id: u1',
    '  unit_type: service-page',
    '  path: pages/u1.md',
    '  spec_path: ' + specAbs,
    '  source_paths: []',
    '  status: pending',
    '',
  ].join('\n'));
  writeText(dir + '/assignments.yaml', 'batches:\n- batch_id: 1\n  unit_ids: [u1]\n');
  writeText(dir + '/objective.txt', 'Produce every unit the handoff carries.\n');
  writeText(dir + '/parent.json', JSON.stringify({
    '$schema': 'handoff-v1', id: 'parent-blueprint-1', mode: 'blueprint', skill: 'write-content',
    blueprint: 'test-blueprint', phase: 'fixture-phase',
    inputs: {}, outputs: { log_path: '/.temp/unit-path-authority/parent.md' },
  }, null, 2) + '\n');

  const handoffDirRel = dir + '/handoffs';
  const create = run([
    BATCH_LANE, 'create',
    dir + '/manifest.yaml',
    dir + '/assignments.yaml',
    handoffDirRel,
    'upa', '1',
    dir + '/objective.txt',
    '.spec/testing/logs/write-batch',
    dir + '/parent.json', 'write-batch',
  ]);
  expect(create.code, 'batch-lane create: ' + create.stderr).toBe(0);

  const emitted = fs.readdirSync(path.join(scratch.root, handoffDirRel)).filter((f) => f.endsWith('.json'));
  expect(emitted.length).toBe(1);
  const handoffRel = handoffDirRel + '/' + emitted[0];
  const handoff = JSON.parse(fs.readFileSync(path.join(scratch.root, handoffRel), 'utf8')) as Record<string, unknown>;
  const item = (handoff.work as { items: Record<string, unknown>[] }).items[0];
  // batch-lane still emits outdir-rebased item paths and the manifest's
  // spec_path verbatim.
  expect(item.path).toBe('/' + dir + '/out/pages/u1.md');
  expect(item.spec_path).toBe(specAbs);

  const artifactAbs = path.join(outAbs, 'pages/u1.md');
  writeText(dir + '/out/pages/u1.md', '# u1 page\n');
  const logRel = dir + '/log-u1.md';
  writeWorkerLog(logRel, 'write-batch', 'u1', [String(item.path)]);

  const manifestDir = path.join(scratch.root, dir);
  const manifest = readYaml(dir + '/manifest.yaml');
  const outcomes = evaluateAttempt(handoffRel, logRel);
  expect(outcomes[0]?.disposition, JSON.stringify(outcomes[0]?.evidence)).toBe('complete');

  const requestId = requestIdFor(manifest as Parameters<typeof requestIdFor>[0]);
  expect(readOutcomes(manifestDir).requests[requestId]?.units.u1?.current).toBe(true);
  expect(unitStatus(manifestDir, { unit_id: 'u1' })).toBe('complete');
  fs.appendFileSync(specAbs, '# tamper\n');
  expect(unitStatus(manifestDir, { unit_id: 'u1' })).toBe('pending');
});

test('old-spelling record reads not current, lists unfinished, never self-cures', () => {
  const net = 'upa-old-2026-01';
  const netRel = 'seo/satellite-network/' + net;
  const specRel = netRel + '/00-network/homepage-design-specs/' + SITE + '.yaml';
  const artifactRel = netRel + '/' + SITE + '/05-design-system/site-design/manifest.json';
  writeText(specRel, 'unit: site\nsite_id: ' + SITE + '\n');
  writeJson(artifactRel, { manifest_version: 2, cycle: 1, revision: 1, repairs_used: 0 });

  const manifestRel = netRel + '/00-network/homepage-design-manifest.yaml';
  const renderManifest = (specPath: string): string => [
    'blueprint: satellite-network-v2',
    'output_dir: /' + netRel,
    'units_per_batch: 1',
    'updated: "2026-10-27T00:00:00.000Z"',
    'units:',
    '- unit_id: ' + SITE,
    '  unit_type: site',
    '  path: ' + SITE + '/05-design-system/site-design/manifest.json',
    '  spec_path: ' + specPath,
    '  status: pending',
    '',
  ].join('\n');

  // The old spelling: manifest spec_path output_dir-relative, item path
  // repo-relative — exactly what design-prep wrote before the fix.
  writeText(manifestRel, renderManifest('00-network/homepage-design-specs/' + SITE + '.yaml'));
  const handoffRel = netRel + '/00-network/homepage-design-handoffs/' + SITE + '.json';
  writeJson(handoffRel, {
    $schema: 'handoff-v1',
    id: 'homepage-design-' + net + '-' + SITE + '-1',
    mode: 'blueprint',
    skill: 'design-satellite-homepage',
    blueprint: 'satellite-network-v2',
    phase: 'network-homepage-design',
    route: 'default',
    objective: 'fixture',
    inputs: { manifest_path: manifestRel },
    outputs: { log_path: '.spec/workspaces/seo/satellite-network/' + net + '/design-logs/old.md' },
    work: {
      items: [{
        unit_id: SITE,
        unit_type: 'site',
        path: artifactRel,
        spec_path: specRel,
      }],
    },
  });
  const logRel = '.spec/workspaces/seo/satellite-network/' + net + '/design-logs/old.md';
  writeWorkerLog(logRel, 'design-satellite-homepage', SITE, [artifactRel]);

  const manifestDir = path.join(scratch.root, netRel, '00-network');
  const oldManifest = readYaml(manifestRel);
  const outcomes = evaluateAttempt(handoffRel, logRel);
  const oldRequestId = requestIdFor(oldManifest as Parameters<typeof requestIdFor>[0]);
  const live = readOutcomes(manifestDir).requests[oldRequestId]?.units[SITE];
  // Under the old manifest text the record belongs to a live request and is
  // evaluated against it; the doubled artifact path is the pre-fix failure
  // this leaf removes, so only the recorded outcome is pinned here.
  expect(live?.disposition).toBe(outcomes[0]?.disposition);

  // design-prep re-renders the manifest under the new spec_path spelling:
  // same unit, same files, a different request identity.
  writeText(manifestRel, renderManifest(specRel));
  const newManifest = readYaml(manifestRel);
  const newRequestId = requestIdFor(newManifest as Parameters<typeof requestIdFor>[0]);
  expect(newRequestId).not.toBe(oldRequestId);

  const dead = readOutcomes(manifestDir);
  const deadRecord = dead.requests[oldRequestId]?.units[SITE];
  expect(deadRecord?.current).toBe(false);
  expect(unfinishedUnits(manifestDir, newManifest as Parameters<typeof unfinishedUnits>[1]).has(SITE)).toBe(true);
  expect(unitStatus(manifestDir, { unit_id: SITE })).toBe('pending');

  // Nothing marks it current short of a new dispatch: a bare re-read of the
  // store returns the same verdicts, byte for byte.
  const again = readOutcomes(manifestDir);
  expect(again.requests[oldRequestId]?.units[SITE]?.current).toBe(false);
  expect(again.requests[oldRequestId]?.units[SITE]?.revisions_current).toBe(deadRecord?.revisions_current);
});

test('manifest unit wins over a poisoned item; heuristic and overlay are gone', () => {
  const net = 'upa-decoy-2026-01';
  const netRel = 'seo/satellite-network/' + net;
  const specRel = netRel + '/00-network/homepage-design-specs/' + SITE + '.yaml';
  const artifactRel = netRel + '/' + SITE + '/05-design-system/site-design/manifest.json';
  writeText(specRel, 'unit: site\nsite_id: ' + SITE + '\n');
  writeJson(artifactRel, { manifest_version: 2, cycle: 1, revision: 1, repairs_used: 0 });

  const manifestRel = netRel + '/00-network/homepage-design-manifest.yaml';
  writeText(manifestRel, [
    'blueprint: satellite-network-v2',
    'output_dir: /' + netRel,
    'units:',
    '- unit_id: ' + SITE,
    '  unit_type: site',
    '  path: ' + SITE + '/05-design-system/site-design/manifest.json',
    '  spec_path: ' + specRel,
    '  status: pending',
    '',
  ].join('\n'));
  const handoffRel = netRel + '/handoff-decoy.json';
  writeJson(handoffRel, {
    $schema: 'handoff-v1',
    id: 'decoy-1',
    mode: 'blueprint',
    skill: 'design-satellite-homepage',
    blueprint: 'satellite-network-v2',
    phase: 'network-homepage-design',
    inputs: { manifest_path: manifestRel },
    outputs: { log_path: '.spec/workspaces/seo/satellite-network/' + net + '/design-logs/decoy.md' },
    work: {
      items: [{
        unit_id: SITE,
        unit_type: 'site',
        // Identity fields a buggy resolver would read: paths that exist
        // nowhere, so any read of them is observable.
        path: 'no/such/decoy-output.json',
        spec_path: 'no/such/decoy-spec.yaml',
      }],
    },
  });
  const logRel = '.spec/workspaces/seo/satellite-network/' + net + '/design-logs/decoy.md';
  writeWorkerLog(logRel, 'design-satellite-homepage', SITE, []);

  const manifestDir = path.join(scratch.root, netRel, '00-network');
  const manifest = readYaml(manifestRel);
  const outcomes = evaluateAttempt(handoffRel, logRel);
  expect(outcomes[0]?.disposition, JSON.stringify(outcomes[0]?.evidence)).toBe('complete');

  const requestId = requestIdFor(manifest as Parameters<typeof requestIdFor>[0]);
  const record = readOutcomes(manifestDir).requests[requestId]?.units[SITE];
  expect(record?.current).toBe(true);
  for (const key of Object.keys(record?.artifact_revision ?? {})) {
    expect(key.includes('no/such/')).toBe(false);
  }
  // The recorded input hash binds the manifest's spec, not the item's decoy:
  // tampering the real spec voids currency.
  const specAbs = path.join(scratch.root, specRel);
  fs.appendFileSync(specAbs, '# tamper\n');
  expect(unitStatus(manifestDir, { unit_id: SITE })).toBe('pending');
});

test('OS-absolute output_dir resolves through resolveOutputDir, not verbatim', () => {
  // Declare an absolute key outside scratch without allocating it. The
  // repo-relative mirror belongs to scratch cleanup.
  const tmpBase: string = path.join(path.dirname(scratch.root), 'upa-osabs-' + path.basename(scratch.root));
  const outAbs = tmpBase + '/out';
  writeText(tmpBase.slice(1) + '/out/pages/u1.md', '# u1 page\n');
  const specAbs = path.join(scratch.root, 'osabs-spec.md');
  fs.writeFileSync(specAbs, 'spec body\n');
  const dir = 'lanes/osabs';
  writeText(dir + '/manifest.yaml', [
    'blueprint: test-blueprint',
    'output_dir: ' + outAbs,
    'units:',
    '  - unit_id: u1',
    '    unit_type: service-page',
    '    path: pages/u1.md',
    '    spec_path: ' + specAbs,
    '    status: pending',
    '',
  ].join('\n'));

  const handoffRel = dir + '/handoff.json';
  writeJson(handoffRel, {
    '$schema': 'handoff-v1',
    id: 'osabs-r1-b1',
    mode: 'blueprint',
    skill: 'write-batch',
    blueprint: 'test-blueprint',
    phase: 'testing',
    inputs: { manifest_path: dir + '/manifest.yaml' },
    outputs: { log_path: dir + '/log-u1.md' },
    work: { items: [{ unit_id: 'u1', path: '/' + tmpBase.slice(1) + '/out/pages/u1.md' }] },
  });
  const logRel = dir + '/log-u1.md';
  writeWorkerLog(logRel, 'write-batch', 'u1', ['/' + tmpBase.slice(1) + '/out/pages/u1.md']);

  const manifestDir = path.join(scratch.root, dir);
  const manifest = readYaml(dir + '/manifest.yaml');
  const outcomes = evaluateAttempt(handoffRel, logRel);
  expect(outcomes[0]?.disposition, JSON.stringify(outcomes[0])).toBe('complete');

  const requestId = requestIdFor(manifest as Parameters<typeof requestIdFor>[0]);
  expect(readOutcomes(manifestDir).requests[requestId]?.units.u1?.current).toBe(true);
  expect(unitStatus(manifestDir, { unit_id: 'u1' })).toBe('complete');
  expect(fs.existsSync(tmpBase), tmpBase).toBe(false);
});

test('unitPathOf carries no absoluteness heuristic and no item overlay', () => {
  const source = fs.readFileSync(UNIT_OUTCOMES_SRC, 'utf8');
  const unitPathBody = source.slice(source.indexOf('const unitPathOf'), source.indexOf('const inputPathsOf'));
  expect(unitPathBody.includes('resolvePath(')).toBe(false);
  expect(unitPathBody.includes('isAbsolute(')).toBe(false);
  expect(unitPathBody.includes('item')).toBe(false);
  expect(source.includes('...manifestUnit, ...item')).toBe(false);
});
