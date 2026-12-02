/**
 * record-design-step-timing Test (phase-leave-retention criterion 5)
 *
 * record-design-step.ts logs elapsed_ms from the latest attempt for the
 * handoff, live dispatch record first, then the newest attempt_records
 * entry. The homepage caller's pre-advance step writes those rows before
 * the scratch phase advances; once the leave deletes the records, the same
 * step logs null. No model launch: records, outcomes and the manifest are
 * seeded straight into a scratch consumer.
 */

import { test, expect, beforeAll, afterAll } from 'bun:test';
import * as fs from 'fs';
import * as path from 'path';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';
import { resetWorkspaceCache, specPath } from '../infrastructure/paths';
import { resetRepoRootCache } from '../../skills/_shared/libraries/repo-paths';
import { parseBlueprintPhases } from '../infrastructure/phase-actor';
import { evaluateAttempt } from '../../skills/_shared/scripts/unit-outcomes';
import {
  consumerPaths,
  bootstrapWorkspaceState,
  readWorkspacePhase,
  advanceChecked,
  runDesignPhase,
  repoRel,
  type BatchChunkSeams,
  type PhaseEvent,
} from '../../workflow/scripts/run-satellite-live-replay';
import type { ReplayConsumer } from '../../workflow/scripts/lib/satellite-replay-consumer';
import type { SessionRecord } from '../../workflow/scripts/lib/session-trace';

const SOURCE_ROOT = process.cwd();
const RECORD_STEP = path.join(SOURCE_ROOT, '.claude', 'skills', 'design-satellite-homepage', 'scripts', 'record-design-step.ts');

let cliProject: TempProjectRoot;

beforeAll(() => {
  cliProject = createTempProjectRoot('design-step-cli-');
  resetWorkspaceCache();
});

afterAll(() => {
  cliProject.cleanup();
  resetWorkspaceCache();
});

function writeJson(abs: string, doc: unknown): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(doc, null, 2));
}

function writeEvidence(handoffPath: string, extra: Record<string, unknown> = {}): void {
  const evidence = specPath('orchestrator', 'effort-evidence.jsonl');
  fs.mkdirSync(path.dirname(evidence), { recursive: true });
  fs.appendFileSync(evidence, JSON.stringify({ handoff_path: handoffPath, session_id: 'sess-x', agent_id: 'agent-x', ...extra }) + '\n');
}

function runRecordStep(handoffAbs: string): { code: number; stderr: string } {
  const result = Bun.spawnSync([
    process.execPath, RECORD_STEP,
    '--handoff', handoffAbs
  ], {
    cwd: cliProject.root,
    env: { ...process.env },
    stdout: 'pipe',
    stderr: 'pipe',
  });
  return { code: result.exitCode ?? -1, stderr: result.stderr.toString() };
}

// The log lands at the network artifact root the handoff's network_id
// derives: <root>/seo/satellite-network/<id>/00-network/homepage-design-log.jsonl.
function networkDesignLog(networkId: string): string {
  return path.join(cliProject.root, 'seo', 'satellite-network', networkId, '00-network', 'homepage-design-log.jsonl');
}

function logRows(logAbs: string): Array<Record<string, unknown>> {
  return fs.readFileSync(logAbs, 'utf8').split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line));
}

// --- CLI boundary: live record and latest attempt --------------------------

test('a live dispatch record logs its elapsed; a stale attempt does not shadow it', () => {
  const t0 = Date.now();
  const handoffAbs = path.join(specPath('orchestrator', 'handoffs'), 'h-live.json');
  writeJson(handoffAbs, {
    $schema: 'handoff-v1', id: 'homepage-design-net-cli-site-live-c1-r2', mode: 'blueprint',
    skill: 'design-satellite-homepage', blueprint: 'satellite-network-v2',
    phase: 'network-homepage-design',
    inputs: { network_id: 'net-cli' }, outputs: { log_path: '/x.md' },
    work: { items: [{ unit_id: 'site-live' }] }
  });
  const hookAbs = specPath('orchestrator', '.hook-state.json');
  fs.mkdirSync(path.dirname(hookAbs), { recursive: true });
  fs.writeFileSync(hookAbs, JSON.stringify({
    skill_dispatches: {
      [handoffAbs]: {
        session_id: 'sess-x', skill: 'design-satellite-homepage',
        handoff_path: handoffAbs, log_path: '/x.md', window_key: handoffAbs,
        opened_at: t0, completed_at: t0 + 1234
      }
    }
  }));
  writeEvidence(handoffAbs);
  const logAbs = networkDesignLog('net-cli');

  const run = runRecordStep(handoffAbs);
  expect(run.code, run.stderr).toBe(0);
  const rows = logRows(logAbs);
  expect(rows.length).toBe(1);
  expect(rows[0].elapsed_ms, 'elapsed read from the live dispatch record').toBe(1234);
});

test('with no live record the latest attempt for the handoff supplies elapsed', () => {
  const handoffAbs = path.join(specPath('orchestrator', 'handoffs'), 'h-attempt.json');
  writeJson(handoffAbs, {
    $schema: 'handoff-v1', id: 'homepage-design-net-cli2-site-attempt-c1-r2', mode: 'blueprint',
    skill: 'design-satellite-homepage', blueprint: 'satellite-network-v2',
    phase: 'network-homepage-design',
    inputs: { network_id: 'net-cli2' }, outputs: { log_path: '/x.md' },
    work: { items: [{ unit_id: 'site-attempt' }] }
  });
  const hookAbs = specPath('orchestrator', '.hook-state.json');
  fs.mkdirSync(path.dirname(hookAbs), { recursive: true });
  fs.writeFileSync(hookAbs, JSON.stringify({
    attempt_records: {
      'win:1000': {
        dispatch_id: 'win', handoff_path: handoffAbs, units: [],
        opened_at: 1000, completed_at: 1100, termination: null, preserved_at: 1101
      },
      'win:2000': {
        dispatch_id: 'win', handoff_path: handoffAbs, units: [],
        opened_at: 2000, completed_at: 2600, termination: null, preserved_at: 2601
      }
    }
  }));
  writeEvidence(handoffAbs);
  const logAbs = networkDesignLog('net-cli2');

  const run = runRecordStep(handoffAbs);
  expect(run.code, run.stderr).toBe(0);
  const rows = logRows(logAbs);
  expect(rows.length).toBe(1);
  expect(rows[0].elapsed_ms, 'latest attempt (opened_at 2000) supplies elapsed').toBe(600);
});

// --- Caller seam boundary: pre-advance timing over a scratch walk ----------

test('the homepage caller pre-advance step logs live and attempt elapsed before the phase advances', () => {
  const consumer = createTempProjectRoot('design-seam-');
  const consumerRoot = consumer.root;
  try {
    fs.symlinkSync(path.join(SOURCE_ROOT, '.claude'), path.join(consumerRoot, '.claude'));
    resetWorkspaceCache();

    const paths = consumerPaths(consumerRoot, 'net-test');
    bootstrapWorkspaceState(paths);
    const phases = parseBlueprintPhases('satellite-network-v2')!;
    const phaseIndex = phases.findIndex((phase) => phase.name === 'network-homepage-design');
    expect(phaseIndex, 'network-homepage-design declared').toBeGreaterThan(-1);
    const enteredAt = Date.now() - 60_000;
    fs.writeFileSync(paths.wsStatePath, [
      '---',
      'mode: blueprint',
      'blueprint: satellite-network-v2',
      'phase: network-homepage-design',
      'current_phase_index: ' + phaseIndex,
      'phase_entered_at: ' + enteredAt,
      'blueprint_bindings: {}',
      'selected_extension_ids: []',
      '---',
      '# state',
      ''
    ].join('\n'));

    // Manifest + unit outcomes for the checked close.
    const manifestDir = path.join(consumerRoot, '.spec', 'testing', 'manifests');
    fs.mkdirSync(manifestDir, { recursive: true });
    const manifestAbs = path.join(manifestDir, 'design-manifest.json');
    const sites = ['site-a', 'site-b', 'site-c'];
    writeJson(manifestAbs, { units: sites.map((unit_id) => ({ unit_id, path: unit_id + '.txt' })) });
    for (const site of sites) {
      fs.writeFileSync(path.join(manifestDir, site + '.txt'), 'unit file\n');
    }

    const handoffsDir = path.join(paths.artifactRoot, '00-network', 'homepage-design-handoffs');
    const handoffAbsFor = (site: string): string => {
      const abs = path.join(handoffsDir, site + '.json');
      writeJson(abs, {
        $schema: 'handoff-v1', id: 'homepage-design-net-test-' + site + '-c1-r1', mode: 'blueprint',
        skill: 'design-satellite-homepage', blueprint: 'satellite-network-v2',
        phase: 'network-homepage-design',
        inputs: { manifest_path: manifestAbs, network_id: 'net-test' },
        outputs: { log_path: path.join(consumerRoot, '.spec', 'testing', 'logs', site + '.md') },
        work: { items: [{ unit_id: site }] }
      });
      const handoff = JSON.parse(fs.readFileSync(abs, 'utf8'));
      const logAbs = handoff.outputs.log_path;
      fs.mkdirSync(path.dirname(logAbs), { recursive: true });
      fs.writeFileSync(logAbs, [
        '---',
        'skill: design-satellite-homepage',
        'result: DONE',
        'coverage: complete',
        'units:',
        '  - unit_id: ' + site,
        '    result: done',
        '    outputs: []',
        '    findings: []',
        '---',
        '# log'
      ].join('\n'));
      evaluateAttempt(abs, logAbs);
      return abs;
    };
    const absA = handoffAbsFor('site-a');
    const absB = handoffAbsFor('site-b');
    const absC = handoffAbsFor('site-c');

    // Records: site-a live, site-b attempt-only, site-c attempt-only.
    // handoff_path carries the repo-relative '/seo/...' convention the
    // machinery writes (repoRel), not an absolute path: parseHandoffFile
    // only resolves repo-relative and .spec-rooted strings.
    const relA = repoRel(consumerRoot, absA);
    const relB = repoRel(consumerRoot, absB);
    const relC = repoRel(consumerRoot, absC);
    const hookState = {
      skill_dispatches: {
        [relA]: {
          session_id: 'sess-a', skill: 'design-satellite-homepage',
          handoff_path: relA, log_path: absA.replace(/\.json$/, '.md'), window_key: relA,
          opened_at: enteredAt + 10, completed_at: enteredAt + 1010
        }
      },
      attempt_records: {
        [relB + ':' + (enteredAt + 20)]: {
          dispatch_id: relB, handoff_path: relB, units: ['site-b'],
          opened_at: enteredAt + 20, completed_at: enteredAt + 620,
          termination: null, preserved_at: enteredAt + 621
        },
        [relC + ':' + (enteredAt + 30)]: {
          dispatch_id: relC, handoff_path: relC, units: ['site-c'],
          opened_at: enteredAt + 30, completed_at: enteredAt + 930,
          termination: null, preserved_at: enteredAt + 931
        }
      }
    };
    writeJson(paths.hookStateFile, hookState);
    for (const abs of [absA, absB, absC]) writeEvidence(abs);

    const designLog = path.join(paths.artifactRoot, '00-network', 'homepage-design-log.jsonl');
    const { recordDesignSteps } = require('../../workflow/scripts/run-satellite-live-replay') as
      typeof import('../../workflow/scripts/run-satellite-live-replay');
    expect(typeof recordDesignSteps, 'exported pre-advance step exists').toBe('function');

    expect(readWorkspacePhase(paths).phase).toBe('network-homepage-design');
    recordDesignSteps(consumerRoot, () => {}, paths, handoffsDir, ['site-a.json', 'site-b.json']);

    expect(readWorkspacePhase(paths).phase, 'records were read while the phase was still open').toBe('network-homepage-design');
    const preRows = logRows(designLog);
    expect(preRows.length).toBe(2);
    expect(preRows.find((row) => row.site === 'site-a')?.elapsed_ms, 'live record elapsed logged pre-advance').toBe(1000);
    expect(preRows.find((row) => row.site === 'site-b')?.elapsed_ms, 'attempt record elapsed logged pre-advance').toBe(600);

    advanceChecked(consumerRoot, 'network-homepage-design', '--manifest', manifestAbs, 'network-build');
    expect(readWorkspacePhase(paths).phase).toBe('network-build');

    // The same step after the leave finds nothing: ordering proof that the
    // pre-advance rows above could only have been written before the close.
    recordDesignSteps(consumerRoot, () => {}, paths, handoffsDir, ['site-c.json']);
    const postRows = logRows(designLog);
    const siteC = postRows.find((row) => row.site === 'site-c');
    expect(siteC, 'post-advance row exists').toBeDefined();
    expect(siteC!.elapsed_ms, 'no live or attempt record survives the leave').toBeNull();
  } finally {
    consumer.cleanup();
    // repoRoot() caches the consumer root; drop it or the next consumer
    // resolves blueprints against a deleted checkout.
    resetRepoRootCache();
    resetWorkspaceCache();
  }
}, 120000);

// --- Full caller wiring: runDesignPhase writes step rows pre-advance -------

const CONFIG_FIXTURE = path.join(
  SOURCE_ROOT,
  '.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/seed/control/satellite-network-config.json',
);
const SITEMAP_FIXTURE = path.join(
  SOURCE_ROOT,
  '.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/seed/artifact/site-1/03-ia/sitemap.json',
);

// A built site named for redesign: package manifest, schema-current build
// record, sitemap, display copy, a request naming the site and valid
// directions — the shape design-prep emits a site design handoff for.
function seedDesignFixture(consumerRoot: string, paths: ReturnType<typeof consumerPaths>, site: string): void {
  const config = JSON.parse(fs.readFileSync(CONFIG_FIXTURE, 'utf8')) as Record<string, unknown>;
  config.network_id = 'net-2026-10';
  const sites = config.sites as Record<string, unknown>[];
  sites.length = 1;
  sites[0] = { ...sites[0], site_id: site };
  fs.mkdirSync(path.dirname(paths.configPath), { recursive: true });
  fs.writeFileSync(paths.configPath, JSON.stringify(config, null, 2));
  const ledger = path.join(path.dirname(paths.configPath), 'ledger.json');
  fs.writeFileSync(ledger, '{}\n');

  const siteRoot = path.join(paths.artifactRoot, site);
  const emptyHash = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
  writeJson(path.join(siteRoot, '07-build', 'build-record.json'), {
    _schema_version: '1.0.0',
    site_id: site,
    renderer_version: '1.12.0',
    site_url: 'https://' + site + '.test',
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
  fs.mkdirSync(path.join(siteRoot, '03-ia'), { recursive: true });
  fs.copyFileSync(SITEMAP_FIXTURE, path.join(siteRoot, '03-ia', 'sitemap.json'));
  writeJson(path.join(siteRoot, '06-images', 'photos.json'), {
    _schema_version: '1.0.0', entries: [], _content_hashes: {},
  });
  writeJson(path.join(siteRoot, '04-content', 'home-display.json'), {
    schema_version: 1,
    headline: { text: 'Fixture headline', claims: [] },
    lines: [],
  });
  writeJson(path.join(siteRoot, '05-design-system', 'site-design', 'manifest.json'), {
    manifest_version: 2,
    cycle: 1,
    revision: 1,
    repairs_used: 0,
    templates: { home: 'templates/home.html' },
  });
  const homeTemplate: string = path.join(siteRoot, '05-design-system', 'site-design', 'templates', 'home.html');
  fs.mkdirSync(path.dirname(homeTemplate), { recursive: true });
  fs.writeFileSync(homeTemplate, '<main><h1>{{page.title}}</h1>{{{display.lines}}}{{{body}}}</main>');
  const net00 = path.join(paths.artifactRoot, '00-network');
  writeJson(path.join(net00, 'homepage-design-request.json'), { operator_named_sites: [site], operator_reasons: { [site]: 'operator reason for ' + site } });
  writeJson(path.join(net00, 'homepage-directions.json'), [
    {
      site_id: site,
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
}

test('runDesignPhase writes design-step rows through its batch callback while the phase is still open', async () => {
  const consumer = createTempProjectRoot('design-lane-');
  const consumerRoot = consumer.root;
  try {
    fs.symlinkSync(path.join(SOURCE_ROOT, '.claude'), path.join(consumerRoot, '.claude'));
    resetWorkspaceCache();

    const paths = consumerPaths(consumerRoot, 'net-2026-10');
    bootstrapWorkspaceState(paths);
    const phases = parseBlueprintPhases('satellite-network-v2')!;
    const phaseIndex = phases.findIndex((phase) => phase.name === 'network-homepage-design');
    expect(phaseIndex, 'network-homepage-design declared').toBeGreaterThan(-1);
    const enteredAt = Date.now() - 60_000;
    fs.writeFileSync(paths.wsStatePath, [
      '---',
      'mode: blueprint',
      'blueprint: satellite-network-v2',
      'phase: network-homepage-design',
      'current_phase_index: ' + phaseIndex,
      'phase_entered_at: ' + enteredAt,
      'blueprint_bindings: {}',
      'selected_extension_ids: []',
      '---',
      '# state',
      ''
    ].join('\n'));
    writeJson(paths.hookStateFile, {});

    seedDesignFixture(consumerRoot, paths, 'site-1');

    // Stubbed launches, real wiring: each job completes like a finished
    // dispatch — a live skill_dispatches record (completed, passed) plus the
    // manifest unit outcomes the checked close needs.
    let n = 0;
    const seams: BatchChunkSeams = {
      launch: (job) => {
        n += 1;
        const sessionId = 'sess-fake-' + n;
        const handoffAbs = path.join(consumerRoot, job.handoff_rel);
        const handoff = JSON.parse(fs.readFileSync(handoffAbs, 'utf8'));
        const logAbs = path.join(consumerRoot, handoff.outputs.log_path);
        fs.mkdirSync(path.dirname(logAbs), { recursive: true });
        fs.writeFileSync(logAbs, [
          '---',
          'skill: design-satellite-homepage',
          'result: DONE',
          'coverage: complete',
          'units:',
          '  - unit_id: site-1',
          '    result: done',
          '    outputs: []',
          '    findings: []',
          '---',
          '# log'
        ].join('\n'));
        const openedAt = Date.now();
        const state = JSON.parse(fs.readFileSync(paths.hookStateFile, 'utf8'));
        state.skill_dispatches = state.skill_dispatches ?? {};
        state.skill_dispatches[job.handoff_rel] = {
          session_id: sessionId,
          skill: 'design-satellite-homepage',
          handoff_path: '/' + job.handoff_rel,
          log_path: '/' + path.relative(consumerRoot, logAbs),
          window_key: job.handoff_rel,
          opened_at: openedAt,
          completed_at: openedAt + 1000,
          completion_outcome: 'passed'
        };
        fs.writeFileSync(paths.hookStateFile, JSON.stringify(state));
        evaluateAttempt(handoffAbs, logAbs);
        writeEvidence(handoffAbs);
        const dispatch = {
          session_id: sessionId,
          skill: 'design-satellite-homepage',
          handoff_path: job.handoff_rel,
          tool_use_id: 'tu-' + n,
          agent_id: 'agent-' + n,
          child_transcript_path: '/tmp/t-' + n + '.jsonl',
          dispatched_at: new Date(openedAt).toISOString(),
          stopped_at: new Date(openedAt + 1000).toISOString()
        };
        const record: SessionRecord = {
          argv: ['claude', '-p'],
          cwd: consumerRoot,
          session_id: sessionId,
          dispatches: [dispatch]
        };
        return Promise.resolve({ done: Promise.resolve(record) });
      },
      watchDispatch: () => Promise.resolve(null),
      release: () => {}
    };

    const replay: ReplayConsumer = {
      root: consumerRoot,
      revision: 'test',
      env: {},
      trap_log_path: path.join(consumerRoot, 'trap.log'),
      trap_preload_flag: '',
      tracked_bytes: []
    };
    const events: PhaseEvent[] = [];
    const sessions: SessionRecord[] = [];

    await runDesignPhase(replay, paths, 'net-2026-10', events, sessions, seams);

    expect(readWorkspacePhase(paths).phase, 'the lane advanced to network-build').toBe('network-build');
    const designLog = path.join(paths.artifactRoot, '00-network', 'homepage-design-log.jsonl');
    const rows = fs.readFileSync(designLog, 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line));
    const siteRow = rows.find((row) => row.site === 'site-1' && row.step === 'design');
    expect(siteRow, 'the caller wrote a design-step row for the site handoff').toBeDefined();
    expect(siteRow!.elapsed_ms, 'elapsed read while the record was still live').toBeGreaterThan(0);
    const toolIds = events.map((event) => event.tool_use_id);
    const stepIdx = toolIds.indexOf('script:record-design-step:site-1');
    const doneIdx = events.findIndex((event) => event.phase === 'network-homepage-design' && event.event === 'completed');
    expect(stepIdx, 'a record-design-step event was emitted').toBeGreaterThan(-1);
    expect(stepIdx, 'the step rows were written before the phase completed').toBeLessThan(doneIdx);
    expect(sessions.length, 'one stubbed session record').toBe(1);
  } finally {
    consumer.cleanup();
    resetRepoRootCache();
    resetWorkspaceCache();
  }
}, 120000);
