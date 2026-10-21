// business-name.test.ts: leaf sibling-name-distinct criteria 2 and 6.
// Criterion 2 binds the locked clash rule: case/punctuation/& normalization,
// longest common prefix+suffix strip, shared words >= 2, each remainder <= 2.
// Criterion 6 proves the real name pools allocate a 20-site one-topic network
// through the same traversal the preview consumes, and that a space too small
// for the reserved set yields no clearing candidate.
//
//   bun test .claude/skills/arch-define-entity/test/business-name.test.ts
import { describe, expect, test } from 'bun:test';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll } from 'bun:test';
import { sha256 } from '../../../hooks/infrastructure/hash-canonical';
import {
  assignPersonaCell,
  businessNamesClash,
  businessNameCandidates,
  loadNamePoolData,
  type BlacklistCell
} from '../scripts/generate-persona';
import { skillPoolPaths } from '../../../workspaces/seo/satellite-network/lib/pool-paths';
import type { SiteType } from '../../../workspaces/seo/satellite-network/lib/satellite-vocabulary';

const topicsRoot = mkdtempSync(join(tmpdir(), 'business-name-'));
const topicsPath = join(topicsRoot, 'name-topics.json');
writeFileSync(topicsPath, JSON.stringify({ topics: ['Lip Enhancement'] }), 'utf8');
afterAll(() => rmSync(topicsRoot, { recursive: true, force: true }));

const poolPaths = {
  ...skillPoolPaths('aesthetics', { city: 'Austin', region: 'IL', country: 'US' }),
  name_topics: { kind: 'network' as const, name_topics_path: topicsPath }
};

interface DrawInput {
  niche: string;
  geography: string;
  site_type: SiteType;
  seed: string;
  archetype_blacklist: BlacklistCell[];
  identity_blacklist: string[];
}

function drawInput(site: { site_id: string; site_type: SiteType }, blacklist: BlacklistCell[], seed: string): DrawInput {
  return {
    niche: 'aesthetics',
    geography: 'Austin, Illinois',
    site_type: site.site_type,
    seed,
    archetype_blacklist: blacklist,
    identity_blacklist: []
  };
}

function deterministicSeed(inputs: DrawInput): string {
  const canonical = inputs.archetype_blacklist
    .map((cell) => `${cell.brand_archetype}:${cell.temperament}`)
    .sort()
    .join(',');
  return sha256([inputs.niche, inputs.geography, inputs.site_type, inputs.seed, canonical].join('|'));
}

describe('criterion 2: the locked business-name clash rule', () => {
  // Verbatim examples from issues/chart/satellite-identity-spread/forks/name-rule.md.
  const cases: Array<[string, string, boolean]> = [
    ['Patient Lip Enhancement Desk', 'Patient Lip Enhancement Desk', true],
    ['Patient Lip Enhancement Desk', 'Plain Lip Enhancement Desk', true],
    ['Trusted Metric Lip Enhancement Review', 'Clear Standard Lip Enhancement Review', true],
    ['Lip Enhancement Notes', 'Careful Lip Enhancement Notes', true],
    ['Metric Anchor Journal', 'Metric Anchor Notes', true],
    ['Austin Lip Enhancement Answers', 'Patient Lip Enhancement Desk', false],
    ['Careful Lip Enhancement Notes', 'Austin Lip Enhancement Guide', false],
    ['Metric Anchor Journal', 'Vector Ridge Notes', false]
  ];
  for (const [left, right, expected] of cases) {
    test(`"${left}" vs "${right}" -> ${expected}`, () => {
      expect(businessNamesClash(left, right)).toBe(expected);
      expect(businessNamesClash(right, left)).toBe(expected);
    });
  }
  test('normalization: case, punctuation and & vs and', () => {
    expect(businessNamesClash('Skilled Lip Enhancement Desk', 'skilled lip enhancement desk')).toBe(true);
    expect(businessNamesClash('Ember & Oak', 'Ember and Oak')).toBe(true);
    expect(businessNamesClash('Metric Anchor Journal', 'Vector Ridge Notes')).toBe(false);
  });
});

describe('criterion 6: real pools allocate a 20-site one-topic network; too-small space yields no candidate', () => {
  // Mirrors the preview's allocation loop: assignPersonaCell under the growing
  // blacklist, deterministicSeed recomputed per site, first clearing candidate
  // taken and reserved under the site's own id.
  function allocate(sites: Array<{ site_id: string; site_type: SiteType }>, seeds: (id: string) => string, reserved0: Array<[string, string]> = []) {
    const blacklist: BlacklistCell[] = [];
    const reserved: Array<[string, string]> = [...reserved0];
    const out = new Map<string, { name: string; skipped: boolean; total: number }>();
    for (const site of sites) {
      const inputs = drawInput(site, blacklist, seeds(site.site_id));
      const cell = assignPersonaCell({ ...inputs, pool_paths: poolPaths });
      const candidates = businessNameCandidates(inputs, loadNamePoolData({ ...inputs, pool_paths: poolPaths }, cell), deterministicSeed(inputs));
      const found = candidates.find((name) => !reserved.some(([held, owner]) => owner !== site.site_id && businessNamesClash(held, name)));
      blacklist.push({ brand_archetype: cell.brand_archetype, temperament: cell.temperament });
      if (found === undefined) {
        out.set(site.site_id, { name: '', skipped: false, total: candidates.length });
        return { fail: site.site_id, out };
      }
      reserved.push([found, site.site_id]);
      out.set(site.site_id, { name: found, skipped: found !== candidates[0], total: candidates.length });
    }
    return { fail: null, out };
  }

  test('20 sites allocate pairwise-clear names with no reuse', { timeout: 120000 }, () => {
    const types: SiteType[] = [
      ...Array.from({ length: 16 }, () => 'partner_business' as SiteType),
      'review_or_comparison', 'info_or_blog', 'local_qa', 'review_or_comparison'
    ];
    const sites = types.map((site_type, index) => ({ site_id: 'site-' + String(index + 1), site_type }));
    const result = allocate(sites, (id) => 'seed-' + id);
    expect(result.fail, 'every site should allocate from the real pools').toBeNull();
    const names = sites.map((site) => result.out.get(site.site_id)!.name);
    expect(new Set(names).size, 'no business_name may repeat').toBe(names.length);
    for (let i = 0; i < names.length; i++) {
      for (let j = i + 1; j < names.length; j++) {
        expect(businessNamesClash(names[i], names[j]), `${names[i]} vs ${names[j]}`).toBe(false);
      }
    }
  });

  test('traversal skips a reserved clash instead of colliding', () => {
    const sites = [
      { site_id: 'site-1', site_type: 'partner_business' as SiteType },
      { site_id: 'site-2', site_type: 'partner_business' as SiteType }
    ];
    // Draw site-2's candidate 0 in isolation, then reserve it under site-1's
    // owner so site-2's draw must take a later traversal entry.
    const blacklist: BlacklistCell[] = [];
    const first = drawInput(sites[0], blacklist, 'seed-site-1');
    const firstCell = assignPersonaCell({ ...first, pool_paths: poolPaths });
    blacklist.push({ brand_archetype: firstCell.brand_archetype, temperament: firstCell.temperament });
    const second = drawInput(sites[1], blacklist, 'seed-site-2');
    const secondCell = assignPersonaCell({ ...second, pool_paths: poolPaths });
    const candidates = businessNameCandidates(second, loadNamePoolData({ ...second, pool_paths: poolPaths }, secondCell), deterministicSeed(second));
    const base = candidates[0];
    const result = allocate(sites, (id) => 'seed-' + id, [[base, 'site-1']]);
    expect(result.fail).toBeNull();
    const drawn = result.out.get('site-2')!;
    expect(drawn.skipped, 'site-2 should skip its clashing candidate 0').toBe(true);
    expect(drawn.name).not.toBe(base);
    expect(businessNamesClash(drawn.name, base)).toBe(false);
  });

  test('an exhausted name space leaves no clearing candidate', () => {
    const inputs = drawInput({ site_id: 'site-1', site_type: 'local_qa' }, [], 'seed-x');
    const cell = assignPersonaCell({ ...inputs, pool_paths: poolPaths });
    const candidates = businessNameCandidates(inputs, loadNamePoolData({ ...inputs, pool_paths: poolPaths }, cell), deterministicSeed(inputs));
    expect(candidates.length, 'local_qa one-topic space is finite').toBeLessThan(1000);
    // Reserve every renderable name under another owner: nothing can clear.
    const reserved = candidates.map((name): [string, string] => [name, 'site-2']);
    const clearing = candidates.find((name) => !reserved.some(([held]) => businessNamesClash(held, name)));
    expect(clearing).toBeUndefined();
  });
});
