import { describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { stableJsonForHash } from '../../../../hooks/infrastructure/hash-canonical';
import { identityBindingHash } from '../../../../skills/arch-plan-satellite-network/scripts/schema-mapper';
import { siteSeed } from '../../../../skills/arch-plan-satellite-network/scripts/init';
import { effectiveSiteGeography } from '../lib/pool-paths';
import { findBodyH1s } from '../../../../shared/satellite-markdown/body-h1';
import {
  parseMarkdownDocument,
  sha256,
  type ClientLink,
} from '../../../../skills/write-satellite-content/scripts/content-weaver-contract';
import { finalBodyFor } from '../../../../skills/write-satellite-content/scripts/assemble-page';
import { rebuildSessionBodies } from '../lib/session-bodies';
import { buildSteps, REPO as REPO_ROOT } from './run-fixture-network';

// Spine stage registration (design chain-spine table): the chain lane after
// renderer-package-cutover — display copy and design plan unchanged, the
// package site-design + real design-check stages, then the new
// chain-per-site-site-render stage (script, real) before variety-review.
describe('homepage chain spine steps', () => {
  const expected: Array<{ name: string; kind: string; mode: string }> = [
    { name: 'chain-per-site-display-copy', kind: 'model', mode: 'recorded' },
    { name: 'chain-network-design-plan', kind: 'model', mode: 'fixture' },
    { name: 'chain-per-site-site-design', kind: 'model', mode: 'fixture' },
    { name: 'chain-per-site-design-check', kind: 'script', mode: 'real' },
    { name: 'chain-per-site-site-render', kind: 'script', mode: 'real' },
    { name: 'chain-network-variety-review', kind: 'model', mode: 'fixture' },
  ];

  test('buildSteps registers the chain steps in order with the spine kinds and drops the homepage-only pair', () => {
    const names = buildSteps().map((step) => step.name);
    expect(names).not.toContain('chain-per-site-homepage-design');
    expect(names).not.toContain('chain-per-site-homepage-render');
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

  const CHAIN_HOME = join(dirname(fileURLToPath(import.meta.url)), 'fixture-network', 'homepage-chain');

  test('the widened directions fixture is committed, labelled hand-written, and passes the real check', async () => {
    const directionsPath = join(CHAIN_HOME, 'design-plan', 'homepage-directions.json');
    expect(existsSync(directionsPath)).toBe(true);
    expect(existsSync(join(CHAIN_HOME, 'design-plan', 'HAND-WRITTEN.md'))).toBe(true);
    // The committed fixture is widened: every site carries a whole-site
    // direction plus one idea per page kind its seed sitemap uses, checked
    // through the real gate.
    const check = spawnSync('bun', [
      join(REPO_ROOT, '.claude', 'skills', 'design-satellite-homepage', 'scripts', 'check-homepage-directions.ts'),
      directionsPath,
      join(CHAIN_HOME, 'seed', 'control', 'satellite-network-config.json'),
      join(CHAIN_HOME, 'seed', 'sites'),
    ], { encoding: 'utf8' });
    expect(check.status, String(check.stderr)).toBe(0);
    const directions = JSON.parse(readFileSync(directionsPath, 'utf8')) as Array<{
      kinds?: Record<string, string>;
      arrangements?: Record<string, string>;
      lockup?: string;
      pinning?: string;
    }>;
    const { ARRANGEMENT_VALUES } = await import(join(REPO_ROOT, '.claude', 'skills', 'design-satellite-homepage', 'scripts', 'check-homepage-directions.ts'));
    for (const entry of directions) {
      expect(typeof entry.kinds).toBe('object');
      expect(Object.keys(entry.kinds ?? {}).length).toBeGreaterThan(0);
      // directions-variety-axes criterion 3: the committed fixture declares
      // both fields and still passes the real gate above.
      expect(['integrated', 'separate']).toContain(entry.lockup);
      expect(['sticky', 'static']).toContain(entry.pinning);
      // kind-arrangement-spread criterion 5: every kind the entry names
      // declares an arrangement inside the exported set.
      expect(Object.keys(entry.arrangements ?? {}).sort()).toEqual(Object.keys(entry.kinds ?? {}).sort());
      for (const value of Object.values(entry.arrangements ?? {})) {
        expect(ARRANGEMENT_VALUES).toContain(value);
      }
    }
  });

  test('the derived chain seed design specs carry arrangements that pass the spec check', async () => {
    // kind-arrangement-spread criterion 5: the seed homepage-design-specs
    // the chain stages beside its site roots declare arrangements keyed
    // like each site's sitemap kinds and pass the real spec check.
    const specsDir = join(CHAIN_HOME, 'seed', '00-network', 'homepage-design-specs');
    const specCheck = join(REPO_ROOT, '.claude', 'skills', 'design-satellite-homepage', 'scripts', 'check-design-instructions.ts');
    for (const siteId of ['site-1', 'site-2']) {
      const specPath = join(specsDir, siteId + '.yaml');
      expect(existsSync(specPath)).toBe(true);
      const specProc = spawnSync('bun', [specCheck, '--spec', specPath], { encoding: 'utf8' });
      expect(specProc.status, String(specProc.stderr)).toBe(0);
      const spec = (await import('js-yaml')).load(readFileSync(specPath, 'utf8')) as { arrangements?: Record<string, string> };
      const sitemap = JSON.parse(
        readFileSync(join(CHAIN_HOME, 'seed', 'sites', siteId, '03-ia', 'sitemap.json'), 'utf8')
      ) as { pages: Array<{ page_kind: string }> };
      const sitemapKinds = [...new Set(sitemap.pages.map((page) => page.page_kind))].sort();
      expect(Object.keys(spec.arrangements ?? {}).sort()).toEqual(sitemapKinds);
    }
  });

  test('the homepage-design stage recordings are deleted', () => {
    expect(existsSync(join(CHAIN_HOME, 'recordings', 's2-network-design-plan'))).toBe(false);
    expect(existsSync(join(CHAIN_HOME, 'recordings', 'r4-site-2-repair'))).toBe(false);
    // all-kind-design-review: the s5 review stages moved to committed
    // hand-written fixtures under review/ — no paid review run is replayed.
    expect(existsSync(join(CHAIN_HOME, 'recordings', 's5-review-negative'))).toBe(false);
    expect(existsSync(join(CHAIN_HOME, 'recordings', 's5-review-accept'))).toBe(false);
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

// Seed plan artifacts: the audited build reads 04-content/link-plan.json
// (checkLinkPayload) and 04-content/dilutors.json (check-dilutor-liveness,
// checkDilutorProvenance) plus the 02-schema identity binding it re-derives
// under the seeded config. Trimming the fixture config changed configHash,
// so _identity_binding_hash must be re-derived, and step-4's verbatim copy
// had dropped both plan outputs entirely.
describe('homepage-chain seed plan artifacts', () => {
  const seedDir = (): string =>
    join(dirname(fileURLToPath(import.meta.url)), 'fixture-network', 'homepage-chain', 'seed');

  test('every seed site carries link-plan.json and dilutors.json', () => {
    const missing: string[] = [];
    for (const site of ['site-1', 'site-2']) {
      for (const rel of ['04-content/link-plan.json', '04-content/dilutors.json']) {
        if (!existsSync(join(seedDir(), 'sites', site, rel))) missing.push(site + '/' + rel);
      }
    }
    expect(missing).toEqual([]);
  });

  test('the seeded identity binding re-derives under the trimmed config', () => {
    const config = JSON.parse(readFileSync(join(seedDir(), 'control', 'satellite-network-config.json'), 'utf8')) as {
      sites: Array<{ site_id: string; entity_intake?: object | null }>;
    };
    const configHash = createHash('sha256').update(stableJsonForHash(config as never)).digest('hex');
    const mismatches: string[] = [];
    for (const site of config.sites) {
      const persona = JSON.parse(readFileSync(join(seedDir(), 'sites', site.site_id, '01-persona', 'persona.json'), 'utf8')) as { persona_id: string };
      const derived = identityBindingHash(
        site.entity_intake ?? null,
        persona.persona_id,
        effectiveSiteGeography(config as never, site.site_id),
        siteSeed(configHash, site.site_id),
      );
      const schema = JSON.parse(readFileSync(join(seedDir(), 'sites', site.site_id, '02-schema', 'schema.json'), 'utf8')) as { _identity_binding_hash?: string };
      if (schema._identity_binding_hash !== derived) {
        mismatches.push(site.site_id + ' recorded ' + String(schema._identity_binding_hash).slice(0, 12) + ' derived ' + derived.slice(0, 12));
      }
    }
    expect(mismatches).toEqual([]);
  });

  test('every cited dilutor URL is a pool citation', () => {
    const citations = JSON.parse(readFileSync(join(seedDir(), '00-network', 'citations.json'), 'utf8')) as Array<{ url: string }> | { citations: Array<{ url: string }> };
    const pool = new Set((Array.isArray(citations) ? citations : citations.citations).map((c) => c.url));
    const offPool: string[] = [];
    for (const site of ['site-1', 'site-2']) {
      const doc = JSON.parse(readFileSync(join(seedDir(), 'sites', site, '04-content', 'dilutors.json'), 'utf8')) as { pages: Array<{ slug: string; dilutors: Array<{ url: string }> }> };
      for (const page of doc.pages) {
        for (const entry of page.dilutors) {
          if (!pool.has(entry.url)) offPool.push(site + '/' + page.slug + ' ' + entry.url);
        }
      }
    }
    expect(offPool).toEqual([]);
  });
});
