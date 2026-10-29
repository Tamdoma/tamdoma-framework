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
import { parseBlueprintPhases } from '../infrastructure/phase-actor';
import { evaluateAttempt } from '../../skills/_shared/scripts/unit-outcomes';
import {
  consumerPaths,
  bootstrapWorkspaceState,
  readWorkspacePhase,
  advanceChecked,
  repoRel,
} from '../../workflow/scripts/run-satellite-live-replay';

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

function writeJson(abs: string, doc: Record<string, unknown>): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(doc, null, 2));
}

function writeEvidence(handoffPath: string, extra: Record<string, unknown> = {}): void {
  const evidence = specPath('orchestrator', 'effort-evidence.jsonl');
  fs.mkdirSync(path.dirname(evidence), { recursive: true });
  fs.appendFileSync(evidence, JSON.stringify({ handoff_path: handoffPath, session_id: 'sess-x', agent_id: 'agent-x', ...extra }) + '\n');
}

function runRecordStep(handoffAbs: string, logAbs: string): { code: number; stderr: string } {
  const result = Bun.spawnSync([
    process.execPath, RECORD_STEP,
    '--handoff', handoffAbs, '--step', 'design', '--site', 'site-a', '--revision', 'null'
  ], {
    cwd: cliProject.root,
    env: { ...process.env, DESIGN_LOG_PATH: logAbs },
    stdout: 'pipe',
    stderr: 'pipe',
  });
  return { code: result.exitCode ?? -1, stderr: result.stderr.toString() };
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
    $schema: 'handoff-v1', id: 'h-live', mode: 'blueprint',
    skill: 'design-satellite-homepage-site', blueprint: 'satellite-network-v2',
    phase: 'network-homepage-design', inputs: {}, outputs: { log_path: '/x.md' }
  });
  const hookAbs = specPath('orchestrator', '.hook-state.json');
  fs.mkdirSync(path.dirname(hookAbs), { recursive: true });
  fs.writeFileSync(hookAbs, JSON.stringify({
    skill_dispatches: {
      [handoffAbs]: {
        session_id: 'sess-x', skill: 'design-satellite-homepage-site',
        handoff_path: handoffAbs, log_path: '/x.md', window_key: handoffAbs,
        opened_at: t0, completed_at: t0 + 1234
      }
    }
  }));
  writeEvidence(handoffAbs);
  const logAbs = path.join(cliProject.root, 'log-live.jsonl');

  const run = runRecordStep(handoffAbs, logAbs);
  expect(run.code, run.stderr).toBe(0);
  const rows = logRows(logAbs);
  expect(rows.length).toBe(1);
  expect(rows[0].elapsed_ms, 'elapsed read from the live dispatch record').toBe(1234);
});

test('with no live record the latest attempt for the handoff supplies elapsed', () => {
  const handoffAbs = path.join(specPath('orchestrator', 'handoffs'), 'h-attempt.json');
  writeJson(handoffAbs, {
    $schema: 'handoff-v1', id: 'h-attempt', mode: 'blueprint',
    skill: 'design-satellite-homepage-site', blueprint: 'satellite-network-v2',
    phase: 'network-homepage-design', inputs: {}, outputs: { log_path: '/x.md' }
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
  const logAbs = path.join(cliProject.root, 'log-attempt.jsonl');

  const run = runRecordStep(handoffAbs, logAbs);
  expect(run.code, run.stderr).toBe(0);
  const rows = logRows(logAbs);
  expect(rows.length).toBe(1);
  expect(rows[0].elapsed_ms, 'latest attempt (opened_at 2000) supplies elapsed').toBe(600);
});

// --- Caller seam boundary: pre-advance timing over a scratch walk ----------

test('the homepage caller pre-advance step logs live and attempt elapsed before the phase advances', () => {
  const savedProjectDir = process.env.CLAUDE_PROJECT_DIR;
  const savedSpecRoot = process.env.TAMDOMA_TEST_SPEC_ROOT;
  fs.mkdirSync(path.join(SOURCE_ROOT, '.temp'), { recursive: true });
  const consumerRoot = fs.mkdtempSync(path.join(SOURCE_ROOT, '.temp', 'design-seam-'));
  try {
    fs.symlinkSync(path.join(SOURCE_ROOT, '.claude'), path.join(consumerRoot, '.claude'));
    process.env.CLAUDE_PROJECT_DIR = consumerRoot;
    process.env.TAMDOMA_TEST_SPEC_ROOT = path.join(consumerRoot, '.spec');
    resetWorkspaceCache();

    const paths = consumerPaths(consumerRoot, 'net-test');
    bootstrapWorkspaceState(paths);
    const phases = parseBlueprintPhases('satellite-network-v2');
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
        $schema: 'handoff-v1', id: 'h-' + site, mode: 'blueprint',
        skill: 'design-satellite-homepage-site', blueprint: 'satellite-network-v2',
        phase: 'network-homepage-design',
        inputs: { manifest_path: manifestAbs },
        outputs: { log_path: path.join(consumerRoot, '.spec', 'testing', 'logs', site + '.md') },
        work: { items: [{ unit_id: site }] }
      });
      const handoff = JSON.parse(fs.readFileSync(abs, 'utf8'));
      const logAbs = handoff.outputs.log_path;
      fs.mkdirSync(path.dirname(logAbs), { recursive: true });
      fs.writeFileSync(logAbs, [
        '---',
        'skill: design-satellite-homepage-site',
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
          session_id: 'sess-a', skill: 'design-satellite-homepage-site',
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
    recordDesignSteps(consumerRoot, () => {}, paths, 'net-test', handoffsDir, ['site-a.json', 'site-b.json']);

    expect(readWorkspacePhase(paths).phase, 'records were read while the phase was still open').toBe('network-homepage-design');
    const preRows = logRows(designLog);
    expect(preRows.length).toBe(2);
    expect(preRows.find((row) => row.site === 'site-a')?.elapsed_ms, 'live record elapsed logged pre-advance').toBe(1000);
    expect(preRows.find((row) => row.site === 'site-b')?.elapsed_ms, 'attempt record elapsed logged pre-advance').toBe(600);

    advanceChecked(consumerRoot, 'network-homepage-design', '--manifest', manifestAbs, 'network-build');
    expect(readWorkspacePhase(paths).phase).toBe('network-build');

    // The same step after the leave finds nothing: ordering proof that the
    // pre-advance rows above could only have been written before the close.
    recordDesignSteps(consumerRoot, () => {}, paths, 'net-test', handoffsDir, ['site-c.json']);
    const postRows = logRows(designLog);
    const siteC = postRows.find((row) => row.site === 'site-c');
    expect(siteC, 'post-advance row exists').toBeDefined();
    expect(siteC!.elapsed_ms, 'no live or attempt record survives the leave').toBeNull();
  } finally {
    if (savedProjectDir === undefined) delete process.env.CLAUDE_PROJECT_DIR;
    else process.env.CLAUDE_PROJECT_DIR = savedProjectDir;
    if (savedSpecRoot === undefined) delete process.env.TAMDOMA_TEST_SPEC_ROOT;
    else process.env.TAMDOMA_TEST_SPEC_ROOT = savedSpecRoot;
    resetWorkspaceCache();
    fs.rmSync(consumerRoot, { recursive: true, force: true });
  }
}, 120000);
