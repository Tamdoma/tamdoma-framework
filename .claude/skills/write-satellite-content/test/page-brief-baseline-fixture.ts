// Shared fixture network for the page-brief byte-for-byte baseline
// (page-brief-construction criterion 5). Imported by the test in
// prepare-briefs.test.ts and by the throwaway generator that produced the
// snapshot under test/fixtures/page-brief-baseline/ at the leaf's base.
// No bun:test imports so a plain `bun` script can reuse it.
//
// Two build shapes on one run: site-1 and site-3 are open-cycle sites with
// no ideas and no weave manifest (the whole-sitemap path), site-2 carries a
// pending new_article and a pending dilutor_refresh (the update path, which
// also emits the dilutor-choice brief).

import * as fs from 'node:fs';
import * as path from 'node:path';
import { serializeMarkdownDocument } from '../scripts/content-weaver-contract';
import { writeDirectionForSite } from './direction-fixture';

const WORKTREE = path.resolve(import.meta.dir, '..', '..', '..', '..');
const FIXTURE_CONFIG = path.join(
  WORKTREE,
  '.claude/workspaces/seo/satellite-network/test/fixture-network/control/satellite-network-config.json'
);
const NETWORK_ID = 'prep-test-2026-01';

const OLD_URL = 'https://old.example/res';
const NEW_A = 'https://new.example/a';

export interface BaselineRepo {
  root: string;
  control: string;
  artifact: string;
}

function hash(seed: string): string {
  return seed.replace(/[^0-9a-f]/g, 'a').padEnd(64, '0').slice(0, 64);
}

function writeJson(file: string, value: unknown): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
}

function writeFile(file: string, content: string): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

const PERSONA = {
  _schema_version: '1.1.0',
  persona_id: '53ce30a66442f058',
  business_name: 'Tucson Plumbing Notes',
  brand_archetype: 'luxury',
  temperament: 'warm',
  tone_of_voice: 'Tucson Plumbing Notes sounds approachable, steady, and reassuring.',
  writing_instructions: 'Write as Tucson Plumbing Notes: favor grounded explanations and concrete service details.',
  voice_seed: {
    sentence_length_band: { min: 7, max: 24, target_mean: 13, target_variance: 3 },
    formality: 3,
    signature_transitions: ['in practical terms, the evidence points to', 'on the ground, the choice often turns on', 'for day to day decisions, the next point is', 'when comparing options, the useful distinction is', 'with that context, the local signal is', 'from the reader side, the service angle is', 'after the basics, the working test is'],
    banned_transitions: ['in conclusion, it goes without saying', 'in a world where, readers should remember', 'at the end of the day, this solution unlocks', 'the key takeaway is, one must consider', 'worth noting, this cannot be ignored', 'needless to say, this is a game changer', 'it is important to mention, there are many factors'],
    sensory_preference: 'mixed',
    clause_depth_target: 1
  },
  editorial_identity: {
    identity_id: 'ed-01',
    site_reason: 'Help Tucson homeowners compare plumbing work.',
    topic_focus: 'Residential plumbing repair and maintenance',
    research_method: 'Permit records and provider documentation',
    voice: 'Plain-spoken local explainer',
    about_title: 'The Tucson Crew Behind The Wrench'
  }
};

interface BaselinePage {
  slug: string;
  page_kind: string;
  display_title: string;
  url_path?: string;
  subject?: string;
  parent_url_path?: string;
  contact_pair?: { field_profile: string; layout: string };
  providers?: string[];
  provider_name?: string;
}

function writeSite(repo: BaselineRepo, siteId: string, siteType: string, pages: BaselinePage[]): void {
  const root = path.join(repo.artifact, siteId);
  writeJson(path.join(root, '01-persona/persona.json'), PERSONA);
  writeJson(path.join(root, '02-schema/schema.json'), { pages: {} });
  writeJson(path.join(root, '03-ia/sitemap.json'), {
    _schema_version: '0.1.0',
    site_id: siteId,
    site_type: siteType,
    niche: 'plumbing',
    geography: { city: 'Tucson', region: 'AZ', country: 'US' },
    seed: 'seed-' + siteId,
    pages: pages.map((p) => ({
      url_path: p.url_path ?? '/' + p.slug,
      slug: p.slug,
      page_kind: p.page_kind,
      parent_url_path: p.page_kind === 'home' ? null : (p.parent_url_path ?? '/'),
      display_title: p.display_title,
      depth: p.page_kind === 'home' ? 0 : (p.url_path ?? '/' + p.slug).split('/').length - 1,
      ...(p.subject === undefined ? {} : { subject: p.subject }),
      ...(p.providers === undefined ? {} : { providers: p.providers }),
      ...(p.provider_name === undefined ? {} : { provider_name: p.provider_name }),
      ...(p.contact_pair === undefined ? {} : { contact_pair: p.contact_pair })
    }))
  });
  writeDirectionForSite(repo.artifact, siteId);
}

// Footer placement: every page carries a renderer-owned footer link.
function writeFooterPlan(repo: BaselineRepo, siteId: string, pages: BaselinePage[]): void {
  writeJson(path.join(repo.artifact, siteId, '04-content/link-plan.json'), {
    schema_version: '0.2.0',
    site_id: siteId,
    mode: 'production',
    generated_at: '2026-09-01T00:00:00Z',
    client_url: 'https://client.example/',
    site_placement: 'footer',
    total_pages: pages.length,
    anchor_summary: { branded: 1, partial_match: 0, naked: 0, exact_match: 0 },
    pages: pages.map((p) => ({
      slug: p.slug,
      page_kind: p.page_kind,
      client_link: { url: 'https://client.example/', anchor_type: 'branded', anchor_text: 'Client Home', position: 'footer' },
      cross_links: []
    }))
  });
}

// Rank placement for the site carrying the topn page: the planned page
// holds the one body link.
function writeRankPlan(repo: BaselineRepo, siteId: string, pages: BaselinePage[], rankSlug: string): void {
  writeJson(path.join(repo.artifact, siteId, '04-content/link-plan.json'), {
    schema_version: '0.2.0',
    site_id: siteId,
    mode: 'production',
    generated_at: '2026-09-01T00:00:00Z',
    client_url: 'https://client.example/',
    site_placement: 'rank',
    rank_topn_slug: rankSlug,
    total_pages: pages.length,
    anchor_summary: { branded: 1, partial_match: 0, naked: 0, exact_match: 0 },
    pages: pages.map((p) => ({
      slug: p.slug,
      page_kind: p.page_kind,
      ...(p.slug === rankSlug
        ? { client_link: { url: 'https://client.example/', anchor_type: 'branded', anchor_text: 'Client Home', position: 'body' } }
        : {}),
      cross_links: []
    }))
  });
}

function writeDilutors(repo: BaselineRepo, siteId: string, pages: BaselinePage[]): void {
  writeJson(path.join(repo.artifact, siteId, '04-content/dilutors.json'), {
    schema_version: '0.1.0',
    site_id: siteId,
    mode: 'production',
    generated_at: '2026-09-01T00:00:00Z',
    dilutor_count_range: { min: 1, max: 1 },
    pages: pages.map((p) => ({
      slug: p.slug,
      dilutors: [{ url: 'https://dilutor.example/' + p.slug, title: 'Dilutor ' + p.slug, source: 'fresh', verified_at: '2026-09-01T00:00:00Z' }]
    }))
  });
}

export function writeBaselineNetwork(repo: BaselineRepo): void {
  // Config: three Tucson sites; site-1 carries supplied_facts.
  const template = JSON.parse(fs.readFileSync(FIXTURE_CONFIG, 'utf8')) as Record<string, unknown>;
  const siteTemplate = (template.sites as Record<string, unknown>[])[0];
  writeJson(path.join(repo.control, 'satellite-network-config.json'), {
    ...template,
    network_id: NETWORK_ID,
    sites: ['site-1', 'site-2', 'site-3'].map((id) => ({
      ...siteTemplate,
      site_id: id,
      target_city: 'Tucson',
      region: 'AZ',
      domain: { mode: 'new', preferred_name: id.replace('-', '') + '.example' },
      ...(id === 'site-1' ? { supplied_facts: { author_name: 'Marta Voss' } } : {})
    })),
    per_site_overrides: []
  });

  // Pools + providers: the Tucson geography gives every brief a
  // provider_context and client_name, and feeds the topn window.
  const pools = path.join(repo.artifact, '00-network/pools');
  fs.mkdirSync(path.join(pools, 'slug-pools'), { recursive: true });
  writeJson(path.join(pools, 'name-topics.json'), { topics: ['Drain Notes', 'Pipe Guides'] });
  writeJson(path.join(pools, 'qa-questions.json'), {
    questions: [{ question: 'Why does water hammer happen?', slug: 'why-does-water-hammer-happen', group: 'Pipes' }]
  });
  writeJson(path.join(pools, 'qa-topics.json'), { topics: ['Pipe Repair'] });
  writeJson(path.join(pools, 'neighborhoods/tucson-az.json'), { neighborhoods: ['Downtown', 'Midtown', 'Northside', 'Oldtown'] });
  writeJson(path.join(pools, 'qa-geo-scopes/tucson-az.json'), { scopes: ['Citywide', 'Central'] });
  writeJson(path.join(pools, 'page-records.json'), { _schema_version: '1.0.0', records: [], sources: [] });
  writeJson(path.join(repo.artifact, '00-network/providers.json'), {
    _schema_version: '1.0.0',
    network_id: NETWORK_ID,
    active: true,
    client: { name: 'Client Co', website: 'https://client.example/' },
    geographies: [{
      target_city: 'Tucson',
      providers: [
        { name: 'Client Co', website: { value: 'https://client.example/', source_url: 'https://src.example/1', observed_at: '2026-09-01' }, city: { value: 'Tucson', source_url: 'https://src.example/1', observed_at: '2026-09-01' }, google_rating: { value: 5, source_url: 'https://src.example/1', observed_at: '2026-09-01' }, google_review_count: null, google_business_profile: null, facts: [] },
        { name: 'Rival Air', website: { value: 'https://rival.example/', source_url: 'https://src.example/2', observed_at: '2026-09-01' }, city: { value: 'Tucson', source_url: 'https://src.example/2', observed_at: '2026-09-01' }, google_rating: { value: 4, source_url: 'https://src.example/2', observed_at: '2026-09-01' }, google_review_count: null, google_business_profile: null, facts: [] }
      ],
      ranking: {
        criterion: 'google_rating',
        direction: 'desc',
        evidence: [
          { provider: 'Client Co', value: 5, source_url: 'https://src.example/1', observed_at: '2026-09-01' },
          { provider: 'Rival Air', value: 4, source_url: 'https://src.example/2', observed_at: '2026-09-01' }
        ],
        order: ['Client Co', 'Rival Air']
      }
    }]
  });
  // Citations and topic facts widen the allowlist and topic_facts paths.
  writeJson(path.join(repo.artifact, '00-network/citations.json'), [
    { url: 'https://dilutor.example/guide-01', title: 'Dilutor guide-01', publisher: 'Fixture Publisher' },
    { url: 'https://citation.example/other', title: 'Other citation', publisher: 'Other Publisher' }
  ]);
  writeJson(path.join(repo.artifact, '00-network/topic-facts.json'), {
    _schema_version: '1.0.0',
    network_id: NETWORK_ID,
    generated_at: '2026-10-23T00:00:00Z',
    binding: {
      config_sha256: hash('tf-config'),
      pages_sha256: hash('tf-pages'),
      citations_sha256: hash('tf-citations'),
      captures_sha256: hash('tf-captures')
    },
    pages: [{
      site_id: 'site-1',
      slug: 'guide-01',
      page_kind: 'article',
      display_title: 'Guide One',
      facts: [{
        id: '0123456789abcdef',
        excerpt: 'A fixture fact excerpt.',
        source_url: 'https://facts.example/one',
        publisher: 'Fact Publisher',
        observed_at: '2026-10-23T00:00:00Z',
        capture_sha256: 'a'.repeat(64)
      }]
    }, {
      // research-sourced-facts criterion 3: one comparison page with a fact,
      // so the brief path proves facts reach a comparison brief.
      site_id: 'site-3',
      slug: 'tankless-vs-tank',
      page_kind: 'comparison',
      display_title: 'Tankless vs Tank Water Heaters',
      facts: [{
        id: 'fedcba9876543210',
        excerpt: 'A comparison fact excerpt.',
        source_url: 'https://facts.example/two',
        publisher: 'Comparison Publisher',
        observed_at: '2026-10-23T00:00:00Z',
        capture_sha256: 'b'.repeat(64)
      }]
    }]
  });

  // site-1: info_or_blog whole-sitemap build with subject, hub children and
  // a contact_pair row.
  const site1Pages: BaselinePage[] = [
    { slug: 'home', page_kind: 'home', display_title: 'Home', url_path: '/' },
    { slug: 'guide-01', page_kind: 'article', display_title: 'Guide One', subject: 'tankless water heaters' },
    { slug: 'topics', page_kind: 'topic_hub', display_title: 'Topics' },
    { slug: 'topic-child', page_kind: 'article', display_title: 'Topic Child', url_path: '/topics/topic-child', parent_url_path: '/topics' },
    { slug: 'about', page_kind: 'about', display_title: 'About' },
    { slug: 'contact', page_kind: 'contact', display_title: 'Contact', contact_pair: { field_profile: 'basic', layout: 'stacked' } }
  ];
  writeSite(repo, 'site-1', 'info_or_blog', site1Pages);
  writeFooterPlan(repo, 'site-1', site1Pages);
  writeDilutors(repo, 'site-1', site1Pages);

  // site-3: review_or_comparison whole-sitemap build carrying the planned
  // topn page, which draws the assigned ranked window.
  const site3Pages: BaselinePage[] = [
    { slug: 'home', page_kind: 'home', display_title: 'Home', url_path: '/' },
    { slug: 'top-a', page_kind: 'topn_list', display_title: 'Top A', providers: ['Client Co', 'Rival Air'] },
    { slug: 'prov-review', page_kind: 'provider_review', display_title: 'Provider Review', provider_name: 'Rival Air' },
    { slug: 'tankless-vs-tank', page_kind: 'comparison', display_title: 'Tankless vs Tank Water Heaters', subject: 'tankless vs tank water heaters' },
    { slug: 'about', page_kind: 'about', display_title: 'About' },
    { slug: 'contact', page_kind: 'contact', display_title: 'Contact', contact_pair: { field_profile: 'basic', layout: 'stacked' } }
  ];
  writeSite(repo, 'site-3', 'review_or_comparison', site3Pages);
  writeRankPlan(repo, 'site-3', site3Pages, 'top-a');
  writeDilutors(repo, 'site-3', site3Pages);

  // site-2: idea-driven site. One committed page supplies the swap source.
  const site2Pages: BaselinePage[] = [
    { slug: 'home', page_kind: 'home', display_title: 'Home', url_path: '/' },
    { slug: 'guide-01', page_kind: 'article', display_title: 'Guide One' },
    { slug: 'about', page_kind: 'about', display_title: 'About' }
  ];
  writeSite(repo, 'site-2', 'info_or_blog', site2Pages);
  writeFooterPlan(repo, 'site-2', site2Pages);
  writeDilutors(repo, 'site-2', site2Pages);
  const guideBody = 'Guide body.\n\nSee [Old Resource](' + OLD_URL + ') for the reference.\n';
  writeFile(
    path.join(repo.artifact, 'site-2', '04-content/pages/guide-01.md'),
    serializeMarkdownDocument({
      slug: 'guide-01',
      kind: 'article',
      _schema_version: '2.0.0',
      title: 'Guide One',
      meta_description: 'Description for guide-01',
      schema_payload_path: '02-schema/schema.json',
      url_path: '/guide-01',
      _weaver_seed: 'seed',
      _weaver_skill_version: '0.1.0',
      _weave_run_id: 'run-1'
    }, guideBody)
  );
  writeJson(path.join(repo.artifact, 'site-2', '04-content/weave-manifest.json'), {
    _schema_version: '1.0.0',
    site_id: 'site-2',
    placed_dilutor_urls: [],
    pages: [{ slug: 'guide-01' }]
  });

  // Ledger: one open cycle. site-1 and site-3 have empty idea lists and no
  // weave manifest, so prep takes its whole-sitemap path; site-2 resolves a
  // pending new_article and a pending ungrouped dilutor_refresh.
  const cycleSite = (siteId: string, ideas: Record<string, unknown>[]): Record<string, unknown> => ({
    site_id: siteId,
    state: 'open',
    suggestions_sha256: hash('suggestions-' + siteId),
    baseline_revision: hash('rev-' + siteId),
    baseline_dist_tree_hash: hash('dist-' + siteId),
    ideas
  });
  writeJson(path.join(repo.control, 'ledger.json'), {
    _schema_version: '0.4.0',
    network_id: NETWORK_ID,
    config_hash: 'confighash',
    current_state: 'live',
    created_at: '2026-09-01T00:00:00Z',
    updated_at: '2026-09-01T00:00:00Z',
    sites: ['site-1', 'site-2', 'site-3'].map((id) => ({
      site_id: id,
      site_type: 'info_or_blog',
      current_state: 'live',
      artifact_root: 'seo/satellite-network/' + NETWORK_ID + '/' + id,
      domain: { mode: 'new', name: id.replace('-', '') + '.example', status: 'purchased' },
      drip_state: 'pending',
      drip_last_run_ts: null,
      last_updated_at: '2026-09-01T00:00:00Z'
    })),
    phase_log: [],
    drip_history: null,
    teardown: null,
    indexing: null,
    operator_intents: null,
    update_cycles: [{
      cycle_id: 'cycle-1',
      opened_at: '2026-09-02T00:00:00Z',
      sites: [
        cycleSite('site-1', []),
        cycleSite('site-3', []),
        cycleSite('site-2', [
          { idea: { kind: 'new_article', idea_id: 'idea-n1', slug: 'fresh-topic', title: 'Fresh Topic', page_kind: 'article', subject: 'tankless maintenance', group: 'Pipes', rationale: 'fresh' }, outcome: { status: 'pending' }, planned_slug: null },
          { idea: { kind: 'dilutor_refresh', idea_id: 'idea-d1', replace_url: OLD_URL, candidate_urls: [NEW_A] }, outcome: { status: 'pending' }, planned_slug: null }
        ])
      ],
      gate_intent: null
    }]
  });
}
