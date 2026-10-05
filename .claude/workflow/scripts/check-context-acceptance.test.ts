import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, expect, test } from 'bun:test';
import type { CaseEvidence } from './check-context-acceptance';

const roots: string[] = [];
const fixtures: string = path.resolve(import.meta.dir, '../../hooks/tests/fixtures');
const childId: string = 'ab8db315a1812517c';
const otherId: string = 'adb8ff3fa575a9716';
const fullUsage: CaseEvidence['tokens'] = { input: 28, output: 2957, cache_read: 532465, cache_creation: 269851 };
const oldUsage: CaseEvidence['tokens'] = { input: 20, output: 2265, cache_read: 355648, cache_creation: 120465 };

interface SavedDispatch {
  skill: string;
  agent_id: string;
  transcript_path: string;
}

interface CombinedEvidence extends CaseEvidence {
  parent_transcript_path: string;
  dispatches?: SavedDispatch[];
}

function recordedCase(): { root: string; evidence: CombinedEvidence } {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), 'combined-evidence-'));
  roots.push(root);
  const dir: string = path.join(root, 'cases', 'combined');
  fs.mkdirSync(dir, { recursive: true });
  fs.copyFileSync(path.join(fixtures, 'context-delivery/recordings/combined/transcript.jsonl'), path.join(dir, 'slot.jsonl'));
  fs.copyFileSync(path.join(fixtures, 'context-acceptance/combined-child.jsonl'), path.join(dir, 'route.jsonl'));
  fs.copyFileSync(path.join(fixtures, 'context-acceptance/combined-parent.jsonl'), path.join(dir, 'parent.jsonl'));
  return {
    root,
    evidence: {
      case: 'combined', claude_version: '2.1.289 (Claude Code)',
      argv: ['claude', '-p', '--output-format', 'json', '--allowedTools', 'Skill'],
      cwd: '/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer',
      started_at: '2026-10-05T09:57:55.735Z', finished_at: '2026-10-05T09:58:26.767Z',
      wall_seconds: 31.03, session_id: '913c571a-d83f-4aae-b3ea-54be6a2908db',
      tokens: fullUsage, transcript_path: 'slot.jsonl', failure_path: null,
      observed: { kind: 'transcript', verdict: 'ok', detail: 'saved combined session' },
      passed: true, notes: 'dispatches=2 all_ok=true', agent_id: childId,
      parent_transcript_path: 'parent.jsonl',
      dispatches: [
        { skill: 'meta-batch-slot-1', agent_id: childId, transcript_path: 'slot.jsonl' },
        { skill: 'dev-build-astro', agent_id: otherId, transcript_path: 'route.jsonl' },
      ],
    },
  };
}

function check(root: string, evidence: CombinedEvidence): { code: number; output: string } {
  fs.writeFileSync(path.join(root, 'cases/combined/evidence.json'), JSON.stringify(evidence));
  const result: ReturnType<typeof Bun.spawnSync> = Bun.spawnSync([
    'bun', path.join(import.meta.dir, 'check-context-acceptance.ts'), '--evidence-dir', root,
  ], { stdout: 'pipe', stderr: 'pipe' });
  return { code: result.exitCode, output: result.stdout.toString() + result.stderr.toString() };
}

afterEach(() => {
  for (const root of roots.splice(0)) fs.rmSync(root, { recursive: true, force: true });
});

test('combined receipt requires the two archived child identities', () => {
  const { root, evidence }: ReturnType<typeof recordedCase> = recordedCase();
  const { dispatches, ...original }: CombinedEvidence = evidence;
  const result: ReturnType<typeof check> = check(root, { ...original, tokens: oldUsage });
  expect(result.code, result.output).toBe(1);
});

test('combined receipt checks the second child against its actual identity', () => {
  const { root, evidence }: ReturnType<typeof recordedCase> = recordedCase();
  const invalid: CombinedEvidence = {
    ...evidence,
    dispatches: [
      { skill: 'meta-batch-slot-1', agent_id: childId, transcript_path: 'slot.jsonl' },
      { skill: 'dev-build-astro', agent_id: childId, transcript_path: 'route.jsonl' },
    ],
  };
  const result: ReturnType<typeof check> = check(root, invalid);
  expect(result.code, result.output).toBe(1);
});

test('combined receipt rejects totals that omit the route child', () => {
  const { root, evidence }: ReturnType<typeof recordedCase> = recordedCase();
  const result: ReturnType<typeof check> = check(root, { ...evidence, tokens: oldUsage });
  expect(result.code, result.output).toBe(1);
});

test('combined receipt accepts both real children and their complete usage', () => {
  const { root, evidence }: ReturnType<typeof recordedCase> = recordedCase();
  const result: ReturnType<typeof check> = check(root, evidence);
  expect(result.code, result.output).toBe(0);
});
