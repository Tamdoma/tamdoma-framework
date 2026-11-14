/**
 * build-routes.test.ts
 *
 * Leaf build-routes (website-url-rule): one root rest route file per named
 * template family, each member emitted at its writer-manifest IA route.
 *
 * - Criteria 1, 2 and 6 (instruction text): the owned dev-build-astro,
 *   write-content and design-create-compositions folders carry no
 *   collection-prefix route file name and no `/services/${` href; page-assembly
 *   names `src/pages/[...<param>].astro`; the Q4 example files show no main
 *   service under `/services/<service>`.
 * - Criterion 3 (behavior): a real astro build over a scratch site whose route
 *   files follow the step-2 shape for three families emits each member at its
 *   exact IA route with its own family's output; the kit page-map writer binds
 *   each route to its family file; checkCompositionParity checks render order
 *   per family file with no presence-only [WARN], and a swapped section order
 *   fails it.
 */

import { afterAll, describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import * as yaml from 'js-yaml';

const repoRoot: string = path.resolve(import.meta.dir, '../../..');
const SKILLS: string = path.join(repoRoot, '.claude', 'skills');
const PAGE_ASSEMBLY: string = path.join(SKILLS, 'dev-build-astro', 'subroutines', 'phases', 'page-assembly.md');
const FAMILY_MEMBERSHIP: string = path.join(SKILLS, '_shared', 'scripts', 'family-membership.ts');
const PAGE_MAP_WRITER: string = path.join(SKILLS, 'dev-build-astro', 'kit', 'pattern-page-map-writer.cjs');
const COMPOSITION_CHECKS: string = path.join(SKILLS, 'dev-build-astro', 'scripts', 'lib', 'architecture', 'composition-checks.js');
const REPO_NODE_MODULES: string = path.join(repoRoot, 'node_modules');
const ASTRO_MJS: string = path.join(REPO_NODE_MODULES, 'astro', 'bin', 'astro.mjs');

interface ArchCheckResult { ok: boolean; message: string; files: string[] }
const { checkCompositionParity } = require(COMPOSITION_CHECKS) as {
  checkCompositionParity: (projectPath: string, compositionMapsPath: string, strict: boolean, componentLibraryPath: string, mockupPath: null) => ArchCheckResult;
};

const OWNED_FOLDERS: readonly string[] = ['dev-build-astro', 'write-content', 'design-create-compositions'];
const OUT_OF_SCOPE: readonly string[] = [
  path.join('dev-build-astro', 'kit', 'emdash') + path.sep,
  path.join('dev-build-astro', 'test', 'route-source-fixtures', 'fail-template-href-from-slug') + path.sep,
];
const TEXT_EXT: ReadonlySet<string> = new Set(['.md', '.ts', '.js', '.cjs', '.mjs', '.astro', '.json', '.yaml', '.yml']);

// build-routes Taken Q4 (without the technical-SEO schema template, LR-8).
const Q4_FILES: readonly string[] = [
  'write-content/kit/templates.md',
  'write-content/kit/quickref.md',
  'write-content/subroutines/prep/init-manifest.md',
  'write-content/subroutines/prep/extract-unit-specs.md',
  'design-create-compositions/SKILL.md',
  'design-create-compositions/kit/contracts.md',
  'design-create-compositions/subroutines/prep/page-planner.md',
  'dev-build-astro/libraries/content-separation-patterns.md',
  'dev-build-astro/subroutines/prep/shared-data-prepass.md',
  'dev-build-astro/subroutines/phases/whole-skill-default.md',
  'dev-build-astro/subroutines/phases/page-assembly.md',
];

function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry): string[] => {
    const abs: string = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === 'node_modules' ? [] : walk(abs);
    return entry.isFile() && TEXT_EXT.has(path.extname(entry.name)) ? [abs] : [];
  });
}

const ownedFiles: readonly string[] = OWNED_FOLDERS
  .flatMap((folder) => walk(path.join(SKILLS, folder)))
  .filter((abs) => !OUT_OF_SCOPE.some((prefix) => path.relative(SKILLS, abs).startsWith(prefix)));

function hits(files: readonly string[], pattern: RegExp): string[] {
  return files.flatMap((abs) => fs.readFileSync(abs, 'utf8').split('\n')
    .flatMap((line, index) => pattern.test(line) ? [`${path.relative(SKILLS, abs)}:${index + 1}: ${line.trim()}`] : []));
}

describe('criteria 1, 2, 6: owned instruction text', () => {
  test('owned folders hold the walked files', () => {
    expect(ownedFiles.length).toBeGreaterThan(50);
  });

  test('no owned file names a collection-prefix family route file', () => {
    expect(hits(ownedFiles, /\[collection\]\/\[\.\.\.slug\]|<collection>\/\[\.\.\.slug\]/)).toEqual([]);
  });

  test('no owned file builds a /services/ href from a slug', () => {
    expect(hits(ownedFiles, /\/services\/\$\{/)).toEqual([]);
  });

  test('page-assembly step 2 and the Page File Strategy Gate name src/pages/[...<param>].astro', () => {
    const text: string = fs.readFileSync(PAGE_ASSEMBLY, 'utf8');
    const step2: string | undefined = text.split('\n').find((line) => /^2\. \*\*Create a/.test(line));
    expect(step2, 'Named Template Types step 2 line').toBeDefined();
    expect(step2).toContain('src/pages/[...<param>].astro');
    const gateRow: string | undefined = text.split('\n').find((line) => line.startsWith('| Resolved member of a named template family'));
    expect(gateRow, 'Page File Strategy Gate named-family row').toBeDefined();
    expect(gateRow).toContain('src/pages/[...<param>].astro');
  });

  test('Q4 example files show no main service under /services/<service>', () => {
    const files: string[] = Q4_FILES.map((rel) => path.join(SKILLS, rel));
    for (const abs of files) expect(fs.existsSync(abs), abs).toBe(true);
    // `/services/<segment>` not preceded by a path word (`src/data/services/`
    // and `../data/services/` are data folder names, not routes).
    expect(hits(files, /(?<![\w.-])\/services\/[\w[<{$]/)).toEqual([]);
  });
});

// Criterion 3 fixture: three families, members spread across prefixes.
interface Member { unit_id: string; route: string }
interface Family { templateType: string; sections: readonly string[]; members: readonly Member[] }
const FAMILIES: readonly Family[] = [
  {
    templateType: 'SERVICE',
    sections: ['ServiceHero', 'ServiceBody'],
    members: [{ unit_id: 'bed-bugs', route: '/bed-bugs' }, { unit_id: 'ants', route: '/ants' }],
  },
  {
    templateType: 'SERVICE-LOCATION',
    sections: ['LocalHero', 'LocalBody'],
    members: [
      { unit_id: 'bed-bugs-amherst-ny', route: '/bed-bugs/amherst-ny' },
      { unit_id: 'termites-amherst-ny', route: '/services/termites/amherst-ny' },
    ],
  },
  {
    templateType: 'PRODUCT',
    sections: ['ProductHero', 'ProductSpecs'],
    members: [{ unit_id: 'skillet', route: '/products/skillet' }],
  },
];
const STATIC_PAGES: readonly { file: string; route: string }[] = [
  { file: 'index.astro', route: '/' },
  { file: 'about.astro', route: '/about' },
  { file: 'services.astro', route: '/services' },
];

const kebab = (name: string): string => name.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();
const compId = (component: string): string => `comp-${kebab(component)}`;
const familyKey = (family: Family): string => family.templateType.toLowerCase();
const paramValue = (route: string): string => route.replace(/^\/+|\/+$/g, '');

interface Site { project: string; compositions: string; library: string; routeFiles: Record<string, string>; dist: string }

const tmpDirs: string[] = [];
afterAll(() => {
  for (const dir of tmpDirs) fs.rmSync(dir, { recursive: true, force: true });
});

function routeFileSource(family: Family, param: string, sections: readonly string[]): string {
  const members: string = JSON.stringify(family.members.map((member) => member.route));
  return [
    '---',
    ...family.sections.map((name) => `import ${name} from '../components/${name}.astro';`),
    '',
    'export function getStaticPaths() {',
    `  const routes = ${members};`,
    `  return routes.map((route) => ({ params: { ${param}: route.replace(/^\\/+|\\/+$/g, '') } }));`,
    '}',
    '',
    `const value = Astro.params.${param};`,
    '---',
    `<html><body>${sections.map((name) => `<${name} member={value} />`).join('')}</body></html>`,
    '',
  ].join('\n');
}

let siteCache: Site | undefined;
function site(): Site {
  if (siteCache !== undefined) return siteCache;
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), 'build-routes-'));
  tmpDirs.push(root);
  const project: string = path.join(root, 'project');
  const compositions: string = path.join(root, 'compositions');
  const library: string = path.join(project, 'component-library');
  fs.mkdirSync(path.join(project, 'src', 'pages'), { recursive: true });
  fs.mkdirSync(path.join(project, 'src', 'components'), { recursive: true });
  fs.mkdirSync(path.join(compositions, 'templates'), { recursive: true });
  fs.mkdirSync(library, { recursive: true });
  fs.writeFileSync(path.join(project, 'astro.config.mjs'),
    "import { defineConfig } from 'astro/config';\nexport default defineConfig({ trailingSlash: 'never', build: { format: 'file' } });\n");
  fs.symlinkSync(REPO_NODE_MODULES, path.join(project, 'node_modules'));

  const components: Record<string, { status: string; astroComponent: string; source: string; category: string }> = {};
  for (const family of FAMILIES) {
    for (const name of family.sections) {
      fs.writeFileSync(path.join(project, 'src', 'components', `${name}.astro`),
        `---\nconst { member } = Astro.props;\n---\n<section data-family="${familyKey(family)}" data-section="${name}">${name} {member}</section>\n`);
      components[compId(name)] = { status: 'matched', astroComponent: `${name}.astro`, source: 'variant', category: 'content' };
    }
    fs.writeFileSync(path.join(compositions, 'templates', `${familyKey(family)}.json`), JSON.stringify({
      $schema: 'template-composition-v1',
      templateType: family.templateType,
      pageCount: family.members.length,
      pages: family.members.map((member) => member.unit_id),
      chrome: { header: null, footer: null, sidebar: null, breadcrumbs: null },
      contentArea: {
        sections: family.sections.map((name, index) => ({ order: index + 1, component: compId(name), shape: 'body-prose', content_mapping: kebab(name) })),
      },
    }, null, 2));
  }
  fs.writeFileSync(path.join(library, '_component-map.json'), JSON.stringify({ $schema: 'component-map-v1', components }, null, 2));

  const writerManifest: string = path.join(root, 'writer-manifest.yaml');
  fs.writeFileSync(writerManifest, yaml.dump({
    units: FAMILIES.flatMap((family) => family.members.map((member) => ({
      unit_id: member.unit_id, unit_type: 'service-page', path: `content/${member.unit_id}.md`, route: member.route, status: 'complete',
    }))),
  }));
  fs.mkdirSync(path.join(root, 'content'), { recursive: true });
  for (const family of FAMILIES) {
    for (const member of family.members) {
      fs.writeFileSync(path.join(root, 'content', `${member.unit_id}.md`), `---\nroute: ${member.route}\n---\n# ${member.unit_id}\n`);
    }
  }
  const secondary: string = path.join(root, 'secondary.txt');
  fs.writeFileSync(secondary, '');
  const membership = spawnSync('bun', [FAMILY_MEMBERSHIP, 'check', '--compositions', compositions, '--writer-manifest', writerManifest, '--secondary', secondary],
    { cwd: repoRoot, encoding: 'utf8' });
  if (membership.status !== 0) throw new Error('family-membership check failed: ' + membership.stdout + membership.stderr);
  const families: Record<string, string[]> = (JSON.parse(membership.stdout) as { families: Record<string, string[]> }).families;

  // Step-2 shape: one root rest file per resolved family; param from the family key.
  const used: Set<string> = new Set();
  const routeFiles: Record<string, string> = {};
  const bindings: { route: string; unit_id: string | null; data_file: null; template: null; sources: string[] }[] = [];
  for (const key of Object.keys(families).sort()) {
    const family: Family = FAMILIES.find((candidate) => familyKey(candidate) === key)!;
    const base: string = key.replace(/[^A-Za-z0-9]/g, '_');
    let param: string = base;
    for (let suffix: number = 2; used.has(param); suffix++) param = `${base}${suffix}`;
    used.add(param);
    const rel: string = `src/pages/[...${param}].astro`;
    routeFiles[key] = rel;
    fs.writeFileSync(path.join(project, rel), routeFileSource(family, param, family.sections));
    for (const member of family.members) {
      bindings.push({ route: member.route, unit_id: member.unit_id, data_file: null, template: null, sources: [rel] });
    }
  }
  for (const page of STATIC_PAGES) {
    fs.writeFileSync(path.join(project, 'src', 'pages', page.file), `<html><body><h1>static ${page.route}</h1></body></html>\n`);
    bindings.push({ route: page.route, unit_id: null, data_file: null, template: null, sources: [`src/pages/${page.file}`] });
  }
  fs.writeFileSync(path.join(project, '.page-bindings.json'), JSON.stringify(bindings, null, 2));
  const writer = spawnSync(process.execPath, [PAGE_MAP_WRITER, project], { encoding: 'utf8' });
  if (writer.status !== 0) throw new Error('page-map writer failed: ' + writer.stderr);
  const build = spawnSync('bun', [ASTRO_MJS, 'build', '--root', project], { cwd: project, encoding: 'utf8' });
  if (build.status !== 0) throw new Error('astro build failed: ' + build.stderr + build.stdout);
  siteCache = { project, compositions, library, routeFiles, dist: path.join(project, 'dist') };
  return siteCache;
}

function parity(target: Site): { result: ArchCheckResult; log: string[] } {
  const log: string[] = [];
  const original = console.log;
  console.log = (...args: unknown[]): void => { log.push(args.map(String).join(' ')); };
  try {
    return { result: checkCompositionParity(target.project, target.compositions, true, target.library, null), log };
  } finally {
    console.log = original;
  }
}

describe('criterion 3: root rest route file per family', () => {
  test('route files follow the step-2 shape for every resolved family', () => {
    expect(site().routeFiles).toEqual({
      product: 'src/pages/[...product].astro',
      service: 'src/pages/[...service].astro',
      'service-location': 'src/pages/[...service_location].astro',
    });
  }, 300000);

  test('astro build emits each member at its exact IA route with its own family output', () => {
    const built: Site = site();
    for (const family of FAMILIES) {
      for (const member of family.members) {
        const html: string = path.join(built.dist, `${paramValue(member.route)}.html`);
        expect(fs.existsSync(html), `missing built page for ${member.route}: ${html}`).toBe(true);
        const body: string = fs.readFileSync(html, 'utf8');
        const rendered: string[] = [...body.matchAll(/data-family="([^"]+)" data-section="([^"]+)"/g)].map((match) => `${match[1]}:${match[2]}`);
        expect(rendered).toEqual(family.sections.map((name) => `${familyKey(family)}:${name}`));
        expect(body).toContain(paramValue(member.route));
      }
    }
    for (const page of STATIC_PAGES) {
      const html: string = path.join(built.dist, page.route === '/' ? 'index.html' : `${paramValue(page.route)}.html`);
      expect(fs.readFileSync(html, 'utf8')).toContain(`static ${page.route}`);
    }
  }, 300000);

  test('the kit page-map writer binds each member IA route to its family file', () => {
    const built: Site = site();
    const map: { route: string; unit_id: string | null; sources: string[] }[] = JSON.parse(fs.readFileSync(path.join(built.project, '.page-map.json'), 'utf8'));
    for (const family of FAMILIES) {
      for (const member of family.members) {
        const entry = map.find((candidate) => candidate.route === member.route);
        expect(entry, `no page-map entry for ${member.route}`).toBeDefined();
        expect(entry!.unit_id).toBe(member.unit_id);
        expect(entry!.sources).toEqual([built.routeFiles[familyKey(family)]]);
      }
    }
  }, 300000);

  test('checkCompositionParity checks render order per family file with no presence-only warning', () => {
    const { result, log } = parity(site());
    expect(result.ok, JSON.stringify(result.files)).toBe(true);
    expect(log.filter((line) => line.includes('serves multiple template families'))).toEqual([]);
  }, 300000);

  test('swapping one family section order fails parity', () => {
    const built: Site = site();
    const root: string = fs.mkdtempSync(path.join(os.tmpdir(), 'build-routes-swap-'));
    tmpDirs.push(root);
    const copy: Site = { ...built, project: path.join(root, 'project'), compositions: path.join(root, 'compositions'), library: path.join(root, 'project', 'component-library') };
    fs.cpSync(built.project, copy.project, { recursive: true, filter: (src) => !src.includes(`${path.sep}node_modules`) && !src.includes(`${path.sep}dist`) });
    fs.cpSync(built.compositions, copy.compositions, { recursive: true });
    const service: Family = FAMILIES.find((family) => family.templateType === 'SERVICE')!;
    fs.writeFileSync(path.join(copy.project, built.routeFiles.service), routeFileSource(service, 'service', [...service.sections].reverse()));
    const { result } = parity(copy);
    expect(result.ok).toBe(false);
    expect(result.files.some((finding) => finding.includes('Order mismatch')), JSON.stringify(result.files)).toBe(true);
  }, 300000);
});
