// display-design-rule-owner criterion 2/3: the site package rule list is
// printed once per rendered design context from the live sitePackageRules
// export — the same export parseSitePackage/validateSitePackage enforce — and
// no designer subroutine carries a copy. The network-plan route never saw the
// list and still does not. Free proof: no model session.
import { afterAll, describe, expect, test } from 'bun:test';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { buildContext } from '../../_shared/scripts/context-build';
import { TEST_SPEC_ROOT_ENV } from '../../_shared/libraries/repo-paths';
import { MANIFEST_VERSION, SITE_PACKAGE_RULES, sitePackageRules } from '../../_shared/libraries/site-design';

const SUBROUTINES = resolve(import.meta.dir, '..', 'subroutines');
const SITE_DESIGN = join(SUBROUTINES, 'units', 'site-design.md');
const SITE_DESIGN_REPAIR = join(SUBROUTINES, 'repairs', 'site-design-repair.md');

const occurs = (text: string, needle: string): number => text.split(needle).length - 1;

const specRoot = mkdtempSync(join(tmpdir(), 'site-rules-context-'));
const writeHandoff = (name: string, body: Record<string, unknown>): string => {
  writeFileSync(join(specRoot, name), JSON.stringify(body));
  return '/.spec/' + name;
};

const build = (handoffPath: string): string => {
  const previous = process.env[TEST_SPEC_ROOT_ENV];
  process.env[TEST_SPEC_ROOT_ENV] = specRoot;
  try {
    const result = buildContext({ skillName: 'design-satellite-homepage', handoffPath });
    if (result.status === 'fail') throw new Error(result.reason);
    return result.text;
  } finally {
    if (previous === undefined) delete process.env[TEST_SPEC_ROOT_ENV];
    else process.env[TEST_SPEC_ROOT_ENV] = previous;
  }
};

// design-prep.ts shape: direct mode, route 'default' for the site-design lane;
// a design repair carries inputs.repair.kind 'design' (REPAIR_OWNERS).
const DESIGN_HANDOFF = writeHandoff('design-default.json', {
  $schema: 'handoff-v1',
  id: 't',
  mode: 'direct',
  skill: 'design-satellite-homepage',
  route: 'default',
  objective: 'design',
  inputs: {},
  outputs: {},
});

const DESIGN_REPAIR_HANDOFF = writeHandoff('design-repair.json', {
  $schema: 'handoff-v1',
  id: 't',
  mode: 'direct',
  skill: 'design-satellite-homepage',
  route: 'default',
  objective: 'design repair',
  inputs: { repair: { kind: 'design' } },
  outputs: {},
});

const NETWORK_PLAN_HANDOFF = writeHandoff('design-network-plan.json', {
  $schema: 'handoff-v1',
  id: 't',
  mode: 'direct',
  skill: 'design-satellite-homepage',
  route: 'network-plan',
  objective: 'network plan',
  inputs: {},
  outputs: {},
});

describe('site package rules delivery', () => {
  test('the default route context prints the live export once, not twice', () => {
    const text = build(DESIGN_HANDOFF);
    expect(occurs(text, SITE_PACKAGE_RULES), 'SITE_PACKAGE_RULES occurrences in default route').toBe(1);
    expect(occurs(text, '## Rule: site package')).toBe(1);
    expect(occurs(text, 'SITE_PACKAGE_HEADER_FIT:')).toBe(1);
  });

  test('a design repair context prints the list once', () => {
    const text = build(DESIGN_REPAIR_HANDOFF);
    expect(occurs(text, SITE_PACKAGE_RULES), 'SITE_PACKAGE_RULES occurrences in repair context').toBe(1);
    expect(occurs(text, 'SITE_PACKAGE_HEADER_FIT:')).toBe(1);
  });

  test('the printed text is the live export: values move together, no stale copy', () => {
    const text = build(DESIGN_HANDOFF);
    expect(text).toContain(`manifest_version is ${MANIFEST_VERSION}`);
    const altered = sitePackageRules({ manifestVersion: 999 });
    expect(occurs(text, altered), 'a stale or overridden copy must not print').toBe(0);
  });

  test('the network-plan route holds no package rule list', () => {
    const text = build(NETWORK_PLAN_HANDOFF);
    expect(occurs(text, SITE_PACKAGE_RULES)).toBe(0);
  });

  // photos-render-as-supplied criterion 4: the photo rule is carried once
  // in the published list and reaches the designer once through the
  // printed export.
  test('the package rules carry the photo-pixels rule once', () => {
    expect(occurs(SITE_PACKAGE_RULES, 'SITE_PACKAGE_PHOTO_PIXELS:')).toBe(1);
    const text = build(DESIGN_HANDOFF);
    expect(occurs(text, 'SITE_PACKAGE_PHOTO_PIXELS:')).toBe(1);
  });

  test('scriptless-menu criterion 8: the rules text names the reserved group name', async () => {
    // The printed list reads the one exported constant the emitter uses,
    // so the designer learns the exact value the renderer emits.
    const { NAV_GROUP_NAME } = (await import('../../_shared/libraries/site-design')) as unknown as {
      NAV_GROUP_NAME: string;
    };
    expect(SITE_PACKAGE_RULES).toContain('name="' + NAV_GROUP_NAME + '"');
    expect(SITE_PACKAGE_RULES).toContain('reserved');
  });

  test('no designer subroutine holds a copy of the list', () => {
    // Sentinels catch the rule lines no matter how the export drifts: an
    // exact-match check would pass against a stale copy.
    for (const file of [SITE_DESIGN, SITE_DESIGN_REPAIR]) {
      const content = readFileSync(file, 'utf8');
      for (const sentinel of ['SITE_PACKAGE_MANIFEST:', 'SITE_PACKAGE_TEXT_REPEAT:', 'SITE_PACKAGE_BINDING:']) {
        expect(content, file + ' still holds rule line ' + sentinel).not.toContain(sentinel);
      }
    }
  });
});

afterAll(() => {
  rmSync(specRoot, { recursive: true, force: true });
});
