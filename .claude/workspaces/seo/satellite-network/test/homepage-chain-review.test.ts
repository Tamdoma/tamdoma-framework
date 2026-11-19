import { describe, expect, test } from 'bun:test';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSteps } from './run-fixture-network';
import { parseVarietyFindings, varietyCoverageComplete } from '../../../../skills/_shared/libraries/satellite-review-records';

// all-kind-design-review criterion 2/7: the chain variety stage replays
// committed hand-written review fixtures (negative leg names the planted
// same-look pair, accept leg clears it), and the recorded s5 review stages
// are deleted. Red at planning: the review/ tree does not exist yet and the
// step still declares mode 'recorded'.

const CHAIN_HOME = join(dirname(fileURLToPath(import.meta.url)), 'fixture-network', 'homepage-chain');
const SHARED_KINDS = new Map<string, ReadonlySet<string>>([
  ['site-1', new Set(['home', 'service', 'service_city', 'about', 'contact', 'blog_post', 'thank_you'])],
  ['site-2', new Set(['home', 'topn_list', 'provider_review', 'comparison', 'about', 'contact', 'thank_you'])],
]);
const CHAIN_SITES = ['site-1', 'site-2'];

describe('homepage-chain review fixtures', () => {
  const varietyStep = buildSteps().find((step) => step.name === 'chain-network-variety-review');

  test('chain-network-variety-review is a model step run in fixture mode', () => {
    expect(varietyStep).toBeDefined();
    expect(varietyStep?.kind).toBe('model');
    expect(varietyStep?.run.mode).toBe('fixture');
  });

  test('the recorded s5 review stages are deleted', () => {
    expect(existsSync(join(CHAIN_HOME, 'recordings', 's5-review-negative'))).toBe(false);
    expect(existsSync(join(CHAIN_HOME, 'recordings', 's5-review-accept'))).toBe(false);
  });

  for (const leg of ['negative', 'accept', 'favicon'] as const) {
    describe(`review/${leg}`, () => {
      const legDir = join(CHAIN_HOME, 'review', leg);

      test('is committed with hand-written findings and per-site reviews', () => {
        expect(existsSync(join(legDir, 'variety-findings.json'))).toBe(true);
        for (const site of CHAIN_SITES) {
          expect(existsSync(join(legDir, site, 'site-review.json'))).toBe(true);
        }
      });

      test('findings cover every shared kind/state pair of the chain sites', () => {
        const findings = parseVarietyFindings(
          JSON.parse(readFileSync(join(legDir, 'variety-findings.json'), 'utf8')),
        );
        expect(varietyCoverageComplete(findings, CHAIN_SITES, SHARED_KINDS)).toBe(true);
        // Pairs judge kind+state, not just site identity: the shared set is
        // {home, about, contact, thank_you} × default + the two chrome states.
        const keys = new Set(findings.pairs.map((p) => `${p.page_kind ?? ''}|${p.state}`));
        for (const kind of ['home', 'about', 'contact', 'thank_you']) {
          expect(keys.has(`${kind}|default`), `missing ${kind}/default`).toBe(true);
        }
        expect(keys.has('|desktop-chrome')).toBe(true);
        expect(keys.has('|phone-menu-open')).toBe(true);
      });

      // homepage-photo-subjects-vary criterion 2: every hand leg carries the
      // 1.1.0 homepage_photos block, one entry per chain site, and calls the
      // chain's home photos not converged so the legs keep their design routing.
      test('carries a not-converged homepage_photos block naming every chain site', () => {
        const findings = parseVarietyFindings(
          JSON.parse(readFileSync(join(legDir, 'variety-findings.json'), 'utf8')),
        );
        expect(findings._schema_version).toBe('1.1.0');
        expect(findings.homepage_photos.call).toBe('not_converged');
        expect(findings.homepage_photos.sites.map((entry) => entry.site).sort()).toEqual(CHAIN_SITES);
      });
    });
  }

  test('the negative leg names the planted same-look pair', () => {
    const findings = parseVarietyFindings(
      JSON.parse(readFileSync(join(CHAIN_HOME, 'review', 'negative', 'variety-findings.json'), 'utf8')),
    );
    const planted = findings.pairs.filter((pair) => pair.same_design);
    expect(planted.length).toBeGreaterThan(0);
    for (const pair of planted) {
      expect([...pair.sites].sort()).toEqual(['site-1', 'site-2']);
    }
  });

  test('the accept leg judges the same lattice with no same-look verdicts', () => {
    const findings = parseVarietyFindings(
      JSON.parse(readFileSync(join(CHAIN_HOME, 'review', 'accept', 'variety-findings.json'), 'utf8')),
    );
    expect(findings.pairs.every((pair) => !pair.same_design)).toBe(true);
    // The accept findings judge the same kind/state lattice as the negative
    // leg so the only difference between the legs is the verdicts.
    const keys = (list: typeof findings.pairs) => new Set(list.map((p) => `${p.page_kind ?? ''}|${p.state}`));
    const negative = parseVarietyFindings(
      JSON.parse(readFileSync(join(CHAIN_HOME, 'review', 'negative', 'variety-findings.json'), 'utf8')),
    );
    expect(keys(findings.pairs)).toEqual(keys(negative.pairs));
  });

  // check.review B-F4: the variety worker judges favicon artwork inside the
  // desktop-chrome row. The committed favicon leg plants that verdict (the
  // imagery reason names favicon.png); chain-negative replays it and asserts
  // the design request lands, while the accept leg is the differing-artwork
  // counterpart that clears it.
  test('the favicon leg plants a desktop-chrome verdict whose imagery reason names the favicon', () => {
    const findings = parseVarietyFindings(
      JSON.parse(readFileSync(join(CHAIN_HOME, 'review', 'favicon', 'variety-findings.json'), 'utf8')),
    );
    const planted = findings.pairs.filter((pair) => pair.same_design);
    expect(planted.length).toBe(1);
    expect(planted[0]?.state).toBe('desktop-chrome');
    expect((planted[0]?.reasons.imagery ?? '').toLowerCase()).toContain('favicon');
    // Only the chrome verdict differs from the accept lattice: the home
    // pair must carry differing reasons so the favicon is what holds the gate.
    expect(findings.pairs.filter((pair) => !pair.same_design).length).toBe(findings.pairs.length - 1);
  });

  test('the accept leg imagery reason names differing favicon artwork', () => {
    const findings = parseVarietyFindings(
      JSON.parse(readFileSync(join(CHAIN_HOME, 'review', 'accept', 'variety-findings.json'), 'utf8')),
    );
    const chrome = findings.pairs.find((pair) => pair.state === 'desktop-chrome');
    expect((chrome?.reasons.imagery ?? '').toLowerCase()).toContain('favicon');
    expect(chrome?.same_design).toBe(false);
  });
});
