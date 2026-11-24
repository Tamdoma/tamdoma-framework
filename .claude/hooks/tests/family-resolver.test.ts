/**
 * family-membership resolver test (composition spine)
 *
 * Drives the real family-membership.ts CLI through Bun.spawnSync against the
 * committed composition-spine fixture pack. One check run per case proves the
 * numbered acceptance criteria: the happy spine resolves families/custom/
 * secondary with the stopsol decoy and generated-404 exclusions, each named
 * failure exits 1 with one {error, unit, producer, detail} object per failing
 * unit, the moved fixture keeps membership on the new family only, and the
 * oversized manifest's serialized work.items refuses batch-lane fit.
 *
 * Pure read: no writes, no network.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { expect, test } from 'bun:test';
import { loadCompositions, loadSecondary, loadWriterManifest, resolveFamilies } from '../../skills/_shared/scripts/family-membership';
import type { AssignmentError } from '../../skills/_shared/scripts/family-membership';

const repoRoot = path.resolve(__dirname, '../../..');
const script = path.join(repoRoot, '.claude/skills/_shared/scripts/family-membership.ts');
const batchLane = path.join(repoRoot, '.claude/skills/_shared/scripts/batch-lane.ts');
const fixtureRoot = path.join(repoRoot, '.claude/hooks/tests/fixtures/composition-spine');

interface RunResult { code: number; stdout: string; stderr: string }

function run(cmd: string[]): RunResult {
  const proc = Bun.spawnSync(cmd, { cwd: repoRoot, stdout: 'pipe', stderr: 'pipe', env: { ...process.env } });
  return { code: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
}

function check(dir: string): RunResult {
  return run(['bun', script, 'check',
    '--compositions', path.join(dir, 'compositions'),
    '--writer-manifest', path.join(dir, 'writer-manifest.yaml'),
    '--secondary', path.join(dir, 'secondary.txt')]);
}

interface Sets { families: Record<string, string[]>; custom: string[]; secondary: string[]; status: string[] }

function parseErrors(r: RunResult): AssignmentError[] {
  const errors = JSON.parse(r.stdout) as AssignmentError[];
  for (const e of errors) {
    expect(typeof e.error === 'string' && e.error !== '', 'error field').toBe(true);
    expect(typeof e.unit === 'string' && e.unit !== '', 'unit field on ' + e.error).toBe(true);
    expect(['composer', 'planner', 'writer'].includes(e.producer), 'producer field on ' + e.error).toBe(true);
    expect(typeof e.detail === 'string' && e.detail !== '', 'detail field on ' + e.error).toBe(true);
  }
  return errors;
}

test('happy spine resolves the service family, one custom and one secondary unit', () => {
  const r = check(path.join(fixtureRoot, 'happy'));
  expect(r.code === 0, 'check exited ' + r.code + ': ' + r.stderr).toBe(true);
  const out = JSON.parse(r.stdout) as Sets;
  expect(out.families.service).toEqual([
    'drain-cleaning', 'leak-detection', 'plumbing-repair', 'sewer-repair', 'water-heaters',
  ]);
  expect(out.custom).toEqual(['about']);
  expect(out.secondary).toEqual(['privacy']);
  expect(out.status).toEqual(['form-error', 'thank-you']);
});

test('stopsol decoy: page_type matching the family type does not make a custom page a member', () => {
  const dir = path.join(fixtureRoot, 'happy');
  const result = resolveFamilies({
    compositions: loadCompositions(path.join(dir, 'compositions')),
    writerManifest: loadWriterManifest(path.join(dir, 'writer-manifest.yaml')),
    secondaryUnitIds: loadSecondary(path.join(dir, 'secondary.txt')),
  });
  if (result.ok === false) throw new Error('expected ok, got ' + JSON.stringify(result.errors));
  // about carries writer page_type: service yet stays custom — page_type never
  // decides membership.
  expect(result.custom).toContain('about');
  expect(result.families.service).not.toContain('about');
});

test('generated 404 census entry is excluded from assignment checks and output sets', () => {
  const r = check(path.join(fixtureRoot, 'happy'));
  expect(r.code === 0, 'check exited ' + r.code + ': ' + r.stderr).toBe(true);
  const out = JSON.parse(r.stdout) as Sets;
  const all = [...out.custom, ...out.secondary, ...Object.values(out.families).flat()];
  expect(all).not.toContain('sitemap-404');
});

const NEGATIVES: { dir: string; errors: [string, string][] }[] = [
  { dir: 'family-member-no-writer-page', errors: [['FAMILY_MEMBER_NO_WRITER_PAGE', 'ghost-page']] },
  { dir: 'unassigned-page', errors: [['UNASSIGNED_PAGE', 'not-found']] },
  { dir: 'unit-no-artifact-no-assignment', errors: [['UNIT_NO_ARTIFACT_NO_ASSIGNMENT', 'missing-page']] },
  { dir: 'status-unit-no-artifact', errors: [['UNIT_NO_ARTIFACT', 'thank-you']] },
  { dir: 'page-in-two-families', errors: [['PAGE_IN_TWO_FAMILIES', 'contested-page']] },
  { dir: 'custom-and-family', errors: [['CUSTOM_AND_FAMILY', 'claimed-twice']] },
  { dir: 'duplicate-unit-id', errors: [['DUPLICATE_UNIT_ID', 'dup-unit']] },
  {
    dir: 'duplicate-route',
    errors: [['DUPLICATE_ROUTE', 'page-a'], ['DUPLICATE_ROUTE', 'page-b']],
  },
  {
    dir: 'duplicate-route-trailing',
    errors: [
      ['DUPLICATE_ROUTE', 'page-a'], ['DUPLICATE_ROUTE', 'page-b'],
      ['DUPLICATE_ROUTE', 'root-a'], ['DUPLICATE_ROUTE', 'root-b'],
    ],
  },
  { dir: 'empty-family', errors: [['EMPTY_FAMILY', 'service']] },
];

for (const c of NEGATIVES) {
  test('negative ' + c.dir + ' fails with only the expected error objects', () => {
    const r = check(path.join(fixtureRoot, 'negative', c.dir));
    expect(r.code === 1, 'check exited ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(true);
    const errors = parseErrors(r);
    expect(errors.map((e) => [e.error, e.unit])).toEqual(c.errors);
  });
}

test('duplicate-route-trailing detail names both raw routes', () => {
  const r = check(path.join(fixtureRoot, 'negative', 'duplicate-route-trailing'));
  expect(r.code).toBe(1);
  const errors = parseErrors(r);
  for (const e of errors.filter((x) => x.unit.startsWith('page-'))) {
    expect(e.detail, 'detail names the trailing-slash route').toContain('/dup/');
    expect(e.detail, 'detail names the bare route').toMatch(/\/dup(?![\w/])/);
  }
  for (const e of errors.filter((x) => x.unit.startsWith('root-'))) {
    expect(e.detail, 'detail names the double-slash root').toContain('//');
    expect(e.detail, 'detail names the bare root').toMatch(/\/(?!\w)/);
  }
});

test('route forms that differ only in case, .html or /index are not folded', () => {
  const r = check(path.join(fixtureRoot, 'route-forms-distinct'));
  expect(r.code === 0, 'check exited ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(true);
});

test('unassigned-page fixture is also the markerless-404 case', () => {
  const r = check(path.join(fixtureRoot, 'negative', 'unassigned-page'));
  expect(r.code).toBe(1);
  const errors = parseErrors(r);
  // no generated: marker, existing artifact -> UNASSIGNED_PAGE (not the
  // no-artifact error and not skipped).
  expect(errors).toHaveLength(1);
  expect(errors[0]?.error).toBe('UNASSIGNED_PAGE');
  expect(errors[0]?.unit).toBe('not-found');
});

test('moved member lists under the new family only', () => {
  const r = check(path.join(fixtureRoot, 'moved'));
  expect(r.code === 0, 'check exited ' + r.code + ': ' + r.stderr).toBe(true);
  const out = JSON.parse(r.stdout) as Sets;
  expect(out.families.service).toEqual(['drain-cleaning', 'water-heaters']);
  expect(out.families.location).toEqual(['plumbing-repair']);
});

// template-family-key (#744): a family is one template file, keyed by its
// basename; templateType stays a label. Two files sharing a type must
// resolve to two families and a page in both must name both file keys.
function cloneHappyWithSecondServiceFile(contested: string | null): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'family-key-'));
  fs.cpSync(path.join(fixtureRoot, 'happy'), dir, { recursive: true });
  const templates = path.join(dir, 'compositions', 'templates');
  const service = JSON.parse(fs.readFileSync(path.join(templates, 'service.json'), 'utf8')) as { pages: string[] };
  if (contested !== null) service.pages = [...service.pages, contested];
  fs.writeFileSync(path.join(templates, 'service.json'), JSON.stringify(service, null, 2) + '\n');
  fs.writeFileSync(path.join(templates, 'service-north.json'), JSON.stringify({
    $schema: 'template-composition-v1',
    templateType: 'SERVICE',
    pageCount: contested === null ? 2 : 3,
    pages: contested === null ? ['buffalo-ny', 'rochester-ny'] : ['buffalo-ny', 'rochester-ny', contested],
    chrome: { header: 'site-header', footer: 'site-footer', sidebar: null, breadcrumbs: null },
    contentArea: { sections: [] },
  }, null, 2) + '\n');
  const manifest = path.join(dir, 'writer-manifest.yaml');
  let yaml = fs.readFileSync(manifest, 'utf8');
  for (const unit of ['buffalo-ny', 'rochester-ny', ...(contested === null ? [] : [contested])]) {
    yaml += [
      `  - unit_id: ${unit}`,
      '    unit_type: service-page',
      `    path: content/${unit}.md`,
      `    route: /${unit}/`,
      '    status: complete',
      '    page_type: service',
    ].join('\n') + '\n';
    fs.writeFileSync(path.join(dir, 'content', unit + '.md'), '# ' + unit + '\n');
  }
  fs.writeFileSync(manifest, yaml);
  return dir;
}

test('two template files sharing one templateType resolve to two families keyed by file basename', () => {
  const dir = cloneHappyWithSecondServiceFile(null);
  try {
    const r = check(dir);
    expect(r.code === 0, 'check exited ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(true);
    const out = JSON.parse(r.stdout) as Sets;
    expect(Object.keys(out.families).sort()).toEqual(['service', 'service-north']);
    expect(out.families['service-north']).toEqual(['buffalo-ny', 'rochester-ny']);
    expect(out.families['service']).toEqual([
      'drain-cleaning', 'leak-detection', 'plumbing-repair', 'sewer-repair', 'water-heaters',
    ]);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('a page in two files sharing one templateType fails PAGE_IN_TWO_FAMILIES naming both file keys', () => {
  const dir = cloneHappyWithSecondServiceFile('contested-page');
  try {
    const r = check(dir);
    expect(r.code === 1, 'check exited ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(true);
    const errors = parseErrors(r);
    const hit = errors.find((e) => e.unit === 'contested-page' && e.error === 'PAGE_IN_TWO_FAMILIES');
    expect(hit, 'PAGE_IN_TWO_FAMILIES on contested-page: ' + r.stdout).toBeDefined();
    // Both file keys as distinct values: 'service' inside 'service-north'
    // must not satisfy the assertion, so the families list is matched as the
    // exact two keys — a lone 'service-north' fails.
    expect(hit?.detail?.endsWith('families service service-north'), 'detail names service and service-north as distinct keys: ' + hit?.detail).toBe(true);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('oversized template members[] refuses batch-lane fit with a reason= line', () => {
  const dir = path.join(fixtureRoot, 'oversized');
  const r = run(['bun', batchLane, 'fit',
    path.join(dir, 'manifest.yaml'),
    path.join(dir, '_batch-assignments.candidate.yaml'),
    'design-compose-batch']);
  expect(r.code).not.toBe(0);
  const m = /reason=(\S+).*pages_needed=\d+ max_pages=10/.exec(r.stderr);
  expect(m !== null, 'no reason= refusal line in stderr: ' + r.stderr).toBe(true);
  expect(['context-over-limit', 'unit-over-limit']).toContain(m?.[1] ?? '');
});

// ---------------------------------------------------------------------------
// template-files-are-stems: when <compositions>/manifest.yaml holds the
// planner manifest with a non-null wireframe_path, check resolves each
// template's members' stems through the shared wireframe reader and refuses a
// template spanning stems, two template files sharing one stem, an unclaimed
// file not named its stem, a member with no resolvable route, and a manifest
// whose wireframe_path values are malformed, disagree, or point at no set.
// Every case builds its dir in tmpdir with the committed stem-set wireframes.
// ---------------------------------------------------------------------------

const stemSet = path.join(fixtureRoot, 'wireframes', 'stem-set');
const SERVICE_MEMBERS = ['drain-cleaning', 'leak-detection', 'plumbing-repair', 'sewer-repair', 'water-heaters'];
const LOCATION_MEMBERS = ['buffalo-ny', 'rochester-ny'];
const LOCATION_ROUTES: Record<string, string> = { 'buffalo-ny': '/buffalo-ny/', 'rochester-ny': '/rochester-ny/' };

const templateJson = (templateType: string, pages: string[]): string => JSON.stringify({
  $schema: 'template-composition-v1',
  templateType,
  pageCount: pages.length,
  pages,
  chrome: { header: 'site-header', footer: 'site-footer', sidebar: null, breadcrumbs: null },
  contentArea: { sections: [] },
}, null, 2) + '\n';

interface PlannerUnit { unit_id: string; path: string; wireframe_path: string | null }

// Builds a compositions dir whose writer census is happy's units plus the two
// service-location pages, with content files written so no artifact error
// fires. `templates` maps file key to [templateType, member unit_ids].
function stemDir(files: Record<string, [string, string[]]>, planner: PlannerUnit[] | null, routes?: Record<string, string | null>): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'family-stem-'));
  fs.cpSync(path.join(fixtureRoot, 'happy'), dir, { recursive: true });
  const templates = path.join(dir, 'compositions', 'templates');
  for (const [key, [templateType, pages]] of Object.entries(files)) {
    fs.writeFileSync(path.join(templates, key + '.json'), templateJson(templateType, pages));
  }
  let yaml = fs.readFileSync(path.join(dir, 'writer-manifest.yaml'), 'utf8');
  for (const unit of LOCATION_MEMBERS) {
    const route = routes?.[unit] !== undefined ? routes[unit] : LOCATION_ROUTES[unit];
    yaml += [
      `  - unit_id: ${unit}`,
      '    unit_type: service-location-page',
      `    path: content/${unit}.md`,
      `    route: ${route === null ? 'null' : route}`,
      '    status: complete',
      '    page_type: service-location',
    ].join('\n') + '\n';
    fs.writeFileSync(path.join(dir, 'content', unit + '.md'), '# ' + unit + '\n');
  }
  fs.writeFileSync(path.join(dir, 'writer-manifest.yaml'), yaml);
  if (planner !== null) {
    fs.writeFileSync(path.join(dir, 'compositions', 'manifest.yaml'), [
      'blueprint: fixture-blueprint',
      'skill: design-create-compositions',
      'status: in_progress',
      'units:',
      ...planner.flatMap((u) => [
        `  - unit_id: ${u.unit_id}`,
        '    unit_type: ' + (u.path.startsWith('templates/') ? 'template' : 'custom'),
        `    path: ${u.path}`,
        `    wireframe_path: ${u.wireframe_path === null ? 'null' : '"' + u.wireframe_path + '"'}`,
      ]),
      '',
    ].join('\n'));
  }
  return dir;
}

const serviceUnit: PlannerUnit = { unit_id: 'service', path: 'templates/service.json', wireframe_path: path.join(stemSet, 'wireframes', 'service.md') };
const locationUnit = (key: string): PlannerUnit => ({ unit_id: key, path: 'templates/' + key + '.json', wireframe_path: path.join(stemSet, 'wireframes', 'service-location.md') });
const standardPlanner = (key: string): PlannerUnit[] => [serviceUnit, locationUnit(key),
  { unit_id: 'about', path: 'custom/about.json', wireframe_path: path.join(stemSet, 'wireframes', 'about.md') }];

test('stem gate: manifest + one file per stem prints the same output as the manifest-less dir', () => {
  const withManifest = stemDir({
    service: ['SERVICE', SERVICE_MEMBERS],
    location: ['SERVICE-LOCATION', LOCATION_MEMBERS],
  }, standardPlanner('location'));
  const noManifest = stemDir({
    service: ['SERVICE', SERVICE_MEMBERS],
    location: ['SERVICE-LOCATION', LOCATION_MEMBERS],
  }, null);
  try {
    const a = check(path.join(withManifest, ''));
    const b = check(path.join(noManifest, ''));
    expect(a.code, 'with manifest exited ' + a.code + ': ' + a.stdout + a.stderr).toBe(0);
    expect(b.code, 'without manifest exited ' + b.code + ': ' + b.stdout + b.stderr).toBe(0);
    expect(a.stdout, 'manifest changes the resolved output').toBe(b.stdout);
    const out = JSON.parse(a.stdout) as Sets;
    expect(out.families.location).toEqual(LOCATION_MEMBERS);
    expect(out.families.service).toEqual([...SERVICE_MEMBERS].sort());
  } finally {
    fs.rmSync(withManifest, { recursive: true, force: true });
    fs.rmSync(noManifest, { recursive: true, force: true });
  }
});

test('stem gate: accepts a stem-named template without a planner claim', () => {
  const dir = stemDir({
    'service': ['SERVICE', SERVICE_MEMBERS],
    'service-location': ['SERVICE-LOCATION', LOCATION_MEMBERS],
  }, [serviceUnit]);
  try {
    const r = check(dir);
    expect(r.code, r.stdout + r.stderr).toBe(0);
    const out = JSON.parse(r.stdout) as Sets;
    expect(out.families['service-location']).toEqual(LOCATION_MEMBERS);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('stem gate: buffalo split into two files fails naming both files and the stem', () => {
  const dir = stemDir({
    'service': ['SERVICE', SERVICE_MEMBERS],
    'service-location': ['SERVICE-LOCATION', ['buffalo-ny']],
    'service-location-7': ['SERVICE-LOCATION', ['rochester-ny']],
  }, standardPlanner('service-location'));
  try {
    const r = check(dir);
    expect(r.code, 'check exited ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(1);
    const errors = parseErrors(r);
    const hit = errors.find((e) => e.error === 'STEM_IN_TWO_TEMPLATES');
    expect(hit, 'STEM_IN_TWO_TEMPLATES error in ' + r.stdout).toBeDefined();
    expect(hit?.unit).toBe('service-location');
    expect(hit?.detail).toContain('service-location.json');
    expect(hit?.detail).toContain('service-location-7.json');
    expect(hit?.detail).toContain('service-location');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('stem gate: one service-location-7.json holding the family fails naming its key and stem', () => {
  const dir = stemDir({
    'service': ['SERVICE', SERVICE_MEMBERS],
    'service-location-7': ['SERVICE-LOCATION', LOCATION_MEMBERS],
  }, standardPlanner('service-location'));
  try {
    const r = check(dir);
    expect(r.code, 'check exited ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(1);
    const errors = parseErrors(r);
    const hit = errors.find((e) => e.error === 'TEMPLATE_KEY_NOT_STEM' && e.unit === 'service-location-7');
    expect(hit, 'TEMPLATE_KEY_NOT_STEM on service-location-7 in ' + r.stdout).toBeDefined();
    expect(hit?.detail).toContain('service-location-7');
    expect(hit?.detail).toContain('service-location');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('stem gate: an unclaimed renamed file fails even when templateType names it', () => {
  const dir = stemDir({
    'service': ['SERVICE', SERVICE_MEMBERS],
    'service-location-7': ['SERVICE-LOCATION-7', LOCATION_MEMBERS],
  }, standardPlanner('service-location'));
  try {
    const r = check(dir);
    expect(r.code, 'check exited ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(1);
    const errors = parseErrors(r);
    expect(errors.some((e) => e.error === 'TEMPLATE_KEY_NOT_STEM' && e.unit === 'service-location-7'),
      'templateType cannot rename an unclaimed file: ' + r.stdout).toBe(true);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('stem gate: template whose members span two stems fails naming the template and both stems', () => {
  const dir = stemDir({
    'service': ['SERVICE', [...SERVICE_MEMBERS, 'buffalo-ny']],
    'service-location': ['SERVICE-LOCATION', ['rochester-ny']],
  }, standardPlanner('service-location'));
  try {
    const r = check(dir);
    expect(r.code, 'check exited ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(1);
    const errors = parseErrors(r);
    const hit = errors.find((e) => e.error === 'FAMILY_SPLIT_STEMS' && e.unit === 'service');
    expect(hit, 'FAMILY_SPLIT_STEMS on service in ' + r.stdout).toBeDefined();
    expect(hit?.detail).toContain('service');
    expect(hit?.detail).toContain('service-location');
    expect(errors.some((e) => e.error === 'STEM_IN_TWO_TEMPLATES' && e.unit === 'service-location'),
      'rochester alone does not share its stem: ' + r.stdout).toBe(false);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('stem gate: member with null route fails naming the member and route', () => {
  const dir = stemDir({
    'service': ['SERVICE', SERVICE_MEMBERS],
    'service-location': ['SERVICE-LOCATION', LOCATION_MEMBERS],
  }, standardPlanner('service-location'), { 'buffalo-ny': null });
  try {
    const r = check(dir);
    expect(r.code, 'check exited ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(1);
    const errors = parseErrors(r);
    const hit = errors.find((e) => e.error === 'MEMBER_NO_STEM' && e.unit === 'buffalo-ny');
    expect(hit, 'MEMBER_NO_STEM on buffalo-ny in ' + r.stdout).toBeDefined();
    expect(hit?.detail).toContain('buffalo-ny');
    expect(hit?.detail).toMatch(/null/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('stem gate: member route with no stem brief fails naming the member and route', () => {
  const dir = stemDir({
    'service': ['SERVICE', SERVICE_MEMBERS],
    'service-location': ['SERVICE-LOCATION', LOCATION_MEMBERS],
  }, standardPlanner('service-location'), { 'buffalo-ny': '/nowhere/' });
  try {
    const r = check(dir);
    expect(r.code, 'check exited ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(1);
    const errors = parseErrors(r);
    const hit = errors.find((e) => e.error === 'MEMBER_NO_STEM' && e.unit === 'buffalo-ny');
    expect(hit, 'MEMBER_NO_STEM on buffalo-ny in ' + r.stdout).toBeDefined();
    expect(hit?.detail).toContain('buffalo-ny');
    expect(hit?.detail).toContain('/nowhere/');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('stem gate: two wireframe roots fails naming both', () => {
  const dir = stemDir({
    'service': ['SERVICE', SERVICE_MEMBERS],
    'service-location': ['SERVICE-LOCATION', LOCATION_MEMBERS],
  }, null);
  try {
    const altRoot = path.join(dir, 'alt-wireframes');
    fs.cpSync(stemSet, altRoot, { recursive: true });
    const altPath = path.join(altRoot, 'wireframes', 'service-location.md');
    fs.writeFileSync(path.join(dir, 'compositions', 'manifest.yaml'), [
      'blueprint: fixture-blueprint',
      'skill: design-create-compositions',
      'status: in_progress',
      'units:',
      '  - unit_id: service',
      '    unit_type: template',
      '    path: templates/service.json',
      `    wireframe_path: "${serviceUnit.wireframe_path}"`,
      '  - unit_id: service-location',
      '    unit_type: template',
      '    path: templates/service-location.json',
      `    wireframe_path: "${altPath}"`,
      '',
    ].join('\n'));
    const r = check(dir);
    expect(r.code, 'check exited ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(1);
    const errors = parseErrors(r);
    const hit = errors.find((e) => e.error === 'WIREFRAME_ROOTS_DISAGREE');
    expect(hit, 'WIREFRAME_ROOTS_DISAGREE in ' + r.stdout).toBeDefined();
    expect(hit?.detail).toContain(stemSet);
    expect(hit?.detail).toContain(altRoot);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('stem gate: wireframe_path not of the wireframes/<name>.md form fails naming the path', () => {
  const bad = path.join(stemSet, 'service.md');
  const dir = stemDir({
    'service': ['SERVICE', SERVICE_MEMBERS],
    'service-location': ['SERVICE-LOCATION', LOCATION_MEMBERS],
  }, [
    { unit_id: 'service', path: 'templates/service.json', wireframe_path: bad },
    locationUnit('service-location'),
  ]);
  try {
    const r = check(dir);
    expect(r.code, 'check exited ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(1);
    const errors = parseErrors(r);
    const hit = errors.find((e) => e.error === 'WIREFRAME_PATH_INVALID' && e.unit === 'service');
    expect(hit, 'WIREFRAME_PATH_INVALID on service in ' + r.stdout).toBeDefined();
    expect(hit?.detail).toContain(bad);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('stem gate: reports malformed non-null wireframe declarations', () => {
  const trailingSlash = path.join(stemSet, 'wireframes', 'service.md') + '/';
  const dir = stemDir({
    'service': ['SERVICE', SERVICE_MEMBERS],
    'service-location': ['SERVICE-LOCATION', LOCATION_MEMBERS],
  }, [
    ...standardPlanner('service-location'),
    { unit_id: 'empty-path', path: 'custom/empty-path.json', wireframe_path: '' },
    { unit_id: 'trailing-slash', path: 'custom/trailing-slash.json', wireframe_path: trailingSlash },
  ]);
  try {
    fs.appendFileSync(path.join(dir, 'compositions', 'manifest.yaml'),
      '  - unit_id: numeric-path\n    path: custom/numeric-path.json\n    wireframe_path: 42\n');
    const r = check(dir);
    expect(r.code, r.stdout + r.stderr).toBe(1);
    const errors = parseErrors(r).filter((e) => e.error === 'WIREFRAME_PATH_INVALID');
    expect(errors.map((e) => e.unit)).toEqual(['empty-path', 'numeric-path', 'trailing-slash']);
    expect(errors[0]!.detail).toContain("''");
    expect(errors[1]!.detail).toContain('42');
    expect(errors[2]!.detail).toContain(trailingSlash);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('stem gate: wireframe root holding no readable set fails naming the path', () => {
  const badRoot = path.join(os.tmpdir(), 'no-such-wireframes');
  const bad = path.join(badRoot, 'wireframes', 'service.md');
  const dir = stemDir({
    'service': ['SERVICE', SERVICE_MEMBERS],
    'service-location': ['SERVICE-LOCATION', LOCATION_MEMBERS],
  }, [
    { unit_id: 'service', path: 'templates/service.json', wireframe_path: bad },
    { unit_id: 'service-location', path: 'templates/service-location.json', wireframe_path: path.join(badRoot, 'wireframes', 'service-location.md') },
  ]);
  try {
    const r = check(dir);
    expect(r.code, 'check exited ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(1);
    const errors = parseErrors(r);
    const hit = errors.find((e) => e.error === 'WIREFRAME_PATH_INVALID' && e.unit === 'service');
    expect(hit, 'WIREFRAME_PATH_INVALID on service in ' + r.stdout).toBeDefined();
    expect(hit?.detail).toContain(bad);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('stem gate: empty wireframe directory fails naming the declared path', () => {
  const dir = stemDir({
    'service': ['SERVICE', SERVICE_MEMBERS],
    'service-location': ['SERVICE-LOCATION', LOCATION_MEMBERS],
  }, null);
  try {
    const wireframes = path.join(dir, 'wireframes');
    fs.mkdirSync(wireframes);
    const declared = path.join(wireframes, 'service.md');
    fs.writeFileSync(path.join(dir, 'compositions', 'manifest.yaml'),
      'units:\n  - unit_id: service\n    path: templates/service.json\n    wireframe_path: ' + JSON.stringify(declared) + '\n');
    const r = check(dir);
    expect(r.code, r.stdout + r.stderr).toBe(1);
    const errors = parseErrors(r);
    expect(errors.map(({ error, unit }) => ({ error, unit }))).toEqual([
      { error: 'WIREFRAME_PATH_INVALID', unit: 'service' },
    ]);
    expect(errors[0]!.detail).toContain(declared);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('stem gate: manifest whose every wireframe_path is null prints the manifest-less output', () => {
  const nullPlanner: PlannerUnit[] = [serviceUnit, locationUnit('service-location')].map((u) => ({ ...u, wireframe_path: null }));
  const withManifest = stemDir({
    service: ['SERVICE', SERVICE_MEMBERS],
    'service-location': ['SERVICE-LOCATION', LOCATION_MEMBERS],
  }, nullPlanner);
  const noManifest = stemDir({
    service: ['SERVICE', SERVICE_MEMBERS],
    'service-location': ['SERVICE-LOCATION', LOCATION_MEMBERS],
  }, null);
  try {
    const a = check(withManifest);
    const b = check(noManifest);
    expect(a.code, 'all-null manifest exited ' + a.code + ': ' + a.stdout + a.stderr).toBe(0);
    expect(a.stdout, 'all-null manifest changes the resolved output').toBe(b.stdout);
  } finally {
    fs.rmSync(withManifest, { recursive: true, force: true });
    fs.rmSync(noManifest, { recursive: true, force: true });
  }
});

test('stem gate: census mode never opens manifest.yaml', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'family-stem-census-'));
  try {
    const copyDir = path.join(dir, 'copy');
    fs.mkdirSync(path.join(copyDir, 'prep'), { recursive: true });
    fs.writeFileSync(path.join(copyDir, 'landing-page.md'), '# Landing\n\n## Hero\n\nCopy.\n');
    fs.writeFileSync(path.join(copyDir, 'disclaimer.md'), '# Disclaimer\n');
    fs.writeFileSync(path.join(copyDir, 'privacy-policy.md'), '# Privacy\n');
    fs.writeFileSync(path.join(copyDir, 'prep', 'section-sequence.md'), '# Sections\n\n1. **Hero**\n');
    const compositions = path.join(dir, 'compositions');
    fs.mkdirSync(path.join(compositions, 'custom'), { recursive: true });
    fs.writeFileSync(path.join(compositions, 'custom', 'landing-page.json'), JSON.stringify({ page: '/offer-a' }));
    fs.writeFileSync(path.join(compositions, 'manifest.yaml'), 'units: [{{{\n');
    const proc = run(['bun', script, 'check',
      '--compositions', compositions,
      '--landing-census', copyDir,
      '--offer-slug', 'offer-a']);
    expect(proc.code, 'census with malformed manifest exited ' + proc.code + ': ' + proc.stdout + proc.stderr).toBe(0);
    const out = JSON.parse(proc.stdout) as Sets;
    expect(out.custom).toEqual(['landing-page']);
    expect(out.secondary.sort()).toEqual(['disclaimer', 'privacy-policy']);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
