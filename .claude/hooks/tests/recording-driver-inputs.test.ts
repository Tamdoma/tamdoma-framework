import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';
import { stage10Inputs, seedStage10Consumer, seedFamilyConsumer, seedStage6Consumer } from './fixtures/composition-spine/scripts/capture';
import * as yaml from 'js-yaml';
import { type Yaml } from '../../skills/admin-add-business-records/scripts/business-facts';
import { parseIaRows } from '../../skills/arch-create-ia/scripts/ia-tree';
import { stampPlan } from '../../skills/arch-create-ia/scripts/stamp-page-plan';
import { toYaml } from '../../skills/arch-research-keywords/scripts/keyword-research';
import { type MappedPage } from '../../skills/write-content/scripts/map-unit-types';
import { CONTENT_REL, INPUTS_REL, PREP_HANDOFF_CASES, PROJECT, REWRITE_ROUTES, WS_REL, prepHandoff, seedRewriteInputs } from './fixtures/client-voice-spine/scripts/capture-website';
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

// Scratch stand-in for the committed tree the helper reads: the recorded
// stage-2/stage-6 outputs plus the family assembly files.
function fakeRoot(name: string): string {
  const root: string = path.join(scratch, name);
  writeFile(path.join(root, REC_REL, 'stage-2', 'output', 'templates', 'service.json'), '{"template":"service"}\n');
  writeFile(path.join(root, REC_REL, 'stage-6', 'output', 'page-data', 'services', 'plumbing.json'), '{"page":"plumbing"}\n');
  writeFile(path.join(root, REC_REL, 'stage-6', 'output', 'page-data', 'services', 'drain-cleaning.json'), '{"page":"drain"}\n');
  writeFile(path.join(root, FAMILY_REL, 'assembly', 'manifest.yaml'), 'units: []\n');
  writeFile(path.join(root, FAMILY_REL, 'assembly', '_batch-assignments.yaml'), 'batches: []\n');
  writeFile(path.join(root, FAMILY_REL, 'assembly', 'unit-specs', 'service-template.yaml'), 'unit_id: service-template\n');
  writeFile(path.join(root, FAMILY_REL, 'component-library', '_component-map.json'), '{}\n');
  writeFile(path.join(root, FAMILY_REL, 'content', 'manifest.yaml'), 'writer: []\n');
  writeFile(path.join(root, FAMILY_REL, 'design-system', 'tokens.yaml'), 'tokens: {}\n');
  writeFile(path.join(root, FAMILY_REL, 'ia', 'architecture.md'), '# IA\n');
  return root;
}

test('stage10Inputs resolves every staged input under the worktree recordings dir', (): void => {
  const root: string = fakeRoot('staging');
  const before: Set<string> = new Set(listFiles(root));
  stage10Inputs(root);
  const inputs: string = path.join(root, REC_REL, 'stage-10', 'inputs');
  const created: string[] = listFiles(root).filter((f) => !before.has(f));
  expect(created.length).toBeGreaterThan(0);
  for (const file of created) {
    expect(file.startsWith(inputs + path.sep), file).toBe(true);
  }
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

test('seedStage6Consumer lands the stage-2 composition beside the family tree', (): void => {
  const root: string = fakeRoot('stage6-seed');
  const consumer: string = path.join(scratch, 'stage6-consumer');
  seedStage6Consumer(root, consumer);
  expect(fs.existsSync(path.join(consumer, FAMILY_REL, 'ia', 'architecture.md'))).toBe(true);
  expect(fs.readFileSync(
    path.join(consumer, REC_REL, 'stage-2', 'output', 'templates', 'service.json'), 'utf8',
  )).toBe('{"template":"service"}\n');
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

test('website rewrite seeds the extraction manifest beside its assignments with the project output directory', (): void => {
  const consumer: string = path.join(scratch, 'website-rewrite');
  fs.mkdirSync(path.join(consumer, INPUTS_REL, 'rewrite', 'saved-source'), { recursive: true });
  seedRewriteInputs(consumer);
  const context: string = path.join(consumer, WS_REL, 'context', 'development', PROJECT);
  const project: string = 'website/' + PROJECT + '-site';
  const manifest = yaml.load(fs.readFileSync(path.join(context, 'manifest.yaml'), 'utf8')) as { output_dir: string };
  expect(manifest.output_dir).toBe('/' + project);
  expect(fs.existsSync(path.join(context, '_content-batch-assignments.yaml'))).toBe(true);
  expect(fs.existsSync(path.join(consumer, project, 'manifest.yaml'))).toBe(false);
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

  // Criterion 2: the rewrite plan's pages are the extraction manifest's writer pages.
  const rewrite = cases.find((entry) => entry.caseName === 'rewrite')!;
  const extraction = yaml.load(fs.readFileSync(path.join(inputsDir, 'rewrite/extraction/manifest.yaml'), 'utf8')) as { units: { spec_path: string }[] };
  expect(rewrite.pages.map((page: MappedPage) => '/' + CONTENT_REL + '/' + page.output_relpath).sort()).toEqual(extraction.units.map((unit) => unit.spec_path).sort());

  // Criterion 3: each committed plan is what stampPlan writes from its IA tree.
  for (const { paths, pages } of new Map(cases.map((entry) => [entry.paths.plan, entry])).values()) {
    const ia: string = fs.readFileSync(paths.ia, 'utf8');
    const committed: string = fs.readFileSync(paths.plan, 'utf8');
    expect(toYaml(stampPlan(ia, yaml.load(committed) as Yaml, [])), paths.plan).toBe(committed);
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
