import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { expect, test } from 'bun:test';

const repoRoot: string = path.resolve(__dirname, '../../..');
const recordingsRoot: string = path.join(__dirname, 'fixtures/apply-change-routes/recordings');
const checker: string = path.join(repoRoot, '.claude/workflow/scripts/check-apply-change-proof.ts');
const cases: readonly string[] = ['compositions', 'write-content'];

interface RecordingMeta {
  model: string;
  child_models: string[];
  argv: string[];
  captured_at: string;
  session_id: string;
  leaf_revision: string;
}

function stageEvidence(root: string, caseName: string): void {
  const source: string = path.join(recordingsRoot, caseName);
  const dest: string = path.join(root, 'cases', caseName);
  const meta: RecordingMeta = JSON.parse(fs.readFileSync(path.join(source, 'meta.json'), 'utf8')) as RecordingMeta;
  fs.mkdirSync(dest, { recursive: true });
  for (const file of ['handoff.json', 'changed-files.json']) {
    fs.copyFileSync(path.join(source, file), path.join(dest, file));
  }
  fs.copyFileSync(path.join(source, 'worker.log.md'), path.join(dest, caseName + '.log.md'));
  fs.copyFileSync(path.join(source, 'child-transcript.jsonl'), path.join(dest, 'child-transcript.jsonl'));
  fs.writeFileSync(path.join(dest, 'evidence.json'), JSON.stringify({
    case: caseName,
    session_id: meta.session_id,
    argv: meta.argv,
    cwd: repoRoot,
    started_at: meta.captured_at,
    finished_at: meta.captured_at,
    wall_seconds: 0,
    model: meta.model,
    child_models: meta.child_models,
    child_transcript_path: '.claude/transcripts/child.jsonl',
    leaf_revision: meta.leaf_revision,
    consumer_revision: meta.leaf_revision,
  }));
}

for (const missing of cases) {
  test(`proof checker rejects evidence missing ${missing}`, () => {
    const root: string = fs.mkdtempSync(path.join(os.tmpdir(), 'apply-change-proof-'));
    try {
      for (const caseName of cases.filter((name: string): boolean => name !== missing)) {
        stageEvidence(root, caseName);
      }
      const result: ReturnType<typeof Bun.spawnSync> = Bun.spawnSync(['bun', checker, '--evidence-dir', root], {
        cwd: repoRoot,
        stdout: 'pipe',
        stderr: 'pipe',
      });
      expect(result.exitCode).toBe(1);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
}
