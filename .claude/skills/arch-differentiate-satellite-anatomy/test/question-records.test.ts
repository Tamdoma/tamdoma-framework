import { describe, expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateSitemap, SitemapGenerationError } from '../scripts/generate-sitemap';
import { skillPoolPaths } from '../../../workspaces/seo/satellite-network/lib/pool-paths';
import type { PoolPaths, QuestionRecord } from '../../../workspaces/seo/satellite-network/lib/pool-paths';

const skillRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fixtureDir = path.join(skillRoot, 'test', 'fixtures');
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

function slugifyGroup(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50);
}

function mutatedQuestionsInput(name: string, mutate: (questions: QuestionRecord[]) => void): Parameters<typeof generateSitemap>[0] {
  const tempDir = path.join(skillRoot, '..', '..', '..', '.temp', 'arch-differentiate-satellite-anatomy', name);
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

  test('a group with no drawn cluster halts QUESTION_GROUP_CLUSTER_MISSING naming site and group', () => {
    const error = capturedSitemapError(() => generateSitemap(mutatedQuestionsInput('undrawn-group', (questions) => {
      for (const question of questions) question.group = 'Undrawn Group';
    })));
    expect(error.code).toBe('QUESTION_GROUP_CLUSTER_MISSING');
    expect(error.details.site_id).toBe('hvac-phoenix-az-persona-01');
    expect(error.details.group).toBe('Undrawn Group');
  });

  test('non-local_qa sitemap bytes are unchanged', () => {
    const baseInput = {
      niche: 'hvac',
      geography,
      seed: '0x01',
      persona_path: path.join(fixtureDir, 'personas', 'persona-01.json'),
      providers_path: path.join(fixtureDir, 'providers.json'),
      pool_paths: skillPoolPaths('hvac', geography)
    };
    for (const siteType of ['partner_business', 'review_or_comparison', 'info_or_blog'] as const) {
      const frozen = fs.readFileSync(path.join(fixtureDir, 'byte-freeze', siteType + '.sitemap.json'), 'utf8');
      expect(JSON.stringify(generateSitemap({ ...baseInput, site_type: siteType }), null, 2) + newline).toBe(frozen);
    }
  });
});
