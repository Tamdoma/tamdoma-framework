// satellite-network-v2 row of the blueprint-essentials walk (leaf blueprint-walk).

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

const NETWORK_ID = 'walk-net-2026-q1';

const row: WalkRowDef = {
  workspace: 'seo',
  blueprint: 'satellite-network-v2',
  bindings: { network_id: NETWORK_ID },
  inputs: {
    // The recorded fixture network is the producer output: control (config
    // and ledger), the 00-network artifact tree and the per-site trees land
    // where the real pipeline wrote them.
    'write-satellite-content:*:network_config_path': { fixtureDir: 'satellite/control', as: '/.spec/workspaces/seo/satellite-network/' + NETWORK_ID + '/', subpath: 'satellite-network-config.json' },
    'write-satellite-content:*:network_root': { fixtureDir: 'satellite/network-artifacts', as: '/seo/satellite-network/' + NETWORK_ID + '/' },
    'write-satellite-content:prep:network_root': { fixtureDir: 'satellite/network-artifacts', as: '/seo/satellite-network/' + NETWORK_ID + '/' },
    '*:*:network_id': NETWORK_ID
  },
  checkpointClose: {
    // The operator answers the human gate by rejecting one site: the gate
    // approves through admin-satellite-reject (the partial-deploy leg —
    // site-4 halts, the rest of the network deploys past the gate), which
    // is the rejection path the real first-run review offers.
    'network-human-gate': { skill: 'admin-satellite-reject', args: ['walk rejection of site-4', 'site-4'] }
  },
  stepFiles: {
    // The photo gate proves this visit's targets record postdates phase
    // entry and each affected site's photos.json is fresh; the walk plants
    // the visit record and rewrites the recorded photos the way the real
    // photo pass would have rewritten them this visit.
    'network-photo-gate': {
      'seo/satellite-network/walk-net-2026-q1/00-network/photo-gate-targets.json': JSON.stringify({
        network_id: 'walk-net-2026-q1',
        site_ids: ['site-1', 'site-2', 'site-3', 'site-4']
      }),
      ...Object.fromEntries(['site-1', 'site-2', 'site-3', 'site-4'].map((site): [string, string] => [
        'seo/satellite-network/walk-net-2026-q1/' + site + '/06-images/photos.json',
        fs.readFileSync(path.join(__dirname, '../fixtures/blueprint-walk/satellite-network-v2/satellite/network-artifacts', site, '06-images/photos.json'), 'utf8')
      ]))
    }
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
