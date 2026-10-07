import { afterAll, expect, test } from 'bun:test';
import { execFileSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { runStageValid } from '../../workflow/scripts/run-internal-gate-function-proof';

const root: string = path.resolve(import.meta.dir, '../../..');
const revision: string = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
const recording: string = path.join(import.meta.dir, 'fixtures/internal-gate-function/recordings/fidelity');
const meta: { source_revision: string } = JSON.parse(fs.readFileSync(path.join(recording, 'meta.json'), 'utf8'));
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
  expect(runStageValid(cachedRun('earlier-recording', meta.source_revision), stage)).toBeNull();
});

test('an interrupted proof can reuse a completed run at its current revision', () => {
  expect(runStageValid(cachedRun('current-revision', revision), stage)?.revision).toBe(revision);
});
