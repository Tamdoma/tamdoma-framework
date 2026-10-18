// fit-helpers.ts: in-process seeding for the dilutor eligibility artifact. The
// plan-side criteria tests and the sandbox tests that drive runPlan directly
// build the same bound input and the same frozen artifact the research fit step
// produces, through the producer's own composition (scripts/dilutor-fit.ts) and
// the shared contract, never a copy of either.

import { dirname, join } from 'node:path';
import {
  buildEligibilityFile,
  type FitInput,
  type FitJudgments
} from '../../arch-plan-satellite-network/scripts/dilutor-contract';
import { boundFitInput, writeJsonFile } from '../scripts/dilutor-fit';

export type { FitJudgments };

export const ELIGIBILITY_FILENAME = 'dilutor-eligibility.json';

export async function previewFitInput(configPath: string, outputDir: string): Promise<FitInput> {
  const bound = await boundFitInput(configPath, outputDir, join(dirname(configPath), 'ledger.json'));
  return bound.input;
}

export async function writeEligibility(
  configPath: string,
  outputDir: string,
  ledgerPath: string,
  judgments: FitJudgments,
  now: string
): Promise<void> {
  const bound = await boundFitInput(configPath, outputDir, ledgerPath);
  writeJsonFile(join(outputDir, ELIGIBILITY_FILENAME), buildEligibilityFile(judgments, bound.input, now, bound.networkId));
}

// writeAllEligible seeds the eligibility artifact every sandbox fresh-plan run
// needs: every previewed page eligible for the full citation pool. It reads the
// ledger only to detect update cycles, so call it before or after runInit.
export async function writeAllEligible(configPath: string, outputDir: string, ledgerPath: string, now: string): Promise<void> {
  const input = await previewFitInput(configPath, outputDir);
  const urls = input.citations.map((citation) => citation.url);
  await writeEligibility(
    configPath,
    outputDir,
    ledgerPath,
    { pages: input.pages.map((page) => ({ site_id: page.site_id, slug: page.slug, eligible: urls })) },
    now
  );
}
