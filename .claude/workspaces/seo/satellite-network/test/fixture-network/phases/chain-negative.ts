// Planted-pair tamper negative (homepage-chain plan D11). The s5 verify leg
// runs on a fresh seeded chain network with the planted same_design flag
// cleared from the recorded findings — pairs stay (verify requires every
// unordered site pair exactly once) but no pair is marked same_design, so
// verify must emit no design-review-request.json; if it still does, the
// planted pair was not what held the gate. Skips while the paid run's
// recordings/ tree is absent, same contract as the chain steps.
//
// The leg also skips while rendered dists are absent: site-design-contract
// retired chain-per-site-homepage-render and rendering returns with
// renderer-package-cutover, the same contract as execChainVarietyReview's
// own build-record skip.
//
// Usage: bun .claude/workspaces/seo/satellite-network/test/fixture-network/phases/chain-negative.ts

import { existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  chainRoot,
  CHAIN_NETWORK_ID,
  replayChainReviewLeg,
  runPhases,
} from '../../run-fixture-network';
import type { VarietyFindings } from '../../../../skills/_shared/libraries/satellite-review-records';
import { fail, freshCtx, insideRun, runSteps, FIXTURE_ROOT, type Ctx } from './phase-lib';

const REQUEST_PATH = (ctx: Ctx): string =>
  join(chainRoot(ctx), 'site-2', '05-design-system', 'design-review-request.json');

const dropPlantedPairs = (findings: VarietyFindings): void => {
  const planted = findings.pairs.filter((pair) => pair.same_design);
  if (planted.length === 0) {
    fail('NEGATIVE_SETUP', 's5-review-negative findings carry no same_design pair to clear');
  }
  for (const pair of planted) pair.same_design = false;
};

export async function runPhase(): Promise<void> {
  const recordings = join(FIXTURE_ROOT, 'homepage-chain', 'recordings', 's5-review-negative');
  if (!existsSync(recordings)) {
    console.log('CHAIN_NEGATIVE skipped: ' + recordings + ' absent (paid run not landed)');
    return;
  }
  const ctx = freshCtx('chain-negative');
  const designSteps = runPhases('design').filter((step) => step.name !== 'chain-network-variety-review');
  await runSteps(ctx, designSteps);
  const dists = ['site-1', 'site-2'].map((siteId) => join(chainRoot(ctx), siteId, '07-build', 'dist'));
  if (!dists.every((dir) => existsSync(dir))) {
    console.log('CHAIN_NEGATIVE skipped: no rendered dists (chain-per-site-homepage-render retired by site-design-contract; returns with renderer-package-cutover)');
    return;
  }
  await insideRun(ctx, async () => {
    await replayChainReviewLeg(ctx, 's5-review-negative', 's5-tampered', dropPlantedPairs);
  });
  if (existsSync(REQUEST_PATH(ctx))) {
    fail('CHAIN_TAMPER_HOLD', 'verify emitted ' + REQUEST_PATH(ctx) + ' with the planted pair deleted');
  }
  const network = CHAIN_NETWORK_ID;
  console.log('CHAIN_NEGATIVE PASS ' + network + ': no design-review-request without the planted pair');
};

if (import.meta.main) {
  try {
    await runPhase();
  } catch (error) {
    console.error('CHAIN_NEGATIVE FAIL ' + (error as Error).message);
    process.exit(1);
  }
}
