import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { findBodyH1s } from '../../../../shared/satellite-markdown/body-h1';
import { buildSteps } from './run-fixture-network';

// Spine stage registration (design chain-spine table): five homepage chain
// steps in the satellite fixture spine. Red until run-fixture-network.ts
// carries them.
describe('homepage chain spine steps', () => {
  const expected: Array<{ name: string; kind: string; mode: string }> = [
    { name: 'chain-per-site-display-copy', kind: 'model', mode: 'recorded' },
    { name: 'chain-network-design-plan', kind: 'model', mode: 'recorded' },
    { name: 'chain-per-site-homepage-design', kind: 'model', mode: 'recorded' },
    { name: 'chain-per-site-homepage-render', kind: 'script', mode: 'real' },
    { name: 'chain-network-variety-review', kind: 'model', mode: 'recorded' },
  ];

  test('buildSteps registers the five chain steps in order with the spine kinds', () => {
    const names = buildSteps().map((step) => step.name);
    const indexes = expected.map((row) => names.indexOf(row.name));
    for (const row of expected) {
      expect(names).toContain(row.name);
    }
    expect(indexes).toEqual([...indexes].sort((a, b) => a - b));
    for (const [i, row] of expected.entries()) {
      const step = buildSteps()[indexes[i] as number];
      expect(step.kind).toBe(row.kind);
      expect(step.run.mode).toBe(row.mode);
    }
  });
});

// Seed integrity: the renderer prints the planned title as the hero h1 and
// halts BODY_H1_PRESENT when a page body carries its own h1 (paid run sLbZxh
// failed here: the seed copied 04-content verbatim from an older fixture
// recording written before that contract). Every committed seed page must
// satisfy the contract or the paid run stops before any launch wave lands.
describe('homepage-chain seed pages', () => {
  const seedPagesDir = (site: string): string =>
    join(dirname(fileURLToPath(import.meta.url)), 'fixture-network', 'homepage-chain', 'seed', 'sites', site, '04-content', 'pages');

  test('no committed seed page body carries an h1', () => {
    const violations: string[] = [];
    for (const site of ['site-1', 'site-2']) {
      for (const file of readdirSync(seedPagesDir(site)).filter((name) => name.endsWith('.md'))) {
        const text = readFileSync(join(seedPagesDir(site), file), 'utf8');
        const parts = text.split('---');
        const body = parts.length >= 3 ? parts.slice(2).join('---') : text;
        for (const h1 of findBodyH1s(body)) {
          violations.push(`${site}/04-content/pages/${file} body line ${h1.line}: ${h1.text}`);
        }
      }
    }
    expect(violations).toEqual([]);
  });
});
