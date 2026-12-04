#!/usr/bin/env bun

// topic-facts.ts: the research finalize facts producer (topic-facts-research
// plan D1-D5). Four modes over one bound input. --capture fetches a source URL
// anonymously, normalizes the page text with normalizeCaptureText (the same
// function the freeze verifies excerpts under) and writes one record per URL
// under captures/. --preview writes the binding, the topic pages (the
// recorded sitemap page set once the ledger carries a completed network-plan
// entry, the live pool draw otherwise), the
// citations and the capture status a judgments file is authored from.
// --freeze turns topic-facts-judgments.json into the schema-validated
// topic-facts.json: every judged page is a bound topic page, every fact's
// excerpt occurs verbatim in its usable capture, and the file binds config,
// pages, citations and captures. --check names whether the artifact is
// absent, stale on one binding axis, or invalid. The script never judges.

import { existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020';
import addFormats from 'ajv-formats';
import { decodeHtml } from '../../../../shared/html-entities';
import { sha256, stableJsonForHash } from '../../../hooks/infrastructure/hash-canonical';
import {
  ArtifactLoadStop,
  loadJsonArtifact,
  parseWithSchema
} from '../../_shared/libraries/artifact-contract';
import type { DrawPreview, FitPageSource } from '../../_shared/scripts/site-draws';
import { boundFitInput, writeJsonFile } from './dilutor-fit';
import { ERROR_PAGE_TOKENS } from './build-pools';
import { assertHttpUrl, resolveRepoPathArg } from './path-args';
import type { FitRecording } from '../../arch-plan-satellite-network/scripts/dilutor-contract';

declare const Bun: { argv: string[] };

export const TOPIC_PAGE_KINDS = ['blog_post', 'article', 'topic_hub', 'question_detail', 'topic_cluster', 'geo_cluster', 'comparison'] as const;
export const FACTS_FILENAME = 'topic-facts.json';
const CAPTURES_DIR = 'captures';
const FETCH_TIMEOUT_MS = 20_000;

export interface CaptureRecord {
  url: string;
  final_url: string;
  status: number;
  captured_at: string;
  sha256: string;
  chars: number;
  usable: boolean;
  text: string;
  url_sha256: string;
  publisher?: string;
}

export interface TopicPage {
  site_id: string;
  slug: string;
  page_kind: string;
  display_title: string;
}

export interface TopicFact {
  id: string;
  excerpt: string;
  source_url: string;
  publisher: string;
  observed_at: string;
  capture_sha256: string;
}

export interface FactsBinding {
  config_sha256: string;
  pages_sha256: string;
  citations_sha256: string;
  captures_sha256: string;
}

export interface TopicFactsPage {
  site_id: string;
  slug: string;
  page_kind: string;
  display_title: string;
  facts: TopicFact[];
}

export interface TopicFactsFile {
  _schema_version: '1.0.0';
  network_id: string;
  generated_at: string;
  binding: FactsBinding;
  pages: TopicFactsPage[];
  recording?: FitRecording;
}

export interface FactsJudgmentFact {
  excerpt: string;
  source_url: string;
}

export interface FactsJudgmentPage {
  site_id: string;
  slug: string;
  facts: FactsJudgmentFact[];
}

export interface FactsJudgments {
  pages: FactsJudgmentPage[];
}

export interface FactsCitation {
  url: string;
  title: string;
  publisher?: string;
}

export interface CaptureFile {
  file: string;
  record: CaptureRecord;
}

export interface BoundFactsInput {
  networkId: string;
  preview: DrawPreview;
  binding: FactsBinding;
  topic_pages: TopicPage[];
  citations: FactsCitation[];
  captures: CaptureFile[];
}

type Mode = 'capture' | 'preview' | 'freeze' | 'check';

export interface CliArgs {
  mode: Mode;
  networkConfig?: string;
  outputDir: string;
  pages: FitPageSource;
  url?: string;
  publisher?: string;
  out?: string;
  judgments?: string;
  now?: string;
  recording?: string;
}

const USAGE = 'usage: topic-facts.ts --capture --url <https> [--publisher <name>] --output-dir <00-network path> '
  + '| --preview|--freeze|--check --network-config <path> --output-dir <00-network path> '
  + '[--pages <plan|recorded>] [--out <facts-input path>] [--judgments <topic-facts-judgments path>] [--now <iso>] [--recording <json>]\n';
const FLAGS = new Set(['--network-config', '--output-dir', '--pages', '--url', '--publisher', '--out', '--judgments', '--now', '--recording']);
const MODES: Mode[] = ['capture', 'preview', 'freeze', 'check'];

function parseArgs(argv: string[]): CliArgs {
  const flags = new Map<string, string>();
  const modes: Mode[] = [];
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    const mode = MODES.find((candidate) => arg === '--' + candidate);
    if (mode !== undefined) {
      modes.push(mode);
      continue;
    }
    if (!FLAGS.has(arg)) throw new Error('unknown argument ' + arg);
    const value = argv[index + 1];
    if (value === undefined || value.startsWith('--')) throw new Error('missing value for ' + arg);
    flags.set(arg, value);
    index += 1;
  }
  if (modes.length !== 1) throw new Error('exactly one of --capture, --preview, --freeze or --check is required');
  if (!flags.has('--output-dir')) throw new Error('missing required flag --output-dir');
  const mode = modes[0];
  if (mode === 'capture' && !flags.has('--url')) throw new Error('missing required flag --url');
  const publisherFlag = flags.get('--publisher');
  if (mode === 'capture' && publisherFlag !== undefined && !/\S/.test(publisherFlag)) throw new Error('--publisher must be a non-blank name');
  if (mode !== 'capture' && !flags.has('--network-config')) throw new Error('missing required flag --network-config');
  if (mode === 'preview' && !flags.has('--out')) throw new Error('missing required flag --out');
  if (mode === 'freeze' && !flags.has('--judgments')) throw new Error('missing required flag --judgments');
  // replan-fit-selection: capture takes no page source (it is not bound);
  // bound modes default to the maintenance selection.
  const pages = flags.get('--pages') ?? 'recorded';
  if (mode === 'capture' && flags.has('--pages')) throw new Error('--pages does not apply to --capture');
  if (pages !== 'plan' && pages !== 'recorded') throw new Error('--pages must be plan or recorded');
  // provider-path-resolve: every present path flag resolves once here, so
  // the script reads the same inputs from any working directory and a
  // leading '..' escape is refused at parse. --recording is inline JSON and
  // is never resolved.
  for (const flag of ['--network-config', '--output-dir', '--out', '--judgments']) {
    const value = flags.get(flag);
    if (value !== undefined) flags.set(flag, resolveRepoPathArg(flag, value));
  }
  if (mode === 'capture') assertHttpUrl(flags.get('--url') as string);
  return {
    mode,
    outputDir: flags.get('--output-dir') ?? '',
    pages,
    ...(flags.has('--network-config') ? { networkConfig: flags.get('--network-config') ?? '' } : {}),
    ...(flags.has('--url') ? { url: flags.get('--url') ?? '' } : {}),
    ...(flags.has('--publisher') ? { publisher: flags.get('--publisher') ?? '' } : {}),
    ...(flags.has('--out') ? { out: flags.get('--out') ?? '' } : {}),
    ...(flags.has('--judgments') ? { judgments: flags.get('--judgments') ?? '' } : {}),
    ...(flags.has('--now') ? { now: flags.get('--now') ?? '' } : {}),
    ...(flags.has('--recording') ? { recording: flags.get('--recording') ?? '' } : {})
  };
}

// One normalize for capture text and excerpt verification: drop comments,
// script and style blocks and every tag, decode entities, collapse runs of
// whitespace to single spaces, trim. Idempotent over already-normalized text.
export function normalizeCaptureText(input: string): string {
  return decodeHtml(
    input
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/<(script|style)\b[^>]*>[\s\S]*?(?:<\/\1\s*>|$)/gi, ' ')
      .replace(/<[^>]*>/g, ' ')
  )
    .replace(/\s+/g, ' ')
    .trim();
}

export function captureFileName(url: string): string {
  return sha256(url) + '.json';
}

// usable means the capture may supply facts: a 2xx status and non-empty
// normalized text; the verbatim excerpt check owns content judgment.
export function buildCaptureRecord(args: {
  url: string;
  final_url: string;
  status: number;
  captured_at: string;
  html?: string;
  text?: string;
  publisher?: string;
}): CaptureRecord {
  const text = args.text === undefined ? normalizeCaptureText(args.html ?? '') : normalizeCaptureText(args.text);
  return {
    url: args.url,
    final_url: args.final_url,
    status: args.status,
    captured_at: args.captured_at,
    sha256: sha256(text),
    chars: text.length,
    usable: args.status >= 200 && args.status < 300 && text.length > 0,
    text,
    url_sha256: sha256(args.url),
    ...(args.publisher === undefined ? {} : { publisher: args.publisher })
  };
}

function isCaptureRecord(value: unknown): value is CaptureRecord {
  if (value === null || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;
  return typeof record.url === 'string'
    && typeof record.final_url === 'string'
    && typeof record.status === 'number'
    && typeof record.captured_at === 'string'
    && typeof record.sha256 === 'string'
    && typeof record.chars === 'number'
    && typeof record.usable === 'boolean'
    && typeof record.text === 'string'
    && typeof record.url_sha256 === 'string';
}

// Every capture record under <output-dir>/captures/, sorted by file name. An
// absent directory is an empty set, not an error.
export function readCaptures(outputDir: string): CaptureFile[] {
  const dir = join(outputDir, CAPTURES_DIR);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => name.endsWith('.json'))
    .sort((left, right) => left.localeCompare(right))
    .map((name) => {
      const path = join(dir, name);
      let value: unknown;
      try {
        value = JSON.parse(readFileSync(path, 'utf8')) as unknown;
      } catch (error) {
        throw new Error('HALT: TOPIC_FACTS_INVALID: ' + path + ': cannot parse: ' + (error as Error).message);
      }
      if (!isCaptureRecord(value)) {
        throw new Error('HALT: TOPIC_FACTS_INVALID: ' + path + ': not a capture record');
      }
      return { file: name, record: value };
    });
}

export function capturesSha256(captures: CaptureFile[]): string {
  return sha256(stableJsonForHash(captures.map((entry) => ({ file: entry.file, sha256: entry.record.sha256 })) as never));
}

// readPlanCitations validates shape but drops publisher; the freeze credits
// citation publishers first, so the raw entries are read beside it.
function readCitationPublishers(citationsPath: string): FactsCitation[] {
  const value = JSON.parse(readFileSync(citationsPath, 'utf8')) as unknown;
  const wrapped = value !== null && typeof value === 'object'
    ? (value as { citations?: unknown }).citations
    : undefined;
  const list = Array.isArray(value) ? value : Array.isArray(wrapped) ? wrapped : [];
  return list.map((entry): FactsCitation => {
    const record = entry as { url?: unknown; title?: unknown; publisher?: unknown };
    return {
      url: typeof record.url === 'string' ? record.url : '',
      title: typeof record.title === 'string' ? record.title : '',
      ...(typeof record.publisher === 'string' ? { publisher: record.publisher } : {})
    };
  });
}

// The dilutor-fit bound input plus the facts axes: captures_sha256 over the
// sorted capture records, topic_pages filtered to TOPIC_PAGE_KINDS, and
// the raw citations carrying publisher where the frozen file records one.
export async function boundFactsInput(
  networkConfig: string,
  outputDir: string,
  ledgerPath: string,
  pages: FitPageSource
): Promise<BoundFactsInput> {
  const bound = await boundFitInput(networkConfig, outputDir, ledgerPath, pages);
  const captures = readCaptures(outputDir);
  return {
    networkId: bound.networkId,
    preview: bound.preview,
    binding: {
      ...bound.input.binding,
      captures_sha256: capturesSha256(captures)
    },
    topic_pages: bound.input.pages
      .filter((page) => (TOPIC_PAGE_KINDS as readonly string[]).includes(page.page_kind))
      .map((page) => ({
        site_id: page.site_id,
        slug: page.slug,
        page_kind: page.page_kind,
        display_title: page.display_title
      })),
    citations: readCitationPublishers(join(outputDir, 'citations.json')),
    captures
  };
}

function readFactsJudgments(path: string): FactsJudgments {
  let value: unknown;
  try {
    value = JSON.parse(readFileSync(path, 'utf8')) as unknown;
  } catch (error) {
    throw new Error('HALT: TOPIC_FACTS_INVALID: ' + path + ': ' + (error as Error).message);
  }
  const pages = value !== null && typeof value === 'object' ? (value as { pages?: unknown }).pages : undefined;
  if (!Array.isArray(pages)) {
    throw new Error('HALT: TOPIC_FACTS_INVALID: ' + path + ': expected an object with a pages array');
  }
  return {
    pages: pages.map((entry, index): FactsJudgmentPage => {
      const record = entry !== null && typeof entry === 'object' ? entry as Record<string, unknown> : {};
      const siteId = typeof record.site_id === 'string' ? record.site_id : '';
      const slug = typeof record.slug === 'string' ? record.slug : '';
      const rawFacts = Array.isArray(record.facts) ? record.facts : null;
      const facts = (rawFacts ?? []).map((fact): FactsJudgmentFact => {
        const factRecord = fact !== null && typeof fact === 'object' ? fact as Record<string, unknown> : {};
        return {
          excerpt: typeof factRecord.excerpt === 'string' ? factRecord.excerpt : '',
          source_url: typeof factRecord.source_url === 'string' ? factRecord.source_url : ''
        };
      });
      const factsValid = rawFacts !== null && facts.every((fact) => fact.excerpt.length > 0 && fact.source_url.length > 0);
      if (siteId.length === 0 || slug.length === 0 || !factsValid) {
        throw new Error(
          'HALT: TOPIC_FACTS_INVALID: pages[' + index + '] '
          + (siteId.length > 0 ? siteId + '/' + slug : 'entry')
          + ' needs site_id, slug and a facts array of {excerpt, source_url}'
        );
      }
      return { site_id: siteId, slug, facts };
    })
  };
}

const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);
const factsSchemaPath = fileURLToPath(new URL('../schemas/topic-facts.schema.json', import.meta.url));
const validateFacts = ajv.compile<TopicFactsFile>(
  JSON.parse(readFileSync(factsSchemaPath, 'utf8')) as Record<string, unknown>
);

export function parseTopicFacts(value: unknown, file: string): TopicFactsFile {
  return parseWithSchema(value, file, 'TOPIC_FACTS', validateFacts);
}

export function loadTopicFacts(file: string): TopicFactsFile {
  return loadJsonArtifact(file, 'TOPIC_FACTS', parseTopicFacts);
}

export type FactsAxis = 'config' | 'pages' | 'citations' | 'captures';

export interface ExpectedFacts {
  configHash: string;
  pagesHash: string;
  citationsSha256: string;
  capturesSha256: string;
}

// The first binding axis that disagrees, in the fixed order config, pages,
// citations, captures.
export function factsStaleAxis(file: TopicFactsFile, expected: ExpectedFacts): FactsAxis | null {
  const axes: Array<[FactsAxis, string, string]> = [
    ['config', file.binding.config_sha256, expected.configHash],
    ['pages', file.binding.pages_sha256, expected.pagesHash],
    ['citations', file.binding.citations_sha256, expected.citationsSha256],
    ['captures', file.binding.captures_sha256, expected.capturesSha256]
  ];
  const stale = axes.find(([, recorded, actual]) => recorded !== actual);
  return stale === undefined ? null : stale[0];
}

// A fact's id names the judged page plus source pair, not the excerpt text:
// the freeze reports it when the excerpt cannot be verified, so deriving it
// from the excerpt would name a fact that was never frozen.
function factId(siteId: string, slug: string, sourceUrl: string, index: number): string {
  return sha256(siteId + '/' + slug + '|' + sourceUrl + '|' + index).slice(0, 16);
}

// Exact coverage of the drawn topic pages and only those pages, every fact's
// capture present and usable, every excerpt verbatim in its capture's
// normalized text, then the schema. One judgment entry per topic page, each
// carrying at least one fact: an absent entry and an entry with an empty
// facts array are both uncovered.
export function buildTopicFactsFile(judgments: FactsJudgments, input: BoundFactsInput, now: string, networkId: string): TopicFactsFile {
  const topicKeys = new Map(input.topic_pages.map((page) => [page.site_id + '/' + page.slug, page]));
  const capturesByUrl = new Map(input.captures.map((entry) => [entry.record.url_sha256, entry.record]));
  const citationsByUrl = new Map(input.citations.map((citation) => [citation.url, citation]));

  const judged = new Map<string, FactsJudgmentPage>();
  for (const page of judgments.pages) {
    const key = page.site_id + '/' + page.slug;
    if (!topicKeys.has(key)) {
      throw new Error('HALT: TOPIC_FACTS_INVALID: ' + key + ' is not a drawn topic page');
    }
    if (judged.has(key)) {
      throw new Error('HALT: TOPIC_FACTS_INVALID: ' + key + ' is judged more than once');
    }
    for (const fact of page.facts) {
      const capture = capturesByUrl.get(sha256(fact.source_url));
      if (capture === undefined) {
        throw new Error('HALT: TOPIC_FACTS_INVALID: ' + key + ': no capture for ' + fact.source_url);
      }
      if (!capture.usable) {
        throw new Error('HALT: TOPIC_FACTS_INVALID: ' + key + ': capture for ' + fact.source_url + ' is unusable');
      }
    }
    judged.set(key, page);
  }

  const uncovered = input.topic_pages.filter((page) => {
    const entry = judged.get(page.site_id + '/' + page.slug);
    return entry === undefined || entry.facts.length === 0;
  });
  if (uncovered.length > 0) {
    throw new Error(
      'HALT: TOPIC_FACTS_UNCOVERED: '
      + uncovered.map((page) => page.site_id + '/' + page.slug + ' "' + page.display_title + '"').join('; ')
    );
  }

  const pages: TopicFactsPage[] = input.topic_pages.map((page): TopicFactsPage => {
    const key = page.site_id + '/' + page.slug;
    const entry = judged.get(key);
    if (entry === undefined) {
      throw new Error('HALT: TOPIC_FACTS_UNCOVERED: ' + key + ' "' + page.display_title + '"');
    }
    const facts: TopicFact[] = entry.facts.map((fact, index): TopicFact => {
      const capture = capturesByUrl.get(sha256(fact.source_url));
      if (capture === undefined || !capture.usable) {
        throw new Error('HALT: TOPIC_FACTS_INVALID: ' + key + ': no usable capture for ' + fact.source_url);
      }
      const id = factId(page.site_id, page.slug, fact.source_url, index);
      if (!capture.text.includes(normalizeCaptureText(fact.excerpt))) {
        throw new Error('HALT: TOPIC_FACTS_EXCERPT_ABSENT: ' + id + ': ' + fact.source_url);
      }
      const citation = citationsByUrl.get(fact.source_url);
      // A name with no non-whitespace character counts as absent on each
      // source independently, so one blank never masks the other's real
      // name; nothing is trimmed and a padded real name passes whole.
      const publisher = citation?.publisher !== undefined && /\S/.test(citation.publisher)
        ? citation.publisher
        : capture.publisher !== undefined && /\S/.test(capture.publisher)
          ? capture.publisher
          : undefined;
      if (publisher === undefined) {
        throw new Error(
          'HALT: TOPIC_FACTS_INVALID: ' + key + ': ' + fact.source_url
          + ' has no citation or capture publisher; re-capture with --capture --url ' + fact.source_url + ' --publisher <name>'
        );
      }
      return {
        id,
        excerpt: fact.excerpt,
        source_url: fact.source_url,
        publisher,
        observed_at: capture.captured_at,
        capture_sha256: capture.sha256
      };
    });
    return {
      site_id: page.site_id,
      slug: page.slug,
      page_kind: page.page_kind,
      display_title: page.display_title,
      facts
    };
  });

  const file: TopicFactsFile = {
    _schema_version: '1.0.0',
    network_id: networkId,
    generated_at: now,
    binding: input.binding,
    pages
  };
  if (!validateFacts(file)) {
    throw new Error('HALT: TOPIC_FACTS_INVALID: ' + ajv.errorsText(validateFacts.errors));
  }
  return file;
}

function readRecording(raw: string): FitRecording {
  let value: unknown;
  try {
    value = JSON.parse(raw) as unknown;
  } catch (error) {
    throw new Error('HALT: TOPIC_FACTS_INVALID: --recording: ' + (error as Error).message);
  }
  const record = value !== null && typeof value === 'object' ? value as Record<string, unknown> : {};
  if (typeof record.revision !== 'string' || typeof record.captured_at !== 'string' || typeof record.command !== 'string'
    || record.revision.length === 0 || record.captured_at.length === 0 || record.command.length === 0) {
    throw new Error('HALT: TOPIC_FACTS_INVALID: --recording needs {revision, captured_at, command}');
  }
  return { revision: record.revision, captured_at: record.captured_at, command: record.command };
}

function assertPreviewUsable(preview: DrawPreview): void {
  const undrawn = preview.sites.filter((site) => site.status === 'failed' || site.status === 'blocked');
  if (preview.status === 'certified' && preview.run_failures.length === 0 && undrawn.length === 0) return;
  const detail = [
    ...preview.missing_inputs,
    ...preview.run_failures.map((failure) => failure.code + ': ' + failure.detail),
    ...undrawn.map((site) => site.site_id + ': ' + (site.failure === undefined
      ? site.status
      : site.failure.code + ': ' + site.failure.detail))
  ].join('; ');
  throw new Error('HALT: TOPIC_FACTS_INVALID: preview uncertified: ' + (detail.length === 0 ? preview.status : detail));
}

async function runCheck(args: CliArgs, stdout: (chunk: string) => void): Promise<number> {
  const artifactPath = join(args.outputDir, FACTS_FILENAME);
  if (!existsSync(artifactPath)) {
    stdout('MISSING ' + FACTS_FILENAME + '\n');
    return 1;
  }
  let file: TopicFactsFile;
  try {
    file = loadTopicFacts(artifactPath);
  } catch (error) {
    if (!(error instanceof ArtifactLoadStop)) throw error;
    stdout('INVALID ' + error.message + '\n');
    return 1;
  }
  const bound = await boundFactsInput(args.networkConfig as string, args.outputDir, join(dirname(args.networkConfig as string), 'ledger.json'), args.pages);
  // replan-fit-selection: same certify-before-hash rule as dilutor-fit.
  if (args.pages === 'plan') assertPreviewUsable(bound.preview);
  const axis = factsStaleAxis(file, {
    configHash: bound.binding.config_sha256,
    pagesHash: bound.binding.pages_sha256,
    citationsSha256: bound.binding.citations_sha256,
    capturesSha256: bound.binding.captures_sha256
  });
  if (axis !== null) {
    stdout('STALE ' + axis + '\n');
    return 1;
  }
  stdout('OK ' + file.pages.length + ' pages\n');
  return 0;
}

// Only a textual body normalizes into usable capture text; binary media
// (application/pdf, image/*, ...) decodes to garbage, so it stores empty
// text and records unusable. A missing content-type stays readable.
function isTextualContentType(contentType: string | null): boolean {
  if (contentType === null) return true;
  const mime = contentType.split(';')[0].trim().toLowerCase();
  return mime === ''
    || mime.startsWith('text/')
    || mime.endsWith('+xml')
    || mime === 'application/xhtml+xml'
    || mime === 'application/xml'
    || mime === 'application/json';
}

export async function runCapture(
  args: CliArgs,
  stdout: (chunk: string) => void,
  fetchImpl: typeof fetch = fetch
): Promise<number> {
  const url = args.url as string;
  let response: Response;
  try {
    response = await fetchImpl(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS), redirect: 'follow' });
  } catch (error) {
    throw new Error('HALT: TOPIC_FACTS_CAPTURE_FAILED: ' + url + ': ' + (error as Error).message);
  }
  const html = isTextualContentType(response.headers.get('content-type')) ? await response.text() : '';
  const record = buildCaptureRecord({
    url,
    final_url: response.url.length > 0 ? response.url : url,
    status: response.status,
    captured_at: new Date().toISOString(),
    html,
    ...(args.publisher === undefined ? {} : { publisher: args.publisher })
  });
  const path = join(args.outputDir, CAPTURES_DIR, record.url_sha256 + '.json');
  mkdirSync(dirname(path), { recursive: true });
  writeJsonFile(path, record);
  stdout('wrote ' + path + '\n');
  return 0;
}

export async function main(
  argv: string[],
  stdout: (chunk: string) => void,
  stderr: (chunk: string) => void
): Promise<number> {
  let args: CliArgs;
  try {
    args = parseArgs(argv);
  } catch (error) {
    if ((error as Error).message.startsWith('HALT: ')) {
      stderr((error as Error).message + '\n');
      return 1;
    }
    stderr(USAGE);
    stderr('error: ' + (error as Error).message + '\n');
    return 2;
  }
  try {
    if (args.mode === 'capture') return await runCapture(args, stdout);
    if (args.mode === 'check') return await runCheck(args, stdout);
    const bound = await boundFactsInput(args.networkConfig as string, args.outputDir, join(dirname(args.networkConfig as string), 'ledger.json'), args.pages);
    assertPreviewUsable(bound.preview);
    if (args.mode === 'preview') {
      writeJsonFile(args.out as string, {
        binding: bound.binding,
        topic_pages: bound.topic_pages,
        citations: bound.citations,
        captures: bound.captures.map((entry) => ({
          file: entry.file,
          url: entry.record.url,
          chars: entry.record.chars,
          usable: entry.record.usable,
          error_page_tokens: ERROR_PAGE_TOKENS.filter((token) => entry.record.text.toLowerCase().includes(token))
        }))
      });
      stdout('wrote ' + (args.out as string) + '\n');
      return 0;
    }
    const file = buildTopicFactsFile(
      readFactsJudgments(args.judgments as string),
      bound,
      args.now ?? new Date().toISOString(),
      bound.networkId
    );
    if (args.recording !== undefined) {
      file.recording = readRecording(args.recording);
      if (!validateFacts(file)) {
        throw new Error('HALT: TOPIC_FACTS_INVALID: ' + ajv.errorsText(validateFacts.errors));
      }
    }
    writeJsonFile(join(args.outputDir, FACTS_FILENAME), file);
    stdout('wrote ' + join(args.outputDir, FACTS_FILENAME) + '\n');
    return 0;
  } catch (error) {
    if (!(error instanceof Error) || !error.message.startsWith('HALT: ')) throw error;
    stderr(error.message + '\n');
    return 1;
  }
}

if (import.meta.main) {
  process.exit(await main(
    Bun.argv.slice(2),
    (chunk) => process.stdout.write(chunk),
    (chunk) => process.stderr.write(chunk)
  ));
}
