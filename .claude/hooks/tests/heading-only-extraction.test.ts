/**
 * heading-only-ref leaf, extraction lane: a process-steps section whose
 * composition binds `heading` as `<source>#<slug>@heading` beside its own
 * `steps` slice ref extracts the heading alone and the ordered steps in
 * their own fields — through the real extract-template-family.ts →
 * verify-composition-coverage.js → check-extracted-entries.js chain.
 * Section-contract cases exercise the entry-inventory boundary directly:
 * heading fields resolve the form, non-heading fields never satisfy it.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { test, expect, describe } from 'bun:test';
import sectionContract from '../../skills/dev-build-astro/scripts/lib/composition/section-contract.js';

const { requiredSectionFieldErrors } = sectionContract as {
  requiredSectionFieldErrors: (
    section: Record<string, unknown>,
    entry: Record<string, unknown>,
    evidence?: {
      sourceHeadings: Map<string, string[]> | null;
      bodyTexts: Map<string, string[]> | null;
      entry: Record<string, unknown>;
    } | null,
  ) => { role: string; field: string }[];
};

const ROOT: string = path.resolve(import.meta.dir, '..', '..', '..');

const WRITER_MD: string =
  '---\nslug: service-a\nroute: /service-a/\nstatus: approved\n---\n\n' +
  '# Service A\n\n<!-- section: process -->\n\n## How It Works\n\n' +
  '1. **Call the crew.** Reach the office before noon.\n' +
  '2. **Clear the line.** Remove the blockage end to end.\n' +
  '3. **Test the flow.** Run water and pressure check.\n\n' +
  '<!-- /section -->\n\n<!-- METADATA -->\n';

const COMPOSITION: Record<string, unknown> = {
  $schema: 'template-composition-v1',
  templateType: 'SERVICE',
  pageCount: 1,
  pages: ['service-a'],
  contentArea: {
    sections: [{
      order: 1,
      component: 'comp-section-steps',
      content_mapping: 'process',
      shape: 'process-steps',
      binding: {
        consumer_id: 'process',
        sources: ['process'],
        component: 'comp-section-steps',
        props: {
          heading: { ref: 'process#how-it-works@heading' },
          steps: { ref: 'process#how-it-works' },
        },
        shown: ['heading', 'steps'],
      },
    }],
  },
};

interface ExtractionRoot {
  writer: string;
  composition: string;
  members: string;
  project: string;
  componentRoot: string;
  manifest: string;
  log: string;
}

function buildFixture(root: string): ExtractionRoot {
  const writer: string = path.join(root, 'writer');
  fs.mkdirSync(writer, { recursive: true });
  fs.writeFileSync(path.join(writer, 'service-a.md'), WRITER_MD);
  fs.writeFileSync(path.join(writer, 'manifest.yaml'),
    'units:\n  - unit_id: service-a\n    path: service-a.md\n    route: /service-a/\n    status: complete\n');
  const compDir: string = path.join(root, 'compositions', 'templates');
  fs.mkdirSync(compDir, { recursive: true });
  fs.writeFileSync(path.join(compDir, 'service.json'), JSON.stringify(COMPOSITION, null, 2));
  fs.writeFileSync(path.join(root, 'members.json'), JSON.stringify(['service-a']));
  const componentRoot: string = path.join(root, 'components');
  fs.mkdirSync(componentRoot, { recursive: true });
  fs.writeFileSync(path.join(componentRoot, 'SectionSteps.astro'),
    'interface Props { heading: string; steps: { title:string; content:string }[]; }');
  // Write-mode fold reads: valid stubs the fixture runner writes the same way.
  fs.writeFileSync(path.join(root, 'site-media-map.json'), JSON.stringify({
    $schema: 'site-media-map-v1', entries: {}, video_groups: {}, files: {},
  }));
  fs.writeFileSync(path.join(componentRoot, '_component-map.json'), JSON.stringify({
    components: {
      'comp-section-steps': { astroComponent: 'SectionSteps.astro', status: 'matched' },
    },
  }));
  const manifest: string = path.join(root, 'manifest.yaml');
  fs.writeFileSync(manifest,
    'units:\n  - unit_id: service-a\n    unit_type: service-page\n    path: service-a.json\n    status: pending\n');
  const log: string = path.join(root, 'log.md');
  fs.writeFileSync(log,
    '---\nskill: dev-extract-batch\nresult: DONE\ncoverage: complete\nunits:\n' +
    '  - unit_id: service-a\n    result: done\n    outputs: [service-a.json]\n---\n\nExtracted.\n');
  return {
    writer,
    composition: path.join(compDir, 'service.json'),
    members: path.join(root, 'members.json'),
    project: path.join(root, 'project'),
    componentRoot,
    manifest,
    log,
  };
}

describe('process-steps extraction with a heading-only heading prop', () => {
  test('extracts the heading alone and ordered steps, then coverage and the extracted-entry check pass', () => {
    const root: string = fs.mkdtempSync(path.join(os.tmpdir(), 'heading-only-extract-'));
    try {
      const fixture: ExtractionRoot = buildFixture(root);
      const extraction = spawnSync('bun', [
        path.join(ROOT, '.claude', 'skills', 'dev-build-astro', 'scripts', 'extract-template-family.ts'),
        '--family', 'services',
        '--composition', fixture.composition,
        '--members', fixture.members,
        '--writer-manifest', path.join(fixture.writer, 'manifest.yaml'),
        '--writer', fixture.writer,
        '--site-media-map', path.join(root, 'site-media-map.json'),
        '--component-map', path.join(fixture.componentRoot, '_component-map.json'),
        '--out', fixture.project,
      ], { cwd: ROOT, encoding: 'utf8' });
      expect(extraction.status, extraction.stderr + extraction.stdout).toBe(0);

      const dataPath: string = path.join(fixture.project, 'src', 'data', 'services', 'service-a.json');
      const entry = JSON.parse(fs.readFileSync(dataPath, 'utf8')) as {
        sections?: { process?: { heading?: string; steps?: { title: string; content: string }[] } };
      };
      const steps = entry.sections?.process?.steps ?? [];
      expect(entry.sections?.process?.heading).toBe('How It Works');
      expect(steps.map((item) => item.title)).toEqual([
        'Call the crew.', 'Clear the line.', 'Test the flow.',
      ]);
      expect(steps.every((item) => item.title !== 'How It Works')).toBe(true);

      fs.writeFileSync(path.join(fixture.project, '.page-map.json'), JSON.stringify([{
        route: '/service-a/',
        unit_id: 'service-a',
        data_file: 'src/data/services/service-a.json',
        template: 'service',
        sources: [],
      }]));
      const coverage = spawnSync('bun', [
        path.join(ROOT, '.claude', 'skills', 'dev-build-astro', 'scripts', 'verify-composition-coverage.js'),
        '--project-path', fixture.project,
        '--composition-maps-path', path.join(path.dirname(fixture.composition), '..'),
      ], { cwd: ROOT, encoding: 'utf8' });
      expect(coverage.status, coverage.stderr + coverage.stdout).toBe(0);

      const check = spawnSync('bun', [
        path.join(ROOT, '.claude', 'skills', 'dev-build-astro', 'scripts', 'check-extracted-entries.js'),
        '--data', path.join(fixture.project, 'src', 'data', 'services'),
        '--writer', fixture.writer,
        '--writer-manifest', path.join(fixture.writer, 'manifest.yaml'),
        '--composition', fixture.composition,
        '--component-map', path.join(fixture.componentRoot, '_component-map.json'),
        '--component-root', fixture.componentRoot,
        '--manifest', fixture.manifest,
        '--log', fixture.log,
      ], { cwd: ROOT, encoding: 'utf8' });
      expect(check.status, check.stderr + check.stdout).toBe(0);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  test('extracted page data fails coverage when the composition drops binding.props.steps', () => {
    const root: string = fs.mkdtempSync(path.join(os.tmpdir(), 'heading-only-unbound-shown-'));
    try {
      const fixture: ExtractionRoot = buildFixture(root);
      const extraction = spawnSync('bun', [
        path.join(ROOT, '.claude', 'skills', 'dev-build-astro', 'scripts', 'extract-template-family.ts'),
        '--family', 'services',
        '--composition', fixture.composition,
        '--members', fixture.members,
        '--writer-manifest', path.join(fixture.writer, 'manifest.yaml'),
        '--writer', fixture.writer,
        '--site-media-map', path.join(root, 'site-media-map.json'),
        '--component-map', path.join(fixture.componentRoot, '_component-map.json'),
        '--out', fixture.project,
      ], { cwd: ROOT, encoding: 'utf8' });
      expect(extraction.status, extraction.stderr + extraction.stdout).toBe(0);

      fs.writeFileSync(path.join(fixture.project, '.page-map.json'), JSON.stringify([{
        route: '/service-a/',
        unit_id: 'service-a',
        data_file: 'src/data/services/service-a.json',
        template: 'service',
        sources: [],
      }]));

      // Stale page data: entry.sections.process.steps stays populated while the
      // composition drops the steps binding. shown still requires it.
      const composition = JSON.parse(fs.readFileSync(fixture.composition, 'utf8')) as {
        contentArea: { sections: { binding: { props: Record<string, unknown> } }[] };
      };
      delete composition.contentArea.sections[0].binding.props.steps;
      fs.writeFileSync(fixture.composition, JSON.stringify(composition, null, 2));

      const coverage = spawnSync('bun', [
        path.join(ROOT, '.claude', 'skills', 'dev-build-astro', 'scripts', 'verify-composition-coverage.js'),
        '--project-path', fixture.project,
        '--composition-maps-path', path.join(path.dirname(fixture.composition), '..'),
      ], { cwd: ROOT, encoding: 'utf8' });
      expect(coverage.status, coverage.stderr + coverage.stdout).toBe(1);
      expect(coverage.stdout).toContain('SECTION_FIELD_EMPTY');
      expect(coverage.stdout).toContain('shown:steps');
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('list and prose members of one writer source', () => {
  const section: Record<string, unknown> = {
    shape: 'feature-blocks',
    binding: {
      sources: ['signs'],
      props: {
        heading: { ref: 'signs' },
        intro: { ref: 'signs' },
        items: { ref: 'signs' },
      },
      shown: ['heading', 'items'],
    },
  };

  test('a blank shown list passes when the same source renders prose', () => {
    const errors = requiredSectionFieldErrors(section, {
      heading: 'Signs of Bed Bugs',
      intro: 'Bites in a line and dark specks on mattress seams.',
      items: [],
    });
    expect(errors, JSON.stringify(errors)).toEqual([]);
  });

  test('a blank shown list fails when the source renders only its heading', () => {
    const errors = requiredSectionFieldErrors(section, {
      heading: 'Signs of Bed Bugs',
      intro: '',
      items: [],
    });
    expect(errors.some((error) => error.field === 'items')).toBe(true);
  });
});

describe('writer evidence for one writer source', () => {
  const section: Record<string, unknown> = {
    shape: 'section-intro',
    binding: {
      sources: ['types'],
      props: {
        heading: { ref: 'types' },
        body: { ref: 'types' },
        items: { ref: 'types' },
      },
      shown: ['heading', 'body', 'items'],
    },
  };
  const evidence = {
    sourceHeadings: new Map([['types', ['Property Types']]]),
    bodyTexts: new Map([
      ['types', ['Ants nest in kitchens, wall voids and slab cracks.']],
      ['other', ['Call the office.']],
    ]),
  };
  const fields = {
    field: (e: { role: string; field: string }) => e.field,
  };

  test('a prose member passes with writer evidence', () => {
    const entry = {
      heading: 'Property Types',
      body: 'Ants nest in kitchens, wall voids and slab cracks.',
    };
    const errors = requiredSectionFieldErrors(section, entry, { ...evidence, entry });
    expect(errors, JSON.stringify(errors)).toEqual([]);
  });

  test('a blank shown heading fails with writer evidence', () => {
    const entry = {
      heading: '',
      body: 'Ants nest in kitchens, wall voids and slab cracks.',
      items: [],
    };
    const errors = requiredSectionFieldErrors(section, entry, { ...evidence, entry });
    expect(errors.map(fields.field)).toContain('heading');
    expect(errors.map(fields.field)).toContain('items');
  });

  test('a wrong heading fails with writer evidence', () => {
    const entry = {
      heading: 'Different Heading',
      body: 'Ants nest in kitchens, wall voids and slab cracks.',
      items: [],
    };
    const errors = requiredSectionFieldErrors(section, entry, { ...evidence, entry });
    expect(errors.map(fields.field)).toContain('items');
    expect(errors.map(fields.field)).not.toContain('heading');
  });

  test('body from another source fails with writer evidence', () => {
    const entry = {
      heading: 'Property Types',
      body: 'Call the office.',
      items: [],
    };
    const errors = requiredSectionFieldErrors(section, entry, { ...evidence, entry });
    expect(errors.map(fields.field)).toContain('items');
  });

  test('an intro repeating the heading fails with writer evidence', () => {
    const entry = {
      heading: 'Property Types',
      body: 'Property Types',
      items: [],
    };
    const errors = requiredSectionFieldErrors(section, entry, { ...evidence, entry });
    expect(errors.map(fields.field)).toContain('items');
  });

  test('an all-blank entry fails with writer evidence', () => {
    const entry = {
      heading: '',
      body: '',
      items: [],
    };
    const errors = requiredSectionFieldErrors(section, entry, { ...evidence, entry });
    expect(errors.map(fields.field)).toContain('heading');
    expect(errors.map(fields.field)).toContain('body');
    expect(errors.map(fields.field)).toContain('items');
  });
});

describe('entry inventory boundary', () => {
  const section: Record<string, unknown> = {
    shape: 'process-steps',
    binding: {
      sources: ['process'],
      props: {
        heading: { ref: 'process#how-it-works@heading' },
        steps: { ref: 'process#how-it-works' },
      },
      shown: ['heading', 'steps'],
    },
  };

  test('an extracted heading field satisfies the heading-only shown prop', () => {
    const errors = requiredSectionFieldErrors(section, {
      heading: 'How It Works',
      steps: [
        { title: 'Call the crew', content: 'Reach the office' },
      ],
    });
    expect(errors, JSON.stringify(errors)).toEqual([]);
  });

  test('a populated typed steps array satisfies its shown prop without block units', () => {
    const errors = requiredSectionFieldErrors(section, {
      heading: 'How It Works',
      steps: [
        { title: 'Call the crew', content: 'Reach the office' },
        { title: 'Clear the line', content: 'Remove the blockage' },
      ],
      blocks: [],
    });
    expect(errors, JSON.stringify(errors)).toEqual([]);
  });

  test('a populated typed steps array still reports shown:steps when the prop is unbound', () => {
    const unbound = {
      shape: 'process-steps',
      binding: {
        sources: ['process'],
        props: {
          heading: { ref: 'process#how-it-works@heading' },
        },
        shown: ['heading', 'steps'],
      },
    };
    const errors = requiredSectionFieldErrors(unbound, {
      heading: 'How It Works',
      steps: [
        { title: 'Call the crew', content: 'Reach the office' },
      ],
      blocks: [],
    });
    expect(errors.some((error) => error.field === 'steps')).toBe(true);
  });

  test('an empty typed steps array still reports shown:steps', () => {
    const errors = requiredSectionFieldErrors(section, {
      heading: 'How It Works',
      steps: [],
      blocks: [],
    });
    expect(errors.some((error) => error.field === 'steps')).toBe(true);
  });

  test('a non-heading field never satisfies a heading-only ref', () => {
    const nonHeading = requiredSectionFieldErrors({
      shape: 'process-steps',
      binding: {
        sources: ['process'],
        props: { title: { ref: 'process#how-it-works@heading' } },
        shown: ['title'],
      },
    }, { title: 'How It Works', blocks: [] });
    expect(nonHeading.some((error) => error.field === 'title')).toBe(true);
  });
});
