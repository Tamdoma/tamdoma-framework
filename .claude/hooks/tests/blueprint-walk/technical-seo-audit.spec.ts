// technical-seo-audit row of the blueprint-essentials walk (leaf blueprint-walk-rows).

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
process.env.SCRIPT_EXECUTION_STUB_STATE = process.env.SCRIPT_EXECUTION_STUB_STATE ?? '/tmp/bwstub-technical-seo-audit.json';


const row: WalkRowDef = {
  workspace: 'seo',
  blueprint: 'technical-seo-audit',
  inputs: {
    'test-audit-technical-seo:setup:scope': 'setup',
    'test-audit-technical-seo:crawl:scope': 'crawl',
    'test-audit-technical-seo:analysis:scope': 'validation',
    'test-audit-technical-seo:*:target_url': 'https://mdconsultingny.com',
    'test-audit-technical-seo:*:site_slug': 'mdconsultingny-com',
    // The recorded pull the analysis phase ingests: the checkpointed crawl's
    // real producer output, planted at the artifact root the integration
    // writes.
    'test-audit-technical-seo:analysis:manifest_path': { fixture: 'crawl/manifest.json' },
    // The blueprint's Crawl->Analysis binding: the per-site analysis
    // deliverable folder drives both the findings outputs and the shared
    // promotion root.
    'test-audit-technical-seo:analysis:deliverable_dir': '/.spec/workspaces/seo/deliverables/seo/technical-seo-audit/mdconsultingny-com/'
  },
  stepFiles: {
    'seo-analysis': {
      'seo/mdconsultingny-com/crawls/2026-10-14T07-22-34Z-70bdcfe6/manifest.json': '__fixture:crawl/manifest.json',
      // The analysis deliverable the recorded pull produced: the ingest's
      // findings plus the remediation plan the analysis phase writes at the
      // blueprint's Crawl->Analysis deliverable folder.
      '.spec/workspaces/seo/deliverables/seo/technical-seo-audit/mdconsultingny-com/findings.json': '__fixture:analysis/findings.json',
      '.spec/workspaces/seo/deliverables/seo/technical-seo-audit/mdconsultingny-com/remediation-plan.md': '__fixture:analysis/remediation-plan.md'
    }
  },
  outputsPatches: {
    // The canonical shared deliverable root the audit pack promotes through:
    // the per-site analysis folder the blueprint's Crawl->Analysis handoff
    // pins.
    'test-audit-technical-seo:analysis:deliverable_dir': '/.spec/workspaces/seo/deliverables/seo/technical-seo-audit/mdconsultingny-com/'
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

test('technical-seo-audit chain reaches completion through the real machinery', (): void => {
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

  // Essentials: the missing-credentials refusal and the spend gate live in
  // the doctor/preflight surface, whose only walk-level record is the
  // approval_required-style checkpoint the blueprint arms before the pull
  // begins. The walk proves the gate stops the chain: seo-spider-preflight
  // and seo-review both stop awaiting the operator and advance refuses
  // naming the checkpoint rule.
  const preflight = records.find((r) => r.phase === 'seo-spider-preflight');
  expect(preflight?.notes.some((note) => note.includes('checkpoint approval: resolved'))).toBe(true);
  const review = records.find((r) => r.phase === 'seo-review');
  expect(review?.notes.some((note) => note === 'advance refused naming checkpoint rule')).toBe(true);

  // The report is written from a recorded pull: the analysis handoff pins
  // the planted recorded crawl manifest, and its byte content is the
  // committed recording.
  const analysisHandoff = JSON.parse(fs.readFileSync(
    path.join(process.cwd(), '.spec/orchestrator/handoffs/walk-technical-seo-audit-seo-analysis.json'), 'utf8')
  ) as { inputs: Record<string, string> };
  expect(analysisHandoff.inputs.manifest_path).toContain('crawl/manifest.json');
  const stagedManifest = JSON.parse(fs.readFileSync(
    path.join(process.cwd(), analysisHandoff.inputs.manifest_path), 'utf8')
  ) as { run_id: string; export_tier: string };
  expect(stagedManifest.run_id).toBe('2026-10-14T07-22-34Z-70bdcfe6');
  expect(stagedManifest.export_tier).toBe('full');

  // Promotion happens only where declared: the findings pack sits at the
  // shared deliverables root with a promotion record, and the workspace
  // root forwards instead of holding a copy.
  const sharedRoot = path.join(process.cwd(), '.spec/shared/deliverables/seo/technical-seo-audit/mdconsultingny-com');
  expect(fs.existsSync(path.join(sharedRoot, 'findings.json'))).toBe(true);
  expect(fs.existsSync(path.join(sharedRoot, 'remediation-plan.md'))).toBe(true);
  const promotionRecord = fs.readFileSync(
    path.join(process.cwd(), '.spec/shared/deliverables/seo/technical-seo-audit/promotion.yaml'), 'utf8');
  expect(promotionRecord).toContain('promoted_by: shared-promotion-automation');
  const localRoot = path.join(process.cwd(), '.spec/workspaces/seo/deliverables/seo/technical-seo-audit');
  expect(fs.existsSync(path.join(localRoot, 'promoted-to.txt'))).toBe(true);
  expect(fs.existsSync(path.join(localRoot, 'mdconsultingny-com', 'findings.json'))).toBe(false);
});
