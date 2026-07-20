import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { generateSitemap, readProductionJaccardThreshold, SitemapGenerationError, validateSitemap } from '../scripts/generate-sitemap';

interface SitemapLike {
  _schema_version: '0.1.0';
  site_id: string;
  site_type: 'partner_business' | 'review_or_comparison' | 'info_or_blog' | 'local_qa';
  niche: string;
  geography: {
    city: string;
    region: string;
    country: string;
  };
  seed: string;
  pages: Array<{
    url_path: string;
    slug: string;
    page_kind: string;
    parent_url_path: string | null;
    display_title: string;
    depth: number;
    provider_name?: string;
    city?: string;
    question_text?: string;
    topic_slug?: string;
    geo_scope?: string;
  }>;
}

interface PoolFile {
  slugs?: string[];
  topics?: string[];
  providers?: string[];
  neighborhoods?: string[];
}

interface BanFile {
  banned_tokens: string[];
  phrase_patterns: string[];
  phrase_repetition_threshold: number;
}

interface ThresholdFixture {
  threshold: number;
}

type SiteType = 'partner_business' | 'review_or_comparison' | 'info_or_blog' | 'local_qa';

const skillRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

function readJson<T>(filePath: string): T {
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
}

function findFiles(dir: string, suffix: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(dir, entry.name);
    return entry.isDirectory() ? findFiles(fullPath, suffix) : entry.name.endsWith(suffix) ? [fullPath] : [];
  });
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

function withoutHome(sitemap: SitemapLike): SitemapLike {
  return { ...sitemap, pages: sitemap.pages.filter((page) => page.page_kind !== 'home') };
}

function orphanParent(sitemap: SitemapLike): SitemapLike {
  return { ...sitemap, pages: sitemap.pages.map((page, index) => index === 1 ? { ...page, parent_url_path: '/missing-parent' } : page) };
}

function overDeep(sitemap: SitemapLike): SitemapLike {
  return { ...sitemap, pages: sitemap.pages.map((page, index) => index === 1 ? { ...page, url_path: '/a/b/c/d', depth: 4 } : page) };
}

function crossTypeKind(sitemap: SitemapLike): SitemapLike {
  return { ...sitemap, pages: sitemap.pages.map((page, index) => index === 1 ? { ...page, page_kind: 'provider_review' } : page) };
}

function missingProviderName(sitemap: SitemapLike): SitemapLike {
  return { ...sitemap, pages: sitemap.pages.map((page) => page.page_kind === 'provider_review' ? { ...page, provider_name: undefined } : page) };
}

function missingCity(sitemap: SitemapLike): SitemapLike {
  return { ...sitemap, pages: sitemap.pages.map((page) => page.page_kind === 'service_city' ? { ...page, city: undefined } : page) };
}

function validateExamples(): void {
  for (const filePath of findFiles(path.join(skillRoot, 'examples'), '.json')) {
    validateSitemap(readJson<SitemapLike>(filePath));
  }
  const fakeBusiness = readJson<SitemapLike>(path.join(skillRoot, 'examples', 'partner-business.example.json'));
  const review = readJson<SitemapLike>(path.join(skillRoot, 'examples', 'review-or-comparison.example.json'));
  for (const mutant of [withoutHome(fakeBusiness), orphanParent(fakeBusiness), overDeep(fakeBusiness), crossTypeKind(fakeBusiness), missingCity(fakeBusiness), missingProviderName(review)]) {
    const error = capturedSitemapError(() => validateSitemap(mutant));
    assert(error.code === 'SCHEMA_VALIDATION_FAILED', `unexpected mutation code ${error.code}`);
  }
}

function validatePoolFloors(): void {
  const slugPools = findFiles(path.join(skillRoot, 'data', 'slug-pools'), '.json');
  for (const filePath of slugPools) {
    assert((readJson<PoolFile>(filePath).slugs ?? []).length >= 50, `slug pool below floor: ${filePath}`);
  }
  assert(readJson<PoolFile>(path.join(skillRoot, 'data', 'neighborhoods', 'phoenix-az.json')).neighborhoods!.length >= 20, 'neighborhood pool below floor');
  assert(readJson<PoolFile>(path.join(skillRoot, 'data', 'topic-pools', 'hvac.json')).topics!.length >= 50, 'topic pool below floor');
  assert(readJson<PoolFile>(path.join(skillRoot, 'data', 'provider-pools', 'phoenix-az.json')).providers!.length >= 100, 'provider pool below floor');
}

function validatePoolSmells(): void {
  const bans = readJson<BanFile>(path.join(skillRoot, 'data', 'llm-tic-bans.json'));
  const poolFiles = [
    ...findFiles(path.join(skillRoot, 'data', 'slug-pools'), '.json'),
    ...findFiles(path.join(skillRoot, 'data', 'topic-pools'), '.json'),
    ...findFiles(path.join(skillRoot, 'data', 'provider-pools'), '.json')
  ];
  for (const filePath of poolFiles) {
    const pool = readJson<PoolFile>(filePath);
    const values = pool.slugs ?? pool.topics ?? pool.providers ?? [];
    validatePoolValues(values, bans, filePath);
  }
  assertPoolSmellFailure(['clean phrase one repeated stem a', 'clean phrase one repeated stem b'], bans, 'phrase repetition above threshold');
  assertPoolSmellFailure(['delve into filters', 'coil cleaning'], bans, 'banned token');
  assertPoolSmellFailure(['Top 7 repairs', 'coil cleaning'], bans, 'formulaic pattern');
}

function validatePoolValues(values: string[], bans: BanFile, label: string): void {
  const patterns = bans.phrase_patterns.map((pattern) => new RegExp(pattern));
  const seen = new Set<string>();
  for (const value of values) {
    const normalized = value.toLowerCase();
    assert(!seen.has(normalized), `duplicate pool phrase: ${label} ${value}`);
    seen.add(normalized);
    for (const token of bans.banned_tokens) assert(!normalized.includes(token), `banned token in ${label}: ${token}`);
    for (const pattern of patterns) assert(!pattern.test(normalized.replace(/\s+/g, '-')), `formulaic pattern in ${label}: ${value}`);
  }
  const phraseKeys = values.map((value) => value.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).slice(0, 5).join(' '));
  const repetition = 1 - new Set(phraseKeys).size / values.length;
  assert(repetition <= bans.phrase_repetition_threshold, `phrase repetition above threshold in ${label}: ${repetition}`);
}

function assertPoolSmellFailure(values: string[], bans: BanFile, expected: string): void {
  try {
    validatePoolValues(values, bans, 'self-test');
  } catch (error) {
    assert(error instanceof Error && error.message.includes(expected), `unexpected pool-smell failure: ${error}`);
    return;
  }
  throw new Error(`expected pool-smell failure: ${expected}`);
}

function validateRuntimeContracts(): void {
  const siteTypes: SiteType[] = ['partner_business', 'review_or_comparison', 'info_or_blog', 'local_qa'];
  const input = {
    site_type: 'partner_business' as const,
    niche: 'hvac',
    geography: { city: 'Phoenix', region: 'AZ', country: 'US' },
    seed: '0x01',
    persona_path: path.join(skillRoot, 'test', 'fixtures', 'personas', 'persona-01.json')
  };
  const sitemap = generateSitemap(input);
  assert(sitemap.pages.length >= 10, 'generated sitemap below page floor');
  assert(JSON.stringify(sitemap) === JSON.stringify(generateSitemap(input)), 'generator is not deterministic');
  validateCanonicalHandoffPathFields(input);
  for (const siteType of siteTypes) {
    const siteTypeSitemap = generateSitemap({ ...input, site_type: siteType });
    assert(siteTypeSitemap.pages.length >= 10, `${siteType} generated sitemap below page floor`);
  }
  assert(readProductionJaccardThreshold() === readJson<ThresholdFixture>(path.join(skillRoot, 'test', 'fixtures', 'jaccard-threshold.fixture.json')).threshold, 'production and fixture Jaccard thresholds differ');
  validateJaccardPass();

  const missingInput = { ...input, persona_path: path.join(skillRoot, 'test', 'fixtures', 'personas', 'missing-archetype.json') };
  fs.writeFileSync(missingInput.persona_path, `${JSON.stringify({ id: 'missing-archetype', brand_archetype: 'not_in_pool' }, null, 2)}\n`, 'utf8');
  const missingPool = capturedSitemapError(() => generateSitemap(missingInput));
  fs.unlinkSync(missingInput.persona_path);
  assert(missingPool.code === 'SLUG_POOL_MISSING', `unexpected missing-pool code ${missingPool.code}`);

  const generatorSource = fs.readFileSync(path.join(skillRoot, 'scripts', 'generate-sitemap.ts'), 'utf8');
  assert(!generatorSource.includes('jaccard-threshold.fixture'), 'production generator references test fixture');
}

function validateCanonicalHandoffPathFields(input: {
  site_type: SiteType;
  niche: string;
  geography: { city: string; region: string; country: string };
  seed: string;
  persona_path: string;
}): void {
  const tempRoot = path.join('.temp', 'arch-differentiate-satellite-anatomy', 'canonical-handoff');
  fs.rmSync(tempRoot, { recursive: true, force: true });
  fs.mkdirSync(tempRoot, { recursive: true });
  const personaPath = path.join(tempRoot, 'persona.json');
  const handoffPath = path.join(tempRoot, 'handoff.json');
  const sitemapPath = path.join(tempRoot, 'sitemap.json');
  fs.copyFileSync(input.persona_path, personaPath);
  fs.writeFileSync(handoffPath, `${JSON.stringify({
    $schema: 'handoff-v1',
    inputs: {
      ...input,
      persona_path: `/${personaPath.replace(/\\/g, '/')}`
    },
    outputs: {
      sitemap_path: `/${sitemapPath.replace(/\\/g, '/')}`
    }
  }, null, 2)}\n`, 'utf8');
  const result = Bun.spawnSync([process.execPath, '.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts', handoffPath]);
  assert(result.exitCode === 0, `canonical sitemap handoff failed: ${result.stderr.toString()}`);
  validateSitemap(readJson<SitemapLike>(sitemapPath));
}

function validateJaccardPass(): void {
  const threshold = readJson<ThresholdFixture>(path.join(skillRoot, 'test', 'fixtures', 'jaccard-threshold.fixture.json')).threshold;
  const sitemaps = Array.from({ length: 10 }, (_, index) => generateSitemap({
    site_type: 'partner_business',
    niche: 'hvac',
    geography: { city: 'Phoenix', region: 'AZ', country: 'US' },
    seed: `0x${String(index + 1).padStart(2, '0')}`,
    persona_path: path.join(skillRoot, 'test', 'fixtures', 'personas', `persona-${String(index + 1).padStart(2, '0')}.json`)
  }));
  for (let left = 0; left < sitemaps.length; left += 1) {
    for (let right = left + 1; right < sitemaps.length; right += 1) {
      const score = jaccard(
        sitemaps[left].pages.map((page) => page.slug),
        sitemaps[right].pages.map((page) => page.slug)
      );
      assert(score < threshold, `Jaccard score ${score} exceeded threshold for ${left + 1}/${right + 1}`);
    }
  }
}

function jaccard(leftValues: string[], rightValues: string[]): number {
  const left = new Set(leftValues);
  const right = new Set(rightValues);
  const intersection = [...left].filter((value) => right.has(value)).length;
  const union = new Set([...left, ...right]).size;
  return intersection / union;
}

validateExamples();
validatePoolFloors();
validatePoolSmells();
validateRuntimeContracts();

console.log('arch-differentiate-satellite-anatomy acceptance passed with v1 archetype pools and production Jaccard threshold contract.');
