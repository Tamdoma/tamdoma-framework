// live-site-audit row of the blueprint-essentials walk (leaf blueprint-walk-rows).
//
// The run folder under fixtures is real producer output: plan-audit.ts over
// the row's minimal sample inputs with recorded sitemap/page captures, the
// real dataforseo serp and business-info commands replaying committed
// recordings, then build-evidence.ts and finalize-fix-list.ts. Machine-local
// input paths are tokenized as <INPUTS>.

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
process.env.SCRIPT_EXECUTION_STUB_STATE = process.env.SCRIPT_EXECUTION_STUB_STATE ?? '/tmp/bwstub-live-site-audit.json';


const row: WalkRowDef = {
  workspace: 'seo',
  blueprint: 'live-site-audit',
  bindings: {
    site_url: 'https://buffaloexterminators.test',
    keyword_run: 'keyword-run',
    ia_run: 'ia-run',
    business_dir: 'business',
    serp_list: 'locations-us.json'
  },
  inputs: {
    // The setup handoff carries the blueprint's five declared bindings: the
    // minimal sample input folders the row data folder records.
    'test-audit-live-site:setup:site_url': 'https://buffaloexterminators.test',
    'test-audit-live-site:setup:keyword_run': { fixtureDir: 'inputs/keyword-run' },
    'test-audit-live-site:setup:ia_run': { fixtureDir: 'inputs', subpath: 'page-plan.yaml' },
    'test-audit-live-site:setup:business_dir': { fixtureDir: 'inputs/business' },
    'test-audit-live-site:setup:serp_list': { fixture: 'inputs/locations-us.json' },
    // The recorded pull: the setup phase's produced run folder, bound the
    // way the orchestrator binds the setup log's `run folder:` line.
    'test-audit-live-site:pull:run_dir': { fixtureDir: 'run', as: '/.spec/workspaces/seo/deliverables/seo/live-site-audit/buffaloexterminators.test/2026-11-21T05-00-00Z' },
    'test-audit-live-site:analysis:run_dir': { fixtureDir: 'run', as: '/.spec/workspaces/seo/deliverables/seo/live-site-audit/buffaloexterminators.test/2026-11-21T05-00-00Z' }
  },
  outputsPatches: {
    // The pull and analysis routes deliver the run folder itself: no
    // promotion, the run stays workspace-local under the audit root.
    'test-audit-live-site:pull:deliverable_dir': '/.spec/workspaces/seo/deliverables/seo/live-site-audit/buffaloexterminators.test/2026-11-21T05-00-00Z/',
    'test-audit-live-site:analysis:deliverable_dir': '/.spec/workspaces/seo/deliverables/seo/live-site-audit/buffaloexterminators.test/2026-11-21T05-00-00Z/'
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

test('live-site-audit chain reaches completion through the real machinery', (): void => {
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

  // Essentials: the approval_required preflight stops the chain before the
  // only paid stage — the credential-and-balance check plus the printed
  // caps surface in this checkpoint, whose advance refusal the walk proves.
  const preflight = records.find((r) => r.phase === 'live-audit-preflight');
  expect(preflight?.notes.some((note) => note.includes('checkpoint approval: resolved'))).toBe(true);
  const review = records.find((r) => r.phase === 'live-audit-review');
  expect(review?.notes.some((note) => note === 'advance refused naming checkpoint rule')).toBe(true);

  // The spend gate: the pull handoff binds the recorded run whose plan.json
  // carries the per-command caps with their source lines, inside the audit
  // root the blueprint declares.
  const pullHandoff = JSON.parse(fs.readFileSync(
    path.join(process.cwd(), '.spec/orchestrator/handoffs/walk-live-site-audit-live-audit-pull.json'), 'utf8')
  ) as { inputs: Record<string, string> };
  expect(pullHandoff.inputs.run_dir).toContain('live-site-audit/buffaloexterminators.test/2026-11-21T05-00-00Z');
  const plan = JSON.parse(fs.readFileSync(
    path.join(process.cwd(), pullHandoff.inputs.run_dir, 'plan.json'), 'utf8')
  ) as { commands: Record<string, { cap_usd: number; expected_spend_usd: number; source: string }> };
  expect(plan.commands.serp.cap_usd).toBe(1);
  expect(plan.commands['business-info'].cap_usd).toBe(0.1);
  expect(plan.commands.serp.expected_spend_usd).toBeLessThanOrEqual(plan.commands.serp.cap_usd);
  expect(plan.commands.serp.source).toContain('live-site-audit contracts Taken 1');

  // The report is written from the recorded pull: the run folder holds the
  // pulled answers with their manifests, and the analysis deliverable the
  // completion consumed carries evidence.json and the checked fix-list.md.
  const answersDir = path.join(process.cwd(), pullHandoff.inputs.run_dir, 'answers');
  const answerFiles = fs.readdirSync(answersDir).filter((name) => name.startsWith('manifest-'));
  expect(answerFiles.length).toBeGreaterThanOrEqual(2);
  expect(fs.existsSync(path.join(process.cwd(), pullHandoff.inputs.run_dir, 'evidence.json'))).toBe(true);
  expect(fs.existsSync(path.join(process.cwd(), pullHandoff.inputs.run_dir, 'fix-list.md'))).toBe(true);
  const fixList = fs.readFileSync(path.join(process.cwd(), pullHandoff.inputs.run_dir, 'fix-list.md'), 'utf8');
  expect(fixList).toContain('charges/serp: spent $0.004');
  expect(fixList).toContain('cost exact');

  // No promotion: the blueprint declares none, so the shared deliverables
  // root for this audit stays absent.
  expect(fs.existsSync(path.join(process.cwd(), '.spec/shared/deliverables/seo/live-site-audit'))).toBe(false);
});
