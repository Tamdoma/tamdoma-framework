// local-business-website row of the blueprint-essentials walk (leaf blueprint-walk).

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
import { websiteRow } from './website-row';

const row: WalkRowDef = websiteRow('local-business-website');

let walk: WalkRoot;
let previousCwd: string;

beforeAll((): void => {
  previousCwd = process.cwd();
  walk = prepareWalkRoot();
});

afterAll((): void => {
  finishWalkRoot(walk, previousCwd);
});

test('local-business-website chain walks every phase through the real machinery', (): void => {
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
      notes: record.notes.map((note) => note.slice(0, 500)),
      errors: record.schemaErrors
    }));
  }
  expect(finalState.phase).toBe('completed');
});

test('advance refuses to close a phase whose declared output is missing', (): void => {
  const phases = readBlueprintPhases(row.workspace, row.blueprint);
  const index = phases.findIndex((phase) => phase.name === 'competition-research');
  const phase = phases[index];
  const { completionBlocked, advanceRefusal } = demonstrateMissingOutputRefusal(row, phase, index);
  console.log('[refusal] completion:', completionBlocked, '| advance:', advanceRefusal.slice(0, 200));
  expect(completionBlocked).not.toBeNull();
  expect(advanceRefusal.length).toBeGreaterThan(0);
});
