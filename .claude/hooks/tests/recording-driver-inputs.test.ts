import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';
import { stage10Inputs, seedStage10Consumer, seedFamilyConsumer } from './fixtures/composition-spine/scripts/capture';
import * as yaml from 'js-yaml';
import { type Yaml } from '../../skills/admin-add-business-records/scripts/business-facts';
import { parseIaRows } from '../../skills/arch-create-ia/scripts/ia-tree';
import { stampPlan } from '../../skills/arch-create-ia/scripts/stamp-page-plan';
import { toYaml } from '../../skills/arch-research-keywords/scripts/keyword-research';
import { type MappedPage } from '../../skills/write-content/scripts/map-unit-types';
import { BUSINESS_REL, CONTENT_REL, INPUTS_REL, PREP_HANDOFF_CASES, PROJECT, REWRITE_ROUTES, WS_REL, prepHandoff, seedRewriteInputs } from './fixtures/client-voice-spine/scripts/capture-website';
import { localPrepHandoff, localRewritePrepHandoff } from './fixtures/client-voice-spine/scripts/capture-local';

const REC_REL = '.claude/hooks/tests/fixtures/composition-spine/recordings';
const FAMILY_REL = '.claude/hooks/tests/fixtures/composition-spine/family';
const LIVE_REL = '.claude/hooks/tests/fixtures/composition-spine/live';

const scratch: string = fs.mkdtempSync(path.join(os.tmpdir(), 'recording-driver-inputs-'));
afterAll((): void => {
  fs.rmSync(scratch, { recursive: true, force: true });
});

function writeFile(abs: string, content: string): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
}

function listFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFiles(p));
    else if (entry.isFile()) out.push(p);
  }
  return out;
}

// Scratch stand-in for the committed tree the helper reads: the committed
// typed composition and derived stage-10 page-data inputs, plus the family
// assembly files staged on top.
function fakeRoot(name: string): string {
  const root: string = path.join(scratch, name);
  writeFile(path.join(root, REC_REL, 'stage-10', 'inputs', 'composition.json'), '{"template":"service"}\n');
  writeFile(path.join(root, REC_REL, 'stage-10', 'inputs', 'page-data', 'services', 'plumbing.json'), '{"page":"plumbing"}\n');
  writeFile(path.join(root, REC_REL, 'stage-10', 'inputs', 'page-data', 'services', 'drain-cleaning.json'), '{"page":"drain"}\n');
  writeFile(path.join(root, FAMILY_REL, 'assembly', 'manifest.yaml'), 'units: []\n');
  writeFile(path.join(root, FAMILY_REL, 'assembly', '_batch-assignments.yaml'), 'batches: []\n');
  writeFile(path.join(root, FAMILY_REL, 'assembly', 'unit-specs', 'service-template.yaml'), 'unit_id: service-template\n');
  writeFile(path.join(root, FAMILY_REL, 'component-library', '_component-map.json'), '{}\n');
  writeFile(path.join(root, FAMILY_REL, 'content', 'manifest.yaml'), 'writer: []\n');
  writeFile(path.join(root, FAMILY_REL, 'design-system', 'tokens.yaml'), 'tokens: {}\n');
  writeFile(path.join(root, FAMILY_REL, 'ia', 'architecture.md'), '# IA\n');
  return root;
}

test('stage10Inputs resolves every staged input under the worktree recordings dir and keeps committed page-data', (): void => {
  const root: string = fakeRoot('staging');
  const before: Set<string> = new Set(listFiles(root));
  stage10Inputs(root);
  const inputs: string = path.join(root, REC_REL, 'stage-10', 'inputs');
  const created: string[] = listFiles(root).filter((f) => !before.has(f));
  expect(created.length).toBeGreaterThan(0);
  for (const file of created) {
    expect(file.startsWith(inputs + path.sep), file).toBe(true);
  }
  // The committed composition and derived page-data inputs are preserved
  // files, never written by staging.
  expect(created).not.toContain(path.join(inputs, 'page-data', 'services', 'plumbing.json'));
  expect(created).not.toContain(path.join(inputs, 'composition.json'));
  expect(fs.readFileSync(path.join(inputs, 'composition.json'), 'utf8')).toBe('{"template":"service"}\n');
  expect(fs.readFileSync(path.join(inputs, 'page-data', 'services', 'plumbing.json'), 'utf8')).toBe('{"page":"plumbing"}\n');
  expect(fs.readFileSync(path.join(inputs, 'page-data', 'services', 'drain-cleaning.json'), 'utf8')).toBe('{"page":"drain"}\n');
  expect(fs.readFileSync(path.join(inputs, 'manifest.yaml'), 'utf8')).toBe('units: []\n');
  expect(fs.readFileSync(path.join(inputs, '_batch-assignments.yaml'), 'utf8')).toBe('batches: []\n');
  expect(fs.readFileSync(path.join(inputs, 'service-template.spec.yaml'), 'utf8')).toBe('unit_id: service-template\n');
});

test('seedStage10Consumer copies the staged inputs to consumer REC_REL/stage-10/inputs', (): void => {
  const root: string = fakeRoot('seeded');
  const consumer: string = path.join(scratch, 'seeded-consumer');
  stage10Inputs(root);
  seedStage10Consumer(root, consumer);
  const target: string = path.join(consumer, REC_REL, 'stage-10', 'inputs');
  expect(fs.existsSync(target)).toBe(true);
  expect(fs.readFileSync(path.join(target, 'composition.json'), 'utf8')).toBe('{"template":"service"}\n');
  expect(fs.readFileSync(path.join(target, 'page-data', 'services', 'plumbing.json'), 'utf8')).toBe('{"page":"plumbing"}\n');
  expect(fs.readFileSync(path.join(target, 'page-data', 'services', 'drain-cleaning.json'), 'utf8')).toBe('{"page":"drain"}\n');
  expect(fs.readFileSync(path.join(target, 'manifest.yaml'), 'utf8')).toBe('units: []\n');
  expect(fs.readFileSync(path.join(target, '_batch-assignments.yaml'), 'utf8')).toBe('batches: []\n');
  expect(fs.readFileSync(path.join(target, 'service-template.spec.yaml'), 'utf8')).toBe('unit_id: service-template\n');
});

// The consumer's fixture tree is excluded at build time; the stages' handoff
// inputs land under the same consumer-relative paths as before, copied from
// the driver checkout after the build.
test('seedFamilyConsumer lands the family tree under the consumer fixture path', (): void => {
  const root: string = fakeRoot('family-seed');
  const consumer: string = path.join(scratch, 'family-consumer');
  seedFamilyConsumer(root, consumer);
  for (const rel of [
    'assembly/manifest.yaml',
    'assembly/_batch-assignments.yaml',
    'assembly/unit-specs/service-template.yaml',
    'component-library/_component-map.json',
    'content/manifest.yaml',
    'design-system/tokens.yaml',
    'ia/architecture.md',
  ]) {
    expect(fs.existsSync(path.join(consumer, FAMILY_REL, rel)), 'missing staged family input: ' + rel).toBe(true);
  }
  expect(fs.readFileSync(path.join(consumer, FAMILY_REL, 'assembly', 'manifest.yaml'), 'utf8')).toBe('units: []\n');
});

test('composition capture inputs supply stamped plans for the live and family seeds', (): void => {
  const root: string = path.resolve(import.meta.dir, '../../..');
  const consumer: string = path.join(scratch, 'composition-plans-consumer');
  seedFamilyConsumer(root, consumer);
  const mapper: string = path.join(root, '.claude/skills/write-content/scripts/map-unit-types.ts');
  const plans: string[] = [
    path.join(root, LIVE_REL, 'page-plan.yaml'),
    path.join(consumer, FAMILY_REL, 'ia', 'page-plan.yaml'),
  ];
  const results = plans.map((plan: string) => Bun.spawnSync(['bun', mapper, plan, 'LOCAL']));
  expect(results.map((result) => result.exitCode), results.map((result) => result.stderr.toString()).join('')).toEqual([0, 0]);
});

test('website rewrite seeds the voc research, makes the spec directory and clears the saved-source overlay', (): void => {
  const consumer: string = path.join(scratch, 'website-rewrite');
  fs.mkdirSync(path.join(consumer, INPUTS_REL, 'rewrite', 'saved-source', 'services'), { recursive: true });
  fs.writeFileSync(path.join(consumer, INPUTS_REL, 'rewrite', 'saved-source', 'services', 'stale.md'), 'stale\n');
  seedRewriteInputs(consumer);
  expect(fs.existsSync(path.join(consumer, BUSINESS_REL, 'voc', 'research.md'))).toBe(true);
  expect(fs.readdirSync(path.join(consumer, WS_REL, 'context', 'writing', PROJECT, 'unit-specs'))).toEqual([]);
  expect(fs.existsSync(path.join(consumer, INPUTS_REL, 'rewrite', 'saved-source'))).toBe(false);
});

// capture-inputs-stamped criteria 1-5: the scripted prep steps (Step 4 map-unit-types.ts, Step 5c
// carry-wireframe-briefs.ts) accept the inputs every capture-website.ts prep case sends, offline.
test('website capture inputs pass the scripted prep steps for every capture-website prep case', (): void => {
  const root: string = path.resolve(import.meta.dir, '../../..');
  const spine: string = path.join(root, '.claude/hooks/tests/fixtures/client-voice-spine/website');
  const inputsDir: string = path.join(spine, 'inputs');
  const mapper: string = path.join(root, '.claude/skills/write-content/scripts/map-unit-types.ts');
  const carrier: string = path.join(root, '.claude/skills/write-content/scripts/carry-wireframe-briefs.ts');
  const recordedSpecs: string = path.join(spine, 'happy/artifacts/workspaces/website/context/writing/hollow-brook/unit-specs');
  const consumerInputs: string = '/' + INPUTS_REL;
  const local = (consumerPath: string): string => {
    expect(consumerPath.startsWith(consumerInputs + '/'), consumerPath).toBe(true);
    return inputsDir + consumerPath.slice(consumerInputs.length);
  };
  const specFiles = (dir: string): string[] =>
    fs.readdirSync(dir).filter((name: string) => name.endsWith('.yaml') && !name.startsWith('_') && name !== 'internal-links.yaml').sort();
  type Paths = { ia: string; plan: string; wireframes: string; meta: string };
  type Run = { label: string; code: number | null; stderr: string };
  const carry = (paths: Paths, specs: string, units: readonly string[]): Run => {
    const result = Bun.spawnSync(['bun', carrier, '--wireframes', paths.wireframes, '--meta-mapping', paths.meta, '--page-plan', paths.plan, '--specs', specs, ...units]);
    return { label: 'carry ' + specs, code: result.exitCode, stderr: result.stderr.toString() };
  };

  const cases = PREP_HANDOFF_CASES.map((caseName) => {
    const inputs = (prepHandoff(caseName) as { inputs: Record<string, string> }).inputs;
    const paths: Paths = { ia: local(inputs.ia_path), plan: local(inputs.page_plan_path), wireframes: local(inputs.wireframes_path), meta: local(inputs.meta_mapping_path) };
    const mapped = Bun.spawnSync(['bun', mapper, paths.plan, 'LOCAL']);
    const runs: Run[] = [{ label: caseName + ' map-unit-types', code: mapped.exitCode, stderr: mapped.stderr.toString() }];
    const pages: MappedPage[] = mapped.exitCode === 0 ? (yaml.load(mapped.stdout.toString()) as { pages: MappedPage[] }).pages : [];
    const writeSpecs = (dir: string): string => {
      for (const page of pages) {
        writeFile(path.join(dir, page.unit_id + '.yaml'), yaml.dump({ unit_id: page.unit_id, unit_type: page.unit_type, output_relpath: page.output_relpath, route: page.route, inputs: { seo: {}, internal_links: [] } }));
      }
      return dir;
    };
    const createSpecs: string = path.join(scratch, 'prep-' + caseName, 'create');
    if (mapped.exitCode === 0) runs.push({ ...carry(paths, writeSpecs(createSpecs), []), label: caseName + ' carry create' });
    if (mapped.exitCode === 0 && caseName === 'rewrite') {
      const selected: string[] = REWRITE_ROUTES.map((route: string): string => {
        const page = pages.find((entry: MappedPage) => entry.route === route);
        expect(page, 'REWRITE_ROUTES route ' + route + ' is not in ' + paths.plan).toBeDefined();
        return page!.unit_id;
      });
      runs.push({ ...carry(paths, writeSpecs(path.join(scratch, 'prep-' + caseName, 'rewrite')), selected), label: caseName + ' carry rewrite ' + selected.join(',') });
    }
    return { caseName, paths, pages, createSpecs, runs };
  });

  // Criterion 1: every scripted step of every case exits 0.
  const runs: Run[] = cases.flatMap((entry) => entry.runs);
  expect(runs.map((run: Run) => run.label + ' ' + run.code), runs.map((run: Run) => run.stderr).join('')).toEqual(
    runs.map((run: Run) => run.label + ' 0'),
  );
  expect(cases.map((entry) => entry.caseName)).toContain('rewrite');

  // Criterion 2: the rewrite plan's pages are the recorded writer manifest's rows.
  const rewrite = cases.find((entry) => entry.caseName === 'rewrite')!;
  const writerManifest = yaml.load(fs.readFileSync(path.join(spine, 'rewrite/artifacts/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml'), 'utf8')) as { units: { path: string }[] };
  expect(rewrite.pages.map((page: MappedPage) => page.output_relpath).sort()).toEqual(writerManifest.units.map((unit) => unit.path).sort());

  // Criterion 3: each committed plan is what stampPlan writes from its IA tree.
  for (const { paths, pages } of new Map(cases.map((entry) => [entry.paths.plan, entry])).values()) {
    const ia: string = fs.readFileSync(paths.ia, 'utf8');
    const committed: string = fs.readFileSync(paths.plan, 'utf8');
    expect(toYaml(stampPlan(ia, yaml.load(committed) as Yaml)), paths.plan).toBe(committed);
    expect(pages.map((page: MappedPage) => page.route), paths.plan).toEqual(parseIaRows(ia).map((row) => row.route));
  }

  // Criterion 4: the shared inputs reproduce the recorded happy specs.
  const happy = cases.find((entry) => entry.caseName === 'happy')!;
  for (const name of specFiles(recordedSpecs)) {
    const spec = yaml.load(fs.readFileSync(path.join(recordedSpecs, name), 'utf8')) as { unit_id: string; unit_type: string; output_relpath: string; inputs: { page_title?: string; has_child_pages?: boolean } };
    const page = happy.pages.find((entry: MappedPage) => entry.unit_id === spec.unit_id);
    expect(page, 'no mapped page for recorded spec ' + name).toBeDefined();
    expect([page!.unit_id, page!.unit_type, page!.output_relpath]).toEqual([spec.unit_id, spec.unit_type, spec.output_relpath]);
    for (const key of ['page_title', 'has_child_pages'] as const) {
      const recorded: string | boolean | undefined = spec.inputs[key];
      if (recorded !== undefined) expect([name, key, page![key]]).toEqual([name, key, recorded]);
    }
  }
  const happyCopy: string = path.join(scratch, 'prep-happy-recorded');
  fs.cpSync(recordedSpecs, happyCopy, { recursive: true });
  const recarry: Run = carry(happy.paths, happyCopy, []);
  expect(recarry.code, recarry.stderr).toBe(0);
  for (const name of fs.readdirSync(recordedSpecs)) {
    expect(fs.readFileSync(path.join(happyCopy, name), 'utf8'), name).toBe(fs.readFileSync(path.join(recordedSpecs, name), 'utf8'));
  }

  // Criterion 5: each rewrite service page's service-intro brief cites its own service record.
  const services: MappedPage[] = rewrite.pages.filter((page: MappedPage) => page.unit_type === 'service-page');
  expect(services.length).toBe(3);
  for (const page of services) {
    const carried = yaml.load(fs.readFileSync(path.join(rewrite.createSpecs, page.unit_id + '.yaml'), 'utf8')) as {
      sections: { 'service-intro': { brief: { required_topics: { source: { ref: string } }[] } } };
    };
    const refs: string[] = carried.sections['service-intro'].brief.required_topics.map((topic) => topic.source.ref);
    expect(refs.length, page.unit_id).toBeGreaterThan(0);
    expect([...new Set(refs)], page.unit_id).toEqual(['services/' + page.unit_id + '.md']);
  }
});

test('prep declares just the linked product records for buying guides and comparisons', (): void => {
  const repo: string = path.resolve(import.meta.dir, '../../..');
  const fixture: string = path.join(repo, '.claude/hooks/tests/fixtures/client-voice-spine/ecommerce');
  const root: string = path.join(scratch, 'shopping-records');
  const wireframes: string = path.join(root, 'wireframes');
  fs.cpSync(path.join(fixture, 'inputs/wireframes'), wireframes, { recursive: true });
  fs.cpSync(path.join(fixture, 'good/artifacts/business'), path.join(root, BUSINESS_REL), { recursive: true });
  const originalPlan = yaml.load(fs.readFileSync(path.join(fixture, 'inputs/page-plan.yaml'), 'utf8')) as { routes: { route: string; name: string; type: string }[] };
  const guide = { route: '/guides/camp-cooking/', name: 'Camp Cooking Guide', type: 'BUYING-GUIDE' };
  const comparison = { route: '/compare/camp-cooking/', name: 'Camp Cooking Comparison', type: 'COMPARISON' };
  const plan: string = path.join(root, 'page-plan.yaml');
  writeFile(plan, yaml.dump({ routes: [...originalPlan.routes, ...[guide, comparison].map((row) => ({ ...row, page_type: row.type, keyword: row.name }))] }));
  const meta: string = path.join(root, 'meta-mapping.md');
  const originalMeta: string = fs.readFileSync(path.join(fixture, 'inputs/meta-mapping.md'), 'utf8');
  writeFile(meta, originalMeta + [guide, comparison].map((row) => `| ${row.route} | ${row.name} | Camp cooking | ${row.name} | camp cooking | camp gear |\n`).join(''));
  for (const rel of ['wireframes/briefs/product.yaml', '_section-source-map/product.yaml']) {
    const file: string = path.join(wireframes, rel);
    const input = yaml.load(fs.readFileSync(file, 'utf8')) as { routes: string[] };
    writeFile(file, yaml.dump({ ...input, routes: [...input.routes, guide.route, comparison.route] }));
  }
  const core: string = '/' + BUSINESS_REL + '/business/info.md';
  const product = (id: string): string => '/' + BUSINESS_REL + '/products/sample-products/' + id + '.md';
  const specs: string = path.join(root, 'specs');
  const cases = [
    { id: 'guide', route: guide.route, unit_type: 'buying-guide', links: ['/products/pantry-pack/', '/products/cooler-tote/', '/products/camp-kit/'], records: [product('pantry-pack'), product('cooler-tote'), product('camp-kit')] },
    { id: 'comparison', route: comparison.route, unit_type: 'comparison-page', links: ['/products/cooler-tote', '/products/pantry-pack/', '/products/cooler-tote/', '/categories/camp-kitchen/'], records: [product('cooler-tote'), product('pantry-pack')] },
  ];
  for (const row of cases) {
    writeFile(path.join(specs, row.id + '.yaml'), yaml.dump({
      unit_id: row.id,
      route: row.route,
      unit_type: row.unit_type,
      inputs: { record_paths: [core], internal_links: row.links.map((to_route) => ({ to_route, anchor_text: 'Product' })) },
    }));
  }
  const env: NodeJS.ProcessEnv = { ...process.env, CLAUDE_PROJECT_DIR: root, TAMDOMA_TEST_SPEC_ROOT: path.join(root, '.spec') };
  const carrier: string = path.join(repo, '.claude/skills/write-content/scripts/carry-wireframe-briefs.ts');
  const carry = Bun.spawnSync(['bun', carrier, '--wireframes', wireframes, '--meta-mapping', meta, '--page-plan', plan, '--specs', specs], { cwd: root, env });
  expect(carry.exitCode, carry.stderr.toString()).toBe(0);
  for (const row of cases) {
    const spec = yaml.load(fs.readFileSync(path.join(specs, row.id + '.yaml'), 'utf8')) as { inputs: { record_paths: string[] } };
    expect(spec.inputs.record_paths, row.unit_type).toEqual([core, ...row.records]);
  }
});

// local-capture-inputs-stamped criteria 1-2: the scripted prep steps accept the inputs capture-local.ts --case local
// sends to S4 (prep create) and S7 (prep rewrite of sports-injury), offline.
test('local capture inputs pass the scripted prep steps for the S4 create and S7 rewrite handoffs', (): void => {
  const root: string = path.resolve(import.meta.dir, '../../..');
  const spine: string = path.join(root, '.claude/hooks/tests/fixtures/client-voice-spine');
  const mapper: string = path.join(root, '.claude/skills/write-content/scripts/map-unit-types.ts');
  const carrier: string = path.join(root, '.claude/skills/write-content/scripts/carry-wireframe-briefs.ts');
  // capture-local.ts seed() copies website/inputs to INPUTS_REL and local/inputs to .temp/local-inputs in the consumer.
  const mounts: [string, string][] = [
    ['/' + INPUTS_REL + '/', path.join(spine, 'website/inputs') + '/'],
    ['/.temp/local-inputs/', path.join(spine, 'local/inputs') + '/'],
  ];
  const local = (consumerPath: string): string => {
    const mount = mounts.find(([consumer]) => consumerPath.startsWith(consumer));
    expect(mount, consumerPath).toBeDefined();
    return mount![1] + consumerPath.slice(mount![0].length);
  };
  type Paths = { plan: string; wireframes: string; meta: string };
  type Run = { label: string; code: number | null; stderr: string };
  const pathsOf = (handoff: object): Paths => {
    const inputs = (handoff as { inputs: Record<string, string> }).inputs;
    return { plan: local(inputs.page_plan_path), wireframes: local(inputs.wireframes_path), meta: local(inputs.meta_mapping_path) };
  };
  const create: Paths = pathsOf(localPrepHandoff());
  expect(create.wireframes).toBe(path.join(spine, 'local/inputs/wireframes'));

  const mapped = Bun.spawnSync(['bun', mapper, create.plan, 'LOCAL']);
  expect(mapped.exitCode, mapped.stderr.toString()).toBe(0);
  const pages: MappedPage[] = (yaml.load(mapped.stdout.toString()) as { pages: MappedPage[] }).pages;
  const writeSpecs = (dir: string): string => {
    for (const page of pages) {
      writeFile(path.join(dir, page.unit_id + '.yaml'), yaml.dump({ unit_id: page.unit_id, unit_type: page.unit_type, output_relpath: page.output_relpath, route: page.route, inputs: { seo: {}, internal_links: [] } }));
    }
    return dir;
  };
  const carry = (label: string, paths: Paths, specs: string, units: readonly string[]): Run => {
    const result = Bun.spawnSync(['bun', carrier, '--wireframes', paths.wireframes, '--meta-mapping', paths.meta, '--page-plan', paths.plan, '--specs', specs, ...units]);
    return { label, code: result.exitCode, stderr: result.stderr.toString() };
  };

  // S7 selects the S4 spec named sports-injury or ending in -sports-injury, as capture-local.ts prepRewrite does.
  const selected: string[] = pages.map((page: MappedPage) => page.unit_id).filter((id: string) => id === 'sports-injury' || id.endsWith('-sports-injury'));
  expect(selected.length, JSON.stringify(pages.map((page: MappedPage) => page.unit_id))).toBe(1);
  const rewriteHandoff = localRewritePrepHandoff(selected) as { inputs: { rewrite_unit_ids: string[] } };
  const rewrite: Paths = pathsOf(rewriteHandoff);
  const rewriteIds: string[] = rewriteHandoff.inputs.rewrite_unit_ids;
  expect(rewriteIds).toEqual(selected);
  const mappedRewrite = Bun.spawnSync(['bun', mapper, rewrite.plan, 'LOCAL']);

  // Criterion 1: Step 4 and Step 5c exit 0 for the S4 create handoff and the S7 rewrite handoff.
  const createSpecs: string = writeSpecs(path.join(scratch, 'prep-local', 'create'));
  const runs: Run[] = [
    { label: 'local map-unit-types rewrite', code: mappedRewrite.exitCode, stderr: mappedRewrite.stderr.toString() },
    carry('local carry create', create, createSpecs, []),
    carry('local carry rewrite ' + rewriteIds.join(','), rewrite, writeSpecs(path.join(scratch, 'prep-local', 'rewrite')), rewriteIds),
  ];
  expect(runs.map((run: Run) => run.label + ' ' + run.code), runs.map((run: Run) => run.stderr).join('')).toEqual(runs.map((run: Run) => run.label + ' 0'));
  expect(mappedRewrite.stdout.toString(), rewrite.plan).toBe(mapped.stdout.toString());

  // Criterion 2: per page, each service page carries local-context and the location page carries areas-served, each with a brief.
  type Carried = { sections: Record<string, { brief?: { resolution_brief?: string } }> };
  const carried = (page: MappedPage): Carried => yaml.load(fs.readFileSync(path.join(createSpecs, page.unit_id + '.yaml'), 'utf8')) as Carried;
  const services: MappedPage[] = pages.filter((page: MappedPage) => page.unit_type === 'service-page');
  const locations: MappedPage[] = pages.filter((page: MappedPage) => page.unit_type === 'location-page');
  expect([services.length, locations.length]).toEqual([3, 1]);
  const wanted: [MappedPage, string][] = [...services.map((page): [MappedPage, string] => [page, 'local-context']), ...locations.map((page): [MappedPage, string] => [page, 'areas-served'])];
  expect(wanted.map(([page, section]) => page.unit_id + ' ' + section + ' ' + ((carried(page).sections[section]?.brief?.resolution_brief ?? '').trim() !== ''))).toEqual(
    wanted.map(([page, section]) => page.unit_id + ' ' + section + ' true'),
  );
});
