/**
 * page-data-guidance.test.ts — literal-surface checks for the
 * page-data-spine-rerecord leaf (brief done-criteria 1, 2, 3, 4, 5).
 *
 * Pinned literals only: file presence, stage provenance tokens, derived
 * data-path shapes, declared role names, input bindings and the manifest
 * `units: []` contract. Instruction semantics are proven by the recorded
 * stage-10 replay and instruction review in the leaf's implementation, not
 * by wording assertions.
 */

import { describe, expect, test } from 'bun:test';
import * as fs from 'fs';
import * as path from 'path';

const ROOT = path.resolve(__dirname, '../../..');
const rel = (p: string): string => path.join(ROOT, p);
const read = (p: string): string => fs.readFileSync(rel(p), 'utf8');
const exists = (p: string): boolean => fs.existsSync(rel(p));

// Text from the first line containing `from` to the next heading of the
// same or higher level after it (endLevel defaults to `## `).
const block = (text: string, from: string, endHeading = '\n## '): string => {
  const at = text.indexOf(from);
  if (at < 0) return '';
  const rest = text.slice(at);
  const end = rest.indexOf(endHeading, 1);
  return end < 0 ? rest : rest.slice(0, end);
};

const SPINE = '.claude/hooks/tests/fixtures/composition-spine';
const GUIDANCE_FILES = [
  '.claude/skills/dev-build-astro/kit/contracts.md',
  '.claude/skills/dev-build-astro/kit/pattern-page-template.astro',
  '.claude/skills/dev-build-astro/kit/README.md',
  '.claude/skills/dev-assemble-batch/SKILL.md',
  '.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md',
  '.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md',
];
const BLOCK_TOKEN_FILES = [
  '.claude/skills/design-create-components/libraries/canonical-sections/comp-section-text-units.md',
  '.claude/skills/design-create-components/libraries/canonical-sections/comp-section-note.md',
  '.claude/skills/design-create-compositions/kit/contracts.md',
  '.claude/skills/design-create-compositions/subroutines/build/page-composition.md',
];

describe('criterion 1: the spine runs the derivation, not the recorded stand-ins', () => {
  const stages = (): { stages: { n: number; name: string; provenance: string }[] } =>
    JSON.parse(read(`${SPINE}/stages.json`));
  const stage = (n: number) => stages().stages.find((s) => s.n === n)!;

  test('stage 6 provenance names the derivation script, stage 7 its check mode', () => {
    const six = stage(6);
    expect(six.provenance, 'stage 6 must name the derivation script').toMatch(/extract-template-family\.ts/);
    expect(six.provenance).not.toContain('dev-extract-batch');
    const seven = stage(7);
    expect(seven.provenance, 'stage 7 must name the check mode').toMatch(/check|--check/);
    expect(seven.provenance).not.toContain('check-extracted-entries');
  });

  test('the recorded dev-extract-batch stand-in is gone', () => {
    expect(exists(`${SPINE}/recordings/stage-6`), 'recordings/stage-6 must be deleted').toBe(false);
  });

  test('stage-10 inputs hold derived page data (TEMPLATE envelope)', () => {
    for (const slug of ['plumbing', 'drain-cleaning']) {
      const data = JSON.parse(read(`${SPINE}/recordings/stage-10/inputs/page-data/services/${slug}.json`));
      expect(data.pageType, `${slug}.json carries no pageType`).toBe('TEMPLATE');
      expect(typeof data.sections, `${slug}.json carries no sections envelope`).toBe('object');
      expect(data[Object.keys(data.sections)[0]]).toBeUndefined();
    }
  });

  test('stage-11 bindings read the derived path, never _approved', () => {
    const bindings = JSON.parse(read(`${SPINE}/stage11-site/.page-bindings.json`)) as { data_file: string }[];
    for (const b of bindings) {
      expect(b.data_file).toMatch(/^src\/data\/services\/.+\.json$/);
      expect(b.data_file).not.toContain('_approved');
    }
  });
});

describe('criterion 2: model-facing guidance reads typed props at the derived path', () => {
  test('read-model files name normalizePage and name no _approved page-data path', () => {
    for (const file of GUIDANCE_FILES) {
      const text = read(file);
      const stripped = text.replace(/src\/offers\/<slug>\/data\/_approved/g, '');
      expect(stripped, `${file} still names an _approved path`).not.toContain('_approved');
    }
    for (const file of [
      '.claude/skills/dev-build-astro/kit/pattern-page-template.astro',
      '.claude/skills/dev-build-astro/kit/README.md',
      '.claude/skills/dev-assemble-batch/SKILL.md',
      '.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md',
    ]) {
      expect(read(file), `${file} must name normalizePage`).toContain('normalizePage');
    }
  });

  test('guidance names the derived data path and drops block-read helpers', () => {
    const contracts = read('.claude/skills/dev-build-astro/kit/contracts.md');
    expect(contracts).toMatch(/src\/data\/(pages|<family>)\//);
    for (const file of [...GUIDANCE_FILES, ...BLOCK_TOKEN_FILES]) {
      const text = read(file);
      for (const token of ['blocks[]', 'sectionParts', 'toBlock', 'sectionBody', 'sectionProse']) {
        expect(text, `${file} still names ${token}`).not.toContain(token);
      }
    }
  });

  test('component guidance says a collection component renders a text item as text', () => {
    const contracts = read('.claude/skills/design-create-components/kit/contracts.md');
    const textUnits = read('.claude/skills/design-create-components/libraries/canonical-sections/comp-section-text-units.md');
    for (const [file, text] of [['kit/contracts.md', contracts], ['comp-section-text-units.md', textUnits]] as const) {
      expect(text, `${file} must name the role's item sub-fields`).toMatch(/sub-field|subfields|item fields/);
    }
    expect(contracts + textUnits).toMatch(/text item/);
  });
});

describe('criterion 3: vocabulary, validator and contract surfaces', () => {
  test('rule 14 role vocabulary names the member-item roles', () => {
    const contracts = read('.claude/skills/design-create-compositions/kit/contracts.md');
    for (const role of ['testimonials', 'office-directory', 'tv-appearances']) {
      expect(contracts, `role list lacks ${role}`).toContain(role);
    }
    const rule14 = block(contracts, '14. **Section shape declaration');
    expect(rule14, 'rule 14 must name the member-item roles').toMatch(/testimonials|member-item/);
  });

  test('rule 13 and Gate 8 item 6 name the related-links collection items', () => {
    const contracts = read('.claude/skills/design-create-compositions/kit/contracts.md');
    const rule13 = block(contracts, '13. **Content authority');
    expect(rule13).not.toContain('props.links');
    const gate8 = block(read('.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md'), 'Gate 8');
    const item6 = block(gate8, '6. **DataSource-owned props');
    expect(item6).not.toContain('props.links');
    expect(item6).toContain('items');
  });

  test('client-gallery and composition validator require images[].alt on custom compositions', () => {
    const gallery = read('.claude/skills/design-create-components/libraries/canonical-sections/client-gallery.md');
    const propInterface = block(gallery, '## Prop Interface');
    expect(propInterface).toMatch(/alt(?!:?\s*\(optional\))/);
    const example = block(gallery, '## Composition Example');
    expect(example).toContain('"alt"');
    const validator = read('.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md');
    expect(validator).toMatch(/images\[\]\.alt|alt.*required/);
  });

  test('section-shape-contract.md is deleted and its four pointers name the .ts', () => {
    expect(exists('.claude/skills/_shared/schemas/section-shape-contract.md'), 'the .md vocabulary must be deleted').toBe(false);
    const validator = read('.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md');
    expect(validator).not.toContain('section-shape-contract.md');
    const sectionContract = read('.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js');
    expect(sectionContract).not.toContain('section-shape-contract.md');
    const writerKit = read('.claude/skills/write-content/kit/contracts.md');
    expect(writerKit).not.toContain('section-shape-contract.md');
    for (const [name, text] of [['validator', validator], ['section-contract', sectionContract], ['writer kit', writerKit]] as const) {
      expect(text, `${name} must point at the .ts`).toContain('section-shape-contract.ts');
    }
  });

  test('SectionImage.source lists only what image-prop-wiring accepts', () => {
    const contracts = read('.claude/skills/dev-build-astro/kit/contracts.md');
    const sectionImage = block(contracts, 'SectionImage');
    expect(sectionImage).not.toBe('');
    expect(sectionImage).not.toContain('site-media-map');
    expect(sectionImage).toContain('"composition"');
  });
});

describe('criterion 4: Step 8 names homeHref and treats block as optional', () => {
  const step8 = (): string => block(
    read('.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md'),
    'Step 8: Emit Status Pages',
  );
  test('Step 8 section', () => {
    const text = step8();
    expect(text, 'Step 8 missing').not.toBe('');
    expect(text, 'Step 8 must name homeHref').toContain('homeHref');
    expect(text, 'Step 8 must mark block optional').toMatch(/block.*optional|optional.*block/s);
  });
});

describe('criterion 5: extraction route, blueprints and the zero-unit contract', () => {
  test('data-extraction-prep ends with the derivation step', () => {
    const skill = read('.claude/skills/dev-build-astro/SKILL.md');
    const route = block(skill, 'data-extraction-prep:');
    expect(route).not.toBe('');
    const steps = route.split('\n').filter((l) => l.trim().startsWith('- '));
    expect(steps[steps.length - 1], 'last prep step must be the derivation').toMatch(/derive|extract-template-family/);
  });

  test('website blueprints bind meta_mapping_path on development-data-extraction-prep', () => {
    for (const bp of [
      '.claude/workspaces/website/blueprints/national-brand-website.md',
      '.claude/workspaces/website/blueprints/local-business-website.md',
      '.claude/workspaces/website/blueprints/ecommerce-website.md',
    ]) {
      const prep = block(read(bp), 'name: development-data-extraction-prep');
      const phaseBlock = prep.split('\n').slice(0, 12).join('\n');
      expect(phaseBlock, `${bp} prep phase lacks meta_mapping_path`).toContain('meta_mapping_path');
    }
  });

  test('compute-content-batch-assignments emits units: [] for derived pages', () => {
    const doc = read('.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md');
    expect(doc, 'the zero-unit manifest contract must be written').toContain('units: []');
    expect(doc).not.toContain('units:` covers every page');
  });

  test('content-extraction.md runs the derivation for direct runs and keeps the prepass', () => {
    const doc = read('.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md');
    expect(doc, 'a direct run must invoke the derivation script').toMatch(/bun [^\n]*extract-template-family\.ts/);
    expect(doc).toContain('shared-data-prepass');
  });

  test('coverage.md Step 4 does not run check-extracted-entries.js on derived pages', () => {
    const step4 = block(
      read('.claude/skills/dev-build-astro/subroutines/finalize/coverage.md'),
      'Step 4: Verify Content Coverage',
      '\n### ',
    );
    expect(step4).not.toBe('');
    expect(step4, 'Step 4 must scope the checker away from derived pages').toMatch(/derived|derive/);
  });
});
