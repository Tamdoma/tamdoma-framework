/**
 * check-review-edit-derivation.test.ts — the website lane's composition
 * derivation gate (plan D12). check-review-edit.ts check website must resolve
 * the sibling compositions tree
 * (<workspace>/deliverables/design/compositions/<project>/), run
 * extract-template-family.ts --check over the family that claims each reviewed
 * unit, and emit copy_shape / binding_drift findings naming file and line.
 *
 * Each case builds a workspace-shaped tree under mkdtemp:
 *   .spec/workspaces/ws/deliverables/writing/pages/proj/{manifest.yaml,service-pages/*.md}
 *   .spec/workspaces/ws/deliverables/design/compositions/proj/{templates/,assignment-manifest.json,_secondary-units.txt}
 */
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { afterAll, describe, expect, test } from 'bun:test';

const ROOT = join(import.meta.dir, '..', '..', '..');
const HOOK = join(ROOT, '.claude/skills/write-review-copy/scripts/check-review-edit.ts');
const WORKSPACE = 'workspaces/ws/deliverables';
const PROJECT = 'proj';

const tempRoots: string[] = [];
afterAll(() => {
  for (const root of tempRoots) rmSync(root, { recursive: true, force: true });
});

const PAGE_HEAD = (slug: string): string => `---
slug: ${slug}
route: /${slug}
status: complete
---

`;

const PAGE_TAIL = `
<!-- METADATA -->

## Handoff Notes

- Done.
`;

// Clean member: every types-section line is claimable by heading/intro/items.
const cleanPage = (slug: string): string =>
  PAGE_HEAD(slug) + `<!-- section: types -->
## Property Types

Covers the kinds we treat.

- Ants in kitchens
- Roaches in wall voids

<!-- section: related -->
## Related pages

- [Home](/)
` + PAGE_TAIL;

// copy_shape defect: related-links items require href (D3/D4), the last line
// of the related section is a plain unmatched line -> ITEM_FIELD_MISSING.
const brokenCopyPage = (slug: string): string =>
  PAGE_HEAD(slug) + `<!-- section: types -->
## Property Types

Covers the kinds we treat.

- Ants in kitchens
- Roaches in wall voids

<!-- section: related -->
## Related pages

- [Home](/)
A plain line with no link.
` + PAGE_TAIL;

// binding_drift defect: an extra writer section no composition binds.
const orphanSectionPage = (slug: string): string =>
  cleanPage(slug).replace(PAGE_TAIL, `
<!-- section: orphan -->
## Unbound extra

This section has no composition binding.
` + PAGE_TAIL);

// member-scoped structural failure: the composition binds 'types', the
// rewrite renamed the section to 'pest-types' -> the member reports
// UNRESOLVED_CONTENT_SOURCE and the rest of the family still derives.
const renamedSectionPage = (slug: string): string =>
  cleanPage(slug).replace('<!-- section: types -->', '<!-- section: pest-types -->');

// residual family abort: a duplicated section marker throws INVALID_INPUT
// inside parseWriterSections with no HALT line; the run dies mid-family and
// any member after it produces no outcome.
const dupMarkerPage = (slug: string): string =>
  cleanPage(slug).replace('<!-- section: related -->', '<!-- section: types -->');

const TEMPLATE = (pages: string[]): string =>
  JSON.stringify({
    $schema: 'template-composition-v1',
    templateType: PROJECT,
    pageCount: pages.length,
    pages,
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
              intro: { ref: 'types' },
              items: { ref: 'types' },
            },
            shown: ['heading', 'items'],
          },
        },
        {
          order: 2,
          component: 'comp-services-grid',
          shape: 'related-links',
          content_mapping: 'related',
          binding: {
            consumer_id: 'related',
            sources: ['related'],
            component: 'comp-services-grid',
            props: {
              heading: { ref: 'related' },
              items: { ref: 'related' },
            },
            shown: ['heading'],
          },
        },
      ],
    },
  }, null, 2);

const COMPOSITIONS_MANIFEST = `blueprint: fixture
skill: design-create-compositions
status: in_progress
units:
  - unit_id: ${PROJECT}
    unit_type: template
    path: templates/${PROJECT}.json
    members:
      - alpha
      - beta
    wireframe_path: null
    status: complete
`;

interface FixtureSpec {
  pages: Record<string, string>; // unit_id -> markdown
  compositions?: { manifest?: boolean };
  template?: string; // template JSON text; default binds 'types' + 'related'
}

const buildWorkspace = (spec: FixtureSpec): { root: string; target: string } => {
  const root = mkdtempSync(join(tmpdir(), 'check-review-edit-derivation-'));
  tempRoots.push(root);
  const target = join(root, '.spec', WORKSPACE, 'writing/pages', PROJECT);
  mkdirSync(join(target, 'service-pages'), { recursive: true });
  // No spec_path rows: record must not resolve them (they would land in the
  // preload's TAMDOMA_TEST_SPEC_ROOT sandbox, outside this fixture).
  const units = Object.keys(spec.pages).map((id) => {
    writeFileSync(join(target, 'service-pages', id + '.md'), spec.pages[id]!);
    return `  - unit_id: ${id}
    unit_type: service-page
    path: service-pages/${id}.md
    route: /${id}
    status: complete`;
  });
  writeFileSync(
    join(target, 'manifest.yaml'),
    `blueprint: fixture
project: ${PROJECT}
skill: write-content
status: in_progress
total_units: ${units.length}
units:
` + units.join('\n') + '\n',
  );
  if (spec.compositions !== undefined) {
    const dir = join(root, '.spec', WORKSPACE, 'design/compositions', PROJECT);
    mkdirSync(join(dir, 'templates'), { recursive: true });
    writeFileSync(join(dir, 'templates', PROJECT + '.json'), spec.template ?? TEMPLATE(Object.keys(spec.pages)));
    writeFileSync(join(dir, 'assignment-manifest.json'), JSON.stringify({ revision: 'fixture', slots: [] }, null, 2));
    writeFileSync(join(dir, '_secondary-units.txt'), '# SECONDARY writer unit ids\n');
    if (spec.compositions.manifest === true) {
      writeFileSync(join(dir, 'manifest.yaml'), COMPOSITIONS_MANIFEST);
    }
  }
  return { root, target };
};

interface RunResult {
  status: number;
  stdout: string;
  stderr: string;
}

const run = (args: string[]): RunResult => {
  const res = spawnSync('bun', [HOOK, ...args], { cwd: ROOT, encoding: 'utf8' });
  return { status: res.status ?? -1, stdout: res.stdout ?? '', stderr: res.stderr ?? '' };
};

const record = (target: string, before: string, units?: string[]): RunResult =>
  run(['record', 'website', target, before, ...(units === undefined ? [] : ['--units', units.join(',')])]);
const check = (target: string, before: string, units?: string[]): RunResult =>
  run(['check', 'website', target, before, ...(units === undefined ? [] : ['--units', units.join(',')])]);

test('pass-clean: reviewed pages with full bindings exit 0', () => {
  const { root, target } = buildWorkspace({
    pages: { alpha: cleanPage('alpha'), beta: cleanPage('beta') },
    compositions: {},
  });
  const before = join(root, 'before.json');
  expect(record(target, before).status).toBe(0);
  const res = check(target, before);
  expect(res.status).toBe(0);
  expect(res.stdout).not.toContain('REVIEW_EDIT_FINDING');
});

test('fail-copy-shape: unmatched line in a required-href collection is ITEM_FIELD_MISSING', () => {
  const { root, target } = buildWorkspace({
    pages: { alpha: cleanPage('alpha'), beta: brokenCopyPage('beta') },
    compositions: {},
  });
  const before = join(root, 'before.json');
  expect(record(target, before).status).toBe(0);
  const res = check(target, before);
  expect(res.status).toBe(1);
  const out = res.stdout + '\n' + res.stderr;
  expect(out).toMatch(/^REVIEW_EDIT_FINDING copy_shape \S*beta\S* ITEM_FIELD_MISSING \S*beta\.md:\d+/m);
});

test('fail-binding-drift: a writer section no composition binds is ORPHAN_CONTENT', () => {
  const { root, target } = buildWorkspace({
    pages: { alpha: cleanPage('alpha'), beta: orphanSectionPage('beta') },
    compositions: {},
  });
  const before = join(root, 'before.json');
  expect(record(target, before).status).toBe(0);
  const res = check(target, before);
  expect(res.status).toBe(1);
  const out = res.stdout + '\n' + res.stderr;
  expect(out).toMatch(/^REVIEW_EDIT_FINDING binding_drift \S*beta\S* ORPHAN_CONTENT \S*beta\.md:\d+/m);
});

describe('fail-mixed-outcomes: one member\'s failure never masks the selected member\'s report', () => {
  // alpha's copy_shape misfit prints before beta's member-scoped structural
  // failure; reviewing beta surfaces it as a located binding_drift finding —
  // the page's first section marker (the renamed marker itself, :7) since
  // the section's only source is absent.
  
  // The F15 order: the unselected member's structural failure sorts first.
  // The selected member must still be derived and report its own located
  // copy finding — and the unselected member's misfit adds no finding.
  test('an unselected member\'s early failure does not mask the selected member\'s copy finding', () => {
    const { root, target } = buildWorkspace({
      pages: { alpha: renamedSectionPage('alpha'), beta: brokenCopyPage('beta') },
      compositions: {},
    });
    const before = join(root, 'before.json');
    expect(record(target, before, ['beta']).status).toBe(0);
    const res = check(target, before, ['beta']);
    expect(res.status).toBe(1);
    const out = res.stdout + '\n' + res.stderr;
    expect(out).toMatch(/^REVIEW_EDIT_FINDING copy_shape beta ITEM_FIELD_MISSING \S*beta\.md:\d+/m);
    expect(out).not.toMatch(/^REVIEW_EDIT_FINDING binding_drift alpha/m);
    expect(out).not.toMatch(/^REVIEW_EDIT_FINDING binding_drift beta MEMBER_UNCHECKED/m);
  });

  // A member whose page throws inside the extractor (duplicate section
  // marker) aborts the run with no HALT line. The selected member sorted
  // after it never derived: the review must still fail with a located
  // MEMBER_UNCHECKED finding at that member's first section marker.
  test('a family abort still fails a selected member that never derived', () => {
    const { root, target } = buildWorkspace({
      pages: { alpha: dupMarkerPage('alpha'), beta: cleanPage('beta') },
      compositions: {},
    });
    const before = join(root, 'before.json');
    expect(record(target, before, ['beta']).status).toBe(0);
    const res = check(target, before, ['beta']);
    expect(res.status).toBe(1);
    const out = res.stdout + '\n' + res.stderr;
    expect(out).toMatch(/^REVIEW_EDIT_FINDING binding_drift beta MEMBER_UNCHECKED service-pages\/beta\.md:7 /m);
  });

  // beta's misfit and delta's reviewed misfit both print before zeta's
  // member-scoped failure; delta keeps its own finding and the unselected
  // member's failure produces no finding at all.
  
  // An unselected member's structural failure does not fail the selected
  // member's review: a clean selected member exits 0 only because the run
  // actually derived it (a DERIVED outcome counts as its completion).
  
  // A halt with no member scope (COMPOSITION_IGNORED on a page where every
  // section is conditional-absent) stays a family finding for any selection.
  
  // a blank scalar shown field is a misfit that carries the member's
  // file:line, while the same member's blank collection prop is not judged
  // in check mode.
  });
