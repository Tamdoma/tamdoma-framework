import { afterAll, describe, expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateSitemap, SitemapGenerationError } from '../scripts/generate-sitemap';
import { skillPoolPaths } from '../../../workspaces/seo/satellite-network/lib/pool-paths';
import type { PoolPaths, QuestionRecord } from '../../../workspaces/seo/satellite-network/lib/pool-paths';
import type { PageRecord } from '../../../workspaces/seo/satellite-network/lib/page-records';

const skillRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const scratchRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'question-records-'));
const fixtureDir = path.join(skillRoot, 'test', 'fixtures');

afterAll(() => {
  fs.rmSync(scratchRoot, { recursive: true, force: true });
});
const qaDir = path.join(fixtureDir, 'local-qa');
const geography = { city: 'Phoenix', region: 'AZ', country: 'US' };
const newline = String.fromCharCode(10);

function localQaPoolPaths(): PoolPaths {
  return {
    name_pool_dir: path.join(skillRoot, '..', 'arch-define-entity', 'data', 'name-pools'),
    slug_pool_dir: path.join(qaDir, 'slug-pools'),
    name_topics: { kind: 'archetype_pool' },
    qa_questions_path: path.join(qaDir, 'qa-questions.json'),
    qa_topics_path: path.join(qaDir, 'qa-topics.json'),
    neighborhoods_path: path.join(qaDir, 'neighborhoods.json'),
    qa_geo_scopes_path: path.join(qaDir, 'qa-geo-scopes.json'),
    page_records_path: path.join(qaDir, 'page-records.json')
  };
}

function localQaInput(): Parameters<typeof generateSitemap>[0] {
  return {
    site_type: 'local_qa',
    niche: 'hvac',
    geography,
    seed: '0x08',
    persona_path: path.join(fixtureDir, 'personas', 'persona-01.json'),
    providers_path: path.join(fixtureDir, 'providers.json'),
    pool_paths: localQaPoolPaths()
  };
}

function readJson<T>(filePath: string): T {
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
}

function capturedSitemapError(run: () => void): SitemapGenerationError {
  try {
    run();
  } catch (error) {
    if (error instanceof SitemapGenerationError) return error;
    throw error;
  }
  throw new Error('Expected SitemapGenerationError');
}

function mutatedRecordsInput(name: string, mutate: (records: PageRecord[]) => void): Parameters<typeof generateSitemap>[0] {
  const tempDir = path.join(scratchRoot, name);
  fs.rmSync(tempDir, { recursive: true, force: true });
  fs.mkdirSync(tempDir, { recursive: true });
  const file = readJson<{ _schema_version: string; records: PageRecord[] }>(path.join(skillRoot, 'data', 'page-records', 'hvac.json'));
  mutate(file.records);
  const recordsPath = path.join(tempDir, 'page-records.json');
  fs.writeFileSync(recordsPath, JSON.stringify(file, null, 2) + newline, 'utf8');
  return {
    site_type: 'info_or_blog',
    niche: 'hvac',
    geography,
    seed: '0x01',
    persona_path: path.join(fixtureDir, 'personas', 'persona-01.json'),
    providers_path: path.join(fixtureDir, 'providers.json'),
    pool_paths: { ...skillPoolPaths('hvac', geography), page_records_path: recordsPath }
  };
}

// Replicates the generator PRNG so a test can predict the section draw order
// without re-running the generator.
function testPrng(hexSeed: string): () => number {
  let state = Number.parseInt(hexSeed.slice(0, 8), 16);
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return ((state >>> 0) % 1_000_000) / 1_000_000;
  };
}

function testDraw<T>(random: () => number, pool: T[], count: number): T[] {
  const remaining = [...pool];
  return Array.from({ length: count }, () => {
    const index = Math.floor(random() * remaining.length);
    const [value] = remaining.splice(index, 1);
    return value;
  });
}

function slugifyGroup(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50);
}

function mutatedQuestionsInput(name: string, mutate: (questions: QuestionRecord[]) => void): Parameters<typeof generateSitemap>[0] {
  const tempDir = path.join(scratchRoot, name);
  fs.rmSync(tempDir, { recursive: true, force: true });
  fs.mkdirSync(tempDir, { recursive: true });
  const pool = readJson<{ _schema_version: string; questions: QuestionRecord[] }>(path.join(qaDir, 'qa-questions.json'));
  mutate(pool.questions);
  const questionsPath = path.join(tempDir, 'qa-questions.json');
  fs.writeFileSync(questionsPath, JSON.stringify(pool, null, 2) + newline, 'utf8');
  const input = localQaInput();
  return { ...input, pool_paths: { ...input.pool_paths, qa_questions_path: questionsPath } };
}

describe('question records', () => {
  test('question_detail pages take slug, question text, and parent cluster from one QuestionRecord', () => {
    const sitemap = generateSitemap(localQaInput());
    const records = readJson<{ questions: QuestionRecord[] }>(path.join(qaDir, 'qa-questions.json')).questions;
    const bySlug = new Map(records.map((record) => [record.slug, record]));
    const clusters = sitemap.pages.filter((page) => page.page_kind === 'topic_cluster');
    const questionPages = sitemap.pages.filter((page) => page.page_kind === 'question_detail');
    expect(questionPages.length).toBeGreaterThan(0);
    for (const page of questionPages) {
      const record = bySlug.get(page.slug);
      expect(record).toBeDefined();
      expect(page.question_text).toBe(record!.question);
      const parent = clusters.find((cluster) => cluster.url_path === page.parent_url_path);
      expect(parent).toBeDefined();
      expect(parent!.topic_slug).toBe(slugifyGroup(record!.group));
      expect(page.url_path).toBe(parent!.url_path + '/' + record!.slug);
    }
    const drawnPoolSlugs = new Set(readJson<{ slugs: string[] }>(path.join(qaDir, 'slug-pools', 'question_detail', 'default.json')).slugs);
    expect(questionPages.every((page) => !drawnPoolSlugs.has(page.slug))).toBe(true);
  });

  test('a record missing slug halts QUESTION_RECORD_FIELD_MISSING naming the record index', () => {
    const error = capturedSitemapError(() => generateSitemap(mutatedQuestionsInput('missing-slug', (questions) => {
      questions[7] = { ...questions[7], slug: '' };
    })));
    expect(error.code).toBe('QUESTION_RECORD_FIELD_MISSING');
    expect(error.details.record_index).toBe(7);
    expect(error.details.field).toBe('slug');
  });

  test('a record missing group halts QUESTION_RECORD_FIELD_MISSING naming the record index', () => {
    const error = capturedSitemapError(() => generateSitemap(mutatedQuestionsInput('missing-group', (questions) => {
      questions[3] = { ...questions[3], group: '' };
    })));
    expect(error.code).toBe('QUESTION_RECORD_FIELD_MISSING');
    expect(error.details.record_index).toBe(3);
    expect(error.details.field).toBe('group');
  });

  test('a group with no drawable cluster halts PAGE_RECORD_GROUP_CAPACITY naming site, kind, need and have', () => {
    const error = capturedSitemapError(() => generateSitemap(mutatedQuestionsInput('undrawn-group', (questions) => {
      for (const question of questions) question.group = 'Undrawn Group';
    })));
    expect(error.code).toBe('PAGE_RECORD_GROUP_CAPACITY');
    expect(error.details.site_id).toBe('hvac-phoenix-az-persona-01');
    expect(error.details.page_kind).toBe('question_detail');
    expect(error.details.need).toBeGreaterThan(0);
    expect(error.details.have).toBe(0);
  });

  test('joint selection finds a feasible hub set when the only matching group is drawn last', () => {
    const persona = readJson<{ persona_id: string }>(path.join(fixtureDir, 'personas', 'persona-01.json'));
    const digest = createHash('sha256').update(`${persona.persona_id}|hvac|Phoenix|AZ|0x01`).digest('hex');
    const random = testPrng(digest);
    random(); // home count draw
    const hubCount = 2 + Math.floor(random() * 3); // topic_hub count draw (2..4)
    random(); // article count draw
    random(); // about count draw
    const recordsFile = readJson<{ records: PageRecord[] }>(path.join(skillRoot, 'data', 'page-records', 'hvac.json'));
    const hubs = recordsFile.records.filter((record) => record.page_kind === 'topic_hub');
    const drawnOrder = testDraw(random, hubs, hubs.length);
    const pivotHub = drawnOrder[Math.min(hubCount, drawnOrder.length - 1)];
    if (hubCount < drawnOrder.length) {
      // Adversarial: the naive first-N draw misses the only group holding articles.
      expect(drawnOrder.slice(0, hubCount).some((hub) => hub.record_id === pivotHub.record_id)).toBe(false);
    }
    const input = mutatedRecordsInput('adversarial-joint', (records) => {
      for (const record of records) {
        if (record.page_kind === 'article') record.group = pivotHub.group;
      }
    });
    const sitemap = generateSitemap(input);
    const hubPages = sitemap.pages.filter((page) => page.page_kind === 'topic_hub');
    const articlePages = sitemap.pages.filter((page) => page.page_kind === 'article');
    expect(articlePages.length).toBeGreaterThan(0);
    for (const page of articlePages) {
      const parent = hubPages.find((hub) => hub.url_path === page.parent_url_path);
      expect(parent).toBeDefined();
      expect(parent!.group).toBe(page.group);
      expect(page.record_id).toBe(page.slug);
    }
    const excludedError = capturedSitemapError(() => generateSitemap({ ...input, excluded_record_ids: [pivotHub.record_id] }));
    expect(excludedError.code).toBe('PAGE_RECORD_GROUP_CAPACITY');
  });

  test('a drawn question in an undrawn group swaps for an undrawn covered record', () => {
    // Slice 36 keeps exactly enough covered records to meet the drawn
    // question_detail count (36): wider tails leave too few covered and the
    // draw halts PAGE_RECORD_GROUP_CAPACITY instead of exercising the swap.
    const sitemap = generateSitemap(mutatedQuestionsInput('uncovered-draw', (questions) => {
      for (const question of questions.slice(36)) question.group = 'Uncovered Group';
    }));
    const records = readJson<{ questions: QuestionRecord[] }>(path.join(qaDir, 'qa-questions.json')).questions;
    const bySlug = new Map(records.map((record) => [record.slug, record]));
    const clusters = sitemap.pages.filter((page) => page.page_kind === 'topic_cluster');
    const questionPages = sitemap.pages.filter((page) => page.page_kind === 'question_detail');
    expect(questionPages.length).toBeGreaterThan(0);
    for (const page of questionPages) {
      const record = bySlug.get(page.slug);
      expect(record).toBeDefined();
      expect(page.question_text).toBe(record!.question);
      const parent = clusters.find((cluster) => cluster.url_path === page.parent_url_path);
      expect(parent).toBeDefined();
      expect(parent!.topic_slug).toBe(slugifyGroup(record!.group));
    }
    expect(questionPages.some((page) => bySlug.get(page.slug)!.group === 'Uncovered Group')).toBe(false);
  });

  test('partner_business sitemap bytes are unchanged', () => {
    const input = {
      site_type: 'partner_business' as const,
      niche: 'hvac',
      geography,
      seed: '0x01',
      persona_path: path.join(fixtureDir, 'personas', 'persona-01.json'),
      providers_path: path.join(fixtureDir, 'providers.json'),
      pool_paths: skillPoolPaths('hvac', geography)
    };
    const frozen = fs.readFileSync(path.join(fixtureDir, 'byte-freeze', 'partner_business.sitemap.json'), 'utf8');
    expect(JSON.stringify(generateSitemap(input), null, 2) + newline).toBe(frozen);
  });
});
