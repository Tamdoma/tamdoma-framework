import { afterAll, expect, test } from 'bun:test';
import { execFileSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { runStageValid, runVerdict, sessionLogStatus } from '../../workflow/scripts/run-internal-gate-function-proof';

const root: string = path.resolve(import.meta.dir, '../../..');
const revision: string = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
const earlierRevision: string = execFileSync('git', ['rev-parse', 'HEAD^'], { cwd: root, encoding: 'utf8' }).trim();
const recording: string = path.join(import.meta.dir, 'fixtures/internal-gate-function/recordings/fidelity');
const temporary: string = fs.mkdtempSync(path.join(os.tmpdir(), 'internal-gate-resume-'));
const stage: Parameters<typeof runStageValid>[1] = {
  name: 'fidelity',
  phase: 'development-component-build',
  projectRel: 'website/internal-gate-function-proof/fidelity',
  gateRel: '.claude/skills/dev-build-astro/subroutines/phases/fidelity-gate.md',
  handoffId: 'internal-gate-proof-fidelity',
};

afterAll(() => fs.rmSync(temporary, { recursive: true, force: true }));

function cachedRun(name: string, sourceRevision: string): string {
  const output: string = path.join(temporary, name);
  const stageDirectory: string = path.join(output, 'stages/run-fidelity');
  const evidence: string = path.join(stageDirectory, 'evidence');
  fs.mkdirSync(evidence, { recursive: true });
  fs.cpSync(path.join(recording, 'project'), path.join(evidence, 'project'), { recursive: true });
  fs.copyFileSync(path.join(recording, 'child-transcript.jsonl'), path.join(evidence, 'child-transcript.jsonl'));
  fs.copyFileSync(path.join(recording, 'gate_report.txt'), path.join(evidence, 'gate-report.txt'));
  fs.writeFileSync(path.join(stageDirectory, 'manifest.json'), JSON.stringify({
    stage: 'run-fidelity', revision: sourceRevision, verdict: 'non-blocking',
  }));
  return output;
}

test('re-recording at a new revision rejects the earlier live run', () => {
  expect(runStageValid(cachedRun('earlier-recording', earlierRevision), stage)).toBeNull();
});

test('an interrupted proof can reuse a completed run at its current revision', () => {
  expect(runStageValid(cachedRun('current-revision', revision), stage)?.revision).toBe(revision);
});

// The recorded halted pre-page run's verdict was structured status, not prose:
// session-log frontmatter `status: halted` + `result: "HALT: INVALID_CONFIG"`
// while the transcript only embedded the word HALT inside sentences.
test('a halted session log can never read as a non-blocking run', () => {
  expect(runVerdict({ haltEvidence: [], sessionStatus: 'halted', reverifyOk: true })).toBe('halted');
  expect(runVerdict({ haltEvidence: [], sessionStatus: 'success', reverifyOk: true })).toBe('non-blocking');
  expect(runVerdict({ haltEvidence: [], sessionStatus: null, reverifyOk: true })).toBe('failed');
  expect(runVerdict({ haltEvidence: ['HALT: INVALID_CONFIG'], sessionStatus: 'success', reverifyOk: true })).toBe('halted');
});

test('sessionLogStatus reads the structured status frontmatter', () => {
  const log: string = path.join(temporary, 'halted-log.md');
  fs.writeFileSync(log, '---\nskill: "dev-build-astro"\nstatus: halted\nresult: "HALT: INVALID_CONFIG"\n---\n\n# log\n');
  expect(sessionLogStatus(log)).toBe('halted');
  expect(sessionLogStatus(path.join(temporary, 'missing.md'))).toBeNull();
});

// log-facts-contract.md makes `status` optional; the effective status mirrors
// `result`. A DONE/PARTIAL log written without `status` must still resolve.
test('sessionLogStatus mirrors result when status is absent', () => {
  const done: string = path.join(temporary, 'done-log.md');
  fs.writeFileSync(done, '---\nskill: "dev-build-astro"\nresult: DONE\ncoverage: complete\n---\n\n# log\n');
  expect(sessionLogStatus(done)).toBe('success');
  const partial: string = path.join(temporary, 'partial-log.md');
  fs.writeFileSync(partial, '---\nskill: "dev-build-astro"\nresult: "PARTIAL"\n---\n\n# log\n');
  expect(sessionLogStatus(partial)).toBe('partial');
  const bare: string = path.join(temporary, 'no-facts-log.md');
  fs.writeFileSync(bare, '---\nskill: "dev-build-astro"\n---\n\n# log\n');
  expect(sessionLogStatus(bare)).toBeNull();
});
