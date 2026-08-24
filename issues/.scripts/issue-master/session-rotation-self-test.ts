import { runOperatorClearSelfTests } from './self-tests/operator-clear-self-test';
import { runSessionRotationPolicySelfTests } from './self-tests/session-rotation-policy-self-test';
import { runSessionRotationWorkflowSelfTests } from './self-tests/session-rotation-workflow-self-test';

export async function runSelfTest(): Promise<void> {
  const bridge = runSessionRotationPolicySelfTests();
  await runSessionRotationWorkflowSelfTests(bridge);
  await runOperatorClearSelfTests();
  console.log('issue-master-session-rotation: self-test passed');
}
