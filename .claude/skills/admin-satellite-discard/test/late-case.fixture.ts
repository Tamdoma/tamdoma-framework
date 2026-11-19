// Run only by late-case.test.ts through a child `bun test` with a short
// --timeout; the name carries no test pattern so no suite discovers it.
// Case 1 times out inside createFixture (its first tree hash awaits a promise
// only case 2 resolves), then its late body finishes the fixture, publishing
// snapshots and cleaning up while case 2 runs. Case 2 must keep its own env
// and files, and sees the late body publish into its own root and remove it.

import { expect, spyOn, test } from 'bun:test';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import * as treeHashModule from '../../_shared/libraries/tree-hash';
import { createTempProjectRoot } from '../../../hooks/tests/harness/temp-project-root';
import { deployedSnapshotRootIn } from '../../../workspaces/seo/satellite-network/lib/deployed-snapshot';
import { createFixture } from './fixture';

const LATE_NETWORK_ID = 'late-case-network';
const LATE_SITES: readonly string[] = ['site-1', 'site-2'];

type LateOutcome =
  | { readonly kind: 'completed'; readonly root: string; readonly publishedSites: readonly string[] }
  | { readonly kind: 'failed'; readonly message: string };

type VariableSnapshot = { readonly kind: 'present'; readonly value: string } | { readonly kind: 'absent' };

const snapshotVariable = (name: string): VariableSnapshot =>
  Object.prototype.hasOwnProperty.call(process.env, name)
    ? { kind: 'present', value: process.env[name]! }
    : { kind: 'absent' };

const fileBaseline: readonly VariableSnapshot[] = [
  snapshotVariable('CLAUDE_PROJECT_DIR'),
  snapshotVariable('TAMDOMA_TEST_SPEC_ROOT')
];

let releaseLateCase!: () => void;
const lateCaseReleased: Promise<void> = new Promise<void>((resolve) => { releaseLateCase = resolve; });
let lateCaseFinished!: (outcome: LateOutcome) => void;
const lateCaseDone: Promise<LateOutcome> = new Promise<LateOutcome>((resolve) => { lateCaseFinished = resolve; });

test('late case times out inside createFixture', async () => {
  const realTreeHash = treeHashModule.treeHash;
  spyOn(treeHashModule, 'treeHash').mockImplementationOnce(async (distPath: string, exclusions: string[]): Promise<string> => {
    await lateCaseReleased;
    return realTreeHash(distPath, exclusions);
  });
  try {
    const fix = await createFixture({ networkId: LATE_NETWORK_ID, haltedSites: ['site-1'] });
    const lateSpecRoot = join(fix.project.root, '.spec');
    const publishedSites = LATE_SITES.filter((siteId) => existsSync(join(deployedSnapshotRootIn(lateSpecRoot, LATE_NETWORK_ID, siteId), 'current.json')));
    fix.project.cleanup();
    lateCaseFinished({ kind: 'completed', root: fix.project.root, publishedSites });
  } catch (error) {
    lateCaseFinished({ kind: 'failed', message: String(error) });
  }
});

test('current case keeps its own env and files', async () => {
  expect([snapshotVariable('CLAUDE_PROJECT_DIR'), snapshotVariable('TAMDOMA_TEST_SPEC_ROOT')], 'env at case start').toEqual([...fileBaseline]);
  const project = createTempProjectRoot('late-case-current-');
  const specRoot = join(project.root, '.spec');
  releaseLateCase();
  const late = await lateCaseDone;
  try {
    expect(process.env.CLAUDE_PROJECT_DIR, 'project root env after the late cleanup').toBe(project.root);
    expect(process.env.TAMDOMA_TEST_SPEC_ROOT, 'spec root env after the late cleanup').toBe(specRoot);
    expect(existsSync(project.root), 'current root survives the late body').toBe(true);
    expect(existsSync(join(specRoot, 'workspaces', 'seo', 'satellite-network', LATE_NETWORK_ID)), 'late snapshot write into the current root').toBe(false);
    expect(late.kind, `late body outcome ${JSON.stringify(late)}`).toBe('completed');
    if (late.kind === 'completed') {
      expect(late.publishedSites, 'late snapshots published into the late root').toEqual([...LATE_SITES]);
      expect(existsSync(late.root), 'late cleanup removed the late root').toBe(false);
    }
  } finally {
    project.cleanup();
  }
}, 60_000);
