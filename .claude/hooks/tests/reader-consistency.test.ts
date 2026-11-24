/**
 * reader-consistency proof (brief-8, check.fix F3 round 2)
 *
 * Brief criterion 8: extraction batching, extraction, composition validation,
 * coverage, page assembly and architecture checks must consume the same member
 * set for the same compositions. Every reader is driven at its real machine
 * boundary against ONE committed fixture; mutations run on mkdtemp copies, so
 * committed fixtures stay immutable.
 *
 * Boundaries proven on the same fixture:
 *   1. Resolver: family-membership.ts check resolves families.service = M
 *      (decoy custom 'about' and secondary 'privacy' stay out of the family).
 *   2. Extraction batching: the documented transform resolver families ->
 *      _content-batch-assignments.yaml script_families work list ->
 *      extract-template-family.ts --members is replayed as data: the test
 *      writes the assignments YAML, reads back script_families, and feeds that
 *      member list to the extractor, which writes exactly M data files.
 *   3. Page assembly: project/src/data/service/_registry.ts is the MEMBERS-bound
 *      module whole-skill-default.md prescribes (listServiceSlugs bound to the
 *      resolved list, loadServiceBySlug on the import.meta.glob path). The test
 *      imports the committed module and asserts listServiceSlugs() == M.
 *   4. Coverage: verify-composition-coverage.js strict consumes pages[]
 *      through .page-map.json entries — declared members pass clean and an
 *      unbound leftover file (moved-away.json) is no defect (the pre-leaf
 *      stale-member rule is deleted: declared membership means the file can
 *      no longer stand in as family coverage).
 *   5. Architecture checks: checkCompositionParity + checkCustomPageFileStrategy
 *      (composition-checks.js, CJS) pass on the emitted page set resolved
 *      through .page-map.json; moving the emitted route file out from under
 *      its page-map source in a tmp copy breaks parity — the boundary reads
 *      the emitted route through the binding.
 *   6. Composition validation: validateCompositionRules (the same function the
 *      rules-fixture binary runs) is invoked on THIS fixture's parsed
 *      compositions: written sections keyed to a slug the composition never
 *      declared are ignored (validator scope is declared pages), while a
 *      declared stale page with an unmapped written section halts
 *      ORPHAN_SECTION.
 *   7. Deliberate divergences: a folder-scan registry (the old glob-enumeration
 *      pattern) returns M plus moved-away — the reader-consistency failure
 *      this proof exists to catch — and a member dropped from pages[] splits
 *      resolver/coverage as asserted.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { createRequire } from 'module';
import { afterEach, expect, test } from 'bun:test';
import yaml from 'js-yaml';

const require = createRequire(import.meta.url);

const repoRoot = path.resolve(import.meta.dir, '../../..');
const fixtureRoot = path.join(repoRoot, '.claude/hooks/tests/fixtures/reader-consistency');
const resolverScript = path.join(repoRoot, '.claude/skills/_shared/scripts/family-membership.ts');
const extractorScript = path.join(repoRoot, '.claude/skills/dev-build-astro/scripts/extract-template-family.ts');
const coverageScript = path.join(repoRoot, '.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js');
const rulesFixturesScript = path.join(repoRoot, '.claude/skills/design-create-compositions/scripts/verify-composition-rules-fixtures.js');
const archChecksPath = path.join(repoRoot, '.claude/skills/dev-build-astro/scripts/lib/architecture/composition-checks.js');
const registryModule = path.join(fixtureRoot, 'project/src/data/service/_registry.ts');

const MEMBERS = [
  'drain-cleaning',
  'leak-detection',
  'plumbing-repair',
  'sewer-repair',
  'water-heaters',
];
const STALE_MEMBER = 'moved-away';

interface RunResult { code: number; stdout: string; stderr: string }

interface ResolverOutput {
  families: Record<string, string[]>;
  custom: string[];
  secondary: string[];
}

interface ArchCheckResult { ok: boolean; message: string; files: string[] }

interface RulesFixture {
  compositions: Record<string, Record<string, unknown>>;
  writtenSections?: Record<string, string[]>;
}

interface ServiceRegistry { listServiceSlugs(): string[] }

const { checkCompositionParity, checkCustomPageFileStrategy } = require(archChecksPath) as {
  checkCompositionParity: (projectPath: string, compositionMapsPath: string, strict: boolean, componentLibraryPath?: string | null, mockupPath?: string | null) => ArchCheckResult;
  checkCustomPageFileStrategy: (projectPath: string, compositionMapsPath: string, componentLibraryPath?: string | null, mockupPath?: string | null) => ArchCheckResult;
};

// Requiring the module runs its fixture assertions once (its bottom runner is
// kept intact per the repair contract); the export is the same function.
const { validateCompositionRules } = require(rulesFixturesScript) as {
  validateCompositionRules: (fixture: RulesFixture) => string | null;
};

function run(cmd: string[]): RunResult {
  const proc = Bun.spawnSync(cmd, { cwd: repoRoot, stdout: 'pipe', stderr: 'pipe' });
  return { code: proc.exitCode ?? -1, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
}

const tmpDirs: string[] = [];
afterEach(() => {
  for (const d of tmpDirs.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});

// Committed fixtures are immutable: every mutation runs against a tmp copy.
function fixtureCopy(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'reader-consistency-'));
  tmpDirs.push(dir);
  fs.cpSync(fixtureRoot, dir, { recursive: true });
  return dir;
}

function check(compositionsDir: string): RunResult {
  return run(['bun', resolverScript, 'check',
    '--compositions', compositionsDir,
    '--writer-manifest', path.join(fixtureRoot, 'writer-manifest.yaml'),
    '--secondary', path.join(fixtureRoot, 'secondary.txt')]);
}

function resolveMembers(compositionsDir: string): ResolverOutput {
  const r = check(compositionsDir);
  if (r.code !== 0) throw new Error('resolver check failed: ' + r.stdout + r.stderr);
  return JSON.parse(r.stdout) as ResolverOutput;
}

function coverage(projectDir: string, compositionsDir: string): RunResult {
  return run(['node', coverageScript,
    '--project-path', projectDir,
    '--composition-maps-path', compositionsDir]);
}

function readComposition(rel: string): Record<string, unknown> {
  return JSON.parse(fs.readFileSync(path.join(fixtureRoot, 'compositions', rel), 'utf8')) as Record<string, unknown>;
}

test('resolver boundary: check resolves families.service to the exact member set', () => {
  const out = resolveMembers(path.join(fixtureRoot, 'compositions'));
  expect(out.families.service).toEqual(MEMBERS);
  // The decoy: writer page_type 'service' does not pull 'about' into the family.
  expect(out.custom).toEqual(['about']);
  expect(out.secondary).toEqual(['privacy']);
});

test('batching boundary: resolver families -> _content-batch-assignments.yaml script_families -> extractor --members', () => {
  const tmp = fixtureCopy();
  const resolved = resolveMembers(path.join(tmp, 'compositions'));

  // compute-content-batch-assignments.md: script_families maps each family
  // name to its resolved member unit_ids — the work list
  // extract-template-family.ts consumes, one run per family.
  const assignments = {
    config: { parallel_max: 5, units_per_agent_per_round: 8, total_pages: 7, total_agent_units: 3, total_batches: 1, phase: 'content-extraction' },
    script_families: resolved.families,
    batches: [{ batch_id: 1, unit_ids: ['about', 'privacy', 'drain-cleaning'], page_ids: ['about', 'privacy', 'drain-cleaning'], page_count: 3 }],
    rounds: [{ round_number: 1, batch_ids: [1], units_in_round: 3 }],
  };
  const assignmentsFile = path.join(tmp, '_content-batch-assignments.yaml');
  fs.writeFileSync(assignmentsFile, yaml.dump(assignments));

  const published = yaml.load(fs.readFileSync(assignmentsFile, 'utf8')) as {
    script_families: Record<string, string[]>;
  };
  expect(published.script_families.service).toEqual(MEMBERS);

  const membersFile = path.join(tmp, 'members.json');
  fs.writeFileSync(membersFile, JSON.stringify(published.script_families.service));
  const outDir = path.join(tmp, 'extracted');
  // extract-template-family requires the media/component maps; the fixture has
  // no media wiring, so an empty-map stub satisfies the required flag.
  const siteMediaMap = path.join(tmp, 'site-media-map.json');
  fs.writeFileSync(siteMediaMap, JSON.stringify({
    $schema: 'site-media-map-v1', entries: {}, video_groups: {}, files: {},
  }));

  const r = run(['bun', extractorScript,
    '--family', 'service',
    '--composition', path.join(tmp, 'compositions/templates/service.json'),
    '--members', membersFile,
    '--writer-manifest', path.join(fixtureRoot, 'writer-manifest.yaml'),
    '--writer', fixtureRoot,
    '--site-media-map', siteMediaMap,
    '--component-map', path.join(fixtureRoot, 'project/component-library/_component-map.json'),
    '--out', outDir]);
  expect(r.code === 0, 'extractor exited ' + r.code + ': ' + r.stdout + r.stderr).toBe(true);

  const dataDir = path.join(outDir, 'src', 'data', 'service');
  const written = fs.readdirSync(dataDir).sort();
  // Exactly M: the decoy custom 'about' and every non-member are absent.
  expect(written).toEqual(MEMBERS.map((m) => m + '.json'));
  // The committed project data files ARE this extractor output (byte-equal),
  // so the coverage and assembly runs below consume the same artifacts.
  for (const member of MEMBERS) {
    const extracted = fs.readFileSync(path.join(dataDir, member + '.json'), 'utf8');
    const committed = fs.readFileSync(
      path.join(fixtureRoot, 'project', 'src', 'data', 'service', member + '.json'), 'utf8');
    expect(extracted, member + ' extractor output drifted from committed fixture').toBe(committed);
  }
});

test('assembly boundary: committed _registry.ts listServiceSlugs enumerates exactly the resolver set', async () => {
  const resolved = resolveMembers(path.join(fixtureRoot, 'compositions'));
  // The registry is a plain TS module — Bun imports it directly, the same
  // module the emitted [...slug].astro getStaticPaths calls.
  const registry = await import(registryModule) as ServiceRegistry;
  expect(registry.listServiceSlugs()).toEqual(resolved.families.service);
  // The emitted route consumes the registry the documented way.
  const route = fs.readFileSync(
    path.join(fixtureRoot, 'project/src/pages/services/[...slug].astro'), 'utf8');
  expect(route).toContain("from '../../data/service/_registry'");
  expect(route).toContain('getStaticPaths');
});

test('architecture boundary: composition checks pass on the emitted page set and fail when the route moves', () => {
  const tmp = fixtureCopy();
  const project = path.join(tmp, 'project');
  const compositions = path.join(tmp, 'compositions');
  const library = path.join(project, 'component-library');

  const parity = checkCompositionParity(project, compositions, true, library, null);
  expect(parity.ok, 'composition parity rejected the good fixture: ' + JSON.stringify(parity.files)).toBe(true);
  const strategy = checkCustomPageFileStrategy(project, compositions, library, null);
  expect(strategy.ok, 'custom page file strategy rejected the good fixture: ' + JSON.stringify(strategy.files)).toBe(true);

  // Divergence on a second tmp copy: the emitted route file is moved out from
  // under its .page-map.json source — parity must fail through the bound
  // route file, proving the check consumes the emitted page set through the
  // map rather than a folder scan.
  const tmp2 = fixtureCopy();
  fs.renameSync(
    path.join(tmp2, 'project', 'src', 'pages', 'services'),
    path.join(tmp2, 'project', 'src', 'pages', 'service2'));
  const broken = checkCompositionParity(path.join(tmp2, 'project'), path.join(tmp2, 'compositions'), true, path.join(tmp2, 'project', 'component-library'), null);
  expect(broken.ok, 'parity passed with the family route moved: ' + JSON.stringify(broken.files)).toBe(false);
  expect(broken.files.length, 'moving the route file produced no finding').toBeGreaterThan(0);
});

test('coverage boundary: pages[] member files pass through page-map bindings; an unbound file is no defect', () => {
  const tmp = fixtureCopy();
  const project = path.join(tmp, 'project');
  const compositions = path.join(tmp, 'compositions');
  const serviceDir = path.join(project, 'src', 'data', 'service');

  // moved-away.json stays on disk unbound by any page-map entry: under
  // declared membership an unbound file cannot stand in as family coverage,
  // so it is no defect and coverage passes on exactly the member bindings.
  const pass = coverage(project, compositions);
  expect(pass.code, 'coverage failed on the bound member set: ' + pass.stdout + pass.stderr).toBe(0);
  expect(pass.stdout).not.toContain('stale member data file');
  expect(fs.readdirSync(serviceDir).filter((f) => !f.startsWith('_')).sort())
    .toEqual([...MEMBERS, STALE_MEMBER].map((m) => m + '.json').sort());
});

test('composition validation boundary: validateCompositionRules consumes this fixture', () => {
  const service = readComposition('templates/service.json');
  const about = readComposition('custom/about.json');

  // Clean run: every slug listed in writtenSections carries all writer sources
  // its composition declares (hero + body for template members, hero + cta for
  // about), and each source is consumed -> no halt.
  const clean: RulesFixture = {
    compositions: { 'templates/service.json': service, 'custom/about.json': about },
    writtenSections: {
      'drain-cleaning': ['hero', 'body'],
      'plumbing-repair': ['hero', 'body'],
      'sewer-repair': ['hero', 'body'],
      'about': ['hero', 'cta'],
    },
  };
  expect(validateCompositionRules(clean)).toBeNull();

  // The validator's scope is declared pages: a written section keyed to the
  // stale slug — present on disk but absent from pages[] — is not consumed.
  const staleKeyedOnly: RulesFixture = {
    compositions: { 'templates/service.json': service, 'custom/about.json': about },
    writtenSections: { [STALE_MEMBER]: ['hero'] },
  };
  expect(validateCompositionRules(staleKeyedOnly)).toBeNull();

  // Members writing unmapped sections are still caught for declared pages.
  const unmappedMemberWrite: RulesFixture = {
    compositions: { 'templates/service.json': service, 'custom/about.json': about },
    writtenSections: { 'drain-cleaning': ['hero', 'moved-away'] },
  };
  expect(validateCompositionRules(unmappedMemberWrite))
    .toBe('ORPHAN_SECTION: drain-cleaning, moved-away');

  // The same writtenSections entry halts once the composition declares the
  // stale page: a custom composition claims page /moved-away/ (this fixture's
  // about.json shape re-pointed at the stale route), so its written 'hero'
  // — not among that composition's content_source values — is an orphan.
  const declaredStale: RulesFixture = {
    compositions: {
      'templates/service.json': service,
      'custom/about.json': about,
      'custom/moved-away.json': {
        ...about,
        page: '/moved-away/',
        sections: [
          { order: 1, component: 'comp-section-cta', shape: 'cta', content_source: 'cta' },
        ],
      },
    },
    writtenSections: { [STALE_MEMBER]: ['hero'] },
  };
  expect(validateCompositionRules(declaredStale)).toBe('ORPHAN_SECTION: moved-away, hero');
});

test('composition validation binary: committed fixture runner stays green', () => {
  const r = run(['bun', rulesFixturesScript]);
  expect(r.code === 0, 'rules fixture binary failed: ' + r.stdout + r.stderr).toBe(true);
  expect(r.stdout).toContain('PASS pages-required-negative');
});

test('reader divergence: a folder-scan registry adds the stale member and splits from the resolver set', async () => {
  const tmp = fixtureCopy();
  const resolved = resolveMembers(path.join(tmp, 'compositions'));

  // The pre-contract enumeration pattern (folder glob), written beside the
  // committed registry in the tmp copy: it counts moved-away.json because it
  // derives membership from the data folder instead of the resolved list.
  const divergedRegistry = path.join(tmp, 'project/src/data/service/_registry-folder-scan.ts');
  fs.writeFileSync(divergedRegistry, [
    "import { readdirSync } from 'node:fs';",
    "import { join } from 'node:path';",
    '',
    'export function listServiceSlugs(): string[] {',
    '  return readdirSync(import.meta.dir)',
    "    .filter((f) => f.endsWith('.json'))",
    '    .map((f) => f.replace(/\.json$/, \'\'))',
    '    .sort();',
    '}',
    '',
  ].join('\n'));

  const diverged = await import(divergedRegistry) as ServiceRegistry;
  const folderSlugs = diverged.listServiceSlugs();
  // The consistency failure the reader contract must catch: the folder-derived
  // set contains the stale member the resolver set excludes.
  expect(folderSlugs).toEqual([...MEMBERS.slice(0, 2), STALE_MEMBER, ...MEMBERS.slice(2)]);
  expect(folderSlugs).not.toEqual(resolved.families.service);

  // The committed MEMBERS-bound registry does match the resolver set.
  const committed = await import(registryModule) as ServiceRegistry;
  expect(committed.listServiceSlugs()).toEqual(resolved.families.service);
});

test('deliberate divergence: dropping a member from pages[] splits the reader sets', () => {
  const tmp = fixtureCopy();
  const compositions = path.join(tmp, 'compositions');
  const serviceJson = path.join(compositions, 'templates/service.json');
  const composition = JSON.parse(fs.readFileSync(serviceJson, 'utf8')) as { pages: string[]; pageCount: number };
  composition.pages = composition.pages.filter((p) => p !== 'sewer-repair');
  composition.pageCount = composition.pages.length;
  fs.writeFileSync(serviceJson, JSON.stringify(composition, null, 2) + '\n');

  // The resolver now sees a written census page with no assignment.
  const r = check(compositions);
  expect(r.code, 'resolver accepted mutated pages[]: ' + r.stdout + r.stderr).toBe(1);
  const errors = JSON.parse(r.stdout) as { error: string; unit: string }[];
  expect(errors.map((e) => [e.error, e.unit])).toEqual([['UNASSIGNED_PAGE', 'sewer-repair']]);

  // Coverage reads the same mutated pages[] against the page-map: the
  // sewer-repair binding still exists but is no longer a declared member,
  // so no member data-file check fails for it — the split between readers
  // is caught by the resolver's UNASSIGNED_PAGE above, while coverage now
  // passes because a member entry outside pages[] is not a coverage finding.
  const diverged = coverage(path.join(tmp, 'project'), compositions);
  expect(diverged.code, 'coverage should accept a bound non-member entry: ' + diverged.stdout).toBe(0);
});
