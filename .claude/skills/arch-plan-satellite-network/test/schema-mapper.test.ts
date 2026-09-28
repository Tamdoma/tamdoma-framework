import { describe, expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020';
import {
  identityBindingHash,
  renderSiteSchema,
  renderSiteSchemaFromSources,
  SchemaMapperError
} from '../scripts/schema-mapper';
import type { EntityIntake, MappingFile, SchemaProvider, SchemaTemplate, Sitemap, SitemapPage } from '../scripts/schema-mapper';
import type { Persona } from '../../arch-define-entity/scripts/generate-persona';
import type { PageKind, SiteType } from '../../../workspaces/seo/satellite-network/lib/satellite-vocabulary';
import { SITE_TYPES } from '../../../workspaces/seo/satellite-network/lib/satellite-vocabulary';

const skillRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const schemaSkillDir = path.join(skillRoot, '..', 'arch-discover-page-schema');

function readJson<T>(filePath: string): T {
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
}

const ajv = new Ajv2020({ allErrors: true, strict: false });
const validateOutput = ajv.compile(readJson<Record<string, unknown>>(path.join(schemaSkillDir, 'schema.schema.json')));
const mapping = readJson<{
  cells: Record<string, Record<string, { template_id: string; top_entity: string; entities: string[] }>>;
}>(path.join(schemaSkillDir, 'mapping.json'));

const persona: Persona = {
  _schema_version: '1.1.0',
  persona_id: 'persona-local_expert-warm',
  business_name: 'Fixture Query Desk',
  brand_archetype: 'local_expert',
  temperament: 'warm',
  tone_of_voice: 'calm and direct',
  writing_instructions: 'Keep sentences short.',
  voice_seed: {
    sentence_length_band: { min: 8, max: 20, target_mean: 14, target_variance: 12 },
    formality: 0.3,
    signature_transitions: ['In practice,'],
    banned_transitions: ['Delve into'],
    sensory_preference: 'visual',
    clause_depth_target: 1
  },
  editorial_identity: {
    identity_id: 'ed-01',
    site_reason: 'fixture site reason',
    topic_focus: 'fixture topic focus',
    research_method: 'fixture research method',
    voice: 'fixture voice'
  }
};

const geography = { city: 'Phoenix', region: 'AZ', country: 'US' };
const seedHex = '0x0abc';
const siteBaseUrl = 'https://satellite.example';
const client = { name: 'Fixture Client LLC', primary_site: 'https://client.example' };
const providers: SchemaProvider[] = [{ name: 'Copper State Rooter', website: { value: 'https://copper.example/' } }];

const intake: EntityIntake = {
  streetAddress: '4411 E Speedway Blvd',
  addressLocality: 'Tucson',
  addressRegion: 'AZ',
  addressCountry: 'US',
  postalCode: '85712',
  telephone: '+1-520-555-0117',
  geo: { latitude: 32.2226, longitude: -110.9747 },
  openingHours: 'Mo-Fr 08:00-17:00',
  priceRange: '$$',
  relationship_to_client: 'authorized_partner',
  authorization_note: 'Operator-supplied partner NAP'
};

function homePage(): SitemapPage {
  return { url_path: '/', slug: 'home', page_kind: 'home', parent_url_path: null, display_title: 'Home', depth: 0 };
}

function page(kind: PageKind, overrides: Partial<SitemapPage> = {}): SitemapPage {
  return { url_path: '/' + kind + '-one', slug: kind + '-one', page_kind: kind, parent_url_path: '/', display_title: kind + ' one', depth: 1, ...overrides };
}

function sitemapFor(siteType: SiteType, pages: SitemapPage[]): Sitemap {
  return { _schema_version: '0.1.0', site_id: 'fixture-site', site_type: siteType, niche: 'hvac', geography, seed: '0x01', pages };
}

const sitemaps: Record<SiteType, Sitemap> = {
  partner_business: sitemapFor('partner_business', [
    homePage(),
    page('service'),
    page('service_city', { city: 'Glendale' }),
    page('about'),
    page('contact'),
    page('blog_post')
  ]),
  review_or_comparison: sitemapFor('review_or_comparison', [
    homePage(),
    page('topn_list', { providers: ['Copper State Rooter'] }),
    page('provider_review', { provider_name: 'Copper State Rooter' }),
    page('comparison'),
    page('about')
  ]),
  info_or_blog: sitemapFor('info_or_blog', [homePage(), page('article'), page('topic_hub'), page('about')]),
  local_qa: sitemapFor('local_qa', [
    homePage(),
    page('question_detail', { question_text: 'Why does short cycling matter?' }),
    page('topic_cluster', { topic_slug: 'airflow-basics' }),
    page('geo_cluster', { geo_scope: 'Phoenix metro' }),
    page('about')
  ])
};

function renderAll(siteType: SiteType) {
  return renderSiteSchema({
    siteType,
    sitemap: sitemaps[siteType],
    persona,
    intake: siteType === 'partner_business' ? intake : null,
    geography,
    seedHex,
    siteBaseUrl,
    client,
    providers
  });
}

function collectRefs(value: unknown, refs: string[]): void {
  if (Array.isArray(value)) {
    for (const entry of value) collectRefs(entry, refs);
    return;
  }
  if (value !== null && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    if (typeof record['$ref'] === 'string') refs.push(record['$ref']);
    for (const entry of Object.values(record)) collectRefs(entry, refs);
  }
}

function collectTypes(value: unknown, types: string[]): void {
  if (Array.isArray(value)) {
    for (const entry of value) collectTypes(entry, types);
    return;
  }
  if (value !== null && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    if (typeof record['@type'] === 'string') types.push(record['@type']);
    for (const entry of Object.values(record)) collectTypes(entry, types);
  }
}

function errorOf(run: () => void): SchemaMapperError {
  try {
    run();
  } catch (error) {
    if (error instanceof SchemaMapperError) return error;
    throw error;
  }
  throw new Error('Expected SchemaMapperError');
}

describe('identityBindingHash', () => {
  test('pins the present-intake preimage to a fixed vector', () => {
    expect(identityBindingHash(intake, persona.persona_id, geography, seedHex)).toBe(
      '5fc8b1ba7da44713027c4a1f7ce954a6e9428d8cb3105ae01b3ceecf7c98200d'
    );
  });

  test('pins the absent-intake preimage (canonical JSON null) to a fixed vector', () => {
    expect(identityBindingHash(null, persona.persona_id, geography, seedHex)).toBe(
      '4b9c998b71e1ee5c9049d1a78ade7f94f2110965b759179b8bdfeb5c80eec319'
    );
  });

  test('canonicalization ignores intake key order', () => {
    const shuffled = Object.fromEntries(Object.entries(intake).reverse()) as EntityIntake;
    expect(identityBindingHash(shuffled, persona.persona_id, geography, seedHex)).toBe(
      identityBindingHash(intake, persona.persona_id, geography, seedHex)
    );
  });
});

describe('renderSiteSchema', () => {
  for (const siteType of SITE_TYPES) {
    test('renders every ' + siteType + ' mapping cell into schema-valid output', () => {
      const siteSchema = renderAll(siteType);
      expect(siteSchema.site_id).toBe('fixture-site');
      expect(siteSchema.site_type).toBe(siteType);
      expect(validateOutput(siteSchema)).toBe(true);
      const sitemap = sitemaps[siteType];
      expect(Object.keys(siteSchema.pages).sort()).toEqual(sitemap.pages.map((p) => p.slug).sort());
      for (const sitemapPage of sitemap.pages) {
        const cell = mapping.cells[siteType][sitemapPage.page_kind];
        const entry = siteSchema.pages[sitemapPage.slug];
        expect(entry.template_id).toBe(cell.template_id);
        expect(entry.entities).toEqual(cell.entities);
        expect(entry.payload[0]['@type']).toBe(cell.top_entity);
      }
      const refs: string[] = [];
      collectRefs(siteSchema.pages, refs);
      expect(refs.length).toBeGreaterThan(0);
      for (const ref of refs) expect(ref.startsWith('content-weaver:')).toBe(true);
      const types: string[] = [];
      collectTypes(siteSchema.pages, types);
      expect(types).not.toContain('Review');
      expect(types).not.toContain('Person');
    });
  }

  test('local_qa topic_cluster and geo_cluster lead with CollectionPage (#50.3)', () => {
    const siteSchema = renderAll('local_qa');
    for (const slug of ['topic_cluster-one', 'geo_cluster-one']) {
      expect(siteSchema.pages[slug].payload[0]['@type']).toBe('CollectionPage');
      expect(siteSchema.pages[slug].payload[0]['@id']).toBe(siteBaseUrl + '/' + slug + '#webpage');
    }
  });

  test('partner_business binds NAP only from intake', () => {
    const siteSchema = renderAll('partner_business');
    const business = siteSchema.pages['home'].payload[0];
    expect(business['@type']).toBe('LocalBusiness');
    expect(business.telephone).toBe(intake.telephone);
    const address = business.address as Record<string, unknown>;
    expect(address.streetAddress).toBe(intake.streetAddress);
    expect(address.addressLocality).toBe(intake.addressLocality);
    expect(siteSchema._identity_binding_hash).toBe(identityBindingHash(intake, persona.persona_id, geography, seedHex));
  });

  test('service_area_only intake omits streetAddress from the emitted address', () => {
    const areaIntake: EntityIntake = { ...intake, address_mode: 'service_area_only', streetAddress: '' };
    const siteSchema = renderSiteSchema({
      siteType: 'partner_business',
      sitemap: sitemaps.partner_business,
      persona,
      intake: areaIntake,
      geography,
      seedHex,
      siteBaseUrl
    });
    const business = siteSchema.pages['home'].payload[0];
    const address = business.address as Record<string, unknown>;
    expect('streetAddress' in address).toBe(false);
    expect(address.addressLocality).toBe(areaIntake.addressLocality);
  });

  test('provider_review resolves provider.website from the dossier provider record', () => {
    const siteSchema = renderAll('review_or_comparison');
    const about = siteSchema.pages['provider_review-one'].payload[1].about as Record<string, unknown>;
    expect(about['@type']).toBe('LocalBusiness');
    expect(about.name).toBe('Copper State Rooter');
    expect(about.url).toBe('https://copper.example/');
  });

  test('local_qa answer author resolves to the client Organization without expert_name', () => {
    const siteSchema = renderAll('local_qa');
    const about = siteSchema.pages['about-one'].payload;
    const author = about.find((node) => node['@id'] === siteBaseUrl + '#answer-author');
    expect(author).toBeDefined();
    expect(author!['@type']).toBe('Organization');
    expect(author!.name).toBe(client.name);
    expect('jobTitle' in author!).toBe(false);
  });

  test('MAPPING_MISS names site_type and page_kind for an unknown cell', () => {
    const error = errorOf(() => {
      renderSiteSchema({
        siteType: 'partner_business',
        sitemap: sitemapFor('partner_business', [homePage(), page('article')]),
        persona,
        intake,
        geography,
        seedHex,
        siteBaseUrl
      });
    });
    expect(error.code).toBe('MAPPING_MISS');
    expect(error.details.site_type).toBe('partner_business');
    expect(error.details.page_kind).toBe('article');
  });

  test('MISSING_ENTITY_INTAKE when partner_business has no intake', () => {
    const error = errorOf(() => {
      renderSiteSchema({
        siteType: 'partner_business',
        sitemap: sitemaps.partner_business,
        persona,
        intake: null,
        geography,
        seedHex,
        siteBaseUrl
      });
    });
    expect(error.code).toBe('MISSING_ENTITY_INTAKE');
  });

  test('MISSING_TOKEN when a service_city page carries no city', () => {
    const error = errorOf(() => {
      renderSiteSchema({
        siteType: 'partner_business',
        sitemap: sitemapFor('partner_business', [homePage(), page('service_city')]),
        persona,
        intake,
        geography,
        seedHex,
        siteBaseUrl
      });
    });
    expect(error.code).toBe('MISSING_TOKEN');
    expect(error.details.token).toBe('page.locality');
  });

  test('SITEMAP_MISSING_PROVIDER_NAME when provider_review lacks provider_name', () => {
    const error = errorOf(() => {
      renderSiteSchema({
        siteType: 'review_or_comparison',
        sitemap: sitemapFor('review_or_comparison', [homePage(), page('provider_review')]),
        persona,
        intake: null,
        geography,
        seedHex,
        siteBaseUrl,
        providers
      });
    });
    expect(error.code).toBe('SITEMAP_MISSING_PROVIDER_NAME');
  });

  test('MISSING_TOKEN when the dossier has no record for provider_name', () => {
    const error = errorOf(() => {
      renderSiteSchema({
        siteType: 'review_or_comparison',
        sitemap: sitemaps.review_or_comparison,
        persona,
        intake: null,
        geography,
        seedHex,
        siteBaseUrl,
        providers: []
      });
    });
    expect(error.code).toBe('MISSING_TOKEN');
    expect(error.details.token).toBe('provider.website');
  });

  test('local_qa answer author resolves to the expert Person with jobTitle when expert_name and expert_title are set', () => {
    const siteSchema = renderSiteSchema({
      siteType: 'local_qa',
      sitemap: sitemaps.local_qa,
      persona,
      intake: null,
      geography,
      seedHex,
      siteBaseUrl,
      client: { name: client.name, primary_site: client.primary_site, expert_name: 'Jane Expert', expert_title: 'Senior Advisor' }
    });
    const questionPages = Object.values(siteSchema.pages).filter((entry) => entry.page_kind === 'question_detail');
    expect(questionPages.length).toBeGreaterThan(0);
    for (const questionPage of questionPages) {
      const qaPage = questionPage.payload.find((node) => node['@type'] === 'QAPage');
      expect(qaPage).toBeDefined();
      const question = qaPage!.mainEntity as Record<string, unknown>;
      const answer = question.acceptedAnswer as Record<string, unknown>;
      const author = answer.author as Record<string, unknown>;
      expect(author['@type']).toBe('Person');
      expect(author.name).toBe('Jane Expert');
      expect(author.jobTitle).toBe('Senior Advisor');
    }
    const aboutAuthor = siteSchema.pages['about-one'].payload.find((node) => node['@id'] === siteBaseUrl + '#answer-author');
    expect(aboutAuthor).toBeDefined();
    expect(aboutAuthor!['@type']).toBe('Person');
    expect(aboutAuthor!.name).toBe('Jane Expert');
    expect(aboutAuthor!.jobTitle).toBe('Senior Advisor');
  });

  test('local_qa answer author is a Person without jobTitle when expert_name is set without expert_title', () => {
    const siteSchema = renderSiteSchema({
      siteType: 'local_qa',
      sitemap: sitemaps.local_qa,
      persona,
      intake: null,
      geography,
      seedHex,
      siteBaseUrl,
      client: { name: client.name, primary_site: client.primary_site, expert_name: 'Jane Expert' }
    });
    const qaPage = siteSchema.pages['question_detail-one'].payload.find((node) => node['@type'] === 'QAPage');
    expect(qaPage).toBeDefined();
    const question = qaPage!.mainEntity as Record<string, unknown>;
    const answer = question.acceptedAnswer as Record<string, unknown>;
    const author = answer.author as Record<string, unknown>;
    expect(author['@type']).toBe('Person');
    expect(author.name).toBe('Jane Expert');
    expect('jobTitle' in author).toBe(false);
    const aboutAuthor = siteSchema.pages['about-one'].payload.find((node) => node['@id'] === siteBaseUrl + '#answer-author');
    expect(aboutAuthor).toBeDefined();
    expect(aboutAuthor!['@type']).toBe('Person');
    expect(aboutAuthor!.name).toBe('Jane Expert');
    expect('jobTitle' in aboutAuthor!).toBe(false);
  });
});

describe('purity gates over injected sources', () => {
  const injectedMapping: MappingFile = {
    site_types: ['local_qa'],
    cells: {
      local_qa: {
        about: { template_id: 'injected-about', top_entity: 'Organization', entities: ['Organization'] }
      }
    },
    forbidden_entities_per_site_type: {
      local_qa: [{ type: 'LocalBusiness', scope: 'any_depth', exceptions: [] }]
    }
  };

  function injectedTemplate(graph: Record<string, unknown>[]): SchemaTemplate {
    return { template_id: 'injected-about', page_kind: 'about', '@graph': graph };
  }

  function renderInjected(graph: Record<string, unknown>[]) {
    return renderSiteSchemaFromSources({
      siteType: 'local_qa',
      sitemap: sitemapFor('local_qa', [page('about')]),
      persona,
      intake: null,
      geography,
      seedHex,
      siteBaseUrl,
      sources: {
        mapping: injectedMapping,
        templates: { 'injected-about': injectedTemplate(graph) },
        outputSchema: readJson<Record<string, unknown>>(path.join(schemaSkillDir, 'schema.schema.json'))
      }
    });
  }

  test('TYPE_PURITY_POSITIVE when no payload node matches the cell top_entity', () => {
    const error = errorOf(() => {
      renderInjected([
        { '@type': 'WebPage', '@id': 'https://satellite.example/about-one#webpage' }
      ]);
    });
    expect(error.code).toBe('TYPE_PURITY_POSITIVE');
    expect(error.details.top_entity).toBe('Organization');
  });

  test('TYPE_PURITY_NEGATIVE on a Review node anywhere in the payload', () => {
    const error = errorOf(() => {
      renderInjected([
        { '@type': 'Organization', '@id': 'https://satellite.example#publisher' },
        { '@type': 'WebPage', '@id': 'https://satellite.example/about-one#webpage', about: { '@type': 'Review', name: 'x' } }
      ]);
    });
    expect(error.code).toBe('TYPE_PURITY_NEGATIVE');
    expect(error.details.type).toBe('Review');
  });

  test('TYPE_PURITY_NEGATIVE on a Person node anywhere in the payload', () => {
    const error = errorOf(() => {
      renderInjected([
        { '@type': 'Organization', '@id': 'https://satellite.example#publisher' },
        { '@type': 'Person', '@id': 'https://satellite.example/about-one#person' }
      ]);
    });
    expect(error.code).toBe('TYPE_PURITY_NEGATIVE');
    expect(error.details.type).toBe('Person');
  });

  test('TYPE_PURITY_NEGATIVE on a mapping-forbidden LocalBusiness node', () => {
    const error = errorOf(() => {
      renderInjected([
        { '@type': 'Organization', '@id': 'https://satellite.example#publisher' },
        { '@type': 'LocalBusiness', '@id': 'https://satellite.example/about-one#business' }
      ]);
    });
    expect(error.code).toBe('TYPE_PURITY_NEGATIVE');
    expect(error.details.type).toBe('LocalBusiness');
  });

  test('SCHEMA_INVALID when a node type is outside the curated enum', () => {
    const error = errorOf(() => {
      renderInjected([
        { '@type': 'Organization', '@id': 'https://satellite.example#publisher' },
        { '@type': 'Bogus', '@id': 'https://satellite.example/about-one#bogus' }
      ]);
    });
    expect(error.code).toBe('SCHEMA_INVALID');
  });
});

describe('hashIndex sharing', () => {
  test('exactly one hashIndex function exists and it lives in generate-persona.ts', () => {
    const claudeRoot = path.join(skillRoot, '..', '..');
    const matches: string[] = [];
    const stack = [claudeRoot];
    while (stack.length > 0) {
      const dir = stack.pop()!;
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.name === 'node_modules' || entry.name === '.temp') continue;
        const entryPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          stack.push(entryPath);
          continue;
        }
        if (!entry.name.endsWith('.ts')) continue;
        const rel = path.relative(claudeRoot, entryPath);
        if (rel.split(path.sep).includes('test')) continue;
        if (/function hashIndex\s*\(/.test(fs.readFileSync(entryPath, 'utf8'))) matches.push(entryPath);
      }
    }
    expect(matches).toEqual([path.join(claudeRoot, 'skills', 'arch-define-entity', 'scripts', 'generate-persona.ts')]);
    const mapperSource = fs.readFileSync(path.join(skillRoot, 'scripts', 'schema-mapper.ts'), 'utf8');
    expect(mapperSource).not.toMatch(/function hashIndex\s*\(/);
    const use = mapperSource.match(/hashIndex/g);
    if (use !== null) {
      expect(mapperSource).toMatch(/import\s*\{[^}]*\bhashIndex\b[^}]*\}\s*from\s*['"][^'"]*generate-persona['"]/);
    }
  });
});
