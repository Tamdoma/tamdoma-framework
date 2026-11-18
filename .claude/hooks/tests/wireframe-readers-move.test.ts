/**
 * wireframe-readers-move: the lock-fragment and section-id rules of the composition checker, the rendered
 * section root id of a dev build, and the single `## Sections` parser.
 *
 * - check-candidate-bindings.js runs real over a tmp writer folder and composition folder: a child page links
 *   the parent lock section as `/parent/#services-grid`, and the parent hosts that section single-source,
 *   sliced, multi-source or renamed by a `consumer` override
 * - the parent composition runs with a bound mockup whose inner id repeats a section id
 * - the dev-build-astro section container pattern builds in a tmp Astro project with the repo Astro, one root per
 *   single-source section of a fixture composition, and verify-mockup-fidelity.js runs on a component root that
 *   renders `id={sectionId}`
 * - git grep over the repo code finds `## Sections` parsed only in the shared reader and the section-contract hook
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { afterAll, describe, expect, test } from 'bun:test';
import contentAuthority from '../../skills/dev-build-astro/scripts/lib/composition/content-authority.js';

type Run = { status: number | null; stdout: string; stderr: string };
type Section = { order: number; component: string; content_source: string | string[]; consumer?: string; binding?: Record<string, unknown> };
type Authority = { kind: string; sources?: string[] };

const { normalizeContentAuthority, consumerId } = contentAuthority as {
  normalizeContentAuthority: (section: Section) => Authority;
  consumerId: (section: Section, normalized: Authority) => string;
};

const ROOT = path.resolve(import.meta.dir, '..', '..', '..');
const CHECKER = path.join(ROOT, '.claude', 'skills', 'design-create-compositions', 'scripts', 'check-candidate-bindings.js');
const FIDELITY = path.join(ROOT, '.claude', 'skills', 'dev-build-astro', 'scripts', 'verify-mockup-fidelity.js');
const CONTAINER = path.join(ROOT, '.claude', 'skills', 'dev-build-astro', 'kit', 'pattern-section-container.astro');
const ASTRO_MJS = path.join(ROOT, 'node_modules', 'astro', 'bin', 'astro.mjs');
const FIXTURE_COMPOSITION = path.join(ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'composition-spine', 'finalize-inputs', 'custom', 'home.json');

const scratch: string[] = [];
afterAll(() => {
  for (const dir of scratch) fs.rmSync(dir, { recursive: true, force: true });
});

function tempDir(label: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `wireframe-readers-${label}-`));
  scratch.push(dir);
  return dir;
}

function run(command: string, args: string[], cwd: string = ROOT): Run {
  const result = spawnSync(command, args, { cwd, encoding: 'utf8' });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

const shown = (result: Run): string => `${result.stdout}\n${result.stderr}`;

// ---------- criterion 3: lock fragments and section ids in check-candidate-bindings ----------

const writerPage = (slug: string, route: string, sections: string[]): string =>
  ['---', `slug: ${slug}`, `route: ${route}`, '---', '', `# ${slug}`, '', ...sections.flatMap((id: string) => [`<!-- section: ${id} -->`, '', `${id} body copy.`, '', '<!-- /section -->', ''])].join('\n');

const bound = (order: number, id: string, link: string | null): Section => ({
  order,
  component: 'comp-section-content',
  content_source: id,
  binding: {
    consumer_id: id,
    sources: [id],
    component: 'comp-section-content',
    props: link === null ? { body: { ref: id } } : { body: { ref: id }, link: { literal: link } },
    shown: ['body']
  }
});

type ParentHost = 'single' | 'sliced' | 'multi' | 'renamed';
const PARENT_SECTIONS: Record<ParentHost, Section[]> = {
  single: [bound(1, 'services-grid', null), bound(2, 'process', null)],
  sliced: [
    { order: 1, component: 'comp-section-content', content_source: 'services-grid', consumer: 'services-grid--intro' },
    { order: 2, component: 'comp-section-content', content_source: 'services-grid', consumer: 'services-grid--list' },
    { order: 3, component: 'comp-section-content', content_source: 'process' }
  ],
  multi: [{ order: 1, component: 'comp-section-content', content_source: ['services-grid', 'process'], consumer: 'services-process' }],
  renamed: [
    { order: 1, component: 'comp-section-content', content_source: 'services-grid', consumer: 'our-services' },
    { order: 2, component: 'comp-section-content', content_source: 'process' }
  ]
};

type Site = { root: string; writer: string; compositions: string; map: string; parent: string; child: string };

function site(host: ParentHost): Site {
  const root = tempDir(`bindings-${host}`);
  const writer = path.join(root, 'writer');
  const compositions = path.join(root, 'compositions');
  fs.mkdirSync(writer, { recursive: true });
  fs.mkdirSync(path.join(compositions, 'custom'), { recursive: true });
  fs.writeFileSync(path.join(writer, 'parent.md'), writerPage('parent', '/parent/', ['services-grid', 'process']));
  fs.writeFileSync(path.join(writer, 'child.md'), writerPage('child', '/parent/child/', ['hero']));
  const map = path.join(root, 'component-map.json');
  fs.writeFileSync(map, JSON.stringify({ components: { 'comp-section-content': { status: 'needs-creation', astroComponent: '' } } }));
  const parent = path.join(compositions, 'custom', 'parent.json');
  fs.writeFileSync(parent, JSON.stringify({ $schema: 'composition-v1', page: '/parent/', pageType: 'CUSTOM', sections: PARENT_SECTIONS[host] }, null, 2));
  const child = path.join(compositions, 'custom', 'child.json');
  fs.writeFileSync(child, JSON.stringify({ $schema: 'composition-v1', page: '/parent/child/', pageType: 'CUSTOM', sections: [bound(1, 'hero', '/parent/#services-grid')] }, null, 2));
  return { root, writer, compositions, map, parent, child };
}

const check = (s: Site, composition: string, extra: string[]): Run =>
  run('bun', [CHECKER, composition, s.writer, s.map, s.root, '-', '--compositions', s.compositions, ...extra]);

describe('criterion 3: lock fragments resolve to rendered section ids', () => {
  test('[c3-accept] a child link to the parent lock section resolves when the parent hosts it single-source', () => {
    const s = site('single');
    const result = check(s, s.child, []);
    expect(result.stdout, shown(result)).not.toMatch(/unresolved-ref/);
    expect(result.status, shown(result)).toBe(0);
  });

  test('[c3-heading-overlap] a writer heading matching the lock id cannot replace its rendered host', () => {
    for (const host of ['single', 'sliced', 'multi', 'renamed'] as const) {
      const s = site(host);
      fs.writeFileSync(path.join(s.writer, 'parent.md'), writerPage('parent', '/parent/', ['services-grid', 'process']).replace('services-grid body copy.', '## Services grid\n\nServices body copy.'));
      const result = check(s, s.child, []);
      expect(result.status, `${host}: ${shown(result)}`).toBe(host === 'single' ? 0 : 1);
      if (host !== 'single') expect(result.stdout, shown(result)).toContain('unresolved-ref link=/parent/#services-grid');
    }
  });

  for (const host of ['sliced', 'multi', 'renamed'] as const) {
    test(`[c3-refuse-${host}] a child link to a ${host} parent section fails unresolved-ref naming the fragment`, () => {
      const s = site(host);
      const result = check(s, s.child, []);
      expect(result.status, shown(result)).toBe(1);
      expect(result.stdout.split('\n').some((line: string) => line.includes('unresolved-ref') && line.includes('#services-grid')), shown(result)).toBe(true);
    });
  }

  test('[c3-collision] a section id repeated by another id on the bound mockup fails id-collision; the section root id does not', () => {
    const s = site('single');
    const clean = path.join(s.root, 'clean.html');
    fs.writeFileSync(clean, '<section data-section="services" id="services-grid"><h2>Services</h2></section>\n<section data-section="process" id="process"><ol><li>Call</li></ol></section>\n');
    const pass = check(s, s.parent, ['--mockup', clean]);
    expect(pass.stdout, shown(pass)).not.toMatch(/id-collision/);
    expect(pass.status, shown(pass)).toBe(0);

    const clash = path.join(s.root, 'clash.html');
    fs.writeFileSync(clash, '<section data-section="services" id="services-grid"><h2>Services</h2></section>\n<section data-section="process"><ol id="process"><li>Call</li></ol></section>\n');
    const refused = check(s, s.parent, ['--mockup', clash]);
    expect(refused.status, shown(refused)).toBe(1);
    expect(refused.stdout.split('\n').some((line: string) => line.includes('id-collision') && line.includes('process')), shown(refused)).toBe(true);
  });
});

// ---------- criterion 4: a dev build renders each single-source section root with id = sectionId ----------

const fixtureIds = (): string[] => {
  const composition = JSON.parse(fs.readFileSync(FIXTURE_COMPOSITION, 'utf8')) as { sections?: Section[]; contentArea?: { sections: Section[] } };
  const sections = composition.sections ?? composition.contentArea!.sections;
  return sections.flatMap((section: Section): string[] => {
    const normalized = normalizeContentAuthority(section);
    return normalized.kind === 'writer' && normalized.sources!.length === 1 && section.consumer === undefined ? [consumerId(section, normalized)] : [];
  });
};

describe('criterion 4: section root ids in a dev build', () => {
  test('[c4-build] the section container pattern renders each single-source section root of a fixture page with id = sectionId', () => {
    const ids = fixtureIds();
    expect(ids.length).toBeGreaterThan(1);
    const project = tempDir('astro');
    fs.mkdirSync(path.join(project, 'src', 'components'), { recursive: true });
    fs.mkdirSync(path.join(project, 'src', 'pages'), { recursive: true });
    fs.copyFileSync(CONTAINER, path.join(project, 'src', 'components', 'SectionContainer.astro'));
    fs.writeFileSync(path.join(project, 'astro.config.mjs'), 'export default {};\n');
    fs.writeFileSync(
      path.join(project, 'src', 'pages', 'index.astro'),
      [
        '---',
        "import SectionContainer from '../components/SectionContainer.astro';",
        `const ids = ${JSON.stringify(ids)};`,
        '---',
        '<html><body>{ids.map((id) => <SectionContainer sectionId={id}><p>{id}</p></SectionContainer>)}</body></html>',
        ''
      ].join('\n')
    );
    fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(project, 'node_modules'));
    const build = run('bun', [ASTRO_MJS, 'build', '--root', project], project);
    expect(build.status, shown(build)).toBe(0);
    const html = fs.readFileSync(path.join(project, 'dist', 'index.html'), 'utf8');
    const roots = [...html.matchAll(/<section\b[^>]*>/g)].map((match: RegExpMatchArray) => match[0]);
    expect(roots.length, html).toBe(ids.length);
    roots.forEach((tag: string, index: number) => {
      expect(tag, html).toContain(`id="${ids[index]}"`);
      expect(tag, html).toMatch(/\bdata-section="[^"]+"/);
    });
  });

  test('[c4-fidelity] the mockup fidelity check accepts a component root that renders id={sectionId} for the mockup root id', () => {
    const project = tempDir('fidelity');
    fs.mkdirSync(path.join(project, 'src', 'components', 'sections'), { recursive: true });
    fs.writeFileSync(
      path.join(project, 'src', 'components', 'sections', 'SectionHero.astro'),
      ['---', 'interface Props { sectionId: string }', 'const { sectionId } = Astro.props;', '---', '<section data-section="hero" id={sectionId} class="bg-white"><h1>Drain cleaning</h1></section>', ''].join('\n')
    );
    const mockup = path.join(project, 'mockup.html');
    fs.writeFileSync(mockup, '<html><body><section data-section="hero" id="hero" class="bg-white"><h1>Drain cleaning</h1></section></body></html>\n');
    const result = run('bun', [FIDELITY, project, '--mockup-path', mockup]);
    expect(result.stdout + result.stderr, shown(result)).not.toMatch(/id mismatch/);
    expect(result.status, shown(result)).toBe(0);

    fs.writeFileSync(
      path.join(project, 'src', 'components', 'sections', 'SectionHero.astro'),
      ['---', '---', '<section data-section="hero" id="hero-banner" class="bg-white"><h1>Drain cleaning</h1></section>', ''].join('\n')
    );
    const literal = run('bun', [FIDELITY, project, '--mockup-path', mockup]);
    expect(literal.status, shown(literal)).toBe(1);
    expect(literal.stdout + literal.stderr, shown(literal)).toMatch(/id mismatch for "hero"/);
  });
});

// ---------- criterion 5: `## Sections` is parsed only in the shared reader and the section-contract hook ----------

describe('criterion 5: one wireframe section-list parser', () => {
  test('[c5-search] repo code names `## Sections` only in the shared reader, the section-contract hook and the IA trace writer, and no skill prose parses it', () => {
    const code = run('git', ['grep', '-l', '-F', '## Sections', '--', '*.ts', '*.js', '*.mjs', '*.cjs', ':!*.test.ts', ':!.claude/hooks/tests/**', ':!**/test/**']);
    expect(code.status !== null && [0, 1].includes(code.status), shown(code)).toBe(true);
    // run-batch-lane-trace.ts writes an IA heading "## Sections (top-level routes)"; it reads no wireframe.
    expect(code.stdout.split('\n').filter((line: string) => line !== '').sort()).toEqual([
      '.claude/hooks/validation/validate-section-contract.ts',
      '.claude/skills/_shared/libraries/wireframe/wireframe.ts',
      '.claude/workflow/scripts/run-batch-lane-trace.ts'
    ]);
    const prose = run('git', ['grep', '-n', '-e', 'parse_sections_list', '-e', 'wireframes_path + "/\\*.md"', '--', '.claude/skills', '.claude/workflow']);
    expect(prose.stdout, shown(prose)).toBe('');
  });
});
