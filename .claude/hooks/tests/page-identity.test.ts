/**
 * page-identity.test.ts: page-plan-carries-identity (seed decision #694).
 *
 * - [pci-c1] stamp-page-plan.ts on each recorded ia-spine ia.md writes the committed page-plan.yaml, and every entry's
 *   name, type, page_type, keyword and tree_parent equal its tree row, read here by a line reader of the test's own.
 *   The five plan copies later stages replay on are re-cut from the stamped plans.
 * - [pci-c2] check-page-plan.ts refuses a plan whose stamped field differs from the tree or is missing, naming the stamp
 *   script, and passes on the recorded plans.
 * - [pci-c3] plan-units.ts and map-unit-types.ts give the same output after the tree columns are scrambled; no skill
 *   module outside arch-create-ia imports the tree-row parser; the migrated files hold no flat IA; the batch-lane trace
 *   seeds carry a tree and a stamped plan that map-unit-types maps.
 * - [pci-c4] the stamp refuses the flat `## Page Inventory` form, an IA with no `## Page Hierarchy`, an unparseable tree
 *   prefix and a nested row with no parent; a pipe row outside `## Page Hierarchy` is no tree row.
 */
import { afterAll, describe, expect, test } from 'bun:test';
import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { dump, load } from 'js-yaml';
import { generateTraceSeeds } from '../../workflow/scripts/run-batch-lane-trace';
import { scopeFile, scopeOf } from './fixtures/ia-spine/scripts/cut-scope';

type Case = 'buffalo' | 'national' | 'ecommerce';
type Entry = { route: string; name?: string; type?: string; page_type?: string; keyword?: string; tree_parent?: string; locks?: string[] } & Record<string, unknown>;
type Plan = { routes: Entry[] };
type Run = { status: number | null; stdout: string; stderr: string };
type Row = { name: string; route: string; type: string; page_type: string; keyword: string; tree_parent: string | undefined };
type MappedPage = { unit_id: string; route: string; type: string; unit_type: string | null; page_title: string | null; has_child_pages: boolean | null };

const ROOT = path.resolve(import.meta.dir, '..', '..', '..');
const SPINE = path.join(ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'ia-spine');
const IA_SCRIPTS = path.join(ROOT, '.claude', 'skills', 'arch-create-ia', 'scripts');
const STAMP = path.join(IA_SCRIPTS, 'stamp-page-plan.ts');
const CHECK = path.join(IA_SCRIPTS, 'check-page-plan.ts');
const MAP = path.join(ROOT, '.claude', 'skills', 'write-content', 'scripts', 'map-unit-types.ts');
const PLAN_UNITS = path.join(ROOT, '.claude', 'skills', 'arch-create-wireframe', 'scripts', 'plan-units.ts');
const SKILLS = path.join(ROOT, '.claude', 'skills');
const CASES: readonly Case[] = ['buffalo', 'national', 'ecommerce'];
const IDENTITY = ['name', 'type', 'page_type', 'keyword', 'tree_parent'] as const;
const SCOPE: Record<Case, 'LOCAL' | 'NATIONAL' | 'ECOMMERCE'> = { buffalo: 'LOCAL', national: 'NATIONAL', ecommerce: 'ECOMMERCE' };
const YAML_OPTS = { lineWidth: -1, noRefs: true } as const;

const scratch: string[] = [];
afterAll(() => {
  for (const dir of scratch) fs.rmSync(dir, { recursive: true, force: true });
});
const tempDir = (label: string): string => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `page-identity-${label}-`));
  scratch.push(dir);
  return dir;
};
const run = (script: string, args: string[]): Run => {
  const result = spawnSync('bun', [script, ...args], { cwd: ROOT, encoding: 'utf8' });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
};
const readYaml = <T>(file: string): T => load(fs.readFileSync(file, 'utf8')) as T;
const iaRun = (name: Case): string => path.join(SPINE, 'ia', name, 'run');

// The test's own reading of the tree: rows of the fenced block under `## Page Hierarchy`, a row's parent the nearest row
// above it with a shorter prefix.
function treeRows(text: string): Row[] {
  const section = text.split(/^## Page Hierarchy\s*$/m)[1]!.split(/^## /m)[0]!;
  const lines = section.split('\n').filter((line: string) => line.includes(' | /'));
  const parsed = lines.map((line: string) => {
    const prefix = /^[│├└─ ]*/u.exec(line)![0];
    const cells = line.slice(prefix.length).split('|').map((cell: string) => cell.trim());
    return { depth: prefix.length, name: cells[0]!.replace(/^[^\p{L}\p{N}]+/u, ''), route: cells[1]!, type: cells[2]!, page_type: cells[3]!, keyword: cells[4]!.replace(/^"(.*)"$/, '$1') };
  });
  return parsed.map((row, index: number): Row => {
    const parent = parsed.slice(0, index).reverse().find((above) => above.depth < row.depth);
    return { name: row.name, route: row.route, type: row.type, page_type: row.page_type, keyword: row.keyword, tree_parent: parent?.route };
  });
}

const STAMPED_KEYS: readonly string[] = [...IDENTITY, 'borrows'];
const unstamped = (plan: Plan): Plan => ({
  routes: plan.routes.map((entry: Entry): Entry => Object.fromEntries(Object.entries(entry).filter(([key]) => !STAMPED_KEYS.includes(key))) as Entry)
});
const phrasesOf = (name: Case): string => path.join(SPINE, 'phrases', name, 'run', 'phrases.yaml');

// A copy of a recorded IA run with its plan as the model wrote it (no identity keys), stamped by the CLI.
function stampedCopy(name: Case, label: string): { dir: string; stamp: Run } {
  const dir = tempDir(`${name}-${label}`);
  for (const file of ['ia.md', 'navigation.md', 'competitors.yaml']) fs.copyFileSync(path.join(iaRun(name), file), path.join(dir, file));
  fs.writeFileSync(path.join(dir, 'page-plan.yaml'), dump(unstamped(readYaml<Plan>(path.join(iaRun(name), 'page-plan.yaml'))), YAML_OPTS));
  return { dir, stamp: run(STAMP, ['--ia', path.join(dir, 'ia.md'), '--plan', path.join(dir, 'page-plan.yaml'), '--phrases', phrasesOf(name)]) };
}

const checkArgs = (name: Case, dir: string): string[] => [
  '--ia', path.join(dir, 'ia.md'),
  '--plan', path.join(dir, 'page-plan.yaml'),
  '--nav', path.join(dir, 'navigation.md'),
  '--phrases', path.join(SPINE, 'phrases', name, 'run', 'phrases.yaml'),
  '--competition', path.join(SPINE, 'reads', name, 'run'),
  '--marks', path.join(dir, 'competitors.yaml'),
  '--business', path.join(SPINE, name, 'business')
];

// Scrambles every tree column but the route: names, both type columns, keywords and the tree prefixes.
function scramble(text: string): string {
  const [head, rest] = text.split(/^## Page Hierarchy\s*$/m) as [string, string];
  const cut = rest.search(/^## /m);
  const [section, tail] = cut === -1 ? [rest, ''] : [rest.slice(0, cut), rest.slice(cut)];
  let index = 0;
  const scrambled = section
    .split('\n')
    .map((line: string) => {
      if (!line.includes(' | /')) return line;
      const prefix = /^[│├└─ ]*/u.exec(line)![0];
      const cells = line.slice(prefix.length).split('|').map((cell: string) => cell.trim());
      index += 1;
      return `Scrambled ${index} | ${cells[1]} | ${cells[3]} | ${cells[2]} | "scrambled ${index}"`;
    })
    .join('\n');
  return `${head}## Page Hierarchy\n${scrambled}${tail}`;
}

const mapped = (result: Run): MappedPage[] => (load(result.stdout) as { pages: MappedPage[] }).pages;

describe('[pci-c1] the stamp writes each recorded plan from its tree (criterion 1)', () => {
  for (const name of CASES) {
    test(`${name}: the committed page-plan.yaml is the stamp's output, and every entry's identity is its tree row`, () => {
      const { dir, stamp } = stampedCopy(name, 'c1');
      expect(stamp.status, stamp.stderr).toBe(0);
      expect(fs.readFileSync(path.join(dir, 'page-plan.yaml'), 'utf8'), 'the committed plan is the stamp output').toBe(fs.readFileSync(path.join(iaRun(name), 'page-plan.yaml'), 'utf8'));
      const rows = treeRows(fs.readFileSync(path.join(iaRun(name), 'ia.md'), 'utf8'));
      const plan = readYaml<Plan>(path.join(iaRun(name), 'page-plan.yaml'));
      expect(plan.routes.map((entry: Entry) => entry.route)).toEqual(rows.map((row: Row) => row.route));
      for (const entry of plan.routes) {
        const row = rows.find((candidate: Row) => candidate.route === entry.route)!;
        const identity = Object.fromEntries(IDENTITY.flatMap((key) => (entry[key] === undefined ? [] : [[key, entry[key]]])));
        const expected = Object.fromEntries(IDENTITY.flatMap((key) => (row[key] === undefined ? [] : [[key, row[key]]])));
        expect(identity, entry.route).toEqual(expected);
        expect(entry.tree_parent === undefined, `${entry.route}: tree_parent is absent only on a root row`).toBe(row.tree_parent === undefined);
      }
    });
  }

  test('identity keys and a stale borrows a stale plan carried are replaced by the stamped values', () => {
    const dir = tempDir('c1-overwrite');
    fs.copyFileSync(path.join(iaRun('buffalo'), 'ia.md'), path.join(dir, 'ia.md'));
    const committed = readYaml<Plan>(path.join(iaRun('buffalo'), 'page-plan.yaml'));
    const written = { routes: committed.routes.map((entry: Entry): Entry => (entry.route === '/' ? { ...entry, name: 'Start', tree_parent: '/services' } : entry.route === '/bed-bugs' ? { ...entry, page_type: 'CUSTOM', keyword: 'bedbugs' } : entry.route === '/locations/buffalo-ny/alden' ? { ...entry, borrows: '/' } : entry)) };
    fs.writeFileSync(path.join(dir, 'page-plan.yaml'), dump(written, YAML_OPTS));
    const stamp = run(STAMP, ['--ia', path.join(dir, 'ia.md'), '--plan', path.join(dir, 'page-plan.yaml'), '--phrases', phrasesOf('buffalo')]);
    expect(stamp.status, stamp.stderr).toBe(0);
    expect(fs.readFileSync(path.join(dir, 'page-plan.yaml'), 'utf8')).toBe(fs.readFileSync(path.join(iaRun('buffalo'), 'page-plan.yaml'), 'utf8'));
  });

  test('known rows: the pageType column is not the TYPE column, nesting comes from the tree, not the URL, and the emoji and quotes are not the value', () => {
    const entryOf = (name: Case, route: string): Entry => readYaml<Plan>(path.join(iaRun(name), 'page-plan.yaml')).routes.find((entry: Entry) => entry.route === route)!;
    const phrases = readYaml<{ homepage: { term: string }; market_regions?: { phrase: string; covers_all: boolean }[] }>(phrasesOf('buffalo'));
    const region = phrases.market_regions?.[0];
    expect(entryOf('buffalo', '/')).toMatchObject({ name: 'Home', type: 'HOME', page_type: 'CUSTOM', keyword: region?.covers_all === true ? region.phrase : phrases.homepage.term });
    expect(entryOf('buffalo', '/').tree_parent).toBeUndefined();
    expect(entryOf('buffalo', '/locations').tree_parent).toBe('/');
    expect(entryOf('buffalo', '/locations/buffalo-ny/alden')).toMatchObject({ name: 'Alden', type: 'SERVICE-AREA', tree_parent: '/locations/buffalo-ny' });
    expect(entryOf('buffalo', '/locations/sanborn-ny').tree_parent, 'a row after a deeper run returns to its own level').toBe('/locations');
    expect(entryOf('buffalo', '/services').tree_parent, 'a row after two deeper levels returns to its own level').toBe('/');
    expect(entryOf('buffalo', '/bed-bugs').tree_parent, 'tree parent, not URL parent').toBe('/services');
    expect(entryOf('ecommerce', '/products/sencha-100g').tree_parent).toBe('/shop/sencha');
    expect(entryOf('ecommerce', '/cart')).toMatchObject({ name: 'Cart', type: 'FUNCTIONAL', page_type: 'FUNCTIONAL', keyword: '-' });
    expect(entryOf('national', '/privacy')).toMatchObject({ name: 'Privacy Policy', page_type: 'SECONDARY', keyword: '-' });
  });

  test('the five plan copies are re-cut from the stamped plans, with the wireframe inputs carrying the README hand edits', () => {
    for (const name of CASES) {
      expect(fs.readFileSync(scopeFile(name), 'utf8'), `evidence/${name}/scope.yaml`).toBe(dump(scopeOf(name), YAML_OPTS));
      for (const entry of readYaml<Plan>(scopeFile(name)).routes) expect(typeof entry.name === 'string' && typeof entry.page_type === 'string', entry.route).toBe(true);
    }
    const inputs = path.join(SPINE, 'wireframes', 'buffalo', 'inputs');
    const LANDING = '/locations/buffalo-ny';
    const scope = readYaml<Plan>(path.join(inputs, 'scope.yaml'));
    const cut = scopeOf('buffalo');
    expect(scope, 'scope.yaml: the evidence cut with the Buffalo office locks set').toEqual({
      routes: cut.routes.map((entry) => (entry.route === LANDING ? { ...entry, locks: ['Wasp removal service', 'Termite control service'] } : entry))
    } as Plan);
    expect(readYaml<Plan>(path.join(inputs, 'scope-first.yaml')), 'scope-first.yaml: scope.yaml without the cockroach hub and city page').toEqual({
      routes: scope.routes.filter((entry: Entry) => entry.route !== '/cockroaches' && entry.route !== '/cockroaches/buffalo-ny')
    });
  });

  test('the stamp drops reads from geo entries and keeps them on non-geo entries (geo-reads-leave-ia-plan criterion 1)', () => {
    // A model can write reads on geo entries because the prose once asked for them; the stamp drops them on geo_area
    // and geo_service entries as it drops borrows, and keeps the reads of every other entry.
    const dir = tempDir('c1-geo-reads');
    fs.copyFileSync(path.join(iaRun('buffalo'), 'ia.md'), path.join(dir, 'ia.md'));
    const committed = readYaml<Plan>(path.join(iaRun('buffalo'), 'page-plan.yaml'));
    const alden = '/locations/buffalo-ny/alden';
    const geoReads = ['buffalo-new-york-united-states--pest-control'];
    const service = '/bed-bugs';
    const serviceReads = [...(committed.routes.find((entry: Entry) => entry.route === service)!.reads as string[])];
    expect(serviceReads.length, 'a non-geo entry with recorded reads').toBeGreaterThan(0);
    const written = {
      routes: committed.routes.map((entry: Entry): Entry =>
        entry.route === alden
          ? { ...entry, reads: geoReads }
          : entry.route === service
            ? { ...entry, reads: [...serviceReads].reverse() }
            : entry
      )
    };
    fs.writeFileSync(path.join(dir, 'page-plan.yaml'), dump(written, YAML_OPTS));
    const stamp = run(STAMP, ['--ia', path.join(dir, 'ia.md'), '--plan', path.join(dir, 'page-plan.yaml'), '--phrases', phrasesOf('buffalo')]);
    expect(stamp.status, stamp.stderr).toBe(0);
    const stamped = readYaml<Plan>(path.join(dir, 'page-plan.yaml'));
    expect(stamped.routes.find((entry: Entry) => entry.route === alden)!.reads, 'geo_area reads dropped').toBeUndefined();
    expect(stamped.routes.find((entry: Entry) => entry.route === service)!.reads, 'non-geo reads kept as written').toEqual([...serviceReads].reverse());
    for (const entry of stamped.routes.filter((candidate: Entry) => candidate.page_role === 'geo_area')) {
      expect(entry.reads, `${entry.route} carries no reads`).toBeUndefined();
    }
  });

  test('the stamp drops reads from a geo_service entry at the script boundary (geo-reads-leave-ia-plan criterion 1)', () => {
    // Buffalo holds no geo_service page, so this half is proven on a hand-built plan entry (design correction 4).
    const dir = tempDir('c1-geo-service-reads');
    fs.copyFileSync(path.join(iaRun('buffalo'), 'ia.md'), path.join(dir, 'ia.md'));
    const committed = readYaml<Plan>(path.join(iaRun('buffalo'), 'page-plan.yaml'));
    const geoService = '/locations/buffalo-ny/alden/bed-bugs';
    const iaFile = path.join(dir, 'ia.md');
    const text = fs.readFileSync(iaFile, 'utf8');
    const open = text.indexOf('```', text.search(/^## Page Hierarchy\s*$/m));
    const close = text.indexOf('\n```', open + 3);
    const row = `│   │   └── 🔧 Bed Bug Exterminator in Alden | ${geoService} | SERVICE-AREA-COMBO | SERVICE-AREA-COMBO | "bed bug exterminator alden"`;
    fs.writeFileSync(iaFile, `${text.slice(0, close)}\n${row}${text.slice(close)}`);
    const written = {
      routes: [
        ...committed.routes,
        { route: geoService, page_role: 'geo_service', office: 'buffalo-ny', area: 'Alden', services: ['bed-bugs'], parent: { route: '/locations/buffalo-ny' }, reads: ['buffalo-new-york-united-states--bed-bug-exterminator'] } as Entry
      ]
    };
    fs.writeFileSync(path.join(dir, 'page-plan.yaml'), dump(written, YAML_OPTS));
    const stamp = run(STAMP, ['--ia', iaFile, '--plan', path.join(dir, 'page-plan.yaml'), '--phrases', phrasesOf('buffalo')]);
    expect(stamp.status, stamp.stderr).toBe(0);
    const stamped = readYaml<Plan>(path.join(dir, 'page-plan.yaml'));
    const entry = stamped.routes.find((candidate: Entry) => candidate.route === geoService)!;
    expect(entry.reads, 'geo_service reads dropped').toBeUndefined();
    expect(entry.page_role, 'the other keys survive the stamp').toBe('geo_service');
    expect(entry.name, 'geo_service identity stamped').toBe('Bed Bug Exterminator in Alden');
  });
});

describe('[pci-c2] check-page-plan refuses a stamped field that differs from the tree or is missing (criterion 2)', () => {
  for (const name of CASES) {
    test(`${name}: the recorded plan passes`, () => {
      const result = run(CHECK, checkArgs(name, iaRun(name)));
      expect(result.status, result.stderr).toBe(0);
    });
  }

  const ROUTE = '/bed-bugs';
  const CHANGED: Record<(typeof IDENTITY)[number], string> = { name: 'Bedbug Work', type: 'CUSTOM', page_type: 'CUSTOM', keyword: 'bedbug work', tree_parent: '/' };
  const edited = (label: string, edit: (entry: Entry) => Entry): string => {
    const dir = tempDir(`c2-${label}`);
    for (const file of ['ia.md', 'navigation.md', 'competitors.yaml']) fs.copyFileSync(path.join(iaRun('buffalo'), file), path.join(dir, file));
    const plan = readYaml<Plan>(path.join(iaRun('buffalo'), 'page-plan.yaml'));
    fs.writeFileSync(path.join(dir, 'page-plan.yaml'), dump({ routes: plan.routes.map((entry: Entry) => (entry.route === ROUTE ? edit(entry) : entry)) }, YAML_OPTS));
    return dir;
  };
  const expectRefused = (dir: string, label: string): void => {
    const result = run(CHECK, checkArgs('buffalo', dir));
    expect(result.status, `${label}: ${result.stderr}`).toBe(1);
    expect(result.stderr, label).toContain('stamp-page-plan.ts');
    expect(result.stderr, label).toContain(ROUTE);
  };

  for (const key of IDENTITY) {
    test(`a differing ${key} is refused, naming the stamp script`, () => {
      expectRefused(edited(`differs-${key}`, (entry: Entry) => ({ ...entry, [key]: CHANGED[key] })), `${key} differs`);
    });
  }
  for (const key of IDENTITY) {
    test(`a missing ${key} is refused, naming the stamp script`, () => {
      expectRefused(edited(`missing-${key}`, (entry: Entry) => Object.fromEntries(Object.entries(entry).filter(([field]) => field !== key)) as Entry), `${key} missing`);
    });
  }

  test('a blank keyword in the recorded plan is refused, naming the stamp script', () => {
    const dir = edited('blank-keyword', (entry: Entry) => ({ ...entry, keyword: '' }));
    const result = run(CHECK, checkArgs('buffalo', dir));
    expect(result.status, result.stderr).toBe(1);
    expect(result.stderr).toContain('.keyword');
    expect(result.stderr).toContain('stamp-page-plan.ts');
  });

  test('a tree_parent on a root row is refused', () => {
    const dir = tempDir('c2-root-parent');
    for (const file of ['ia.md', 'navigation.md', 'competitors.yaml']) fs.copyFileSync(path.join(iaRun('buffalo'), file), path.join(dir, file));
    const plan = readYaml<Plan>(path.join(iaRun('buffalo'), 'page-plan.yaml'));
    fs.writeFileSync(path.join(dir, 'page-plan.yaml'), dump({ routes: plan.routes.map((entry: Entry) => (entry.route === '/' ? { ...entry, tree_parent: '/services' } : entry)) }, YAML_OPTS));
    const result = run(CHECK, checkArgs('buffalo', dir));
    expect(result.status, result.stderr).toBe(1);
    expect(result.stderr).toContain('stamp-page-plan.ts');
  });

  test('a tree edited after the stamp is refused until the stamp reruns', () => {
    const { dir, stamp } = stampedCopy('buffalo', 'c2-tree-edit');
    expect(stamp.status, stamp.stderr).toBe(0);
    const ia = path.join(dir, 'ia.md');
    const tree = fs.readFileSync(ia, 'utf8');
    const edit = /(\| \/bed-bugs \| SERVICE \| SERVICE \| )"[^"]*"/;
    expect(edit.test(tree), 'the /bed-bugs tree row').toBe(true);
    fs.writeFileSync(ia, tree.replace(edit, '$1"bed bug treatment"'));
    expectRefused(dir, 'keyword edited in the tree');
    const restamp = run(STAMP, ['--ia', ia, '--plan', path.join(dir, 'page-plan.yaml'), '--phrases', phrasesOf('buffalo')]);
    expect(restamp.status, restamp.stderr).toBe(0);
    const result = run(CHECK, checkArgs('buffalo', dir));
    expect(result.status, result.stderr).toBe(0);
  });
});

describe('[pci-c3] later phases read the plan, not the tree rows (criterion 3)', () => {
  for (const name of CASES) {
    test(`${name}: map-unit-types maps the stamped plan, and scrambling the tree changes nothing`, () => {
      const { dir, stamp } = stampedCopy(name, 'c3-map');
      expect(stamp.status, stamp.stderr).toBe(0);
      const plan = path.join(dir, 'page-plan.yaml');
      const before = run(MAP, [plan, SCOPE[name]]);
      const entries = readYaml<Plan>(plan).routes;
      const pages = mapped(before);
      const unmapped = pages.filter((page: MappedPage) => page.unit_type === null);
      expect(before.status, before.stderr).toBe(unmapped.length === 0 ? 0 : 1);
      expect(before.stderr.trim().split('\n').filter((line: string) => line !== '').every((line: string) => line.startsWith('UNMAPPED_IA_PAGE ')), before.stderr).toBe(true);
      expect(pages.map((page: MappedPage) => page.route)).toEqual(entries.map((entry: Entry) => entry.route));
      for (const page of pages.filter((candidate: MappedPage) => candidate.unit_type === 'custom-page')) {
        expect(page.page_title, page.route).toBe(entries.find((entry: Entry) => entry.route === page.route)!.name!);
      }
      for (const page of pages.filter((candidate: MappedPage) => candidate.unit_type !== null)) {
        expect(page.has_child_pages, `${page.route} has_child_pages`).toBe(entries.some((entry: Entry) => entry.tree_parent === page.route));
      }
      const ia = path.join(dir, 'ia.md');
      fs.writeFileSync(ia, scramble(fs.readFileSync(ia, 'utf8')));
      const after = run(MAP, [plan, SCOPE[name]]);
      expect({ status: after.status, stdout: after.stdout, stderr: after.stderr }).toEqual({ status: before.status, stdout: before.stdout, stderr: before.stderr });
    });
  }

  test('national: plan-units writes the recorded route facts from the stamped scope, and scrambling the tree changes nothing', () => {
    const root = tempDir('c3-plan-units');
    const deliverables = path.join(root, 'deliverables');
    const evidence = path.join(deliverables, 'architecture', 'evidence', 'national');
    fs.cpSync(path.join(SPINE, 'evidence', 'national'), evidence, { recursive: true });
    const business = path.join(root, 'business');
    fs.cpSync(path.join(SPINE, 'national', 'business'), business, { recursive: true });
    const iaDir = path.join(deliverables, 'architecture', 'ia');
    fs.mkdirSync(iaDir, { recursive: true });
    const ia = path.join(iaDir, 'national.md');
    fs.copyFileSync(path.join(iaRun('national'), 'ia.md'), ia);
    const plan = path.join(iaDir, 'page-plan.yaml');
    fs.copyFileSync(scopeFile('national'), plan);
    const outputs = (): Record<string, string> => {
      const specs = path.join(root, 'specs');
      const result = run(PLAN_UNITS, ['--plan', plan, '--competition', path.join(SPINE, 'reads', 'national', 'run'), '--business', business, '--deliverables', deliverables, '--project', 'national', '--specs', specs]);
      expect(result.status, result.stderr).toBe(0);
      const units = path.join(evidence, 'units');
      return {
        stdout: result.stdout,
        'route-facts.yaml': fs.readFileSync(path.join(evidence, 'route-facts.yaml'), 'utf8'),
        ...Object.fromEntries(fs.readdirSync(units).sort().map((file: string) => [`units/${file}`, fs.readFileSync(path.join(units, file), 'utf8')])),
        'manifest.yaml': fs.readFileSync(path.join(specs, 'manifest.yaml'), 'utf8')
      };
    };
    const before = outputs();
    const recorded = path.join(SPINE, 'wireframes', 'national', 'run', 'deliverables', 'architecture', 'evidence', 'national', 'route-facts.yaml');
    expect(load(before['route-facts.yaml']!)).toEqual(readYaml<object>(recorded));
    fs.writeFileSync(ia, scramble(fs.readFileSync(ia, 'utf8')));
    expect(outputs()).toEqual(before);
  });

  test('no skill module outside arch-create-ia imports or re-implements the tree-row parser', () => {
    const files = (dir: string): string[] =>
      fs.readdirSync(dir, { withFileTypes: true }).flatMap((item: fs.Dirent) => (item.isDirectory() ? files(path.join(dir, item.name)) : item.name.endsWith('.ts') ? [path.join(dir, item.name)] : []));
    const outside = files(SKILLS).filter((file: string) => !file.startsWith(path.join(SKILLS, 'arch-create-ia') + path.sep));
    expect(outside.length).toBeGreaterThan(100);
    const hits = outside.filter((file: string) => /\bparseIaRows\b|arch-create-ia\/scripts\/ia-tree|Page Hierarchy/.test(fs.readFileSync(file, 'utf8')));
    expect(hits.map((file: string) => path.relative(ROOT, file))).toEqual([]);
  });

  test('the tests and the trace script that fed flat IAs hold no flat Page Inventory IA', () => {
    for (const rel of ['.claude/hooks/tests/map-unit-types.test.ts', '.claude/hooks/tests/keyword-duplicates.test.ts', '.claude/hooks/tests/url-rule.test.ts', '.claude/hooks/tests/keyword-intent.test.ts', '.claude/workflow/scripts/run-batch-lane-trace.ts']) {
      expect(fs.readFileSync(path.join(ROOT, rel), 'utf8'), rel).not.toContain('Page Inventory');
    }
  });

  test('the batch-lane trace seeds carry a tree and a stamped plan that map-unit-types maps to every trace unit', () => {
    const seeds = generateTraceSeeds('2026-11-19T00:00:00.000Z');
    const iaKey = Object.keys(seeds.files).find((key: string) => key.endsWith('/ia.md'))!;
    const planKey = Object.keys(seeds.files).find((key: string) => key.endsWith('/page-plan.yaml'));
    expect(planKey, 'the trace seeds a page-plan.yaml').toBeDefined();
    expect(seeds.files[iaKey]).toContain('## Page Hierarchy');
    const dir = tempDir('c3-trace');
    const ia = path.join(dir, 'ia.md');
    const plan = path.join(dir, 'page-plan.yaml');
    fs.writeFileSync(ia, seeds.files[iaKey]!);
    fs.writeFileSync(plan, seeds.files[planKey!]!);
    const restamped = path.join(dir, 'restamped.yaml');
    fs.writeFileSync(restamped, dump(unstamped(readYaml<Plan>(plan)), YAML_OPTS));
    const stamp = run(STAMP, ['--ia', ia, '--plan', restamped, '--phrases', phrasesOf('national')]);
    expect(stamp.status, stamp.stderr).toBe(0);
    expect(readYaml<Plan>(restamped), 'the seeded plan is the stamp output').toEqual(readYaml<Plan>(plan));
    const result = run(MAP, [plan, 'LOCAL']);
    expect(result.status, result.stderr).toBe(0);
    const pages = mapped(result);
    for (const unitId of seeds.unitIds) {
      expect(pages.find((page: MappedPage) => page.unit_id === unitId)?.unit_type, unitId).toBe('service-page');
    }
  });

  test('the batch-lane trace maps exactly the units its spec count requires', () => {
    const seeds = generateTraceSeeds('2026-11-19T00:00:00.000Z');
    const planKey = Object.keys(seeds.files).find((key: string) => key.endsWith('/page-plan.yaml'))!;
    const plan = path.join(tempDir('c3-trace-count'), 'page-plan.yaml');
    fs.writeFileSync(plan, seeds.files[planKey]!);
    const result = run(MAP, [plan, 'LOCAL']);
    expect(result.status, result.stderr).toBe(0);
    expect(mapped(result).map((page: MappedPage) => page.unit_id).sort()).toEqual([...seeds.unitIds].sort());
  });
});

describe('[pci-c4] the stamp reads only the tree under ## Page Hierarchy (criterion 4)', () => {
  const FRONT = '---\nskill: arch-create-ia\nproject: hand\n---\n\n# Hand IA\n\n';
  const TREE = ['🏠 Home | / | HOME | CUSTOM | "hand home"', '├── 📂 Services | /services | CUSTOM | CUSTOM | "hand services"', '│   └── 🔧 Drains | /drains | SERVICE | SERVICE | "drain cleaning"', '└── 📄 Contact | /contact | SECONDARY | SECONDARY | -'];
  const ROUTES = ['/', '/services', '/drains', '/contact'];
  const stampHand = (label: string, ia: string, routes: readonly string[] = ROUTES): { result: Run; plan: string } => {
    const dir = tempDir(`c4-${label}`);
    fs.writeFileSync(path.join(dir, 'ia.md'), ia);
    const plan = path.join(dir, 'page-plan.yaml');
    fs.writeFileSync(plan, dump({ routes: routes.map((route: string) => ({ route, page_role: 'utility' })) }, YAML_OPTS));
    return { result: run(STAMP, ['--ia', path.join(dir, 'ia.md'), '--plan', plan, '--phrases', phrasesOf('national')]), plan };
  };
  const tree = (rows: readonly string[]): string => `## Page Hierarchy\n\n\`\`\`\n${rows.join('\n')}\n\`\`\`\n`;
  const expectRefusal = (result: Run, label: string, ...parts: string[]): void => {
    expect(result.status, `${label}: ${result.stderr}`).toBe(1);
    expect(result.stderr, label).toContain('## Page Hierarchy');
    for (const part of parts) expect(result.stderr, label).toContain(part);
  };

  test('the hand tree stamps: roots carry no tree_parent and nested rows carry their tree parent', () => {
    const { result, plan } = stampHand('tree', `${FRONT}${tree(TREE)}`);
    expect(result.status, result.stderr).toBe(0);
    const entries = readYaml<Plan>(plan).routes;
    expect(entries.map((entry: Entry) => [entry.route, entry.tree_parent ?? null])).toEqual([['/', null], ['/services', '/'], ['/drains', '/services'], ['/contact', '/']]);
    expect(entries[2]).toMatchObject({ name: 'Drains', type: 'SERVICE', page_type: 'SERVICE', keyword: 'drain cleaning', page_role: 'utility' });
  });

  test('the flat ## Page Inventory form is refused, naming the tree form', () => {
    const flat = `${FRONT}## Page Inventory\n\n- Home | / | HOME | CUSTOM | "hand home"\n- Services | /services | CUSTOM | CUSTOM | "hand services"\n- Drains | /drains | SERVICE | SERVICE | "drain cleaning"\n- Contact | /contact | SECONDARY | SECONDARY | -\n`;
    expectRefusal(stampHand('flat', flat).result, 'flat inventory', 'Page Inventory');
  });

  test('a flat ## Page Inventory beside a tree is refused too', () => {
    expectRefusal(stampHand('both', `${FRONT}${tree(TREE)}\n## Page Inventory\n\n- Drains | /drains | SERVICE | SERVICE | "drain cleaning"\n`).result, 'tree and inventory', 'Page Inventory');
  });

  test('rows with no ## Page Hierarchy heading are refused, never read as root rows', () => {
    expectRefusal(stampHand('no-heading', `${FRONT}## Site Tree Diagram\n\n\`\`\`\n${TREE.join('\n')}\n\`\`\`\n`).result, 'no heading');
  });

  test('an empty prefix outside ## Page Hierarchy is no root row', () => {
    const ia = `${FRONT}${tree(TREE)}\n## Solution Map\n\nExtra | /extra | CUSTOM | CUSTOM | -\n`;
    const plain = stampHand('outside-ok', ia);
    expect(plain.result.status, plain.result.stderr).toBe(0);
    const planned = stampHand('outside-planned', ia, [...ROUTES, '/extra']);
    expect(planned.result.status, 'a plan entry for the row outside the tree is refused').toBe(1);
    expect(planned.result.stderr).toContain('/extra');
  });

  test('a row whose prefix carries no tree branch is refused, naming the row', () => {
    const rows = [TREE[0]!, TREE[1]!, '    Drains | /drains | SERVICE | SERVICE | "drain cleaning"', TREE[3]!];
    expectRefusal(stampHand('bad-prefix', `${FRONT}${tree(rows)}`).result, 'indent with no branch', '/drains');
  });

  test('a nested row with no row above it is refused', () => {
    const rows = ['├── 📂 Services | /services | CUSTOM | CUSTOM | "hand services"', '🏠 Home | / | HOME | CUSTOM | "hand home"', '│   └── 🔧 Drains | /drains | SERVICE | SERVICE | "drain cleaning"', '└── 📄 Contact | /contact | SECONDARY | SECONDARY | -'];
    expectRefusal(stampHand('orphan', `${FRONT}${tree(rows)}`).result, 'orphan', '/services');
  });
});
