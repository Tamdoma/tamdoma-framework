import { runSessionRotationPolicySelfTests } from './self-tests/session-rotation-policy-self-test';
import { runSessionRotationWorkflowSelfTests } from './self-tests/session-rotation-workflow-self-test';

export async function runSelfTest(): Promise<void> {
  const bridge = runSessionRotationPolicySelfTests();
  await runSessionRotationWorkflowSelfTests(bridge);
  console.log('issue-master-session-rotation: self-test passed');
}
