#!/usr/bin/env bun

import { runCheckpointBootstrapSelfTests } from './checkpoint-bootstrap-self-test';
import { runCheckpointConsumerCaseSelfTests } from './checkpoint-case-self-test';
import { runCheckpointMonitorEpochSelfTests } from './checkpoint-monitor-epoch-self-test';
import { runCheckpointRestartSelfTests } from './checkpoint-restart-self-test';
import { createCheckpointConsumerSelfTestContext } from './checkpoint-self-test-context';
import { runCheckpointSuccessorSelfTests } from './checkpoint-successor-self-test';
export async function runCheckpointConsumerSelfTests(root: string): Promise<void> {
  const context = createCheckpointConsumerSelfTestContext(root);
  await runCheckpointConsumerCaseSelfTests(context);
  const successor = await runCheckpointSuccessorSelfTests(context);
  await runCheckpointRestartSelfTests(context, successor);
  await runCheckpointMonitorEpochSelfTests(context, successor);
  await runCheckpointBootstrapSelfTests(context);
}
