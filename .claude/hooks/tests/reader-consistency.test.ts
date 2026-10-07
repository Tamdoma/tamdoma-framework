/**
 * reader-consistency proof (brief-7, check.fix F3)
 *
 * Brief criterion 8: extraction batching, extraction, composition validation,
 * coverage, page assembly and architecture checks must consume the same member
 * set for the same compositions. This test drives the code readers at their
 * real boundaries on one committed fixture and shows a deliberate divergence
 * turning it red.
 *
 * Chain proven here:
 *   1. family-membership.ts check resolves the writer census -> families.service = M.
 *   2. extract-template-family.ts consumes M verbatim via --members and writes
 *      exactly M data files (decoy custom 'about' absent, byte-equal to the
 *      committed project data files).
 *   3. verify-composition-coverage.js consumes the composition pages[] against
 *      src/data/service/: the stale leftover moved-away.json fails strict mode
 *      by name; with it removed the member set passes with zero violations.
 *   4. verify-composition-rules-fixtures.js already proves composition
 *      validation reads pages[] (validatePagesRequired); this file reruns the
 *      fixture binary so the PAGES_REQUIRED halt on the committed pages-less
 *      negative fixture is exercised at its real boundary.
 *   5. Batching (batch-lane), page assembly and the whole-skill docs are
 *      instruction-driven readers: the artifact they consume is the
 *      composition file itself, asserted below as pages[] == M. The
 *      planner -> composer transport of this member list is already replayed
 *      by composition-spine.test.ts stage 1/4.
 *
 * Pure spawn-based proof: fixtures are copied to a tmp dir before any
 * mutation; committed fixtures are never written. No network, no claude.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, expect, test } from 'bun:test';

const repoRoot = path.resolve(import.meta.dir, '../../..');
const fixtureRoot = path.join(repoRoot, '.claude/hooks/tests/fixtures/reader-consistency');
const resolverScript = path.join(repoRoot, '.claude/skills/_shared/scripts/family-membership.ts');
const extractorScript = path.join(repoRoot, '.claude/skills/dev-build-astro/scripts/extract-template-family.ts');
const coverageScript = path.join(repoRoot, '.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js');
const rulesFixturesScript = path.join(repoRoot, '.claude/skills/design-create-compositions/scripts/verify-composition-rules-fixtures.js');

const MEMBERS = [
  'drain-cleaning',
  'leak-detection',
  'plumbing-repair',
  'sewer-repair',
  'water-heaters',
];
const STALE_FILE = 'moved-away.json';

interface RunResult { code: number; stdout: string; stderr: string }

function run(cmd: string[]): RunResult {
  const proc = Bun.spawnSync(cmd, { cwd: repoRoot, stdout: 'pipe', stderr: 'pipe' });
  return { code: proc.exitCode ?? -1, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
}

const tmpDirs: string[] = [];
afterEach(() => {
  for (const d of tmpDirs.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});

// Committed fixtures are immutable: every reader runs against a tmp copy.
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

function coverage(projectDir: string, compositionsDir: string): RunResult {
  return run(['node', coverageScript,
    '--project-path', projectDir,
    '--composition-maps-path', compositionsDir]);
}

test('resolver boundary: check resolves families.service to the exact member set', () => {
  const r = check(path.join(fixtureRoot, 'compositions'));
  expect(r.code === 0, 'check exited ' + r.code + ': ' + r.stdout + r.stderr).toBe(true);
  const out = JSON.parse(r.stdout) as { families: Record<string, string[]>; custom: string[]; secondary: string[] };
  expect(out.families.service).toEqual(MEMBERS);
  // The decoy: writer page_type 'service' does not pull 'about' into the family.
  expect(out.custom).toEqual(['about']);
  expect(out.secondary).toEqual(['privacy']);
});

test('extraction boundary: --members <resolver set> writes exactly those data files', () => {
  const tmp = fixtureCopy();
  const membersFile = path.join(tmp, 'members.json');
  fs.writeFileSync(membersFile, JSON.stringify(MEMBERS));
  const outDir = path.join(tmp, 'extracted');

  const r = run(['bun', extractorScript,
    '--family', 'service',
    '--composition', path.join(tmp, 'compositions/templates/service.json'),
    '--members', membersFile,
    '--writer-manifest', path.join(fixtureRoot, 'writer-manifest.yaml'),
    '--writer', fixtureRoot,
    '--out', outDir]);
  expect(r.code === 0, 'extractor exited ' + r.code + ': ' + r.stdout + r.stderr).toBe(true);

  const dataDir = path.join(outDir, 'src', 'data', 'service');
  const written = fs.readdirSync(dataDir).sort();
  // Exactly M: the decoy custom 'about' and every non-member are absent.
  expect(written).toEqual(MEMBERS.map((m) => m + '.json'));
  // The committed project data files ARE this extractor output (byte-equal),
  // so the coverage run below validates the same artifacts the extractor emits.
  for (const member of MEMBERS) {
    const extracted = fs.readFileSync(path.join(dataDir, member + '.json'), 'utf8');
    const committed = fs.readFileSync(
      path.join(fixtureRoot, 'project', 'src', 'data', 'service', member + '.json'), 'utf8');
    expect(extracted, member + ' extractor output drifted from committed fixture').toBe(committed);
  }
});

test('coverage boundary: pages[] scope rejects the stale member file, then passes on exactly M', () => {
  const tmp = fixtureCopy();
  const project = path.join(tmp, 'project');
  const compositions = path.join(tmp, 'compositions');
  const serviceDir = path.join(project, 'src', 'data', 'service');

  // Old folder-scan behavior counted every file in the family dir; the pages[]
  // member scope must fail strict mode naming the stale leftover.
  const stale = coverage(project, compositions);
  expect(stale.code, 'expected strict coverage failure, got: ' + stale.stdout).toBe(1);
  expect(stale.stdout).toContain(
    'template/SERVICE: Data file ' + STALE_FILE + ' not in composition pages[]');
  expect(stale.stdout).toContain('stale member data file');

  // Removing the stale file leaves exactly the member files the extractor wrote.
  fs.rmSync(path.join(serviceDir, STALE_FILE));
  const pass = coverage(project, compositions);
  expect(pass.code === 0, 'coverage failed after stale removal: ' + pass.stdout + pass.stderr).toBe(true);
  expect(pass.stdout).not.toContain('stale member data file');
  expect(fs.readdirSync(serviceDir).sort()).toEqual(MEMBERS.map((m) => m + '.json'));
});

test('composition validation boundary: PAGES_REQUIRED halts a pages-less template', () => {
  // verify-composition-rules-fixtures.js validatePagesRequired reads
  // composition.pages[] directly; its committed pages-required-negative
  // fixture is a template composition with no pages[] and must halt.
  const r = run(['node', rulesFixturesScript]);
  expect(r.code === 0, 'rules fixture binary failed: ' + r.stdout + r.stderr).toBe(true);
  expect(r.stdout).toContain('PASS pages-required-negative');
});

test('instruction-driven readers consume the composition pages[] artifact itself', () => {
  // Batching, assembly and whole-skill docs consume this file verbatim; the
  // composition-spine.test.ts stage 1/4 replay already proves the planner ->
  // composer transport of the member list.
  const composition = JSON.parse(
    fs.readFileSync(path.join(fixtureRoot, 'compositions/templates/service.json'), 'utf8')
  ) as { pages: string[] };
  expect([...composition.pages].sort()).toEqual(MEMBERS);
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

  // Coverage reads the same mutated pages[] and now names the member's data
  // file stale — the proof catches the split between readers.
  const diverged = coverage(path.join(tmp, 'project'), compositions);
  expect(diverged.code, 'coverage accepted diverged pages[]: ' + diverged.stdout).toBe(1);
  expect(diverged.stdout).toContain(
    'template/SERVICE: Data file sewer-repair.json not in composition pages[]');
});
