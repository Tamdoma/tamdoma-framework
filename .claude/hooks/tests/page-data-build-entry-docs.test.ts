/**
 * page-data-build-entry doc-pins (cheap half; no builds spawned).
 *
 * Pins the documentation edits of leaf page-data-build-entry:
 *
 * - Every framework build call site of the website lane routes through the one
 *   build entry command (scripts/build-entry.ts): build-verify Step 1,
 *   whole-skill-default Phase 15, post-build-gate's commands block, and the
 *   parallel.md rewrite lane. The inline CSP pre-build prose is absorbed into
 *   the entry. rebuild.md and the deploy/handover docs keep `npm run build`
 *   untouched (offer-scoped and deploy-freshness lanes are out of scope).
 * - prep/derive-page-data.md invokes the shared derivation runner
 *   (derive-page-data.ts) instead of a hand-written per-family loop.
 * - The post-derivation page-data writes are gone from image-prop-wiring
 *   Step 5, media-asset-integration Steps 4/4B/5 and team-data-integration
 *   Step 5 for the website lane, while their validation/halt tokens and the
 *   offer-lane writes survive.
 * - Targeted apply rounds carry writer/composition inputs and the
 *   edit-evidence contract gains `source_files`.
 * - Offer reservation and routing stay unchanged versus main, and the landing
 *   blueprint dispatches offer extraction with its offer project binding.
 *
 * These tests are RED before implementation: build-entry.ts does not exist
 * and the write-back sentences are still present.
 */

import { describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { parseBlueprintPhases, parseBlueprintProjectBinding, type ParsedPhase } from '../infrastructure/phase-actor';

const repoRoot: string = path.resolve(import.meta.dir, '../../..');
const SKILLS: string = path.join(repoRoot, '.claude', 'skills');
const ASTRO: string = path.join(SKILLS, 'dev-build-astro');

const read = (abs: string): string => fs.readFileSync(abs, 'utf8');
const skillFile = (...parts: string[]): string => path.join(SKILLS, ...parts);

const BUILD_VERIFY: string = path.join(ASTRO, 'subroutines', 'phases', 'build-verify.md');
const WHOLE_SKILL: string = path.join(ASTRO, 'subroutines', 'phases', 'whole-skill-default.md');
const POST_BUILD_GATE: string = path.join(ASTRO, 'subroutines', 'phases', 'post-build-gate.md');
const REBUILD: string = path.join(ASTRO, 'subroutines', 'phases', 'rebuild.md');
const PARALLEL: string = path.join(repoRoot, '.claude', 'workflow', 'orchestrator', 'parallel.md');
const DERIVE_PREP: string = path.join(ASTRO, 'subroutines', 'prep', 'derive-page-data.md');
const IMAGE_WIRING: string = path.join(ASTRO, 'subroutines', 'phases', 'image-prop-wiring.md');
const MEDIA_INTEGRATION: string = path.join(ASTRO, 'subroutines', 'phases', 'media-asset-integration.md');
const TEAM_INTEGRATION: string = path.join(ASTRO, 'subroutines', 'phases', 'team-data-integration.md');
const APPLY_CHANGE: string = path.join(ASTRO, 'subroutines', 'targeted', 'apply-change.md');
const APPLY_ANNOTATIONS: string = path.join(ASTRO, 'subroutines', 'targeted', 'apply-site-annotations.md');

// A build invocation of the project's own package script, as a shell command
// rather than a prose mention. Matches `npm run build` at the start of a code
// line (optionally behind a cd subshell), not inside sentences.
const BUILD_COMMAND_LINE: RegExp = /^\s*(?:\(cd [^\n]*&&\s*)?npm run build/m;

describe('build call sites route through the one build entry', () => {
  const ENTRY_TOKEN = 'scripts/build-entry.ts';

  for (const [label, abs] of [
    ['build-verify.md', BUILD_VERIFY],
    ['whole-skill-default.md', WHOLE_SKILL],
    ['post-build-gate.md', POST_BUILD_GATE],
  ] as const) {
    test(`${label} invokes the build entry`, () => {
      expect(read(abs)).toContain(ENTRY_TOKEN);
    });
    test(`${label} carries no bare npm run build command line`, () => {
      expect(BUILD_COMMAND_LINE.test(read(abs))).toBe(false);
    });
  }

  test('build-verify.md passes the writer content input to the entry', () => {
    const text: string = read(BUILD_VERIFY);
    const entryLines: string[] = text.split('\n').filter((line) => line.includes(ENTRY_TOKEN) || line.trimStart().startsWith('--'));
    expect(entryLines.some((line) => line.includes('--writer-content'))).toBe(true);
    expect(entryLines.some((line) => line.includes('--compositions'))).toBe(true);
  });

  test('build-verify.md no longer carries the inline pre-build CSP compile step', () => {
    const text: string = read(BUILD_VERIFY);
    // The compile survives only inside the entry script itself; the route
    // doc must not instruct a separate pre-build compile step.
    expect(text).not.toContain('write-policy.ts');
    expect(text).not.toMatch(/pre-build csp/i);
  });

  test('parallel.md rewrite lane builds through the entry and drops the approved-page-data save', () => {
    const text: string = read(PARALLEL);
    const rewriteSection: string = text.slice(text.indexOf('### Selected-page rewrite'));
    expect(rewriteSection).not.toContain('approved-page-data.js save');
    expect(rewriteSection).toContain(ENTRY_TOKEN);
  });

  test('rebuild.md is untouched: still npm run build, no build entry', () => {
    const text: string = read(REBUILD);
    expect(text).toContain('npm run build');
    expect(text).not.toContain(ENTRY_TOKEN);
  });
});

describe('derivation runner ownership', () => {
  test('the derivation runner script exists', () => {
    expect(fs.existsSync(path.join(ASTRO, 'scripts', 'derive-page-data.ts'))).toBe(true);
  });

  test('the build entry script exists', () => {
    expect(fs.existsSync(path.join(ASTRO, 'scripts', 'build-entry.ts'))).toBe(true);
  });

  test('prep/derive-page-data.md invokes the runner, not a hand-written extract loop', () => {
    const text: string = read(DERIVE_PREP);
    expect(text).toContain('derive-page-data.ts');
    const commandLines: string[] = text.split('\n').filter((line) => line.includes('extract-template-family.ts'));
    const loopInvocations: string[] = commandLines.filter((line) => /--family/.test(line));
    expect(loopInvocations).toEqual([]);
  });
});

describe('post-derivation page-data writes removed, validations kept', () => {
  test('image-prop-wiring keeps its validation gates after the write-back removal', () => {
    const text: string = read(IMAGE_WIRING);
    // Step 4's HALT predicate and Step 6's assignment recheck are
    // validation-only and survive; Step 5's published-file check stays after
    // publish per the design.
    expect(text).toContain('IMAGE_PROP_SOURCE_MISSING');
    expect(text).toContain('IMAGE_PROP_ASSET_MISSING');
    expect(text).toContain('image-slot-assignment');
  });

  test('image-prop-wiring Step 5 no longer writes website page data', () => {
    const text: string = read(IMAGE_WIRING);
    // Today's write-back imperative sentences, verbatim; implementation
    // removes or transforms them for the website lane. They name no offer
    // lane, so their full-file absence is the pin.
    // The write imperatives as they read today, verbatim. Implementation
    // removes or lane-scopes them; any reworded offer-lane write must not
    // keep these unconditional forms.
    expect(text).not.toContain('Set `entry.images = SectionImage[]`');
    expect(text).not.toContain('set `entry.image = entry.images[0]`');
    // The step keeps a validation role; the derivation authority sentence
    // implementation adds is pinned so a bare deletion of the step cannot pass.
    expect(text).toMatch(/derivation/);
  });

  test('media-asset-integration Steps 4/4B/5 no longer write website page data', () => {
    const text: string = read(MEDIA_INTEGRATION);
    expect(text).not.toContain('Add `galleryImages` field from manifest gallery entries');
    expect(text).not.toContain('update `heroImage` path');
    expect(text).toMatch(/derivation/);
  });

  test('team-data-integration Step 5 no longer writes website page data', () => {
    const text: string = read(TEAM_INTEGRATION);
    expect(text).toMatch(/derivation/);
  });
});

describe('targeted apply rounds carry writer and composition inputs', () => {
  test('apply-change.md declares writer_content_path and composition_maps_path inputs', () => {
    const text: string = read(APPLY_CHANGE);
    expect(text).toContain('writer_content_path');
    expect(text).toContain('composition_maps_path');
  });

  test('apply-site-annotations.md declares the edit-evidence source_files field', () => {
    const text: string = read(APPLY_ANNOTATIONS);
    expect(text).toContain('source_files');
  });

  test('apply-change.md declares the edit-evidence source_files field', () => {
    expect(read(APPLY_CHANGE)).toContain('source_files');
  });

  test('both targeted routes declare edit_evidence in their outputs so validation sees it', () => {
    for (const abs of [APPLY_CHANGE, APPLY_ANNOTATIONS]) {
      const text: string = read(abs);
      const frontmatter: string = text.slice(0, text.indexOf('---', 4));
      const outputsBlock: string = frontmatter.slice(frontmatter.indexOf('outputs:'));
      expect(outputsBlock, `${path.basename(abs)} outputs block`).toContain('edit_evidence');
    }
  });
});

describe('build-verify required inputs (criterion: writer and compositions are mandatory)', () => {
  // writer_content_path is variants-required for the website blueprints (the
  // mechanism that already existed on main): base-required would break the
  // advertising-landing-page lane, whose entry skips derivation under
  // offer_slug. composition_maps_path is already base-required on main. The
  // dispatch-time supply comes from the website blueprints'
  // development-build-verify inputs binding both keys.
  test('build-verify.md variants require writer_content_path for the website blueprints', () => {
    const text: string = read(BUILD_VERIFY);
    const variantsIndex: number = text.indexOf('variants:');
    expect(variantsIndex).toBeGreaterThan(-1);
    const variantsBlock: string = text.slice(variantsIndex, text.indexOf('outputs:'));
    expect(variantsBlock).toContain('writer_content_path');
    expect(variantsBlock).toContain('local-business-website');
    expect(variantsBlock).toContain('national-brand-website');
    expect(variantsBlock).toContain('ecommerce-website');
  });

  test('website blueprints bind writer_content_path and composition_maps_path into development-build-verify', () => {
    for (const blueprint of ['local-business-website.md', 'national-brand-website.md', 'ecommerce-website.md']) {
      const abs: string = path.join(repoRoot, '.claude', 'workspaces', 'website', 'blueprints', blueprint);
      const text: string = read(abs);
      const phaseIndex: number = text.indexOf('name: development-build-verify');
      expect(phaseIndex, `${blueprint} development-build-verify phase`).toBeGreaterThan(-1);
      const nextPhase: number = text.indexOf('- name:', phaseIndex + 10);
      const phaseBlock: string = text.slice(phaseIndex, nextPhase === -1 ? phaseIndex + 900 : nextPhase);
      expect(phaseBlock, `${blueprint} writer binding`).toContain('writer_content_path');
      expect(phaseBlock, `${blueprint} compositions binding`).toContain('composition_maps_path');
    }
  });
});

describe('offer lane byte-freeze', () => {
  const frozen: readonly string[] = [
    '.claude/skills/dev-build-astro/subroutines/prep/offer-reservation.md',
    '.claude/skills/_shared/scripts/offer-routes.ts',
  ];

  for (const rel of frozen) {
    test(`${rel} is unchanged versus main`, () => {
      const show = spawnSync('git', ['show', `main:${rel}`], { cwd: repoRoot, encoding: 'utf8' });
      expect(show.status, `git show main:${rel}: ${show.stderr}`).toBe(0);
      expect(read(path.join(repoRoot, rel))).toBe(show.stdout);
    });
  }
});

test('advertising landing-page dispatch uses the offer extraction route and project binding', () => {
  const blueprint: string = 'landing-pages/advertising-landing-page';
  const phase: ParsedPhase | undefined = parseBlueprintPhases(blueprint)
    ?.find((entry: ParsedPhase) => entry.name === 'development-data-extraction-prep');
  expect(phase).toMatchObject({ skill: 'dev-build-astro', route: 'offer-data-extraction-prep' });
  expect(parseBlueprintProjectBinding(blueprint)).toBe('offer_slug');
});
