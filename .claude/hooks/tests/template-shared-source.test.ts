import { test, expect } from 'bun:test';
import { cpSync, mkdtempSync, mkdirSync, readFileSync, rmSync, copyFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import { spawnSync } from 'node:child_process';

const repo: string = resolve(import.meta.dir, '../../..');
const fixtureRoot: string = join(repo, '.claude/skills/dev-build-astro/test/extract-template-family-fixtures');

test('custom scalar body bound to a heading-like slice ships heading and text, passes coverage filled and fails blank', () => {
  const root: string = mkdtempSync(join(tmpdir(), 'template-shared-source-scalar-'));
  try {
    const writer: string = join(root, 'writer');
    const maps: string = join(root, 'maps');
    const project: string = join(root, 'project');
    const customDir: string = join(maps, 'custom');
    for (const dir of [writer, customDir, project]) mkdirSync(dir, { recursive: true });
    writeFileSync(join(writer, 'home.md'), '---\nslug: home\nroute: /\n---\n\n<!-- section: hub -->\n### U-8\nNo contact training.\n<!-- /section -->\n');
    const manifest: string = join(writer, 'manifest.yaml');
    writeFileSync(manifest, 'units:\n  - unit_id: home\n    unit_type: page\n    path: home.md\n');
    const composition: string = join(customDir, 'home.json');
    writeFileSync(composition, JSON.stringify({
      $schema: 'composition-v1', pageType: 'CUSTOM', page: '/', slug: 'home',
      sections: [{
        order: 1, component: 'comp-hero', shape: 'hero', content_source: 'hub', consumer: 'u-8',
        binding: { consumer_id: 'u-8', component: 'comp-hero', sources: ['hub'], props: { body: { ref: 'hub#u-8' } }, shown: ['body'] },
      }],
    }));
    const members: string = join(root, 'members.json');
    writeFileSync(members, JSON.stringify(['home']));
    const media: string = join(root, 'media.json');
    writeFileSync(media, '{}');
    const componentMap: string = join(root, 'component-map.json');
    writeFileSync(componentMap, JSON.stringify({ components: { 'comp-hero': {} } }));
    const build = spawnSync('bun', [
      join(repo, '.claude/skills/dev-build-astro/scripts/extract-template-family.ts'),
      '--family', 'pages', '--composition', composition, '--members', members,
      '--writer-manifest', manifest, '--writer', writer,
      '--out', project, '--site-media-map', media, '--component-map', componentMap,
    ], { cwd: repo, encoding: 'utf8' });
    expect(build.status, build.stdout + build.stderr).toBe(0);
    const dataFile: string = join(project, 'src/data/pages/home.json');
    const data = JSON.parse(readFileSync(dataFile, 'utf8')) as { sections: Record<string, { body?: string }> };
    const body: string = data.sections['u-8']?.body ?? '';
    expect(body).toContain('U-8');
    expect(body).toContain('No contact training.');
    writeFileSync(join(project, '.page-map.json'), JSON.stringify([{ route: '/', unit_id: 'home', data_file: 'src/data/pages/home.json', template: null, sources: [] }]));
    const coverageArgs: string[] = [join(repo, '.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js'), '--project-path', project, '--composition-maps-path', maps];
    const filled = spawnSync('node', coverageArgs, { cwd: repo, encoding: 'utf8' });
    expect(filled.status, filled.stdout + filled.stderr).toBe(0);
    const section = data.sections['u-8'];
    if (section === undefined) throw new Error('missing u-8 section');
    section.body = '';
    writeFileSync(dataFile, JSON.stringify(data));
    const blank = spawnSync('node', coverageArgs, { cwd: repo, encoding: 'utf8' });
    expect(blank.status, blank.stdout + blank.stderr).not.toBe(0);
    expect(blank.stdout + blank.stderr).toContain('SECTION_FIELD_EMPTY');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

for (const name of ['pass-template-shared-source-slices', 'fail-template-shared-source-unresolved', 'fail-template-shared-source-collision']) {
  test(`template coverage resolves shared writer slices: ${name}`, () => {
    const root: string = mkdtempSync(join(tmpdir(), 'template-shared-source-'));
    try {
      const project: string = join(root, 'project');
      const maps: string = join(root, 'maps');
      cpSync(join(fixtureRoot, 'pass-template-shared-source-slices/expected'), project, { recursive: true });
      mkdirSync(join(maps, 'templates'), { recursive: true });
      copyFileSync(join(fixtureRoot, name, 'compositions/service.json'), join(maps, 'templates/service.json'));
      const result = spawnSync('node', [join(repo, '.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js'), '--project-path', project, '--composition-maps-path', maps], { encoding: 'utf8' });
      if (name.startsWith('pass')) {
        expect(result.status, result.stdout + result.stderr).toBe(0);
      } else {
        expect(result.status).not.toBe(0);
        expect(result.stdout + result.stderr).toContain('N1_SOURCE_UNRESOLVED');
      }
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
}
