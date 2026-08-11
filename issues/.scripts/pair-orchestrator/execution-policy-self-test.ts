#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import type { ChildRole, ExecutionRole } from '../lifecycle/execution-policy';
import {
  EXECUTION_POLICIES,
  EXECUTION_POLICY_VERSION,
  renderExecutionPolicyBlock,
  resolveExecutionPolicy
} from '../lifecycle/execution-policy';
import type { ConfiguredPromptKey, SemanticPromptKey } from './diagnostics-boundaries';
import { MERGE_LANE_PROMPT_KEYS, RECOVERY_ACTION_SPECS } from './diagnostics-boundaries';
import { PAIR_ORCHESTRATOR_ENTRY_PATH } from './entry-path';
import { ACTION_SPECS } from './reducer-model';
import { assert } from './test-harness';

const EXECUTION_ROLES: readonly ExecutionRole[] = [
  'consultant',
  'synthesizer',
  'fidelity-auditor',
  'fidelity-repairer',
  'implementer',
  'qa-reviewer',
  'code-reviewer',
  'repairer',
  'merger'
];

const CHILD_ROLES: readonly ChildRole[] = ['bounded-qa', 'bounded-delta-verifier'];

function configuredKeys(): readonly ConfiguredPromptKey[] {
  const semanticKeys = Object.values(ACTION_SPECS)
    .map((spec) => spec.semanticKey)
    .filter((key): key is Exclude<SemanticPromptKey, 'implementation_approve'> => key !== 'implementation_approve');
  const recoveryKeys = Object.values(RECOVERY_ACTION_SPECS).map((spec) => spec.semanticKey);
  return [...semanticKeys, ...recoveryKeys, ...MERGE_LANE_PROMPT_KEYS];
}

function runResolutionSelfTests(keys: readonly ConfiguredPromptKey[]): void {
  assert(
    Object.keys(EXECUTION_POLICIES).length === keys.length,
    'expected the execution-policy table to carry exactly the existing configured key space'
  );
  keys.forEach((key) => {
    const policy = resolveExecutionPolicy(key);
    assert(EXECUTION_ROLES.includes(policy.role), `expected ${key} to resolve to a known execution role`);
    assert(
      policy.allowedChildRoles.every((role) => CHILD_ROLES.includes(role)),
      `expected ${key} to allow only known child roles`
    );
    assert(
      policy.childMaySpawn === false && policy.retryFullRole === false,
      `expected ${key} to forbid child-of-child spawns and full-role retries`
    );
    assert(
      policy.allowedChildRoles.length <= policy.maxChildren,
      `expected ${key} to allow no more child roles than its child budget`
    );
  });
}

// The two child-bearing keys and their exact roles. `repair_execute` carries a ceiling rather than
// an expectation: `lifecycle/delta-verifier-packet.ts` refuses a brief unless a risk trigger fires,
// so the ordinary C-fix spends nothing of it.
const CHILD_BUDGETS: Readonly<Record<string, ChildRole>> = {
  implementation_execute: 'bounded-qa',
  repair_execute: 'bounded-delta-verifier'
};

function runDefaultMatrixSelfTests(keys: readonly ConfiguredPromptKey[]): void {
  keys.forEach((key) => {
    const policy = resolveExecutionPolicy(key);
    const allowed = CHILD_BUDGETS[key];
    assert(
      allowed === undefined
        ? policy.maxChildren === 0 && policy.allowedChildRoles.length === 0
        : policy.maxChildren === 1 && policy.allowedChildRoles.length === 1 && policy.allowedChildRoles[0] === allowed,
      `expected ${key} to carry its default-matrix child budget`
    );
  });
  // The staged rollout's durable boundaries, and nothing else: this table is the only place the
  // driver reads them from.
  const boundaryBefore: readonly ConfiguredPromptKey[] = ['implementation_execute', 'check_review', 'repair_execute'];
  const boundaryAfter: readonly ConfiguredPromptKey[] = [
    'unified_synthesize',
    'planning_synthesize',
    'implementation_synthesize',
    'fidelity_repair',
    'implementation_execute',
    'repair_execute',
    'merge.execute'
  ];
  keys.forEach((key) => {
    const policy = resolveExecutionPolicy(key);
    assert(
      policy.contextBoundaryBefore === boundaryBefore.includes(key),
      `expected ${key} to encode only the listed before-boundaries`
    );
    assert(
      policy.contextBoundaryAfter === boundaryAfter.includes(key),
      `expected ${key} to encode only the listed after-boundaries`
    );
  });
  assert(
    resolveExecutionPolicy('planning_position').verificationMode === 'none' &&
      resolveExecutionPolicy('repair_execute').verificationMode === 'focused' &&
      resolveExecutionPolicy('implementation_execute').verificationMode === 'affected' &&
      resolveExecutionPolicy('check_review').verificationMode === 'full-required',
    'expected verification modes per the default matrix'
  );
}

function runVendorNeutralitySelfTest(): void {
  const source = fs.readFileSync(
    path.join(path.dirname(PAIR_ORCHESTRATOR_ENTRY_PATH), 'lifecycle', 'execution-policy.ts'),
    'utf8'
  );
  assert(
    !/claude|anthropic|openai|gpt|gemini|codex|sonnet|opus|haiku/i.test(source),
    'expected no provider, vendor, or model name in the execution-policy table'
  );
  assert(!/slot|runtime/i.test(source), 'expected no slot-letter or runtime binding in the execution-policy table');
}

// The block is what the external subagent tool wrapper enforces from, so it is asserted as a wire
// format: one line, machine-readable, and identical on every render of the same key.
function runPolicyBlockSelfTests(keys: readonly ConfiguredPromptKey[]): void {
  const implement = renderExecutionPolicyBlock(resolveExecutionPolicy('implementation_execute'));
  assert(
    implement ===
      `execution-policy {"version":"${EXECUTION_POLICY_VERSION}","role":"implementer","maxChildren":1,"allowedChildRoles":["bounded-qa"],"childMaySpawn":false,"retryFullRole":false}`,
    `unexpected implementation execute policy block ${implement}`
  );
  assert(
    renderExecutionPolicyBlock(resolveExecutionPolicy('implementation_execute')) === implement,
    'expected the block to be byte-stable across renders of the same key'
  );
  keys.forEach((key) => {
    const block = renderExecutionPolicyBlock(resolveExecutionPolicy(key));
    assert(!block.includes(String.fromCharCode(10)), `expected ${key} to render a single-line policy block`);
    assert(
      block.includes('"childMaySpawn":false') && block.includes('"retryFullRole":false'),
      `expected ${key} to state the child-of-child and full-role-retry prohibitions in its block`
    );
    const allowed = CHILD_BUDGETS[key];
    assert(
      allowed === undefined
        ? block.includes('"maxChildren":0') && block.includes('"allowedChildRoles":[]')
        : block.includes('"maxChildren":1') && block.includes(`"allowedChildRoles":["${allowed}"]`),
      `expected ${key} to carry its default-matrix child budget in the rendered block`
    );
  });
}

export function runExecutionPolicySelfTests(): void {
  const keys = configuredKeys();
  runResolutionSelfTests(keys);
  runDefaultMatrixSelfTests(keys);
  runPolicyBlockSelfTests(keys);
  runVendorNeutralitySelfTest();
}
