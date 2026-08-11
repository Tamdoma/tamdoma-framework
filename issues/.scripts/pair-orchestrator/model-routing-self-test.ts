#!/usr/bin/env bun

import type { IssuesOrchestrator } from '../lifecycle';
import { createOperationalState } from './reconciliation-scheduler';
import { paneNarrationContext } from './connector-contract';
import type { DeliveredPendingStart } from './adoption-lock-policy';
import type { VersionedParsedRunStatus } from './lifecycle-boundary-model';
import { decideModelDispatch, modelStateKey, switchPaneModel } from './model-routing';
import type { PairPane } from './pair-discovery';
import { attachMechanicalRemit } from './prompt-templates';
import type { DriveAction } from './reducer-model';
import type { RefusalClass } from './command-boundaries';
import { assert, assertRefusal, createTestConnector } from './test-harness';

// Two runtimes with deliberately different switch syntax: the driver substitutes each runtime's own
// grammar and holds no syntax of its own.
const ROUTED_CONFIG: Pick<IssuesOrchestrator, 'grammar' | 'steps' | 'model_classes' | 'model_routing'> = {
  grammar: {
    claude: {
      invocation: '/{skill}',
      clear_command: '/clear',
      model_command: '/model {model}',
      effort_command: '/effort {effort}'
    },
    pi: { invocation: '/{skill}', clear_command: '/clear', model_command: 'set model {model}' }
  },
  model_classes: {
    claude: {
      family: 'family-one',
      critical: 'one-critical',
      standard: 'one-standard',
      mechanical: 'one-mechanical'
    },
    pi: { family: 'family-two', critical: 'two-critical', standard: 'two-standard', mechanical: 'two-mechanical' }
  },
  model_routing: 'all'
};

const EMPTY_STATUS: VersionedParsedRunStatus = {
  kind: 'versioned-v2',
  protocol: 'completion-records/v2',
  next_step: 'planning.position.a',
  records: {}
};

function testPane(runtime: 'claude' | 'pi'): PairPane {
  return {
    slot: runtime === 'claude' ? 'a' : 'b',
    runtime,
    sessionId: `${runtime}-session`,
    status: 'idle',
    paneId: `${runtime}-pane`,
    tabId: 'tab',
    workspaceId: 'workspace',
    cwd: '/repo',
    rect: { x: 0, y: 0, width: 100, height: 100 }
  };
}

export async function runModelRoutingSelfTests(covered: Set<RefusalClass>): Promise<void> {
  runShadowDefaultSelfTests();
  runSwitchCommandSelfTests();
  runAdapterRefusalSelfTests(covered);
  await runPaneMemorySelfTests();
  runMechanicalRemitSelfTests();
}

// Config validation rejects an enabled tier without adapters, so a dispatch can only reach these
// refusals through a runtime the pair binds but the configuration never described. It refuses rather
// than falling back to the pane's current model, which would route silently and wrongly.
function runAdapterRefusalSelfTests(covered: Set<RefusalClass>): void {
  assertRefusal(
    () =>
      decideModelDispatch({
        key: 'fidelity_audit',
        slot: 'a',
        runtime: 'claude',
        config: { ...ROUTED_CONFIG, model_classes: {} },
        promotion: { kind: 'none' }
      }),
    'model-class-missing'
  );
  covered.add('model-class-missing');
  assertRefusal(
    () =>
      decideModelDispatch({
        key: 'fidelity_audit',
        slot: 'a',
        runtime: 'claude',
        config: { ...ROUTED_CONFIG, grammar: {} },
        promotion: { kind: 'none' }
      }),
    'grammar-missing'
  );
  covered.add('grammar-missing');
}

function runShadowDefaultSelfTests(): void {
  const shadow = decideModelDispatch({
    key: 'check_review',
    slot: 'a',
    runtime: 'claude',
    config: { ...ROUTED_CONFIG, model_routing: 'shadow' },
    promotion: { kind: 'none' }
  });
  assert(
    shadow.kind === 'shadow' && shadow.resolved.modelClass === 'critical',
    'expected the default shadow tier to resolve a class and route nothing'
  );
  // A tier below the resolved class leaves the action unrouted too, which is what staging the
  // rollout mechanical-first actually means.
  assert(
    decideModelDispatch({
      key: 'check_review',
      slot: 'a',
      runtime: 'claude',
      config: { ...ROUTED_CONFIG, model_routing: 'mechanical' },
      promotion: { kind: 'none' }
    }).kind === 'shadow',
    'expected the mechanical tier to leave a critical step unrouted'
  );
  const mechanical = decideModelDispatch({
    key: 'fidelity_audit',
    slot: 'a',
    runtime: 'claude',
    config: { ...ROUTED_CONFIG, model_routing: 'mechanical' },
    promotion: { kind: 'none' }
  });
  assert(
    mechanical.kind === 'routed' && mechanical.model === 'one-mechanical',
    'expected the mechanical tier to route a mechanical step'
  );
}

function runSwitchCommandSelfTests(): void {
  const claudeSwitch = decideModelDispatch({
    key: 'fidelity_audit',
    slot: 'a',
    runtime: 'claude',
    config: ROUTED_CONFIG,
    promotion: { kind: 'none' }
  });
  assert(
    claudeSwitch.kind === 'routed' && claudeSwitch.switchCommands.join('|') === '/model one-mechanical|/effort low',
    'expected the runtime that declares both switches to receive both, in its own syntax'
  );
  const piSwitch = decideModelDispatch({
    key: 'implementation_rebuttal_round1',
    slot: 'b',
    runtime: 'pi',
    config: ROUTED_CONFIG,
    promotion: { kind: 'none' }
  });
  assert(
    piSwitch.kind === 'routed' && piSwitch.switchCommands.join('|') === 'set model two-standard',
    'expected a runtime with no effort grammar to receive only its model switch'
  );
  // A promoted action resolves to the stronger model without any configuration change.
  const promoted = decideModelDispatch({
    key: 'fidelity_audit',
    slot: 'a',
    runtime: 'claude',
    config: ROUTED_CONFIG,
    promotion: { kind: 'promote', to: 'critical', features: ['reviewer-disagreement'] }
  });
  assert(
    promoted.kind === 'routed' && promoted.model === 'one-critical',
    'expected a risk promotion to route the action to the critical model'
  );
}

// The switch is a separate submission that precedes the action prompt, and the pane's recorded state
// suppresses a redundant one. Nothing switches once the action prompt is in flight.
async function runPaneMemorySelfTests(): Promise<void> {
  const submitted: string[] = [];
  const pane = testPane('claude');
  const operational = createOperationalState();
  const connector = createTestConnector({
    submitPrompt: (_pane: PairPane, text: string): Promise<DeliveredPendingStart> => {
      submitted.push(text);
      return Promise.resolve({
        kind: 'delivered-pending-start',
        submission: {
          pane: _pane,
          text,
          promptHead: text,
          transcriptBaseline: { sourcePath: 'fixture', recordCount: 0 },
          channel: 'agent-prompt'
        }
      });
    },
    waitForSettled: (): Promise<'idle'> => Promise.resolve('idle')
  });
  const request = {
    key: 'fidelity_audit' as const,
    actionId: 'fidelity-audit-a',
    slot: 'a' as const,
    pane,
    paneKey: 'pane-key',
    label: 'pair',
    status: EMPTY_STATUS,
    config: ROUTED_CONFIG,
    connector,
    effects: { log: (): void => undefined, warn: (): void => undefined },
    operational,
    narration: paneNarrationContext('pair', 'a', 'fidelity-audit-a')
  };
  const first = await switchPaneModel(request);
  assert(first.kind === 'ready', 'expected the first switch to complete');
  assert(
    submitted.join('|') === '/model one-mechanical|/effort low',
    `expected both switch commands submitted ahead of the action prompt, got ${submitted.join('|')}`
  );
  assert(
    operational.paneModels.get('pane-key') === modelStateKey('one-mechanical', 'low'),
    'expected the pane state to record what the driver switched it to'
  );
  const second = await switchPaneModel(request);
  assert(
    second.kind === 'ready' && second.model.kind === 'routed' && second.model.switchCommands.length === 0,
    'expected a pane already on the resolved state to be left alone'
  );
  assert(submitted.length === 2, 'expected no further submission for an unchanged pane state');
}

function runMechanicalRemitSelfTests(): void {
  const action: DriveAction = {
    kind: 'standard',
    id: 'fidelity-audit',
    slot: 'a',
    semanticKey: 'fidelity_audit'
  };
  assert(
    attachMechanicalRemit('prompt', action, undefined) === 'prompt',
    'expected an unrouted dispatch to carry no model-class block'
  );
  assert(
    attachMechanicalRemit('prompt', action, 'critical') === 'prompt',
    'expected a non-mechanical class to carry no model-class block'
  );
  const mechanical = attachMechanicalRemit('prompt', action, 'mechanical');
  assert(
    mechanical.startsWith('prompt\nmodel-class {"class":"mechanical","remit":"') && mechanical.endsWith('"}'),
    `unexpected mechanical remit block ${mechanical}`
  );
  assert(
    mechanical.split('\n').length === 2 && !mechanical.includes('/model '),
    'expected the remit to be one line and to carry no switch command of its own'
  );
}
