// technical-seo-fix row of the blueprint-essentials walk (leaf blueprint-walk).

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
process.env.SCRIPT_EXECUTION_STUB_STATE = process.env.SCRIPT_EXECUTION_STUB_STATE ?? '/tmp/bwstub-technical-seo-fix.json';


const row: WalkRowDef = {
  workspace: 'website',
  blueprint: 'technical-seo-fix',
  inputs: {
    // The recorded execution plan is the approved-only consumption contract
    // the review-and-plan checkpoint operator confirmed; apply-approved-fixes
    // carries its path as the blueprint's essential handoff field, and the
    // audit pack sits at the shared deliverable root the discovery phase
    // enumerates.
    'dev-build-astro:apply-change:execution_plan_path': { fixture: 'execution-plan.md', as: '/.spec/workspaces/website/user/technical-seo-fix/modernmedicalfl-com/execution-plan.md' },
    'test-verify:remediation:execution_plan_path': { fixture: 'execution-plan.md', as: '/.spec/workspaces/website/user/technical-seo-fix/modernmedicalfl-com/execution-plan.md' }
  },
  stepFiles: {
    // The shared audit pack the discovery phase requires: remediation-plan
    // plus findings at the promoted pack root.
    'deliverable-discovery': {
      '.spec/shared/deliverables/seo/technical-seo-audit/modernmedicalfl-com/remediation-plan.md': '__fixture:pack/remediation-plan.md',
      '.spec/shared/deliverables/seo/technical-seo-audit/modernmedicalfl-com/findings.json': '__fixture:pack/findings.json'
    },
    // The recorded execution plan at its canonical consumer path before the
    // apply phase reads it: review-and-plan's operator-approved output.
    'apply-approved-fixes': {
      '.spec/workspaces/website/user/technical-seo-fix/modernmedicalfl-com/execution-plan.md': '__fixture:execution-plan.md'
    }
  },
  logFixture: {
    // The apply log is real recorded producer output: its structured
    // Affected Files contract names exactly the two approved surfaces and
    // never the deferred one, which is the consumption boundary
    // verify-applied-fixes reads.
    'apply-approved-fixes': 'apply-log.md'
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

test('technical-seo-fix chain reaches completion through the real machinery', (): void => {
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
    } else {
      expect(record.notes.some((note) => note === 'advance refused naming checkpoint rule'), record.phase + ' advance refusal').toBe(true);
      expect(record.advancedTo, record.phase + ' approval advances').not.toBeNull();
    }
  }
  expect(finalState.phase).toBe('completed');

  // Approved-only consumption: the apply handoff carries the recorded
  // execution plan, the apply log's Affected Files contract covers exactly
  // the approved surfaces, and the deferred finding's surface is absent.
  const applyHandoff = JSON.parse(fs.readFileSync(
    path.join(process.cwd(), '.spec/orchestrator/handoffs/walk-technical-seo-fix-apply-approved-fixes.json'), 'utf8')
  ) as { inputs: Record<string, string> };
  expect(applyHandoff.inputs.execution_plan_path).toContain('execution-plan.md');
  const applyRecord = records.find((r) => r.phase === 'apply-approved-fixes');
  expect(applyRecord).toBeDefined();
  const planBytes = fs.readFileSync(
    path.join(process.cwd(), '.spec/workspaces/website/user/technical-seo-fix/modernmedicalfl-com/execution-plan.md'), 'utf8');
  expect(planBytes).toContain('SF-0002-inlinks');
  expect(planBytes).toContain('deferred');
  const logDir = path.join(process.cwd(), '.spec/workspaces/website/logs');
  const logFiles = (function collect(dir: string): string[] {
    if (!fs.existsSync(dir)) return [];
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
      entry.isDirectory() ? collect(path.join(dir, entry.name)) : [path.join(dir, entry.name)]);
  })(logDir).filter((file) => file.includes('apply-approved-fixes') && file.endsWith('.md'));
  expect(logFiles.length).toBeGreaterThan(0);
  const logBytes = fs.readFileSync(logFiles[0], 'utf8');
  const affectedSection = logBytes.split('## Affected Files')[1] ?? '';
  expect(affectedSection).toContain('src/pages/services/dermaplaning-st-petersburg.md');
  expect(affectedSection).toContain('src/pages/services/index.md');
  // The deferred finding's surface is the external YouTube URL decision;
  // nothing outside the two approved surfaces appears in the contract.
  const affectedLines = affectedSection.split('\n').map((line) => line.trim()).filter((line) => line.startsWith('src/'));
  expect(affectedLines.sort()).toEqual(['src/pages/services/dermaplaning-st-petersburg.md', 'src/pages/services/index.md'].sort());
  const verifyHandoff = JSON.parse(fs.readFileSync(
    path.join(process.cwd(), '.spec/orchestrator/handoffs/walk-technical-seo-fix-verify-applied-fixes.json'), 'utf8')
  ) as { inputs: Record<string, string> };
  expect(verifyHandoff.inputs.execution_plan_path).toContain('execution-plan.md');
});
