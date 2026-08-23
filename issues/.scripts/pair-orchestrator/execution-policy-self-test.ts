#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import type { ChildRole, ExecutionRole } from '../lifecycle/execution-policy';
import {
  EXECUTION_POLICIES,
  EXECUTION_POLICY_VERSION,
  renderExecutionPolicyBlock,
  renderExecutionPolicyScopeNote,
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
  'merger',
  'aligner'
];

const CHILD_ROLES: readonly ChildRole[] = ['bounded-qa', 'bounded-delta-verifier', 'bounded-judgment'];

function configuredKeys(): readonly ConfiguredPromptKey[] {
  const semanticKeys = Object.values(ACTION_SPECS)
    .map((spec) => spec.semanticKey)
    .filter((key): key is Exclude<SemanticPromptKey, 'implementation_approve'> => key !== 'implementation_approve');
  const recoveryKeys = Object.values(RECOVERY_ACTION_SPECS).map((spec) => spec.semanticKey);
  return ['seed_import', ...semanticKeys, ...recoveryKeys, ...MERGE_LANE_PROMPT_KEYS];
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
    // The budget counts concurrent children, not roles: a step with a budget of one may still name
    // more than one role it staffs that child from, and a step with no budget names none.
    assert(
      policy.maxChildren === 0 ? policy.allowedChildRoles.length === 0 : policy.allowedChildRoles.length >= 1,
      `expected ${key} to name child roles only when its child budget funds a child`
    );
    // Operator ruling 2026-08-23: a judge or consultant step dispatches with a subagent-seat line
    // ordering the host to spawn the role's seat, so its policy must fund the bounded-judgment
    // child that line names — a zero budget in the same prompt contradicts the order.
    assert(
      policy.modelRole === 'implementer' ||
        (policy.maxChildren >= 1 && policy.allowedChildRoles.includes('bounded-judgment')),
      `expected ${key} to fund the bounded-judgment seat child its subagent-seat line orders`
    );
  });
}

// The child-bearing keys with their exact budgets and roles. `implementation_execute` staffs QA
// round 1 with a `bounded-qa` and every round after a repair with a `bounded-delta-verifier`, one
// at a time. `repair_execute` carries a ceiling rather than an expectation:
// `lifecycle/delta-verifier-packet.ts` refuses a brief unless a risk trigger fires, so the ordinary
// C-fix spends nothing of it. The synthesis keys each fund one `bounded-judgment` child so the
// decision pass can run against its packet instead of the pane's residue, and every other judge- or
// consultant-staffed step funds the same child as its subagent seat (operator ruling 2026-08-23).
// `check_review` funds the first-check lens panel (O2/D5): up to three `bounded-judgment` children
// on inspector 1's broad pass, and inspector 2's delta verification staffs from
// `bounded-delta-verifier`.
const CHILD_BUDGETS: Readonly<Record<string, { budget: 1 | 3; roles: readonly ChildRole[] }>> = {
  implementation_execute: { budget: 1, roles: ['bounded-qa', 'bounded-delta-verifier'] },
  repair_execute: { budget: 1, roles: ['bounded-delta-verifier'] },
  unified_position: { budget: 1, roles: ['bounded-judgment'] },
  unified_rebuttal: { budget: 1, roles: ['bounded-judgment'] },
  unified_synthesize: { budget: 1, roles: ['bounded-judgment'] },
  planning_position: { budget: 1, roles: ['bounded-judgment'] },
  planning_rebuttal_round1: { budget: 1, roles: ['bounded-judgment'] },
  planning_rebuttal_round2: { budget: 1, roles: ['bounded-judgment'] },
  planning_synthesize: { budget: 1, roles: ['bounded-judgment'] },
  implementation_position: { budget: 1, roles: ['bounded-judgment'] },
  implementation_rebuttal_round1: { budget: 1, roles: ['bounded-judgment'] },
  implementation_rebuttal_round2: { budget: 1, roles: ['bounded-judgment'] },
  implementation_synthesize: { budget: 1, roles: ['bounded-judgment'] },
  fidelity_repair: { budget: 1, roles: ['bounded-judgment'] },
  check_review: { budget: 3, roles: ['bounded-judgment', 'bounded-delta-verifier'] },
  block_recovery_consult_round_planning: { budget: 1, roles: ['bounded-judgment'] },
  block_recovery_consult_round_implementation: { budget: 1, roles: ['bounded-judgment'] },
  block_recovery_plan_amendment_planning: { budget: 1, roles: ['bounded-judgment'] },
  block_recovery_plan_amendment_implementation: { budget: 1, roles: ['bounded-judgment'] }
};

function runDefaultMatrixSelfTests(keys: readonly ConfiguredPromptKey[]): void {
  keys.forEach((key) => {
    const policy = resolveExecutionPolicy(key);
    const allowed = CHILD_BUDGETS[key];
    assert(
      allowed === undefined
        ? policy.maxChildren === 0 && policy.allowedChildRoles.length === 0
        : policy.maxChildren === allowed.budget && policy.allowedChildRoles.join(',') === allowed.roles.join(','),
      `expected ${key} to carry its default-matrix child budget`
    );
  });
  // The staged rollout's durable boundaries, and nothing else: this table is the only place the
  // driver reads them from.
  const boundaryBefore: readonly ConfiguredPromptKey[] = ['implementation_execute', 'check_review', 'repair_execute'];
  const boundaryAfter: readonly ConfiguredPromptKey[] = [
    'unified_align',
    'planning_align',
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
  assert(!/runtime/i.test(source), 'expected no runtime binding in the execution-policy table');
  // W5 gave the table one slot-aware row: a step whose two seats are staffed differently declares the
  // cheaper seat's minimum. That is the only thing a slot may mean here — no slot-keyed skill, prompt,
  // vendor, or runtime — so every non-comment line naming one must be that declaration or its type.
  const slotLines = source
    .split(String.fromCharCode(10))
    .filter((line) => /slot/i.test(line) && !line.trimStart().startsWith('//'));
  assert(
    slotLines.length > 0 && slotLines.every((line) => /slotModelRole|RunStatusSlot/.test(line)),
    `expected slots in the execution-policy table only as the declared per-slot role minimum, got ${slotLines.join(' / ')}`
  );
}

// The block is the lifecycle bounded-child wire format: one line, machine-readable, and identical
// on every render of the same key.
function runPolicyBlockSelfTests(keys: readonly ConfiguredPromptKey[]): void {
  const implement = renderExecutionPolicyBlock(resolveExecutionPolicy('implementation_execute'));
  assert(
    implement ===
      `execution-policy {"version":"${EXECUTION_POLICY_VERSION}","role":"implementer","maxChildren":1,"allowedChildRoles":["bounded-qa","bounded-delta-verifier"],"childMaySpawn":false,"retryFullRole":false}`,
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
        : block.includes(`"maxChildren":${allowed.budget}`) &&
            block.includes(`"allowedChildRoles":${JSON.stringify(allowed.roles)}`),
      `expected ${key} to carry its default-matrix child budget in the rendered block`
    );
    const scopeNote = renderExecutionPolicyScopeNote(key);
    assert(
      key === 'implementation_execute'
        ? scopeNote !== undefined &&
            scopeNote.startsWith('execution-policy-scope ') &&
            scopeNote.includes('bounded children') &&
            scopeNote.includes('outside this budget') &&
            !scopeNote.includes(String.fromCharCode(10))
        : scopeNote === undefined,
      `expected ${key} to carry the packet-lane scope note only for implementation_execute`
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
