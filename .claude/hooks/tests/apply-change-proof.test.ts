import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { expect, test } from 'bun:test';
import { diffTrees } from '../../workflow/scripts/lib/apply-change-diff';

const repoRoot: string = path.resolve(__dirname, '../../..');
const recordingsRoot: string = path.join(__dirname, 'fixtures/apply-change-routes/recordings');
const checker: string = path.join(repoRoot, '.claude/workflow/scripts/check-apply-change-proof.ts');
const driver: string = path.join(repoRoot, '.claude/workflow/scripts/run-apply-change-proof.ts');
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

test('batch capture gives the no-change case the original writing fixture', () => {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), 'apply-change-batch-'));
  try {
    const consumer: string = path.join(root, 'consumer');
    const script: string = path.join(root, path.basename(driver));
    const lib: string = path.join(root, 'lib');
    const target: string = '.temp/apply-change-proof/writing/pages/drain-cleaning.md';
    const changes: Record<string, { before: string; after: string }> = JSON.parse(
      fs.readFileSync(path.join(recordingsRoot, 'write-content', 'changed-files.json'), 'utf8'),
    );
    fs.mkdirSync(lib);
    fs.copyFileSync(driver, script);
    fs.symlinkSync(
      path.join(path.dirname(driver), 'lib', 'apply-change-diff.ts'),
      path.join(lib, 'apply-change-diff.ts'),
    );
    fs.writeFileSync(path.join(lib, 'context-acceptance-consumer.ts'), `
      export const CONSUMER_ROOT = ${JSON.stringify(consumer)};
      export function createAcceptanceConsumer() {
        return { root: CONSUMER_ROOT, revision: 'test', env: {}, dispose() {} };
      }
    `);
    fs.writeFileSync(path.join(lib, 'session-trace.ts'), `
      import { copyFileSync, writeFileSync } from 'node:fs';
      import { join } from 'node:path';
      export function buildArgv() { return []; }
      export function launchSkillSession({ consumer, prompt }) {
        const file = join(consumer, ${JSON.stringify(target)});
        if (prompt.includes('/handoff-write-content.json')) {
          writeFileSync(file, ${JSON.stringify(changes[target].after)});
        }
        if (prompt.includes('/handoff-write-content-no-change.json')) {
          copyFileSync(file, join(consumer, 'no-change-input.md'));
        }
        return { session_id: 'test', argv: [], dispatches: [] };
      }
    `);
    for (const skill of ['design-create-compositions', 'write-content']) {
      const dir: string = path.join(consumer, '.claude', 'skills', skill);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'SKILL.md'), 'model: claude-sonnet-5-5\n');
    }
    const workflow: string = path.join(consumer, '.claude', 'workflow', 'scripts');
    fs.mkdirSync(workflow, { recursive: true });
    fs.writeFileSync(path.join(workflow, 'release-session-lease.ts'), '');

    const result: ReturnType<typeof Bun.spawnSync> = Bun.spawnSync(
      ['bun', script, '--case', 'all', '--evidence-dir', path.join(root, 'evidence')],
      { cwd: repoRoot, stdout: 'pipe', stderr: 'pipe' },
    );
    expect(result.exitCode, result.stderr.toString()).toBe(0);
    expect(fs.readFileSync(path.join(consumer, 'no-change-input.md'), 'utf8')).toBe(changes[target].before);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('capture diff reports an empty file added or removed', () => {
  const file: string = '.temp/apply-change-proof/writing/pages/empty.md';
  const present: Record<string, string> = { [file]: '' };
  const delta: Record<string, { before: string; after: string }> = { [file]: { before: '', after: '' } };

  expect(diffTrees({}, present)).toEqual(delta);
  expect(diffTrees(present, {})).toEqual(delta);
});
