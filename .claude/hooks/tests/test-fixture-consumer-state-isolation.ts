#!/usr/bin/env bun

import {
  createHandoffValidationContext,
  validateHandoffSchema
} from '../validation/validate-handoff-schema';
import type { HandoffObject } from '../types/contracts';
import type { ParsedPhase } from '../infrastructure/phase-actor';
import { assert } from './harness/asserts';
import {
  invalidSelectionEffectivePhases,
  resolvedEffectivePhases,
  seedWorkspaceState
} from './harness/state-fixtures';
import { finish, test } from './harness/test-harness';

const PROJECT_INIT_PHASE: ParsedPhase = {
  name: 'project-init',
  skill: 'test-delta-stub',
  checkpoint: false,
  actor: 'system',
  scope: null,
  parallelizable: false,
  parallel_with: null
};

function handoff(): HandoffObject {
  return {
    $schema: 'handoff-v1',
    id: 'consumer-state-isolation',
    skill: 'test-delta-stub',
    mode: 'blueprint',
    blueprint: 'website/local-business-website',
    phase: 'project-init',
    objective: 'Prove fixture validation is independent of consumer runtime state.',
    inputs: {},
    outputs: { log_path: '.spec/testing/logs/consumer-state-isolation.md' },
    user_confirmation: { proceed: true }
  };
}

seedWorkspaceState({
  workspace: 'consumer-fixture',
  mode: 'blueprint',
  blueprint: 'website/ecommerce-website',
  phase: 'project-init',
  currentPhaseIndex: 0,
  selectedExtensionIds: []
});

test('injected fixture resolution is independent of a differing consumer blueprint', () => {
  const context = createHandoffValidationContext(() =>
    resolvedEffectivePhases('website/local-business-website', [PROJECT_INIT_PHASE])
  );
  const result = validateHandoffSchema(handoff(), 'test-delta-stub', context);
  assert(
    !result.errors.some((error) => error.includes('handoff-blueprint-mismatch')),
    `fixture resolver must ignore consumer blueprint identity: ${JSON.stringify(result.errors)}`
  );
});

test('default runtime resolution still enforces handoff-blueprint-mismatch', () => {
  const result = validateHandoffSchema(handoff(), 'test-delta-stub');
  assert(
    result.errors.some((error) => error.includes('handoff-blueprint-mismatch')),
    `runtime resolver must preserve mismatch enforcement: ${JSON.stringify(result.errors)}`
  );
});

test('injected invalid selections remain blocking data', () => {
  const context = createHandoffValidationContext(() =>
    invalidSelectionEffectivePhases('website/local-business-website', [{
      extensionId: 'not-offered',
      reason: 'not-offered',
      findings: []
    }])
  );
  const result = validateHandoffSchema(handoff(), 'test-delta-stub', context);
  assert(
    result.errors.some((error) => error.includes('handoff-invalid: Invalid extension selection')),
    `invalid fixture selection must block: ${JSON.stringify(result.errors)}`
  );
});

finish();
