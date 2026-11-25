/**
 * thin-composition-gates test (thin-states-declared criteria 2+3)
 *
 * Spawn-level matrix over the four gates that judge blank collection props:
 * - check-candidate-bindings.js: blank collection passes when the component
 *   declares thin_form, fails naming member and prop when it does not, and a
 *   blank scalar heading fails either way
 * - verify-composition-coverage.js: the same matrix, plus a run with no
 *   component library treats no component as declaring
 * - check-extracted-entries.js: a blanked collection prop on the landing
 *   corpus passes when declared and reports blank-shown when undeclared
 *
 * Plus the verify-thin-state.js gate self-test cases (criterion 2): hand-
 * written dist + page data, green when the thin root carries the matching
 * data-state, red when it is missing, wrong-valued or empty, the finding
 * naming page and section.
 */

import { test, expect, describe } from 'bun:test';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync, type SpawnSyncReturns } from 'node:child_process';

const ROOT: string = resolve(import.meta.dir, '../../..');
const CANDIDATE_CLI = join(ROOT, '.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js');
const COVERAGE_CLI = join(ROOT, '.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js');
const EXTRACTED_CLI = join(ROOT, '.claude/skills/dev-build-astro/scripts/check-extracted-entries.js');
const THIN_STATE_CLI = join(ROOT, '.claude/skills/dev-build-astro/scripts/verify-thin-state.js');
const LANDING_FULL: string = join(ROOT, '.claude/skills/dev-build-astro/test/check-extracted-entries/landing-full');

function scratch(): string {
  return mkdtempSync(join(tmpdir(), 'thin-gates-'));
}

function write(root: string, rel: string, content: string): void {
  const file = join(root, rel);
  mkdirSync(join(file, '..'), { recursive: true });
  writeFileSync(file, content);
}

// ---------------------------------------------------------------------------
// check-candidate-bindings lane
// ---------------------------------------------------------------------------

// One template composition over two members. The collection prop is a blank
// literal array — in this lane a ref-bound prop resolves non-blank whenever
// its source holds any unit, so the literal blank is the sharp razor for the
// blank-collection rule. The heading is a non-blank literal so only the
// collection prop is ever blank.
const candidateComposition = JSON.stringify({
  $schema: 'template-composition-v1',
  templateType: 'service',
  pageCount: 2,
  pages: ['alpha', 'beta'],
  contentArea: {
    sections: [
      {
        order: 1,
        component: 'comp-features',
        shape: 'list-items',
        content_mapping: 'types',
        binding: {
          consumer_id: 'types',
          sources: ['types'],
          component: 'comp-features',
          props: {
            heading: { literal: 'Property Types' },
            items: { literal: [] },
          },
          shown: ['heading', 'items'],
        },
      },
    ],
  },
}, null, 2);

const blankMember = (slug: string): string => `---
slug: ${slug}
route: /services/${slug}/
status: approved
---

# ${slug}

<!-- section: types -->
<!-- /section -->
`;

const fullMember = (slug: string): string => `---
slug: ${slug}
route: /services/${slug}/
status: approved
---

# ${slug}

<!-- section: types -->

## Property Types

- Ants nest in kitchens
- Roaches hide in wall voids

<!-- /section -->
`;

const candidateMap = (thinForm: string | undefined): string => JSON.stringify({
  $schema: 'component-map-v1',
  components: {
    'comp-features': {
      astroComponent: '',
      status: 'needs-creation',
      source: 'content',
      category: 'layout',
      ...(thinForm === undefined ? {} : { thin_form: thinForm }),
    },
  },
}, null, 2);

function candidateFixture(thinForm: string | undefined): string {
  const root = scratch();
  write(root, 'compositions/service.json', candidateComposition);
  write(root, 'content/alpha.md', blankMember('alpha'));
  write(root, 'content/beta.md', fullMember('beta'));
  write(root, 'map/_component-map.json', candidateMap(thinForm));
  mkdirSync(join(root, 'assets'), { recursive: true });
  return root;
}

function runCandidateBindings(root: string): SpawnSyncReturns<string> {
  return spawnSync('node', [
    CANDIDATE_CLI,
    join(root, 'compositions/service.json'),
    join(root, 'content'),
    join(root, 'map/_component-map.json'),
    join(root, 'assets'),
  ], { encoding: 'utf8' });
}

describe('check-candidate-bindings: blank collection props follow the declared thin form', () => {
  test('a blank collection passes when the component declares thin_form', () => {
    const root = candidateFixture('comp-section-note');
    try {
      const res = runCandidateBindings(root);
      expect(res.stdout + res.stderr).not.toMatch(/alpha types blank-shown items/);
      expect(res.status, res.stdout + res.stderr).toBe(0);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test('a blank collection fails naming member and prop when the component declares nothing', () => {
    const root = candidateFixture(undefined);
    try {
      const res = runCandidateBindings(root);
      expect(res.status).toBe(1);
      expect(res.stdout).toMatch(/alpha types blank-shown items/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test('an invalid thin_form value counts as undeclared', () => {
    const root = candidateFixture('comp-other-component');
    try {
      const res = runCandidateBindings(root);
      expect(res.status).toBe(1);
      expect(res.stdout).toMatch(/alpha types blank-shown items/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test('thin_form naming the component itself declares', () => {
    const root = candidateFixture('comp-features');
    try {
      const res = runCandidateBindings(root);
      expect(res.status, res.stdout + res.stderr).toBe(0);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test('a blank scalar heading fails even when thin_form is declared', () => {
    const root = scratch();
    try {
      // heading blank-literal here so the scalar prop is blank alongside
      // the collection, while the declared thin form must still excuse the
      // collection prop alone
      write(root, 'compositions/service.json', candidateComposition.replace('"literal": "Property Types"', '"literal": ""'));
      write(root, 'content/alpha.md', blankMember('alpha'));
      write(root, 'content/beta.md', fullMember('beta'));
      write(root, 'map/_component-map.json', candidateMap('comp-section-note'));
      mkdirSync(join(root, 'assets'), { recursive: true });
      const res = runCandidateBindings(root);
      expect(res.status).toBe(1);
      expect(res.stdout).toMatch(/alpha types blank-shown heading/);
      expect(res.stdout).not.toMatch(/alpha types blank-shown items/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

// ---------------------------------------------------------------------------
// verify-composition-coverage lane
// ---------------------------------------------------------------------------

// Minimal template project: one list-items section, shown [heading, items],
// the member data carrying the heading and no items key.
function coverageFixture(opts: { withLibrary: boolean; thinForm?: string }): string {
  const root = scratch();
  write(root, 'project/.page-map.json', JSON.stringify([
    {
      route: '/services/alpha/',
      unit_id: 'alpha',
      data_file: 'src/data/services/alpha.json',
      template: 'service',
      sources: [],
    },
  ], null, 2));
  write(root, 'project/src/data/services/alpha.json', JSON.stringify({
    slug: 'alpha',
    route: '/services/alpha/',
    pageType: 'TEMPLATE',
    sections: {
      types: {
        sectionId: 'types',
        parseStatus: 'structured',
        component: 'comp-features',
        heading: 'Property Types',
      },
    },
  }, null, 2));
  write(root, 'maps/templates/service.json', JSON.stringify({
    $schema: 'template-composition-v1',
    templateType: 'service',
    pages: ['alpha'],
    contentArea: {
      sections: [
        {
          order: 1,
          component: 'comp-features',
          shape: 'list-items',
          content_mapping: 'types',
          binding: {
            consumer_id: 'types',
            sources: ['types'],
            component: 'comp-features',
            props: {
              heading: { ref: 'types' },
              items: { ref: 'types' },
            },
            shown: ['heading', 'items'],
          },
        },
      ],
    },
  }, null, 2));
  if (opts.withLibrary) {
    write(root, 'library/_component-map.json', JSON.stringify({
      $schema: 'component-map-v1',
      components: {
        'comp-features': {
          astroComponent: '',
          status: 'needs-creation',
          source: 'content',
          category: 'layout',
          ...(opts.thinForm === undefined ? {} : { thin_form: opts.thinForm }),
        },
      },
    }, null, 2));
  }
  return root;
}

function runCoverage(root: string, withLibrary: boolean): SpawnSyncReturns<string> {
  const args = [
    COVERAGE_CLI,
    '--project-path', join(root, 'project'),
    '--composition-maps-path', join(root, 'maps'),
  ];
  if (withLibrary) args.push('--component-library-path', join(root, 'library'));
  return spawnSync('node', args, { encoding: 'utf8' });
}

describe('verify-composition-coverage: blank collection props follow the declared thin form', () => {
  test('a blank collection passes when the component declares thin_form', () => {
    const root = coverageFixture({ withLibrary: true, thinForm: 'comp-section-note' });
    try {
      const res = runCoverage(root, true);
      expect(res.status, res.stdout + res.stderr).toBe(0);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test('a blank collection fails naming member and prop when undeclared', () => {
    const root = coverageFixture({ withLibrary: true });
    try {
      const res = runCoverage(root, true);
      expect(res.status).toBe(1);
      expect(res.stdout + res.stderr).toMatch(/alpha/);
      expect(res.stdout + res.stderr).toMatch(/items/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test('a run without a component library treats no component as declaring', () => {
    const root = coverageFixture({ withLibrary: false, thinForm: 'comp-section-note' });
    try {
      const res = runCoverage(root, false);
      expect(res.status).toBe(1);
      expect(res.stdout + res.stderr).toMatch(/items/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test('a blank scalar heading fails even when thin_form is declared', () => {
    const root = coverageFixture({ withLibrary: true, thinForm: 'comp-section-note' });
    try {
      // blank the scalar heading in the data file
      const file = join(root, 'project/src/data/services/alpha.json');
      const data = JSON.parse(readFileSync(file, 'utf8'));
      data.sections.types.heading = '';
      writeFileSync(file, JSON.stringify(data, null, 2));
      const res = runCoverage(root, true);
      expect(res.status).toBe(1);
      expect(res.stdout + res.stderr).toMatch(/heading/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

// ---------------------------------------------------------------------------
// check-extracted-entries lane
// ---------------------------------------------------------------------------

function checkLanding(root: string): SpawnSyncReturns<string> {
  return spawnSync('bun', [
    EXTRACTED_CLI,
    '--data', 'data', '--writer', 'landing_copy',
    '--landing-census', 'landing_copy', '--offer-slug', 'offer-a',
    '--composition', 'composition',
    '--component-map', 'deliverables/design/components/landing/_component-map.json',
    '--component-root', root, '--manifest', 'manifest.yaml', '--log', 'log.md',
    '--asset-root', root, '--ia', 'ia.md',
  ], { cwd: root, encoding: 'utf8' });
}

function blankBenefitsProp(root: string, prop: 'heading' | 'items'): void {
  const file = join(root, 'data/landing.json');
  const page = JSON.parse(readFileSync(file, 'utf8')) as {
    sections: { benefits: { heading?: string; items?: { title: string; description: string }[] } };
  };
  delete page.sections.benefits[prop];
  writeFileSync(file, JSON.stringify(page, null, 2));
}

function declareThinForm(root: string, component: string): void {
  const file = join(root, 'deliverables/design/components/landing/_component-map.json');
  const map = JSON.parse(readFileSync(file, 'utf8'));
  map.components[component].thin_form = 'comp-section-note';
  writeFileSync(file, JSON.stringify(map, null, 2));
}

describe('check-extracted-entries: blank collection props follow the declared thin form', () => {
  test('a blank collection passes when the component declares thin_form', () => {
    const root = scratch();
    try {
      cpSync(LANDING_FULL, root, { recursive: true });
      blankBenefitsProp(root, 'items');
      declareThinForm(root, 'comp-section-benefits');
      const res = checkLanding(root);
      expect(res.stdout).not.toMatch(/blank-shown items/);
      expect(res.status, res.stdout + res.stderr).toBe(0);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test('a blank collection fails naming the prop when undeclared', () => {
    const root = scratch();
    try {
      cpSync(LANDING_FULL, root, { recursive: true });
      blankBenefitsProp(root, 'items');
      const res = checkLanding(root);
      expect(res.status).toBe(1);
      expect(res.stdout).toMatch(/blank-shown items/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test('a blank heading fails when the component declares thin_form', () => {
    const root: string = scratch();
    try {
      cpSync(LANDING_FULL, root, { recursive: true });
      blankBenefitsProp(root, 'heading');
      blankBenefitsProp(root, 'items');
      declareThinForm(root, 'comp-section-benefits');
      const res: SpawnSyncReturns<string> = checkLanding(root);
      expect(res.status, res.stdout + res.stderr).toBe(1);
      expect(res.stdout).toMatch(/^landing-page benefits blank-shown heading dev-extract-batch$/m);
      expect(res.stdout).not.toMatch(/^landing-page benefits blank-shown items /m);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

// ---------------------------------------------------------------------------
// verify-thin-state gate (criterion 2): hand-written dist + page data
// ---------------------------------------------------------------------------

// The fixture project mirrors what the gate reads at post-build time:
// compositions naming one thin-form section, page data holding the member
// counts, a component library map declaring thin_form, and dist HTML.
function thinStateProject(root: string, opts: { count: number; distState: string | null | 'absent-attr' }): void {
  write(root, 'project/.page-map.json', JSON.stringify([
    {
      route: '/services/alpha/',
      unit_id: 'alpha',
      data_file: 'src/data/services/alpha.json',
      template: 'service',
      sources: [],
    },
  ], null, 2));
  const items = Array.from({ length: opts.count }, (_, index) => ({ title: 'Item ' + index, content: 'Body ' + index }));
  const entry: Record<string, unknown> = {
    sectionId: 'types',
    parseStatus: 'structured',
    component: 'comp-features',
    heading: 'Property Types',
  };
  if (opts.count > 0) entry.items = items;
  write(root, 'project/src/data/services/alpha.json', JSON.stringify({
    slug: 'alpha',
    route: '/services/alpha/',
    pageType: 'TEMPLATE',
    sections: { types: entry },
  }, null, 2));
  write(root, 'maps/templates/service.json', JSON.stringify({
    $schema: 'template-composition-v1',
    templateType: 'service',
    pages: ['alpha'],
    contentArea: {
      sections: [
        {
          order: 1,
          component: 'comp-features',
          shape: 'list-items',
          content_mapping: 'types',
          binding: {
            consumer_id: 'types',
            sources: ['types'],
            component: 'comp-features',
            props: { heading: { ref: 'types' }, items: { ref: 'types' } },
            shown: ['heading', 'items'],
          },
        },
      ],
    },
  }, null, 2));
  write(root, 'library/_component-map.json', JSON.stringify({
    $schema: 'component-map-v1',
    components: {
      'comp-features': {
        astroComponent: '',
        status: 'needs-creation',
        source: 'content',
        category: 'layout',
        thin_form: 'comp-section-note',
      },
    },
  }, null, 2));
  const stateAttr = opts.distState === 'absent-attr' ? '' : ` data-state="${opts.distState}"`;
  write(root, 'project/dist/services/alpha.html', `<html><body>
<section data-section="features" id="types"${stateAttr}>
  <h2>Property Types</h2>
</section>
</body></html>`);
  // the build-origin pair assertDistRoot requires
  write(root, 'project/.build-published.json', JSON.stringify({ build_id: 'thin-fixture' }));
  write(root, 'project/dist/.build-origin.json', JSON.stringify({ build_id: 'thin-fixture' }));
}

function runThinState(root: string): SpawnSyncReturns<string> {
  return spawnSync('node', [
    THIN_STATE_CLI,
    join(root, 'project'),
    '--dist-root', join(root, 'project/dist'),
    '--composition-maps-path', join(root, 'maps'),
    '--component-library-path', join(root, 'library'),
  ], { encoding: 'utf8' });
}

describe('verify-thin-state: the post-build data-state check', () => {
  test('green: a one-member thin section carrying data-state="single" passes', () => {
    const root = scratch();
    try {
      thinStateProject(root, { count: 1, distState: 'single' });
      const res = runThinState(root);
      expect(res.status, res.stdout + res.stderr).toBe(0);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test('green: a zero-member thin section carrying data-state="empty" passes', () => {
    const root = scratch();
    try {
      thinStateProject(root, { count: 0, distState: 'empty' });
      const res = runThinState(root);
      expect(res.status, res.stdout + res.stderr).toBe(0);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test('green: a two-member section of a declaring component is not judged', () => {
    const root = scratch();
    try {
      thinStateProject(root, { count: 2, distState: 'absent-attr' });
      const res = runThinState(root);
      expect(res.status, res.stdout + res.stderr).toBe(0);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test('red: a thin section missing data-state fails naming page and section', () => {
    const root = scratch();
    try {
      thinStateProject(root, { count: 1, distState: 'absent-attr' });
      const res = runThinState(root);
      expect(res.status).toBe(1);
      const out = res.stdout + res.stderr;
      expect(out).toMatch(/alpha/);
      expect(out).toMatch(/types/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test('red: a wrong data-state value fails', () => {
    const root = scratch();
    try {
      thinStateProject(root, { count: 0, distState: 'single' });
      const res = runThinState(root);
      expect(res.status).toBe(1);
      expect(res.stderr + res.stdout).toMatch(/THIN_STATE|data-state/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test('red: an empty data-state counts as absent', () => {
    const root = scratch();
    try {
      thinStateProject(root, { count: 1, distState: '' });
      const res = runThinState(root);
      expect(res.status).toBe(1);
      expect(res.stderr + res.stdout).toMatch(/THIN_STATE|data-state/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test('red: a one-member section carrying data-state="empty" mismatches', () => {
    const root = scratch();
    try {
      thinStateProject(root, { count: 1, distState: 'empty' });
      const res = runThinState(root);
      expect(res.status).toBe(1);
      expect(res.stderr + res.stdout).toMatch(/THIN_STATE|data-state/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
