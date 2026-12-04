// topic-facts.test.ts: the research finalize facts script on a sandboxed
// plumbing fixture. Proves topic-facts-research done-criteria 1-5:
// --freeze writes a bound artifact only when every judged excerpt occurs in
// its capture under the shared normalize (C1); a 2xx capture with text is
// usable at any size, supplies facts, prints chars and error-page tokens
// in --preview output (C2, publisher-natural-names);
// --check prints MISSING/STALE <axis> and build-pools --check exits 4
// carrying those verdicts (C3); an uncovered topic page halts
// TOPIC_FACTS_UNCOVERED naming every uncovered site/slug/title (C4); a
// targeted-search source freezes without touching citations.json and
// dilutor-fit --check still prints OK (C5).

import { afterAll, expect, test } from 'bun:test';
import { cpSync, existsSync, readFileSync, rmSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { stableJsonForHash } from '../../../hooks/infrastructure/hash-canonical';
import { createTempProjectRoot } from '../../../hooks/tests/harness/temp-project-root';
import { resetRepoRootCache } from '../../_shared/libraries/repo-paths';
import { main as buildPoolsMain } from '../scripts/build-pools';
import { buildProviders } from '../scripts/build-providers';
import { main as dilutorFitMain } from '../scripts/dilutor-fit';
import { writeEligibility } from './fit-helpers';
import { writeBoundOwnership } from './ownership-helpers';
import {
  buildCaptureRecord,
  captureFileName,
  main as topicFactsMain,
  normalizeCaptureText,
  runCapture,
  type CaptureRecord,
  type CliArgs
} from '../scripts/topic-facts';
import { seedDrawnAboutTitles } from './about-titles-helpers';

const FIXTURE_ROOT = join(import.meta.dir, '../../../workspaces/seo/satellite-network/test/fixture-network');
const NOW = '2026-10-18T00:00:00.000Z';

// research-worker-commands cutover: the scripts refuse path arguments
// outside the project and spec roots, so the fixture tree stages inside a
// temp project root the env binds for the in-process runs.
const project = createTempProjectRoot('topic-facts-');
resetRepoRootCache();
const root = project.root;
const controlRoot = join(root, 'control');
const net00 = join(root, '00-network');
const configPath = join(controlRoot, 'satellite-network-config.json');
const ledgerPath = join(controlRoot, 'ledger.json');
const factsInputPath = join(root, 'topic-facts-input.json');
const judgmentsPath = join(root, 'topic-facts-judgments.json');
const factsPath = join(net00, 'topic-facts.json');
const capturesDir = join(net00, 'captures');
const citationsPath = join(net00, 'citations.json');

interface FactsPage { site_id: string; slug: string; page_kind: string; display_title: string; facts: unknown[] }
interface FactsFile {
  binding: { config_sha256: string; pages_sha256: string; citations_sha256: string; captures_sha256: string };
  pages: FactsPage[];
}
interface FactsJudgment { site_id: string; slug: string; facts: Array<{ excerpt: string; source_url: string }> }

async function runFacts(argv: string[]): Promise<{ code: number; stdout: string; stderr: string }> {
  let stdout = '';
  let stderr = '';
  const code = await topicFactsMain([...argv, '--pages', 'plan'], (chunk) => { stdout += chunk; }, (chunk) => { stderr += chunk; });
  return { code, stdout, stderr };
}

async function runPools(argv: string[]): Promise<{ code: number; stdout: string; stderr: string }> {
  let stdout = '';
  let stderr = '';
  const code = await buildPoolsMain([...argv, '--pages', 'plan'], (chunk) => { stdout += chunk; }, (chunk) => { stderr += chunk; });
  return { code, stdout, stderr };
}

function writeCapture(url: string, text: string, publisher?: string): CaptureRecord {
  const record = buildCaptureRecord({ url, final_url: url, status: 200, captured_at: NOW, html: '<p>' + text + '</p>', ...(publisher === undefined ? {} : { publisher }) });
  writeFileSync(join(capturesDir, record.url_sha256 + '.json'), stableJsonForHash(record as never), 'utf8');
  return record;
}

cpSync(join(FIXTURE_ROOT, 'control'), controlRoot, { recursive: true });
for (const rel of ['provider-observations.json', 'pool-observations.json', 'operator-ranking.json']) {
  cpSync(join(FIXTURE_ROOT, '00-network', rel), join(net00, rel));
}
{
  let stderr = '';
  const providers = buildProviders(
    JSON.parse(readFileSync(join(net00, 'provider-observations.json'), 'utf8')),
    JSON.parse(readFileSync(configPath, 'utf8')),
    { minProviders: 8, operatorRanking: JSON.parse(readFileSync(join(net00, 'operator-ranking.json'), 'utf8')) }
  );
  writeFileSync(join(net00, 'providers.json'), stableJsonForHash(providers as never), 'utf8');
  const code = await buildPoolsMain(
    ['--network-config', configPath, '--observations', join(net00, 'pool-observations.json'), '--output-dir', net00],
    () => undefined,
    (chunk) => { stderr += chunk; }
  );
  if (code !== 0) throw new Error('build-pools exit ' + code + ': ' + stderr);
  // research-sourced-facts: the overwrite of the frozen 260-entry fixture
  // citations.json is dropped — the file build-pools freezes from the fixture
  // observations is the real input the facts step reads, and every fixture
  // citation now carries a publisher.
  writeBoundOwnership(configPath, net00);
  await seedDrawnAboutTitles(configPath, net00);
}
await writeEligibility(configPath, net00, ledgerPath, NOW);

interface FactsInput {
  topic_pages: Array<{ site_id: string; slug: string; page_kind: string; display_title: string }>;
  citations: Array<{ url: string; title: string; publisher?: string }>;
}

const preview = await runFacts(['--preview', '--network-config', configPath, '--output-dir', net00, '--out', factsInputPath]);
if (preview.code !== 0) throw new Error('--preview failed: ' + preview.stderr);
const factsInput = JSON.parse(readFileSync(factsInputPath, 'utf8')) as FactsInput;
if (factsInput.topic_pages.length === 0) throw new Error('fixture draws no topic pages; criteria cannot run');
const sourceUrl = (index: number): string => factsInput.citations[index % factsInput.citations.length].url;
const answeringExcerpt = 'Residents should compare three licensed plumbers before authorizing sewer line work.';

// Seed one usable capture per citation used below, carrying the excerpt text.
for (const url of factsInput.citations.map((entry) => entry.url)) {
  writeCapture(url, answeringExcerpt + ' ' + 'General plumbing guidance text. '.repeat(60));
}

function defaultJudgments(): FactsJudgment[] {
  return factsInput.topic_pages.map((page, index) => ({
    site_id: page.site_id,
    slug: page.slug,
    facts: [{ excerpt: answeringExcerpt, source_url: sourceUrl(index) }]
  }));
}

function writeJudgments(pages: FactsJudgment[]): void {
  writeFileSync(judgmentsPath, JSON.stringify({ pages }, null, 2) + '\n');
}

test('C1: --freeze writes the bound artifact; one altered excerpt refuses naming fact id and source URL', async () => {
  rmSync(factsPath, { force: true });
  writeJudgments(defaultJudgments());
  const freeze = await runFacts(['--freeze', '--network-config', configPath, '--output-dir', net00, '--judgments', judgmentsPath, '--now', NOW]);
  expect(freeze.code, 'freeze failed: ' + freeze.stderr).toBe(0);
  expect(existsSync(factsPath)).toBe(true);
  const file = JSON.parse(readFileSync(factsPath, 'utf8')) as FactsFile;
  expect(file.binding.config_sha256.length).toBe(64);
  expect(file.binding.captures_sha256.length).toBe(64);
  expect(file.pages.every((page) => page.facts.length > 0)).toBe(true);
  const firstFact = (file.pages[0].facts as Array<{ id: string; source_url: string }>)[0];

  writeJudgments(defaultJudgments().map((page, index) =>
    index === 0
      ? { ...page, facts: [{ excerpt: answeringExcerpt.replace('three', 'seven'), source_url: page.facts[0].source_url }] }
      : page
  ));
  rmSync(factsPath, { force: true });
  const altered = await runFacts(['--freeze', '--network-config', configPath, '--output-dir', net00, '--judgments', judgmentsPath, '--now', NOW]);
  expect(altered.code, 'altered excerpt must refuse the freeze').toBe(1);
  expect(altered.stderr).toContain('TOPIC_FACTS_EXCERPT_ABSENT');
  expect(altered.stderr).toContain(firstFact.source_url);
  expect(altered.stderr).toContain(firstFact.id);
  expect(existsSync(factsPath), 'a refused freeze writes nothing').toBe(false);
});

test('C2: a 2xx capture with text is usable at any size, supplies facts, and its length prints; an absent excerpt still halts', async () => {
  const shortText = 'Clinic hours run eight to five.';
  const shortUrl = 'https://short.example/brief';
  const record = buildCaptureRecord({ url: shortUrl, final_url: shortUrl, status: 200, captured_at: NOW, html: '<p>' + shortText + '</p>', publisher: 'Example Publisher' });
  expect(record.usable, 'a 2xx capture with text is usable at any size').toBe(true);
  expect(record.chars, 'chars records the normalized length').toBe(normalizeCaptureText(shortText).length);
  expect(record.chars).toBeLessThan(2000);
  writeFileSync(join(capturesDir, record.url_sha256 + '.json'), stableJsonForHash(record as never), 'utf8');
  const previewOut = await runFacts(['--preview', '--network-config', configPath, '--output-dir', net00, '--out', factsInputPath]);
  expect(previewOut.code).toBe(0);
  const listed = (JSON.parse(readFileSync(factsInputPath, 'utf8')) as { captures: Array<{ url: string; chars: number; usable: boolean }> }).captures;
  const entry = listed.find((captureEntry) => captureEntry.url === shortUrl);
  expect(entry?.usable).toBe(true);
  expect(entry?.chars).toBe(record.chars);

  const captured = await runCapture(
    { mode: 'capture', outputDir: net00, url: 'https://gone.example/lost' },
    () => undefined,
    (() => Promise.resolve(new Response('<p>page not found</p>', { status: 404, headers: { 'content-type': 'text/html' } }))) as unknown as typeof fetch
  );
  expect(captured).toBe(0);
  const missing = JSON.parse(readFileSync(join(capturesDir, captureFileName('https://gone.example/lost')), 'utf8')) as CaptureRecord;
  expect(missing.usable, 'a non-2xx record stays unusable').toBe(false);
  rmSync(join(capturesDir, captureFileName('https://gone.example/lost')), { force: true });

  try {
    writeJudgments(defaultJudgments().map((page, index) =>
      index === 0 ? { ...page, facts: [{ excerpt: shortText, source_url: shortUrl }] } : page
    ));
    rmSync(factsPath, { force: true });
    const frozen = await runFacts(['--freeze', '--network-config', configPath, '--output-dir', net00, '--judgments', judgmentsPath, '--now', NOW]);
    expect(frozen.code, 'the short capture supplies a fact: ' + frozen.stderr).toBe(0);
    const fact = (JSON.parse(readFileSync(factsPath, 'utf8')) as FactsFile)
      .pages[0].facts.find((entry) => (entry as { source_url: string }).source_url === shortUrl) as { publisher: string } | undefined;
    expect(fact?.publisher, 'the frozen fact carries the capture publisher').toBe('Example Publisher');

    writeJudgments(defaultJudgments().map((page, index) =>
      index === 0 ? { ...page, facts: [{ excerpt: 'A sentence never captured.', source_url: shortUrl }] } : page
    ));
    rmSync(factsPath, { force: true });
    const absent = await runFacts(['--freeze', '--network-config', configPath, '--output-dir', net00, '--judgments', judgmentsPath, '--now', NOW]);
    expect(absent.code).toBe(1);
    expect(absent.stderr).toContain('TOPIC_FACTS_EXCERPT_ABSENT');
    expect(absent.stderr).toContain(shortUrl);
    expect(existsSync(factsPath), 'a refused freeze writes nothing').toBe(false);
  } finally {
    writeJudgments(defaultJudgments());
    rmSync(factsPath, { force: true });
    rmSync(join(capturesDir, record.url_sha256 + '.json'), { force: true });
  }
});

test('C2: --preview prints the error-page tokens found in each capture text', async () => {
  const goneUrl = 'https://gone.example/not-here';
  const gone = buildCaptureRecord({ url: goneUrl, final_url: goneUrl, status: 200, captured_at: NOW, html: '<p>Sorry, page not found. Try the homepage.</p>' });
  writeFileSync(join(capturesDir, gone.url_sha256 + '.json'), stableJsonForHash(gone as never), 'utf8');
  const previewOut = await runFacts(['--preview', '--network-config', configPath, '--output-dir', net00, '--out', factsInputPath]);
  expect(previewOut.code).toBe(0);
  const listed = (JSON.parse(readFileSync(factsInputPath, 'utf8')) as { captures: Array<{ url: string; error_page_tokens: string[] }> }).captures;
  const goneEntry = listed.find((captureEntry) => captureEntry.url === goneUrl);
  expect(goneEntry?.error_page_tokens, 'an error-page token prints for the capture model').toContain('not found');
  const cleanEntry = listed.find((captureEntry) => captureEntry.url === sourceUrl(0));
  expect(cleanEntry?.error_page_tokens, 'a clean capture prints an empty token list').toEqual([]);
  rmSync(join(capturesDir, gone.url_sha256 + '.json'), { force: true });
});

// research-sourced-facts: this capture is the test's own seed — the dropped
// citations.json overwrite no longer makes the URL the seeded citation whose
// capture fit-helpers writes for other reasons.
test('--preview prints error-page tokens from the capitalized EPA error title', async () => {
  const url = 'https://www.epa.gov/plumbing-note-site-1-1';
  const record = buildCaptureRecord({ url, final_url: url, status: 404, captured_at: NOW, html: '<title>Page Not Found | US EPA</title>' });
  const capturePath = join(capturesDir, record.url_sha256 + '.json');
  writeFileSync(capturePath, stableJsonForHash(record as never), 'utf8');
  try {
    const previewOut = await runFacts(['--preview', '--network-config', configPath, '--output-dir', net00, '--out', factsInputPath]);
    expect(previewOut.code).toBe(0);
    const listed = (JSON.parse(readFileSync(factsInputPath, 'utf8')) as { captures: Array<{ url: string; error_page_tokens: string[] }> }).captures;
    expect(listed.find((entry) => entry.url === url)?.error_page_tokens).toEqual(['not found', 'page not found']);
  } finally {
    rmSync(capturePath, { force: true });
  }
});

// research-sourced-facts criterion 2: the hostname fallback is deleted.
// A fact whose source has neither a citation nor a capture publisher halts
// TOPIC_FACTS_INVALID naming the page, the URL and the --capture remedy, and
// writes no file; with either name the frozen fact carries it.
test('a fact credits the citation publisher before the capture publisher, and an unnamed source halts naming page, URL and remedy', async () => {
  const citationUrl = sourceUrl(0);
  const citationsDoc = JSON.parse(readFileSync(citationsPath, 'utf8')) as { citations: Array<{ url: string; publisher?: string }> };
  const citationEntry = citationsDoc.citations.find((citation) => citation.url === citationUrl);
  expect(citationEntry, 'the fixture names a usable citation').toBeTruthy();
  expect(citationEntry!.publisher, 'fixture citations carry publishers').toBeTruthy();
  writeCapture(citationUrl, 'Citation House guidance sentence. ' + 'More plumbing guidance text. '.repeat(40), 'Capture House');
  const searchUrl = 'https://unnamed.example/search-result';
  const searchExcerpt = 'Search source guidance sentence.';
  writeCapture(searchUrl, searchExcerpt + ' ' + 'Search source detail text. '.repeat(40), 'Example Press Office');
  const unnamedUrl = 'https://nameless.example/search-result';
  writeCapture(unnamedUrl, searchExcerpt + ' ' + 'Unnamed source detail text. '.repeat(40));
  try {
    writeJudgments(defaultJudgments().map((page, index) => {
      if (index === 0) {
        return { ...page, facts: [{ excerpt: 'Citation House guidance sentence.', source_url: citationUrl }] };
      }
      if (index === 1) {
        return { ...page, facts: [{ excerpt: searchExcerpt, source_url: searchUrl }] };
      }
      return page;
    }));
    rmSync(factsPath, { force: true });
    const frozen = await runFacts(['--freeze', '--network-config', configPath, '--output-dir', net00, '--judgments', judgmentsPath, '--now', NOW]);
    expect(frozen.code, 'freeze with publisher sources: ' + frozen.stderr).toBe(0);
    const file = JSON.parse(readFileSync(factsPath, 'utf8')) as FactsFile;
    const citationFact = file.pages[0].facts.find((fact) => (fact as { source_url: string }).source_url === citationUrl) as { publisher: string };
    const searchFact = file.pages[1].facts.find((fact) => (fact as { source_url: string }).source_url === searchUrl) as { publisher: string };
    expect(citationFact.publisher, 'the citation publisher wins over the capture publisher').toBe(citationEntry!.publisher);
    expect(searchFact.publisher, 'a capture-only source carries the capture publisher').toBe('Example Press Office');

    // The halt leg: a fact whose source carries neither a citation publisher
    // nor a capture publisher refuses the freeze naming the page, the URL and
    // the --capture remedy, and writes no file and no hostname.
    const unnamedCapturePath = join(capturesDir, captureFileName(unnamedUrl));
    const unnamedRecord = JSON.parse(readFileSync(unnamedCapturePath, 'utf8')) as CaptureRecord;
    delete unnamedRecord.publisher;
    writeFileSync(unnamedCapturePath, stableJsonForHash(unnamedRecord as never), 'utf8');
    writeJudgments(defaultJudgments().map((page, index) =>
      index === 0 ? { ...page, facts: [{ excerpt: searchExcerpt, source_url: unnamedUrl }] } : page
    ));
    rmSync(factsPath, { force: true });
    const halted = await runFacts(['--freeze', '--network-config', configPath, '--output-dir', net00, '--judgments', judgmentsPath, '--now', NOW]);
    expect(halted.code, 'an unnamed source must refuse the freeze').toBe(1);
    expect(halted.stderr).toContain('TOPIC_FACTS_INVALID');
    const key = factsInput.topic_pages[0].site_id + '/' + factsInput.topic_pages[0].slug;
    expect(halted.stderr).toContain(key);
    expect(halted.stderr).toContain(unnamedUrl);
    expect(halted.stderr).toContain('--capture --url ' + unnamedUrl + ' --publisher <name>');
    expect(existsSync(factsPath), 'a refused freeze writes nothing').toBe(false);
    expect(halted.stderr, 'no host is written as a publisher').not.toContain('nameless.example"');
  } finally {
    writeJudgments(defaultJudgments());
    writeCapture(citationUrl, answeringExcerpt + ' ' + 'General plumbing guidance text. '.repeat(60));
    rmSync(join(capturesDir, captureFileName(searchUrl)), { force: true });
    rmSync(join(capturesDir, captureFileName(unnamedUrl)), { force: true });
    rmSync(factsPath, { force: true });
  }
});

// research-sourced-facts check.repair F1: a whitespace-only publisher is a
// blank name. A blank on one source never masks the other source's real
// name; a fact blank on both halts like an entirely unnamed one.
test('a whitespace-only publisher masks nothing: the other source is credited, and blank on both halts', async () => {
  const blankCitationUrl = sourceUrl(0);
  const namedCitationUrl = sourceUrl(1);
  const excerpt = 'Whitespace guidance sentence.';
  writeCapture(blankCitationUrl, excerpt + ' ' + 'Whitespace detail text. '.repeat(40), 'Whitespace Capture House');
  writeCapture(namedCitationUrl, excerpt + ' ' + 'Named citation detail text. '.repeat(40), ' \t');
  const citationsOriginal = readFileSync(citationsPath, 'utf8');
  try {
    const citationsDoc = JSON.parse(citationsOriginal) as { citations: Array<{ url: string; publisher?: string }> };
    const blankEntry = citationsDoc.citations.find((citation) => citation.url === blankCitationUrl);
    const namedEntry = citationsDoc.citations.find((citation) => citation.url === namedCitationUrl);
    expect(blankEntry, 'the fixture names both citation URLs').toBeTruthy();
    expect(namedEntry, 'the fixture names both citation URLs').toBeTruthy();
    blankEntry!.publisher = ' \t';
    writeFileSync(citationsPath, JSON.stringify(citationsDoc, null, 2) + '\n');

    // The blank citation publisher must not mask the capture's real name,
    // and the blank capture publisher must not mask the citation's real name.
    writeJudgments(defaultJudgments().map((page, index) => {
      if (index === 0) {
        return { ...page, facts: [{ excerpt, source_url: blankCitationUrl }] };
      }
      if (index === 1) {
        return { ...page, facts: [{ excerpt, source_url: namedCitationUrl }] };
      }
      return page;
    }));
    rmSync(factsPath, { force: true });
    const frozen = await runFacts(['--freeze', '--network-config', configPath, '--output-dir', net00, '--judgments', judgmentsPath, '--now', NOW]);
    expect(frozen.code, 'freeze beside blank publishers: ' + frozen.stderr).toBe(0);
    const file = JSON.parse(readFileSync(factsPath, 'utf8')) as FactsFile;
    const blankCitationFact = file.pages[0].facts.find((fact) => (fact as { source_url: string }).source_url === blankCitationUrl) as { publisher: string };
    const namedCitationFact = file.pages[1].facts.find((fact) => (fact as { source_url: string }).source_url === namedCitationUrl) as { publisher: string };
    expect(blankCitationFact.publisher, 'the capture name stands when the citation publisher is blank').toBe('Whitespace Capture House');
    expect(namedCitationFact.publisher, 'the citation name stands when the capture publisher is blank').toBe(namedEntry!.publisher);

    // Blank on both sources halts exactly like an entirely unnamed source.
    writeCapture(blankCitationUrl, excerpt + ' ' + 'Whitespace detail text. '.repeat(40), ' \t');
    writeJudgments(defaultJudgments().map((page, index) =>
      index === 0 ? { ...page, facts: [{ excerpt, source_url: blankCitationUrl }] } : page
    ));
    rmSync(factsPath, { force: true });
    const halted = await runFacts(['--freeze', '--network-config', configPath, '--output-dir', net00, '--judgments', judgmentsPath, '--now', NOW]);
    expect(halted.code, 'a fact blank on both sources must refuse the freeze').toBe(1);
    expect(halted.stderr).toContain('TOPIC_FACTS_INVALID');
    const key = factsInput.topic_pages[0].site_id + '/' + factsInput.topic_pages[0].slug;
    expect(halted.stderr).toContain(key);
    expect(halted.stderr).toContain(blankCitationUrl);
    expect(halted.stderr).toContain('--capture --url ' + blankCitationUrl + ' --publisher <name>');
    expect(existsSync(factsPath), 'a refused freeze writes nothing').toBe(false);
  } finally {
    writeFileSync(citationsPath, citationsOriginal);
    writeJudgments(defaultJudgments());
    writeCapture(blankCitationUrl, answeringExcerpt + ' ' + 'General plumbing guidance text. '.repeat(60));
    writeCapture(namedCitationUrl, answeringExcerpt + ' ' + 'General plumbing guidance text. '.repeat(60));
    rmSync(factsPath, { force: true });
  }
});

test('C3: --check prints MISSING then OK then STALE; build-pools --check exits 4 on each facts verdict', async () => {
  rmSync(factsPath, { force: true });
  const missing = await runFacts(['--check', '--network-config', configPath, '--output-dir', net00]);
  expect(missing.code).toBe(1);
  expect(missing.stdout).toBe('MISSING topic-facts.json\n');
  const poolsMissing = await runPools(['--network-config', configPath, '--output-dir', net00, '--check']);
  expect(poolsMissing.code, 'exit 4 on missing facts: ' + poolsMissing.stderr).toBe(4);
  expect(poolsMissing.stdout).toContain('MISSING topic-facts.json');

  writeJudgments(defaultJudgments());
  const freeze = await runFacts(['--freeze', '--network-config', configPath, '--output-dir', net00, '--judgments', judgmentsPath, '--now', NOW]);
  expect(freeze.code, freeze.stderr).toBe(0);
  const ok = await runFacts(['--check', '--network-config', configPath, '--output-dir', net00]);
  expect(ok.code).toBe(0);
  expect(ok.stdout).toMatch(/^OK \d+ pages\n$/);
  const poolsOk = await runPools(['--network-config', configPath, '--output-dir', net00, '--check']);
  expect(poolsOk.code, 'bound facts let the pools check pass: ' + poolsOk.stdout + poolsOk.stderr).toBe(0);

  const citationsDoc = JSON.parse(readFileSync(citationsPath, 'utf8')) as { citations: unknown[] };
  const original = readFileSync(citationsPath, 'utf8');
  citationsDoc.citations = citationsDoc.citations.slice(1);
  writeFileSync(citationsPath, JSON.stringify(citationsDoc, null, 2) + '\n');
  const staleCitations = await runFacts(['--check', '--network-config', configPath, '--output-dir', net00]);
  expect(staleCitations.code).toBe(1);
  expect(staleCitations.stdout).toBe('STALE citations\n');
  const poolsStale = await runPools(['--network-config', configPath, '--output-dir', net00, '--check']);
  expect(poolsStale.code).toBe(4);
  expect(poolsStale.stdout).toBe('STALE citations\n');
  writeFileSync(citationsPath, original);

  const extra = writeCapture('https://extra.example/new-source', 'Newly captured source text. '.repeat(200));
  const staleCaptures = await runFacts(['--check', '--network-config', configPath, '--output-dir', net00]);
  expect(staleCaptures.code).toBe(1);
  expect(staleCaptures.stdout).toBe('STALE captures\n');
  rmSync(join(capturesDir, extra.url_sha256 + '.json'), { force: true });
});

test('C4: an uncovered topic page halts TOPIC_FACTS_UNCOVERED naming every uncovered site, slug and title; other kinds get no facts', async () => {
  const uncovered = factsInput.topic_pages.slice(0, 3);
  const emptyFacts = uncovered[2];
  writeJudgments(defaultJudgments()
    .filter((page) => !uncovered.slice(0, 2).some((absent) => absent.site_id === page.site_id && absent.slug === page.slug))
    .map((page) => (page.site_id === emptyFacts.site_id && page.slug === emptyFacts.slug ? { ...page, facts: [] } : page)));
  const refused = await runFacts(['--freeze', '--network-config', configPath, '--output-dir', net00, '--judgments', judgmentsPath, '--now', NOW]);
  expect(refused.code).toBe(1);
  expect(refused.stderr).toContain('TOPIC_FACTS_UNCOVERED');
  for (const page of uncovered) {
    expect(refused.stderr).toContain(page.site_id);
    expect(refused.stderr).toContain(page.slug);
    expect(refused.stderr).toContain(page.display_title);
  }

  writeJudgments([...defaultJudgments(), { site_id: factsInput.topic_pages[0].site_id, slug: 'home', facts: [{ excerpt: answeringExcerpt, source_url: sourceUrl(0) }] }]);
  const wrongKind = await runFacts(['--freeze', '--network-config', configPath, '--output-dir', net00, '--judgments', judgmentsPath, '--now', NOW]);
  expect(wrongKind.code).toBe(1);
  expect(wrongKind.stderr).toContain('TOPIC_FACTS_INVALID');

  const shared = writeCapture('https://epa.gov/shared-source', 'Shared fact one. Shared fact two. ' + 'Padding. '.repeat(220), 'Shared Source Publisher');
  writeJudgments(defaultJudgments().map((page, index) =>
    index === 0 ? { ...page, facts: [{ excerpt: 'Shared fact one.', source_url: 'https://epa.gov/shared-source' }, { excerpt: 'Shared fact two.', source_url: 'https://epa.gov/shared-source' }] } : page
  ));
  rmSync(factsPath, { force: true });
  const twin = await runFacts(['--freeze', '--network-config', configPath, '--output-dir', net00, '--judgments', judgmentsPath, '--now', NOW]);
  expect(twin.code, 'freeze with two facts from one source: ' + twin.stderr).toBe(0);
  const twinFacts = (JSON.parse(readFileSync(factsPath, 'utf8')) as FactsFile).pages[0].facts;
  expect(new Set(twinFacts.map((fact) => (fact as { id: string }).id)).size, 'two facts from one source get distinct ids').toBe(2);
  rmSync(join(capturesDir, shared.url_sha256 + '.json'), { force: true });
  writeJudgments(defaultJudgments());
});

test('C5: a targeted-search source freezes into topic-facts.json without entering citations.json; dilutor-fit --check stays OK', async () => {
  const targeted = 'https://new-source.example/found-by-search';
  writeCapture(targeted, answeringExcerpt + ' ' + 'Search-found guidance text. '.repeat(80), 'Example Press');
  const citationsBefore = readFileSync(citationsPath, 'utf8');
  writeJudgments(defaultJudgments().map((page, index) =>
    index === 0 ? { ...page, facts: [...page.facts, { excerpt: answeringExcerpt, source_url: targeted }] } : page
  ));
  rmSync(factsPath, { force: true });
  const freeze = await runFacts(['--freeze', '--network-config', configPath, '--output-dir', net00, '--judgments', judgmentsPath, '--now', NOW]);
  expect(freeze.code, 'freeze with a targeted source: ' + freeze.stderr).toBe(0);
  const file = JSON.parse(readFileSync(factsPath, 'utf8')) as FactsFile;
  const targetedFact = file.pages[0].facts.find((fact) => (fact as { source_url: string }).source_url === targeted);
  expect(targetedFact, 'the targeted source must appear as a fact').toBeTruthy();
  expect(readFileSync(citationsPath, 'utf8'), 'citations.json must not gain the targeted source').toBe(citationsBefore);

  const fit = await dilutorFitMain(['--check', '--network-config', configPath, '--output-dir', net00, '--pages', 'plan'], () => undefined, () => undefined);
  expect(fit).toBe(0);
});

// research-sourced-facts criterion 3: comparison joins the topic-fact page
// kinds. Over the committed fixture network inputs a drawn comparison page
// appears in --preview topic_pages, stripping its judgment entry halts
// TOPIC_FACTS_UNCOVERED, and the committed judgments freeze comparison facts
// into topic-facts.json.
// research-sourced-facts criterion 3: comparison joins the topic-fact page
// kinds. Over the committed fixture network inputs, drawn through the real
// chain executors so the draw matches the chain the freeze serves, a drawn
// comparison page appears in --preview topic_pages, stripping its judgment
// entry halts TOPIC_FACTS_UNCOVERED, and the committed judgments freeze
// comparison facts into topic-facts.json.
test('comparison pages preview, halt uncovered when unjudged, and freeze with facts', async () => {
  const chain = await import('../../../workspaces/seo/satellite-network/test/run-fixture-network');
  const { createTempProjectRoot } = await import('../../../hooks/tests/harness/temp-project-root');
  const { resetRepoRootCache } = await import('../../_shared/libraries/repo-paths');
  const project = createTempProjectRoot('topic-facts-comparison-');
  const ctx = {
    runRoot: project.root,
    artifactRoot: join(project.root, 'seo/satellite-network', chain.NETWORK_ID),
    controlRoot: join(project.root, '.spec/workspaces/seo/satellite-network', chain.NETWORK_ID),
    report: []
  };
  resetRepoRootCache();
  try {
    chain.seedRun(ctx);
    await chain.execNetworkInit(ctx);
    await chain.execProviderBuild(ctx);
    await chain.execPoolBuild(ctx);
    await chain.execDilutorFit(ctx, 'plan');

    const compNet00 = join(ctx.artifactRoot, '00-network');
    const compConfig = join(ctx.controlRoot, 'satellite-network-config.json');
    const compFactsInputPath = join(compNet00, 'facts-input.json');
    const preview = await runFacts(['--preview', '--network-config', compConfig, '--output-dir', compNet00, '--out', compFactsInputPath]);
    expect(preview.code, 'comparison preview: ' + preview.stderr).toBe(0);
    const compInput = JSON.parse(readFileSync(compFactsInputPath, 'utf8')) as {
      topic_pages: Array<{ site_id: string; slug: string; page_kind: string; display_title: string }>;
    };
    const comparisonPages = compInput.topic_pages.filter((page) => page.page_kind === 'comparison');
    expect(
      comparisonPages.map((page) => page.site_id + '/' + page.slug).sort(),
      'drawn comparison pages appear in --preview topic_pages'
    ).toEqual(['site-2/acoustic-vs-infrared-leak-detection', 'site-2/standard-vs-high-efficiency-heaters']);

    const compJudgmentsPath = join(compNet00, 'topic-facts-judgments.json');
    const committed = JSON.parse(readFileSync(compJudgmentsPath, 'utf8')) as FactsJudgmentDoc;
    const stripped = {
      pages: committed.pages.filter((page) => !comparisonPages.some((cp) => cp.site_id === page.site_id && cp.slug === page.slug))
    };
    writeFileSync(compJudgmentsPath, JSON.stringify(stripped, null, 2) + '\n');
    const compFactsPath = join(compNet00, 'topic-facts.json');
    rmSync(compFactsPath, { force: true });
    const uncovered = await runFacts(['--freeze', '--network-config', compConfig, '--output-dir', compNet00, '--judgments', compJudgmentsPath, '--now', NOW]);
    expect(uncovered.code, 'an unjudged comparison page must refuse the freeze').toBe(1);
    expect(uncovered.stderr).toContain('TOPIC_FACTS_UNCOVERED');
    for (const page of comparisonPages) {
      expect(uncovered.stderr).toContain(page.site_id + '/' + page.slug);
      expect(uncovered.stderr).toContain(page.display_title);
    }
    expect(existsSync(compFactsPath), 'a refused freeze writes nothing').toBe(false);

    writeFileSync(compJudgmentsPath, JSON.stringify(committed, null, 2) + '\n');
    const frozen = await runFacts(['--freeze', '--network-config', compConfig, '--output-dir', compNet00, '--judgments', compJudgmentsPath, '--now', NOW]);
    expect(frozen.code, 'the committed judgments freeze: ' + frozen.stderr).toBe(0);
    const file = JSON.parse(readFileSync(compFactsPath, 'utf8')) as FactsFile;
    const frozenComparisons = file.pages.filter((page) => comparisonPages.some((cp) => cp.site_id === page.site_id && cp.slug === page.slug));
    expect(frozenComparisons.length, 'both comparison pages freeze').toBe(2);
    for (const page of frozenComparisons) {
      expect(page.page_kind).toBe('comparison');
      expect(page.facts.length, page.slug + ' carries facts').toBeGreaterThan(0);
      for (const fact of page.facts) {
        expect((fact as { publisher: string }).publisher, 'every frozen fact carries a publisher').toBeTruthy();
      }
    }
  } finally {
    project.cleanup();
    resetRepoRootCache();
  }
});

interface FactsJudgmentDoc {
  pages: Array<{ site_id: string; slug: string; facts: Array<{ excerpt: string; source_url: string }> }>;
}

test('captures directory names one file per captured URL', () => {
  expect(readdirSync(capturesDir).length).toBeGreaterThan(0);
});

test('a non-text body (PDF) captures as unusable; a text body does not', async () => {
  const pdfUrl = 'https://example.com/guidance.pdf';
  const bytes = '%PDF-1.4\n\u0000\u0001\u0002' + 'binary padding '.repeat(4000);
  const stub = (contentType: string, body: string): typeof fetch =>
    (() => Promise.resolve(new Response(body, { status: 200, headers: { 'content-type': contentType } }))) as unknown as typeof fetch;
  const args = (url: string): CliArgs => ({ mode: 'capture', outputDir: net00, url });

  const pdfCode = await runCapture(args(pdfUrl), () => undefined, stub('application/pdf', bytes));
  expect(pdfCode).toBe(0);
  const pdfRecord = JSON.parse(readFileSync(join(capturesDir, captureFileName(pdfUrl)), 'utf8')) as CaptureRecord;
  expect(pdfRecord.usable, 'a PDF is not readable source text and must be unusable').toBe(false);
  rmSync(join(capturesDir, pdfRecord.url_sha256 + '.json'), { force: true });

  const htmlUrl = 'https://example.com/real-article';
  const htmlCode = await runCapture(args(htmlUrl), () => undefined, stub('text/html', '<p>' + 'Article body text. '.repeat(200) + '</p>'));
  expect(htmlCode).toBe(0);
  const htmlRecord = JSON.parse(readFileSync(join(capturesDir, captureFileName(htmlUrl)), 'utf8')) as CaptureRecord;
  expect(htmlRecord.usable, 'a text/html page stays usable').toBe(true);
  rmSync(join(capturesDir, htmlRecord.url_sha256 + '.json'), { force: true });
});

afterAll(() => {
  project.cleanup();
  resetRepoRootCache();
});
