/**
 * admission-tail-reads Test (leaf: admission-reads, criterion 1)
 *
 * The admission transcript reads (latestVersionStamp, and the reclaim
 * decision inside openDeclaredOutputWindow that consults
 * sessionTranscriptEnded) must return the base's results while reading only
 * from the end of the file back to the needed boundary. Base behavior is
 * observed through real fs calls spied at the module boundary: no
 * readFileSync on the transcript path, every readSync position inside the
 * tail window [size - totalRead, size), totalRead < fileSize.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { pathToFileURL } from 'url';
import { spawnSync, type SpawnSyncReturns } from 'child_process';
import { afterAll, beforeAll, beforeEach, describe, expect, spyOn, test } from 'bun:test';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';
import { resetHookState } from './harness/index';
import { resetWorkspaceCache, rootSpecDir } from '../infrastructure/paths';
import { latestVersionStamp } from '../infrastructure/effort-evidence';
import { mutateHookStateStrict, openDeclaredOutputWindow, type HookStateData, type SkillDispatch } from '../infrastructure/hook-state';

const worktreeRoot = path.resolve(__dirname, '..', '..', '..');
const evidenceUrl = pathToFileURL(path.join(worktreeRoot, '.claude', 'hooks', 'infrastructure', 'effort-evidence.ts')).href;
const hookStateUrl = pathToFileURL(path.join(worktreeRoot, '.claude', 'hooks', 'infrastructure', 'hook-state.ts')).href;

const WINDOW_GROWTH_LINE = 'x'.repeat(100 * 1024); // ~100KB, longer than any sane first window

let project: TempProjectRoot;
let scratchDir: string;

beforeAll(() => {
  project = createTempProjectRoot('admission-tail-reads-');
  resetWorkspaceCache();
  scratchDir = fs.mkdtempSync(path.join(os.tmpdir(), 'admission-tail-reads-fs-'));
});

afterAll(() => {
  project.cleanup();
  resetWorkspaceCache();
  fs.rmSync(scratchDir, { recursive: true, force: true });
});

beforeEach(() => {
  resetHookState();
});

// ---------------------------------------------------------------------------
// fs read-surface spy: records every read position for a target file
// ---------------------------------------------------------------------------

interface ReadSurface {
  restore(): void;
  totalBytes: number;
  minPosition: number | null;
  readFileCalls: number;
}

function spyReadSurface(targetPath: string): ReadSurface {
  const surface: ReadSurface = {
    restore() {},
    totalBytes: 0,
    minPosition: null,
    readFileCalls: 0,
  };
  const originalOpen = fs.openSync;
  const openSpy = spyOn(fs, 'openSync').mockImplementation(((p: unknown, ...rest: unknown[]) => {
    return (originalOpen as (...a: unknown[]) => number).call(fs, p, ...rest);
  }) as typeof fs.openSync);
  const targetFds = new Set<number>();
  const originalReadFile = fs.readFileSync;
  const readFileSpy = spyOn(fs, 'readFileSync').mockImplementation(((p: unknown, ...rest: unknown[]) => {
    if (String(p) === targetPath) surface.readFileCalls += 1;
    return (originalReadFile as (...a: unknown[]) => unknown).call(fs, p, ...rest);
  }) as typeof fs.readFileSync);
  const originalRead = fs.readSync;
  const readSpy = spyOn(fs, 'readSync').mockImplementation(((fd: number, buffer: Buffer, offset: number, length: number, position: number | null) => {
    if (targetFds.has(fd)) {
      surface.totalBytes += length;
      const pos = position ?? 0;
      surface.minPosition = surface.minPosition === null ? pos : Math.min(surface.minPosition, pos);
    }
    return originalRead.call(fs, fd, buffer, offset, length, position);
  }) as typeof fs.readSync);
  const wrappedOpen = ((p: unknown, ...rest: unknown[]) => {
    const fd = (originalOpen as (...a: unknown[]) => number).call(fs, p, ...rest);
    if (String(p) === targetPath) targetFds.add(fd);
    return fd;
  });
  openSpy.mockImplementation(wrappedOpen as typeof fs.openSync);
  surface.restore = () => {
    openSpy.mockRestore();
    readFileSpy.mockRestore();
    readSpy.mockRestore();
  };
  return surface;
}

function assertTailOnly(surface: ReadSurface, fileSize: number, opts: { allowWhole?: boolean } = {}): void {
  expect(surface.readFileCalls, 'readFileSync must not touch the transcript').toBe(0);
  expect(surface.totalBytes, 'must read at least some bytes').toBeGreaterThan(0);
  if (opts.allowWhole) {
    // A transcript whose last line spans the needed boundary legitimately
    // consumes the whole file; reads may still never exceed it.
    expect(surface.totalBytes, 'bytes read must fit inside the file (never beyond the needed boundary)').toBeLessThanOrEqual(fileSize);
  } else {
    // A transcript whose needed boundary is a short tail must not be read
    // whole: a single readSync at position 0 for the full file fails here.
    expect(surface.totalBytes, 'bytes read must be a tail window smaller than the file').toBeLessThan(fileSize);
  }
  expect(
    surface.minPosition,
    `earliest read position ${surface.minPosition} must sit inside the tail window [${fileSize - surface.totalBytes}, ${fileSize})`
  ).toBeGreaterThanOrEqual(fileSize - surface.totalBytes);
}

// ---------------------------------------------------------------------------
// Reclaim-path driver for sessionTranscriptEnded
// ---------------------------------------------------------------------------

const NEW_KEY = '.spec/orchestrator/handoffs/new.json';
const PRIOR_HANDOFF = '.spec/orchestrator/handoffs/prior.json';
const STATE_REL = path.join('orchestrator', '.hook-state.json');

function seedState(callerTranscriptPath: string | undefined): void {
  const statePath = path.join(rootSpecDir(), STATE_REL);
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  const dispatch: Record<string, unknown> = {
    session_id: 'sess-old',
    skill: 'dev-test',
    handoff_path: PRIOR_HANDOFF,
    log_path: '.spec/orchestrator/logs/prior.md',
    window_key: NEW_KEY,
    opened_at: Date.now(),
  };
  if (callerTranscriptPath !== undefined) dispatch.caller_transcript_path = callerTranscriptPath;
  // transcript-positions: a resolvable transcript without a valid position
  // makes the record unreconciled, so same-key admission refuses naming the
  // reconcile command before the blueprint checks run. Seeds that exercise
  // the reclaim/refusal path must carry a position that holds.
  if (typeof callerTranscriptPath === 'string' && fs.existsSync(callerTranscriptPath)) {
    const st = fs.statSync(callerTranscriptPath);
    dispatch.transcript_path = callerTranscriptPath;
    dispatch.scan_position = { path: callerTranscriptPath, byte: 0, dev: st.dev, ino: st.ino };
  } else if (callerTranscriptPath !== undefined) {
    // A transcript that was never resolvable: keeps the pre-position verdict.
    dispatch.transcript_path = callerTranscriptPath;
    dispatch.transcript_unavailable = true;
  }
  fs.writeFileSync(statePath, JSON.stringify({ skill_dispatches: { [NEW_KEY]: dispatch } }));
}

function writeBlueprintHandoff(): void {
  const handoffPath = path.join(rootSpecDir(), 'orchestrator', 'handoffs', 'prior.json');
  fs.mkdirSync(path.dirname(handoffPath), { recursive: true });
  fs.writeFileSync(handoffPath, JSON.stringify({ mode: 'blueprint', phase: 'p1' }));
}

function readState(): Record<string, unknown> {
  return JSON.parse(fs.readFileSync(path.join(rootSpecDir(), STATE_REL), 'utf8')) as Record<string, unknown>;
}

function attemptKeys(state: Record<string, unknown>): string[] {
  return Object.keys((state.attempt_records ?? {}) as Record<string, unknown>);
}

function dispatches(state: Record<string, unknown>): Record<string, Record<string, unknown>> {
  return (state.skill_dispatches ?? {}) as Record<string, Record<string, unknown>>;
}

function openWindow(): void {
  openDeclaredOutputWindow(
    NEW_KEY,
    { handoff_path: NEW_KEY, exact_paths: [], directory_roots: [], business_paths: [] },
    Date.now(),
    { session_id: 'sess-new', skill: 'dev-test', log_path: '.spec/orchestrator/logs/new.md' }
  );
}

function writeTranscript(name: string, lines: string[]): string {
  const p = path.join(scratchDir, name);
  fs.writeFileSync(p, lines.join('\n') + '\n');
  return p;
}

function transcriptEntries(count: number, version: string = '2.1.289'): string[] {
  return Array.from({ length: count }, (_, i) => JSON.stringify({
    type: 'assistant', sessionId: 'sess-1', version,
    message: { role: 'assistant', content: [{ type: 'text', text: `entry-${i}` }] }
  }));
}

// ---------------------------------------------------------------------------
// sessionTranscriptEnded through the real reclaim boundary
// ---------------------------------------------------------------------------

describe('sessionTranscriptEnded via openDeclaredOutputWindow reclaim', () => {
  beforeEach(() => {
    writeBlueprintHandoff();
  });

  test('reclaims when the transcript ends on a cost-state line, reading only the tail', () => {
    const transcript = writeTranscript('ended.jsonl', [...transcriptEntries(4000), JSON.stringify({ type: 'cost-state' })]);
    seedState(transcript);
    const surface = spyReadSurface(transcript);
    let thrown: Error | null = null;
    try {
      openWindow();
    } catch (e) {
      thrown = e as Error;
    } finally {
      surface.restore();
    }
    expect(thrown, 'ended transcript must reclaim, not refuse').toBeNull();
    const state = readState();
    expect(attemptKeys(state).some((k) => k.startsWith(NEW_KEY)), 'old record preserved in attempt_records').toBe(true);
    expect(dispatches(state)[NEW_KEY].session_id).toBe('sess-new');
    assertTailOnly(surface, fs.statSync(transcript).size);
  });

  test('observes the transcript outside the state lock and refuses a replaced dispatch', () => {
    const transcript: string = writeTranscript('reclaim-race.jsonl', [JSON.stringify({ type: 'cost-state' })]);
    const liveTranscript: string = writeTranscript('reclaim-race-live.jsonl', transcriptEntries(1));
    seedState(transcript);
    const statePath: string = path.join(rootSpecDir(), STATE_REL);
    const locksAtRead: boolean[] = [];
    const originalOpen: typeof fs.openSync = fs.openSync;
    const openSpy: ReturnType<typeof spyOn<typeof fs, 'openSync'>> = spyOn(fs, 'openSync')
      .mockImplementation(((file: fs.PathLike, flags: fs.OpenMode, mode?: fs.Mode): number => {
        if (String(file) === transcript) {
          const locked: boolean = fs.existsSync(`${statePath}.lock`);
          locksAtRead.push(locked);
          if (!locked) {
            mutateHookStateStrict((state: HookStateData): void => {
              const existing: SkillDispatch = state.skill_dispatches![NEW_KEY];
              state.skill_dispatches![NEW_KEY] = {
                ...existing,
                session_id: 'sess-concurrent',
                opened_at: existing.opened_at + 1,
                caller_transcript_path: liveTranscript
              };
            });
          }
        }
        return originalOpen(file, flags, mode);
      }) as typeof fs.openSync);
    try {
      expect(() => openWindow()).toThrow('Blueprint dispatch admission refused');
    } finally {
      openSpy.mockRestore();
    }
    expect(locksAtRead).toEqual([false]);
    expect(dispatches(readState())[NEW_KEY].session_id).toBe('sess-concurrent');
    expect(attemptKeys(readState())).toEqual([]);
  });

  test('refuses a live transcript (no cost-state last line), tail reads only', () => {
    const transcript = writeTranscript('live.jsonl', transcriptEntries(4000));
    seedState(transcript);
    const surface = spyReadSurface(transcript);
    let thrown: Error | null = null;
    try {
      openWindow();
    } catch (e) {
      thrown = e as Error;
    } finally {
      surface.restore();
    }
    expect(thrown?.message ?? '', 'live transcript must refuse reclaim').toContain('Blueprint dispatch admission refused');
    assertTailOnly(surface, fs.statSync(transcript).size);
  });

  test('reclaims when the last line is longer than the first read window', () => {
    const lastLine = JSON.stringify({ type: 'cost-state', pad: WINDOW_GROWTH_LINE });
    const transcript = writeTranscript('long-last.jsonl', [...transcriptEntries(50), lastLine]);
    seedState(transcript);
    const surface = spyReadSurface(transcript);
    let thrown: Error | null = null;
    try {
      openWindow();
    } catch (e) {
      thrown = e as Error;
    } finally {
      surface.restore();
    }
    expect(thrown, 'a last line longer than the first window must still be read whole').toBeNull();
    expect(dispatches(readState())[NEW_KEY].session_id).toBe('sess-new');
    const size = fs.statSync(transcript).size;
    assertTailOnly(surface, size, { allowWhole: true });
    expect(surface.totalBytes, 'window must grow to cover the >100KB last line').toBeGreaterThanOrEqual(WINDOW_GROWTH_LINE.length);
  });

  test('trailing blank lines are ignored: last non-empty line decides', () => {
    const p = path.join(scratchDir, 'trailing-blanks.jsonl');
    fs.writeFileSync(p, [...transcriptEntries(10), JSON.stringify({ type: 'cost-state' }), '', '  ', ''].join('\n'));
    seedState(p);
    let thrown: Error | null = null;
    try {
      openWindow();
    } catch (e) {
      thrown = e as Error;
    }
    expect(thrown).toBeNull();
    expect(dispatches(readState())[NEW_KEY].session_id).toBe('sess-new');
  });

  test('refuses when the last non-empty line is not cost-state JSON', () => {
    const p = writeTranscript('non-json-last.jsonl', [...transcriptEntries(10), 'not json at all']);
    seedState(p);
    expect(() => openWindow()).toThrow('Blueprint dispatch admission refused');
  });

  test('refuses on an unreadable transcript path, matching base (never guesses)', () => {
    seedState(path.join(scratchDir, 'does-not-exist.jsonl'));
    expect(() => openWindow()).toThrow('Blueprint dispatch admission refused');
  });

  test('refuses when the record carries no caller transcript path', () => {
    seedState(undefined);
    expect(() => openWindow()).toThrow('Blueprint dispatch admission refused');
  });
});

// ---------------------------------------------------------------------------
// latestVersionStamp
// ---------------------------------------------------------------------------

describe('latestVersionStamp tail reads', () => {
  test('returns the last version stamp reading only the tail', () => {
    const p = writeTranscript('stamp.jsonl', transcriptEntries(4000));
    const surface = spyReadSurface(p);
    let stamp: string | null = null;
    try {
      stamp = latestVersionStamp(p);
    } finally {
      surface.restore();
    }
    expect(stamp).toBe('2.1.289');
    assertTailOnly(surface, fs.statSync(p).size);
  });

  test('last stamp wins over an earlier different one, reads stay in the tail window', () => {
    const lines = [JSON.stringify({ type: 'assistant', version: '2.0.0' }), ...transcriptEntries(5000, '2.1.300')];
    const p = writeTranscript('two-stamps.jsonl', lines);
    const surface = spyReadSurface(p);
    let stamp: string | null = null;
    try {
      stamp = latestVersionStamp(p);
    } finally {
      surface.restore();
    }
    expect(stamp).toBe('2.1.300');
    assertTailOnly(surface, fs.statSync(p).size);
  });

  test('a version line longer than the first read window still returns its stamp', () => {
    const last = JSON.stringify({ type: 'assistant', version: '2.9.9', pad: WINDOW_GROWTH_LINE });
    const p = writeTranscript('long-stamp.jsonl', [...transcriptEntries(50), last]);
    const surface = spyReadSurface(p);
    let stamp: string | null = null;
    try {
      stamp = latestVersionStamp(p);
    } finally {
      surface.restore();
    }
    expect(stamp).toBe('2.9.9');
    assertTailOnly(surface, fs.statSync(p).size, { allowWhole: true });
  });

  test('named exception: a non-object JSON line after the last stamp now returns the stamp', () => {
    const lines = [...transcriptEntries(100), '5'];
    const p = writeTranscript('non-object-line.jsonl', lines);
    expect(latestVersionStamp(p)).toBe('2.1.289');
  });

  test('an unparseable line after the last stamp is skipped like the base', () => {
    const lines = [...transcriptEntries(100), 'not json at all'];
    const p = writeTranscript('unparseable-line.jsonl', lines);
    expect(latestVersionStamp(p)).toBe('2.1.289');
  });

  test('returns null for an unstamped or unreadable transcript', () => {
    const p = writeTranscript('unstamped.jsonl', transcriptEntries(10).map((l) => {
      const e = JSON.parse(l) as Record<string, unknown>;
      delete e.version;
      return JSON.stringify(e);
    }));
    expect(latestVersionStamp(p)).toBeNull();
    expect(latestVersionStamp(path.join(scratchDir, 'missing.jsonl'))).toBeNull();
  });

  test('stops at the needed boundary: stamp near the end of a large file', () => {
    const lines = [...transcriptEntries(20000), ...transcriptEntries(500, '2.2.2')];
    const p = writeTranscript('boundary.jsonl', lines);
    const size = fs.statSync(p).size;
    const surface = spyReadSurface(p);
    let stamp: string | null = null;
    try {
      stamp = latestVersionStamp(p);
    } finally {
      surface.restore();
    }
    expect(stamp).toBe('2.2.2');
    assertTailOnly(surface, size);
  });
});

// ---------------------------------------------------------------------------
// latestVersionStamp subprocess probe: the same assertions where in-process
// spying is impossible (keeps the fs spy scoped per call)
// ---------------------------------------------------------------------------

function stampProbe(transcriptPath: string): SpawnSyncReturns<string> {
  const source = [
    `const m = await import(${JSON.stringify(evidenceUrl)});`,
    `console.log('STAMP:' + JSON.stringify(m.latestVersionStamp(${JSON.stringify(transcriptPath)})));`,
  ].join('\n');
  return spawnSync(process.execPath, ['-e', source], {
    cwd: worktreeRoot,
    env: { ...process.env, CLAUDE_PROJECT_DIR: scratchDir, TAMDOMA_TEST_SPEC_ROOT: path.join(scratchDir, '.spec') },
    encoding: 'utf8',
  });
}

describe('latestVersionStamp subprocess sanity', () => {
  test('probe returns the same stamp the in-process call returns', () => {
    const p = writeTranscript('probe.jsonl', transcriptEntries(20, '2.5.5'));
    const result = stampProbe(p);
    expect(result.status, `probe failed: ${result.stderr}`).toBe(0);
    const line = result.stdout.split('\n').find((l) => l.startsWith('STAMP:')) ?? 'STAMP:null';
    expect(JSON.parse(line.slice(6))).toBe('2.5.5');
  });
});
