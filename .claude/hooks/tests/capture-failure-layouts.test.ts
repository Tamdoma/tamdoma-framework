import { expect, test } from 'bun:test';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import type { ReplayConsumer } from '../../workflow/scripts/lib/satellite-replay-consumer';
import { failureDir as landingFailureDir, writeRecording as landingWriteRecording } from './fixtures/client-voice-spine/scripts/capture-landing';
import { failureDir as localFailureDir, writeRecording as localWriteRecording } from './fixtures/client-voice-spine/scripts/capture-local';
import { failureDir as researchFailureDir, writeRecording as researchWriteRecording } from './fixtures/client-voice-spine/scripts/capture-research';
import { keepFailure } from './fixtures/client-voice-spine/scripts/capture-review';
import {
  cleanupSuccessfulCapture,
  evidenceDirFor,
  parseArgs,
  reduceToKeptSet,
} from './fixtures/client-voice-spine/scripts/capture-stage-4-pitch';
import { failureDir as websiteFailureDir, writeRecording as websiteWriteRecording } from './fixtures/client-voice-spine/scripts/capture-website';

/**
 * capture-failure-layouts Test
 *
 * In-process coverage of each capture driver's failure-evidence layout: the
 * per-driver writeRecording / keepFailure / reduceToKeptSet calls that
 * capture-failure-mode's spawned runs asserted per driver. The shared failure
 * path itself (createReplayConsumer -> 'claude exited 1' -> finishEvidenceRun
 * cleanup, caller holder vs printed default root) is proven by the two
 * spawned runs kept in capture-failure-mode.test.ts.
 *
 * Each case drives the driver's exported writer on a synthetic consumer tree
 * inside a caller holder and asserts the same boundary the deleted spec's
 * requiredRel/allowedRootEntry regexes expressed: the failure dir matches the
 * driver's own naming function, the named evidence file exists, the caller
 * sentinel survives, and no other root entries appear.
 */

const SENTINEL = 'sentinel.txt';

interface Holder {
  scratch: string;
  holder: string;
}

// A caller evidence holder: mkdtemp scratch plus a sentinel file the cleanup
// must not touch.
const holderWithSentinel = (): Holder => {
  const scratch: string = mkdtempSync(join(tmpdir(), 'cfm-layout-'));
  const holder: string = join(scratch, 'holder');
  mkdirSync(holder, { recursive: true });
  writeFileSync(join(holder, SENTINEL), 'unrelated caller evidence\n');
  return { scratch, holder };
};

const fakeConsumer = (scratch: string): ReplayConsumer => ({
  root: join(scratch, 'consumer'),
  revision: 'deadbeef',
  env: {},
  trap_log_path: join(scratch, 'consumer-trap.log'),
  trap_preload_flag: '--preload=nope',
  tracked_bytes: [],
});

// All paths under dir (files and dirs), relative, sorted — same walk as
// capture-failure-mode's tree().
const tree = (dir: string): string[] => {
  const out: string[] = [];
  const visit = (prefix: string): void => {
    for (const name of readdirSync(join(dir, prefix))) {
      const rel: string = prefix === '' ? name : prefix + '/' + name;
      out.push(rel);
      if (statSync(join(dir, rel)).isDirectory()) visit(rel);
    }
  };
  visit('');
  return out.sort();
};

// The boundary assertions every layout case shares: a caller holder gains
// exactly the failure entry, the named evidence exists inside it, and the
// sentinel survives.
const expectKeptLayout = (holder: string, expected: { failurePrefix: RegExp; requiredRel: readonly RegExp[] }, label: string): void => {
  const entries: string[] = readdirSync(holder).sort();
  for (const entry of entries) {
    expect(entry === SENTINEL || expected.failurePrefix.test(entry), label + ': unexpected entry under evidence root: ' + entry + ' (all: ' + entries.join(', ') + ')').toBe(true);
  }
  const failureDirs: string[] = entries.filter((entry) => expected.failurePrefix.test(entry));
  expect(failureDirs.length, label + ': no failure evidence under ' + holder).toBe(1);
  const paths: string[] = tree(join(holder, failureDirs[0])).map((rel) => failureDirs[0] + '/' + rel);
  for (const required of expected.requiredRel) {
    expect(paths.some((rel) => required.test(rel)), label + ': missing kept evidence ' + required + ' in ' + paths.join(', ')).toBe(true);
  }
  expect(existsSync(join(holder, SENTINEL)), label + ': caller sentinel removed').toBe(true);
};

// runCase writers use <dir>/<NN>-<label>/ session dirs; a synthetic run with
// zero outcomes keeps only the artifact/script files the deleted specs named.
const emptyRun = (scratch: string): { consumer: ReplayConsumer } => {
  const consumer: ReplayConsumer = fakeConsumer(scratch);
  mkdirSync(consumer.root, { recursive: true });
  return { consumer };
};

const writeFile = (abs: string, content: string): void => {
  mkdirSync(dirname(abs), { recursive: true });
  writeFileSync(abs, content);
};

// local's writeRecording inlines meta.json and shells 'claude --version': pin
// PATH to a stub for the call so the layout case does not need a live claude.
const withStubClaude = (scratch: string, run: () => void): void => {
  const bin: string = join(scratch, 'bin');
  mkdirSync(bin, { recursive: true });
  writeFileSync(join(bin, 'claude'), '#!/bin/sh\necho stub-claude-0.0.0\n');
  chmodSync(join(bin, 'claude'), 0o755);
  const saved: string | undefined = process.env.PATH;
  process.env.PATH = bin + delimiter + (saved ?? '');
  try {
    run();
  } finally {
    if (saved === undefined) delete process.env.PATH;
    else process.env.PATH = saved;
  }
};

test('landing failure recording nests the case under failure-<case>-<stamp>', () => {
  const { scratch, holder }: Holder = holderWithSentinel();
  try {
    const run = emptyRun(scratch);
    writeFile(join(run.consumer.root, '.spec/workspaces/landing-pages/orchestrator/handoffs/landing-stop-copy-prep-001.json'), '{}\n');
    const dest: string = landingFailureDir(holder, 'stop');
    landingWriteRecording(join(dest, 'stop'), { consumer: run.consumer, outcomes: [] });
    expectKeptLayout(
      holder,
      {
        failurePrefix: /^failure-stop-[^/]+$/,
        requiredRel: [/^failure-stop-[^/]+\/stop\/artifacts\/workspaces\/landing-pages\/orchestrator\/handoffs\/landing-stop-copy-prep-001\.json$/],
      },
      'landing',
    );
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
});

test('research failure recording nests the case under failure-<case>-<stamp>', () => {
  const { scratch, holder }: Holder = holderWithSentinel();
  try {
    const run = emptyRun(scratch);
    writeFile(join(run.consumer.root, '.spec/workspaces/website/orchestrator/handoffs/research-build-001.json'), '{}\n');
    const dest: string = researchFailureDir(holder, 'build');
    researchWriteRecording(join(dest, 'build'), {
      consumer: run.consumer,
      outcomes: [],
      scripts: [{ label: 'seed', argv: ['bun', 'x.ts'], stdout: 'ok', stderr: '', status: 0 }],
    });
    expectKeptLayout(
      holder,
      {
        failurePrefix: /^failure-build-[^/]+$/,
        requiredRel: [
          /^failure-build-[^/]+\/build\/scripts\.json$/,
          /^failure-build-[^/]+\/build\/artifacts\/workspaces\/website\/orchestrator\/handoffs\/research-build-001\.json$/,
        ],
      },
      'research',
    );
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
});

test('website failure recording nests the case under failure-<case>-<stamp>', () => {
  const { scratch, holder }: Holder = holderWithSentinel();
  try {
    const run = emptyRun(scratch);
    writeFile(join(run.consumer.root, '.spec/workspaces/website/orchestrator/handoffs/website-stop-prep-001.json'), '{}\n');
    const dest: string = websiteFailureDir(holder, 'stop');
    websiteWriteRecording(join(dest, 'stop'), {
      consumer: run.consumer,
      caseDir: join(scratch, 'caseDir-unused'),
      outcomes: [],
      scripts: [{ label: 'seed', argv: ['bun', 'x.ts'], stdout: 'ok' }],
      snapshots: {},
    });
    expectKeptLayout(
      holder,
      {
        failurePrefix: /^failure-stop-[^/]+$/,
        requiredRel: [
          /^failure-stop-[^/]+\/stop\/scripts\.json$/,
          /^failure-stop-[^/]+\/stop\/artifacts\/workspaces\/website\/orchestrator\/handoffs\/website-stop-prep-001\.json$/,
        ],
      },
      'website',
    );
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
});

test('local failure recording is the flat recording dir under failure-<case>-<stamp>', () => {
  const { scratch, holder }: Holder = holderWithSentinel();
  try {
    const dest: string = localFailureDir(holder, 'sab');
    const stage: string = join(scratch, 'stage');
    writeFile(join(stage, 'snapshots', 's1', 'log.md'), 'staged step output\n');
    withStubClaude(scratch, (): void => {
      localWriteRecording(
        dest,
        {
          consumer: fakeConsumer(scratch),
          stage,
          completed: 0,
          outcomes: [],
          scripts: [{ label: 'seed', argv: ['bun', 'x.ts'], stdout: 'ok', stderr: '', status: 0 }],
          hashes: {},
        },
        'bun capture-local.ts --case sab',
        'sab',
      );
    });
    expectKeptLayout(
      holder,
      {
        failurePrefix: /^failure-sab-[^/]+$/,
        requiredRel: [
          /^failure-sab-[^/]+\/scripts\.json$/,
          /^failure-sab-[^/]+\/meta\.json$/,
          /^failure-sab-[^/]+\/snapshots\/hashes\.json$/,
          /^failure-sab-[^/]+\/snapshots\/s1\/log\.md$/,
        ],
      },
      'local',
    );
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
});

test('review failure keeps the partial lane tree under failures/<pin>-<lane>', () => {
  const { scratch, holder }: Holder = holderWithSentinel();
  try {
    const laneDir: string = join(holder, 'record', 'sonnet55-high', 'website');
    writeFile(join(laneDir, 'marker.txt'), 'partial lane evidence\n');
    keepFailure(holder, laneDir, 'sonnet55-high', 'website', new Error('claude exited 1'));
    const entries: string[] = readdirSync(holder).sort();
    for (const entry of entries) {
      expect(/^(failures|record|sentinel.txt)$/.test(entry), 'review: unexpected entry under evidence root: ' + entry).toBe(true);
    }
    expect(existsSync(join(holder, 'failures', 'sonnet55-high-website', 'error.txt')), 'review: missing failures/<pin>-<lane>/error.txt').toBe(true);
    expect(existsSync(join(holder, 'failures', 'sonnet55-high-website', 'marker.txt')), 'review: lane dir not copied into failures/').toBe(true);
    expect(existsSync(join(laneDir, 'marker.txt')), 'review: partial record/ lane tree removed').toBe(true);
    expect(existsSync(join(holder, SENTINEL)), 'review: caller sentinel removed').toBe(true);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
});

test('pitch failure reduction keeps failure.json plus consumer .spec/.temp only', () => {
  const { scratch, holder }: Holder = holderWithSentinel();
  try {
    const caseDir: string = evidenceDirFor(holder, 'accept');
    writeFile(join(caseDir, 'consumer', '.spec', 'orchestrator', 'state.md'), 'state\n');
    writeFile(join(caseDir, 'consumer', '.temp', 'out', 'pitch-copy.json'), '{}\n');
    writeFile(join(caseDir, 'consumer', 'node_modules', 'dep', 'index.js'), 'module\n');
    writeFile(join(caseDir, 'consumer', '.claude', 'settings.json'), '{}\n');
    writeFile(join(caseDir, 'stray-scratch.txt'), 'scratch\n');
    reduceToKeptSet(holder, 'accept', new Error('claude exited 1'));
    expectKeptLayout(
      holder,
      {
        failurePrefix: /^accept-sonnet55-high$/,
        requiredRel: [/^accept-sonnet55-high\/failure\.json$/, /^accept-sonnet55-high\/consumer\/\.spec\//, /^accept-sonnet55-high\/consumer\/\.temp\//],
      },
      'pitch',
    );
    expect(existsSync(join(caseDir, 'consumer', 'node_modules')), 'pitch: consumer node_modules survived the reduction').toBe(false);
    expect(existsSync(join(caseDir, 'consumer', '.claude')), 'pitch: consumer .claude survived the reduction').toBe(false);
    expect(existsSync(join(caseDir, 'stray-scratch.txt')), 'pitch: scratch entry survived the reduction').toBe(false);
    const failure = JSON.parse(readFileSync(join(caseDir, 'failure.json'), 'utf8')) as { case?: unknown; error?: unknown };
    expect(failure.case).toBe('accept');
    expect(String(failure.error)).toContain('claude exited 1');
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
});

test('pitch cleanup against a caller holder keeps unrelated evidence (in-process baseline)', () => {
  const holder: string = mkdtempSync(join(tmpdir(), 'cfm-layout-'));
  try {
    const sentinel: string = join(holder, 'sentinel.txt');
    writeFileSync(sentinel, 'unrelated caller evidence\n');
    const args: ReturnType<typeof parseArgs> = parseArgs(['--case', 'accept', '--evidence-root', holder]);
    const caseDir: string = join(holder, 'accept-sonnet55-high');
    mkdirSync(join(caseDir, 'consumer'), { recursive: true });
    cleanupSuccessfulCapture(args, [caseDir]);
    expect(existsSync(caseDir)).toBe(false);
    expect(existsSync(sentinel)).toBe(true);
    expect(readFileSync(sentinel, 'utf8')).toBe('unrelated caller evidence\n');
  } finally {
    rmSync(holder, { recursive: true, force: true });
  }
});
