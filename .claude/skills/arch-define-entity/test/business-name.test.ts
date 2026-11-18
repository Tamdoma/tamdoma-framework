// business-name.test.ts: leaf sibling-name-distinct criteria 2 and 6.
// Criterion 2 binds the locked clash rule: case/punctuation/& normalization,
// longest common prefix+suffix strip, shared words >= 2, each remainder <= 2.
// Criterion 6 exercises the production name allocator: the real name pools
// allocate a 20-site one-topic network pairwise-clear through
// allocateBusinessName fed by assignPersonaCell/personaDrawSeed, and a parsed
// pool too small for the reserved set fails BUSINESS_NAME_EXHAUSTED with
// need 1/have 0, the failing site named and no name reused.
//
//   bun test ./.claude/skills/arch-define-entity/test/business-name.test.ts
import { describe, expect, test } from 'bun:test';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll } from 'bun:test';
import {
  allocateBusinessName,
  assignPersonaCell,
  businessNameDrawn,
  businessNamesClash,
  loadNamePoolData,
  personaDrawSeed,
  type BlacklistCell,
  type NameInputs,
  type NamePool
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

describe('criterion 6: production name allocation', () => {
  test('20 sites allocate pairwise-clear names with no reuse', { timeout: 120000 }, () => {
    const types: SiteType[] = [
      ...Array.from({ length: 16 }, () => 'partner_business' as SiteType),
      'review_or_comparison', 'info_or_blog', 'local_qa', 'review_or_comparison'
    ];
    // The site's draw state mirrors the preview's: blacklist grows per site
    // and every allocated name joins the reserved list under its own id.
    const blacklist: BlacklistCell[] = [];
    const reserved: Array<{ name: string; site_id: string }> = [];
    const names = types.map((site_type, index) => {
      const site_id = 'site-' + String(index + 1);
      const inputs = {
        niche: 'aesthetics',
        geography: 'Austin, Illinois',
        site_type,
        seed: 'seed-' + site_id,
        archetype_blacklist: blacklist,
        identity_blacklist: [] as string[],
        pool_paths: poolPaths
      };
      const cell = assignPersonaCell(inputs);
      blacklist.push({ brand_archetype: cell.brand_archetype, temperament: cell.temperament });
      const result = allocateBusinessName(site_id, inputs, loadNamePoolData(inputs, cell), personaDrawSeed(inputs), reserved);
      if ('code' in result) throw new Error(site_id + ' exhausted: ' + result.detail);
      reserved.push({ name: result.name, site_id });
      return result.name;
    });
    expect(new Set(names).size, 'no business_name may repeat').toBe(names.length);
    for (let i = 0; i < names.length; i++) {
      for (let j = i + 1; j < names.length; j++) {
        expect(businessNamesClash(names[i], names[j]), `"${names[i]}" vs "${names[j]}"`).toBe(false);
      }
    }
  });

  // One-entry local_qa pool: exactly three renderable names.
  const tinyInputs: NameInputs = { geography: 'Austin', site_type: 'local_qa' };
  const tinyPool: NamePool = {
    _schema_version: '1.0.0',
    brand_archetype: 'patient_teacher',
    stems: ['Metric Anchor'],
    descriptors: ['Patient'],
    topics: ['Lip Enhancement'],
    geo_suffixes: ['Austin'],
    type_suffixes: ['Studio'],
    publication_suffixes: ['Journal']
  };
  const tinyData = { pool: tinyPool, topics: tinyPool.topics };

  test('a too-small parsed pool fails with site, need 1 and have 0, reusing no name', () => {
    const reserved = [
      { name: 'Austin Lip Enhancement Answers', site_id: 'site-2' },
      { name: 'Patient Lip Enhancement Desk', site_id: 'site-3' },
      { name: 'Metric Anchor Journal', site_id: 'site-4' }
    ];
    const result = allocateBusinessName('site-1', tinyInputs, tinyData, 'seed-x', reserved);
    expect('code' in result, 'the allocator should report exhaustion, not collide').toBe(true);
    if (!('code' in result)) return;
    expect(result.code).toBe('BUSINESS_NAME_EXHAUSTED');
    expect(result.details).toEqual({ need: 1, have: 0 });
    expect(result.detail).toContain('site-1');
    expect(result.detail).toContain('0 clearing of 3 candidates');
  });

  test('the allocator skips a reserved clash instead of reusing it', () => {
    // Reserve the drawn name itself: a non-clearing allocator must return it.
    const held = businessNameDrawn(tinyInputs, tinyData, 'seed-x');
    const result = allocateBusinessName('site-1', tinyInputs, tinyData, 'seed-x', [{ name: held, site_id: 'site-2' }]);
    expect('code' in result, 'a clearing candidate exists').toBe(false);
    if ('code' in result) return;
    expect(result.name).not.toBe(held);
    expect(businessNamesClash(result.name, held)).toBe(false);
  });
});
