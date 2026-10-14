import { expect, test } from 'bun:test';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cleanupSuccessfulCapture, parseArgs } from './fixtures/client-voice-spine/scripts/capture-stage-4-pitch';

/**
 * capture-failure-layouts Test
 *
 * In-process coverage of each capture driver's failure-evidence layout: the
 * per-driver writeRecording / case-dir reduction that capture-failure-mode's
 * spawned runs asserted per driver. The shared failure path itself
 * (createReplayConsumer -> 'claude exited 1' -> finishEvidenceRun cleanup,
 * caller holder vs printed default root) is proven by the two spawned runs
 * kept in capture-failure-mode.test.ts.
 *
 * Synthesis seed: pitch's exported cleanup is exercised against a caller
 * holder; implement extends this file with one exported-writer call per
 * driver (landing, local, research, website, review, verify).
 */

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
