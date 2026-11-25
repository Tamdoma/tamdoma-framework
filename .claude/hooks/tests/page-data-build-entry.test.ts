/**
 * page-data-build-entry behavioral tests (leaf page-data-build-entry).
 *
 * Heavy half: real `astro build` runs over a scratch workspace. It runs in
 * hooks:selftest exactly the way build-routes.test.ts does: that file is not
 * path-ignored and relies on per-test timeouts above the 30s default, so
 * this file does the same (300s per test).
 *
 * Criteria coverage:
 *
 * - Criterion 1 (passage): a writer page copy edit propagates into the built
 *   site by running the single build entry command and nothing else.
 * - Criterion 1 (ordering): media publish precedes derivation (published
 *   bytes exist and derived JSON carries the published URL form), the CSP
 *   compile precedes the build (dist/_headers carries the marked region),
 *   and derivation failure prevents the build (criterion 5).
 * - Criterion 2 (deletion): removing a writer unit deletes exactly its data
 *   file; shared/, hand-authored, and receipt decoys survive; a partial
 *   derivation failure never sweeps.
 * - Criterion 3a (typed-prop image authority): an assignment/alt change in
 *   composition inputs propagates with no image-prop-wiring step in between.
 *
 * Fixture anatomy copies three harnesses: build-routes.test.ts (symlinked
 * node_modules scratch astro site), site-media-publisher.test.ts (sharp
 * raster pool + real `map` command so publish's staleness recompute passes),
 * and extract-template-family-fixtures/pass-image-fold (writer page +
 * composition binding shapes).
 *
 * RED before implementation: scripts/build-entry.ts does not exist.
 */

import { afterAll, describe, expect, test } from 'bun:test';
import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { createHash } from 'node:crypto';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import * as yaml from 'js-yaml';
import sharp from 'sharp';

const repoRoot: string = path.resolve(import.meta.dir, '../../..');
const BUILD_ENTRY: string = path.join(repoRoot, '.claude', 'skills', 'dev-build-astro', 'scripts', 'build-entry.ts');
const DERIVE: string = path.join(repoRoot, '.claude', 'skills', 'dev-build-astro', 'scripts', 'derive-page-data.ts');
const PUBLISHER: string = path.join(repoRoot, '.claude', 'skills', 'dev-build-astro', 'scripts', 'site-media-publisher.ts');
const EXTRACTOR: string = path.join(repoRoot, '.claude', 'skills', 'dev-build-astro', 'scripts', 'extract-template-family.ts');
const REPO_NODE_MODULES: string = path.join(repoRoot, 'node_modules');

const sha256 = (bytes: string | Buffer): string => createHash('sha256').update(bytes).digest('hex');
const tmpDirs: string[] = [];
afterAll(() => {
  for (const dir of tmpDirs) fs.rmSync(dir, { recursive: true, force: true });
});

interface RunResult { code: number; stdout: string; stderr: string }
const run = (args: string[], cwd: string, env: NodeJS.ProcessEnv = process.env): RunResult => {
  const proc: SpawnSyncReturns<string> = spawnSync('bun', args, { cwd, env, encoding: 'utf8', timeout: 280000 });
  return { code: proc.status ?? 1, stdout: proc.stdout ?? '', stderr: proc.stderr ?? '' };
};

const writeFile = (root: string, rel: string, content: string | Buffer): void => {
  const abs: string = path.join(root, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
};
const writeJson = (root: string, rel: string, data: unknown): void => {
  writeFile(root, rel, JSON.stringify(data, null, 2) + '\n');
};

const SOURCE_PHOTOS = '.spec/shared/business/media/photos';
const MANAGED_PHOTOS = '.spec/shared/business/media/web/photos';
const PHOTO_MAP = '.spec/shared/business/media/web/photo-map.json';

// ---------------------------------------------------------------------------
// Workspace fixture
// ---------------------------------------------------------------------------

interface Scenario {
  root: string;       // the repository root; `.spec` lives directly under it
  writer: string;     // <root>/writer
  compositions: string;
  project: string;    // <root>/project — the astro project
  componentMap: string; // <root>/design/components/_component-map.json — outside the project, as component-build leaves it
}

interface ServiceMember { unitId: string; heading: string; content: string; route: string }

const writerPage = (member: ServiceMember, related?: { heading: string; intro: string }): string => [
  '---',
  'page_type: service',
  `slug: ${member.unitId}`,
  `route: ${member.route}`,
  '---',
  '',
  '<!-- section: hero -->',
  `# ${member.heading}`,
  '',
  member.content,
  '',
  ...(related === undefined ? [] : [
    '<!-- section: related -->',
    '',
    `## ${related.heading}`,
    '',
    related.intro,
    '',
  ]),
  '<!-- METADATA -->',
  '',
  '## Handoff Notes',
  '',
  '- Completed: all sections',
  '',
].join('\n');

// A service page with no writer `#` line anywhere (leaf h1-from-seo-plan):
// the hero section carries prose and the CTA link only.
const writerPageNoHash = (member: ServiceMember): string => [
  '---',
  'page_type: service',
  `slug: ${member.unitId}`,
  `route: ${member.route}`,
  '---',
  '',
  '<!-- section: hero -->',
  '',
  member.content,
  '',
  '<!-- METADATA -->',
  '',
  '## Handoff Notes',
  '',
  '- Completed: all sections',
  '',
].join('\n');

const customWriterPage = (unitId: string, route: string, withHash: boolean): string => [
  '---',
  'page_type: custom',
  `slug: ${unitId}`,
  `route: ${route}`,
  '---',
  '',
  '<!-- section: hero-minimal -->',
  ...(withHash ? [`# Writer heading for ${unitId}`, ''] : []),
  `Body copy of ${unitId}.`,
  '',
  '[Contact us](/contact)',
  '',
  '<!-- METADATA -->',
  '',
  '## Handoff Notes',
  '',
  '- Completed: hero-minimal',
  '',
].join('\n');

const customCompositionFor = (unitId: string): Record<string, unknown> => ({
  $schema: 'composition-v1',
  pageType: 'CUSTOM',
  sections: [
    {
      order: 1,
      component: 'comp-hero-service',
      shape: 'hero',
      content_source: 'hero-minimal',
      binding: {
        consumer_id: 'hero-minimal',
        sources: ['hero-minimal'],
        component: 'comp-hero-service',
        props: { heading: { ref: 'hero-minimal' }, content: { ref: 'hero-minimal' } },
        shown: ['heading', 'content'],
      },
    },
  ],
});

const statusWriterPage = (unitId: string, route: string, withHash: boolean): string => [
  '---',
  'page_type: custom',
  `slug: ${unitId}`,
  `route: ${route}`,
  '---',
  '',
  '<!-- section: hero-minimal -->',
  ...(withHash ? [`# Writer heading for ${unitId}`, ''] : []),
  '',
  'We will call you back shortly.',
  '',
  '[Back to the homepage](/)',
  '',
  '<!-- METADATA -->',
  '',
  '## Handoff Notes',
  '',
  '- Completed: hero-minimal',
  '',
].join('\n');

const secondaryWriterPage = (unitId: string, route: string, withHash: boolean): string => [
  '---',
  'page_type: secondary',
  `slug: ${unitId}`,
  `route: ${route}`,
  '---',
  '',
  '<!-- section: legal-body -->',
  ...(withHash ? [`# Writer heading for ${unitId}`, ''] : []),
  '',
  'We collect nothing.',
  '',
  '<!-- /section -->',
  '',
].join('\n');

// The scratch SEO plan: meta-mapping.md Quick Reference Table form, one row
// per census route. The seoH1 of a `#`-carrying page always differs from its
// writer heading so criterion 1 detects the plan winning.
const seoH1 = (unitId: string): string => `SEO H1 for ${unitId}`;

const metaMappingFor = (routes: { route: string; h1: string }[]): string => [
  '# SEO Meta Mapping: fixture',
  '',
  '## Quick Reference Table',
  '',
  '| Page URL | Title Tag | Meta Description | H1 |',
  '|----------|-----------|------------------|----|',
  ...routes.map(({ route, h1 }) => `| ${route} | Title for ${route} | Description for ${route}. | ${h1} |`),
  '',
].join('\n');

const compositionFor = (members: readonly ServiceMember[], alt: string): Record<string, unknown> => ({
  $schema: 'template-composition-v1',
  templateType: 'service',
  pages: members.map((m) => m.unitId),
  contentArea: {
    sections: [
      {
        order: 1,
        component: 'comp-hero-service',
        shape: 'hero',
        variant: 'image',
        content_mapping: 'hero',
        binding: {
          consumer_id: 'hero',
          sources: ['hero'],
          component: 'comp-hero-service',
          props: { heading: { ref: 'hero' }, content: { ref: 'hero' } },
          shown: ['heading', 'content'],
        },
        images: [
          {
            slot: 'image',
            by_page: Object.fromEntries(members.map((m) => [m.unitId, {
              media_path: `${SOURCE_PHOTOS}/hero.jpg`,
              alt,
            }])),
          },
        ],
      },
    ],
  },
});

// canonical-list-binding criterion 4 fixture: the same composition plus a
// related-links section whose items bind the office-towns projection.
const compositionWithProjection = (members: readonly ServiceMember[], alt: string): Record<string, unknown> => {
  const base = compositionFor(members, alt) as {
    contentArea: { sections: Record<string, unknown>[] };
  } & Record<string, unknown>;
  base.contentArea.sections.push({
    order: 2,
    component: 'comp-section-links',
    shape: 'related-links',
    content_mapping: 'related',
    binding: {
      consumer_id: 'related',
      sources: ['related'],
      component: 'comp-section-links',
      props: {
        heading: { ref: 'related' },
        intro: { ref: 'related' },
        items: { projection: 'office-towns' },
      },
      shown: ['heading', 'intro', 'items'],
    },
  });
  return base;
};

async function makeScenario(members: ServiceMember[], alt: string): Promise<Scenario> {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), 'build-entry-'));
  tmpDirs.push(root);
  const spec: string = root; // publisher contract: --spec-root is the repository root, .spec/shared/... beneath it
  const writer: string = path.join(root, 'writer');
  const compositions: string = path.join(root, 'compositions');
  const project: string = path.join(root, 'project');

  // Media pool: one real raster so the publisher can decode it, with the
  // managed derivative recorded in the photo-map exactly as photo-intake
  // would leave it (recipe copied from site-media-publisher.test.ts).
  const heroBytes: Buffer = await sharp({ create: { width: 800, height: 500, channels: 3, background: { r: 140, g: 40, b: 40 } } }).webp().toBuffer();
  writeFile(spec, `${SOURCE_PHOTOS}/hero.jpg`, 'source-of-hero.jpg');
  writeFile(spec, `${MANAGED_PHOTOS}/hero-aaaa1111.webp`, heroBytes);
  writeJson(spec, PHOTO_MAP, {
    revision: 'poolrev01',
    recipe_version: '1',
    entries: [{
      source_path: `${SOURCE_PHOTOS}/hero.jpg`,
      source_hash: sha256('source-of-hero.jpg'),
      output_path: `${MANAGED_PHOTOS}/hero-aaaa1111.webp`,
      output_hash: sha256(heroBytes),
      width: 10,
      height: 10,
      bytes: heroBytes.length,
      kind: 'photo',
    }],
    excluded: [],
  });
  writeJson(spec, '.spec/shared/business/media/video-uses.json', { uses: [] });

  // Writer census: service members plus one secondary page so the runner's
  // secondary branch is exercised.
  const secondaryUnit = 'privacy-notice';
  writeJson(writer, 'placeholder.json', {}); // ensure dir
  fs.rmSync(path.join(writer, 'placeholder.json'));
  fs.writeFileSync(path.join(writer, 'manifest.yaml'), yaml.dump({
    units: [
      ...members.map((m) => ({ unit_id: m.unitId, unit_type: 'service-page', path: `${m.unitId}.md`, route: m.route, status: 'complete' })),
      { unit_id: secondaryUnit, unit_type: 'secondary-page', path: `${secondaryUnit}.md`, route: '/privacy-notice', status: 'complete' },
    ],
  }));
  for (const m of members) writeFile(writer, `${m.unitId}.md`, writerPage(m));
  writeFile(writer, `${secondaryUnit}.md`, secondaryWriterPage(secondaryUnit, '/privacy-notice', true));
  // The secondary list lives in the composition maps dir
  // (_secondary-units.txt), matching family-membership.ts's --secondary
  // resolution and the prep doc's contract.
  writeFile(compositions, '_secondary-units.txt', `${secondaryUnit}\n`);

  // Compositions: one template family plus the assignment manifest binding
  // the pool derivative (site-media-publisher.test.ts assignment shape).
  writeJson(compositions, 'templates/service.json', compositionFor(members, alt));
  writeJson(compositions, 'assignment-manifest.json', {
    revision: 'rev-1',
    pool_revision: 'poolrev01',
    slots: members.map((m) => ({
      page: m.unitId,
      section: 'hero',
      slot: 'image',
      assigned: {
        source_identity: `${SOURCE_PHOTOS}/hero.jpg`,
        derivative_hash: sha256(heroBytes),
        pool_revision: 'poolrev01',
      },
    })),
  });

  // Astro project: one rest route file for the service family reading the
  // derived JSON at build time, plus a static home page. package.json's build
  // script invokes the repo astro bin directly because a symlinked
  // node_modules carries no .bin shims.
  fs.mkdirSync(path.join(project, 'src', 'pages'), { recursive: true });
  fs.symlinkSync(REPO_NODE_MODULES, path.join(project, 'node_modules'));
  writeFile(project, 'astro.config.mjs', "import { defineConfig } from 'astro/config';\nexport default defineConfig({ trailingSlash: 'never', build: { format: 'file' } });\n");
  writeJson(project, 'package.json', {
    name: 'build-entry-fixture',
    private: true,
    scripts: { build: 'node node_modules/astro/bin/astro.mjs build' },
  });
  writeFile(project, 'src/pages/[...service].astro', [
    '---',
    'export function getStaticPaths() {',
    '  const files = import.meta.glob("../data/service/*.json", { eager: true });',
    '  return Object.values(files).map((mod) => {',
    '    const data = mod.default ?? mod;',
    '    return { params: { service: data.route.replace(/^\\/+|\\/+$/g, "") }, props: { data } };',
    '  });',
    '}',
    'const { data } = Astro.props;',
    'const hero = data.sections.hero;',
    '---',
    '<html><body>',
    '<h1>{hero.heading}</h1>',
    '<p>{hero.content}</p>',
    '{hero.image && <img src={hero.image.src} alt={hero.image.alt} />}',
    '</body></html>',
    '',
  ].join('\n'));
  writeFile(project, 'src/pages/index.astro', '<html><body><h1>home</h1></body></html>\n');

  // Component library map: extraction reads it for component resolution.
  // It lives under the design deliverables dir, never inside the project —
  // nothing in the real pipeline copies it there (component-build consumes
  // it in place).
  const componentMap: string = path.join(root, 'design', 'components', '_component-map.json');
  writeJson(root, 'design/components/_component-map.json', {
    $schema: 'component-map-v1',
    components: {
      'comp-hero-service': { status: 'matched', astroComponent: 'HeroService.astro', source: 'variant', category: 'content' },
    },
  });

  // Committed media map, generated with the real map command so publish's
  // staleness recompute matches byte-for-byte.
  fs.mkdirSync(path.join(project, 'public'), { recursive: true });
  const mapRun: RunResult = run([
    PUBLISHER, 'map',
    '--project-path', project,
    '--spec-root', spec,
    '--compositions', compositions,
  ], repoRoot);
  if (mapRun.code !== 0) throw new Error('fixture map command failed: ' + mapRun.stderr + mapRun.stdout);

  return { root, writer, compositions, project, componentMap };
}

/**
 * Reviewed-bundle fixture mirroring site-media-publisher.test.ts's makeBundle:
 * files under assets/ plus provenance.json whose hashes are computed from the
 * committed bytes. `unreferenced` rels stay staged but unnamed by any bundle
 * text file, so they enter the map only when an assignment declares them —
 * the rebind case relies on that.
 */
const makeReviewedBundle = (
  root: string,
  files: { rel: string; bytes: Buffer; kind?: string }[],
  unreferenced: string[] = [],
): string => {
  const dir: string = path.join(root, 'bundle');
  for (const file of files) writeFile(dir, 'assets/' + file.rel, file.bytes);
  const referenced: string[] = files
    .filter((f) => !unreferenced.includes(f.rel))
    .map((f) => 'assets/' + f.rel);
  if (referenced.length > 0) {
    writeFile(dir, 'pages/index.html', '<html><body>'
      + referenced.map((rel) => `<img src="${rel}" />`).join('')
      + '</body></html>');
  }
  writeJson(dir, 'assets/provenance.json', {
    files: files.map((f) => ({
      delivered_path: 'assets/' + f.rel,
      source_path: 'assets/' + f.rel,
      derivative_hash: sha256(f.bytes),
      kind: f.kind ?? 'asset',
    })),
    video_groups: [],
  });
  return dir;
};

interface ProducerScenario extends Scenario {
  bundle: string;
  heroOneBytes: Buffer;
  heroTwoBytes: Buffer;
}

/**
 * Production media shape (Buffalo lane): assignments bind reviewed bundle
 * assets, the committed map is generated with the producer's own inputs
 * (repo-root --spec-root plus --bundle-root), and the component map lives in
 * the design deliverables dir.
 */
async function makeProducerScenario(): Promise<ProducerScenario> {
  const heroOneBytes: Buffer = await sharp({ create: { width: 800, height: 500, channels: 3, background: { r: 30, g: 90, b: 160 } } }).webp().toBuffer();
  const heroTwoBytes: Buffer = await sharp({ create: { width: 800, height: 500, channels: 3, background: { r: 160, g: 120, b: 30 } } }).webp().toBuffer();
  const scenario: Scenario = await makeScenario(MEMBERS.map((m) => ({ ...m })), 'Reviewed hero photograph');
  const bundle: string = makeReviewedBundle(scenario.root, [
    { rel: 'photos/hero/buffalo-hero.webp', bytes: heroOneBytes, kind: 'photo' },
    { rel: 'photos/hero/buffalo-hero-alt.webp', bytes: heroTwoBytes, kind: 'photo' },
  ], ['photos/hero/buffalo-hero-alt.webp']);
  writeJson(scenario.compositions, 'assignment-manifest.json', {
    revision: 'rev-1',
    pool_revision: 'reviewed',
    slots: MEMBERS.map((m) => ({
      page: m.unitId,
      section: 'hero',
      slot: 'image',
      assigned: {
        source_identity: 'assets/photos/hero/buffalo-hero.webp',
        derivative_hash: sha256(heroOneBytes),
        pool_revision: 'reviewed',
      },
    })),
  });
  // The committed map exactly as the producer generated it: repository root
  // as --spec-root, with the bundle bound.
  fs.rmSync(path.join(scenario.project, 'public', 'site-media-map.json'), { force: true });
  const mapRun: RunResult = run([
    PUBLISHER, 'map',
    '--project-path', scenario.project,
    '--spec-root', scenario.root,
    '--bundle-root', bundle,
    '--compositions', scenario.compositions,
  ], repoRoot);
  if (mapRun.code !== 0) throw new Error('producer map command failed: ' + mapRun.stderr + mapRun.stdout);
  return { ...scenario, bundle, heroOneBytes, heroTwoBytes };
}

const producerEntryArgs = (s: ProducerScenario): string[] => [
  ...entryArgs(s),
  '--bundle-root', s.bundle,
];

const entryArgs = (s: Scenario): string[] => [
  BUILD_ENTRY,
  '--project', s.project,
  '--writer-content', s.writer,
  '--compositions', s.compositions,
  '--component-map', s.componentMap,
];

const readData = (s: Scenario, rel: string): Record<string, unknown> | undefined => {
  const abs: string = path.join(s.project, 'src', 'data', rel);
  return fs.existsSync(abs) ? JSON.parse(fs.readFileSync(abs, 'utf8')) as Record<string, unknown> : undefined;
};

const MEMBERS: readonly ServiceMember[] = [
  { unitId: 'plumbing', heading: 'Plumbing Services in Harrison', content: 'Fast, licensed plumbing for Harrison homes.', route: '/services/plumbing' },
  { unitId: 'drains', heading: 'Drain Cleaning in Harrison', content: 'Same-day drain clearing.', route: '/services/drains' },
];

// ---------------------------------------------------------------------------
// Criterion 1 + ordering + criterion 3a
// ---------------------------------------------------------------------------

describe('criterion 1: one build entry run carries a writer edit into the build', () => {
  let scenario: Scenario | undefined;
  const ready = async (): Promise<Scenario> => {
    if (scenario === undefined) scenario = await makeScenario(MEMBERS.map((m) => ({ ...m })), 'Licensed plumber repairing a pipe');
    return scenario;
  };

  test('initial entry run exits zero and derives every census unit', async () => {
    const s: Scenario = await ready();
    const result: RunResult = run(entryArgs(s), repoRoot);
    expect(result.stderr + result.stdout).not.toContain('INVALID_INPUT');
    expect(result.code, 'entry stderr: ' + result.stderr).toBe(0);
    expect(readData(s, 'service/plumbing.json')).toBeDefined();
    expect(readData(s, 'service/drains.json')).toBeDefined();
    expect(fs.existsSync(path.join(s.project, 'dist', 'services', 'plumbing.html'))).toBe(true);
  }, 300000);

  test('published media bytes exist before derivation consumed the map (publish precedes derivation)', async () => {
    const s: Scenario = await ready();
    // The initial run already happened in the first test of this describe.
    // Publish copies the derivative into public/media; its presence with the
    // recorded derivative bytes is only possible when the publish step ran.
    const mediaDir: string = path.join(s.project, 'public', 'media');
    expect(fs.existsSync(mediaDir), 'public/media missing - publish step did not run').toBe(true);
    const published: string[] = [];
    const walk = (dir: string): void => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const abs: string = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(abs);
        else published.push(abs);
      }
    };
    walk(mediaDir);
    expect(published.length).toBeGreaterThan(0);
    const publishedAt = fs.statSync(path.join(s.project, 'public', 'site-media-map.json.published.json'), { bigint: true }).mtimeNs;
    const derivedAt = fs.statSync(path.join(s.project, 'src', 'data', 'service', 'plumbing.json'), { bigint: true }).mtimeNs;
    expect(publishedAt).toBeLessThan(derivedAt);
  });

  test('derived JSON carries the published URL form of the image, not the raw identity', async () => {
    const s: Scenario = await ready();
    const data = readData(s, 'service/plumbing.json') as { sections: { hero: { image?: { src?: string } } } };
    const src: string | undefined = data.sections.hero.image?.src;
    expect(src, 'derived hero image missing').toBeDefined();
    expect(src!.startsWith('/media/'), `expected published URL form, got ${src}`).toBe(true);
    expect(src!).not.toContain('.spec/');
  });

  test('the extractor check is clean after the build entry publishes media', async () => {
    const s: Scenario = await ready();
    expect(fs.existsSync(path.join(s.project, 'public', 'site-media-map.json.published.json'))).toBe(true);
    writeJson(s.root, 'service-members.json', MEMBERS.map((member) => member.unitId));
    const result: RunResult = run([
      EXTRACTOR, '--check', '--family', 'service',
      '--composition', path.join(s.compositions, 'templates', 'service.json'),
      '--members', path.join(s.root, 'service-members.json'),
      '--writer-manifest', path.join(s.writer, 'manifest.yaml'), '--writer', s.writer,
    ], repoRoot);
    expect(result.code, result.stderr + result.stdout).toBe(0);
  });

  test('the CSP compile ran before the build: dist/_headers carries the marked region', async () => {
    const s: Scenario = await ready();
    const headers: string = path.join(s.project, 'dist', '_headers');
    expect(fs.existsSync(headers), 'dist/_headers missing - write-policy did not run before astro build').toBe(true);
    const text: string = fs.readFileSync(headers, 'utf8');
    expect(text).toContain('tamdoma:headers:begin');
    expect(text).toContain('Content-Security-Policy');
  });

  test('a writer-page copy edit shows in the rebuilt HTML with no other command in between', async () => {
    const s: Scenario = await ready();
    const edited: ServiceMember = { ...MEMBERS[0], content: 'Now serving all of Western New York.' };
    writeFile(s.writer, `${edited.unitId}.md`, writerPage(edited));
    const result: RunResult = run(entryArgs(s), repoRoot);
    expect(result.code, 'entry stderr: ' + result.stderr).toBe(0);
    const html: string = fs.readFileSync(path.join(s.project, 'dist', 'services', 'plumbing.html'), 'utf8');
    expect(html).toContain('Now serving all of Western New York.');
    const data = readData(s, 'service/plumbing.json') as { sections: { hero: { content?: string } } };
    expect(data.sections.hero.content).toBe('Now serving all of Western New York.');
  }, 300000);

  test('criterion 3a: an assignment alt change propagates with no wiring step in between', async () => {
    const s: Scenario = await ready();
    writeJson(s.compositions, 'templates/service.json', compositionFor(MEMBERS, 'Technician flushing a water heater'));
    const result: RunResult = run(entryArgs(s), repoRoot);
    expect(result.code, 'entry stderr: ' + result.stderr).toBe(0);
    const data = readData(s, 'service/plumbing.json') as { sections: { hero: { image?: { alt?: string } } } };
    expect(data.sections.hero.image?.alt).toBe('Technician flushing a water heater');
  }, 300000);
});

// ---------------------------------------------------------------------------
// Criterion 2: sweep deletion semantics
// ---------------------------------------------------------------------------

describe('criterion 2: derivation deletes removed units by file and spares decoys', () => {
  const protectedFiles: Readonly<Record<string, string>> = {
    'src/data/shared/site.json': '{"name":"Decoy Shared"}\n',
    'src/data/analytics.public.json': '{"handSeeded":true}\n',
    'src/data/pages/404.json': '{"hero":{"title":"Page not found"}}\n',
    'src/data/pages/offers/spring/thanks.json': '{"receipt":true}\n',
    'src/data/pages/contact.json': '{"handAuthored":true}\n',
    'src/data/service/_section-map.ts': 'export const sections = ["hero"];\n',
    'src/data/service/_types.ts': 'export type Section = "hero";\n',
    'src/data/service/_registry.ts': 'export const members = ["plumbing"];\n',
  };
  let scenario: Scenario | undefined;
  const ready = async (): Promise<Scenario> => {
    if (scenario === undefined) {
      scenario = await makeScenario(MEMBERS.map((m) => ({ ...m })), 'Licensed plumber repairing a pipe');
      for (const [relativePath, content] of Object.entries(protectedFiles)) {
        writeFile(scenario.project, relativePath, content);
      }
      const first: RunResult = run(entryArgs(scenario), repoRoot);
      if (first.code !== 0) throw new Error('initial entry run failed: ' + first.stderr);
    }
    return scenario;
  };

  const dropUnit = (s: Scenario, unitId: string): void => {
    const manifestPath: string = path.join(s.writer, 'manifest.yaml');
    const manifest = yaml.load(fs.readFileSync(manifestPath, 'utf8')) as { units: Record<string, unknown>[] };
    manifest.units = manifest.units.filter((u) => u.unit_id !== unitId);
    fs.writeFileSync(manifestPath, yaml.dump(manifest));
    writeJson(s.compositions, 'templates/service.json', compositionFor(MEMBERS.filter((m) => m.unitId !== unitId), 'Licensed plumber repairing a pipe'));
    const assign = JSON.parse(fs.readFileSync(path.join(s.compositions, 'assignment-manifest.json'), 'utf8')) as { slots: Record<string, unknown>[] };
    assign.slots = assign.slots.filter((slot) => slot.page !== unitId);
    writeJson(s.compositions, 'assignment-manifest.json', assign);
    fs.rmSync(path.join(s.writer, `${unitId}.md`));
  };

  test('removing a writer unit deletes exactly its data file on the next entry run', async () => {
    const s: Scenario = await ready();
    expect(readData(s, 'service/drains.json')).toBeDefined();
    dropUnit(s, 'drains');
    const result: RunResult = run(entryArgs(s), repoRoot);
    expect(result.code, 'entry stderr: ' + result.stderr).toBe(0);
    expect(fs.existsSync(path.join(s.project, 'src', 'data', 'service', 'drains.json')), 'removed unit data file still present').toBe(false);
    expect(readData(s, 'service/plumbing.json'), 'surviving unit data file missing').toBeDefined();
  }, 300000);

  test('decoys survive the sweep byte-identically', async () => {
    const s: Scenario = await ready();
    for (const [relativePath, content] of Object.entries(protectedFiles)) {
      const file: string = path.join(s.project, relativePath);
      expect(fs.existsSync(file), `${relativePath} deleted by sweep`).toBe(true);
      expect(fs.readFileSync(file, 'utf8'), relativePath).toBe(content);
    }
  });

  test('deletion is by file, never by folder: sibling files in the same folder are untouched', async () => {
    const s: Scenario = await ready();
    // plumbing.json shares src/data/service/ with the deleted drains.json;
    // its presence is the folder-preservation proof, and the folder itself
    // still exists.
    expect(fs.existsSync(path.join(s.project, 'src', 'data', 'service'))).toBe(true);
    expect(readData(s, 'service/plumbing.json')).toBeDefined();
  });

  const breakWriter = (s: Scenario): void => {
    writeFile(s.writer, 'plumbing.md', '---\npage_type: service\nslug: plumbing\nroute: /services/plumbing\n---\n\n<!-- section: hero -->\n\n<!-- METADATA -->\n');
  };

  test('a failed derivation never sweeps: the previous run output survives', async () => {
    const s: Scenario = await makeScenario([...MEMBERS], 'Licensed plumber repairing a pipe');
    const initial: RunResult = run(entryArgs(s), repoRoot);
    expect(initial.code, initial.stderr).toBe(0);
    const staleFile: string = path.join(s.project, 'src', 'data', 'service', 'drains.json');
    const snapshot: Buffer = fs.readFileSync(staleFile);
    dropUnit(s, 'drains');
    breakWriter(s);
    const result: RunResult = run(entryArgs(s), repoRoot);
    expect(result.code, 'broken writer page must fail the entry').not.toBe(0);
    expect(fs.readFileSync(staleFile).equals(snapshot)).toBe(true);
  }, 300000);

  test('criterion 5: derivation failure prevents the build (dist unchanged)', async () => {
    const s: Scenario = await ready();
    breakWriter(s);
    const builtHtml: string = path.join(s.project, 'dist', 'services', 'plumbing.html');
    const before: string = fs.readFileSync(builtHtml, 'utf8');
    const beforeMtime: number = fs.statSync(builtHtml).mtimeMs;
    const result: RunResult = run(entryArgs(s), repoRoot);
    expect(result.code).not.toBe(0);
    expect(fs.readFileSync(builtHtml, 'utf8')).toBe(before);
    expect(fs.statSync(builtHtml).mtimeMs).toBe(beforeMtime);

    const firstWalk: Scenario = await makeScenario([...MEMBERS], 'Licensed plumber repairing a pipe');
    breakWriter(firstWalk);
    const firstResult: RunResult = run(entryArgs(firstWalk), repoRoot);
    expect(firstResult.code).not.toBe(0);
    expect(firstResult.stderr).toMatch(/\bplumbing\.md:[1-9]\d*\b/);
    expect(fs.existsSync(path.join(firstWalk.project, 'dist'))).toBe(false);
  }, 300000);
});

// ---------------------------------------------------------------------------
// Review repro: media producer inputs must reach the build entry (B F1/A F2)
// ---------------------------------------------------------------------------

describe('media producer inputs reach the entry (bundle lane)', () => {
  test('an entry run with the producer inputs publishes and derives the reviewed asset', async () => {
    const s: ProducerScenario = await makeProducerScenario();
    const result: RunResult = run(producerEntryArgs(s), repoRoot);
    expect(result.code, 'entry stderr: ' + result.stderr + result.stdout).toBe(0);
    const data = readData(s, 'service/plumbing.json') as { sections: { hero: { image?: { src?: string } } } };
    const src: string | undefined = data.sections.hero.image?.src;
    expect(src, 'derived hero image missing').toBeDefined();
    expect(src!.startsWith('/media/photos/'), `expected published bundle URL form, got ${src}`).toBe(true);
    const published: string = path.join(s.project, 'public', src!.replace(/^\//, ''));
    expect(fs.existsSync(published), `published bytes missing at ${src}`).toBe(true);
    expect(fs.readFileSync(published).equals(s.heroOneBytes)).toBe(true);
  }, 300000);

  test('a configured map destination reaches derivation (B F9)', async () => {
    const s: ProducerScenario = await makeProducerScenario();
    const customMap: string = path.join(s.root, 'media-map-output', 'site-media-map.json');
    fs.mkdirSync(path.dirname(customMap), { recursive: true });
    fs.rmSync(path.join(s.project, 'public', 'site-media-map.json'), { force: true });
    const mapRun: RunResult = run([
      PUBLISHER, 'map',
      '--project-path', s.project,
      '--spec-root', s.root,
      '--bundle-root', s.bundle,
      '--compositions', s.compositions,
      '--map-path', customMap,
    ], repoRoot);
    expect(mapRun.code, 'producer map at custom destination failed: ' + mapRun.stderr + mapRun.stdout).toBe(0);
    expect(fs.existsSync(customMap), 'map missing at the configured destination').toBe(true);
    expect(fs.existsSync(path.join(s.project, 'public', 'site-media-map.json')), 'default map must not exist').toBe(false);
    const result: RunResult = run([...producerEntryArgs(s), '--map-path', customMap], repoRoot);
    expect(result.code, 'entry stderr: ' + result.stderr + result.stdout).toBe(0);
    const data = readData(s, 'service/plumbing.json') as { sections: { hero: { image?: { src?: string } } } };
    expect(data.sections.hero.image?.src ?? '', 'derived hero image missing').toContain('buffalo-hero');
  }, 300000);
});

// ---------------------------------------------------------------------------
// Review repro: an assignment rebind must reach the build (B F3)
// ---------------------------------------------------------------------------

describe('a reviewed assignment rebind reaches the built HTML', () => {
  test('rebinding the slot to a different reviewed image shows the new image in the build', async () => {
    const s: ProducerScenario = await makeProducerScenario();
    const first: RunResult = run(producerEntryArgs(s), repoRoot);
    expect(first.code, 'initial entry stderr: ' + first.stderr + first.stdout).toBe(0);
    writeJson(s.compositions, 'assignment-manifest.json', {
      revision: 'rev-2',
      pool_revision: 'reviewed',
      slots: MEMBERS.map((m) => ({
        page: m.unitId,
        section: 'hero',
        slot: 'image',
        assigned: {
          source_identity: 'assets/photos/hero/buffalo-hero-alt.webp',
          derivative_hash: sha256(s.heroTwoBytes),
          pool_revision: 'reviewed',
        },
      })),
    });
    const result: RunResult = run(producerEntryArgs(s), repoRoot);
    expect(result.code, 'rebind entry stderr: ' + result.stderr + result.stdout).toBe(0);
    const html: string = fs.readFileSync(path.join(s.project, 'dist', 'services', 'plumbing.html'), 'utf8');
    expect(html).toContain('buffalo-hero-alt');
    const data = readData(s, 'service/plumbing.json') as { sections: { hero: { image?: { src?: string } } } };
    expect(data.sections.hero.image?.src ?? '').toContain('buffalo-hero-alt');
  }, 300000);
});

// ---------------------------------------------------------------------------
// Review repro: the no-writer legacy lane still builds (A F3)
// ---------------------------------------------------------------------------

describe('legacy lane: no writer content and no compositions still builds', () => {
  test('an entry run without writer and composition inputs builds without deriving', async () => {
    const root: string = fs.mkdtempSync(path.join(os.tmpdir(), 'build-entry-legacy-'));
    tmpDirs.push(root);
    const project: string = path.join(root, 'project');
    fs.mkdirSync(path.join(project, 'src', 'pages'), { recursive: true });
    fs.symlinkSync(REPO_NODE_MODULES, path.join(project, 'node_modules'));
    writeFile(project, 'astro.config.mjs', "import { defineConfig } from 'astro/config';\nexport default defineConfig({ trailingSlash: 'never', build: { format: 'file' } });\n");
    writeJson(project, 'package.json', {
      name: 'build-entry-legacy-fixture',
      private: true,
      scripts: { build: 'node node_modules/astro/bin/astro.mjs build' },
    });
    writeFile(project, 'src/pages/index.astro', '<html><body><h1>legacy</h1></body></html>\n');
    const result: RunResult = run([BUILD_ENTRY, '--project', project], repoRoot);
    expect(result.code, 'legacy entry stderr: ' + result.stderr + result.stdout).toBe(0);
    expect(fs.existsSync(path.join(project, 'dist', 'index.html'))).toBe(true);
    expect(fs.existsSync(path.join(project, 'src', 'data'))).toBe(false);
  }, 300000);

  test('exactly one of writer-content and compositions is still INVALID_INPUT', async () => {
    const s: Scenario = await makeScenario(MEMBERS.map((m) => ({ ...m })), 'Licensed plumber repairing a pipe');
    const result: RunResult = run([
      BUILD_ENTRY,
      '--project', s.project,
      '--writer-content', s.writer,
    ], repoRoot);
    expect(result.code).not.toBe(0);
    expect(result.stderr + result.stdout).toContain('INVALID_INPUT');
  }, 300000);
});

// ---------------------------------------------------------------------------
// h1-from-seo-plan: the SEO plan is the derivation's only H1 input
// (RED at plan time: --meta-mapping and the plan H1 read do not exist yet)
// ---------------------------------------------------------------------------

interface H1Scenario extends Scenario {
  plan: string;
}

const H1_CUSTOM: readonly { unitId: string; route: string; withHash: boolean }[] = [
  { unitId: 'about', route: '/about', withHash: true },
  { unitId: 'gallery', route: '/gallery', withHash: false },
];
const H1_STATUS: readonly { unitId: string; route: string; withHash: boolean }[] = [
  { unitId: 'thank-you', route: '/thank-you', withHash: true },
  { unitId: 'form-error', route: '/form-error', withHash: false },
];
const H1_SECONDARY_NOHASH: { unitId: string; route: string } = { unitId: 'terms', route: '/terms' };

const h1PlanRows = (emptyFor?: string): { route: string; h1: string }[] => {
  const rows: { route: string; h1: string }[] = [
    ...MEMBERS.map((m) => ({ route: m.route, h1: seoH1(m.unitId) })),
    ...H1_CUSTOM.map((p) => ({ route: p.route, h1: seoH1(p.unitId) })),
    ...H1_STATUS.map((p) => ({ route: p.route, h1: seoH1(p.unitId) })),
    { route: '/privacy-notice', h1: seoH1('privacy-notice') },
    { route: H1_SECONDARY_NOHASH.route, h1: seoH1(H1_SECONDARY_NOHASH.unitId) },
  ];
  return rows.map((row) => (row.route === emptyFor ? { ...row, h1: '' } : row));
};

async function makeH1Scenario(): Promise<H1Scenario> {
  const s: Scenario = await makeScenario(MEMBERS.map((m) => ({ ...m })), 'Licensed plumber repairing a pipe');

  // drains is the family member with no writer `#` line anywhere.
  writeFile(s.writer, 'drains.md', writerPageNoHash(MEMBERS[1]));

  for (const page of H1_CUSTOM) {
    writeFile(s.writer, `${page.unitId}.md`, customWriterPage(page.unitId, page.route, page.withHash));
    writeJson(s.compositions, `custom/${page.unitId}.json`, customCompositionFor(page.unitId));
  }
  for (const page of H1_STATUS) {
    writeFile(s.writer, `${page.unitId}.md`, statusWriterPage(page.unitId, page.route, page.withHash));
  }
  writeFile(s.writer, `${H1_SECONDARY_NOHASH.unitId}.md`, secondaryWriterPage(H1_SECONDARY_NOHASH.unitId, H1_SECONDARY_NOHASH.route, false));

  // Rebuild the census with the added units and extend the secondary list.
  const manifestPath: string = path.join(s.writer, 'manifest.yaml');
  const manifest = yaml.load(fs.readFileSync(manifestPath, 'utf8')) as { units: Record<string, unknown>[] };
  for (const page of H1_CUSTOM) {
    manifest.units.push({ unit_id: page.unitId, unit_type: 'custom-page', path: `${page.unitId}.md`, route: page.route, status: 'complete' });
  }
  for (const page of H1_STATUS) {
    manifest.units.push({ unit_id: page.unitId, unit_type: 'status', path: `${page.unitId}.md`, route: page.route, status: 'complete' });
  }
  manifest.units.push({ unit_id: H1_SECONDARY_NOHASH.unitId, unit_type: 'secondary-page', path: `${H1_SECONDARY_NOHASH.unitId}.md`, route: H1_SECONDARY_NOHASH.route, status: 'complete' });
  fs.writeFileSync(manifestPath, yaml.dump(manifest));
  fs.writeFileSync(path.join(s.compositions, '_secondary-units.txt'), `privacy-notice\n${H1_SECONDARY_NOHASH.unitId}\n`);

  const plan: string = path.join(s.root, 'plan', 'meta-mapping.md');
  writeFile(s.root, 'plan/meta-mapping.md', metaMappingFor(h1PlanRows()));
  return { ...s, plan };
}

const entryArgsH1 = (s: H1Scenario): string[] => [
  ...entryArgs(s),
  '--meta-mapping', s.plan,
];

const rewritePlan = (s: H1Scenario, emptyFor?: string): void => {
  fs.writeFileSync(s.plan, metaMappingFor(h1PlanRows(emptyFor)));
};

describe('h1-from-seo-plan: the SEO plan is the derivation one H1 input', () => {
  test('criterion 1: every page kind takes the plan h1 in page data, with or without a writer `#` line', async () => {
    const s: H1Scenario = await makeH1Scenario();
    const result: RunResult = run(entryArgsH1(s), repoRoot);
    expect(result.code, 'entry stderr: ' + result.stderr + result.stdout).toBe(0);

    const familyHash = readData(s, 'service/plumbing.json') as { sections: { hero: { heading?: string } } };
    expect(familyHash.sections.hero.heading).toBe(seoH1('plumbing'));
    const familyNoHash = readData(s, 'service/drains.json') as { sections: { hero: { heading?: string } } };
    expect(familyNoHash.sections.hero.heading).toBe(seoH1('drains'));

    const customHash = readData(s, 'pages/about.json') as { sections: Record<string, { heading?: string }> };
    expect(customHash.sections['hero-minimal'].heading).toBe(seoH1('about'));
    const customNoHash = readData(s, 'pages/gallery.json') as { sections: Record<string, { heading?: string }> };
    expect(customNoHash.sections['hero-minimal'].heading).toBe(seoH1('gallery'));

    const statusHash = readData(s, 'pages/thank-you.json') as { hero: { title?: string } };
    expect(statusHash.hero.title).toBe(seoH1('thank-you'));
    const statusNoHash = readData(s, 'pages/form-error.json') as { hero: { title?: string } };
    expect(statusNoHash.hero.title).toBe(seoH1('form-error'));

    const secondaryHash = readData(s, 'pages/privacy-notice.json') as { content?: string };
    expect(typeof secondaryHash.content).toBe('string');
    expect(secondaryHash.content!.startsWith(`# ${seoH1('privacy-notice')}`)).toBe(true);
    expect(secondaryHash.content!).not.toContain('Writer heading for privacy-notice');
    expect(secondaryHash.content!.split(`# ${seoH1('privacy-notice')}`).length - 1).toBe(1);
    const secondaryNoHash = readData(s, 'pages/terms.json') as { content?: string };
    expect(typeof secondaryNoHash.content).toBe('string');
    expect(secondaryNoHash.content!.startsWith(`# ${seoH1('terms')}`)).toBe(true);
  }, 300000);

  test('criterion 2: an H1 row edit reaches page data and the built page through the build entry alone', async () => {
    const s: H1Scenario = await makeH1Scenario();
    const first: RunResult = run(entryArgsH1(s), repoRoot);
    expect(first.code, 'initial entry stderr: ' + first.stderr + first.stdout).toBe(0);

    const writerBefore: Buffer = fs.readFileSync(path.join(s.writer, 'plumbing.md'));
    const replacement: string = 'Replacement Plan H1 for Plumbing';
    rewritePlan(s);
    fs.writeFileSync(s.plan, metaMappingFor(h1PlanRows().map((row) =>
      row.route === '/services/plumbing' ? { ...row, h1: replacement } : row)));
    const result: RunResult = run(entryArgsH1(s), repoRoot);
    expect(result.code, 'rerun entry stderr: ' + result.stderr + result.stdout).toBe(0);

    const data = readData(s, 'service/plumbing.json') as { sections: { hero: { heading?: string } } };
    expect(data.sections.hero.heading).toBe(replacement);
    const html: string = fs.readFileSync(path.join(s.project, 'dist', 'services', 'plumbing.html'), 'utf8');
    expect(html).toContain(replacement);
    expect(html).not.toContain('Plumbing Services in Harrison');
    expect(fs.readFileSync(path.join(s.writer, 'plumbing.md')).equals(writerBefore), 'writer page touched').toBe(true);
  }, 300000);

  test('criterion 3: a plan missing a route h1 stops the derivation naming the route, for every page kind', async () => {
    for (const route of ['/services/plumbing', '/about', '/thank-you', '/privacy-notice']) {
      const s: H1Scenario = await makeH1Scenario();
      rewritePlan(s, route);
      const result: RunResult = run(entryArgsH1(s), repoRoot);
      expect(result.code, `route ${route}: entry must fail, stderr: ` + result.stderr + result.stdout).not.toBe(0);
      expect(result.stderr + result.stdout, `route ${route} missing from failure output`).toContain(route);
    }
  }, 300000);

  test('criterion 4a: with no plan and a non-write-content manifest, the writer `#` line stays the H1', async () => {
    const s: Scenario = await makeScenario(MEMBERS.map((m) => ({ ...m })), 'Licensed plumber repairing a pipe');
    const result: RunResult = run(entryArgs(s), repoRoot);
    expect(result.code, 'entry stderr: ' + result.stderr + result.stdout).toBe(0);
    const data = readData(s, 'service/plumbing.json') as { sections: { hero: { heading?: string } } };
    expect(data.sections.hero.heading).toBe('Plumbing Services in Harrison');
  }, 300000);

  test('criterion 4b: with no plan and a write-content manifest, the derivation halts naming the manifest', async () => {
    const s: Scenario = await makeScenario(MEMBERS.map((m) => ({ ...m })), 'Licensed plumber repairing a pipe');
    const manifestPath: string = path.join(s.writer, 'manifest.yaml');
    const manifest = yaml.load(fs.readFileSync(manifestPath, 'utf8')) as Record<string, unknown>;
    manifest.skill = 'write-content';
    fs.writeFileSync(manifestPath, yaml.dump(manifest));
    const result: RunResult = run(entryArgs(s), repoRoot);
    expect(result.code, 'write-content/no-plan entry must fail, stderr: ' + result.stderr + result.stdout).not.toBe(0);
    expect(result.stderr + result.stdout).toContain('manifest.yaml');
  }, 300000);
});

// canonical-list-binding criterion 4: build-entry forwards the page plan and
// the projection-bound website lane writes the built items into page data
// ---------------------------------------------------------------------------

describe('criterion 4: a forwarded page plan writes projection items into page data', () => {
  test.each(['relative', 'blueprint marker'] as const)('the website lane writes projection items with a %s plan', async (pathKind) => {
    const s: Scenario = await makeScenario(MEMBERS.map((m) => ({ ...m })), 'Licensed plumber repairing a pipe');
    writeJson(s.compositions, 'templates/service.json', compositionWithProjection(MEMBERS, 'Licensed plumber repairing a pipe'));
    for (const m of MEMBERS) {
      writeFile(s.writer, `${m.unitId}.md`, writerPage(m, { heading: 'Nearby Towns', intro: 'We also serve these nearby towns.' }));
    }
    const plan = {
      routes: [
        { route: '/services/plumbing', name: 'Plumbing Services', page_role: 'geo_service', office: 'harrison', area: 'Harrison' },
        { route: '/service-areas/harrison', name: 'Harrison', page_role: 'geo_area', office: 'harrison', area: 'Harrison' },
        { route: '/service-areas/rye', name: 'Rye', page_role: 'geo_area', office: 'harrison', area: 'Rye' },
        { route: '/services/drains', name: 'Drain Services', page_role: 'geo_service', office: 'harrison', area: 'Harrison' },
        { route: '/service-areas/far-away', name: 'Far Away', page_role: 'geo_area', office: 'other-office', area: 'Far Away' },
      ],
    };
    const planPath: string = pathKind === 'relative' ? 'page-plan.yaml' : (() => {
      const text: string = fs.readFileSync(path.join(repoRoot, '.claude/workspaces/website/blueprints/local-business-website.md'), 'utf8');
      const blueprint = yaml.load(text.split('---', 3)[1]) as {
        phases: { name: string; inputs?: { page_plan_path?: string } }[];
      };
      const bound: string | undefined = blueprint.phases
        .find(({ name }) => name === 'development-data-extraction-prep')?.inputs?.page_plan_path;
      if (bound === undefined) throw new Error('development-data-extraction-prep did not bind page_plan_path');
      return bound.replace('[workspace]', 'website');
    })();
    writeFile(s.root, planPath.replace(/^\//, ''), yaml.dump(plan));
    const env: NodeJS.ProcessEnv = {
      ...process.env, CLAUDE_PROJECT_DIR: s.root, TAMDOMA_TEST_SPEC_ROOT: path.join(s.root, '.spec'),
    };
    const expectedItems = [
      { title: 'Rye', href: '/service-areas/rye' },
    ];
    for (const cli of pathKind === 'relative' ? [BUILD_ENTRY] : [DERIVE, BUILD_ENTRY]) {
      const result: RunResult = run([cli, ...entryArgs(s).slice(1), '--page-plan', planPath], s.root, env);
      expect(result.code, result.stderr + result.stdout).toBe(0);
      const data = readData(s, 'service/plumbing.json') as { sections: { related: { items?: unknown; heading?: unknown; intro?: unknown } } };
      expect(data.sections.related.heading).toBe('Nearby Towns');
      expect(data.sections.related.intro).toBe('We also serve these nearby towns.');
      expect(data.sections.related.items).toEqual(expectedItems);
      const drains = readData(s, 'service/drains.json') as { sections: { related: { items?: unknown } } };
      expect(drains.sections.related.items).toEqual(expectedItems);
    }
  }, 300000);
});
