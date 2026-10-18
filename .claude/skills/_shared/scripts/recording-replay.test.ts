import { test, expect } from 'bun:test';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { replayRecording } from './recording-replay';

// Replay-helper proofs for the recording-replay leaf: real copied cases answer
// at their pin, recordings fail exactly on recording-missing and
// recording-pin-stale, and file-writing calls write recorded bytes where the
// call asked unless the test supplies its fake-account content.

const REPO = path.resolve(import.meta.dir, '..', '..', '..', '..');
const PAGES_PIN = '.claude/skills/dev-cf-pages-deploy/data/wrangler-version.txt';
const STD_PIN = '.claude/skills/dev-cf-workers-deploy/data/wrangler-version.txt';
const EMDASH_PIN = '.claude/skills/dev-cf-workers-deploy/data/wrangler-emdash-version.txt';

const read = (rel: string): string => fs.readFileSync(path.join(REPO, rel), 'utf-8');

test('criterion 1: every case resolves to its pin file and the pin content equals every case version', () => {
  const pins = [PAGES_PIN, STD_PIN, EMDASH_PIN];
  const versions = new Map(pins.map((pin) => [pin, read(pin).trim()]));
  const recordingsRoots = new Set(pins.map((pin) => path.join(REPO, path.dirname(pin), 'recordings')));
  const seen = new Set<string>();
  for (const recordingsRoot of recordingsRoots) {
    expect(fs.existsSync(recordingsRoot)).toBe(true);
    for (const entry of fs.readdirSync(recordingsRoot, { recursive: true }) as string[]) {
      // Pending live captures (.capture-<ts>/) sit inside a case dir and are
      // not canonical cases; hidden segments never count as cases.
      if (entry.split(path.sep).some((segment) => segment.startsWith('.'))) continue;
      if (!entry.endsWith('case.json')) continue;
      const casePath = path.join(recordingsRoot, entry);
      const caseJson = JSON.parse(fs.readFileSync(casePath, 'utf-8')) as { case: string; tool: string; version: string; pin_file: string };
      // Every canonical case must declare one of the known pins outright, so a
      // new case can never be silently skipped the way the old basename filter
      // dropped it, and there is no hardcoded inventory to rot.
      expect(versions.get(caseJson.pin_file), `${entry} pin_file must be one of the known pins`).toBe(caseJson.version);
      expect(seen.has(caseJson.case), `duplicate case name ${caseJson.case}`).toBe(false);
      seen.add(caseJson.case);
    }
  }
  expect(seen.size).toBeGreaterThan(0);
});

test('criterion 2: a recorded success replays its exit code and streams exactly', () => {
  const result = replayRecording({
    pinFile: STD_PIN,
    argv: ['r2', 'bucket', 'create', 'my-test-bucket'],
    case: 'p2-r2-bucket-create',
    repoRoot: REPO,
  });
  expect(result.exit_code).toBe(0);
  expect(result.stdout).toBe(read('.claude/skills/dev-cf-workers-deploy/data/recordings/wrangler-4.143.1/standard/p2-r2-bucket-create/stdout.txt'));
  expect(result.stderr).toBe(read('.claude/skills/dev-cf-workers-deploy/data/recordings/wrangler-4.143.1/standard/p2-r2-bucket-create/stderr.txt'));
});

test('pending live captures do not make canonical argv replay ambiguous', () => {
  const argv: string[] = ['r2', 'bucket', 'create', 'my-test-bucket'];
  const recorded: string = read('.claude/skills/dev-cf-workers-deploy/data/recordings/wrangler-4.143.1/standard/p2-r2-bucket-create/stdout.txt');
  const result = replayRecording({ pinFile: STD_PIN, argv, repoRoot: REPO });
  expect(result.stdout).toBe(recorded);
  expect(replayRecording({ pinFile: STD_PIN, argv, case: 'p2-r2-bucket-create', repoRoot: REPO })).toEqual(result);
});

test('criterion 2: whoami --json at 4.54.0 replays exit 1 with "Unknown argument: json"', () => {
  const result = replayRecording({
    pinFile: PAGES_PIN,
    argv: ['whoami', '--json'],
    case: 'p1-whoami-json',
    repoRoot: REPO,
  });
  expect(result.exit_code).toBe(1);
  expect(result.stderr).toContain('Unknown argument: json');
});

test('criterion 2: r2 object delete on a locked object replays exit 0 with "Delete complete."', () => {
  const result = replayRecording({
    pinFile: EMDASH_PIN,
    argv: ['r2', 'object', 'delete', 'test-bucket/sites/test-site/lock-proof.txt', '--remote'],
    case: 'p3-r2-object-delete-locked',
    repoRoot: REPO,
  });
  expect(result.exit_code).toBe(0);
  expect(result.stdout).toContain('Delete complete.');
});

test('criterion 2: a file-writing call writes recorded bytes where argv asks, or test-supplied content', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'replay-out-'));
  const dest = path.join(tmp, 'export.sql');
  const recordedRel = '.claude/skills/dev-cf-workers-deploy/data/recordings/wrangler-4.143.1/emdash/p3-d1-export/files/export.sql';
  const recordedBytes = fs.readFileSync(path.join(REPO, recordedRel));

  replayRecording({
    pinFile: EMDASH_PIN,
    argv: ['d1', 'export', 'test-db', '--remote', '--output', dest],
    case: 'p3-d1-export',
    repoRoot: REPO,
  });
  expect(fs.readFileSync(dest)).toEqual(recordedBytes);

  const fake = '-- the test fake account schema\nCREATE TABLE fake();\n';
  replayRecording({
    pinFile: EMDASH_PIN,
    argv: ['d1', 'export', 'test-db', '--remote', '--output', dest],
    case: 'p3-d1-export',
    fileContents: { 'files/export.sql': fake },
    repoRoot: REPO,
  });
  expect(fs.readFileSync(dest, 'utf-8')).toBe(fake);
  expect(fs.readFileSync(path.join(REPO, recordedRel))).toEqual(recordedBytes);
});

test('criterion 2/3: deploy under the emdash pin is ambiguous without a case name and resolves with one', () => {
  expect(() =>
    replayRecording({ pinFile: EMDASH_PIN, argv: ['deploy'], repoRoot: REPO }),
  ).toThrow(/recording-missing|ambiguous/);
  const ok = replayRecording({
    pinFile: EMDASH_PIN,
    argv: ['deploy'],
    case: 'p3-deploy',
    repoRoot: REPO,
  });
  expect(ok.exit_code).toBe(0);
});

test('criterion 3: an argv with no case fails recording-missing naming argv, scenario and pin directory', () => {
  let err: Error | null = null;
  try {
    replayRecording({ pinFile: PAGES_PIN, argv: ['whoami', '--xml'], repoRoot: REPO });
  } catch (e) {
    err = e as Error;
  }
  expect(err).not.toBeNull();
  expect(err!.message).toContain('recording-missing');
  expect(err!.message).toContain('whoami');
  expect(err!.message).toContain('--xml');
  expect(err!.message).toContain('wrangler-4.54.0');
});

test('criterion 3: a pin whose version has no matching recordings fails recording-pin-stale naming both versions', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'replay-stale-'));
  const src = path.join(REPO, '.claude/skills/dev-cf-workers-deploy/data/recordings/wrangler-4.143.1/standard');
  const root = path.join(tmp, 'data/recordings/wrangler-4.143.1');
  fs.mkdirSync(root, { recursive: true });
  fs.cpSync(src, path.join(root, 'standard'), { recursive: true });
  const pinPath = path.join(tmp, 'data/wrangler-version.txt');
  fs.writeFileSync(pinPath, '9.9.9\n');
  let err: Error | null = null;
  try {
    replayRecording({
      pinFile: pinPath,
      argv: ['--version'],
      repoRoot: tmp,
    });
  } catch (e) {
    err = e as Error;
  }
  expect(err).not.toBeNull();
  expect(err!.message).toContain('recording-pin-stale');
  expect(err!.message).toContain('9.9.9');
  expect(err!.message).toContain('4.143.1');
});
