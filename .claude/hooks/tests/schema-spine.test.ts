/**
 * schema-spine test (schema-machine-plan brief-6)
 *
 * End-to-end spine replay for the schema chain: recorded real producer
 * artifacts -> shared reader -> injector + batch-lane create -> recorded real
 * dev-assemble-batch output -> real astro build -> published build record ->
 * the configured schema-conformance gate (script + args resolved from
 * dev-build-astro/verification-gates.json as post-build-gate runs it) ->
 * repair dispatch. Plus the plan D12 negative matrix.
 *
 * - stages 1-3 replay committed 'claude -p' recordings of real
 *   test-audit-technical-seo planning runs (local is the spine plan; national
 *   and ecommerce replay through the reader only, per plan D10)
 * - stage 7 replays the committed 'claude -p' recording of a real
 *   dev-assemble-batch run over one custom-plus-family batch; the recorded
 *   pages import the site schema-facts.json and feed the fixture Astro project
 * - stages 4-6 and 8-10 run real code: parseSchemaPlan, inject-schema-facts.ts,
 *   batch-lane.ts create/repair, bunx astro build, pattern-build-origin.cjs
 *   (byte-identical kit copy inside fixture-site), verify-schema-conformance.js
 * - pure replay: no network, no claude spawn, writes only under a per-run
 *   scratch repo (os.tmpdir), removed at exit
 *   scratch (repo-relative path contract for batch-lane/verifier inputs)
 */

import * as fs from 'fs';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { test, expect, describe, afterAll } from 'bun:test';
import * as yaml from 'js-yaml';
import { checkChildTier, type TranscriptEntry } from '../../workflow/scripts/lib/session-trace';
import { createScratchRepo } from './harness/scratch-repo';
import schemaPlan from '../../skills/_shared/libraries/schema-plan/index.js';

interface TemplateGraph {
  graph: Record<string, unknown>[];
  ids: Record<string, string>;
  required_entities: string[];
  required_properties: Record<string, string[]>;
  required_relationships: { from: string; via: string; to: string }[];
}
interface Plan {
  plan_format: string;
  scope: string;
  producer_revision: string;
  tokens: string[];
  templates: Record<string, TemplateGraph>;
  routes: Record<string, { template: string; tokens: Record<string, string> }>;
}
interface SchemaFacts {
  route: string;
  template: string;
  graph: Record<string, unknown>[];
  token_values: Record<string, string>;
  required_relationships: { from: string; via: string; to: string }[];
}

const { parseSchemaPlan, TOKEN_PATTERN } = schemaPlan as {
  TOKEN_PATTERN: RegExp;
  parseSchemaPlan: (markdown: string) => { plan: Plan } | { error: { code: string; message: string } };
};

const ROOT = path.resolve(import.meta.dir, '..', '..');
const FIXTURES = path.join(ROOT, 'hooks', 'tests', 'fixtures', 'schema-spine');
const REC = path.join(FIXTURES, 'recordings');
const SITE = path.join(FIXTURES, 'fixture-site');
const GIT_ROOT = path.resolve(ROOT, '..');
const scratchRepo = createScratchRepo('schema-spine-');
const SCRATCH = scratchRepo.root;
const INJECTOR = path.join(ROOT, 'skills', '_shared', 'scripts', 'inject-schema-facts.ts');
const BATCH_LANE = path.join(ROOT, 'skills', '_shared', 'scripts', 'batch-lane.ts');
const GATE_REPAIRS = path.join(ROOT, 'skills', '_shared', 'scripts', 'gate-repairs.ts');
const GATES_JSON = path.join(ROOT, 'skills', 'dev-build-astro', 'verification-gates.json');
const LOG_DIR = '/.spec/development/logs/dev-assemble-batch';

const PRODUCER_STAGES = ['producer-local', 'producer-national', 'producer-ecommerce'] as const;
const PLAN_MD = path.join(REC, 'producer-local', 'output', 'schema-recommendations.md');

interface SessionJson {
  argv: string[];
  cwd: string;
  session_id: string;
  dispatches: {
    session_id: string;
    skill: string;
    handoff_path: string;
    tool_use_id: string;
    agent_id: string;
    child_transcript_path: string;
    dispatched_at: string;
    stopped_at: string;
  }[];
}

const readJson = (abs: string): any => JSON.parse(fs.readFileSync(abs, 'utf8'));

const loadSession = (recDir: string): SessionJson => readJson(path.join(recDir, 'session.json')) as SessionJson;

const transcriptEntries = (recDir: string): TranscriptEntry[] =>
  fs.readFileSync(path.join(recDir, 'transcript-child.jsonl'), 'utf8')
    .split('\n')
    .filter((l) => l.trim() !== '')
    .map((l) => JSON.parse(l) as TranscriptEntry);

// recordedPin: the skill pin each recording was captured at; a later pin change does not re-record it.
const RECORDED_PINS = {
  'test-audit-technical-seo': { model: 'claude-opus-5-5', effort: 'high' },
  'dev-assemble-batch': { model: 'claude-opus-5-5', effort: 'medium' },
} as const;

const run = (cmd: string[], cwd: string): { status: number; stdout: string; stderr: string } => {
  const r = spawnSync(cmd[0], cmd.slice(1), { cwd, encoding: 'utf8' });
  return { status: r.status ?? -1, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
};

// batch-lane/gate-repairs spawn with cwd SCRATCH and resolve '/...' against
// that git root: scratch files anchor at SCRATCH, checkout files at GIT_ROOT
// (reached through the scratch .claude symlink or realpath).
const repoRel = (abs: string): string =>
  '/' + path.relative(abs.startsWith(SCRATCH + path.sep) ? SCRATCH : GIT_ROOT, abs);

function copyDir(src: string, dest: string): void {
  fs.mkdirSync(dest, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name);
    const d = path.join(dest, e.name);
    if (e.isDirectory()) copyDir(s, d);
    else if (e.isFile()) fs.copyFileSync(s, d);
  }
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  v !== null && typeof v === 'object' && !Array.isArray(v);

function collectObjects(value: unknown, out: Record<string, unknown>[]): Record<string, unknown>[] {
  if (Array.isArray(value)) { for (const v of value) collectObjects(v, out); return out; }
  if (isRecord(value)) {
    out.push(value);
    for (const v of Object.values(value)) collectObjects(v, out);
  }
  return out;
}

// '@id' pattern match, same rule as the verifier: '*' is a wildcard, the rest literal.
const idMatcher = (pattern: string): ((id: string) => boolean) => {
  if (!pattern.includes('*')) return (id) => id === pattern;
  const re = new RegExp('^' + pattern.split('*').map((p) => p.replace(/[.*+?^$(){}|\[\]\\]/g, '\\$&')).join('.*') + '$');
  return (id) => re.test(id);
};

// Recorded session contract: one dispatch of the expected skill, the pinned
// parent launch argv (--allowedTools Skill, sonnet/high), a child transcript at
// the pin it was recorded at, and provenance meta.json keys.
function assertRecording(stage: string, expectedSkill: keyof typeof RECORDED_PINS): SessionJson {
  const recDir = path.join(REC, stage);
  const session = loadSession(recDir);
  expect(session.dispatches.length, stage + ' dispatch count').toBe(1);
  expect(session.dispatches[0].skill).toBe(expectedSkill);
  expect(session.argv).toContain('--allowedTools');
  expect(session.argv).toContain('Skill');
  expect(session.argv).toContain('sonnet');
  expect(session.argv).toContain('high');
  expect(session.cwd.replace(/\/$/, '')).toBe('/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer');
  const tier = checkChildTier(
    session.dispatches[0],
    { path: session.dispatches[0].child_transcript_path, entries: transcriptEntries(recDir) },
    RECORDED_PINS[expectedSkill],
  );
  expect(tier.pass, stage + ' child tier: ' + tier.failure).toBe(true);
  const meta = readJson(path.join(recDir, 'meta.json')) as Record<string, unknown>;
  for (const key of ['source', 'framework_revision', 'date', 'model', 'capture_command']) {
    expect(typeof meta[key], stage + ' meta.' + key).toBe('string');
  }
  return session;
}

const PLAN = (() => {
  const parsed = parseSchemaPlan(fs.readFileSync(PLAN_MD, 'utf8'));
  if ('error' in parsed && parsed.error) throw new Error('recorded local plan failed to parse: ' + parsed.error.code);
  return (parsed as { plan: Plan }).plan;
})();
const PLANNED_ROUTES = Object.keys(PLAN.routes).sort();

// family-route-unit: custom pages keep their own static files; the service
// family emits one root rest route file. drain-cleaning is the planned member,
// pipe-repair the unplanned one. Both member data files carry writer-manifest
// routes with no trailing slash (derive-page-data normalization).
const CUSTOM_UNITS: Record<string, { unit: string; file: string }> = {
  '/': { unit: 'home', file: 'src/pages/index.astro' },
  '/contact/': { unit: 'contact', file: 'src/pages/contact.astro' },
  '/thank-you/': { unit: 'thank-you', file: 'src/pages/thank-you.astro' },
};
const FAMILY_UNIT = 'family:service';
const FAMILY_KEY = 'service';
const FAMILY_FILE = 'src/pages/[...service].astro';
const FAMILY_DATA: string = path.join(SITE, 'src', 'data', FAMILY_KEY + 's');
const FAMILY_COMPOSITION: { pages: string[] } = readJson(
  path.join(REC, 'worker', 'inputs', 'compositions', FAMILY_KEY + '.json'),
);
const FAMILY_MEMBERS: { unit: string; route: string }[] = FAMILY_COMPOSITION.pages.map((unit) => {
  const { route }: { route: string } = readJson(path.join(FAMILY_DATA, unit + '.json'));
  return { unit, route };
});
const FACTS_FILE = 'src/data/shared/schema-facts.json';

// Key comparison rule the brief fixes (same as the .page-map.json comparison
// in test-verify/subroutines/verify/render-coverage.md): a trailing slash is
// stripped from both sides.
const stripSlash = (key: string): string => key.replace(/\/$/, '');

const factsKeyFor = (factsFile: Record<string, SchemaFacts>, key: string): SchemaFacts | undefined => {
  for (const [factKey, facts] of Object.entries(factsFile)) {
    if (stripSlash(factKey) === stripSlash(key)) return facts;
  }
  return undefined;
};

// Binding rows in the emitted worker log. The contract pins the five fields
// finalize gathers into .page-bindings.json, not their serialization — real
// sessions have written the same bindings as YAML flow mappings, key=value
// lines, backticked prose and pipe tables, and the page-map writer consumes
// the gathered fields in any of them. Extraction is therefore field-based:
// a keyed line naming both route and unit_id, or a table row whose first and
// last cells are a route and a unit id, is a binding row, and each field is
// read serialization-tolerantly.
const scalarField = (line: string, key: string): string | undefined => {
  const m = line.match(new RegExp(key + '\\s*[:=]\\s*`?([^\\s,}\\]`]+)`?'));
  return m ? m[1] : undefined;
};

const unquote = (value: string): string => value.replace(/^([`"'])(.*)\1$/, '$2');

const sourcePaths = (value: string): string[] => value.split(',')
  .map((file) => unquote(file.trim()))
  .filter((file) => file !== '');

type BindingRow = { line: string; route: string; unit_id: string; data_file?: string; template?: string; sources: string[] };

const parseBindings = (log: string): BindingRow[] => {
  const rows: BindingRow[] = [];
  for (const line of log.split('\n')) {
    if (line.trim().startsWith('|')) {
      // Pipe-table rows carry the five fields positionally in the contract's
      // order (route, data_file, template, sources, unit_id); header and
      // separator rows fail the route-cell slash test.
      const cells: string[] = line.split('|').map((cell) => cell.trim()).filter((cell) => cell !== '');
      if (cells.length !== 5) continue;
      const [route, dataFile, template, sources, unitId] = cells;
      const routePath: string = unquote(route);
      if (!routePath.startsWith('/')) continue;
      rows.push({
        line, route: routePath, data_file: unquote(dataFile), template: unquote(template), unit_id: unquote(unitId), sources: sourcePaths(sources),
      });
      continue;
    }
    const route = scalarField(line, 'route');
    const unit_id = scalarField(line, 'unit_id');
    if (route === undefined || unit_id === undefined) continue;
    const sourceList: string | undefined = /\bsources\s*[:=]\s*\[(.*?)\](?=\s*(?:[,}]|unit_id\b|$))/.exec(line)?.[1];
    rows.push({
      line, route, unit_id, data_file: scalarField(line, 'data_file'), template: scalarField(line, 'template'),
      sources: sourceList === undefined ? [] : sourcePaths(sourceList),
    });
  }
  return rows;
};

const distRel = (route: string): string =>
  route === '/' ? 'index.html' : route.replace(/^\//, '') + 'index.html';

const distHtml = (project: string, route: string): string =>
  fs.readFileSync(path.join(project, 'dist', distRel(route)), 'utf8');

const writeDistHtml = (project: string, route: string, html: string): void =>
  fs.writeFileSync(path.join(project, 'dist', distRel(route)), html);

// Injected schema_facts map, computed once by the real injector.
let FACTS: Record<string, SchemaFacts> | null = null;
const schemaFacts = (): Record<string, SchemaFacts> => {
  if (FACTS) return FACTS;
  const r = run(['bun', INJECTOR, PLAN_MD, path.join(FIXTURES, 'family', 'facts.json')], ROOT);
  if (r.status !== 0) throw new Error('injector failed: ' + r.stderr);
  FACTS = JSON.parse(r.stdout) as Record<string, SchemaFacts>;
  return FACTS;
};

// The manifest the compute-assignments lane leaves at <output_dir>/manifest.yaml
// in the family shape: custom units plus one family:<key> unit per template
// family, no schema_unit_ids, no schema_facts anywhere.
function writeManifest(dir: string): string {
  const units: Record<string, unknown>[] = PLANNED_ROUTES
    .filter((route) => CUSTOM_UNITS[route] !== undefined)
    .map((route) => {
      const meta = CUSTOM_UNITS[route];
      return {
        unit_id: meta.unit,
        unit_type: 'page',
        path: meta.file,
        status: 'pending',
        spec_path: repoRel(path.join(FIXTURES, 'family', 'specs', meta.unit + '.yaml')),
        composition_path: repoRel(path.join(FIXTURES, 'family', 'compositions', meta.unit + '.json')),
        data_files: [repoRel(path.join(SITE, 'src', 'data', 'pages', meta.unit + '.json'))],
      };
    });
  units.push({
    unit_id: FAMILY_UNIT,
    unit_type: 'page',
    path: FAMILY_FILE,
    status: 'pending',
    spec_path: repoRel(path.join(FIXTURES, 'family', 'compositions', FAMILY_KEY + '.json')),
    composition_path: repoRel(path.join(FIXTURES, 'family', 'compositions', FAMILY_KEY + '.json')),
    data_files: FAMILY_MEMBERS.map((m) => repoRel(path.join(FAMILY_DATA, m.unit + '.json'))),
  });
  const manifestPath = path.join(dir, 'manifest.yaml');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(manifestPath, yaml.dump({
    blueprint: 'schema-spine-test',
    skill: 'dev-build-astro',
    status: 'in_progress',
    output_dir: 'site',
    schema_recommendations_path: repoRel(path.join(REC, 'producer-local', 'output', 'schema-recommendations.md')),
    units,
  }));
  return manifestPath;
}

const ALL_UNIT_IDS = [...Object.keys(CUSTOM_UNITS).sort().map((r) => CUSTOM_UNITS[r].unit), FAMILY_UNIT];

// Prep's schema-facts transport: the injector output written to the site's
// src/data/shared/schema-facts.json, plus (when asked) a synthetic row for
// the unplanned member so criterion 4 has two distinct family rows.
function schemaFactsFileRows(withPipeRow: boolean): Record<string, SchemaFacts> {
  const rows: Record<string, SchemaFacts> = { ...schemaFacts() };
  if (withPipeRow) {
    const drain = rows['/services/drain-cleaning/'];
    rows['/services/pipe-repair'] = JSON.parse(JSON.stringify(drain).split('drain-cleaning').join('pipe-repair').split('Drain Cleaning').join('Pipe Repair')) as SchemaFacts;
    rows['/services/pipe-repair'].route = '/services/pipe-repair';
  }
  return rows;
}

function writeSchemaFactsFile(project: string, withPipeRow: boolean): Record<string, SchemaFacts> {
  const rows = schemaFactsFileRows(withPipeRow);
  const file = path.join(project, FACTS_FILE);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(rows) + '\n');
  return rows;
}

const EMITTED_ROUTES: string[] = [
  ...Object.keys(CUSTOM_UNITS),
  ...FAMILY_MEMBERS.map(({ route }) => stripSlash(route) + '/'),
];

// Stage 8: real astro build over fixture-site + the recorded worker pages.
// The facts file is seeded before the build because the worker pages import
// it at build time. The baseline build carries no pipe-repair row (the member
// is unplanned), proving zero-row emission on the same output.
let builtProject: string | null = null;
function buildSite(): string {
  if (builtProject) return builtProject;
  const project = path.join(SCRATCH, 'site');
  fs.rmSync(project, { recursive: true, force: true });
  copyDir(SITE, project);
  writeSchemaFactsFile(project, false);
  copyDir(path.join(REC, 'worker', 'output', 'site', 'src', 'pages'), path.join(project, 'src', 'pages'));
  const build = run(['bunx', 'astro', 'build'], project);
  expect(build.status, 'astro build failed: ' + build.stdout + build.stderr).toBe(0);
  builtProject = project;
  return project;
}

// The schema-conformance gate exactly as post-build-gate runs it: script and
// args from dev-build-astro/verification-gates.json with handoff placeholders
// resolved (skill-completion.ts resolveTemplateValue semantics — unknown
// placeholders resolve to '' and drop out of argv) and the script launched
// through process.execPath like the live gate runner.
const schemaGate = (project: string, mdPath: string): { status: number; stdout: string; stderr: string } => {
  const gates = (readJson(GATES_JSON) as { gates: { id: string; script: string; args: string[] }[] }).gates;
  const gate = gates.find((g) => g.id === 'schema-conformance');
  if (!gate) throw new Error('verification-gates.json has no schema-conformance gate');
  const values: Record<string, string> = {
    project_path: project,
    schema_recommendations_path: mdPath,
    dist_root: path.join(project, 'dist'),
  };
  const args = gate.args
    .map((arg) => arg.replace(/\$\{(\w+)\}/g, (_m, key: string) => values[key] ?? ''))
    .filter((arg) => arg !== '');
  return run([process.execPath, path.join(ROOT, 'skills', 'dev-build-astro', gate.script), ...args], project);
};

// Clone a built project (dist intact, .build-* records preserved) for a
// negative variant without rebuilding.
function cloneProject(name: string): string {
  const src = buildSite();
  const dest = path.join(SCRATCH, 'variants', name);
  fs.rmSync(dest, { recursive: true, force: true });
  copyDir(src, dest);
  return dest;
}

interface JsonLdBlocks { blocks: Record<string, unknown>[]; spans: [number, number][] }
function jsonLdBlocks(html: string): JsonLdBlocks {
  const re = /<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g;
  const blocks: Record<string, unknown>[] = [];
  const spans: [number, number][] = [];
  for (const m of html.matchAll(re)) {
    blocks.push(JSON.parse(m[1]) as Record<string, unknown>);
    spans.push([m.index!, m.index! + m[0].length]);
  }
  return { blocks, spans };
}

// Edit one page's ld+json through parsed blocks; reserialize in place.
function rewriteJsonLd(html: string, mutate: (block: Record<string, unknown>) => void): string {
  const { blocks, spans } = jsonLdBlocks(html);
  let out = html;
  for (let i = spans.length - 1; i >= 0; i--) {
    mutate(blocks[i]);
    out = out.slice(0, spans[i][0]) +
      '<script type="application/ld+json">' + JSON.stringify(blocks[i]) + '</script>' +
      out.slice(spans[i][1]);
  }
  return out;
}

// ---------------------------------------------------------------------------

// stage-8 runs `bunx astro build` under SCRATCH; the link lets bunx resolve
// astro from the checkout's node_modules the same way the repo .temp did.
fs.symlinkSync(path.join(GIT_ROOT, 'node_modules'), path.join(SCRATCH, 'node_modules'), 'dir');
afterAll(() => {
  scratchRepo.cleanup();
});

describe('stage table', () => {
  const stages = readJson(path.join(FIXTURES, 'stages.json')) as {
    pipeline: string;
    stages: { n: number; name: string; mode: string; provenance: string }[];
  };

  test('lists all 10 stages exactly once', () => {
    expect(stages.stages.map((s) => s.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  test('recording stages are 1,2,3,7; the rest run real code', () => {
    for (const s of stages.stages) {
      if ([1, 2, 3, 7].includes(s.n)) expect(s.mode).toBe('recording');
      else expect(s.mode).toBe('real');
      expect(s.name.length).toBeGreaterThan(0);
      expect(s.provenance.length).toBeGreaterThan(0);
    }
  });
});

describe('stages 1-3: producer recordings', () => {
  for (const stage of PRODUCER_STAGES) {
    test(stage + ' records one test-audit-technical-seo dispatch with the pinned tier', () => {
      assertRecording(stage, 'test-audit-technical-seo');
      const handoff = readJson(path.join(REC, stage, 'handoff.json'));
      expect(handoff.$schema).toBe('handoff-v1');
      expect(fs.existsSync(path.join(REC, stage, 'output', 'schema-recommendations.md'))).toBe(true);
    });
  }
});

describe('stages 1-3: producer recordings made from the page plan and wireframes', () => {
  const SCOPE_OF = { 'producer-local': 'local', 'producer-national': 'national', 'producer-ecommerce': 'ecommerce' } as const;
  const CHECK = path.join(ROOT, 'skills', 'test-audit-technical-seo', 'scripts', 'check-seo-plan.ts');
  const { parseMetaMapping, normalizeRouteKey } = require('../../skills/_shared/libraries/meta-slice/meta-mapping.js') as {
    parseMetaMapping: (markdown: string) => Map<string, { title: string; description: string; h1: string }>;
    normalizeRouteKey: (route: string) => string;
  };

  for (const stage of PRODUCER_STAGES) {
    test(stage + ' recorded plan was made from the page plan and wireframes and passes the planning check', () => {
      const inputs = path.join(FIXTURES, 'family', 'plan', SCOPE_OF[stage]);
      const handoff = readJson(path.join(REC, stage, 'handoff.json')) as { inputs: Record<string, unknown> };
      expect(Object.keys(handoff.inputs)).toEqual(expect.arrayContaining(['page_plan_path', 'wireframes_path', 'business_data_path']));
      expect(Object.keys(handoff.inputs)).not.toContain('ia_path');
      const r = run(['bun', CHECK, '--plan', path.join(inputs, 'page-plan.yaml'), '--wireframes', path.join(inputs, 'wireframes'),
        '--business', path.join(inputs, 'business'), '--deliverables', path.join(REC, stage, 'output')], ROOT);
      expect(r.status, r.stdout + '\n' + r.stderr).toBe(0);
      const mapping = parseMetaMapping(fs.readFileSync(path.join(REC, stage, 'output', 'meta-mapping.md'), 'utf8'));
      const routes = (yaml.load(fs.readFileSync(path.join(inputs, 'page-plan.yaml'), 'utf8')) as { routes: { route: string }[] }).routes;
      for (const { route } of routes) {
        const record = mapping.get(normalizeRouteKey(route));
        expect(record, stage + ' meta-mapping row for ' + route).toBeDefined();
        expect(record!.h1.trim(), stage + ' H1 for ' + route).not.toBe('');
      }
    });
  }
});

describe('stage 4: shared reader over the recorded plans', () => {
  const expected = { 'producer-local': 'local', 'producer-national': 'national', 'producer-ecommerce': 'ecommerce' };

  for (const [stage, scope] of Object.entries(expected)) {
    test(stage + ' artifact parses to scope ' + scope, () => {
      const md = fs.readFileSync(path.join(REC, stage, 'output', 'schema-recommendations.md'), 'utf8');
      const parsed = parseSchemaPlan(md);
      expect('error' in parsed, stage + ' parse error: ' + JSON.stringify(parsed)).toBe(false);
      const plan = (parsed as { plan: Plan }).plan;
      expect(plan.scope).toBe(scope);
      expect(plan.producer_revision.length).toBeGreaterThan(0);
      expect(Object.keys(plan.routes).length).toBeGreaterThan(0);
      for (const binding of Object.values(plan.routes)) {
        expect(plan.templates[binding.template], stage + ' route binds undeclared template ' + binding.template).toBeDefined();
      }
    });
  }

  test('local plan binds exactly the fixture planned routes', () => {
    expect(PLANNED_ROUTES).toEqual(Object.keys(CUSTOM_UNITS).concat(['/services/drain-cleaning/']).sort());
  });
});

describe('stage 5: schema-facts injection', () => {
  test('injector resolves every planned route with no residual declared token', () => {
    const facts = schemaFacts();
    expect(Object.keys(facts).sort()).toEqual(PLANNED_ROUTES);
    for (const route of PLANNED_ROUTES) {
      expect(facts[route].route).toBe(route);
      expect(facts[route].template).toBe(PLAN.routes[route].template);
      const residual = JSON.stringify(facts[route].graph).match(TOKEN_PATTERN) ?? [];
      const declared = new Set(PLAN.tokens);
      const left = residual.filter((t) =>
        declared.has(t.slice(1, -1).trim().toLowerCase().replace(/[\s_]+/g, '-')));
      expect(left, 'unresolved declared tokens on ' + route + ': ' + left.join(',')).toEqual([]);
    }
  });

});

describe('stage 6: batch-lane create carries the family shape into work.items', () => {
  // family-route-unit: the lane emits exactly the units prep wrote — three
  // custom units and one family:service unit — with no schema_facts anywhere
  // and no refusal. Facts reach pages through the site file, never this lane.
  test('the emitted batch handoff carries custom units and one family unit, all without schema_facts', () => {
    const dir = path.join(SCRATCH, 'lane');
    const manifestPath = writeManifest(dir);
    fs.writeFileSync(path.join(dir, '_batch-assignments.yaml'), yaml.dump({
      config: { units_per_agent_per_round: 8 },
      batches: [{ batch_id: 1, unit_ids: ALL_UNIT_IDS }],
    }));
    fs.writeFileSync(path.join(dir, 'objective.md'), 'Assemble the schema-spine fixture pages.\n');
    const handoffDir = path.join(dir, 'handoffs');
    const r = run(['bun', BATCH_LANE, 'create',
      repoRel(manifestPath), repoRel(path.join(dir, '_batch-assignments.yaml')),
      repoRel(handoffDir), 'spine-assembly', '1', repoRel(path.join(dir, 'objective.md')),
      LOG_DIR, 'development-page-assembly', 'dev-assemble-batch'], SCRATCH);
    expect(r.status, 'batch-lane create stderr: ' + r.stderr).toBe(0);
    const files = fs.readdirSync(handoffDir).filter((f) => f.endsWith('.json'));
    expect(files.length, 'create output: ' + r.stdout).toBe(1);
    const handoff = readJson(path.join(handoffDir, files[0])) as { work: { items: Record<string, unknown>[] }; inputs: Record<string, unknown> };
    expect(typeof handoff.inputs.schema_recommendations_path === 'string' && (handoff.inputs.schema_recommendations_path as string).endsWith('schema-recommendations.md'), 'create carries the manifest binding into inputs for the worker branch contract: ' + JSON.stringify(Object.keys(handoff.inputs))).toBe(true);
    const items = handoff.work.items;
    expect(items.map((u) => u.unit_id as string).sort()).toEqual([...ALL_UNIT_IDS].sort());
    for (const item of items) {
      expect('schema_facts' in item, 'work.items ' + item.unit_id + ' carries inline schema_facts').toBe(false);
    }
    const family = items.find((u) => u.unit_id === FAMILY_UNIT)!;
    expect(typeof family.path === 'string' && (family.path as string).endsWith(FAMILY_FILE), 'family path joins the output dir onto the rest route file: ' + JSON.stringify(family.path)).toBe(true);
    expect(family.unit_type).toBe('page');
    expect(typeof family.spec_path === 'string' && (family.spec_path as string).endsWith('compositions/service.json'), 'family spec_path is the template composition: ' + JSON.stringify(family.spec_path)).toBe(true);
    expect((family.data_files as string[]).length).toBe(FAMILY_MEMBERS.length);
  });
});

describe('stage 7: dev-assemble-batch recording', () => {
  const recDir = path.join(REC, 'worker');

  test('records one dev-assemble-batch dispatch on a custom-plus-family handoff', () => {
    assertRecording('worker', 'dev-assemble-batch');
    const handoff = readJson(path.join(recDir, 'handoff.json'));
    expect(handoff.$schema).toBe('handoff-v1');
    const items = handoff.work.items as Record<string, unknown>[];
    expect(items.map((u) => u.unit_id as string).sort()).toEqual([...ALL_UNIT_IDS].sort());
    for (const item of items) {
      expect('schema_facts' in item, 'recorded handoff item ' + item.unit_id + ' carries inline schema_facts').toBe(false);
    }
    const recordedInputs = handoff.inputs as Record<string, unknown>;
    expect(typeof recordedInputs.schema_recommendations_path === 'string', 'the recorded worker handoff inputs carry the schema binding the branch contract reads: ' + JSON.stringify(Object.keys(recordedInputs))).toBe(true);
    const objectiveText = fs.readFileSync(path.join(FIXTURES, 'family', 'objective.md'), 'utf8');
    // The objective quotes the branch contract rather than prescribing the
    // import outright: the input, not the instruction, selects the branch.
    expect(objectiveText.includes('schema_recommendations_path'), 'the capture objective states the branch contract (the fixture stand-in for library injection)').toBe(true);
  });

  test('recorded output holds every custom page plus the family root rest route file', () => {
    for (const meta of Object.values(CUSTOM_UNITS)) {
      const file = path.join(recDir, 'output', 'site', meta.file);
      expect(fs.existsSync(file), 'recorded page missing: ' + file).toBe(true);
    }
    const familyFile = path.join(recDir, 'output', 'site', FAMILY_FILE);
    expect(fs.existsSync(familyFile), 'recorded family file missing: ' + familyFile).toBe(true);
  });

  // family-route-unit criterion 3 file-transport half: the rest route file
  // imports schema-facts.json instead of inlining graphs, so one data-file
  // edit can change the built JSON-LD (criterion 4).
  test('the recorded rest route file imports the facts file and inlines no graph', () => {
    const source = fs.readFileSync(path.join(recDir, 'output', 'site', FAMILY_FILE), 'utf8');
    expect(source).toContain('schema-facts.json');
    const drain = schemaFacts()['/services/drain-cleaning/'];
    const org = drain.graph.find((e) => typeof e['@id'] === 'string' && (e['@id'] as string).endsWith('#organization'));
    expect(org, 'fixture drain row carries the organization entity').toBeDefined();
    expect(source, 'rest route file inlines the organization id').not.toContain('spine.example.com/#organization');
  });

  // family-route-unit criterion 3 read boundary: the facts rows never enter
  // the worker's context — not through Read/Glob/Grep path arguments naming
  // the file, and not through shell content extraction (cat/sed/grep/loop
  // reads) of the file or its data/shared directory. The file is build data
  // the page imports; at real scale it floods the worker context (#649).
  // Contract research is not consumption: framework files legitimately carry
  // the string `schema-facts` (the injector is named inject-schema-facts.ts),
  // so a bare substring match cannot decide. Shell rows split on statement
  // boundaries and a statement violates only when it both names the file or
  // its directory and extracts content (cat/sed/grep/loop reads, *.json
  // globs): `ls src/data/shared` reads no file content, and a sed of
  // section-content.ts in the same command line is not a facts read. Writes
  // of the pages that import the file are not reads, so Write/Edit inputs are
  // not scanned. api-request-blob rows mirror assistant rows and only
  // assistant rows are judged.
  const CONTENT_READ = /\b(cat|sed|awk|head|tail|less|more|grep|perl|python3?|node|bun|ruby|xargs|for)\b|\*\.json/;
  test('the recorded worker never reads the facts file by any tool', () => {
    const transcriptPath = path.join(recDir, 'transcript-child.jsonl');
    const violations: string[] = [];
    let lineNo = 0;
    for (const line of fs.readFileSync(transcriptPath, 'utf8').split('\n')) {
      lineNo += 1;
      if (line.trim() === '') continue;
      const row = JSON.parse(line) as { type?: string; message?: { content?: unknown } };
      if (row.type !== 'assistant') continue;
      const content = row.message?.content;
      if (!Array.isArray(content)) continue;
      for (const block of content) {
        if (!isRecord(block) || block.type !== 'tool_use' || !isRecord(block.input)) continue;
        const tool = typeof block.name === 'string' ? block.name : '';
        const pathArg = typeof block.input.file_path === 'string' ? block.input.file_path
          : typeof block.input.path === 'string' ? block.input.path : '';
        if ((tool === 'Read' || tool === 'Glob' || tool === 'Grep')
          && pathArg.includes('schema-facts.json') && !pathArg.includes('inject-schema-facts')) {
          violations.push('line ' + lineNo + ': ' + tool + ' ' + pathArg);
        }
        if (tool === 'Bash' && typeof block.input.command === 'string') {
          const cmd = block.input.command;
          for (const statement of cmd.split(/[;&\n]+/)) {
            if ((statement.includes('schema-facts.json') && !statement.includes('inject-schema-facts')
              && !statement.trimStart().startsWith('ls'))
              || (statement.includes('data/shared') && CONTENT_READ.test(statement))) {
              violations.push('line ' + lineNo + ': Bash ' + statement.trim().slice(0, 120));
            }
          }
        }
      }
    }
    expect(violations, 'worker read the facts file during assembly: ' + violations.join(' | ')).toEqual([]);
  });

  // family-route-unit criterion 3 binding half: the recorded log binds each
  // composition member. Dropping one member's binding row fails this test.
  test('the recorded worker log binds every composition member', () => {
    expect(FAMILY_MEMBERS.length).toBeGreaterThanOrEqual(2);
    const logPath = path.join(recDir, 'output', 'log.md');
    expect(fs.existsSync(logPath), 'recorded worker log missing: ' + logPath).toBe(true);
    const bindings = parseBindings(fs.readFileSync(logPath, 'utf8'));
    for (const member of FAMILY_MEMBERS) {
      const rows = bindings.filter((b) => b.unit_id === member.unit);
      expect(rows.length, 'binding rows for member ' + member.unit + ': ' + JSON.stringify(bindings.map((b) => b.unit_id))).toBeGreaterThan(0);
      const row = rows.find((b) => stripSlash(b.route) === stripSlash(member.route));
      expect(row !== undefined, 'binding for ' + member.unit + ' names its writer-manifest route: ' + JSON.stringify(rows.map((b) => b.route))).toBe(true);
      if (row === undefined) continue;
      // The consumer contract is the five fields finalize gathers; each is
      // asserted functionally, not by presentation.
      expect(row.data_file, 'binding for ' + member.unit + ' carries data_file: ' + row.line).toBe('src/data/services/' + member.unit + '.json');
      expect(row.template !== undefined && (row.template === 'null' || row.template.endsWith('.astro')), 'binding for ' + member.unit + ' carries template: ' + row.line).toBe(true);
      const pageSources: string[] = row.sources.filter((source) => source.startsWith('src/pages/'));
      expect(pageSources, 'binding for ' + member.unit + ' sources identify the family rest route: ' + row.line).toEqual([FAMILY_FILE]);
    }
  });
});

describe('stages 8-9: real astro build, published record, post-build gate', () => {
  test('astro build emits every emitted route plus the build records', () => {
    const project = buildSite();
    for (const route of EMITTED_ROUTES) {
      expect(fs.existsSync(path.join(project, 'dist', distRel(route))), 'missing dist route ' + route).toBe(true);
    }
    const origin = readJson(path.join(project, 'dist', '.build-origin.json')) as { build_id: string };
    const published = readJson(path.join(project, '.build-published.json')) as { build_id: string };
    expect(origin.build_id).toBe(published.build_id);
  });

  test('the thank-you route ships a noindex robots meta', () => {
    expect(distHtml(buildSite(), '/thank-you/').toLowerCase()).toContain('name="robots" content="noindex"');
  });

  test('the configured schema-conformance gate passes on the built output', () => {
    const r = schemaGate(buildSite(), PLAN_MD);
    expect(r.status, 'gate stderr: ' + r.stderr).toBe(0);
    expect(r.stdout).toContain('schema-conformance: ok');
  });

  // family-route-unit criterion 2: every page emits exactly one JSON-LD block
  // byte-equal to the row schema-facts.json holds for its route, looked up
  // with trailing slashes ignored. Criterion 6: the unplanned pipe-repair
  // member holds no row, so its page emits no JSON-LD.
  test('every built page graph equals its facts file row; the rowless member emits none', () => {
    const project = buildSite();
    const factsFile = JSON.parse(fs.readFileSync(path.join(project, FACTS_FILE), 'utf8')) as Record<string, SchemaFacts>;
    for (const route of EMITTED_ROUTES) {
      const { blocks } = jsonLdBlocks(distHtml(project, route));
      const row = factsKeyFor(factsFile, route);
      if (!PLANNED_ROUTES.some((planned) => stripSlash(planned) === stripSlash(route))) {
        expect(row, 'baseline build seeds no row for ' + route).toBeUndefined();
        expect(blocks.length, route + ' emits no JSON-LD, found ' + blocks.length).toBe(0);
        continue;
      }
      expect(row, 'facts row for ' + route).toBeDefined();
      const bound = blocks.filter((b) =>
        b['@context'] === 'https://schema.org' && Array.isArray(b['@graph']));
      expect(blocks.length, route + ' carries exactly one JSON-LD block, found ' + blocks.length).toBe(1);
      expect(bound.length, route + ' carries exactly one bound @graph').toBe(1);
      const built = bound[0]['@graph'] as Record<string, unknown>[];
      const injected = row!.graph;
      const ids = (ents: Record<string, unknown>[]): string[] =>
        ents.map((e) => e['@id'] as string);
      expect(new Set(ids(built)).size, route + ' built @ids unique').toBe(built.length);
      expect(ids(built).sort(), route + ' built @ids match the facts row').toEqual(ids(injected).sort());
      for (const want of injected) {
        const got = built.find((e) => e['@id'] === want['@id'])!;
        expect(got, route + ' entity ' + want['@id']).toEqual(want);
      }
    }
  });

  // family-route-unit criterion 4: one edit inside the seeded facts file — a
  // marker property added to the drain-cleaning row — is the only change on
  // rebuild. The drain row key carries the trailing slash; the member's data
  // route does not, so the propagation path only exists when the lookup
  // strips trailing slashes.
  test('one facts file edit reaches only its own member page on rebuild', () => {
    const project = path.join(SCRATCH, 'facts-mutation');
    fs.rmSync(project, { recursive: true, force: true });
    copyDir(SITE, project);
    writeSchemaFactsFile(project, true);
    copyDir(path.join(REC, 'worker', 'output', 'site', 'src', 'pages'), path.join(project, 'src', 'pages'));
    const first = run(['bunx', 'astro', 'build'], project);
    expect(first.status, 'first astro build failed: ' + first.stdout + first.stderr).toBe(0);
    const before = new Map<string, string>();
    for (const route of EMITTED_ROUTES) before.set(route, distHtml(project, route));

    const factsFile = JSON.parse(fs.readFileSync(path.join(project, FACTS_FILE), 'utf8')) as Record<string, SchemaFacts>;
    expect(factsKeyFor(factsFile, '/services/pipe-repair'), 'mutation variant seeds the pipe-repair row').toBeDefined();
    const drainRow = factsKeyFor(factsFile, '/services/drain-cleaning')!;
    (drainRow.graph[0] as Record<string, unknown>)['spine-mutation-marker'] = 'MUTATED-DRAIN-ROW';
    fs.writeFileSync(path.join(project, FACTS_FILE), JSON.stringify(factsFile) + '\n');
    const second = run(['bunx', 'astro', 'build'], project);
    expect(second.status, 'second astro build failed: ' + second.stdout + second.stderr).toBe(0);

    const drainHtml = distHtml(project, '/services/drain-cleaning/');
    expect(drainHtml, 'drain-cleaning emits the edited row').toContain('MUTATED-DRAIN-ROW');
    const drainBlocks = jsonLdBlocks(drainHtml).blocks;
    expect(drainBlocks.length, 'drain-cleaning carries one block').toBe(1);
    expect(JSON.stringify(drainBlocks[0]['@graph'])).toBe(JSON.stringify(drainRow.graph));
    for (const route of EMITTED_ROUTES) {
      if (route === '/services/drain-cleaning/') continue;
      const after = distHtml(project, route);
      const beforeJsonLd = jsonLdBlocks(before.get(route)!).blocks.map((b) => JSON.stringify(b));
      const afterJsonLd = jsonLdBlocks(after).blocks.map((b) => JSON.stringify(b));
      expect(afterJsonLd, route + ' JSON-LD unchanged by the drain edit').toEqual(beforeJsonLd);
    }
    // Inverse trailing-slash proof: the drain facts key carries the slash,
    // the member data route does not; the lookup is the normalization.
    expect(stripSlash('/services/drain-cleaning/')).toBe(FAMILY_MEMBERS.find((m) => m.unit === 'drain-cleaning')!.route);
    expect(Object.keys(factsFile)).toContain('/services/drain-cleaning/');
    // The pipe-repair row now resolves to its own member page: two distinct
    // family rows hold distinct JSON-LD on the same rest route file.
    const pipeBlocks = jsonLdBlocks(distHtml(project, '/services/pipe-repair/')).blocks;
    expect(pipeBlocks.length, 'pipe-repair emits its seeded row').toBe(1);
    expect(JSON.stringify(pipeBlocks[0]['@graph'])).toBe(JSON.stringify(factsKeyFor(factsFile, '/services/pipe-repair')!.graph));
    expect(JSON.stringify(pipeBlocks[0]['@graph'])).not.toBe(JSON.stringify(drainRow.graph));
  });

  test('built HOME opening hours equal the supplied business hours', () => {
    // F4: fidelity proves copying, not correct substitution. The parent facts
    // carry the business hours from the capture Business Info seed
    // (Mo-Fr 08:00-18:00); the built page must show those distinct values.
    const project = buildSite();
    const supplied = (readJson(path.join(FIXTURES, 'family', 'facts.json')) as {
      tokens: Record<string, string>;
    }).tokens;
    expect(supplied.opens, 'fixture must supply distinct hours').not.toBe(supplied.closes);
    const { blocks } = jsonLdBlocks(distHtml(project, '/'));
    const bound = blocks.filter((b) =>
      b['@context'] === 'https://schema.org' && Array.isArray(b['@graph']));
    expect(bound.length).toBe(1);
    const specs = collectObjects(bound[0]['@graph'], [])
      .filter((o) => (Array.isArray(o['@type']) ? o['@type'] : [o['@type']])
        .includes('OpeningHoursSpecification'))
      .filter((o) => (Array.isArray(o.dayOfWeek) ? o.dayOfWeek : [o.dayOfWeek])
        .includes('Monday'));
    expect(specs.length, 'built HOME must carry a Monday hours spec').toBeGreaterThan(0);
    for (const spec of specs) {
      expect(spec.opens, 'built opens matches supplied business hours').toBe(supplied.opens);
      expect(spec.closes, 'built closes matches supplied business hours').toBe(supplied.closes);
    }
  });
});

describe('stage 11: generated status-page schema pass', () => {
  const GENERATOR = path.join(ROOT, 'skills', 'dev-build-astro', 'scripts', 'generate-status-pages.mjs');
  const STATUS_PLAN = path.join(FIXTURES, 'status-404', 'schema-recommendations.md');

  // The generator's panel exists only after finalize Step 8 authors it; the
  // fixture site ships none, so the test stages the minimal shape the
  // generator's own self-test uses before running the real CLI.
  function status404Project(): string {
    const project = path.join(SCRATCH, 'status-404');
    fs.rmSync(project, { recursive: true, force: true });
    copyDir(SITE, project);
    fs.writeFileSync(path.join(project, 'src', 'components', 'StatusPanel.astro'),
      '---\nconst { data } = Astro.props;\n---\n<section>{data.hero.title}</section>\n');
    const forms = path.join(SCRATCH, 'status-404-forms.json');
    fs.writeFileSync(forms, '[]\n');
    const factsOut = run(['bun', INJECTOR, STATUS_PLAN, path.join(FIXTURES, 'status-404', 'facts.json')], ROOT);
    expect(factsOut.status, 'injector stderr: ' + factsOut.stderr).toBe(0);
    const factsFile = path.join(SCRATCH, 'status-404-facts-out.json');
    fs.writeFileSync(factsFile, factsOut.stdout);
    const gen = run([process.execPath, GENERATOR, '--project', project, '--forms', forms,
      '--schema-facts', factsFile], project);
    expect(gen.status, 'generator stderr: ' + gen.stderr).toBe(0);
    const built = run(['bunx', 'astro', 'build'], project);
    expect(built.status, 'astro build failed: ' + built.stdout + built.stderr).toBe(0);
    return project;
  }

  test('a generated 404 carries its injected graph and passes the gate', () => {
    const project = status404Project();
    const html = fs.readFileSync(path.join(project, 'dist', '404.html'), 'utf8');
    expect(html.toLowerCase()).toContain('noindex');
    const { blocks } = jsonLdBlocks(html);
    const bound = blocks.filter((b) => b['@context'] === 'https://schema.org' && Array.isArray(b['@graph']));
    expect(bound.length, 'built 404 must carry exactly one bound @graph').toBe(1);
    const injected = (JSON.parse(fs.readFileSync(path.join(SCRATCH, 'status-404-facts-out.json'), 'utf8')) as Record<string, SchemaFacts>)['/404'];
    expect(bound[0]['@graph']).toEqual(injected.graph);
    const r = schemaGate(project, STATUS_PLAN);
    expect(r.status, 'gate stderr: ' + r.stderr).toBe(0);
    expect(r.stdout).toContain('schema-conformance: ok');
  });

  test('a planned noindex route with no built page fails SCHEMA_PLANNED_ROUTE_MISSING', () => {
    const project = status404Project();
    // Keep one unplanned indexable page so dist is not EMPTY_DIST: the
    // planned-route check runs over the surviving records.
    fs.rmSync(path.join(project, 'dist', '404.html'));
    fs.writeFileSync(path.join(project, 'dist', 'index.html'),
      '<!doctype html><html><head><title>Home</title></head><body><main>home</main></body></html>\n');
    const r = schemaGate(project, STATUS_PLAN);
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('SCHEMA_PLANNED_ROUTE_MISSING:/404');
  });
});

describe('stage 10: repair dispatch stages schema findings without facts', () => {
  // Shared: a failing development-render-verify findings doc -> gate-repairs
  // emit -> batch-lane repair against the family-shape manifest under site-out.
  // family-route-unit: the failing family member belongs to the family unit,
  // whose path is the shared rest route file.
  function repairRun(dir: string, gateId: string, findings: string[]) {
    const outdir = path.join(dir, 'site');
    writeManifest(outdir);
    const gateDir = path.join(dir, 'gate');
    fs.mkdirSync(gateDir, { recursive: true });
    const findingsPath = path.join(gateDir, 'findings.json');
    const runDir = path.join(gateDir, gateId);
    fs.mkdirSync(runDir, { recursive: true });
    const repairsPath = path.join(runDir, 'repairs.json');
    fs.writeFileSync(findingsPath, JSON.stringify({
      route: 'development-render-verify',
      verdict: 'fail',
      blueprint: 'schema-spine-test',
      output_dir: repoRel(outdir),
      units_per_batch: 8,
      gate_handoff_id: gateId,
      findings: [{
        unit_id: FAMILY_UNIT,
        path: FAMILY_FILE,
        kind: 'failing_checks',
        items: findings,
      }],
    }, null, 2) + '\n');
    fs.writeFileSync(path.join(gateDir, 'log.md'), '---\nskill: development-render-verify\nstatus: success\n---\n\n# gate run\n\n## Summary\n\nChecked schema conformance.\n\nCoverage: complete\n');
    fs.writeFileSync(path.join(gateDir, 'gate-handoff.json'), JSON.stringify({
      $schema: 'handoff-v1', id: gateId,
      outputs: { log_path: repoRel(path.join(gateDir, 'log.md')) },
    }, null, 2) + '\n');
    fs.writeFileSync(path.join(dir, 'objective.md'), 'Repair the schema-spine fixture page.\n');

    const emit = run(['bun', GATE_REPAIRS, 'emit', repoRel(findingsPath), repoRel(repairsPath)], SCRATCH);
    expect(emit.status, 'gate-repairs emit stderr: ' + emit.stderr).toBe(0);
    const handoffDir = path.join(dir, 'handoffs');
    const repair = run(['bun', BATCH_LANE, 'repair',
      repoRel(repairsPath), repoRel(handoffDir), 'spine-repair', '2',
      repoRel(path.join(dir, 'objective.md')), LOG_DIR, 'development-page-assembly', 'dev-assemble-batch',
      repoRel(path.join(gateDir, 'gate-handoff.json'))], SCRATCH);
    return { repair, handoffDir };
  }

  // family-route-unit criterion 5 spine half: SCHEMA_* findings on a family
  // unit stage into a repair handoff without refusal and without schema_facts.
  test('a failing family unit emits a repair handoff carrying no schema_facts', () => {
    const { repair, handoffDir } = repairRun(
      path.join(SCRATCH, 'repair'), 'spine-gate-1',
      ['SCHEMA_PLANNED_CONTENT_MISSING:/services/drain-cleaning/:#service->provider->#organization']);
    expect(repair.status, 'batch-lane repair stderr: ' + repair.stderr).toBe(0);
    const files = fs.readdirSync(handoffDir).filter((f) => f.endsWith('.json'));
    expect(files.length).toBe(1);
    const handoff = readJson(path.join(handoffDir, files[0])) as {
      work: { items: { unit_id: string; repair?: { kind: string }; schema_facts?: SchemaFacts }[] };
    };
    expect(handoff.work.items.length).toBe(1);
    expect(handoff.work.items[0].unit_id).toBe(FAMILY_UNIT);
    expect(handoff.work.items[0].repair?.kind).toBe('failing_checks');
    expect('schema_facts' in handoff.work.items[0], 'repair item carries schema_facts').toBe(false);
  });

  // The live route: the schema-conformance gate fails on broken built output,
  // its findings drive gate-repairs emit, and batch-lane repair stages the
  // owning family unit. The repair worker re-reads schema-facts.json; this
  // lane no longer carries facts.
  test('a real gate failure on drain-cleaning feeds emit and repair with no facts join', () => {
    const project = cloneProject('gate-failure');
    const route = '/services/drain-cleaning/';
    const facts = schemaFacts()[route];
    const rel = facts.required_relationships.find((r) => r.via === 'provider')
      ?? facts.required_relationships[0];
    const fromMatches = idMatcher(rel.from);
    let removed = false;
    const mutated = rewriteJsonLd(distHtml(project, route), (block) => {
      for (const obj of collectObjects(block, [])) {
        if (typeof obj['@id'] === 'string' && fromMatches(obj['@id']) && rel.via in obj) {
          delete obj[rel.via];
          removed = true;
        }
      }
    });
    expect(removed, 'no built node carried ' + rel.from + '.' + rel.via).toBe(true);
    writeDistHtml(project, route, mutated);

    const gate = schemaGate(project, PLAN_MD);
    expect(gate.status).toBe(1);
    const emitted = gate.stderr.split('\n')
      .map((l) => l.trim())
      .filter((l) => l.startsWith('SCHEMA_') && !l.startsWith('SCHEMA_REVIEW:'));
    expect(emitted.length, 'expected blocking SCHEMA_ findings: ' + gate.stderr).toBeGreaterThan(0);

    const { repair, handoffDir } = repairRun(
      path.join(SCRATCH, 'gate-failure-repair'), 'spine-gate-3', emitted);
    expect(repair.status, 'batch-lane repair stderr: ' + repair.stderr).toBe(0);
    const files = fs.readdirSync(handoffDir).filter((f) => f.endsWith('.json'));
    expect(files.length).toBe(1);
    const handoff = readJson(path.join(handoffDir, files[0])) as {
      work: { items: { unit_id: string; schema_facts?: SchemaFacts }[] };
    };
    expect(handoff.work.items[0].unit_id).toBe(FAMILY_UNIT);
    expect('schema_facts' in handoff.work.items[0], 'repair item carries schema_facts').toBe(false);
  });
});

describe('negative matrix (plan D12)', () => {
  test('undeclared bracketed copy stays non-blocking', () => {
    const project: string = cloneProject('undeclared-brackets');
    writeDistHtml(project, '/', rewriteJsonLd(distHtml(project, '/'), (block) => {
      const graph: Record<string, unknown>[] = block['@graph'] as Record<string, unknown>[];
      graph[0].description = 'Business hours [note: call ahead]';
    }));
    const result: { status: number; stdout: string; stderr: string } = schemaGate(project, PLAN_MD);
    expect(result.status).toBe(0);
    expect(result.stderr).not.toContain('SCHEMA_RESIDUAL_TOKEN');
  });

  test('the real declared HH:MM token blocks when its fact is missing', () => {
    const planPath: string = path.join(FIXTURES, 'negative', 'unresolved-hours.md');
    const source: { tokens: Record<string, string>; routes: Record<string, Record<string, string>> } =
      readJson(path.join(FIXTURES, 'family', 'facts.json'));
    const tokens: Record<string, string> = { ...source.tokens };
    delete tokens['hh:mm'];
    const factsPath: string = path.join(SCRATCH, 'facts-missing-hours.json');
    fs.writeFileSync(factsPath, JSON.stringify({ ...source, tokens }));
    const injected: { status: number; stdout: string; stderr: string } =
      run(['bun', INJECTOR, planPath, factsPath], ROOT);
    expect(injected.status).toBe(0);
    const facts: Record<string, SchemaFacts> = JSON.parse(injected.stdout) as Record<string, SchemaFacts>;
    const project: string = cloneProject('unresolved-hours');
    writeDistHtml(project, '/', rewriteJsonLd(distHtml(project, '/'), (block) => {
      block['@graph'] = facts['/'].graph;
    }));
    const result: { status: number; stdout: string; stderr: string } = schemaGate(project, planPath);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('SCHEMA_RESIDUAL_TOKEN:/:[HH:MM]');
  });

  test('planned route removed from built output names SCHEMA_PLANNED_ROUTE_MISSING', () => {
    const project = cloneProject('route-missing');
    fs.rmSync(path.join(project, 'dist', 'contact'), { recursive: true, force: true });
    const r = schemaGate(project, PLAN_MD);
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('SCHEMA_PLANNED_ROUTE_MISSING:/contact/');
  });

  test('a required relationship removed from a built page names route and edge', () => {
    const project = cloneProject('relationship-missing');
    const route = '/services/drain-cleaning/';
    const facts = schemaFacts()[route];
    const rel = facts.required_relationships.find((r) => r.via === 'provider')
      ?? facts.required_relationships[0];
    // rel.from is the resolved @id of the linking entity.
    const fromMatches = idMatcher(rel.from);
    let removed = false;
    const mutated = rewriteJsonLd(distHtml(project, route), (block) => {
      for (const obj of collectObjects(block, [])) {
        if (typeof obj['@id'] === 'string' && fromMatches(obj['@id']) && rel.via in obj) {
          delete obj[rel.via];
          removed = true;
        }
      }
    });
    expect(removed, 'no built node carried ' + rel.from + '.' + rel.via).toBe(true);
    writeDistHtml(project, route, mutated);
    const r = schemaGate(project, PLAN_MD);
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('SCHEMA_PLANNED_CONTENT_MISSING:' + route);
    expect(r.stderr).toContain(rel.via);
  });

  test('a planned noindex route is still checked', () => {
    const project = cloneProject('noindex-planned');
    const route = '/thank-you/';
    expect(distHtml(project, route).toLowerCase()).toContain('noindex');
    // Remove the node defining one resolved non-organization @id.
    const ids = schemaFacts()[route].graph
      .map((entity) => entity['@id'])
      .filter((id): id is string => typeof id === 'string');
    const victim = ids.find((p) => !p.includes('#organization')) ?? ids[0];
    let removed = false;
    const matches = idMatcher(victim);
    const mutated = rewriteJsonLd(distHtml(project, route), (block) => {
      const graph = block['@graph'];
      if (Array.isArray(graph)) {
        block['@graph'] = graph.filter((node) => {
          const id = isRecord(node) ? node['@id'] : undefined;
          const keep = !(typeof id === 'string' && matches(id));
          if (!keep) removed = true;
          return keep;
        });
      }
    });
    expect(removed, 'no built node carried @id ' + victim).toBe(true);
    writeDistHtml(project, route, mutated);
    const r = schemaGate(project, PLAN_MD);
    expect(r.status).toBe(1);
    expect(r.stderr).toContain(route);
  });

  test('schema-recommendations.md without the marker fails SCHEMA_PLAN_MISSING', () => {
    const stripped = fs.readFileSync(PLAN_MD, 'utf8').replace(/<!--\s*schema-plan:v1\s*-->[\s\S]*$/, '');
    const noMarker = path.join(SCRATCH, 'no-marker.md');
    fs.writeFileSync(noMarker, stripped);
    const r = schemaGate(buildSite(), noMarker);
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('SCHEMA_PLAN_MISSING');
  });

  test('a second valid ld+json block degrades to SCHEMA_REVIEW findings, exit 0', () => {
    const project = cloneProject('double-jsonld');
    const route = '/';
    const html = distHtml(project, route);
    const { blocks, spans } = jsonLdBlocks(html);
    expect(blocks.length).toBeGreaterThan(0);
    const dup = html.slice(spans[0][0], spans[0][1]);
    writeDistHtml(project, route, html.slice(0, spans[0][1]) + dup + html.slice(spans[0][1]));
    const r = schemaGate(project, PLAN_MD);
    expect(r.status, 'verifier stderr: ' + r.stderr).toBe(0);
    expect(r.stderr).toContain('SCHEMA_REVIEW:DOUBLE_JSONLD:' + route);
  });
});

// office-coordinates-reach-schema criterion 3: a hand plan built from the kit's
// HOME, LOCATION and SERVICE-AREA examples, with lat/long stamped per route from
// one office-coordinates record, runs through the injector and the gate.
describe('office coordinates reach the plan (office-coordinates-reach-schema criteria 3, 4)', () => {
  const KIT = path.join(ROOT, 'skills', 'test-audit-technical-seo', 'kit', 'schema-recommendations-template.md');
  const SITE_URL = 'https://local.example';
  type Coordinates = { latitude: number; longitude: number } | null;
  const RECORD: { name: string; coordinates: Coordinates }[] = [
    { name: 'buffalo-ny', coordinates: { latitude: 42.8754464, longitude: -78.8559144 } },
    { name: 'niagara-falls-ny', coordinates: null },
    { name: 'sanborn-ny', coordinates: null }
  ];
  const coordinatesOf = (office: string): Coordinates => RECORD.find((row) => row.name === office)!.coordinates;
  const geoTokens = (office: string): Record<string, string> => {
    const coordinates = coordinatesOf(office)!;
    return { lat: String(coordinates.latitude), long: String(coordinates.longitude) };
  };

  const kitGraph = (heading: string): Record<string, unknown>[] => {
    const kit = fs.readFileSync(KIT, 'utf8');
    const section = kit.slice(kit.indexOf('### ' + heading));
    const block = section.match(/```json\n([\s\S]*?)```/)![1];
    const typed = block.replaceAll('[Business_Schema_Type]', 'HomeAndConstructionBusiness');
    return (JSON.parse(typed) as { '@graph': Record<string, unknown>[] })['@graph'];
  };
  const withoutGeo = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(withoutGeo);
    if (isRecord(value)) return Object.fromEntries(Object.entries(value).filter(([key]) => key !== 'geo').map(([key, v]) => [key, withoutGeo(v)]));
    return value;
  };

  // Each route names its office; the planner rule binds <TYPE>-NO-GEO when that office has null coordinates.
  const ROUTES: { route: string; file: string; template: string; office: string; tokens: Record<string, string> }[] = [
    { route: '/', file: 'index.html', template: 'HOME', office: 'buffalo-ny', tokens: { 'site-url': SITE_URL, ...geoTokens('buffalo-ny') } },
    { route: '/locations/buffalo-ny/', file: 'locations/buffalo-ny.html', template: 'LOCATION', office: 'buffalo-ny', tokens: { 'site-url': SITE_URL, 'city-slug': 'buffalo-ny', ...geoTokens('buffalo-ny') } },
    { route: '/locations/niagara-falls-ny/', file: 'locations/niagara-falls-ny.html', template: 'LOCATION-NO-GEO', office: 'niagara-falls-ny', tokens: { 'site-url': SITE_URL, 'city-slug': 'niagara-falls-ny' } },
    { route: '/service-areas/erie-county/', file: 'service-areas/erie-county.html', template: 'SERVICE-AREA', office: 'sanborn-ny', tokens: { 'site-url': SITE_URL, 'area-slug': 'erie-county' } }
  ];

  const planMarkdown = (routes: typeof ROUTES): string => {
    const plan = {
      plan_format: 'schema-plan/v1',
      scope: 'local',
      producer_revision: 'office-coordinates-hand@1',
      tokens: ['site-url', 'city-slug', 'area-slug', 'lat', 'long'],
      templates: {
        HOME: { graph: kitGraph('HOME Template') },
        LOCATION: { graph: kitGraph('LOCATION Template') },
        'LOCATION-NO-GEO': { graph: withoutGeo(kitGraph('LOCATION Template')) },
        'SERVICE-AREA': { graph: kitGraph('SERVICE-AREA Template') }
      },
      routes: Object.fromEntries(routes.map((r) => [r.route, { template: r.template, tokens: r.tokens }]))
    };
    return '# Schema recommendations\n\n<!-- schema-plan:v1 -->\n```json\n' + JSON.stringify(plan, null, 2) + '\n```\n';
  };

  // Injects the hand plan, writes each route's page with its injected graph and the
  // build records the gate reads, then runs the configured gate.
  const runHandPlan = (name: string, routes: typeof ROUTES) => {
    const project = path.join(SCRATCH, 'office-coordinates', name);
    fs.rmSync(project, { recursive: true, force: true });
    fs.mkdirSync(path.join(project, 'dist'), { recursive: true });
    const mdPath = path.join(project, 'schema-recommendations.md');
    fs.writeFileSync(mdPath, planMarkdown(routes));
    const factsPath = path.join(project, 'facts.json');
    fs.writeFileSync(factsPath, JSON.stringify({ tokens: {}, routes: Object.fromEntries(routes.map((r) => [r.route, {}])) }));
    const injected = run(['bun', INJECTOR, mdPath, factsPath], ROOT);
    expect(injected.status, 'injector stderr: ' + injected.stderr).toBe(0);
    const facts = JSON.parse(injected.stdout) as Record<string, SchemaFacts>;
    for (const r of routes) {
      const file = path.join(project, 'dist', r.file);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      const ld = JSON.stringify({ '@context': 'https://schema.org', '@graph': facts[r.route].graph });
      fs.writeFileSync(file, '<!doctype html>\n<html><head><title>' + r.route + '</title><script type="application/ld+json">' + ld + '</script></head><body><h1>' + r.route + '</h1></body></html>\n');
    }
    const record = {
      site: SITE_URL,
      base: '/',
      format: 'file',
      trailing_slash: 'never',
      built_root: 'dist',
      build_id: 'office-coordinates-' + name,
      built_at: '2026-01-01T00:00:00.000Z',
      routes: routes.map((r) => (r.route === '/' ? '/' : r.route.replace(/\/$/, ''))).sort()
    };
    fs.writeFileSync(path.join(project, '.build-published.json'), JSON.stringify(record, null, 2));
    fs.writeFileSync(path.join(project, 'dist', '.build-origin.json'), JSON.stringify(record, null, 2));
    return { facts, gate: schemaGate(project, mdPath) };
  };

  const geoOf = (graph: Record<string, unknown>[]): Record<string, unknown>[] =>
    collectObjects(graph, []).filter((entity) => 'geo' in entity).map((entity) => entity.geo as Record<string, unknown>);

  test('storefront routes carry their office coordinates, the null storefront and the SAB route carry no geo, and the gate passes', () => {
    const { facts, gate } = runHandPlan('pass', ROUTES);
    for (const r of ROUTES) {
      const graph = facts[r.route].graph;
      const residual = (JSON.stringify(graph).match(TOKEN_PATTERN) ?? []).filter((t) => ['[LAT]', '[LONG]'].includes(t));
      expect(residual, 'residual geo tokens on ' + r.route).toEqual([]);
      const coordinates = coordinatesOf(r.office);
      const geo = geoOf(graph);
      if (coordinates === null) {
        expect(geo, r.route + ' carries no geo').toEqual([]);
      } else {
        expect(geo.length, r.route + ' carries geo').toBeGreaterThan(0);
        for (const g of geo) expect(g, r.route + ' geo equals ' + r.office).toMatchObject({ latitude: String(coordinates.latitude), longitude: String(coordinates.longitude) });
      }
    }
    expect(gate.status, 'gate stderr: ' + gate.stderr).toBe(0);
    expect(gate.stdout).toContain('schema-conformance: ok');
  });

  // Criterion 4: the re-recorded producer-local plan, whose only office is service-area, has no geo.
  test('the recorded producer-local plan binds no geo on any route (office-coordinates criterion 4)', () => {
    const record = yaml.load(fs.readFileSync(path.join(FIXTURES, 'family', 'plan', 'local', 'business', 'facts', 'office-coordinates.yaml'), 'utf8')) as { offices: { name: string; coordinates: Coordinates }[] };
    expect(record.offices.every((row) => row.coordinates === null)).toBe(true);
    for (const route of PLANNED_ROUTES) {
      expect(geoOf(PLAN.templates[PLAN.routes[route].template].graph), route + ' template carries no geo').toEqual([]);
      expect(geoOf(schemaFacts()[route].graph), route + ' injected graph carries no geo').toEqual([]);
    }
  });
});
