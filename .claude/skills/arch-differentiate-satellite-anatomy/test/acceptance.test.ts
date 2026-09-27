import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { generateSitemap, readProductionJaccardThreshold, SitemapGenerationError, validateSitemap } from '../scripts/generate-sitemap';
import { skillPoolPaths, type PoolPaths } from '../../../workspaces/seo/satellite-network/lib/pool-paths';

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
    providers?: string[];
    city?: string;
    question_text?: string;
    topic_slug?: string;
    geo_scope?: string;
  }>;
}

interface PoolFile {
  slugs?: string[];
  topics?: string[];
  neighborhoods?: string[];
}

interface ProvidersFileLike {
  active: boolean;
  client: { name: string; website: string };
  geographies: Array<{
    target_city: string;
    providers: Array<{ name: string }>;
    ranking: {
      criterion: string;
      direction: 'desc' | 'asc';
      evidence: Array<{ provider: string; value: number; source_url: string; observed_at: string }>;
      order: string[];
    };
  }>;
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

function missingProviders(sitemap: SitemapLike): SitemapLike {
  return { ...sitemap, pages: sitemap.pages.map((page) => page.page_kind === 'topn_list' ? { ...page, providers: undefined } : page) };
}

function unexpectedProviders(sitemap: SitemapLike): SitemapLike {
  return { ...sitemap, pages: sitemap.pages.map((page) => page.page_kind === 'provider_review' ? { ...page, providers: ['Copper Air'] } : page) };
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
  for (const mutant of [withoutHome(fakeBusiness), orphanParent(fakeBusiness), overDeep(fakeBusiness), crossTypeKind(fakeBusiness), missingCity(fakeBusiness), missingProviderName(review), missingProviders(review), unexpectedProviders(review)]) {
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
}

function validatePoolSmells(): void {
  const bans = readJson<BanFile>(path.join(skillRoot, 'data', 'llm-tic-bans.json'));
  const poolFiles = [
    ...findFiles(path.join(skillRoot, 'data', 'slug-pools'), '.json'),
    ...findFiles(path.join(skillRoot, 'data', 'topic-pools'), '.json')
  ];
  for (const filePath of poolFiles) {
    const pool = readJson<PoolFile>(filePath);
    const values = pool.slugs ?? pool.topics ?? [];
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
    persona_path: path.join(skillRoot, 'test', 'fixtures', 'personas', 'persona-01.json'),
    providers_path: path.join(skillRoot, 'test', 'fixtures', 'providers.json'),
    pool_paths: skillPoolPaths('hvac', { city: 'Phoenix', region: 'AZ', country: 'US' })
  };
  const sitemap = generateSitemap(input);
  assert(sitemap.pages.length >= 10, 'generated sitemap below page floor');
  assert(JSON.stringify(sitemap) === JSON.stringify(generateSitemap(input)), 'generator is not deterministic');
  validateCanonicalHandoffPathFields(input);
  const localQaDir = path.join(skillRoot, 'test', 'fixtures', 'local-qa');
  for (const siteType of siteTypes) {
    const siteTypeSitemap = generateSitemap(siteType === 'local_qa'
      ? {
          ...input,
          site_type: siteType,
          seed: '0x08',
          pool_paths: {
            name_pool_dir: path.join(skillRoot, '..', 'arch-define-entity', 'data', 'name-pools'),
            slug_pool_dir: path.join(localQaDir, 'slug-pools'),
            name_topics: { kind: 'archetype_pool' },
            qa_questions_path: path.join(localQaDir, 'qa-questions.json'),
            qa_topics_path: path.join(localQaDir, 'qa-topics.json'),
            neighborhoods_path: path.join(localQaDir, 'neighborhoods.json'),
            qa_geo_scopes_path: path.join(localQaDir, 'qa-geo-scopes.json')
          }
        }
      : { ...input, site_type: siteType });
    assert(siteTypeSitemap.pages.length >= 10, `${siteType} generated sitemap below page floor`);
  }
  assert(readProductionJaccardThreshold() === readJson<ThresholdFixture>(path.join(skillRoot, 'test', 'fixtures', 'jaccard-threshold.fixture.json')).threshold, 'production and fixture Jaccard thresholds differ');
  validateJaccardPass();

  const missingInput = { ...input, persona_path: path.join(skillRoot, 'test', 'fixtures', 'personas', 'missing-archetype.json') };
  fs.writeFileSync(missingInput.persona_path, `${JSON.stringify({ persona_id: 'missing-archetype', brand_archetype: 'clinical' }, null, 2)}\n`, 'utf8');
  const emptySlugDir = path.join(path.resolve(skillRoot, '..', '..', '..'), '.temp', 'arch-differentiate-satellite-anatomy', 'empty-slug-pools');
  fs.rmSync(emptySlugDir, { recursive: true, force: true });
  fs.mkdirSync(emptySlugDir, { recursive: true });
  const missingPool = capturedSitemapError(() => generateSitemap({ ...missingInput, pool_paths: { ...input.pool_paths, slug_pool_dir: emptySlugDir } }));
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
  providers_path: string;
  pool_paths: PoolPaths;
}): void {
  const repoRootDir = path.resolve(skillRoot, '..', '..', '..');
  const tempRoot = path.join(repoRootDir, '.temp', 'arch-differentiate-satellite-anatomy', 'canonical-handoff');
  fs.rmSync(tempRoot, { recursive: true, force: true });
  fs.mkdirSync(tempRoot, { recursive: true });
  const personaPath = path.join(tempRoot, 'persona.json');
  const providersPath = path.join(tempRoot, 'providers.json');
  const handoffPath = path.join(tempRoot, 'handoff.json');
  const sitemapPath = path.join(tempRoot, 'sitemap.json');
  fs.copyFileSync(input.persona_path, personaPath);
  fs.copyFileSync(input.providers_path, providersPath);
  const handoffRelative = (filePath: string): string => `/${path.relative(repoRootDir, filePath).replace(/\\/g, '/')}`;
  fs.writeFileSync(handoffPath, `${JSON.stringify({
    $schema: 'handoff-v1',
    inputs: {
      ...input,
      persona_path: handoffRelative(personaPath),
      providers_path: handoffRelative(providersPath)
    },
    outputs: {
      sitemap_path: handoffRelative(sitemapPath)
    }
  }, null, 2)}\n`, 'utf8');
  const result = Bun.spawnSync([process.execPath, path.join(skillRoot, 'scripts', 'generate-sitemap.ts'), handoffPath]);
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
    persona_path: path.join(skillRoot, 'test', 'fixtures', 'personas', `persona-${String(index + 1).padStart(2, '0')}.json`),
    providers_path: path.join(skillRoot, 'test', 'fixtures', 'providers.json'),
    pool_paths: skillPoolPaths('hvac', { city: 'Phoenix', region: 'AZ', country: 'US' })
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

function validateProviderPipeline(): void {
  const fixtureDir = path.join(skillRoot, 'test', 'fixtures');
  const providersPath = path.join(fixtureDir, 'providers.json');
  const providersFile = readJson<ProvidersFileLike>(providersPath);
  const phoenix = providersFile.geographies.find((entry) => entry.target_city === 'Phoenix')!;
  const order = phoenix.ranking.order;
  const clientName = providersFile.client.name;
  const slugifyProvider = (name: string): string => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50);
  assert(new Set(order.map(slugifyProvider)).size === order.length, 'fixture provider names do not slugify uniquely');
  const reviewInput = {
    site_type: 'review_or_comparison' as const,
    niche: 'hvac',
    geography: { city: 'Phoenix', region: 'AZ', country: 'US' },
    seed: '0x01',
    persona_path: path.join(fixtureDir, 'personas', 'persona-01.json'),
    providers_path: providersPath,
    pool_paths: skillPoolPaths('hvac', { city: 'Phoenix', region: 'AZ', country: 'US' })
  };
  const sitemap = generateSitemap(reviewInput);
  const providerReviews = sitemap.pages.filter((page) => page.page_kind === 'provider_review');
  assert(providerReviews.length >= 5 && providerReviews.length <= 8, `provider_review count out of range: ${providerReviews.length}`);
  assert(providerReviews.every((page, index) => page.provider_name === order[index]), 'provider_review pages do not follow ranking.order');
  assert(providerReviews[0].provider_name === clientName, 'client is not the first provider_review');
  assert(providerReviews.every((page) => page.slug === slugifyProvider(page.provider_name!)), 'provider_review slug is not slugify(provider_name)');
  const topnPages = sitemap.pages.filter((page) => page.page_kind === 'topn_list');
  assert(topnPages.length > 0, 'no topn_list pages generated');
  assert(topnPages.every((page) => JSON.stringify(page.providers) === JSON.stringify(order)), 'topn_list.providers is not the full ranking.order');
  const scottsdaleOnly = providersFile.geographies.find((entry) => entry.target_city === 'Scottsdale')!.providers.map((provider) => provider.name).filter((name) => !order.includes(name));
  assert(scottsdaleOnly.length > 0, 'fixture second geography shares every name with Phoenix');
  assert(providerReviews.every((page) => !scottsdaleOnly.includes(page.provider_name!)), 'non-matching geography provider leaked into Phoenix run');
  const punctuated = order.find((name) => /[^a-zA-Z0-9 ]/.test(name))!;
  assert(/^[a-z0-9-]+$/.test(slugifyProvider(punctuated)), 'punctuated provider name does not slugify cleanly');
  assert(providerReviews.some((page) => page.provider_name === punctuated && page.slug === slugifyProvider(punctuated)), 'punctuated provider missing from provider_review pages');
  assert(JSON.stringify(sitemap) === JSON.stringify(generateSitemap(reviewInput)), 'review sitemap is not byte-identical across runs');

  const undersized = capturedSitemapError(() => generateSitemap({ ...reviewInput, providers_path: path.join(fixtureDir, 'providers-undersized.json') }));
  assert(undersized.code === 'PROVIDER_POOL_TOO_SMALL', `unexpected undersized code ${undersized.code}`);
  const inactive = capturedSitemapError(() => generateSitemap({ ...reviewInput, providers_path: path.join(fixtureDir, 'providers-inactive.json') }));
  assert(inactive.code === 'PROVIDER_GEOGRAPHY_MISSING' && inactive.details.city === 'Phoenix', `unexpected inactive code ${inactive.code}`);
  const tucson = capturedSitemapError(() => generateSitemap({ ...reviewInput, geography: { city: 'Tucson', region: 'AZ', country: 'US' } }));
  assert(tucson.code === 'PROVIDER_GEOGRAPHY_MISSING' && tucson.details.city === 'Tucson', `unexpected missing-geography code ${tucson.code}`);

  const mutantDir = path.join(path.resolve(skillRoot, '..', '..', '..'), '.temp', 'arch-differentiate-satellite-anatomy', 'provider-mutants');
  fs.rmSync(mutantDir, { recursive: true, force: true });
  fs.mkdirSync(mutantDir, { recursive: true });
  const writeMutant = (name: string, mutate: (file: ProvidersFileLike) => void): string => {
    const file = readJson<ProvidersFileLike>(providersPath);
    mutate(file);
    const mutantPath = path.join(mutantDir, `${name}.json`);
    fs.writeFileSync(mutantPath, `${JSON.stringify(file, null, 2)}\n`, 'utf8');
    return mutantPath;
  };
  const duplicate = capturedSitemapError(() => generateSitemap({ ...reviewInput, providers_path: writeMutant('duplicate-name', (file) => {
    file.geographies[0].providers[2].name = file.geographies[0].providers[1].name;
  }) }));
  assert(duplicate.code === 'PROVIDERS_SCHEMA_INVALID', `unexpected duplicate-name code ${duplicate.code}`);
  const dangling = capturedSitemapError(() => generateSitemap({ ...reviewInput, providers_path: writeMutant('dangling-order', (file) => {
    file.geographies[0].ranking.order[1] = 'Nonexistent Provider Co';
  }) }));
  assert(dangling.code === 'PROVIDERS_SCHEMA_INVALID', `unexpected dangling-order code ${dangling.code}`);
  const colliding = capturedSitemapError(() => generateSitemap({ ...reviewInput, providers_path: writeMutant('colliding-slugs', (file) => {
    const renames = new Map([[file.geographies[0].providers[1].name, 'Aaa Air'], [file.geographies[0].providers[2].name, 'AAA-Air']]);
    file.geographies[0].providers[1].name = 'Aaa Air';
    file.geographies[0].providers[2].name = 'AAA-Air';
    file.geographies[0].ranking.order = file.geographies[0].ranking.order.map((name) => renames.get(name) ?? name);
    file.geographies[0].ranking.evidence = file.geographies[0].ranking.evidence.map((entry) => ({ ...entry, provider: renames.get(entry.provider) ?? entry.provider }));
  }) }));
  assert(colliding.code === 'PROVIDER_SLUG_COLLISION', `unexpected colliding-slugs code ${colliding.code}`);
}

validateExamples();
validatePoolFloors();
validatePoolSmells();
validateRuntimeContracts();
validateProviderPipeline();

console.log('arch-differentiate-satellite-anatomy acceptance passed with v1 archetype pools, provider file pipeline, and production Jaccard threshold contract.');
