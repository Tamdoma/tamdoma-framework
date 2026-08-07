import { assert } from './checkpoint-context-codec';
import { runCheckpointBenchmark } from './checkpoint-context-benchmark';
import { runCheckpointContextCodecSelfTests } from './self-tests/checkpoint-context-codec-self-test';
import { createCheckpointScenario } from './self-tests/checkpoint-context-scenario-self-test';
import { runCheckpointTransitionSelfTests } from './self-tests/checkpoint-context-transition-self-test';

export function runSelfTest(): void {
  const scenario = createCheckpointScenario();
  runCheckpointTransitionSelfTests(scenario);
  runCheckpointContextCodecSelfTests(scenario);
  const benchmarkMs = runCheckpointBenchmark();
  assert(benchmarkMs < 2_000, `expected 100-target x100 checkpoint benchmark under 2000ms, got ${benchmarkMs}ms`);
  console.log(`checkpoint-context-rotation: self-test passed (100 targets x100: ${benchmarkMs}ms)`);
}
