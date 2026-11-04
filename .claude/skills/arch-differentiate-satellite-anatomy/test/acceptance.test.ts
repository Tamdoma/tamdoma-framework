import { afterAll } from 'bun:test';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { generateSitemap, readProductionJaccardThreshold, SitemapGenerationError, validateSitemap } from '../scripts/generate-sitemap';
import { skillPoolPaths, type PoolPaths } from '../../../workspaces/seo/satellite-network/lib/pool-paths';
import { loadPoolSmellBans, scanPools, smellPoolValues, type BanFile } from '../../_shared/scripts/pool-smell';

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
    group?: string;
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

interface ThresholdFixture {
  threshold: number;
}

type SiteType = 'partner_business' | 'review_or_comparison' | 'info_or_blog' | 'local_qa';

const skillRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const scratchRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'arch-differentiate-satellite-anatomy-'));

afterAll(() => {
  fs.rmSync(scratchRoot, { recursive: true, force: true });
});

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
  const bans = loadPoolSmellBans();
  // The numbered hvac stub pools shipped with the skill fail the shared
  // numeric-dropping phrase key; real sourced pools are owned by research-pools.
  const expectedSmellPools = [
    'qa-geo-scopes',
    'qa-questions',
    'qa-topics',
    'slug-pools/geo_cluster/default.json',
    'slug-pools/question_detail/default.json',
    'slug-pools/topic_cluster/default.json'
  ];
  const failures = scanPools(
    skillPoolPaths('hvac', { city: 'Phoenix', region: 'AZ', country: 'US' }),
    path.join(skillRoot, 'test', 'fixtures', 'providers.json')
  );
  const actualSmellPools = [...new Set(failures.map((failure) => failure.pool))].sort();
  assert(JSON.stringify(actualSmellPools) === JSON.stringify(expectedSmellPools), `unexpected pool smell set: ${JSON.stringify(actualSmellPools)}`);
  assertPoolSmellFailure(['clean phrase one repeated stem a', 'clean phrase one repeated stem b'], bans, 'phrase repetition above threshold');
  assertPoolSmellFailure(['Top 7 repairs', 'coil cleaning'], bans, 'formulaic pattern');
}

function assertPoolSmellFailure(values: string[], bans: BanFile, expected: string): void {
  const reasons = smellPoolValues(values, bans);
  assert(reasons.some((reason) => reason.includes(expected)), `expected pool-smell failure '${expected}', got: ${reasons.join('; ')}`);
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
            qa_geo_scopes_path: path.join(localQaDir, 'qa-geo-scopes.json'),
            page_records_path: path.join(localQaDir, 'page-records.json')
          }
        }
      : { ...input, site_type: siteType });
    assert(siteTypeSitemap.pages.length >= 10, `${siteType} generated sitemap below page floor`);
  }
  assert(readProductionJaccardThreshold() === readJson<ThresholdFixture>(path.join(skillRoot, 'test', 'fixtures', 'jaccard-threshold.fixture.json')).threshold, 'production and fixture Jaccard thresholds differ');
  validateJaccardPass();

  const missingInput = { ...input, persona_path: path.join(scratchRoot, 'missing-archetype.json') };
  fs.writeFileSync(missingInput.persona_path, `${JSON.stringify({ persona_id: 'missing-archetype', brand_archetype: 'clinical' }, null, 2)}\n`, 'utf8');
  const emptySlugDir = path.join(scratchRoot, 'empty-slug-pools');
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
  const repoRootDir = scratchRoot;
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
  const result = Bun.spawnSync([process.execPath, path.join(skillRoot, 'scripts', 'generate-sitemap.ts'), handoffPath], { env: { ...process.env, CLAUDE_PROJECT_DIR: repoRootDir } });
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

  const mutantDir = path.join(scratchRoot, 'provider-mutants');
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

  // earned-rank: a dossier whose evidence puts the client third is a valid
  // input; the sitemap keeps the evidence order and provider_review pages
  // stay the evidence prefix with no client guarantee.
  const thirdPath = writeMutant('client-third', (file) => {
    const geo = file.geographies.find((entry) => entry.target_city === 'Phoenix')!;
    const rating = (name: string) => geo.ranking.evidence.find((entry) => entry.provider === name)!.value;
    const client = geo.ranking.order[0];
    geo.ranking.evidence.find((entry) => entry.provider === client)!.value = geo.ranking.evidence[1].value - 0.15;
    geo.ranking.order = [...geo.ranking.evidence].sort((a, b) => b.value - a.value).map((entry) => entry.provider);
    assert(geo.ranking.order.indexOf(client) === 2, 'client is not third after the mutate');
  });
  const thirdSitemap = generateSitemap({ ...reviewInput, providers_path: thirdPath });
  const thirdOrder = readJson<ProvidersFileLike>(thirdPath).geographies.find((entry) => entry.target_city === 'Phoenix')!.ranking.order;
  const thirdReviews = thirdSitemap.pages.filter((page) => page.page_kind === 'provider_review');
  assert(thirdReviews.every((page, index) => page.provider_name === thirdOrder[index]), 'client-third provider_review pages do not follow ranking.order');
  assert(thirdReviews[0].provider_name !== clientName, 'client-third dossier still puts the client first');
  const thirdTopn = thirdSitemap.pages.filter((page) => page.page_kind === 'topn_list');
  assert(thirdTopn.every((page) => JSON.stringify(page.providers) === JSON.stringify(thirdOrder)), 'client-third topn_list.providers is not the full ranking.order');
}

function slugifyProvider(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50);
}

function titleized(slug: string): string {
  return slug.split('-').map((part) => part[0].toUpperCase() + part.slice(1)).join(' ');
}

function localQaInput(overrides: Partial<Parameters<typeof generateSitemap>[0]> = {}) {
  const localQaDir = path.join(skillRoot, 'test', 'fixtures', 'local-qa');
  return {
    site_type: 'local_qa' as const,
    niche: 'hvac',
    geography: { city: 'Phoenix', region: 'AZ', country: 'US' },
    seed: '0x08',
    persona_path: path.join(skillRoot, 'test', 'fixtures', 'personas', 'persona-01.json'),
    providers_path: path.join(skillRoot, 'test', 'fixtures', 'providers.json'),
    pool_paths: {
      name_pool_dir: path.join(skillRoot, '..', 'arch-define-entity', 'data', 'name-pools'),
      slug_pool_dir: path.join(localQaDir, 'slug-pools'),
      name_topics: { kind: 'archetype_pool' as const },
      qa_questions_path: path.join(localQaDir, 'qa-questions.json'),
      qa_topics_path: path.join(localQaDir, 'qa-topics.json'),
      neighborhoods_path: path.join(localQaDir, 'neighborhoods.json'),
      qa_geo_scopes_path: path.join(localQaDir, 'qa-geo-scopes.json'),
      page_records_path: path.join(localQaDir, 'page-records.json')
    },
    ...overrides
  };
}

// Criterion 2: provider_review, service_city and geo_cluster display_titles
// come byte-for-byte from provider_name, city and geo_scope; other kinds keep
// titleize(slug) and slugs/url paths are unchanged.
function validateSourcedTitles(): void {
  const fixtureDir = path.join(skillRoot, 'test', 'fixtures');
  const providersPath = path.join(fixtureDir, 'providers.json');
  const mixed = 'Ar\u014de Health & Wellness Co.';
  const mutantDir = path.join(scratchRoot, 'sourced-title-mutants');
  fs.rmSync(mutantDir, { recursive: true, force: true });
  fs.mkdirSync(mutantDir, { recursive: true });
  const file = readJson<ProvidersFileLike>(providersPath);
  const phoenixGeo = file.geographies.find((entry) => entry.target_city === 'Phoenix')!;
  const renamed = phoenixGeo.providers[1].name;
  phoenixGeo.providers[1].name = mixed;
  phoenixGeo.ranking.order = phoenixGeo.ranking.order.map((name) => name === renamed ? mixed : name);
  phoenixGeo.ranking.evidence = phoenixGeo.ranking.evidence.map((entry) => ({ ...entry, provider: entry.provider === renamed ? mixed : entry.provider }));
  const mutantPath = path.join(mutantDir, 'providers.json');
  fs.writeFileSync(mutantPath, `${JSON.stringify(file, null, 2)}\n`, 'utf8');

  const review = generateSitemap({
    site_type: 'review_or_comparison',
    niche: 'hvac',
    geography: { city: 'Phoenix', region: 'AZ', country: 'US' },
    seed: '0x01',
    persona_path: path.join(fixtureDir, 'personas', 'persona-01.json'),
    providers_path: mutantPath,
    pool_paths: skillPoolPaths('hvac', { city: 'Phoenix', region: 'AZ', country: 'US' })
  });
  const reviews = review.pages.filter((page) => page.page_kind === 'provider_review');
  assert(reviews.length >= 5, `sourced-title review sitemap below provider_review floor: ${reviews.length}`);
  for (const page of reviews) {
    assert(page.display_title === page.provider_name, `provider_review display_title ${JSON.stringify(page.display_title)} is not its provider_name ${JSON.stringify(page.provider_name)}`);
    // accent-safe-slugs: the accented provider folds to the new-rule literal;
    // ASCII providers keep matching the pre-change oracle.
    const expectedSlug = page.provider_name === mixed ? 'aroe-health-wellness-co' : slugifyProvider(page.provider_name!);
    assert(page.slug === expectedSlug, `provider_review slug ${page.slug} is not ${expectedSlug}`);
    assert(page.url_path.endsWith('/' + page.slug), `provider_review url_path ${page.url_path} does not end at its slug`);
  }
  const mixedPage = reviews.find((page) => page.provider_name === mixed);
  assert(mixedPage !== undefined, 'the mixed-case provider has no provider_review page');
  assert(mixedPage.display_title === mixed, 'casing, &, . and non-ASCII letters must survive byte for byte');
  assert(mixedPage.display_title !== titleized(mixedPage.slug), 'the mixed-name title must not collapse to titleize(slug)');

  const partner = generateSitemap({
    site_type: 'partner_business',
    niche: 'hvac',
    geography: { city: 'Phoenix', region: 'AZ', country: 'US' },
    seed: '0x01',
    persona_path: path.join(fixtureDir, 'personas', 'persona-01.json'),
    providers_path: providersPath,
    pool_paths: skillPoolPaths('hvac', { city: 'Phoenix', region: 'AZ', country: 'US' })
  });
  const serviceCities = partner.pages.filter((page) => page.page_kind === 'service_city');
  assert(serviceCities.length > 0, 'partner_business fixture draws no service_city pages');
  for (const page of serviceCities) {
    assert(page.display_title === page.city, `service_city display_title ${JSON.stringify(page.display_title)} is not its city ${JSON.stringify(page.city)}`);
    assert(page.slug === slugifyProvider(page.city!), `service_city slug ${page.slug} is not slugify(city)`);
    assert(page.url_path.endsWith('/' + page.slug), `service_city url_path ${page.url_path} does not end at its slug`);
  }

  const localQa = generateSitemap(localQaInput());
  const geoClusters = localQa.pages.filter((page) => page.page_kind === 'geo_cluster');
  assert(geoClusters.length > 0, 'local_qa fixture draws no geo_cluster pages');
  for (const page of geoClusters) {
    assert(page.display_title === page.geo_scope, `geo_cluster display_title ${JSON.stringify(page.display_title)} is not its geo_scope ${JSON.stringify(page.geo_scope)}`);
    assert(page.slug === slugifyProvider(page.geo_scope!), `geo_cluster slug ${page.slug} is not slugify(geo_scope)`);
    assert(page.url_path.endsWith('/' + page.slug), `geo_cluster url_path ${page.url_path} does not end at its slug`);
  }

  for (const [label, doc] of [['partner_business', partner], ['review_or_comparison', review], ['local_qa', localQa]] as const) {
    // about-identity-title: 'about' leaves this loop — its title now comes
    // from the persona's editorial_identity.about_title when the field is
    // present, falling back to titleize(slug) only for pre-field personas
    // (persona-01 carries no editorial_identity, so the fixture personas
    // still exercise the fallback).
    for (const page of doc.pages.filter((entry) => ['service', 'contact', 'blog_post', 'thank_you'].includes(entry.page_kind))) {
      assert(page.display_title === titleized(page.slug), `${label} ${page.page_kind} title ${JSON.stringify(page.display_title)} left the titleize path`);
    }
    for (const page of doc.pages.filter((entry) => entry.page_kind === 'about')) {
      assert(page.display_title === titleized(page.slug), `${label} about title ${JSON.stringify(page.display_title)} should fall back to titleize on a pre-field persona`);
    }
  }

  // about-identity-title: a persona carrying editorial_identity.about_title
  // names its about page by it — inline and through persona_path.
  const titledInputs = [
    ['inline', {
      site_type: 'partner_business' as const,
      niche: 'hvac',
      geography: { city: 'Phoenix', region: 'AZ', country: 'US' },
      seed: '0x01',
      persona: { persona_id: 'persona-01', brand_archetype: 'family_owned' as const, editorial_identity: { about_title: 'Why We Fix What Others Won\'t' } },
      providers_path: providersPath,
      pool_paths: skillPoolPaths('hvac', { city: 'Phoenix', region: 'AZ', country: 'US' })
    }],
    ['persona_path', {
      site_type: 'partner_business' as const,
      niche: 'hvac',
      geography: { city: 'Phoenix', region: 'AZ', country: 'US' },
      seed: '0x01',
      persona_path: path.join(fixtureDir, 'personas', 'persona-about.json'),
      providers_path: providersPath,
      pool_paths: skillPoolPaths('hvac', { city: 'Phoenix', region: 'AZ', country: 'US' })
    }]
  ] as const;
  for (const [label, withTitle] of titledInputs) {
    const doc = generateSitemap(withTitle);
    const about = doc.pages.find((page) => page.page_kind === 'about');
    assert(about !== undefined, label + ' partner_business sitemap has no about page');
    assert(about.display_title === 'Why We Fix What Others Won\'t', `${label} about display_title ${JSON.stringify(about.display_title)} is not the identity about_title`);
    assert(about.display_title !== titleized(about.slug), label + ' about title must not collapse to titleize(slug)');
  }
}

// accent-safe-slugs criteria 1/2: decomposable accents fold to base letters
// on every slugified name surface, and the generator shares pool-paths'
// exported slugify (no local copy).
function validateAccentFoldSlugs(): void {
  const fixtureDir = path.join(skillRoot, 'test', 'fixtures');
  const providersPath = path.join(fixtureDir, 'providers.json');
  const localQaDir = path.join(fixtureDir, 'local-qa');
  const mutantDir = path.join(scratchRoot, 'accent-fold-mutants');
  fs.rmSync(mutantDir, { recursive: true, force: true });
  fs.mkdirSync(mutantDir, { recursive: true });
  const writeMutant = <T>(sourcePath: string, fileName: string, mutate: (file: T) => void): string => {
    const file = readJson<T>(sourcePath);
    mutate(file);
    const mutantPath = path.join(mutantDir, fileName);
    fs.writeFileSync(mutantPath, `${JSON.stringify(file, null, 2)}\n`, 'utf8');
    return mutantPath;
  };

  const mutantProviders = writeMutant(providersPath, 'providers.json', (file: ProvidersFileLike) => {
    const phoenixGeo = file.geographies.find((entry) => entry.target_city === 'Phoenix')!;
    const renamed = phoenixGeo.providers[1].name;
    phoenixGeo.providers[1].name = 'Ar\u014de Health';
    phoenixGeo.ranking.order = phoenixGeo.ranking.order.map((name) => name === renamed ? 'Ar\u014de Health' : name);
    phoenixGeo.ranking.evidence = phoenixGeo.ranking.evidence.map((entry) => ({ ...entry, provider: entry.provider === renamed ? 'Ar\u014de Health' : entry.provider }));
  });
  const review = generateSitemap({
    site_type: 'review_or_comparison',
    niche: 'hvac',
    geography: { city: 'Phoenix', region: 'AZ', country: 'US' },
    seed: '0x01',
    persona_path: path.join(fixtureDir, 'personas', 'persona-01.json'),
    providers_path: mutantProviders,
    pool_paths: skillPoolPaths('hvac', { city: 'Phoenix', region: 'AZ', country: 'US' })
  });
  const aroe = review.pages.find((page) => page.provider_name === 'Ar\u014de Health');
  assert(aroe !== undefined, 'accented provider has no provider_review page');
  assert(aroe.slug === 'aroe-health', `accented provider slug ${aroe.slug} is not aroe-health`);
  assert(aroe.url_path.endsWith('/aroe-health'), `accented provider url_path ${aroe.url_path} does not end at aroe-health`);
  assert(review.site_id === 'hvac-phoenix-az-persona-01', `ASCII site_id changed: ${review.site_id}`);

  const partnerPools = skillPoolPaths('hvac', { city: 'Phoenix', region: 'AZ', country: 'US' });
  const mutantNeighborhoods = writeMutant(partnerPools.neighborhoods_path, 'neighborhoods.json', (file: PoolFile) => {
    file.neighborhoods = file.neighborhoods!.map((name) => `Qu\u00e9bec ${name}`);
  });
  const partner = generateSitemap({
    site_type: 'partner_business',
    niche: 'hvac',
    geography: { city: 'Phoenix', region: 'AZ', country: 'US' },
    seed: '0x01',
    persona_path: path.join(fixtureDir, 'personas', 'persona-01.json'),
    providers_path: providersPath,
    pool_paths: { ...partnerPools, neighborhoods_path: mutantNeighborhoods }
  });
  for (const page of partner.pages.filter((entry) => entry.page_kind === 'service_city')) {
    assert(page.slug === `quebec-${slugifyProvider(page.city!.replace('Qu\u00e9bec ', ''))}`, `service_city slug ${page.slug} did not fold its accented city`);
  }

  const mutantTopics = writeMutant(path.join(localQaDir, 'qa-topics.json'), 'qa-topics.json', (file: { topics: string[] }) => {
    file.topics = file.topics.map((topic) => `Se\u00f1or ${topic}`);
  });
  const mutantQuestions = writeMutant(path.join(localQaDir, 'qa-questions.json'), 'qa-questions.json', (file: { questions: Array<{ group: string }> }) => {
    file.questions = file.questions.map((question) => ({ ...question, group: `Se\u00f1or ${question.group}` }));
  });
  const mutantScopes = writeMutant(path.join(localQaDir, 'qa-geo-scopes.json'), 'qa-geo-scopes.json', (file: { scopes: string[] }) => {
    file.scopes = file.scopes.map((scope) => `M\u00fcnchen ${scope}`);
  });
  const localQa = generateSitemap(localQaInput({
    pool_paths: {
      name_pool_dir: path.join(skillRoot, '..', 'arch-define-entity', 'data', 'name-pools'),
      slug_pool_dir: path.join(localQaDir, 'slug-pools'),
      name_topics: { kind: 'archetype_pool' },
      qa_questions_path: mutantQuestions,
      qa_topics_path: mutantTopics,
      neighborhoods_path: mutantNeighborhoods,
      qa_geo_scopes_path: mutantScopes,
      page_records_path: path.join(localQaDir, 'page-records.json')
    }
  }));
  const geoClusters = localQa.pages.filter((page) => page.page_kind === 'geo_cluster');
  assert(geoClusters.length > 0, 'local_qa mutant draws no geo_cluster pages');
  for (const page of geoClusters) {
    assert(page.slug === `munchen-${slugifyProvider(page.geo_scope!.replace('M\u00fcnchen ', ''))}`, `geo_cluster slug ${page.slug} did not fold its accented scope`);
  }
  const topicClusters = localQa.pages.filter((page) => page.page_kind === 'topic_cluster');
  assert(topicClusters.length > 0, 'local_qa mutant draws no topic_cluster pages');
  for (const page of topicClusters) {
    assert(page.slug === `senor-${slugifyProvider(page.group!.replace('Se\u00f1or ', ''))}`, `topic_cluster slug ${page.slug} did not fold its accented topic`);
  }

  const generatorSource = fs.readFileSync(path.join(skillRoot, 'scripts', 'generate-sitemap.ts'), 'utf8');
  assert(!/function slugify/.test(generatorSource), 'generate-sitemap.ts keeps a local slugify copy');
  assert(/import \{[^}]*\bslugify\b[^}]*\} from '[^']*pool-paths'/.test(generatorSource), 'generate-sitemap.ts does not import the shared slugify');
}

validateExamples();
validatePoolFloors();
validatePoolSmells();
validateRuntimeContracts();
validateProviderPipeline();
validateSourcedTitles();
validateAccentFoldSlugs();

console.log('arch-differentiate-satellite-anatomy acceptance passed with v1 archetype pools, provider file pipeline, and production Jaccard threshold contract.');
