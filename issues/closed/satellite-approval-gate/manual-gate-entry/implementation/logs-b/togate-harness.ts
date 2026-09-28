// B first-hand harness for the U2 TO_GATE block.
// Synthesizes a fixture run root (symlinked .claude, dummy pre-gate STATUS),
// then executes the verbatim TO_GATE block from
// .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts (runOnce).
// Run: bun <this file>  (from anywhere; paths are absolute)
import { existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const LANE = '/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/manual-gate-entry';
const REPO = LANE;
const NETWORK_ID = 'fixture-network-2026-q1';
const GATE_STEP = 'network-human-gate';
const ROOT = '/tmp/manual-gate-togate-harness';

rmSync(ROOT, { recursive: true, force: true });
mkdirSync(ROOT, { recursive: true });
symlinkSync(join(LANE, '.claude'), join(ROOT, '.claude'), 'dir');
const ctx = {
  runRoot: ROOT,
  artifactRoot: join(ROOT, 'seo', 'satellite-network', NETWORK_ID),
  report: [] as Array<Record<string, unknown>>
};
mkdirSync(ctx.artifactRoot, { recursive: true });
writeFileSync(join(ctx.artifactRoot, 'STATUS-preapproval.html'), '<html>pre-gate</html>');

process.env.CLAUDE_PROJECT_DIR = ROOT;
process.env.TAMDOMA_TEST_SPEC_ROOT = join(ROOT, '.spec');
process.chdir(ROOT);

// --- begin verbatim TO_GATE block (only ctx/REPO/NETWORK_ID/GATE_STEP predefined) ---
const started = Date.now();
const hooks = await import(join(REPO, '.claude', 'hooks', 'infrastructure', 'hook-state.ts'));
const hookStateCore = await import(join(REPO, '.claude', 'hooks', 'infrastructure', 'hook-state-core.ts'));
const hookPaths = await import(join(REPO, '.claude', 'hooks', 'infrastructure', 'paths.ts'));
const phaseActor = await import(join(REPO, '.claude', 'hooks', 'infrastructure', 'phase-actor.ts'));
const sessionLease = await import(join(REPO, '.claude', 'hooks', 'infrastructure', 'session-lease.ts'));
const sentinelPath = hookPaths.rootSpecPath('orchestrator', 'state.md');
mkdirSync(dirname(sentinelPath), { recursive: true });
writeFileSync(sentinelPath, '---\nmode: direct\nworkspace: seo\n---\n\n# Root State\n');
hookPaths.resetWorkspaceCache();
const stateMdPath = hookStateCore.getStateMdPath();
mkdirSync(dirname(stateMdPath), { recursive: true });
writeFileSync(stateMdPath, [
  '---',
  'mode: blueprint',
  'blueprint: satellite-network-v2',
  'phase: network-review-verify',
  'current_phase_index: 10',
  'phase_entered_at: ' + Date.now(),
  'blueprint_bindings:',
  '  network_id: ' + NETWORK_ID,
  'selected_extension_ids: []',
  '---',
  '',
  '# Fixture State',
  ''
].join('\n'));
sessionLease.withLeaseLock(null, () => hooks.withProgression((state: any, snapshot: any, content: string) => {
  const resolution = phaseActor.parseEffectivePhases(snapshot);
  if (resolution.status !== 'resolved') {
    throw new Error('GATE_ADVANCE_REFUSED: effective phases ' + resolution.status);
  }
  const advancement = hooks.advanceFromChecked('network-review-verify', resolution.phases, snapshot, content);
  if (advancement.status !== 'advanced' || advancement.write === undefined) {
    throw new Error('GATE_ADVANCE_REFUSED: ' + advancement.status + ' from network-review-verify');
  }
  const enteredIndex = resolution.phases.findIndex((phase: any) => phase.name === advancement.to);
  const armed = hooks.armManualCheckpointGate(state, resolution.blueprint, resolution.phases, enteredIndex);
  if (armed === null) {
    throw new Error('GATE_NOT_ARMED: entered index ' + enteredIndex + ' (' + advancement.to + ') is not the manual checkpoint');
  }
  return {
    result: advancement,
    write: (c: string) => {
      const next = advancement.write!(c);
      return next === null ? null : hooks.applyPendingCheckpointToStateContent(next, armed);
    }
  };
}));
const gate = hooks.getCheckpointGate();
const expected: Record<string, string | number> = {
  blueprint: 'satellite-network-v2',
  phase: 'network-human-gate',
  phaseIndex: 11,
  skill: 'manual',
  status: 'awaiting_user'
};
const mismatched = Object.entries(expected).filter(([key, value]) => gate === null || (gate as any)[key] !== value);
if (gate === null || mismatched.length > 0) {
  throw new Error('GATE_MISMATCH: ' + (gate === null ? 'no checkpoint_gate' : mismatched.map(([key]) => key).join(', ') + ' in ' + JSON.stringify(gate)));
}
const statusPath = join(ctx.artifactRoot, 'STATUS-preapproval.html');
if (!existsSync(statusPath)) throw new Error('PRE_GATE_STATUS_MISSING: ' + statusPath);
ctx.report.push({ id: GATE_STEP, kind: 'script', run: 'real', status: 'pass', detail: 'gate armed awaiting_user; pre-gate STATUS at ' + statusPath, duration_ms: Date.now() - started });
// --- end verbatim block ---

console.log('GATE: ' + JSON.stringify({ blueprint: gate.blueprint, phase: gate.phase, phaseIndex: gate.phaseIndex, skill: gate.skill, status: gate.status }));
console.log('STATE_MD: ' + stateMdPath);
const stateContent = readFileSync(stateMdPath, 'utf8');
console.log('PHASE_LINE: ' + (stateContent.match(/^phase: .*$/m)?.[0] ?? 'missing'));
console.log('INDEX_LINE: ' + (stateContent.match(/^current_phase_index: .*$/m)?.[0] ?? 'missing'));
console.log('PENDING_BLOCK: ' + (stateContent.includes('## Pending Checkpoint') && stateContent.includes('phase: network-human-gate') ? 'present' : 'MISSING'));
console.log('REPORT: ' + JSON.stringify(ctx.report));
console.log('HARNESS PASS');
