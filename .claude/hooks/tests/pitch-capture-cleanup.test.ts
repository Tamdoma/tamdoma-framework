import { expect, test } from 'bun:test';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cleanupSuccessfulCapture, parseArgs } from './fixtures/client-voice-spine/scripts/capture-stage-4-pitch';

test('successful pitch cleanup preserves unrelated evidence in the caller holder', () => {
  const holder: string = mkdtempSync(join(tmpdir(), 'pitch-cleanup-'));
  try {
    const sentinel: string = join(holder, 'existing-report.md');
    writeFileSync(sentinel, 'existing evidence\n');
    const args: ReturnType<typeof parseArgs> = parseArgs(['--case', 'accept', '--evidence-root', holder]);
    const caseDir: string = join(holder, 'accept-sonnet55-high');
    mkdirSync(join(caseDir, 'consumer'), { recursive: true });
    cleanupSuccessfulCapture(args, [caseDir]);
    expect(existsSync(caseDir)).toBe(false);
    expect(existsSync(sentinel)).toBe(true);
    expect(readFileSync(sentinel, 'utf8')).toBe('existing evidence\n');
  } finally {
    rmSync(holder, { recursive: true, force: true });
  }
});

test('successful pitch cleanup removes its own default root', () => {
  // Outside run-check the default root is a mkdtemp: run-check's
  // AKROGON_EVIDENCE would make parseArgs return that env root instead.
  const savedEvidenceRoot: string | undefined = process.env.AKROGON_EVIDENCE;
  delete process.env.AKROGON_EVIDENCE;
  const args: ReturnType<typeof parseArgs> = parseArgs(['--case', 'accept']);
  if (savedEvidenceRoot !== undefined) process.env.AKROGON_EVIDENCE = savedEvidenceRoot;
  try {
    const caseDir: string = join(args.evidenceRoot, 'accept-sonnet55-high');
    mkdirSync(caseDir);
    cleanupSuccessfulCapture(args, [caseDir]);
    expect(existsSync(args.evidenceRoot)).toBe(false);
  } finally {
    rmSync(args.evidenceRoot, { recursive: true, force: true });
  }
});
