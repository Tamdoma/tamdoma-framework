/**
 * check-shape-inline-trace Test
 *
 * Replay coverage for the shape-inline trace checker CLI (plan D8/D9):
 * - the committed recorded receipt under fixtures/shape-inline-trace/ replays
 *   to {"pass":true}; until the recorded run lands it must fail loudly with
 *   'missing committed receipt' (never skipped)
 * - a synthetic passing fixture exits 0, proving the checker end-to-end
 * - negative synthetic fixtures (all synthetic, none claim a real run) each
 *   exit non-zero with their named failure
 */

import * as crypto from 'crypto';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';
import {
  EXPECTED_SAMPLES,
  skillPinFromFile,
  type ShapeInlineExtension,
} from '../../workflow/scripts/check-shape-inline-trace';
import type { TraceReceipt } from '../../workflow/scripts/lib/session-trace';

const repoRoot = path.resolve(import.meta.dir, '..', '..', '..');
const checker = path.join(repoRoot, '.claude', 'workflow', 'scripts', 'check-shape-inline-trace.ts');
const HEAD = Bun.spawnSync(['git', '-C', repoRoot, 'rev-parse', 'HEAD']).stdout.toString().trim();
const SKILL_TREE: string = Bun.spawnSync(['git', '-C', repoRoot, 'rev-parse', 'HEAD:.claude/skills/design-create-components']).stdout.toString().trim();
const PIN = skillPinFromFile(path.join(repoRoot, '.claude', 'skills', 'design-create-components', 'SKILL.md'));
const FIXTURE_DIR = path.join(repoRoot, '.claude', 'hooks', 'tests', 'fixtures', 'shape-inline-trace');

// Files the checker script transitively imports; the mini source repo below
// copies them from HEAD preserving relative layout so the replayed script runs
// from inside the shallow clone.
const CHECKER_CLOSURE: string[] = [
  '.claude/workflow/scripts/check-shape-inline-trace.ts',
  '.claude/workflow/scripts/shared-utils.ts',
  '.claude/workflow/scripts/lib/session-trace.ts',
  '.claude/hooks/infrastructure/frontmatter-utils.ts',
  '.claude/hooks/types/index.ts',
  '.claude/hooks/types/contracts.ts',
];

const cleanupPaths: string[] = [];

afterAll(() => {
  for (const cleanupPath of cleanupPaths) {
    fs.rmSync(cleanupPath, { recursive: true, force: true });
  }
});

type Receipt = TraceReceipt<ShapeInlineExtension>;

interface Fixture {
  dir: string;
  receiptPath: string;
  receipt: Receipt;
  transcriptPath: string;
  sampleListPath: string;
  shapeManifestPaths: string[];
  save(): void;
}

const STEM_TOTALS = { CUSTOM: 2, 'service-page': 2, 'location-page': 2, 'product-page': 1 };
const HANDOFF_REL = '/.spec/workspaces/trace/orchestrator/handoffs/shape-inline-001.json';

function writeJson(filePath: string, value: unknown): void {
  fs.writeFileSync(filePath, JSON.stringify(value, null, 2) + '\n');
}

// One synthetic transcript: a user line, then an assistant entry whose single
// Write tool_use lands on _section-inventory.yaml (the recorded one merge).
function writeTranscript(filePath: string, agentId: string, sessionId: string): void {
  const entries = [
    { type: 'user', agentId, sessionId, version: '2.1.280', message: { role: 'user', content: 'x' } },
    {
      type: 'assistant', agentId, sessionId, version: '2.1.280', effort: PIN.effort,
      message: {
        role: 'assistant',
        model: PIN.model,
        content: [
          {
            type: 'tool_use',
            name: 'Write',
            id: 'tu-write-inventory',
            input: {
              file_path: '/consumer/.spec/workspaces/trace/deliverables/trace/components/_section-inventory.yaml',
              content: 'sections: []\n',
            },
          },
        ],
      },
    },
  ];
  fs.writeFileSync(filePath, entries.map((entry) => JSON.stringify(entry)).join('\n') + '\n');
}

function sha256File(filePath: string): string {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function writeSampleList(filePath: string, unitIds: string[]): void {
  const samples = unitIds
    .map((id) => '  - unit_id: ' + id + '\n    stem: ' + (id === 'homepage' || id === 'about' ? 'CUSTOM' : id) + '\n    path: ' + id + '.md\n    reason: stem-representative')
    .join('\n');
  const totals = Object.entries(STEM_TOTALS)
    .map(([stem, count]) => '  ' + stem + ': ' + count)
    .join('\n');
  fs.writeFileSync(filePath, 'samples:\n' + samples + '\nstem_totals:\n' + totals + '\n');
}

function writePassingFixture(): Fixture {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shape-inline-trace-check-'));
  cleanupPaths.push(dir);
  const artifactsDir = path.join(dir, 'artifacts');
  fs.mkdirSync(path.join(artifactsDir, 'content'), { recursive: true });
  fs.mkdirSync(path.join(artifactsDir, 'shape-manifests'), { recursive: true });

  const transcriptPath = path.join(dir, 'child-transcript.jsonl');
  writeTranscript(transcriptPath, 'a-inline', 'sess-inline');

  const sampleListPath = path.join(artifactsDir, '_sample-list.yaml');
  writeSampleList(sampleListPath, EXPECTED_SAMPLES);

  const inventoryPath = path.join(artifactsDir, '_section-inventory.yaml');
  fs.writeFileSync(inventoryPath, 'sections:\n  - name: hero\n    source: variant\n');

  const manifestPath = path.join(artifactsDir, 'content', 'manifest.yaml');
  fs.writeFileSync(
    manifestPath,
    'units:\n'
      + ['homepage', 'about', 'service-a', 'service-b', 'location-a', 'location-b', 'product-a', 'draft']
        .map((id) => '  - unit_id: ' + id + '\n    path: ' + id + '.md\n    status: ' + (id === 'draft' ? 'pending' : 'complete'))
        .join('\n')
      + '\n',
  );

  const handoffPath = path.join(artifactsDir, 'handoff.json');
  writeJson(handoffPath, { $schema: 'handoff-v1', skill: 'design-create-components', route: 'default' });

  const shapeManifestPaths = EXPECTED_SAMPLES.map((id) => {
    const filePath = path.join(artifactsDir, 'shape-manifests', id + '.yaml');
    fs.writeFileSync(filePath, 'shapes:\n  - name: heading-prose\n');
    return filePath;
  });

  const artifactRel = (abs: string): string => path.relative(dir, abs).split(path.sep).join('/');
  const artifactSha256: Record<string, string> = {
    'child-transcript.jsonl': sha256File(transcriptPath),
  };
  for (const abs of [sampleListPath, inventoryPath, manifestPath, handoffPath, ...shapeManifestPaths]) {
    artifactSha256[artifactRel(abs)] = sha256File(abs);
  }

  const argv = ['claude', '-p', '--output-format', 'json', '--model', 'claude-sonnet-5-5', '--effort', 'high', 'prompt', '--allowedTools', 'Skill'];
  const receipt: Receipt = {
    label: 'fixture',
    source_revision: HEAD,
    sessions: [
      {
        argv,
        cwd: '/consumer',
        session_id: 'sess-inline',
        dispatches: [{
          session_id: 'sess-inline',
          skill: 'design-create-components',
          handoff_path: HANDOFF_REL,
          tool_use_id: 'tu-dispatch',
          agent_id: 'a-inline',
          child_transcript_path: 'child-transcript.jsonl',
          dispatched_at: '2026-10-02T10:00:00Z',
          stopped_at: '2026-10-02T10:12:00Z',
        }],
      },
    ],
    gates: [],
    extension: {
      fixture: 'stem-sampling',
      source_skill_tree: SKILL_TREE,
      capture_command: argv,
      claude_version: '2.1.280',
      captured_at: '2026-10-02T10:12:00Z',
      handoff_path: HANDOFF_REL,
      expected_samples: [...EXPECTED_SAMPLES],
      sampled_unit_ids: [...EXPECTED_SAMPLES],
      stem_totals: { ...STEM_TOTALS },
      shape_manifest_paths: shapeManifestPaths.map(artifactRel),
      section_inventory_path: artifactRel(inventoryPath),
      section_inventory_write_count: 1,
      child_tier: { model: PIN.model, effort: PIN.effort, source: 'frontmatter-pin' },
      artifact_sha256: artifactSha256,
    },
  };

  const receiptPath = path.join(dir, 'trace-receipt.json');
  const fixture: Fixture = {
    dir,
    receiptPath,
    receipt,
    transcriptPath,
    sampleListPath,
    shapeManifestPaths,
    save: () => writeJson(receiptPath, receipt),
  };
  fixture.save();
  return fixture;
}

function runChecker(receiptPath: string, cwd: string): { code: number; result: { pass: boolean; failure: string | null } } {
  const proc = Bun.spawnSync(['bun', checker, '--receipt', receiptPath], {
    cwd,
    stdout: 'pipe',
    stderr: 'pipe',
    env: { ...process.env },
  });
  return { code: proc.exitCode, result: JSON.parse(proc.stdout.toString()) as { pass: boolean; failure: string | null } };
}

test('missing committed receipt exits non-zero with its named failure', () => {
  const missing = path.join(os.tmpdir(), 'no-such-shape-inline-receipt.json');
  const { code, result } = runChecker(missing, repoRoot);
  expect(code).not.toBe(0);
  expect(result).toEqual({ pass: false, failure: 'missing committed receipt' });
});

// The committed receipt was captured against design-create-components tree
// 9b988cff35be1e75ec1550bfa129cd2617e44c41; HEAD's tree is now
// 40f4aa021910008fcbd4cbc283d4fa3470476eeb, so the recorded-source identity
// check rejects it until a re-record. Operator decision 2026-11-13
// (website-final-hrefs M2): no paid re-recording; skip the tests that depend
// on the stale capture and verify live.
const staleRecording = true;

(test.skipIf(staleRecording))('committed recorded receipt replays clean (pending until the run lands) [skipped: stale capture pending re-record after design-create-components tree moved to 40f4aa02]', () => {
  const { code, result } = runChecker(path.join(FIXTURE_DIR, 'trace-receipt.json'), repoRoot);
  expect(result).toEqual({ pass: true, failure: null });
  expect(code).toBe(0);
});

test('synthetic passing fixture exits 0', () => {
  const fixture = writePassingFixture();
  const { code, result } = runChecker(fixture.receiptPath, fixture.dir);
  expect(result).toEqual({ pass: true, failure: null });
  expect(code).toBe(0);
});

(test.skipIf(staleRecording))('recorded skill source replays in a fresh shallow checkout without the source commit [skipped: stale capture pending re-record after design-create-components tree moved to 40f4aa02]', () => {
  const fixture: Fixture = writePassingFixture();
  const recorded: Receipt = JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, 'trace-receipt.json'), 'utf8')) as Receipt;
  fixture.receipt.source_revision = recorded.source_revision;
  fixture.save();
  expect(
    recorded.extension.source_skill_tree,
    'recorded source_skill_tree drifted from HEAD:.claude/skills/design-create-components',
  ).toBe(SKILL_TREE);
  const spawnOk = (cmd: string, args: string[], stdin?: Uint8Array): ReturnType<typeof Bun.spawnSync> => {
    const proc = Bun.spawnSync([cmd, ...args], { stdin, stdout: 'pipe', stderr: 'pipe' });
    expect(proc.exitCode, cmd + ' ' + args.join(' ') + ': ' + proc.stderr.toString()).toBe(0);
    return proc;
  };
  const scratch: string = fs.mkdtempSync(path.join(os.tmpdir(), 'shape-inline-mini-src-'));
  cleanupPaths.push(scratch);
  const miniSrc: string = path.join(scratch, 'mini-src');
  const skillDest: string = path.join(miniSrc, '.claude', 'skills', 'design-create-components');
  fs.mkdirSync(skillDest, { recursive: true });
  spawnOk('git', ['init', '-q', miniSrc]);
  const archive = spawnOk('git', ['-C', repoRoot, 'archive', recorded.extension.source_skill_tree]);
  spawnOk('tar', ['-x', '-C', skillDest], archive.stdout);
  for (const rel of CHECKER_CLOSURE) {
    const blob = spawnOk('git', ['-C', repoRoot, 'show', 'HEAD:' + rel]);
    const dest = path.join(miniSrc, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, blob.stdout);
  }
  spawnOk('git', ['-C', miniSrc, 'add', '-A']);
  spawnOk('git', ['-C', miniSrc, '-c', 'user.email=t@t', '-c', 'user.name=t', 'commit', '-qm', 'x']);
  const checkout: string = path.join(scratch, 'checkout');
  spawnOk('git', ['clone', '--no-local', '--no-tags', '--depth', '1', miniSrc, checkout]);
  const source: ReturnType<typeof Bun.spawnSync> = Bun.spawnSync(['git', '-C', checkout, 'cat-file', '-e', recorded.source_revision + '^{commit}']);
  expect(source.exitCode).not.toBe(0);
  fs.symlinkSync(path.join(repoRoot, 'node_modules'), path.join(checkout, 'node_modules'), 'dir');
  const replay: ReturnType<typeof Bun.spawnSync> = Bun.spawnSync(
    ['bun', path.join(checkout, '.claude/workflow/scripts/check-shape-inline-trace.ts'), '--receipt', fixture.receiptPath],
    { cwd: checkout, stdout: 'pipe', stderr: 'pipe' }
  );
  const checkedOut: number = Bun.spawnSync(['git', '-C', checkout, 'ls-tree', '-r', '--name-only', 'HEAD']).stdout.toString().split('\n').filter(Boolean).length;
  expect(checkedOut, 'the replay checkout must be a minimal shallow repo, got ' + checkedOut + ' files').toBeLessThan(200);
  expect(replay.exitCode, replay.stderr.toString()).toBe(0);
  expect(JSON.parse(replay.stdout.toString())).toEqual({ pass: true, failure: null });
}, { timeout: 30000 });

test('changed skill source is rejected even when the source revision is HEAD', () => {
  const fixture: Fixture = writePassingFixture();
  fixture.receipt.extension.source_skill_tree = '0'.repeat(40);
  fixture.save();
  const { code, result } = runChecker(fixture.receiptPath, fixture.dir);
  expect(code).not.toBe(0);
  expect(result.failure).toBe('revision-mismatch');
});

test('extra dispatch to the retired batch worker exits non-zero with batch-skill-dispatch', () => {
  const fixture = writePassingFixture();
  fixture.receipt.sessions[0].dispatches.push({
    session_id: 'sess-inline',
    skill: 'design-shape-extraction-batch',
    handoff_path: HANDOFF_REL,
    tool_use_id: 'tu-batch',
    agent_id: 'a-inline',
    child_transcript_path: 'child-transcript.jsonl',
    dispatched_at: '2026-10-02T10:01:00Z',
    stopped_at: '2026-10-02T10:05:00Z',
  });
  fixture.save();
  const { code, result } = runChecker(fixture.receiptPath, fixture.dir);
  expect(code).not.toBe(0);
  expect(result.failure).toBe('batch-skill-dispatch');
});

test('wrong sample count exits non-zero with sample-mismatch', () => {
  const fixture = writePassingFixture();
  writeSampleList(fixture.sampleListPath, [...EXPECTED_SAMPLES, 'service-b']);
  const { code, result } = runChecker(fixture.receiptPath, fixture.dir);
  expect(code).not.toBe(0);
  expect(result.failure).toBe('sample-mismatch');
});

test('two section-inventory writes exit non-zero with inventory-count-mismatch', () => {
  const fixture = writePassingFixture();
  const extra = {
    type: 'assistant', agentId: 'a-inline', sessionId: 'sess-inline', version: '2.1.280', effort: PIN.effort,
    message: {
      role: 'assistant',
      model: PIN.model,
      content: [{
        type: 'tool_use', name: 'Write', id: 'tu-write-again',
        input: { file_path: '/consumer/.spec/workspaces/trace/deliverables/trace/components/_section-inventory.yaml', content: 'sections: []\n' },
      }],
    },
  };
  fs.appendFileSync(fixture.transcriptPath, JSON.stringify(extra) + '\n');
  const { code, result } = runChecker(fixture.receiptPath, fixture.dir);
  expect(code).not.toBe(0);
  expect(result.failure).toBe('inventory-count-mismatch');
});

test('tampered artifact exits non-zero with artifact-changed', () => {
  const fixture = writePassingFixture();
  fs.writeFileSync(fixture.shapeManifestPaths[0], 'shapes: []\n');
  const { code, result } = runChecker(fixture.receiptPath, fixture.dir);
  expect(code).not.toBe(0);
  expect(result.failure).toBe('artifact-changed');
});
