// fit-helpers.ts: in-process seeding for the dilutor eligibility artifact. The
// plan-side criteria tests and the sandbox tests that drive runPlan directly
// build the same bound input and the same frozen artifact the research fit step
// produces, through the producer's own composition (scripts/dilutor-fit.ts) and
// the shared contract, never a copy of either.
//
// writeEligibility also seeds a bound topic-facts.json — one entry per drawn
// topic page with facts: [] — through the facts producer's own composition
// (boundFactsInput + buildTopicFactsFile + writeJsonFile). build-pools --check
// gates on the facts binding, so every seed site needs both bound artifacts.

import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import {
  buildEligibilityFile,
  type FitInput,
  type FitJudgments
} from '../../arch-plan-satellite-network/scripts/dilutor-contract';
import { boundFitInput, writeJsonFile } from '../scripts/dilutor-fit';
import { boundFactsInput, buildTopicFactsFile } from '../scripts/topic-facts';

export type { FitJudgments };

export const ELIGIBILITY_FILENAME = 'dilutor-eligibility.json';
export const TOPIC_FACTS_FILENAME = 'topic-facts.json';

export async function previewFitInput(configPath: string, outputDir: string): Promise<FitInput> {
  const bound = await boundFitInput(configPath, outputDir, join(dirname(configPath), 'ledger.json'));
  return bound.input;
}

async function writeEmptyFacts(configPath: string, outputDir: string, ledgerPath: string, now: string): Promise<void> {
  const bound = await boundFactsInput(configPath, outputDir, ledgerPath);
  mkdirSync(join(outputDir, 'captures'), { recursive: true });
  writeJsonFile(
    join(outputDir, TOPIC_FACTS_FILENAME),
    buildTopicFactsFile(
      { pages: bound.topic_pages.map((page) => ({ site_id: page.site_id, slug: page.slug, facts: [] })) },
      bound,
      now,
      bound.networkId
    )
  );
}

// The four-argument form (no judgments) seeds every drawn page eligible for
// the full citation pool; the five-argument form freezes the given judgments.
// Both also write the bound check-satisfying topic-facts.json.
export async function writeEligibility(
  configPath: string,
  outputDir: string,
  ledgerPath: string,
  judgmentsOrNow: FitJudgments | string,
  nowArg?: string
): Promise<void> {
  const bound = await boundFitInput(configPath, outputDir, ledgerPath);
  const judgments: FitJudgments = typeof judgmentsOrNow === 'string'
    ? { pages: bound.input.pages.map((page) => ({ site_id: page.site_id, slug: page.slug, eligible: bound.input.citations.map((citation) => citation.url) })) }
    : judgmentsOrNow;
  const now = typeof judgmentsOrNow === 'string' ? judgmentsOrNow : (nowArg ?? '');
  writeJsonFile(join(outputDir, ELIGIBILITY_FILENAME), buildEligibilityFile(judgments, bound.input, now, bound.networkId));
  await writeEmptyFacts(configPath, outputDir, ledgerPath, now);
}

// writeAllEligible seeds the eligibility artifact every sandbox fresh-plan run
// needs: every previewed page eligible for the full citation pool, plus the
// bound topic-facts.json. It reads the ledger only to detect update cycles, so
// call it before or after runInit.
export async function writeAllEligible(configPath: string, outputDir: string, ledgerPath: string, now: string): Promise<void> {
  await writeEligibility(configPath, outputDir, ledgerPath, now);
}
