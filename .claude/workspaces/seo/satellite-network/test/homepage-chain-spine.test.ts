import { describe, expect, test } from 'bun:test';
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { findBodyH1s } from '../../../../shared/satellite-markdown/body-h1';
import {
  parseMarkdownDocument,
  sha256,
  type ClientLink,
} from '../../../../skills/write-satellite-content/scripts/content-weaver-contract';
import { finalBodyFor } from '../../../../skills/write-satellite-content/scripts/assemble-page';
import { rebuildSessionBodies } from '../lib/session-bodies';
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
// recording written before that contract). Parsing goes through the real
// parseMarkdownDocument so a page with a broken frontmatter fence fails too
// (run jbvtg1: a naive split hid a stripped fence and the build halted
// SATELLITE_BODY_BINDING_STALE body_missing).
describe('homepage-chain seed pages', () => {
  const seedDir = (): string =>
    join(dirname(fileURLToPath(import.meta.url)), 'fixture-network', 'homepage-chain', 'seed');

  test('no committed seed page body carries an h1 and every page parses', () => {
    const violations: string[] = [];
    for (const site of ['site-1', 'site-2']) {
      const pagesDir = join(seedDir(), 'sites', site, '04-content', 'pages');
      for (const file of readdirSync(pagesDir).filter((name) => name.endsWith('.md'))) {
        const text = readFileSync(join(pagesDir, file), 'utf8');
        let body: string;
        try {
          body = parseMarkdownDocument(text).body;
        } catch (error) {
          violations.push(`${site}/04-content/pages/${file} unparseable frontmatter: ${(error as Error).message}`);
          continue;
        }
        for (const h1 of findBodyH1s(body)) {
          violations.push(`${site}/04-content/pages/${file} body line ${h1.line}: ${h1.text}`);
        }
      }
    }
    expect(violations).toEqual([]);
  });

  // Replays body-binding's checkPage over the rebuilt staging: every manifest
  // page gets a bodies/<slug>.body.md whose finalBodyFor hash equals the
  // manifest's (rebased) generation.body_sha256. Catches the class run jbvtg1
  // paid for: seed edits whose staging never reaches the binding gate.
  test('rebuilt session bodies satisfy the body-binding contract', () => {
    const findings: string[] = [];
    for (const site of ['site-1', 'site-2']) {
      const scratch = mkdtempSync(join(tmpdir(), 'seed-bodies-'));
      try {
        const contentDir = join(scratch, '04-content');
        cpSync(join(seedDir(), 'sites', site, '04-content'), contentDir, { recursive: true });
        rebuildSessionBodies(contentDir);
        const manifest = JSON.parse(readFileSync(join(contentDir, 'weave-manifest.json'), 'utf8')) as {
          pages: Array<{ slug: string; kind?: string; links?: Array<Record<string, unknown>>; generation?: { body_sha256?: string } }>;
        };
        for (const entry of manifest.pages) {
          const bodyPath = join(contentDir, 'bodies', entry.slug + '.body.md');
          try {
            readFileSync(bodyPath, 'utf8');
          } catch {
            findings.push(`${site} ${entry.slug} body_missing`);
            continue;
          }
          const bound = entry.generation?.body_sha256;
          if (typeof bound !== 'string') {
            findings.push(`${site} ${entry.slug} unverifiable`);
            continue;
          }
          const link = (entry.links ?? []).find(
            (candidate): candidate is { anchor_text: string; anchor_type: string; target_url: string } =>
              candidate.kind === 'client' && candidate.position === 'body' &&
              typeof candidate.anchor_text === 'string' && typeof candidate.target_url === 'string' && typeof candidate.anchor_type === 'string',
          );
          const clientLink: ClientLink | undefined = link === undefined ? undefined : {
            url: link.target_url,
            anchor_text: link.anchor_text,
            anchor_type: link.anchor_type as ClientLink['anchor_type'],
            position: 'body',
          };
          const sessionBody = readFileSync(bodyPath, 'utf8');
          const recomputed = sha256(finalBodyFor({ slug: entry.slug, page_kind: entry.kind ?? '', client_link: clientLink, cross_links: [] }, sessionBody, false).final_body);
          if (recomputed !== bound) {
            findings.push(`${site} ${entry.slug} hash_mismatch bound=${bound} recomputed=${recomputed}`);
          }
        }
      } finally {
        rmSync(scratch, { recursive: true, force: true });
      }
    }
    expect(findings).toEqual([]);
  });
});
