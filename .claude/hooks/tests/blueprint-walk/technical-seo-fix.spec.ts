// technical-seo-fix row of the blueprint-essentials walk (leaf blueprint-walk).

import { afterAll, beforeAll, expect, test } from 'bun:test';
import {
  prepareWalkRoot,
  finishWalkRoot,
  runWalkRow,
  readBlueprintPhases,
  demonstrateMissingOutputRefusal,
  type WalkRowDef,
  type WalkRoot
} from './driver';

const row: WalkRowDef = { workspace: 'website', blueprint: 'technical-seo-fix' };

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
  expect(records).toHaveLength(5);
  expect(finalState.phase).toBe('completed');
});

test('advance refuses a missing declared output on apply-approved-fixes', (): void => {
  const phases = readBlueprintPhases(row.workspace, row.blueprint);
  const index = phases.findIndex((phase) => phase.name === 'apply-approved-fixes');
  const outcome = demonstrateMissingOutputRefusal(row, phases[index], index);
  console.log('completion blocked:', outcome.completionBlocked, '| advance:', outcome.advanceRefusal.slice(0, 160));
  expect(outcome.completionBlocked).not.toBeNull();
  expect(outcome.advanceRefusal.length).toBeGreaterThan(0);
});
