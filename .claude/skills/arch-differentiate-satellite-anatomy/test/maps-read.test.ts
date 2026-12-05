// providers-maps-read: a dossier provider's Maps read outcome decides whether
// its name may enter provider draws. `no_listing` names stay in the dossier and
// ranking order but never draw provider_review or topn_list content; a profile
// read with 0 reviews (null rating allowed) stays drawable; a no-record
// dossier keeps the strict null-criterion refusal.

import { describe, expect, test } from 'bun:test';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { generateSitemap } from '../scripts/generate-sitemap';
import { skillPoolPaths } from '../../../workspaces/seo/satellite-network/lib/pool-paths';

const skillRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const fixtureDir = path.join(skillRoot, 'test', 'fixtures');

interface ProviderLike {
  name: string;
  google_rating: unknown;
  google_review_count: unknown;
  google_business_profile: unknown;
  facts: unknown[];
  maps_read?: { url: string; observed_at: string; outcome: 'profile' | 'no_listing' } | null;
  website?: unknown;
  city?: unknown;
  [key: string]: unknown;
}

interface DossierLike {
  active: boolean;
  client: { name: string; website: string };
  geographies: Array<{
    target_city: string;
    providers: ProviderLike[];
    ranking: {
      criterion: string;
      direction: 'desc' | 'asc';
      evidence: Array<{ provider: string; value: number; source_url: string; observed_at: string }>;
      order: string[];
    };
  }>;
}

function readJson<T>(rel: string): T {
  return JSON.parse(readFileSync(path.join(fixtureDir, rel), 'utf8')) as T;
}

// Clone the shipped fixture and give every provider the profile read its
// already-valid fields satisfy; one provider is then broken into the dossier
// form of the mutated read.
function dossierWithReads(mutate: (phoenix: ProviderLike[]) => { removedEvidence?: string[] }): DossierLike {
  const dossier = structuredClone(readJson<DossierLike>('providers.json'));
  const phoenix = dossier.geographies.find((g) => g.target_city === 'Phoenix')!;
  for (const provider of phoenix.providers) {
    const gbp = provider.google_business_profile as { value: string; observed_at: string } | null;
    provider.maps_read = gbp === null
      ? null
      : { url: gbp.value, observed_at: gbp.observed_at, outcome: 'profile' };
  }
  const { removedEvidence = [] } = mutate(phoenix.providers);
  phoenix.ranking.evidence = phoenix.ranking.evidence.filter((entry) => !removedEvidence.includes(entry.provider));
  return dossier;
}

function writeDossier(doc: DossierLike): string {
  const dir = mkdtempSync(path.join(tmpdir(), 'maps-read-dossier-'));
  const file = path.join(dir, 'providers.json');
  writeFileSync(file, JSON.stringify(doc));
  return file;
}

function reviewInput(providersPath: string) {
  return {
    site_type: 'review_or_comparison' as const,
    niche: 'hvac',
    geography: { city: 'Phoenix', region: 'AZ', country: 'US' },
    seed: '0x01',
    persona_path: path.join(fixtureDir, 'personas', 'persona-01.json'),
    providers_path: providersPath,
    pool_paths: skillPoolPaths('hvac', { city: 'Phoenix', region: 'AZ', country: 'US' })
  };
}

describe('maps_read outcomes in provider draws', () => {
  test('a profile read with 0 reviews and null rating still draws in the top-N list', () => {
    let zero = '';
    const doc = dossierWithReads((providers) => {
      const target = providers.at(-1)!;
      zero = target.name;
      target.google_rating = null;
      (target.google_review_count as { value: number }).value = 0;
      return {};
    });
    // A null rating keeps the provider out of evidence and off its own
    // provider_review page (it sorts to the null tail), but the count-0
    // exemption must not refuse the dossier and the provider still enters the
    // top-N providers list every topn_list page carries.
    doc.geographies[0].ranking.evidence = doc.geographies[0].ranking.evidence.filter((e) => e.provider !== zero);
    doc.geographies[0].ranking.order = doc.geographies[0].ranking.order.filter((n) => n !== zero).concat([zero]);
    const providersPath = writeDossier(doc);
    try {
      const sitemap = generateSitemap(reviewInput(providersPath));
      const topns = sitemap.pages.filter((page) => page.page_kind === 'topn_list');
      expect(topns.length).toBeGreaterThan(0);
      expect(topns.every((page) => page.providers?.includes(zero))).toBe(true);
      const names = sitemap.pages.filter((page) => page.page_kind === 'provider_review').map((page) => page.provider_name);
      expect(names).not.toContain(zero);
    } finally {
      rmSync(path.dirname(providersPath), { recursive: true, force: true });
    }
  });

});
