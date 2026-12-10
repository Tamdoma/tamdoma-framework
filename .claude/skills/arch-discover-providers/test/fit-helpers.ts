// fit-helpers.ts: in-process seeding for the dilutor eligibility artifact. The
// plan-side criteria tests and the sandbox tests that drive runPlan directly
// build the same bound input and the same frozen artifact the research fit step
// produces, through the producer's own composition (scripts/dilutor-fit.ts) and
// the shared contract, never a copy of either.
//
// writeEligibility also seeds a bound topic-facts.json — one fact per drawn
// topic page sourced from a seeded usable capture — through the facts
// producer's own composition (boundFactsInput + buildTopicFactsFile +
// writeJsonFile). build-pools --check gates on the facts binding, so every
// seed site needs both bound artifacts.

import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import {
  buildEligibilityFile,
  type ClientLinkWord,
  type FitInput,
  type FitJudgments
} from '../../arch-plan-satellite-network/scripts/dilutor-contract';
import { boundFitInput, writeJsonFile } from '../scripts/dilutor-fit';
import type { FitPageSource } from '../../_shared/scripts/site-draws';
import {
  boundFactsInput,
  buildCaptureRecord,
  buildTopicFactsFile,
  captureFileName,
  type FactsJudgments
} from '../scripts/topic-facts';

export type { FitJudgments };

export const ELIGIBILITY_FILENAME = 'dilutor-eligibility.json';
export const TOPIC_FACTS_FILENAME = 'topic-facts.json';

export async function previewFitInput(configPath: string, outputDir: string, pages: FitPageSource = 'plan'): Promise<FitInput> {
  const bound = await boundFitInput(configPath, outputDir, join(dirname(configPath), 'ledger.json'), pages);
  return bound.input;
}

const SEEDED_EXCERPT = 'Seeded fixture fact text.';

async function writeSeededFacts(configPath: string, outputDir: string, ledgerPath: string, now: string, pages: FitPageSource): Promise<void> {
  let bound = await boundFactsInput(configPath, outputDir, ledgerPath, pages);
  const judgments: FactsJudgments = { pages: [] };
  if (bound.topic_pages.length > 0) {
    const citation = bound.citations[0];
    if (citation === undefined) {
      throw new Error('fit-helpers seed: ' + bound.topic_pages.length + ' drawn topic pages but no citations to source a fact capture from');
    }
    const capturesDir = join(outputDir, 'captures');
    mkdirSync(capturesDir, { recursive: true });
    // research-sourced-facts: the seeded fact credits the capture publisher;
    // the hostname fallback is gone, so the seed capture must carry a name or
    // every writeAllEligible seed would halt the freeze TOPIC_FACTS_INVALID.
    writeJsonFile(
      join(capturesDir, captureFileName(citation.url)),
      buildCaptureRecord({ url: citation.url, final_url: citation.url, status: 200, captured_at: now, text: (SEEDED_EXCERPT + ' ').repeat(80), publisher: 'Seeded Fixture Publisher' })
    );
    // Rebind after writing the capture so captures_sha256 covers it.
    bound = await boundFactsInput(configPath, outputDir, ledgerPath, pages);
    judgments.pages = bound.topic_pages.map((page) => ({
      site_id: page.site_id,
      slug: page.slug,
      facts: [{ excerpt: SEEDED_EXCERPT, source_url: citation.url }]
    }));
  }
  writeJsonFile(
    join(outputDir, TOPIC_FACTS_FILENAME),
    buildTopicFactsFile(judgments, bound, now, bound.networkId)
  );
}

// Deterministic fixture words for every listed site (plan source only); a
// recorded source lists none and seeds none.
function seededClientLinks(input: FitInput): ClientLinkWord[] | undefined {
  return input.client_link_sites === undefined
    ? undefined
    : input.client_link_sites.map((site) => ({
        site_id: site.site_id,
        anchor_text: 'Seeded words for ' + site.site_id,
        reason: 'Seeded fixture client-link words.'
      }));
}

// The four-argument form (no judgments) seeds every drawn page eligible for
// the full citation pool; the five-argument form freezes the given judgments.
// writeEligibilityOnly writes only dilutor-eligibility.json — the
// recorded-citation-refresh tests need the fit-bound/facts-stale intermediate
// state, which writeEligibility's facts reseed would erase.
export async function writeEligibilityOnly(
  configPath: string,
  outputDir: string,
  ledgerPath: string,
  judgmentsOrNow: FitJudgments | string,
  nowArg?: string,
  pages: FitPageSource = 'plan'
): Promise<void> {
  const bound = await boundFitInput(configPath, outputDir, ledgerPath, pages);
  const seeded = seededClientLinks(bound.input);
  const judgments: FitJudgments = typeof judgmentsOrNow === 'string'
    ? {
        pages: bound.input.pages.map((page) => ({ site_id: page.site_id, slug: page.slug, eligible: bound.input.citations.map((citation) => citation.url) })),
        ...(seeded === undefined ? {} : { client_links: seeded })
      }
    : judgmentsOrNow.client_links === undefined && seeded !== undefined
      ? { ...judgmentsOrNow, client_links: seeded }
      : judgmentsOrNow;
  const now = typeof judgmentsOrNow === 'string' ? judgmentsOrNow : (nowArg ?? '');
  writeJsonFile(join(outputDir, ELIGIBILITY_FILENAME), buildEligibilityFile(judgments, bound.input, now, bound.networkId));
}

export async function writeEligibility(
  configPath: string,
  outputDir: string,
  ledgerPath: string,
  judgmentsOrNow: FitJudgments | string,
  nowArg?: string,
  pages: FitPageSource = 'plan'
): Promise<void> {
  await writeEligibilityOnly(configPath, outputDir, ledgerPath, judgmentsOrNow, nowArg, pages);
  await writeSeededFacts(configPath, outputDir, ledgerPath, typeof judgmentsOrNow === 'string' ? judgmentsOrNow : (nowArg ?? ''), pages);
}

// writeAllEligible seeds the eligibility artifact every sandbox fresh-plan run
// needs: every previewed page eligible for the full citation pool, plus the
// bound topic-facts.json. It reads the ledger only to detect update cycles, so
// call it before or after runInit.
export async function writeAllEligible(configPath: string, outputDir: string, ledgerPath: string, now: string, pages: FitPageSource = 'plan'): Promise<void> {
  await writeEligibility(configPath, outputDir, ledgerPath, now, undefined, pages);
}
