/** Guards: the largest package.size in the network config schema must fit the contact pair pool, the editorial identity pool, and the running renderer's (hero x columns) and (header_nav x footer) pair pools. */

import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { contactPairs } from '../../../workspaces/seo/satellite-network/lib/satellite-vocabulary';
import { loadProfilePool } from '../scripts/profiles';
import { loadVariantModuleFile } from '../scripts/variant-assignment';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');

const schema = JSON.parse(
  readFileSync(join(REPO, '.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json'), 'utf8')
) as { properties: { package: { properties: { size: { enum: number[] } } } } };

const identities = JSON.parse(
  readFileSync(join(REPO, '.claude/skills/arch-define-entity/data/editorial-identities.json'), 'utf8')
) as { records: unknown[] };

// The new version's table: the skill-root modules.json file directly, never
// ownModulesPath() (it prefers the frozen copy while renderer_version still
// names a shipped version).
const variantTable = loadVariantModuleFile(
  join(REPO, '.claude/skills/dev-render-satellite/modules.json')
).moduleTable;
const mainPool = variantTable.hero.length * variantTable.columns.length;
const chromePool = variantTable.header_nav.length * variantTable.footer.length;

const maxSize = Math.max(...schema.properties.package.properties.size.enum);
const pairs = contactPairs();
const identityCount = identities.records.length;

// The profile pool ships with the same freeze as the variant table: same
// coverage rule, counted against every theme mode a site may derive.
const profilePool = loadProfilePool();
const profilePoolSize = profilePool.length;

const sizeFits = (
  maxSize: number,
  pairCount: number,
  identityCount: number,
  mainPoolSize = mainPool,
  chromePoolSize = chromePool
): boolean =>
  maxSize <= pairCount &&
  maxSize <= identityCount &&
  maxSize <= mainPoolSize &&
  maxSize <= chromePoolSize;

describe('package size fits pools', () => {
  const numbers = `maxSize=${maxSize} pairCount=${pairs.length} identityCount=${identityCount} mainPool=${mainPool} chromePool=${chromePool} profilePool=${profilePoolSize}`;

  test('largest package.size fits the contact pair pool, the identity pool, both variant pair pools and the profile pool', () => {
    expect(maxSize <= pairs.length, numbers).toBe(true);
    expect(maxSize <= identityCount, numbers).toBe(true);
    expect(maxSize <= mainPool, numbers).toBe(true);
    expect(maxSize <= chromePool, numbers).toBe(true);
    expect(maxSize <= profilePoolSize, numbers).toBe(true);
    // Per-mode capacity: a mode the pool cannot cover for every site halts.
    for (const mode of ['light', 'dark'] as const) {
      const supporting = profilePool.filter((profile) => profile.themeModes.includes(mode)).length;
      expect(maxSize <= supporting, `mode ${mode} supports ${supporting} ${numbers}`).toBe(true);
    }
    expect(sizeFits(maxSize, pairs.length, identityCount), numbers).toBe(true);
  });

  test('a pair pool one below the largest package.size fails the check', () => {
    const shortPool = pairs.slice(0, maxSize - 1).length;
    expect(sizeFits(maxSize, shortPool, identityCount), `pairCount=${shortPool} ${numbers}`).toBe(false);
  });

  test('an identity pool one below the largest package.size fails the check', () => {
    const shortIdentities = identities.records.slice(0, maxSize - 1).length;
    expect(sizeFits(maxSize, pairs.length, shortIdentities), `identityCount=${shortIdentities} ${numbers}`).toBe(false);
  });

  test('a variant pair pool one below the largest package.size fails the check', () => {
    expect(sizeFits(maxSize, pairs.length, identityCount, maxSize - 1), `mainPool=${maxSize - 1} ${numbers}`).toBe(false);
    expect(sizeFits(maxSize, pairs.length, identityCount, mainPool, maxSize - 1), `chromePool=${maxSize - 1} ${numbers}`).toBe(false);
  });

  test('a profile pool one below the largest package.size fails the check', () => {
    const profileFits = (poolSize: number): boolean => maxSize <= poolSize;
    expect(profileFits(maxSize - 1), `profilePool=${maxSize - 1} ${numbers}`).toBe(false);
  });
});
