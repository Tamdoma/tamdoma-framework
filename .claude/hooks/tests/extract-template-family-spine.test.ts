/**
 * extract-template-family over the composition-spine recorded inputs.
 *
 * Real good case for the deterministic extractor (template-faq-headings):
 * the script runs on the fixture family's recorded writer copy
 * (family/content) plus the recorded stage-2 service composition, its
 * output is compared to the goldens committed under
 * fixtures/composition-spine/extract-script/, and the same output is fed to
 * the downstream consumer check verify-composition-coverage.js.
 */
import { expect, test } from 'bun:test';
import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { cpSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const ROOT: string = resolve(import.meta.dir, '../../..');
const FIXTURES: string = join(import.meta.dir, 'fixtures/composition-spine');
const STAGE2_COMPOSITION: string = join(FIXTURES, 'recordings/stage-2/output/templates/service.json');
const EXPECTED_DIR: string = join(FIXTURES, 'extract-script');
const PAGES: string[] = ['drain-cleaning', 'plumbing'];

function runExtraction(root: string): SpawnSyncReturns<string> {
  const members: string = join(root, 'members.json');
  writeFileSync(members, JSON.stringify(PAGES));
  return spawnSync('bun', [
    join(ROOT, '.claude/skills/dev-build-astro/scripts/extract-template-family.ts'),
    '--family', 'services',
    '--composition', STAGE2_COMPOSITION,
    '--members', members,
    '--writer-manifest', join(FIXTURES, 'family/content/manifest.yaml'),
    '--writer', join(FIXTURES, 'family/content'),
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
    cpSync(STAGE2_COMPOSITION, join(mapsRoot, 'templates', 'service.json'));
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
          variant: 'image',
          content_mapping: 'hero',
          images: [{
            slot: 'shot',
            alt: 'SHARED ALT MUST NOT WIN',
            by_page: {
              alpha: { media_path: '/.spec/shared/business/media/photos/shot-a.png', alt: 'alpha shot' },
              beta: { media_path: '/.spec/shared/business/media/photos/shot-b.png', alt: 'beta shot' },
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
        { page: 'alpha', section: 'hero', slot: 'shot', assigned: { source_identity: '/.spec/shared/business/media/photos/shot-a.png', derivative_hash: 'h-a', pool_revision: 'reviewed' } },
        { page: 'beta', section: 'hero', slot: 'shot', assigned: { source_identity: '/.spec/shared/business/media/photos/shot-b.png', derivative_hash: 'h-b', pool_revision: 'reviewed' } },
      ],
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
      '--out', join(root, 'project'),
    ], { cwd: ROOT, encoding: 'utf8' });
    expect(result.status, (result.stderr ?? '') + (result.stdout ?? '')).toBe(0);

    const dataDir: string = join(root, 'project', 'src', 'data', 'services');
    const expected: Record<string, { slot: string; alt: string; media_path: string }> = {
      alpha: { slot: 'shot', alt: 'alpha shot', media_path: '/.spec/shared/business/media/photos/shot-a.png' },
      beta: { slot: 'shot', alt: 'beta shot', media_path: '/.spec/shared/business/media/photos/shot-b.png' },
    };
    for (const member of ['alpha', 'beta']) {
      const data = JSON.parse(readFileSync(join(dataDir, member + '.json'), 'utf8')) as Record<string, { images?: unknown[] }>;
      expect(data.hero?.images).toEqual([expected[member]]);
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
        sections: [{ order: 1, component: 'comp-child-listing', content_mapping: 'child-links', shape: 'child-listing' }],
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
      '--out', join(root, 'project'),
    ], { cwd: ROOT, encoding: 'utf8' });
    expect(result.status, (result.stderr ?? '') + (result.stdout ?? '')).toBe(0);

    const data = JSON.parse(readFileSync(join(root, 'project', 'src', 'data', 'locations', 'buffalo-ny.json'), 'utf8')) as Record<string, { items?: unknown[] }>;
    expect(data['child-links']?.items).toEqual([
      { title: 'Amherst', href: '/locations/buffalo-ny/amherst', description: 'Inspections and treatment for Amherst homes.' },
      { title: 'Alden', href: '/locations/buffalo-ny/alden', description: 'Same-week visits across Alden.' },
    ]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
