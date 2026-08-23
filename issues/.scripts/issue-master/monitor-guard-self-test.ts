import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import type { SessionDeclaration } from './session-registry-model';
import type { MonitorGuardLane } from './monitor-guard';
import { classifyMonitorGuardLane, evaluateMonitorGuard, runMonitorGuardCli } from './monitor-guard';

const ARMED = 'session-armed';

function declaration(sessionId: string): SessionDeclaration {
  return {
    claimantExecutable: 'claude.exe',
    claimantPid: 100,
    claimantStartedAt: '2026-08-11T00:00:00.000Z',
    cwd: 'D:\\repo',
    declaredAt: '2026-08-11T00:00:01.000Z',
    paneId: 'w1:p1',
    sessionId,
    workspaceId: 'w1'
  };
}

function lane(identity: MonitorGuardLane['identity'], rotation: MonitorGuardLane['rotation']): MonitorGuardLane {
  return { identity, rotation };
}

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(`monitor-guard self-test: ${message}`);
}

export function runMonitorGuardSelfTests(): void {
  const selectedSame = classifyMonitorGuardLane(
    lane(
      { kind: 'selected', declaration: declaration(ARMED) },
      { kind: 'monitoring', sessionId: 'session-other', heldEvaluations: 0 }
    ),
    ARMED
  );
  assert(
    selectedSame.kind === 'live',
    'expected a selected declaration matching the armed session to be live even against a diverging rotation surface'
  );
  const selectedOther = classifyMonitorGuardLane(
    lane(
      { kind: 'selected', declaration: declaration('session-successor') },
      { kind: 'monitoring', sessionId: ARMED, heldEvaluations: 0 }
    ),
    ARMED
  );
  assert(
    selectedOther.kind === 'retired' && selectedOther.observedSessionId === 'session-successor',
    'expected a selected successor declaration to retire the armed session'
  );
  const monitoringFallback = classifyMonitorGuardLane(
    lane({ kind: 'absent' }, { kind: 'monitoring', sessionId: ARMED, heldEvaluations: 0 }),
    ARMED
  );
  assert(
    monitoringFallback.kind === 'live',
    'expected the monitoring rotation surface to prove liveness while no declaration is selected'
  );
  const monitoringNull = classifyMonitorGuardLane(
    lane({ kind: 'absent' }, { kind: 'monitoring', sessionId: null, heldEvaluations: 0 }),
    ARMED
  );
  assert(
    monitoringNull.kind === 'unknown' && monitoringNull.reason === 'identity-unresolved',
    'expected an unresolved identity to stay unknown instead of retiring'
  );
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'monitor-guard-'));
  try {
    const absent = evaluateMonitorGuard(root, 'w1', ARMED);
    assert(
      absent.kind === 'unknown' && absent.reason === 'state-absent',
      'expected a missing liveness state to stay unknown instead of retiring'
    );
    assert(
      runMonitorGuardCli(['--workspace', 'w1', '--session', ARMED], root) === 0,
      'expected the CLI to keep an unknown verdict running with exit 0'
    );
    assert(
      runMonitorGuardCli(['--workspace', 'w1'], root) === 2,
      'expected a missing --session flag to be a usage error'
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
  console.log('monitor-guard: self-test passed');
}
