/**
 * internal-gate-function replay test (plan D7/D10)
 *
 * Proves the committed internal-gate evidence still passes through the real
 * gate verifiers it was produced under. Three lanes:
 *
 * - static fixtures: every descriptor dir under
 *   .claude/skills/dev-build-astro/test/internal-gate-function/ is materialized
 *   to mkdtempSync and run through the real verifier via
 *   spawnSync(process.execPath, ...). kind "custom"/"template" descriptors run
 *   verify-composition-coverage.js exactly like
 *   verify-section-required-fields-fixtures.js; kind "fidelity" descriptors
 *   write mockup.html plus components under project/src/components/ and run
 *   verify-mockup-fidelity.js --strict. Exit 0 iff expectStatus is "pass" and
 *   each expectIncludes substring must appear in stdout+stderr. A missing
 *   fixture root or zero descriptor dirs fails loudly.
 * - recording replay: every entry in
 *   .claude/hooks/tests/fixtures/internal-gate-function/recordings/recordings.json
 *   has its project/ tree copied to mkdtempSync (recordings are never run in
 *   place), then meta.replay.argv runs with argv[0] 'bun' replaced by
 *   process.execPath, the script path resolved against the repo root, and
 *   relative args resolving inside the copy via cwd. meta.json fields are
 *   validated; expected_verdict must be 'non-blocking' and expect_exit /
 *   expect_marker must match the replay.
 * - gate-text drift: meta.gate_file is sha256'd live; a mismatch with
 *   gate_text_sha256 fails naming the gate file and the re-record command.
 *
 * Missing/empty recordings index fails (context-delivery precedent). Pure
 * replay: no network, no claude spawn, recordings never written back.
 */

import * as crypto from 'crypto';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { afterAll, expect, test } from 'bun:test';

const REPO_ROOT = path.resolve(import.meta.dir, '..', '..', '..');
const FIXTURE_ROOT = path.join(REPO_ROOT, '.claude', 'skills', 'dev-build-astro', 'test', 'internal-gate-function');
const RECORDINGS_DIR = path.join(import.meta.dir, 'fixtures', 'internal-gate-function', 'recordings');
const INDEX_PATH = path.join(RECORDINGS_DIR, 'recordings.json');
const COMPOSITION_VERIFIER = path.join(REPO_ROOT, '.claude', 'skills', 'dev-build-astro', 'scripts', 'verify-composition-coverage.js');
const FIDELITY_VERIFIER = path.join(REPO_ROOT, '.claude', 'skills', 'dev-build-astro', 'scripts', 'verify-mockup-fidelity.js');
const RE_RECORD = 'bun .claude/workflow/scripts/run-internal-gate-function-proof.ts --record';

const ISO_8601 = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:?\d{2})$/;

const cleanupPaths: string[] = [];

afterAll(() => {
  for (const cleanupPath of cleanupPaths) {
    fs.rmSync(cleanupPath, { recursive: true, force: true });
  }
});

function mkdtemp(prefix: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  cleanupPaths.push(dir);
  return dir;
}

interface CompositionFixture {
  kind: 'custom' | 'template';
  slug?: string;
  templateType?: string;
  expectStatus: string;
  expectIncludes?: string[];
  expectExcludes?: string[];
  composition: unknown;
  data: unknown;
}

interface FidelityFixture {
  kind: 'fidelity';
  expectStatus: string;
  expectIncludes?: string[];
  expectExcludes?: string[];
  mockup: string;
  components: Record<string, string>;
  library?: string;
  libraryFile?: string;
}

type FixtureDescriptor = CompositionFixture | FidelityFixture;

interface IndexEntry {
  recording?: unknown;
  dir?: unknown;
  kind?: unknown;
  expected_verdict?: unknown;
}

interface RecordingMeta {
  recording_kind?: unknown;
  capture_command?: unknown;
  claude_version?: unknown;
  captured_at?: unknown;
  model?: unknown;
  effort?: unknown;
  source_revision?: unknown;
  gate_text_sha256?: unknown;
  gate_file?: unknown;
  expected_verdict?: unknown;
  replay?: { argv?: unknown; expect_exit?: unknown; expect_marker?: unknown };
}

function writeJson(target: string, value: unknown): void {
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, JSON.stringify(value, null, 2) + '\n', 'utf8');
}

function writeFile(target: string, content: string): void {
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content, 'utf8');
}

// Materializes one fixture descriptor into a temp root, mirroring
// verify-section-required-fields-fixtures.js for the composition kinds.
// Returns the verifier argv tail the lane spawns.
function materializeFixture(name: string): { fixture: FixtureDescriptor; extraArgs: string[] } {
  const descriptorPath = path.join(FIXTURE_ROOT, name, 'fixture.json');
  const fixture = JSON.parse(fs.readFileSync(descriptorPath, 'utf8')) as FixtureDescriptor;
  const root = mkdtemp(`internal-gate-${name}-`);
  const projectPath = path.join(root, 'project');

  if (fixture.kind === 'custom' || fixture.kind === 'template') {
    const compositionMapsPath = path.join(root, 'composition-maps');
    if (fixture.kind === 'custom') {
      if (typeof fixture.slug !== 'string' || fixture.slug === '') {
        throw new Error(`fixture ${name}: custom kind requires a non-empty slug`);
      }
      writeJson(path.join(compositionMapsPath, 'custom', `${fixture.slug}.json`), fixture.composition);
      const dataRel = `src/data/pages/${fixture.slug === 'homepage' ? 'home' : fixture.slug}.json`;
      writeJson(path.join(projectPath, dataRel), fixture.data);
      const page = (fixture.composition as { page?: string }).page ?? `/${fixture.slug}/`;
      // Custom pages bind through .page-map.json by route (composition-page-map).
      writeJson(path.join(projectPath, '.page-map.json'), [{
        route: page, unit_id: fixture.slug, data_file: dataRel, template: null, sources: [],
      }]);
    } else {
      if (typeof fixture.templateType !== 'string' || fixture.templateType === ''
          || typeof fixture.slug !== 'string' || fixture.slug === '') {
        throw new Error(`fixture ${name}: template kind requires non-empty slug and templateType`);
      }
      writeJson(path.join(compositionMapsPath, 'templates', `${fixture.templateType}.json`), fixture.composition);
      const dataRel = `src/data/${fixture.templateType}s/${fixture.slug}.json`;
      writeJson(path.join(projectPath, dataRel), fixture.data);
      // Template members bind through .page-map.json by unit_id (composition-page-map).
      writeJson(path.join(projectPath, '.page-map.json'), [{
        route: `/${fixture.templateType}s/${fixture.slug}/`, unit_id: fixture.slug,
        data_file: dataRel, template: fixture.templateType, sources: [],
      }]);
    }
    return { fixture, extraArgs: ['--project-path', projectPath, '--composition-maps-path', compositionMapsPath] };
  }

  if (fixture.kind === 'fidelity') {
    const mockupPath = path.join(projectPath, 'mockup.html');
    writeFile(mockupPath, fixture.mockup);
    for (const [filename, content] of Object.entries(fixture.components)) {
      writeFile(path.join(projectPath, 'src', 'components', filename), content);
    }
    const extraArgs = [projectPath, '--mockup-path', mockupPath, '--strict'];
    const libraryPath = path.join(projectPath, '_component-library.html');
    if (typeof fixture.library === 'string') {
      writeFile(libraryPath, fixture.library);
    } else if (typeof fixture.libraryFile === 'string' && fixture.libraryFile !== '') {
      fs.copyFileSync(path.join(REPO_ROOT, fixture.libraryFile), libraryPath);
    }
    if (fs.existsSync(libraryPath)) {
      extraArgs.push('--component-library-path', libraryPath);
    }
    return { fixture, extraArgs };
  }

  throw new Error(`fixture ${name}: unknown kind ${JSON.stringify((fixture as { kind?: unknown }).kind)}`);
}

function verifierFor(fixture: FixtureDescriptor): string {
  return fixture.kind === 'fidelity' ? FIDELITY_VERIFIER : COMPOSITION_VERIFIER;
}

function runVerifier(verifier: string, args: string[], cwd: string): { status: number | null; output: string } {
  const result = spawnSync(process.execPath, [verifier, ...args], { cwd, encoding: 'utf8' });
  return { status: result.status, output: `${result.stdout || ''}${result.stderr || ''}` };
}

// --- lane: static fixture replay ---

function fixtureDirs(): { dirs: string[] } | { error: string } {
  if (!fs.existsSync(FIXTURE_ROOT)) {
    return { error: `fixture root missing at ${FIXTURE_ROOT}: internal-gate-function fixture descriptors must be committed` };
  }
  const dirs = fs.readdirSync(FIXTURE_ROOT, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  if (dirs.length === 0) {
    return { error: `fixture root ${FIXTURE_ROOT} holds zero fixture descriptors: internal-gate-function fixtures must be committed` };
  }
  return { dirs };
}

const fixtureListing = fixtureDirs();

test('fixture root exists and holds committed fixture descriptors', () => {
  if ('error' in fixtureListing) {
    throw new Error(fixtureListing.error);
  }
  expect(fixtureListing.dirs.length).toBeGreaterThan(0);
});

const fixtureNames = 'dirs' in fixtureListing ? fixtureListing.dirs : [];

for (const name of fixtureNames) {
  test(`fixture ${name} replays through its real verifier`, () => {
    const { fixture, extraArgs } = materializeFixture(name);
    const result = runVerifier(verifierFor(fixture), extraArgs, REPO_ROOT);
    const shouldPass = fixture.expectStatus === 'pass';
    expect(
      shouldPass ? result.status === 0 : result.status !== 0,
      `fixture ${name} expected ${fixture.expectStatus} exit, got ${result.status}\n${result.output}`
    ).toBe(true);
    for (const expected of fixture.expectIncludes ?? []) {
      expect(result.output.includes(expected), `fixture ${name} expected output to include ${JSON.stringify(expected)}\n${result.output}`).toBe(true);
    }
    for (const excluded of fixture.expectExcludes ?? []) {
      expect(result.output.includes(excluded), `fixture ${name} expected output not to include ${JSON.stringify(excluded)}\n${result.output}`).toBe(false);
    }
  });
}

test('fidelity rejects a required recorded library class removed without a tag change', () => {
  const { extraArgs } = materializeFixture('fidelity-library-wrap-pass');
  const statsPath: string = path.join(extraArgs[0], 'src', 'components', 'Stats.astro');
  const markup: string = fs.readFileSync(statsPath, 'utf8');
  fs.writeFileSync(statsPath, markup.replace('class="text-white ', 'class="'));
  const result: { status: number | null; output: string } = runVerifier(FIDELITY_VERIFIER, extraArgs, REPO_ROOT);
  expect(result.status, result.output).toBe(1);
});

test('fidelity rejects a multi-specimen wrapper the built component matches none of', () => {
  const { extraArgs } = materializeFixture('fidelity-library-multi-specimen');
  const duoPath: string = path.join(extraArgs[0], 'src', 'components', 'Duo.astro');
  const markup: string = fs.readFileSync(duoPath, 'utf8');
  // Neither specimen is a <span>: the tag-mismatch path must report against a
  // specimen, never an 'ambiguous root' refusal.
  fs.writeFileSync(duoPath, markup.replaceAll('<section', '<span').replaceAll('</section', '</span'));
  const result: { status: number | null; output: string } = runVerifier(FIDELITY_VERIFIER, extraArgs, REPO_ROOT);
  expect(result.status, result.output).toBe(1);
  expect(result.output.includes('Library authority: tag mismatch'), result.output).toBe(true);
  expect(result.output.includes('ambiguous'), result.output).toBe(false);
});

// --- lane: live recording replay ---

function loadIndex(): { entries: IndexEntry[] } | { error: string } {
  if (!fs.existsSync(INDEX_PATH)) {
    return {
      error: `recordings index missing at ${INDEX_PATH}: recordings must be committed by the proof driver (${RE_RECORD})`,
    };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(INDEX_PATH, 'utf8'));
  } catch (error) {
    return { error: `recordings index unparseable at ${INDEX_PATH}: ${(error as Error).message}` };
  }
  const recordings = (parsed as { recordings?: unknown }).recordings;
  if (!Array.isArray(recordings)) {
    return { error: `recordings index at ${INDEX_PATH} lacks a recordings array` };
  }
  if (recordings.length === 0) {
    return {
      error: `recordings index lists zero recordings: recordings must be committed by the proof driver (${RE_RECORD})`,
    };
  }
  return { entries: recordings as IndexEntry[] };
}

// Contract fields on recording meta.json (plan D9). A present-but-invalid
// field fails naming it.
function metaErrors(meta: RecordingMeta): string[] {
  const errors: string[] = [];
  if (!Array.isArray(meta.capture_command) || meta.capture_command.some((a) => typeof a !== 'string')) {
    errors.push('meta.capture_command must be a string array');
  }
  if (typeof meta.claude_version !== 'string' || meta.claude_version === '') {
    errors.push('meta.claude_version must be a non-empty string');
  }
  if (typeof meta.captured_at !== 'string' || !ISO_8601.test(meta.captured_at) || Number.isNaN(Date.parse(meta.captured_at))) {
    errors.push('meta.captured_at must be an ISO-8601 timestamp');
  }
  if (typeof meta.model !== 'string' || meta.model === '') {
    errors.push('meta.model must be a non-empty string');
  }
  if (typeof meta.effort !== 'string' || meta.effort === '') {
    errors.push('meta.effort must be a non-empty string');
  }
  if (typeof meta.source_revision !== 'string' || meta.source_revision === '') {
    errors.push('meta.source_revision must be a non-empty string');
  }
  if (typeof meta.gate_text_sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(meta.gate_text_sha256)) {
    errors.push('meta.gate_text_sha256 must be a sha256 hex string');
  }
  if (typeof meta.gate_file !== 'string' || meta.gate_file === '') {
    errors.push('meta.gate_file must be a non-empty repo-relative path');
  }
  if (meta.expected_verdict !== 'non-blocking') {
    errors.push(`meta.expected_verdict must be 'non-blocking', got ${JSON.stringify(meta.expected_verdict)}`);
  }
  const replay = meta.replay;
  if (typeof replay !== 'object' || replay === null) {
    errors.push('meta.replay must be an object');
  } else {
    if (!Array.isArray(replay.argv) || replay.argv.length < 2 || replay.argv.some((a) => typeof a !== 'string')) {
      errors.push('meta.replay.argv must be a string array of at least argv0 + script');
    }
    if (typeof replay.expect_exit !== 'number') {
      errors.push('meta.replay.expect_exit must be a number');
    }
    if (typeof replay.expect_marker !== 'string' || replay.expect_marker === '') {
      errors.push('meta.replay.expect_marker must be a non-empty string');
    }
  }
  return errors;
}

const index = loadIndex();

test('recordings index exists and lists committed recordings', () => {
  if ('error' in index) {
    throw new Error(index.error);
  }
  expect(index.entries.length).toBeGreaterThan(0);
});

const entries = 'entries' in index ? index.entries : [];

for (const [position, entry] of entries.entries()) {
  const name = typeof entry.dir === 'string' && entry.dir !== ''
    ? entry.dir
    : (typeof entry.recording === 'string' && entry.recording !== '' ? entry.recording : `index-entry-${position}`);

  test(`recording ${name} replays its recorded non-blocking verdict`, () => {
    const dir = path.join(RECORDINGS_DIR, name);
    expect(fs.statSync(dir, { throwIfNoEntry: false })?.isDirectory() ?? false).toBe(true);

    const meta = JSON.parse(fs.readFileSync(path.join(dir, 'meta.json'), 'utf8')) as RecordingMeta;
    expect(metaErrors(meta), `recording ${name} meta.json`).toEqual([]);
    if (typeof entry.expected_verdict === 'string') {
      expect(meta.expected_verdict, `recording ${name} index/meta verdict drift`).toBe(entry.expected_verdict);
    }

    // Replay on a copy: recordings are evidence, never run in place.
    const recordedProject = path.join(dir, 'project');
    expect(fs.statSync(recordedProject, { throwIfNoEntry: false })?.isDirectory() ?? false).toBe(true);
    const copyRoot = mkdtemp(`internal-gate-recording-${name}-`);
    fs.cpSync(recordedProject, path.join(copyRoot, 'project'), { recursive: true });

    const replay = meta.replay as { argv: string[]; expect_exit: number; expect_marker: string };
    // argv[0] 'bun' -> process.execPath; the script path resolves against the
    // repo root; relative args (project, project/mockup.html, ...) resolve
    // inside the copy via cwd.
    const scriptPath = path.resolve(REPO_ROOT, replay.argv[1]);
    const result = runVerifier(scriptPath, replay.argv.slice(2), copyRoot);

    expect(result.status, `recording ${name} replay exit\n${result.output}`).toBe(replay.expect_exit);
    expect(
      result.output.includes(replay.expect_marker),
      `recording ${name} expected output marker ${JSON.stringify(replay.expect_marker)}\n${result.output}`
    ).toBe(true);
  });
}

// --- lane: gate-text drift ---

for (const [position, entry] of entries.entries()) {
  const name = typeof entry.dir === 'string' && entry.dir !== ''
    ? entry.dir
    : (typeof entry.recording === 'string' && entry.recording !== '' ? entry.recording : `index-entry-${position}`);

  test(`recording ${name} gate text matches the recorded hash`, () => {
    const meta = JSON.parse(fs.readFileSync(path.join(RECORDINGS_DIR, name, 'meta.json'), 'utf8')) as RecordingMeta;
    expect(typeof meta.gate_file === 'string' && meta.gate_file !== '', `recording ${name} meta.gate_file`).toBe(true);
    const gateFile = meta.gate_file as string;
    const gatePath = path.join(REPO_ROOT, gateFile);
    expect(fs.existsSync(gatePath), `recording ${name} gate file missing at ${gateFile}`).toBe(true);
    const live = crypto.createHash('sha256').update(fs.readFileSync(gatePath)).digest('hex');
    if (typeof meta.gate_text_sha256 !== 'string' || meta.gate_text_sha256 === '') {
      throw new Error(`recording ${name} meta.gate_text_sha256`);
    }
    expect(
      live,
      `gate text drift: ${gateFile} changed since recording ${name} was captured (recorded ${meta.gate_text_sha256}, live ${live}). Re-record: ${RE_RECORD}`
    ).toBe(meta.gate_text_sha256);
  });
}
