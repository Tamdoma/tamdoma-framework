// satellite-network-v2 row of the blueprint-essentials walk (leaf blueprint-walk).

import { afterAll, beforeAll, expect, test } from 'bun:test';
import {
  prepareWalkRoot,
  finishWalkRoot,
  runWalkRow,
  type WalkRowDef,
  type WalkRoot
} from './driver';

const NETWORK_ID = 'walk-net';

const row: WalkRowDef = {
  workspace: 'seo',
  blueprint: 'satellite-network-v2',
  bindings: { network_id: NETWORK_ID }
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

test('satellite-network-v2 chain walks every phase through the real machinery', (): void => {
  const { records, finalState } = runWalkRow(row);
  for (const record of records) {
    console.log('[' + record.phase + ']', JSON.stringify({
      kind: record.kind,
      schemaValid: record.schemaValid,
      completion: record.completionOutcome,
      advancedTo: record.advancedTo,
      notes: record.notes,
      errors: record.schemaErrors
    }));
  }
  expect(finalState.phase).toBe('completed');
});
