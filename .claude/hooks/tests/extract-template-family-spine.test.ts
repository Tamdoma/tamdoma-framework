/**
 * extract-template-family over the composition-spine recorded inputs.
 *
 * Real good case for the deterministic extractor (template-faq-headings):
 * the script runs on the fixture family's recorded writer copy
 * (family/content) plus the recorded stage-2 service composition, its
 * output is compared to the committed Stage 10 page-data inputs,
 * and the same output is fed to
 * the downstream consumer check verify-composition-coverage.js.
 */
import { expect, test } from 'bun:test';
import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { cpSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const ROOT: string = resolve(import.meta.dir, '../../..');
const FIXTURES: string = join(import.meta.dir, 'fixtures/composition-spine');
const STAGE2_COMPOSITION: string = join(FIXTURES, 'recordings/stage-2/output/templates/service.json');
const EXPECTED_DIR: string = join(FIXTURES, 'recordings/stage-10/inputs/page-data/services');
const COMPONENT_MAP: string = join(FIXTURES, 'family/component-library/_component-map.json');
const PAGES: string[] = ['drain-cleaning', 'plumbing'];

interface CompositionSection {
  binding?: { props?: Record<string, unknown>; shown?: string[] };
}
interface CompositionDoc {
  contentArea?: { sections?: CompositionSection[] };
}

// The stage-2 recording pins the pre-derivation binding vocabulary
// (blocks/headline props). The extractor consumes the typed-prop vocabulary:
// blocks -> items (body-prose items), headline -> heading (cta heading prop).
// The migration runs on a temp copy — the committed recording stays untouched.
function migratedComposition(root: string): string {
  const doc = JSON.parse(readFileSync(STAGE2_COMPOSITION, 'utf8')) as CompositionDoc;
  for (const section of doc.contentArea?.sections ?? []) {
    const props = section.binding?.props;
    if (props === undefined) continue;
    for (const [from, to] of [['blocks', 'items'], ['headline', 'heading']] as const) {
      if (props[from] === undefined) continue;
      props[to] = props[from];
      delete props[from];
      if (Array.isArray(section.binding?.shown)) {
        section.binding.shown = section.binding.shown.map((name) => name === from ? to : name);
      }
    }
  }
  const out = join(root, 'migrated-service.json');
  writeFileSync(out, JSON.stringify(doc, null, 2));
  return out;
}

// Write mode requires --site-media-map and --component-map; sections without
// images[] declarations fold no media, so an empty media map is a legal stub.
function mediaAndComponentFlags(root: string): string[] {
  const siteMediaMap: string = join(root, 'site-media-map.json');
  writeFileSync(siteMediaMap, JSON.stringify({
    $schema: 'site-media-map-v1', entries: {}, video_groups: {}, files: {},
  }));
  return ['--site-media-map', siteMediaMap, '--component-map', COMPONENT_MAP];
}

function runExtraction(root: string): SpawnSyncReturns<string> {
  const members: string = join(root, 'members.json');
  writeFileSync(members, JSON.stringify(PAGES));
  return spawnSync('bun', [
    join(ROOT, '.claude/skills/dev-build-astro/scripts/extract-template-family.ts'),
    '--family', 'services',
    '--composition', migratedComposition(root),
    '--members', members,
    '--writer-manifest', join(FIXTURES, 'family/content/manifest.yaml'),
    '--writer', join(FIXTURES, 'family/content'),
    ...mediaAndComponentFlags(root),
    '--out', join(root, 'project'),
  ], { cwd: ROOT, encoding: 'utf8' });
}

test('extracted data matches the recorded goldens and passes render coverage', () => {
  const root: string = mkdtempSync(join(tmpdir(), 'extract-template-family-spine-'));
  try {
    const result: SpawnSyncReturns<string> = runExtraction(root);
    expect(result.status, (result.stderr ?? '') + (result.stdout ?? '')).toBe(0);
    const dataDir: string = join(root, 'project', 'src', 'data', 'services');
    for (const slug of PAGES) {
      const produced: string = readFileSync(join(dataDir, `${slug}.json`), 'utf8');
      const golden: string = readFileSync(join(EXPECTED_DIR, `${slug}.json`), 'utf8');
      expect(produced, `${slug}.json`).toBe(golden);
    }
    const mapsRoot: string = join(root, 'compositions');
    mkdirSync(join(mapsRoot, 'templates'), { recursive: true });
    cpSync(migratedComposition(root), join(mapsRoot, 'templates', 'service.json'));
    // Membership is declared through .page-map.json (composition-page-map):
    // each pages[] member binds its extracted data file by unit_id.
    writeFileSync(join(root, 'project', '.page-map.json'), JSON.stringify(PAGES.map((slug) => ({
      route: `/services/${slug}/`,
      unit_id: slug,
      data_file: `src/data/services/${slug}.json`,
      template: 'service',
      sources: [],
    }))));
    const coverage: SpawnSyncReturns<string> = spawnSync('bun', [
      join(ROOT, '.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js'),
      '--project-path', join(root, 'project'),
      '--composition-maps-path', mapsRoot,
    ], { cwd: ROOT, encoding: 'utf8' });
    expect(coverage.status, (coverage.stderr ?? '') + (coverage.stdout ?? '')).toBe(0);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

// template-member-images #6: extraction writes each member's own alt from the
// by_page entry and the member's manifest-bound media_path, never the shared
// entry's alt or another member's image; by_page itself never reaches data.
test('by_page members extract their own alt and manifest image', () => {
  const root: string = mkdtempSync(join(tmpdir(), 'extract-bypage-'));
  try {
    const media: string = join(root, '.spec/shared/business/media/photos');
    mkdirSync(media, { recursive: true });
    writeFileSync(join(media, 'shot-a.png'), 'shot-a-bytes');
    writeFileSync(join(media, 'shot-b.png'), 'shot-b-bytes');

    const composition: Record<string, unknown> = {
      $schema: 'template-composition-v1',
      templateType: 'SERVICE',
      pageCount: 2,
      pages: ['alpha', 'beta'],
      contentArea: {
        sections: [{
          order: 1,
          component: 'comp-hero',
          shape: 'hero',
          variant: 'image',
          content_mapping: 'hero',
          binding: {
            consumer_id: 'hero',
            sources: ['hero'],
            component: 'comp-hero',
            props: {
              heading: { ref: 'hero' },
              content: { ref: 'hero' },
            },
            shown: ['content'],
          },
          images: [{
            slot: 'shot',
            alt: 'SHARED ALT MUST NOT WIN',
            by_page: {
              alpha: { media_path: '.spec/shared/business/media/photos/shot-a.png', alt: 'alpha shot' },
              beta: { media_path: '.spec/shared/business/media/photos/shot-b.png', alt: 'beta shot' },
            },
          }],
        }],
      },
    };
    const compDir: string = join(root, 'compositions', 'templates');
    mkdirSync(compDir, { recursive: true });
    const compPath: string = join(compDir, 'service.json');
    writeFileSync(compPath, JSON.stringify(composition, null, 2));
    writeFileSync(join(root, 'compositions', 'assignment-manifest.json'), JSON.stringify({
      revision: 'r',
      pool_revision: 'reviewed',
      slots: [
        { page: 'alpha', section: 'hero', slot: 'shot', assigned: { source_identity: '.spec/shared/business/media/photos/shot-a.png', derivative_hash: 'h-a', pool_revision: 'reviewed' } },
        { page: 'beta', section: 'hero', slot: 'shot', assigned: { source_identity: '.spec/shared/business/media/photos/shot-b.png', derivative_hash: 'h-b', pool_revision: 'reviewed' } },
      ],
    }));
    writeFileSync(join(root, 'site-media-map.json'), JSON.stringify({
      $schema: 'site-media-map-v1',
      entries: {
        '.spec/shared/business/media/photos/shot-a.png': { url: '/media/photos/shot-a.png', kind: 'photo' },
        '.spec/shared/business/media/photos/shot-b.png': { url: '/media/photos/shot-b.png', kind: 'photo' },
      },
      video_groups: {},
      files: {},
    }));

    const writer: string = join(root, 'content');
    mkdirSync(join(writer, 'pages'), { recursive: true });
    for (const member of ['alpha', 'beta']) {
      writeFileSync(join(writer, 'pages', member + '.md'),
        '# ' + member + '\n\n<!-- section: hero -->\nService copy for ' + member + '.\n');
    }
    writeFileSync(join(writer, 'manifest.yaml'),
      'units:\n' +
      ['alpha', 'beta'].flatMap((u) => [
        `  - unit_id: ${u}`,
        '    unit_type: service-page',
        `    path: pages/${u}.md`,
        `    route: /${u}/`,
        '    status: complete',
      ]).join('\n') + '\n');
    writeFileSync(join(root, 'members.json'), JSON.stringify(['alpha', 'beta']));

    const result: SpawnSyncReturns<string> = spawnSync('bun', [
      join(ROOT, '.claude/skills/dev-build-astro/scripts/extract-template-family.ts'),
      '--family', 'services',
      '--composition', compPath,
      '--members', join(root, 'members.json'),
      '--writer-manifest', join(writer, 'manifest.yaml'),
      '--writer', writer,
      '--site-media-map', join(root, 'site-media-map.json'),
      '--component-map', COMPONENT_MAP,
      '--out', join(root, 'project'),
    ], { cwd: ROOT, encoding: 'utf8' });
    expect(result.status, (result.stderr ?? '') + (result.stdout ?? '')).toBe(0);

    const dataDir: string = join(root, 'project', 'src', 'data', 'services');
    const expected: Record<string, { slot: string; alt: string; src: string; source: string }> = {
      alpha: { slot: 'shot', alt: 'alpha shot', src: '/media/photos/shot-a.png', source: 'composition' },
      beta: { slot: 'shot', alt: 'beta shot', src: '/media/photos/shot-b.png', source: 'composition' },
    };
    for (const member of ['alpha', 'beta']) {
      const data = JSON.parse(readFileSync(join(dataDir, member + '.json'), 'utf8')) as { sections?: Record<string, { images?: unknown[]; image?: unknown }> };
      expect(data.sections?.['hero']?.images).toEqual([expected[member]]);
      expect(data.sections?.['hero']?.image).toEqual(expected[member]);
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

// child-links-from-the-tree #2: a written child-links section in the pattern's table form (a header row, then each
// page name linked and one line on what it covers) extracts as child-listing items with title, href and description.
test('a child-links table extracts as child-listing items', () => {
  const root: string = mkdtempSync(join(tmpdir(), 'extract-child-links-'));
  try {
    const composition: Record<string, unknown> = {
      $schema: 'template-composition-v1',
      templateType: 'LOCATION',
      pageCount: 1,
      pages: ['buffalo-ny'],
      contentArea: {
        sections: [{
          order: 1,
          component: 'comp-child-listing',
          content_mapping: 'child-links',
          shape: 'child-listing',
          binding: {
            consumer_id: 'child-links',
            sources: ['child-links'],
            component: 'comp-child-listing',
            props: {
              heading: { ref: 'child-links' },
              items: { ref: 'child-links' },
            },
            shown: ['heading', 'items'],
          },
        }],
      },
    };
    const compPath: string = join(root, 'compositions', 'templates', 'location.json');
    mkdirSync(join(root, 'compositions', 'templates'), { recursive: true });
    writeFileSync(compPath, JSON.stringify(composition, null, 2));

    const writer: string = join(root, 'content');
    mkdirSync(join(writer, 'pages'), { recursive: true });
    writeFileSync(join(writer, 'pages', 'buffalo-ny.md'), [
      '# Pest Control in Buffalo',
      '',
      '<!-- section: child-links -->',
      '## Pest control in the towns around Buffalo',
      '',
      '| Town | What we cover there |',
      '|------|---------------------|',
      '| [Amherst](/locations/buffalo-ny/amherst) | Inspections and treatment for Amherst homes. |',
      '| [Alden](/locations/buffalo-ny/alden) | Same-week visits across Alden. |',
      '',
    ].join('\n'));
    writeFileSync(join(writer, 'manifest.yaml'), [
      'units:',
      '  - unit_id: buffalo-ny',
      '    unit_type: location-page',
      '    path: pages/buffalo-ny.md',
      '    route: /locations/buffalo-ny/',
      '    status: complete',
      '',
    ].join('\n'));
    writeFileSync(join(root, 'members.json'), JSON.stringify(['buffalo-ny']));

    const result: SpawnSyncReturns<string> = spawnSync('bun', [
      join(ROOT, '.claude/skills/dev-build-astro/scripts/extract-template-family.ts'),
      '--family', 'locations',
      '--composition', compPath,
      '--members', join(root, 'members.json'),
      '--writer-manifest', join(writer, 'manifest.yaml'),
      '--writer', writer,
      ...mediaAndComponentFlags(root),
      '--out', join(root, 'project'),
    ], { cwd: ROOT, encoding: 'utf8' });
    expect(result.status, (result.stderr ?? '') + (result.stdout ?? '')).toBe(0);

    const data = JSON.parse(readFileSync(join(root, 'project', 'src', 'data', 'locations', 'buffalo-ny.json'), 'utf8')) as { sections?: Record<string, { items?: unknown[] }> };
    expect(data.sections?.['child-links']?.items).toEqual([
      { title: 'Amherst', href: '/locations/buffalo-ny/amherst', content: 'Inspections and treatment for Amherst homes.' },
      { title: 'Alden', href: '/locations/buffalo-ny/alden', content: 'Same-week visits across Alden.' },
    ]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

// design-asks-build criteria 1 and 2: derive-page-data.ts --check over a
// set whose two custom pages each leave an H3 unbound names both pages'
// ORPHAN_CONTENT findings, exits 1 and writes nothing. No --project: check
// mode needs no project folder.
test('runner --check over two failing custom pages names both and writes nothing', () => {
  const root: string = mkdtempSync(join(tmpdir(), 'derive-check-two-pages-'));
  try {
    const writer: string = join(root, 'writer');
    const maps: string = join(root, 'compositions');
    const customDir: string = join(maps, 'custom');
    mkdirSync(writer, { recursive: true });
    mkdirSync(customDir, { recursive: true });
    const slugs: string[] = ['page-a', 'page-b'];
    for (const slug of slugs) {
      writeFileSync(join(writer, slug + '.md'),
        '---\nslug: ' + slug + '\nroute: /' + slug + '/\n---\n\n<!-- section: hub -->\n### Alpha\nA body.\n\n### Gamma\nC body.\n<!-- /section -->\n');
      writeFileSync(join(customDir, slug + '.json'), JSON.stringify({
        $schema: 'composition-v1', pageType: 'CUSTOM', page: '/' + slug + '/', slug,
        sections: [{
          order: 1, component: 'comp-section-content', shape: 'body-prose', content_source: 'hub',
          binding: { consumer_id: 'hub', component: 'comp-section-content', sources: ['hub'], props: { items: { ref: 'hub#alpha' } }, shown: ['items'] },
        }],
      }));
    }
    writeFileSync(join(writer, 'manifest.yaml'),
      'units:\n' + slugs.flatMap((slug) => [
        '  - unit_id: ' + slug,
        '    unit_type: page',
        '    path: ' + slug + '.md',
        '    route: /' + slug + '/',
        '    status: complete',
      ]).join('\n') + '\n');
    const componentMap: string = join(root, 'component-map.json');
    writeFileSync(componentMap, JSON.stringify({ components: { 'comp-section-content': {} } }));
    const snapshot = (): Map<string, string> => {
      const files = new Map<string, string>();
      const walk = (dir: string): void => {
        for (const entry of readdirSync(dir, { withFileTypes: true })) {
          const abs: string = join(dir, entry.name);
          if (entry.isDirectory()) walk(abs);
          else files.set(abs.slice(root.length), readFileSync(abs, 'utf8'));
        }
      };
      walk(root);
      return files;
    };
    const before: Map<string, string> = snapshot();
    const result: SpawnSyncReturns<string> = spawnSync('bun', [
      join(ROOT, '.claude/skills/dev-build-astro/scripts/derive-page-data.ts'),
      '--check',
      '--writer-content', writer,
      '--compositions', maps,
      '--component-map', componentMap,
    ], { cwd: root, encoding: 'utf8', timeout: 60000 });
    const output: string = (result.stdout ?? '') + (result.stderr ?? '');
    expect(result.status, output).toBe(1);
    expect(output).toContain('ORPHAN_CONTENT');
    expect(output).toContain('page-a');
    expect(output).toContain('page-b');
    expect(output).toContain('Gamma');
    expect(snapshot()).toEqual(before);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

// services-directory criterion 2: a local services-grid section in services-section form (H3 per group,
// [name](href) plain rows, [name](href): line featured rows, ungrouped rows last under "More services")
// extracts as child-listing groups carrying href and featured content and binds comp-section-services-
// directory through groups with no GROUP_WITHOUT_PROP; a flat section binds through items.
test('a local services-grid section binds services-directory through groups and a flat one through items [svc-dir-c2]', () => {
  interface ServicesSection { heading?: string; items?: unknown[]; groups?: unknown[] }
  const runCase = (root: string, props: Record<string, unknown>, shown: string[], body: string[]): { output: string; section: ServicesSection } => {
    const composition: Record<string, unknown> = {
      $schema: 'template-composition-v1',
      templateType: 'LOCATION',
      pageCount: 1,
      pages: ['buffalo-ny'],
      contentArea: {
        sections: [{
          order: 1,
          component: 'comp-section-services-directory',
          content_mapping: 'services-grid',
          shape: 'child-listing',
          binding: {
            consumer_id: 'services-grid',
            sources: ['services-grid'],
            component: 'comp-section-services-directory',
            props,
            shown,
          },
        }],
      },
    };
    const compPath: string = join(root, 'compositions', 'templates', 'location.json');
    mkdirSync(join(root, 'compositions', 'templates'), { recursive: true });
    writeFileSync(compPath, JSON.stringify(composition, null, 2));

    const writer: string = join(root, 'content');
    mkdirSync(join(writer, 'pages'), { recursive: true });
    writeFileSync(join(writer, 'pages', 'buffalo-ny.md'), body.join('\n'));
    writeFileSync(join(writer, 'manifest.yaml'), [
      'units:',
      '  - unit_id: buffalo-ny',
      '    unit_type: location-page',
      '    path: pages/buffalo-ny.md',
      '    route: /locations/buffalo-ny/',
      '    status: complete',
      '',
    ].join('\n'));
    writeFileSync(join(root, 'members.json'), JSON.stringify(['buffalo-ny']));

    const result: SpawnSyncReturns<string> = spawnSync('bun', [
      join(ROOT, '.claude/skills/dev-build-astro/scripts/extract-template-family.ts'),
      '--family', 'locations',
      '--composition', compPath,
      '--members', join(root, 'members.json'),
      '--writer-manifest', join(writer, 'manifest.yaml'),
      '--writer', writer,
      ...mediaAndComponentFlags(root),
      '--out', join(root, 'project'),
    ], { cwd: ROOT, encoding: 'utf8' });
    const output: string = (result.stderr ?? '') + (result.stdout ?? '');
    expect(result.status, output).toBe(0);
    expect(output).not.toContain('GROUP_WITHOUT_PROP');
    const data = JSON.parse(readFileSync(join(root, 'project', 'src', 'data', 'locations', 'buffalo-ny.json'), 'utf8')) as { sections?: Record<string, ServicesSection> };
    const section: ServicesSection = data.sections?.['services-grid'] ?? {};
    return { output, section };
  };

  const root: string = mkdtempSync(join(tmpdir(), 'extract-services-directory-'));
  try {
    const groupedRoot: string = join(root, 'grouped');
    mkdirSync(groupedRoot, { recursive: true });
    const grouped = runCase(groupedRoot, {
      heading: { ref: 'services-grid' },
      groups: { ref: 'services-grid' },
    }, ['heading', 'groups'], [
      '# Pest Control in Buffalo',
      '',
      '<!-- section: services-grid -->',
      '## Our services',
      '',
      '### Insects',
      '',
      '- [Ants](/services/ants): Ants follow food into kitchens.',
      '- [Fleas](/services/fleas)',
      '',
      '### More services',
      '',
      '- [Rodents](/services/rodents)',
      '',
    ]);
    expect(grouped.section.heading).toBe('Our services');
    expect(grouped.section.groups).toEqual([
      {
        heading: 'Insects',
        items: [
          { title: 'Ants', href: '/services/ants', content: 'Ants follow food into kitchens.' },
          { title: 'Fleas', href: '/services/fleas' },
        ],
      },
      {
        heading: 'More services',
        items: [
          { title: 'Rodents', href: '/services/rodents' },
        ],
      },
    ]);

    const flatRoot: string = join(root, 'flat');
    mkdirSync(flatRoot, { recursive: true });
    const flat = runCase(flatRoot, {
      heading: { ref: 'services-grid' },
      items: { ref: 'services-grid' },
    }, ['heading', 'items'], [
      '# Pest Control in Buffalo',
      '',
      '<!-- section: services-grid -->',
      '## Our services',
      '',
      '- [Ants](/services/ants): Ants follow food into kitchens.',
      '- [Fleas](/services/fleas)',
      '',
    ]);
    expect(flat.section.heading).toBe('Our services');
    expect(flat.section.items).toEqual([
      { title: 'Ants', href: '/services/ants', content: 'Ants follow food into kitchens.' },
      { title: 'Fleas', href: '/services/fleas' },
    ]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
