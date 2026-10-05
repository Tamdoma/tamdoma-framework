import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, expect, test } from 'bun:test';
import type { CaseEvidence } from './check-context-acceptance';
import { paginate, PAGE_USABLE } from '../../skills/_shared/scripts/context-pages';
import { prepareAcceptanceFont } from './run-context-acceptance';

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
  fs.copyFileSync(path.join(fixtures, 'context-delivery/recordings/combined/child-ab8db315a1812517c.jsonl'), path.join(dir, 'slot.jsonl'));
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
    process.execPath, path.join(import.meta.dir, 'check-context-acceptance.ts'), '--evidence-dir', root,
  ], { stdout: 'pipe', stderr: 'pipe' });
  return { code: result.exitCode, output: String(result.stdout ?? '') + String(result.stderr ?? '') };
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
  expect(result.output).toContain('token-mismatch');
});

test('combined receipt accepts both real children and their complete usage', () => {
  const { root, evidence }: ReturnType<typeof recordedCase> = recordedCase();
  const result: ReturnType<typeof check> = check(root, evidence);
  expect(result.code, result.output).toBe(0);
});

// --- Repair pass F1-F3: case-level artifacts that stale evidence lacks ------

const OLDEV: string = path.resolve(import.meta.dir, '../../../.temp/context-acceptance/38af4c4');

function stubEvidence(caseName: string, overrides: Record<string, unknown>): CombinedEvidence {
  return {
    case: caseName, claude_version: '2.1.289 (Claude Code)',
    argv: ['claude', '-p', '--output-format', 'json', '--allowedTools', 'Skill'],
    cwd: '/x', started_at: '2026-10-05T00:00:00.000Z', finished_at: '2026-10-05T00:01:00.000Z',
    wall_seconds: 1, session_id: '00000000-0000-0000-0000-000000000000',
    tokens: fullUsage, transcript_path: 'transcript.jsonl', failure_path: null,
    observed: { kind: 'transcript', verdict: 'ok', detail: 'stub' },
    passed: true, notes: null, agent_id: 'a6a659dca005032ea',
    parent_transcript_path: 'parent.jsonl',
    ...overrides,
  };
}

// Synthetic prompt: the real pager's pages joined as the injected prompt, so
// classifyDelivery accepts it. Token placement is controlled by build text.
function pagedPrompt(build: string): string {
  const pages: ReturnType<typeof paginate> = paginate(build);
  if (pages.status === 'fail') throw new Error('synthetic prompt failed paginate: ' + pages.reason);
  return pages.pages.join('\n');
}

function okTranscript(promptText: string): string {
  return [
    JSON.stringify({ type: 'user', isSidechain: true, agentId: 'a6a659dca005032ea', isMeta: true, message: { content: promptText } }),
    JSON.stringify({ type: 'assistant', message: { content: [{ type: 'text', text: 'done' }] } }),
  ].join('\n') + '\n';
}

function writeCase(dirName: string, evidence: CombinedEvidence, files: Record<string, string | Uint8Array>): { root: string; code: number; output: string } {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), 'case-evidence-'));
  roots.push(root);
  const dir: string = path.join(root, 'cases', dirName);
  fs.mkdirSync(path.join(dir, 'site-artifacts'), { recursive: true });
  for (const [rel, content] of Object.entries(files)) {
    const abs: string = path.join(dir, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content);
  }
  fs.writeFileSync(path.join(dir, 'evidence.json'), JSON.stringify(evidence));
  const result: ReturnType<typeof Bun.spawnSync> = Bun.spawnSync([
    process.execPath, path.join(import.meta.dir, 'check-context-acceptance.ts'), '--evidence-dir', root,
  ], { stdout: 'pipe', stderr: 'pipe' });
  return { root, code: result.exitCode, output: String(result.stdout ?? '') + String(result.stderr ?? '') };
}

const REGROUP: Record<string, unknown> = {
  batches_before: 1, batches_after: 2, max_units_before: 24, max_units_after: 12,
  before_over_limit: true,
  fit_log: 'regroup-log.txt', before_yaml: 'regroup-before.yaml', after_yaml: 'regroup-after.yaml',
};
const BEFORE_YAML: string = 'batches:\n- batch_id: 1\n  batch_type: page\n  unit_ids: [page-1, page-2]\n';
const AFTER_YAML: string = 'batches:\n- batch_id: 1\n  batch_type: page\n  unit_ids: [page-1]\n- batch_id: 2\n  batch_type: page\n  unit_ids: [page-2]\n';
const FRESH_ALL_TRUE: Record<string, boolean> = {
  scaffold: true, tailwind: true, collections: true, fonts: true, shared_data: true, assignments: true, phase_log: true,
};
function siteFontFiles(): Record<string, string | Uint8Array> {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), 'site-font-evidence-'));
  try {
    prepareAcceptanceFont(root);
    return {
      'site-artifacts/font-delivery.json': fs.readFileSync(path.join(root, '_font-delivery.json'), 'utf8'),
      'site-artifacts/fonts/acceptance-serif.woff2': fs.readFileSync(path.join(root, 'fonts/acceptance-serif.woff2')),
    };
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

const SITE_FILES: Record<string, string | Uint8Array> = {
  ...siteFontFiles(),
  'site-artifacts/content-config.ts': 'export const collections = { blog: defineCollection({}) };',
  'site-artifacts/assignments.yaml': 'batches:\n- batch_id: 1\n  unit_ids: [page-1]\n',
  'site-artifacts/phase-log.md': fs.readFileSync(path.join(fixtures, 'context-acceptance/new-site-complete.md'), 'utf8'),
};

test('stale 38af4c4 evidence is rejected on the three repaired cases', () => {
  if (fs.existsSync(OLDEV)) {
    const result: ReturnType<typeof Bun.spawnSync> = Bun.spawnSync([
      process.execPath, path.join(import.meta.dir, 'check-context-acceptance.ts'), '--evidence-dir', OLDEV,
    ], { stdout: 'pipe', stderr: 'pipe' });
    const output: string = String(result.stdout ?? '');
    expect(result.exitCode).toBe(1);
    expect(output).toContain('FAIL(schema-invalid)');
  }
});

test('oversize-handoff rejects a token that lands on page 1', () => {
  const build: string = 'TOKEN-X\n' + 'pad line\n'.repeat(Math.ceil(PAGE_USABLE / 9));
  const { code, output }: ReturnType<typeof writeCase> = writeCase('oversize-handoff',
    stubEvidence('oversize-handoff', { late_token: 'TOKEN-X' }),
    { 'transcript.jsonl': okTranscript(pagedPrompt(build)) });
  expect(code, output).toBe(1);
  expect(output).toContain('token-position-unproven');
});

test('oversize-handoff accepts the token only on a later page', () => {
  const build: string = 'pad line\n'.repeat(Math.ceil(PAGE_USABLE / 9)) + 'TOKEN-X\n';
  const { code, output }: ReturnType<typeof writeCase> = writeCase('oversize-handoff',
    stubEvidence('oversize-handoff', { late_token: 'TOKEN-X' }),
    { 'transcript.jsonl': okTranscript(pagedPrompt(build)) });
  expect(code, output).toBe(0);
});

test('batch-slot requires recorded regroup evidence with clean re-fit', () => {
  const missing: ReturnType<typeof writeCase> = writeCase('batch-slot', stubEvidence('batch-slot', {}), { 'transcript.jsonl': okTranscript(pagedPrompt('p')) });
  expect(missing.code, missing.output).toBe(1);
  const { code, output }: ReturnType<typeof writeCase> = writeCase('batch-slot',
    stubEvidence('batch-slot', { regroup: REGROUP }),
    {
      'transcript.jsonl': okTranscript(pagedPrompt('p')),
      'regroup-before.yaml': BEFORE_YAML,
      'regroup-after.yaml': AFTER_YAML,
      'regroup-log.txt': '$ fit\nreason=context-over-limit batch=1 size=300000 pages_needed=11\n$ fit\nbatch=1 pages=9\nbatch=2 pages=9\n',
    });
  expect(code, output).toBe(0);
});

test('new-site requires fresh-site artifacts and all checks true', () => {
  const missing: ReturnType<typeof writeCase> = writeCase('new-site', stubEvidence('new-site', {}), { 'transcript.jsonl': okTranscript(pagedPrompt('p')) });
  expect(missing.code, missing.output).toBe(1);
  const noFonts: ReturnType<typeof writeCase> = writeCase('new-site',
    stubEvidence('new-site', { fresh_checks: FRESH_ALL_TRUE }),
    { 'transcript.jsonl': okTranscript(pagedPrompt('p')), ...SITE_FILES, 'site-artifacts/font-delivery.json': '' });
  expect(noFonts.code, noFonts.output).toBe(1);
  const { code, output }: ReturnType<typeof writeCase> = writeCase('new-site',
    stubEvidence('new-site', { fresh_checks: FRESH_ALL_TRUE }),
    { 'transcript.jsonl': okTranscript(pagedPrompt('p')), ...SITE_FILES });
  expect(code, output).toBe(0);
});

test('new-site rejects the recorded worker log while its phase is in progress', () => {
  const initialLog: string = fs.readFileSync(path.join(fixtures, 'context-acceptance/new-site-in-progress.md'), 'utf8');
  const { code, output }: ReturnType<typeof writeCase> = writeCase('new-site',
    stubEvidence('new-site', { fresh_checks: FRESH_ALL_TRUE }),
    { 'transcript.jsonl': okTranscript(pagedPrompt('p')), ...SITE_FILES, 'site-artifacts/phase-log.md': initialLog });
  expect(code, output).toBe(1);
});

test('new-site rejects the previous drivers ASCII font payload', () => {
  const { code, output }: ReturnType<typeof writeCase> = writeCase('new-site',
    stubEvidence('new-site', { fresh_checks: FRESH_ALL_TRUE }),
    {
      'transcript.jsonl': okTranscript(pagedPrompt('p')), ...SITE_FILES,
      'site-artifacts/font-delivery.json': JSON.stringify({
        assets_root: 'public/fonts', fonts: [{ family: 'Acceptance Serif', files: [{ path: 'acceptance-serif.woff2' }] }],
      }),
      'site-artifacts/public/fonts/acceptance-serif.woff2': 'context-acceptance woff2 fixture bytes\n',
    });
  expect(code, output).toBe(1);
});
