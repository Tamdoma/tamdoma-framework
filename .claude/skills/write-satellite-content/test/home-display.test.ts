// home-display sidecar: schema parse (criterion 1), the shared field check
// (criterion 2) and the check-home-display gate script. The writer-facing
// display copy rule and its once-per-context delivery live in
// display-copy-rule-context.test.ts. Fixtures are hand-written boundary
// inputs; no paid launch (standing design).
import { describe, expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  assertHomeDisplayField,
  homeDisplayFieldErrors,
  parseHomeDisplay,
} from '../scripts/home-display';
import {
  buildReviewProperNounAllowlist,
  loadProvidersDossier,
  type ClaimBinding,
  type DossierGeography,
} from '../scripts/content-weaver-contract';
import { main as checkMain } from '../scripts/check-home-display';
import { runMain } from './run-in-process';

const WORKTREE = path.resolve(import.meta.dir, '..', '..', '..', '..');
const PROVIDERS = path.join(WORKTREE, '.claude/skills/write-satellite-content/test/fixtures/providers.json');

// The dossier fixture predates the google_business_profile key; normalize to
// the post-D9 required-null shape like review-page-contracts.test.ts withGbp.
function withGbp<T>(dossier: T): T {
  for (const geography of (dossier as { geographies: { providers: Record<string, unknown>[] }[] }).geographies) {
    for (const provider of geography.providers) {
      if (!('google_business_profile' in provider)) {
        provider.google_business_profile = null;
      }
    }
  }
  return dossier;
}

function loadDossier(file: string): ReturnType<typeof loadProvidersDossier> {
  return loadProvidersDossier(writeTempJson('providers', withGbp(JSON.parse(fs.readFileSync(file, 'utf8')))));
}

const tmpJsons: string[] = [];
function writeTempJson(kind: string, value: unknown): string {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), kind + '-')), 'providers.json');
  tmpJsons.push(path.dirname(file));
  fs.writeFileSync(file, JSON.stringify(value, null, 2));
  return file;
}

const DOSSIER = loadDossier(PROVIDERS);
const GEO: DossierGeography = DOSSIER.geographies[0];

const RATING_BINDING: ClaimBinding = {
  claim: 'rated 4.9',
  provider: 'Sunward Air',
  dossier_ref: { kind: 'google_rating', key: 'google_rating' },
  source_url: 'https://phoenix-reviews.example/sunward-air',
  observed_at: '2026-09-01'
};

const FACT_BINDING: ClaimBinding = {
  claim: 'answers emergency calls in an average of 3 hours',
  provider: 'Sunward Air',
  dossier_ref: {
    kind: 'fact',
    key: 'Average emergency response time of 3 hours across Phoenix service calls'
  },
  source_url: 'https://phoenix-reviews.example/sunward-air/response',
  observed_at: '2026-09-01'
};

function field(text: string, claims: ClaimBinding[] = []) {
  return { text, claims };
}

function display(headline: { text: string; claims?: ClaimBinding[] }, lines: { text: string; claims?: ClaimBinding[] }[] = []) {
  return {
    schema_version: 1,
    headline,
    lines: lines.map((line) => ({ text: line.text, claims: line.claims ?? [] }))
  };
}

// Unit context: the real dossier geography plus the allowlist the verify
// context builder produces for it (client name and Phoenix are inside).
const CTX = {
  allowlist: buildReviewProperNounAllowlist(GEO, null),
  geography: GEO
};

describe('parseHomeDisplay', () => {
  test('accepts the schema-1 shape: headline plus zero to three lines', () => {
    const value = display(field('Plain local headline'), [field('First short line')]);
    const parsed = parseHomeDisplay(value, 'site-1');
    expect(parsed.schema_version).toBe(1);
    expect(parsed.headline.text).toBe('Plain local headline');
    expect(parsed.lines).toHaveLength(1);
    expect(parseHomeDisplay(display(field('h')), 'site-1').lines).toHaveLength(0);
    expect(
      parseHomeDisplay(display(field('h'), [field('a'), field('b'), field('c')]), 'site-1').lines
    ).toHaveLength(3);
  });

  test('rejects wrong schema_version, missing headline and a malformed claim; four lines validate', () => {
    expect(() => parseHomeDisplay({ ...display(field('h')), schema_version: 2 }, 'site-1')).toThrow(/HOME_DISPLAY_INVALID/);
    expect(() => parseHomeDisplay({ schema_version: 1, lines: [] }, 'site-1')).toThrow(/HOME_DISPLAY_INVALID/);
    // satellite-spread-copy: the three-line cap is dropped — a fourth line validates.
    expect(
      parseHomeDisplay(display(field('h'), [field('a'), field('b'), field('c'), field('d')]), 'site-1').lines
    ).toHaveLength(4);
    const badClaim = display(field('h'), [{ text: 'rated 4.9', claims: [{ claim: 'x', provider: 'Sunward Air' } as unknown as ClaimBinding] }]);
    expect(() => parseHomeDisplay(badClaim, 'site-1')).toThrow(/HOME_DISPLAY_INVALID/);
  });

  test('rejects a blank headline — it is the rendered page title', () => {
    for (const text of ['', '   ', '\n']) {
      expect(() => parseHomeDisplay(display(field(text)), 'site-1')).toThrow(/HOME_DISPLAY_INVALID/);
    }
  });
});

describe('assertHomeDisplayField', () => {
  test('a field holding an unknown proper noun is rejected naming the term', () => {
    const errors = homeDisplayFieldErrors(field('Trust Acme Consolidated for air care'), CTX);
    expect(errors.some((e) => e.code === 'UNKNOWN_PROPER_NOUN' && e.detail.includes('Acme Consolidated'))).toBe(true);
    expect(() => assertHomeDisplayField(field('Trust Acme Consolidated for air care'), CTX)).toThrow(/UNKNOWN_PROPER_NOUN/);
  });

  // page-noun-builder criterion 4: display fields are judged as prose, so a
  // markdown-shaped line inside a field is still scanned, unlike a body
  // heading which the shared scan skips.
  test('a heading-shaped field is judged as prose and rejected', () => {
    const errors = homeDisplayFieldErrors(field('## Acme Consolidated'), CTX);
    expect(errors.some((e) => e.code === 'UNKNOWN_PROPER_NOUN' && e.detail.includes('Acme Consolidated'))).toBe(true);
  });

  test('a printed dossier number with no binding is rejected CLAIM_BINDING_MISSING', () => {
    const errors = homeDisplayFieldErrors(field('Rated 4.9 by local reviewers'), CTX);
    expect(errors.some((e) => e.code === 'CLAIM_BINDING_MISSING')).toBe(true);
  });

  test('a binding naming a fact the dossier does not know is rejected CLAIM_BINDING_UNKNOWN_FACT', () => {
    const bad: ClaimBinding = {
      claim: 'rated 4.9',
      provider: 'Sunward Air',
      dossier_ref: { kind: 'fact', key: 'Invented fact no dossier carries' },
      source_url: 'https://phoenix-reviews.example/sunward-air',
      observed_at: '2026-09-01'
    };
    const errors = homeDisplayFieldErrors(field('Rated 4.9 by local reviewers', [bad]), CTX);
    expect(errors.some((e) => e.code === 'CLAIM_BINDING_UNKNOWN_FACT')).toBe(true);
  });

  test('a sourced field with valid evidence is accepted', () => {
    expect(() =>
      assertHomeDisplayField(field('Rated 4.9 by Phoenix reviewers', [RATING_BINDING]), CTX)
    ).not.toThrow();
    expect(homeDisplayFieldErrors(field('Rated 4.9 by Phoenix reviewers', [RATING_BINDING]), CTX)).toEqual([]);
  });

  test('a non-dossier number needs no binding: the scan covers dossier numbers only', () => {
    expect(homeDisplayFieldErrors(field('Serving the area for 12 seasons'), CTX)).toEqual([]);
  });

  // inline-claim-credit (1a, criterion 5): display fields share the body
  // digit scan — letters and letter-led hyphens shield dossier numbers, a
  // standalone dossier figure still demands a binding.
  test('display-field digit rules match the body scan: letter-attached digits exempt, standalone fails', () => {
    expect(homeDisplayFieldErrors(field('serving glp-3 members'), CTX)).toEqual([]);
    expect(homeDisplayFieldErrors(field('NATE-15 certified crew'), CTX)).toEqual([]);
    const errors = homeDisplayFieldErrors(field('Serving 15 neighborhoods'), CTX);
    expect(errors.some((e) => e.code === 'CLAIM_BINDING_MISSING')).toBe(true);
  });

  // satellite-writer-contract: a web address printed as text is advice —
  // the raw-URL clause leaves the copy rule, so a plain-text address passes.
  test('a web address printed as text passes', () => {
    expect(homeDisplayFieldErrors(field('service notes live at https://permits.example/tucson'), CTX)).toEqual([]);
    expect(() => assertHomeDisplayField(field('service notes live at https://permits.example/tucson'), CTX)).not.toThrow();
  });

  test('a link inside a field is rejected DISPLAY_LINK_FORBIDDEN', () => {
    const errors = homeDisplayFieldErrors(field('See [our page](https://client.example/)'), CTX);
    expect(errors.some((e) => e.code === 'DISPLAY_LINK_FORBIDDEN')).toBe(true);
  });

  test('an image inside a field is rejected DISPLAY_LINK_FORBIDDEN', () => {
    const errors = homeDisplayFieldErrors(field('![Acme Consolidated](/logo.png)'), CTX);
    expect(errors).toContainEqual({ code: 'DISPLAY_LINK_FORBIDDEN', detail: 'Acme Consolidated -> /logo.png' });
  });
});

describe('check-home-display gate', () => {
  function makeSite(opts: { sidecar?: unknown; sidecarRaw?: string }): { root: string; config: string; networkRoot: string; providers: string; artifact: string } {
    const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'home-display-')));
    const artifact = path.join(root, 'seo/satellite-network/gate-net');
    const site = path.join(artifact, 'site-1');
    fs.mkdirSync(path.join(site, '04-content'), { recursive: true });
    fs.mkdirSync(path.join(site, '01-persona'), { recursive: true });
    fs.mkdirSync(path.join(site, '03-ia'), { recursive: true });
    const config = path.join(root, 'satellite-network-config.json');
    fs.writeFileSync(config, JSON.stringify({
      _schema_version: '0.4.0',
      network_id: 'gate-net',
      sites: [{ site_id: 'site-1', target_city: 'Phoenix' }],
      per_site_overrides: []
    }, null, 2));
    const providers = path.join(artifact, '00-network', 'providers.json');
    fs.mkdirSync(path.dirname(providers), { recursive: true });
    fs.writeFileSync(providers, JSON.stringify(withGbp(JSON.parse(fs.readFileSync(PROVIDERS, 'utf8'))), null, 2));
    fs.writeFileSync(path.join(site, '03-ia', 'sitemap.json'), JSON.stringify({
      _schema_version: '0.1.0',
      site_id: 'site-1',
      site_type: 'info_or_blog',
      niche: 'fixture',
      geography: { city: 'Phoenix', region: 'AZ', country: 'US' },
      seed: 'seed',
      pages: [{ url_path: '/', slug: 'home', page_kind: 'home', parent_url_path: null, display_title: 'Home', depth: 0 }]
    }, null, 2));
    // Same persona shape verify-network.test.ts writePersona passes
    // arch-define-entity/data/persona.schema.json with.
    fs.writeFileSync(path.join(site, '01-persona', 'persona.json'), JSON.stringify({
      _schema_version: '1.1.0',
      persona_id: '53ce30a66442f058',
      business_name: 'Gate Journal',
      brand_archetype: 'editorial',
      temperament: 'neutral',
      tone_of_voice: 'Gate Journal sounds steady and plain, with grounded explanations for readers.',
      writing_instructions: 'Write as Gate Journal: favor grounded explanations, calm confidence and concrete details without sounding salesy or overloading copy.',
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
        site_reason: 'fixture site reason',
        topic_focus: 'fixture topic focus',
        research_method: 'fixture research method',
        voice: 'fixture voice'
      }
    }, null, 2));
    if (opts.sidecar !== undefined) {
      fs.writeFileSync(path.join(site, '04-content', 'home-display.json'), JSON.stringify(opts.sidecar, null, 2));
    }
    if (opts.sidecarRaw !== undefined) {
      fs.writeFileSync(path.join(site, '04-content', 'home-display.json'), opts.sidecarRaw);
    }
    return { root, config, networkRoot: artifact, providers, artifact };
  }

  function runGate(site: { root: string; config: string; networkRoot: string; providers: string }) {
    return runMain(checkMain, [site.config, site.networkRoot, 'site-1', site.providers], {
      repoRoot: site.root,
      specRoot: path.join(site.root, '.spec')
    });
  }

  const GOOD = display(
    field('Plain local headline for Phoenix homes'),
    [field('Rated 4.9 by Phoenix reviewers', [RATING_BINDING])]
  );

  test('a valid sidecar exits 0 and writes nothing', async () => {
    const site = makeSite({ sidecar: GOOD });
    const before = fs.readdirSync(path.join(site.artifact, 'site-1', '04-content'));
    const bytes = fs.readFileSync(path.join(site.artifact, 'site-1', '04-content', 'home-display.json'));
    const r = await runGate(site);
    expect(r.code, r.stderr + r.stdout).toBe(0);
    expect(fs.readdirSync(path.join(site.artifact, 'site-1', '04-content'))).toEqual(before);
    expect(fs.readFileSync(path.join(site.artifact, 'site-1', '04-content', 'home-display.json'))).toEqual(bytes);
  });

  test('a missing sidecar exits 1 naming the file', async () => {
    const site = makeSite({});
    const r = await runGate(site);
    expect(r.code).toBe(1);
    expect(r.stdout).toContain('HOME_DISPLAY_INVALID');
    expect(r.stdout).toContain('home-display.json');
  });

  test('an unknown proper noun in the headline fails naming the field and term', async () => {
    const site = makeSite({ sidecar: display(field('Trust Acme Consolidated today')) });
    const r = await runGate(site);
    expect(r.code).toBe(1);
    expect(r.stdout).toContain('headline');
    expect(r.stdout).toContain('Acme Consolidated');
  });

  test('a printed dossier number with no binding fails on its field', async () => {
    const site = makeSite({ sidecar: display(field('Plain headline'), [field('Rated 4.9 by reviewers')]) });
    const r = await runGate(site);
    expect(r.code).toBe(1);
    expect(r.stdout).toContain('lines[0]');
    expect(r.stdout).toContain('CLAIM_BINDING_MISSING');
  });

  // page-noun-builder criterion 3 (review-B F2): the display check builds
  // the same allowlist the page readers build — the home page's dilutor
  // title runs, the recorded citation publisher of those URLs, and the
  // site's effective region plus network service-area names. A publisher
  // whose citation URL is only another page's dilutor never admits it.
  const PUB_URL = 'https://kffhealthnews.org/story-1';
  function writeDisplayRecords(site: { root: string; config: string; artifact: string }): void {
    const config = JSON.parse(fs.readFileSync(site.config, 'utf8')) as Record<string, unknown>;
    config.geography = { country: 'US', region: 'AZ', service_area: ['Phoenix', 'Gulf Breeze'] };
    (config.sites as { region?: string }[])[0].region = 'CO';
    fs.writeFileSync(site.config, JSON.stringify(config, null, 2));
    const siteRoot = path.join(site.artifact, 'site-1');
    fs.writeFileSync(path.join(siteRoot, '04-content/dilutors.json'), JSON.stringify({
      schema_version: '0.1.0',
      site_id: 'site-1',
      mode: 'production',
      generated_at: '2026-09-01T00:00:00Z',
      dilutor_count_range: { min: 1, max: 10 },
      pages: [
        { slug: 'home', dilutors: [{ url: PUB_URL, title: 'Cleveland Clinic Treatment Guide', source: 'fresh', verified_at: '2026-09-01T00:00:00Z' }] },
        { slug: 'page-02', dilutors: [{ url: 'https://nih.gov/page-02', title: 'NIH Story Page', source: 'fresh', verified_at: '2026-09-01T00:00:00Z' }] }
      ]
    }, null, 2));
    fs.writeFileSync(path.join(site.artifact, '00-network/citations.json'), JSON.stringify({
      _schema_version: '1.0.0',
      citations: [
        { url: PUB_URL, title: 'KFF Story', publisher: 'KFF Health News', source_url: PUB_URL, observed_at: '2026-09-01' },
        { url: 'https://nih.gov/page-02', title: 'NIH Story Page', publisher: 'Sibling Publisher House', source_url: 'https://nih.gov/page-02', observed_at: '2026-09-01' }
      ]
    }, null, 2));
  }

  test('a field naming the home dilutor title run, citation publisher and region names passes', async () => {
    const site = makeSite({ sidecar: display(
      field('Cleveland Clinic notes for Tucson homes'),
      [field('KFF Health News covers Gulf Breeze care')]
    ) });
    writeDisplayRecords(site);
    const r = await runGate(site);
    expect(r.code, r.stderr + r.stdout).toBe(0);
  });

  test('a publisher recorded for another page\'s dilutor is rejected', async () => {
    const site = makeSite({ sidecar: display(field('Sibling Publisher House reports')) });
    writeDisplayRecords(site);
    const r = await runGate(site);
    expect(r.code).toBe(1);
    expect(r.stdout).toContain('Sibling Publisher House');
  });
});
