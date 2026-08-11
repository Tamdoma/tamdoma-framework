import { runLivenessContainmentSelfTests } from './liveness-containment-self-test';
import { runLivenessDiagnosticsSelfTests } from './liveness-diagnostics-self-test';
import { runLivenessEscalationSelfTests } from './liveness-escalation-self-test';
import { runLivenessObservationSelfTests } from './liveness-observation-self-test';
import { runLivenessPolicySelfTests } from './liveness-policy-self-test';
import { runLivenessRegistrySelfTests } from './liveness-registry-self-test';
import { runMonitorEpochSelfTests } from './monitor-epochs-self-test';
import { runMonitorGuardSelfTests } from './monitor-guard-self-test';
import { runWakeObservableSelfTests } from './wake-observables-self-test';

export async function runSelfTest(entryPath: string): Promise<void> {
  const policy = runLivenessPolicySelfTests();
  await runLivenessDiagnosticsSelfTests(entryPath, policy.deliveredDeadman);
  await runLivenessRegistrySelfTests();
  runLivenessObservationSelfTests();
  runLivenessContainmentSelfTests();
  runLivenessEscalationSelfTests();
  runMonitorEpochSelfTests();
  runMonitorGuardSelfTests();
  runWakeObservableSelfTests();
  console.log('issue-master-liveness: self-test passed (100 targets x100: ' + policy.elapsed + 'ms)');
}
