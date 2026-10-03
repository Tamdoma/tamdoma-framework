/** Guards: the largest package.size in the network config schema must fit the contact pair pool and the editorial identity pool. */

import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { contactPairs } from '../../../workspaces/seo/satellite-network/lib/satellite-vocabulary';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');

const schema = JSON.parse(
  readFileSync(join(REPO, '.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json'), 'utf8')
) as { properties: { package: { properties: { size: { enum: number[] } } } } };

const identities = JSON.parse(
  readFileSync(join(REPO, '.claude/skills/arch-define-entity/data/editorial-identities.json'), 'utf8')
) as { records: unknown[] };

const maxSize = Math.max(...schema.properties.package.properties.size.enum);
const pairs = contactPairs();
const identityCount = identities.records.length;

const sizeFits = (maxSize: number, pairCount: number, identityCount: number): boolean =>
  maxSize <= pairCount && maxSize <= identityCount;

describe('package size fits pools', () => {
  const numbers = `maxSize=${maxSize} pairCount=${pairs.length} identityCount=${identityCount}`;

  test('largest package.size fits the contact pair pool and the identity pool', () => {
    expect(maxSize <= pairs.length, numbers).toBe(true);
    expect(maxSize <= identityCount, numbers).toBe(true);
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
});
