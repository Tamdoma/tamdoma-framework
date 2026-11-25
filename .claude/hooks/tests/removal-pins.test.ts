/**
 * removal-pins.test.ts — literal-surface checks for the
 * remove-agent-extraction leaf (brief done-criteria 1-7).
 *
 * Pinned literals only: file absence/presence, blueprint phase shape,
 * lane wording in rewrite/review guidance, outcome-evaluator kind
 * membership, checker input-mode surface and fixture-tree mirror
 * absence. Instruction semantics are proven by the behavioral suites
 * the plan names per criterion, not by wording assertions.
 */

import { describe, expect, test } from 'bun:test';
import * as fs from 'fs';
import * as path from 'path';

const ROOT = path.resolve(__dirname, '../../..');
const rel = (p: string): string => path.join(ROOT, p);
const read = (p: string): string => fs.readFileSync(rel(p), 'utf8');
const exists = (p: string): boolean => fs.existsSync(rel(p));

const hasApprovedPath = (dir: string): string[] => {
  const hits: string[] = [];
  const visit = (d: string): void => {
    if (!fs.existsSync(d)) return;
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      const full = path.join(d, entry.name);
      if (entry.name === '_approved') hits.push(full);
      else if (entry.isDirectory()) visit(full);
    }
  };
  visit(dir);
  return hits;
};

const stripComments = (text: string): string =>
  text.replace(/<!--[\s\S]*?-->/g, '');

describe('criterion 1: the approved mirror tooling is gone', () => {
  test('approved-page-data script, fixture runner, fixtures and package entries are absent', () => {
    expect(exists('.claude/skills/dev-build-astro/scripts/approved-page-data.js'), 'approved-page-data.js must be deleted').toBe(false);
    expect(exists('.claude/skills/dev-build-astro/scripts/verify-approved-page-data-fixtures.ts'), 'verify-approved-page-data-fixtures.ts must be deleted').toBe(false);
    expect(exists('.claude/skills/dev-build-astro/test/approved-page-data'), 'test/approved-page-data fixtures must be deleted').toBe(false);
    const pkg = read('package.json');
    expect(pkg).not.toContain('test:approved-page-data');
    expect(pkg).not.toContain('verify-approved-page-data-fixtures');
  });

  test('no verification-gates.json entry references approved-page-data or _approved', () => {
    const gatesRoot = '.claude/skills';
    const hits: string[] = [];
    for (const skill of fs.readdirSync(rel(gatesRoot))) {
      const file = path.join(rel(gatesRoot), skill, 'verification-gates.json');
      if (!fs.existsSync(file)) continue;
      const text = fs.readFileSync(file, 'utf8');
      if (text.includes('approved-page-data') || text.includes('_approved')) hits.push(skill);
    }
    expect(hits, 'gates referencing the mirror: ' + hits.join(',')).toEqual([]);
  });

  test('coverage.md and content-extraction.md carry no mirror write or approved-save step', () => {
    for (const file of [
      '.claude/skills/dev-build-astro/subroutines/finalize/coverage.md',
      '.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md',
    ]) {
      const text = read(file);
      expect(text, file + ' still references approved-page-data').not.toContain('approved-page-data');
      expect(text, file + ' still names the _approved mirror').not.toContain('_approved');
    }
  });

  test('page assembly reads the offer privacy file at the working path', () => {
    const text = read('.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md');
    expect(text).not.toContain('data/_approved/pages/privacy.json');
    expect(text).toContain('src/offers/<slug>/data/pages/privacy.json');
  });

  test('render-paragraph-coverage guidance and pairing carry no mirror dependency', () => {
    expect(read('.claude/skills/_shared/libraries/render-paragraph-coverage/INDEX.md')).not.toContain('_approved');
    expect(read('.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/route-pairing.ts')).not.toContain('_approved');
  });

  test('emdash scripts carry no _approved strip shim and fixtures carry no mirror tree', () => {
    for (const file of [
      '.claude/skills/dev-build-emdash/scripts/build-seed.ts',
      '.claude/skills/dev-build-emdash/scripts/fill-local.ts',
      '.claude/skills/dev-build-emdash/scripts/lib/route-families.ts',
      '.claude/skills/dev-build-emdash/subroutines/convert.md',
    ]) {
      expect(read(file), file + ' still strips or names _approved').not.toContain('_approved');
    }
    expect(hasApprovedPath(rel('.claude/skills/dev-build-emdash/test')), 'emdash test tree still holds _approved').toEqual([]);
  });

  test('fixture and proof writers no longer plant or read the mirror', () => {
    expect(read('.claude/workflow/scripts/lib/blueprint-fixture.ts')).not.toContain('_approved');
    expect(read('.claude/workflow/scripts/run-formspark-build-wiring-proof.ts')).not.toContain('_approved');
    expect(exists('.claude/hooks/tests/writer-proof.test.ts'), 'writer-proof.test.ts replays the deleted extraction lane and must be deleted').toBe(false);
    expect(read('.claude/skills/dev-build-astro/test/offer-privacy/run-fixtures.ts')).not.toContain('_approved');
  });

  test('no committed fixture site carries a src/data/_approved tree', () => {
    for (const fixtureRoot of [
      '.claude/skills/dev-build-astro/test/mpa-navigation',
      '.claude/skills/dev-build-astro/test/extract-template-family-fixtures',
      '.claude/hooks/tests/fixtures/composition-spine/stage11-site',
      '.claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures',
    ]) {
      expect(hasApprovedPath(rel(fixtureRoot)), fixtureRoot + ' still holds _approved').toEqual([]);
    }
  });

  test('page-data-guidance no longer carves out an offer mirror path', () => {
    const text = read('.claude/hooks/tests/page-data-guidance.test.ts');
    expect(text).not.toContain('src\\/offers\\/<slug>\\/data\\/_approved');
  });
});

describe('criterion 2: the selected-page rewrite has no extraction step for website pages', () => {
  const rewriteSection = (): string => {
    const text = read('.claude/workflow/orchestrator/parallel.md');
    const at = text.indexOf('### Selected-page rewrite');
    const end = text.indexOf('\n### ', at + 5);
    return end < 0 ? text.slice(at) : text.slice(at, end);
  };

  test('the rewrite lane states the website lane extracts nothing and goes to the build entry', () => {
    const section = rewriteSection();
    expect(section).toMatch(/website lane extracts nothing/i);
  });

  test('no step applies extraction rewrite, sync, finalize or approved-save to website pages', () => {
    const section = rewriteSection();
    // Every extraction mention in the lane must be offer-scoped: a sentence
    // coupling extraction rewrite/finalize to website pages violates the pin.
    const sentences = section.split(/(?<=[.!?])\s+/);
    const violations = sentences.filter((s) =>
      /website/i.test(s) && /extract|extraction|finalize|approved/i.test(s)
      && !/extracts nothing|derived|never agent-extracted|no extraction/i.test(s));
    expect(violations, 'website-coupled extraction steps: ' + violations.join(' | ')).toEqual([]);
    expect(section).not.toContain('approved-page-data');
  });

  test('the repair-exit text routes derived files to writer or composition corrections', () => {
    const text = read('.claude/workflow/orchestrator/parallel.md');
    expect(text).toContain('For a derived file, correct the authoritative writer page or composition');
  });
});

describe('criterion 3: unit outcomes keep landing extraction and drop website-only kinds', () => {
  test('extraction-review kind and family evidence machinery are gone from unit-outcomes.ts', () => {
    const text = read('.claude/skills/_shared/scripts/unit-outcomes.ts');
    expect(text).not.toContain('extraction-review');
    expect(text).not.toContain('review_for');
    expect(text).not.toContain('script_families');
    expect(text).not.toContain('familyEvidence');
    expect(text).not.toContain('loadAssignments');
  });

  test('the kept kinds survive in the UnitKind union', () => {
    const text = read('.claude/skills/_shared/scripts/unit-outcomes.ts');
    expect(text).toContain("'satellite-update'");
    expect(text).toContain("'rendered-review'");
    expect(text).toContain("'rendered-variety'");
    expect(text).toContain("'ordinary'");
  });

  test('batch-lane.ts keeps the dev-extract-batch manifest-join carve-out verbatim', () => {
    const text = read('.claude/skills/_shared/scripts/batch-lane.ts');
    expect(text).toContain("skill !== 'dev-extract-batch'");
  });

  test('the extraction-review outcome fixture is deleted', () => {
    expect(exists('.claude/hooks/tests/fixtures/unit-outcome/extraction-review'), 'extraction-review fixture must be deleted').toBe(false);
  });
});

describe('criterion 4: finished-site-review routes nothing to extraction', () => {
  test('finished-site-review.md never names dev-extract-batch', () => {
    expect(read('.claude/skills/test-verify/subroutines/verify/finished-site-review.md')).not.toContain('dev-extract-batch');
  });

  test('the write-batch lane carries no extraction rewrite, finalize rerun or approved-save', () => {
    const text = read('.claude/skills/test-verify/subroutines/verify/finished-site-review.md');
    expect(text).not.toContain('extraction rewrite');
    expect(text).not.toContain('approved-page-data save');
    expect(text).not.toContain('data-extraction-finalize');
  });

  test('the write-batch lane names the writer rewrite and the build entry', () => {
    const text = read('.claude/skills/test-verify/subroutines/verify/finished-site-review.md');
    expect(text).toMatch(/write-batch[\s\S]{0,600}Selected-page rewrite/);
    expect(text).toMatch(/write-batch[\s\S]{0,900}build entry/);
  });
});

describe('criterion 5: no website blueprint dispatches dev-extract-batch', () => {
  const WEBSITE_BLUEPRINTS = [
    '.claude/workspaces/website/blueprints/local-business-website.md',
    '.claude/workspaces/website/blueprints/national-brand-website.md',
    '.claude/workspaces/website/blueprints/ecommerce-website.md',
    '.claude/workspaces/global/blueprints/_template.md',
  ];

  test('website blueprints and the template never name dev-extract-batch', () => {
    for (const file of WEBSITE_BLUEPRINTS) {
      expect(read(file), file + ' still names dev-extract-batch').not.toContain('dev-extract-batch');
    }
  });

  test('the website extraction phase survives re-skilled as the zero-unit vacuum phase', () => {
    for (const file of WEBSITE_BLUEPRINTS.slice(0, 3)) {
      const text = read(file);
      const at = text.indexOf('name: development-data-extraction\n');
      expect(at, file + ' lost the extraction phase entirely').toBeGreaterThan(-1);
      const block = text.slice(at, at + 300);
      expect(block, file + ' extraction phase must re-skill to dev-build-astro').toContain('skill: dev-build-astro');
      expect(block).toContain('parallelizable: true');
    }
  });

  test('the landing blueprint keeps dev-extract-batch dispatch and repairs', () => {
    const text = read('.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md');
    const execAt = text.indexOf('name: development-data-extraction\n');
    expect(execAt).toBeGreaterThan(-1);
    expect(text.slice(execAt, execAt + 300)).toContain('skill: dev-extract-batch');
    const verifyAt = text.indexOf('name: development-foundation-data-verify');
    expect(text.slice(verifyAt, verifyAt + 300)).toContain('repairs_with: dev-extract-batch');
  });

  test('proofs replaying website extraction recordings are deleted', () => {
    expect(exists('.claude/workflow/scripts/run-extract-worker-reads-proof.ts'), 'run-extract-worker-reads-proof must be deleted').toBe(false);
    expect(exists('.claude/hooks/tests/extract-worker-reads-proof.test.ts'), 'extract-worker-reads-proof test must be deleted').toBe(false);
    expect(exists('.claude/hooks/tests/approved-render-coverage.test.ts'), 'approved-render-coverage test must be deleted').toBe(false);
    expect(exists('.claude/hooks/tests/fixtures/writer-proof/recordings/extract'), 'writer-proof extraction recording must be deleted').toBe(false);
    // page-map-data-pairing.test.ts is corrected per the plan.synthesis
    // proof-command rule: it is a synthetic route-pairing unit test (no
    // extraction recording replay), migrated off the _approved layout by
    // implementation; the pin asserts only the mirror literal's absence.
    if (exists('.claude/hooks/tests/page-map-data-pairing.test.ts')) {
      expect(read('.claude/hooks/tests/page-map-data-pairing.test.ts')).not.toContain('_approved');
    }
  });

  test('client-voice-spine website rewrite carries no extraction stage dirs', () => {
    const base = '.claude/hooks/tests/fixtures/client-voice-spine/website/rewrite';
    expect(exists(path.join(base, '03-extract-1')), '03-extract-1 must be deleted').toBe(false);
    expect(exists(path.join(base, '07-extract-rewrite-1')), '07-extract-rewrite-1 must be deleted').toBe(false);
    expect(hasApprovedPath(rel('.claude/hooks/tests/fixtures/client-voice-spine/website')), 'voice-spine website fixture holds _approved').toEqual([]);
  });

  test('the outcome proof keeps no extraction leg', () => {
    expect(read('.claude/workflow/scripts/run-unit-outcome-proof.ts')).not.toContain('extraction-review');
  });
});

describe('criterion 6: check-extracted-entries holds no website-lane input mode', () => {
  test('the writer-manifest and secondary input modes are gone; census mode is required', () => {
    const text = read('.claude/skills/dev-build-astro/scripts/check-extracted-entries.js');
    expect(text).not.toContain('writer-manifest');
    expect(text).toContain('--landing-census requires --offer-slug');
  });

  test('the landing lane keeps the splitTitleDescription credit', () => {
    const text = read('.claude/skills/dev-build-astro/scripts/check-extracted-entries.js');
    expect(text).toContain('splitTitleDescription');
  });

  test('no fixture dir invokes the deleted mode', () => {
    expect(read('.claude/skills/dev-build-astro/scripts/verify-check-extracted-entries-fixtures.ts')).not.toContain('writer_manifest');
    const corpus = rel('.claude/skills/dev-build-astro/test/check-extracted-entries');
    const offenders: string[] = [];
    for (const entry of fs.readdirSync(corpus, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const fixtureFile = path.join(corpus, entry.name, 'fixture.json');
      if (!fs.existsSync(fixtureFile)) continue;
      const fixture = JSON.parse(fs.readFileSync(fixtureFile, 'utf8')) as { landing_census?: string; offer_slug?: string };
      if (typeof fixture.landing_census !== 'string' || typeof fixture.offer_slug !== 'string') {
        offenders.push(entry.name);
      }
    }
    expect(offenders, 'cases not migrated to census mode: ' + offenders.join(',')).toEqual([]);
  });
});

describe('criterion 7: missing-fields is gone for the website lane', () => {
  test('website blueprints carry no repairs_with dev-extract-batch on the data verify', () => {
    for (const file of [
      '.claude/workspaces/website/blueprints/local-business-website.md',
      '.claude/workspaces/website/blueprints/national-brand-website.md',
      '.claude/workspaces/website/blueprints/ecommerce-website.md',
      '.claude/workspaces/global/blueprints/_template.md',
    ]) {
      const text = read(file);
      const verifyAt = text.indexOf('name: development-foundation-data-verify');
      if (verifyAt === -1) continue;
      const block = text.slice(verifyAt, verifyAt + 300);
      expect(block, file + ' data verify still repairs with dev-extract-batch').not.toContain('repairs_with: dev-extract-batch');
    }
  });

  test('the coverage subroutine documents no script-producer repair branch', () => {
    const text = read('.claude/skills/test-verify/subroutines/verify/content-extraction-coverage.md');
    expect(text).not.toContain('script:');
    expect(text).not.toContain('extract-template-family');
  });

  test('the targeted missing-fields doc stays lane-generic and names no website extraction', () => {
    const text = stripComments(read('.claude/skills/dev-build-astro/subroutines/targeted/missing-fields.md'));
    expect(text).not.toContain('_approved');
  });
});
