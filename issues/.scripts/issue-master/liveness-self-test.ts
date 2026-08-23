import { runBoardSelfTests } from './board-self-test';
import { runBriefSelfTests } from './brief-self-test';
import { runLivenessContainmentSelfTests } from './liveness-containment-self-test';
import { runInputWaitSelfTests } from './input-waits-self-test';
import { runLivenessDiagnosticsSelfTests } from './liveness-diagnostics-self-test';
import { runLivenessEscalationSelfTests } from './liveness-escalation-self-test';
import { runLivenessObservationSelfTests } from './liveness-observation-self-test';
import { runLivenessPolicySelfTests } from './liveness-policy-self-test';
import { runLivenessWakeOwnerSelfTests } from './liveness-wake-owner-self-test';
import { runLivenessRegistrySelfTests } from './liveness-registry-self-test';
import { runMonitorEpochSelfTests } from './monitor-epochs-self-test';
import { runReconcileSelfTests } from './reconcile-self-test';
import { runMergerAttentionSelfTests } from './merger-attention-self-test';
import { runMonitorGuardSelfTests } from './monitor-guard-self-test';
import { runWakeObservableSelfTests } from './wake-observables-self-test';
import { runPendingQuestionSelfTests } from '../pair-orchestrator/pending-question-self-test';

export async function runSelfTest(entryPath: string): Promise<void> {
  const policy = await runLivenessPolicySelfTests();
  await runLivenessDiagnosticsSelfTests(entryPath, policy.deliveredDeadman);
  await runLivenessRegistrySelfTests();
  runLivenessObservationSelfTests();
  runLivenessWakeOwnerSelfTests();
  runInputWaitSelfTests();
  runMergerAttentionSelfTests();
  runLivenessContainmentSelfTests();
  runLivenessEscalationSelfTests();
  runMonitorEpochSelfTests();
  runMonitorGuardSelfTests();
  runBoardSelfTests();
  runBriefSelfTests();
  runWakeObservableSelfTests();
  runReconcileSelfTests();
  runPendingQuestionSelfTests();
  console.log('issue-master-liveness: self-test passed (100 targets x100: ' + policy.elapsed + 'ms)');
}
