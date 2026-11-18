#!/usr/bin/env bun

/**
 * CAPTURE TOPIC FACTS - seeds the Summit satellite-write fixture's
 * 00-network facts supply chain (topic-facts-writing plan U3): writes the
 * seed citations pool, runs the producer's own runCapture once against the
 * CDC falls dilutor URL, writes the judgments file and composes
 * topic-facts.json through the producer's buildTopicFactsFile. The binding
 * is computed locally because the --freeze CLI cannot run on the seed:
 * pages_sha256 binds previewSiteDraws and the seed's empty page-records.json
 * fails the draw.
 *
 * Usage: bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-topic-facts.ts
 * One anonymous GET (the leaf grant); a failed or unusable capture exits 1
 * and is reported verbatim, never worked around.
 */

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { sha256 } from '../../../../infrastructure/hash-canonical';
import { NETWORK_ID, SEED_ROOT, SITE_ID } from '../../../../../workflow/scripts/record-satellite-write-stage';
import { configHash, pagesHash } from '../../../../../skills/arch-plan-satellite-network/scripts/dilutor-contract';
import { writeJsonFile } from '../../../../../skills/arch-discover-providers/scripts/dilutor-fit';
import {
  buildTopicFactsFile,
  capturesSha256,
  parseTopicFacts,
  readCaptures,
  runCapture,
  TOPIC_PAGE_KINDS,
  type BoundFactsInput,
  type FactsCitation,
  type FactsJudgments
} from '../../../../../skills/arch-discover-providers/scripts/topic-facts';
import type { DrawPreview, SiteDrawResult } from '../../../../../skills/_shared/scripts/site-draws';

const NETWORK_DIR: string = join(SEED_ROOT, 'artifact', '00-network');
const CONTROL_CONFIG_PATH: string = join(SEED_ROOT, 'control', 'satellite-network-config.json');
const SITEMAP_PATH: string = join(SEED_ROOT, 'artifact', SITE_ID, '03-ia', 'sitemap.json');
const CITATIONS_PATH: string = join(NETWORK_DIR, 'citations.json');
const JUDGMENTS_PATH: string = join(NETWORK_DIR, 'topic-facts-judgments.json');
const FACTS_PATH: string = join(NETWORK_DIR, 'topic-facts.json');
const BUILDER_COMMAND: string = 'bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-topic-facts.ts';

const CDC_URL: string = 'https://www.cdc.gov/falls/';
const CDC_PUBLISHER: string = 'Centers for Disease Control and Prevention';
const NIA_URL: string = 'https://www.nia.nih.gov/health/exercise-and-physical-activity';
const TOPIC_SLUG: string = 'walking-back-after-a-knee-injury';
const OBSERVED_DATE: string = '2026-10-01';

type Sitemap = NonNullable<SiteDrawResult['sitemap']>;

function log(message: string): void {
  console.log('[capture-topic-facts] ' + message);
}

function fail(message: string): never {
  throw new Error('[capture-topic-facts] ' + message);
}

// The citations pool in the shape build-pools writes: both seed dilutor
// URLs, the CDC entry carrying the publisher prep and the writer print.
function writeCitations(): void {
  if (existsSync(CITATIONS_PATH)) return;
  writeJsonFile(CITATIONS_PATH, {
    _schema_version: '1.0.0',
    citations: [
      {
        url: NIA_URL,
        title: 'National Institute on Aging: exercise and physical activity',
        source_url: NIA_URL,
        observed_at: OBSERVED_DATE
      },
      {
        url: CDC_URL,
        title: 'CDC: preventing falls among older adults',
        publisher: CDC_PUBLISHER,
        source_url: CDC_URL,
        observed_at: OBSERVED_DATE
      }
    ],
    sources: [NIA_URL, CDC_URL],
    item_sources: {
      [NIA_URL]: { source_url: NIA_URL, observed_at: OBSERVED_DATE },
      [CDC_URL]: { source_url: CDC_URL, observed_at: OBSERVED_DATE }
    }
  });
  log('wrote ' + CITATIONS_PATH);
}

async function captureCdc(): Promise<void> {
  if (readCaptures(NETWORK_DIR).some((entry) => entry.record.url === CDC_URL)) return;
  const code: number = await runCapture(
    { mode: 'capture', url: CDC_URL, publisher: CDC_PUBLISHER, outputDir: NETWORK_DIR, pages: 'recorded' },
    (chunk) => process.stdout.write(chunk)
  );
  if (code !== 0) fail('runCapture returned ' + code + ' for ' + CDC_URL);
}

// The judgments file stands in for the judgment step: one fact per topic
// page, the excerpt cut verbatim from the committed capture text at its
// fixed anchor so a rebuild fails loudly rather than rewording it.
// buildTopicFactsFile verifies it verbatim a second time.
const EXCERPT_ANCHOR: string = 'Falls are a threat to the health of older adults';

function pickExcerpt(text: string): string {
  const start: number = text.indexOf(EXCERPT_ANCHOR);
  if (start === -1) fail('capture text lacks the anchored excerpt: ' + EXCERPT_ANCHOR);
  const end: number = text.indexOf('.', start + EXCERPT_ANCHOR.length);
  if (end === -1) fail('capture text has no sentence end after: ' + EXCERPT_ANCHOR);
  return text.slice(start, end + 1);
}

function writeJudgments(cdcText: string): void {
  if (existsSync(JUDGMENTS_PATH)) return;
  const judgments: FactsJudgments = {
    pages: [{
      site_id: SITE_ID,
      slug: TOPIC_SLUG,
      facts: [{ excerpt: pickExcerpt(cdcText), source_url: CDC_URL }]
    }]
  };
  writeJsonFile(JUDGMENTS_PATH, judgments);
  log('wrote ' + JUDGMENTS_PATH);
}

async function main(): Promise<void> {
  writeCitations();
  await captureCdc();
  const captures = readCaptures(NETWORK_DIR);
  const cdc = captures.find((entry) => entry.record.url === CDC_URL);
  if (cdc === undefined) fail('no capture for ' + CDC_URL + ' under ' + join(NETWORK_DIR, 'captures'));
  if (!cdc.record.usable) {
    fail('capture unusable: status ' + cdc.record.status + ', chars ' + cdc.record.chars);
  }
  writeJudgments(cdc.record.text);

  const sitemap: Sitemap = JSON.parse(readFileSync(SITEMAP_PATH, 'utf8')) as Sitemap;
  const siteDraw: SiteDrawResult = { site_id: SITE_ID, status: 'drawn', sitemap };
  const configRaw: unknown = JSON.parse(readFileSync(CONTROL_CONFIG_PATH, 'utf8'));
  const citations: FactsCitation[] = (JSON.parse(readFileSync(CITATIONS_PATH, 'utf8')) as { citations: FactsCitation[] }).citations;
  const preview: DrawPreview = { status: 'certified', missing_inputs: [], run_failures: [], sites: [siteDraw] };
  const input: BoundFactsInput = {
    networkId: NETWORK_ID,
    preview,
    binding: {
      config_sha256: configHash(configRaw),
      pages_sha256: pagesHash([siteDraw]),
      citations_sha256: sha256(readFileSync(CITATIONS_PATH)),
      captures_sha256: capturesSha256(captures)
    },
    topic_pages: sitemap.pages
      .filter((page) => (TOPIC_PAGE_KINDS as readonly string[]).includes(page.page_kind))
      .map((page) => ({ site_id: SITE_ID, slug: page.slug, page_kind: page.page_kind, display_title: page.display_title })),
    citations,
    captures
  };
  const now: string = new Date().toISOString();
  const file = buildTopicFactsFile(
    JSON.parse(readFileSync(JUDGMENTS_PATH, 'utf8')) as FactsJudgments,
    input,
    now,
    NETWORK_ID
  );
  file.recording = {
    revision: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
    captured_at: now,
    command: BUILDER_COMMAND
  };
  parseTopicFacts(file, FACTS_PATH);
  writeJsonFile(FACTS_PATH, file);
  log('wrote ' + FACTS_PATH);
}

if (import.meta.main) await main();
