/**
 * satellite-live-replay-judged-gate test
 *
 * Driver-to-phase-close boundary for the copy-judgment gate window
 * (review-B F8): runJudgedGatePhase respawns the gate after the judgment
 * session, and the accepted rerun's dispatch record must be the
 * latest-opened content-verify record or the real advance-phase.ts close
 * refuses it for the newer judgment record. The gate script is a fixture
 * executable mirroring verify-network's verdict gate: COPY_VERDICT_MISSING
 * exit 1 while no copy-verdict.json exists, then an accepting run that
 * writes the empty repairs envelope. The judgment callback inserts the
 * same dispatch record the real judgment session's hooks write into the
 * live blueprint table; no claude session runs, nothing paid launches.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';
import {
  advanceOrdinary,
  bootstrapWorkspaceState,
  consumerPaths,
  readWorkspacePhase,
  repoRel,
  runJudgedGatePhase,
  spawnBun,
  type ConsumerPaths,
  type PhaseEvent,
} from '../../workflow/scripts/run-satellite-live-replay';
import type { ReplayConsumer } from '../../workflow/scripts/lib/satellite-replay-consumer';

const repo: string = path.resolve(import.meta.dir, '..', '..', '..');
const roots: string[] = [];

const savedEnv: Record<string, string | undefined> = {
  CLAUDE_PROJECT_DIR: process.env.CLAUDE_PROJECT_DIR,
  TAMDOMA_TEST_SPEC_ROOT: process.env.TAMDOMA_TEST_SPEC_ROOT,
};

afterAll(() => {
  for (const [key, value] of Object.entries(savedEnv)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  for (const root of roots.splice(0)) fs.rmSync(root, { recursive: true, force: true });
});

// The consumer carries the symlinks the recorder tests use, so the real
// enter-blueprint and advance-phase CLIs resolve their own machinery and
// the satellite-network-v2 blueprint out of the consumer cwd. Git
// automation stays disabled through bootstrapWorkspaceState.
function judgedGateConsumer(): { root: string; paths: ConsumerPaths } {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), 'judged-gate-close-'));
  roots.push(root);
  fs.mkdirSync(path.join(root, '.claude'), { recursive: true });
  fs.writeFileSync(path.join(root, '.claude', 'settings.json'), '{}');
  for (const rel of ['skills', 'hooks', 'workflow', 'workspaces', 'schemas']) {
    fs.symlinkSync(path.join(repo, '.claude', rel), path.join(root, '.claude', rel));
  }
  fs.symlinkSync(path.join(repo, 'node_modules'), path.join(root, 'node_modules'));
  const networkId = 'judged-gate-net';
  const paths = consumerPaths(root, networkId);
  bootstrapWorkspaceState(paths);
  fs.mkdirSync(path.join(paths.artifactRoot, '00-network'), { recursive: true });
  fs.mkdirSync(path.join(paths.artifactRoot, '08-review'), { recursive: true });
  return { root, paths };
}

function bindConsumerEnv(root: string, specRoot: string): void {
  process.env.CLAUDE_PROJECT_DIR = root;
  process.env.TAMDOMA_TEST_SPEC_ROOT = specRoot;
}

// Gate executable mirroring the verify-network verdict sequence: no verdict
// exits 1 naming COPY_VERDICT_MISSING (never writing repairs.json); once the
// judgment wrote copy-verdict.json the run accepts with an empty envelope
// bound to this gate handoff, exactly what the close parses.
const GATE_FIXTURE = `import * as fs from 'fs';
import * as path from 'path';
const handoff = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
const reportDir = handoff.outputs.report_dir;
const artifactRoot = path.dirname(reportDir);
const verdictPath = path.join(artifactRoot, '00-network', 'copy-verdict.json');
if (!fs.existsSync(verdictPath)) {
  process.stderr.write('COPY_VERDICT_MISSING: 00-network/copy-verdict.json (first judgment)\\n');
  process.exit(1);
}
fs.mkdirSync(reportDir, { recursive: true });
fs.writeFileSync(path.join(reportDir, 'repairs.json'), JSON.stringify({
  blueprint: 'satellite-network-v2',
  gate_handoff_id: handoff.id,
  output_dir: handoff.inputs.network_root,
  repairs: [],
}, null, 2));
process.exit(0);
`;

function writeGateFixture(root: string): string {
  const file = path.join(root, 'gate-fixture.ts');
  fs.writeFileSync(file, GATE_FIXTURE);
  return file;
}

function writeJson(abs: string, doc: unknown): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(doc, null, 2), 'utf8');
}

test('the accepted gate-3 rerun closes content-verify at the real advance-phase CLI after the judgment', async () => {
  const { root, paths } = judgedGateConsumer();
  bindConsumerEnv(root, paths.specRoot);
  const env = { CLAUDE_PROJECT_DIR: root, TAMDOMA_TEST_SPEC_ROOT: paths.specRoot };
  const entered = spawnBun(['.claude/workflow/scripts/enter-blueprint.ts', 'satellite-network-v2', '--bind', 'network_id=judged-gate-net', '--at', 'content-review'], root, env);
  expect(entered.code, entered.stdout + entered.stderr).toBe(0);
  advanceOrdinary(root, 'content-review', 'content-verify');

  const events: PhaseEvent[] = [];
  const judgmentHandoffAbs = path.join(paths.handoffDir, 'live-copy-judgment-1.json');

  // The judgment half of the window, mirroring the driver's inline lane:
  // handoff file first, then the dispatch record the hook admission and
  // completion write into the live table (completed, since the session
  // finished before the respawn), then the verdict the rerun reads.
  const judge = async (): Promise<void> => {
    writeJson(judgmentHandoffAbs, {
      $schema: 'handoff-v1',
      id: 'live-copy-judgment-1',
      skill: 'write-satellite-content',
      mode: 'blueprint',
      blueprint: 'satellite-network-v2',
      phase: 'content-verify',
      objective: 'test judgment',
      inputs: {
        mode: 'verify',
        network_id: 'judged-gate-net',
        network_root: paths.networkOut,
      },
      verified_inputs: ['network_root'],
      outputs: {
        deliverable_dir: paths.networkOut + '/00-network',
        log_path: '/.spec/workspaces/seo/orchestrator/logs/writing/write-satellite-content/judgment.md',
      },
    });
    const key = repoRel(root, judgmentHandoffAbs).slice(1);
    const openedAt = Date.now();
    const state = fs.existsSync(paths.hookStateFile)
      ? JSON.parse(fs.readFileSync(paths.hookStateFile, 'utf8')) as Record<string, unknown>
      : {};
    const records = (state.skill_dispatches ?? {}) as Record<string, unknown>;
    records[key] = {
      session_id: 'live-copy-judgment-session',
      tool_use_id: 'tu-live-copy-judgment-1',
      skill: 'write-satellite-content',
      handoff_path: repoRel(root, judgmentHandoffAbs),
      log_path: '/.spec/workspaces/seo/orchestrator/logs/writing/write-satellite-content/judgment.md',
      window_key: key,
      opened_at: openedAt,
      completed_at: openedAt + 1,
    };
    state.skill_dispatches = records;
    fs.mkdirSync(path.dirname(paths.hookStateFile), { recursive: true });
    fs.writeFileSync(paths.hookStateFile, JSON.stringify(state, null, 2), 'utf8');
    writeJson(path.join(paths.artifactRoot, '00-network', 'copy-verdict.json'), {
      _schema_version: '1.0.0',
      verdict: 'pass',
      bound_evidence_sha256: 'judged-gate-evidence',
      provenance: 'verify-session',
      findings: [],
    });
  };

  const consumer: ReplayConsumer = { root, revision: 'test', env: {}, trap_log_path: '', trap_preload_flag: '', tracked_bytes: [] };
  const accepted = await runJudgedGatePhase(consumer, paths, {
    networkId: 'judged-gate-net',
    phaseName: 'content-verify',
    gateSkill: 'write-satellite-content',
    gateScript: writeGateFixture(root),
    gateId: 'content-verify-gate-3',
    scriptRepairsAbs: path.join(paths.artifactRoot, '08-review', 'repairs.json'),
    scriptLogRel: null,
    receiptRepairsAbs: path.join(paths.artifactRoot, '08-review', 'repairs.accepted.content-verify-gate-3.json'),
    receiptLogRel: repoRel(root, path.join(paths.controlRoot, 'content-verify', 'content-verify-gate-3.log.json')),
  }, events, judge);
  expect(accepted.repairUnitIds).toEqual([]);
  expect(events.map((event) => event.event)).toEqual(['dispatched']);

  const close = spawnBun(['.claude/workflow/scripts/advance-phase.ts', '--from', 'content-verify', '--gate-handoff', accepted.handoffRel], root, env);
  expect(close.code, 'advance-phase exit ' + close.code + '\nstderr: ' + close.stderr + '\nstdout: ' + close.stdout).toBe(0);
  expect(close.stdout).toContain('advance-phase: content-verify -> network-photo-gate');
  expect(readWorkspacePhase(paths).phase).toBe('network-photo-gate');
}, 120_000);
