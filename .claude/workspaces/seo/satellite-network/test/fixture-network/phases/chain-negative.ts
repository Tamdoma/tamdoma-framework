// Planted-pair tamper negative (homepage-chain plan D11). The review verify
// leg runs on a fresh seeded chain network with the planted same_design flag
// cleared from the committed fixture findings — pairs stay (verify requires
// every unordered site pair exactly once) but no pair is marked same_design,
// so verify must emit no design-review-request.json; if it still does, the
// planted pair was not what held the gate.
//
// Rendered dists come from the design lane's real chain-per-site-site-render
// stage (renderer-package-cutover D13), run below before the verify leg.
//
// Usage: bun .claude/workspaces/seo/satellite-network/test/fixture-network/phases/chain-negative.ts

import { existsSync, rmSync } from 'node:fs';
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
    fail('NEGATIVE_SETUP', 'review/negative findings carry no same_design pair to clear');
  }
  for (const pair of planted) pair.same_design = false;
};

export async function runPhase(): Promise<void> {
  const fixture = join(FIXTURE_ROOT, 'homepage-chain', 'review', 'negative');
  if (!existsSync(fixture)) {
    console.log('CHAIN_NEGATIVE skipped: ' + fixture + ' absent');
    return;
  }
  const ctx = freshCtx('chain-negative');
  const designSteps = runPhases('design').filter((step) => step.name !== 'chain-network-variety-review');
  await runSteps(ctx, designSteps);
  await insideRun(ctx, async () => {
    await replayChainReviewLeg(ctx, 'negative', 'tampered', dropPlantedPairs);
  });
  if (existsSync(REQUEST_PATH(ctx))) {
    fail('CHAIN_TAMPER_HOLD', 'verify emitted ' + REQUEST_PATH(ctx) + ' with the planted pair deleted');
  }
  // Review finding B-F4: the variety worker now judges favicon artwork in
  // the desktop-chrome row. The committed review/favicon leg replays a
  // desktop-chrome verdict whose imagery reason names the favicon — it
  // must route to the same design request the planted home pair did. The
  // accept leg is the differing-artwork counterpart (same lattice, no
  // verdict), proven by execChainVarietyReview in the main chain.
  const faviconFixture = join(FIXTURE_ROOT, 'homepage-chain', 'review', 'favicon');
  if (existsSync(faviconFixture)) {
    await insideRun(ctx, async () => {
      await replayChainReviewLeg(ctx, 'favicon', 'favicon');
    });
    if (!existsSync(REQUEST_PATH(ctx))) {
      fail('CHAIN_FAVICON_ROUTE', 'verify emitted no ' + REQUEST_PATH(ctx) + ' for the favicon-artwork verdict');
    }
    rmSync(REQUEST_PATH(ctx));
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
