// backlink-portfolio-audit row of the blueprint-essentials walk (leaf
// blueprint-walk-rows).
//
// The run tree is the recording union of the backlink-audit-spine fixture:
// the pull-slice input raw CSVs plus the recorded post-analysis outputs of
// the real test-audit-backlink-portfolio analysis session, so the row binds
// the manifest_path handoffs exactly the way the orchestrator's
// resolve-run-identity flow binds them. The pack/ folder is the recorded
// promoted nine artifacts, symlinked to the identical run copies.

import { afterAll, beforeAll, expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  prepareWalkRoot,
  finishWalkRoot,
  runWalkRow,
  type WalkRowDef,
  type WalkRoot
} from './driver';

// Per-row stub state: script-execution's stub blepsis writes one shared
// tmp file by default, and parallel lane rows race it; isolate per spec.
process.env.SCRIPT_EXECUTION_STUB_STATE = process.env.SCRIPT_EXECUTION_STUB_STATE ?? '/tmp/bwstub-backlink-portfolio-audit.json';


const SITE_SLUG = 'fixture-heating.test';
const RUN_ID = '2026-10-13T00-00-00Z';
const RUN_REL = 'seo/' + SITE_SLUG + '/backlink-pulls/' + RUN_ID + '/';
const MANIFEST_REL = RUN_REL + 'manifest.json';
const SITE_REL = 'seo/' + SITE_SLUG + '/';

const row: WalkRowDef = {
  workspace: 'seo',
  blueprint: 'backlink-portfolio-audit',
  bindings: {
    target_url: 'https://fixture-heating.test/'
  },
  inputs: {
    // Preflight binds target_url the way the setup variant declares it.
    'test-audit-backlink-portfolio:setup:target_url': 'https://fixture-heating.test/',
    // Pull, analysis and review dispatches carry the manifest-recorded
    // identity resolve-run-identity.ts --manifest writes back: site_slug,
    // run_id and manifest_path pointing at the run tree the analysis stage
    // produced.
    'test-audit-backlink-portfolio:pull:manifest_path': { fixtureDir: 'run', as: '/' + RUN_REL.slice(0, -1), subpath: 'manifest.json' },
    'test-audit-backlink-portfolio:pull:site_slug': SITE_SLUG,
    'test-audit-backlink-portfolio:pull:run_id': RUN_ID,
    'test-audit-backlink-portfolio:analysis:manifest_path': { fixtureDir: 'run', as: '/' + RUN_REL.slice(0, -1), subpath: 'manifest.json' },
    'test-audit-backlink-portfolio:analysis:site_slug': SITE_SLUG,
    'test-audit-backlink-portfolio:analysis:run_id': RUN_ID,
    'test-audit-backlink-portfolio:review:manifest_path': '/' + MANIFEST_REL,
    'test-audit-backlink-portfolio:review:site_slug': SITE_SLUG,
    'test-audit-backlink-portfolio:review:run_id': RUN_ID
  },
  outputsPatches: {
    // The analysis outputs_written family root is seo/[site_slug]/: the run
    // tree plus target-vocabulary.yaml. The promote route declares the
    // shared pack root verbatim, so its deliverable_dir is the shared audit
    // root the operator-confirmed promotion writes into.
    'test-audit-backlink-portfolio:analysis:deliverable_dir': '/' + SITE_REL,
    'test-audit-backlink-portfolio:review:deliverable_dir': '/.spec/shared/deliverables/seo/backlink-portfolio-audit/' + SITE_SLUG + '/'
  },
  stepFiles: {
    // The extraction step's rewrite of target-vocabulary beside the run
    // tree: the recorded post-analysis file.
    'backlink-pull': {
      ['seo/' + SITE_SLUG + '/target-vocabulary.yaml']: '__fixture:target-vocabulary.yaml'
    },
    'backlink-analysis': {
      ['seo/' + SITE_SLUG + '/target-vocabulary.yaml']: '__fixture:target-vocabulary.yaml'
    },
    // The shared pack is what promote-deliverable copies from the run: the
    // recorded promoted artifacts, planted inside the promote dispatch
    // window the way the real promotion produces them.
    'backlink-promote': Object.fromEntries(
      [
      'report-team.md',
      'report-client.md',
      'findings.json',
      'classification.csv',
      'cluster.csv',
      'competitor-benchmark.csv',
      'diff.json',
      'link-grades.json',
      'toxic-links-summary.json'
      ].map((name) => [
        '.spec/shared/deliverables/seo/backlink-portfolio-audit/' + SITE_SLUG + '/' + name,
        '__fixture:pack/' + name
      ])
    )
  }
};

let walk: WalkRoot;
let previousCwd: string;

beforeAll((): void => {
  previousCwd = process.cwd();
  walk = prepareWalkRoot();
});

afterAll((): void => {
  finishWalkRoot(walk, previousCwd);
});

test('backlink-portfolio-audit chain reaches completion through the real machinery', (): void => {
  const { records, finalState, rejectedInputs } = runWalkRow(row);
  expect(rejectedInputs).toHaveLength(1);
  expect(rejectedInputs[0].schemaValid).toBe(false);
  expect(rejectedInputs[0].completionOutcome).toBeNull();
  for (const record of records) {
    if (record.kind === 'skill') {
      expect(record.outputRefusal?.completionCode).toBe('NO_LOG');
      expect(record.outputRefusal?.advanceStatus).toBe('refused');
    }
    console.log('[' + record.phase + ']', JSON.stringify({
      kind: record.kind,
      schemaValid: record.schemaValid,
      completion: record.completionOutcome,
      advancedTo: record.advancedTo,
      notes: record.notes,
      errors: record.schemaErrors
    }));
    expect(record.schemaErrors, record.phase + ' schema errors').toEqual([]);
    if (record.kind === 'skill') {
      expect(record.resolvedSkill, record.phase + ' skill resolves').toBe(true);
      expect(record.schemaValid, record.phase + ' schema valid').toBe(true);
      expect(record.completionOutcome, record.phase + ' completion').toBe('passed');
    }
  }
  expect(finalState.phase).toBe('completed');

  // Essentials: both approval gates stop the chain — the preflight approval
  // before any paid pull, and the review approval before promotion. The
  // promote phase runs only after backlink-review approval: it follows it
  // in the blueprint phase list and the walk crosses the review gate first.
  const preflight = records.find((r) => r.phase === 'backlink-preflight');
  expect(preflight?.notes.some((note) => note.includes('checkpoint approval: resolved'))).toBe(true);
  const reviewRecord = records.find((r) => r.phase === 'backlink-review');
  expect(reviewRecord?.notes.some((note) => note === 'advance refused naming checkpoint rule')).toBe(true);
  const promoteRecord = records.find((r) => r.phase === 'backlink-promote');
  expect(promoteRecord?.completionOutcome).toBe('passed');
  expect(records.indexOf(promoteRecord!)).toBeGreaterThan(records.indexOf(reviewRecord!));

  // The orchestrator-borne identity binding: pull, analysis and review
  // handoffs carry the manifest-recorded site_slug and run_id plus the
  // manifest path of the one recorded run.
  const pullHandoff = JSON.parse(fs.readFileSync(
    path.join(process.cwd(), '.spec/orchestrator/handoffs/walk-backlink-portfolio-audit-backlink-pull.json'), 'utf8')
  ) as { inputs: Record<string, string> };
  expect(pullHandoff.inputs.manifest_path).toBe(MANIFEST_REL);
  expect(pullHandoff.inputs.site_slug).toBe(SITE_SLUG);
  expect(pullHandoff.inputs.run_id).toBe(RUN_ID);

  // The promoted pack is the curated nine artifacts at the shared root the
  // review subroutine declares, and nothing more — no disavow lists, no raw
  // pulls, no manifest cross the promotion contract's exclusion list.
  const packRoot = path.join(process.cwd(), '.spec/shared/deliverables/seo/backlink-portfolio-audit', SITE_SLUG);
  const packNames = fs.readdirSync(packRoot).sort();
  for (const artifact of [
    'classification.csv',
    'cluster.csv',
    'competitor-benchmark.csv',
    'diff.json',
    'findings.json',
    'link-grades.json',
    'report-client.md',
    'report-team.md',
    'toxic-links-summary.json'
  ]) {
    expect(packNames, 'curated artifact ' + artifact + ' promoted').toContain(artifact);
  }
  // The promotion contract's exclusion list: nothing outside the curated
  // nine-artifact analytical pack crosses into the shared root.
  for (const excluded of [
    'disavow.txt',
    'disavow-tld-aggressive.txt',
    'disavow-cumulative.txt',
    'pass-2-note-team.md',
    'pass-2-note-client.md',
    'manifest.json',
    'raw',
    'analysis'
  ]) {
    expect(packNames, 'excluded artifact ' + excluded + ' absent').not.toContain(excluded);
  }
  // The promoted findings bind to this run's recorded identity — the same
  // site_slug and run_id the manifest_path handoffs carried.
  const packFindings = JSON.parse(fs.readFileSync(path.join(packRoot, 'findings.json'), 'utf8')) as { site_slug?: string; run_id?: string };
  expect(packFindings.site_slug).toBe(SITE_SLUG);
  expect(packFindings.run_id).toBe(RUN_ID);
});
