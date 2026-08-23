import type { IssuePhase } from '../lifecycle';
import { notifyOnce } from './adoption-evidence';
import {
  AUTHORIZATION_LEDGER_PROTOCOL,
  type AuthorizationEvent,
  authorizationLedgerPath,
  evaluateAuthorizationGrant,
  renderAuthorizationEvent
} from './authorization-scope';
import { releaseBlockCounter } from './adoption-lock-policy';
import { DEFAULT_C_FIX_LOOP_CAP } from './driver-model';
import { blockCapReleaseKey } from './session-lock';
import type { PairIterationRuntime } from './pair-iteration-runtime';

// Consumption and expiry land in the same append-only ledger the grant was recorded in, so an audit
// can say which action spent which grant instead of inferring it from a counter that moved.
function recordAuthorizationEvent(
  runtime: PairIterationRuntime,
  event: Omit<AuthorizationEvent, 'protocol' | 'primitive' | 'recordedAt'>
): Promise<void> {
  return runtime.effects.appendText(
    authorizationLedgerPath(runtime.options.execRoot),
    renderAuthorizationEvent({
      protocol: AUTHORIZATION_LEDGER_PROTOCOL,
      primitive: 'block-cap-release',
      recordedAt: runtime.effects.now(),
      ...event
    })
  );
}

async function applyPendingBlockCapRevocation(
  runtime: PairIterationRuntime,
  target: string,
  phase: IssuePhase,
  key: string
): Promise<boolean> {
  if (!runtime.operational.blockCapRevocations.delete(key)) return false;
  const grant = runtime.operational.blockCapReleases.get(key);
  if (grant !== undefined) {
    runtime.operational.blockCapReleases.delete(key);
    await recordAuthorizationEvent(runtime, {
      event: 'revoked',
      targetKey: target,
      scope: grant.scope,
      phase,
      note: `block cap release revoked for ${target}`
    });
  }
  return true;
}

export async function applyPendingBlockCapRelease(
  runtime: PairIterationRuntime,
  target: string,
  phase: IssuePhase
): Promise<void> {
  const key = blockCapReleaseKey(runtime.options.execRoot, target);
  if (await applyPendingBlockCapRevocation(runtime, target, phase, key)) return;
  const grant = runtime.operational.blockCapReleases.get(key);
  if (grant === undefined) return;
  const verdict = evaluateAuthorizationGrant(grant, phase);
  if (verdict.kind !== 'apply') {
    runtime.operational.blockCapReleases.delete(key);
    await recordAuthorizationEvent(runtime, {
      event: 'expired',
      targetKey: target,
      scope: grant.scope,
      phase,
      note: `phase moved to ${phase}`
    });
    return;
  }
  const current = runtime.operational.blockCounters.get(target) ?? {
    seenIds: new Set<string>(),
    count: 0,
    cap: runtime.config.c_fix_loop_cap ?? DEFAULT_C_FIX_LOOP_CAP
  };
  // A grant re-releases only when the cap has re-latched. A `once` grant is then marked for the
  // downstream action it opened; another gate or an ordinary dispatch must not spend it.
  if (current.count < current.cap) return;
  const released = releaseBlockCounter(current, grant.scope);
  runtime.operational.blockCounters.set(target, released);
  if (!verdict.retain) runtime.operational.blockCapReleases.set(key, { ...grant, permitsNextAction: true });
  const benchRecord = runtime.operational.benched.get(runtime.adopted.pair.tabId);
  if (benchRecord?.blockCap === true) runtime.operational.benched.delete(runtime.adopted.pair.tabId);
  const title = `Block cap released: ${runtime.adopted.pair.label}`;
  runtime.operational.gateKeys.delete(title);
  runtime.operational.gateKeys.delete(`Block cap reached: ${runtime.adopted.pair.label}`);
  await notifyOnce(runtime.operational, runtime.connector, runtime.effects, {
    key: `${target}|block-cap-release`,
    title,
    body: `Reset to ${released.count}/${released.cap} observed unresolved blocks`,
    pair: runtime.adopted.pair.label,
    event: {
      channel: 'log',
      kind: 'gate',
      target: runtime.adopted.pair.label,
      reason: `Block cap released for ${target}; reset to ${released.count}/${released.cap} observed unresolved blocks`
    }
  });
}

export async function consumeOnceBlockCapRelease(
  runtime: PairIterationRuntime,
  target: string,
  phase: IssuePhase,
  action: string
): Promise<void> {
  const key = blockCapReleaseKey(runtime.options.execRoot, target);
  const grant = runtime.operational.blockCapReleases.get(key);
  if (grant?.scope !== 'once' || grant.permitsNextAction !== true) return;
  await recordAuthorizationEvent(runtime, {
    event: 'consumed',
    targetKey: target,
    scope: grant.scope,
    phase,
    note: `dispatched ${action}`
  });
  runtime.operational.blockCapReleases.delete(key);
}
