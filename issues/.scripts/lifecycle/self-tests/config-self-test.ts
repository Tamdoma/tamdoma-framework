#!/usr/bin/env bun

import { parseIssuesConfig } from '../config-state-codec';
import { ORCHESTRATOR_CONTEXT_POLICIES } from '../lifecycle-model';
import { assert, parseWorktreePorcelain } from '../repository-discovery';
import { assertThrows, assertThrowsContaining, fixtureConfigYaml } from './fixture-repository';
import { runImplementationRebuttalGateConfigSelfTests } from './config-gate-self-test';

function requiredOrchestrator(
  config: ReturnType<typeof parseIssuesConfig>
): NonNullable<ReturnType<typeof parseIssuesConfig>['orchestrator']> {
  if (config.orchestrator === undefined) throw new Error('Expected orchestrator fixture config');
  return config.orchestrator;
}

export function runConfigRoundTripSelfTests(): void {
  runFullConfigRoundTripSelfTest();
  runAlternateConfigRoundTripSelfTests();
  runEscalationConfigSelfTests();
  runContextPolicyConfigSelfTests();
}

function runContextPolicyConfigSelfTests(): void {
  ORCHESTRATOR_CONTEXT_POLICIES.forEach((policy) => {
    assert(
      requiredOrchestrator(
        parseIssuesConfig(`${ESCALATION_CONFIG_PREFIX}  context_policy: ${policy}\n`, `${policy}-config.yaml`)
      ).context_policy === policy,
      `expected orchestrator.context_policy ${policy} to round-trip`
    );
  });
  assert(
    requiredOrchestrator(parseIssuesConfig(ESCALATION_CONFIG_PREFIX, 'absent-context-policy.yaml')).context_policy ===
      undefined,
    'expected an absent orchestrator.context_policy to parse as undefined'
  );
  assertThrowsContaining(
    () => parseIssuesConfig(`${ESCALATION_CONFIG_PREFIX}  context_policy: per-issue\n`, 'unknown-context-policy.yaml'),
    ['orchestrator.context_policy']
  );
}

const ESCALATION_CONFIG_PREFIX =
  'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\norchestrator:\n  enabled: false\n  issue_master_context_threshold: 150000\n  checkpoint_context_threshold:\n    claude: 120000\n';

function runEscalationConfigSelfTests(): void {
  assert(
    requiredOrchestrator(parseIssuesConfig(fixtureConfigYaml, 'fixture-config.yaml')).escalation === undefined,
    'expected absent orchestrator escalation to parse as undefined'
  );
  const escalationConfig = parseIssuesConfig(
    `${ESCALATION_CONFIG_PREFIX}  escalation:\n    hold_minutes: 45\n    repeat_minutes: 180\n`,
    'escalation-config.yaml'
  );
  const escalation = requiredOrchestrator(escalationConfig).escalation;
  assert(
    escalation?.hold_minutes === 45 && escalation.repeat_minutes === 180,
    'expected orchestrator escalation override to round-trip'
  );
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        `${ESCALATION_CONFIG_PREFIX}  escalation:\n    hold_minutes: 0\n    repeat_minutes: 180\n`,
        'malformed-escalation-config.yaml'
      ),
    ['orchestrator.escalation.hold_minutes']
  );
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        `${ESCALATION_CONFIG_PREFIX}  escalation:\n    hold_minutes: 45\n`,
        'incomplete-escalation.yaml'
      ),
    ['orchestrator.escalation.repeat_minutes']
  );
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        `${ESCALATION_CONFIG_PREFIX}  escalation:\n    hold_minutes: 45\n    repeat_minutes: 180\n    unexpected: 1\n`,
        'unexpected-escalation-config.yaml'
      ),
    ['orchestrator.escalation.unexpected']
  );
}

function runFullConfigRoundTripSelfTest(): void {
  const config = parseIssuesConfig(fixtureConfigYaml, 'fixture-config.yaml');
  if (config.grounding === 'none') throw new Error('Expected grounding fixture config');
  if (config.broadcast === undefined) throw new Error('Expected broadcast fixture config');
  const orchestrator = requiredOrchestrator(config);
  assert(config.grounding.index === '.claude/docs/reference-index.md', 'expected grounding config round-trip');
  assert(
    config.grounding.surfaces?.join('|') === 'issues/.scripts/lifecycle.ts|issues/config.yaml',
    'expected grounding surfaces round-trip'
  );
  assert(
    config.broadcast.discord.webhook_env.join('|') === 'DISCORD_WEBHOOK_URL',
    'expected broadcast webhook env round-trip'
  );
  assert(
    [orchestrator.enabled === true, orchestrator.rebuttal_rounds === 'auto'].every(Boolean),
    'expected orchestrator scalar config round-trip'
  );
  assert(
    [orchestrator.gates?.park_after_scaffold === 'operator', orchestrator.gates?.merge === 'operator-release'].every(
      Boolean
    ),
    'expected all orchestrator gates to parse'
  );
  assert(
    orchestrator.prompts?.planning_position === '{skill} {phase_folder}',
    'expected orchestrator prompts to parse'
  );
  assert(
    [orchestrator.grammar?.claude.invocation === '/{skill}', orchestrator.grammar?.pi.clear_command === '/clear'].every(
      Boolean
    ),
    'expected runtime grammar to parse'
  );
  assertSlotComposition(orchestrator.slots);
  assert(orchestrator.issue_master_context_threshold === 150000, 'expected issue-master context threshold to parse');
  assert(orchestrator.checkpoint_context_threshold.claude === 120000, 'expected checkpoint context threshold to parse');
  assert(
    [
      orchestrator.context_ceiling?.claude === 150000,
      orchestrator.context_policy === 'per-phase',
      orchestrator.c_fix_loop_cap === 3
    ].every(Boolean),
    'expected orchestrator limits to parse'
  );
  assert(config.branch_prefix === 'worktree-', 'expected config round-trip');
}

function assertSlotComposition(
  slots: NonNullable<ReturnType<typeof parseIssuesConfig>['orchestrator']>['slots']
): void {
  if (slots === undefined) throw new Error('Expected orchestrator slots fixture config');
  assert(
    [
      slots.a.runtime === 'claude',
      slots.a.model === 'claude-opus-5[1m]',
      slots.b.runtime === 'pi',
      slots.b.model === undefined
    ].every(Boolean),
    'expected orchestrator slot composition to parse'
  );
}

function runAlternateConfigRoundTripSelfTests(): void {
  const autoCeilingConfig = parseIssuesConfig(
    fixtureConfigYaml.replace('claude: 150000', 'claude: auto'),
    'auto-ceiling-config.yaml'
  );
  const autoCeilingOrchestrator = requiredOrchestrator(autoCeilingConfig);
  assert(
    [
      autoCeilingOrchestrator.context_ceiling?.claude === 'auto',
      autoCeilingOrchestrator.context_ceiling?.pi === 150000
    ].every(Boolean),
    'expected an auto context ceiling to parse alongside numeric ones'
  );
  const partialOrchestratorConfig = parseIssuesConfig(
    'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\norchestrator:\n  enabled: false\n  issue_master_context_threshold: 150000\n  checkpoint_context_threshold:\n    claude: 120000\n',
    'partial-orchestrator-config.yaml'
  );
  const partialOrchestrator = requiredOrchestrator(partialOrchestratorConfig);
  assert(
    [
      partialOrchestrator.enabled === false,
      partialOrchestrator.gates === undefined,
      partialOrchestrator.issue_master_context_threshold === 150000,
      partialOrchestrator.checkpoint_context_threshold.claude === 120000
    ].every(Boolean),
    'expected partial orchestrator config to parse'
  );
  const alternateOrchestratorConfig = parseIssuesConfig(
    'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\norchestrator:\n  enabled: true\n  rebuttal_rounds: 2\n  gates:\n    implementation_synth: operator\n    merge: auto-drain\n  issue_master_context_threshold: 150000\n  checkpoint_context_threshold:\n    claude: 120000\n',
    'alternate-orchestrator-config.yaml'
  );
  const alternateOrchestrator = requiredOrchestrator(alternateOrchestratorConfig);
  assert(
    [
      alternateOrchestrator.enabled === true,
      alternateOrchestrator.rebuttal_rounds === 2,
      alternateOrchestrator.gates?.implementation_synth === 'operator',
      alternateOrchestrator.gates?.merge === 'auto-drain',
      alternateOrchestrator.issue_master_context_threshold === 150000,
      alternateOrchestrator.checkpoint_context_threshold.claude === 120000
    ].every(Boolean),
    'expected enabled auto-drain orchestrator config to parse'
  );
  assert(
    parseIssuesConfig(
      'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\nunrelated_top_level: tolerated\n',
      'unknown-top-level-config.yaml'
    ).orchestrator === undefined,
    'expected unrelated top-level config keys to remain tolerated'
  );
}

export function runConfigValidationSelfTests(): void {
  runImplementationRebuttalGateConfigSelfTests();
  runConfigKeyValidationSelfTests();
  runContextThresholdTypeSelfTests();
  runContextThresholdRangeSelfTests();
  runEnabledCheckpointGateSelfTests();
  runCheckpointThresholdShapeSelfTests();
  runCheckpointThresholdRangeSelfTests();
  runCheckpointThresholdScalarSelfTests();
}

function runConfigKeyValidationSelfTests(): void {
  assertThrows(
    () =>
      parseIssuesConfig(
        'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\norchestrator:\n  misspelled_gate: operator\n',
        'unknown-orchestrator-config.yaml'
      ),
    'unknown-orchestrator-config.yaml.orchestrator.misspelled_gate'
  );
  assertThrows(
    () =>
      parseIssuesConfig(
        'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\norchestrator:\n  gates:\n    planning_syth: operator\n',
        'unknown-gate-config.yaml'
      ),
    'unknown-gate-config.yaml.orchestrator.gates.planning_syth'
  );
  runSlotCompositionValidationSelfTests();
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\norchestrator:\n  issue_master_context_threshold: 150000\n  checkpoint_context_threshold:\n    claude: 120000\n  grammar:\n    pi:\n      invocation: "/{skill}"\n      clear_command: "/new"\n',
        'pi-new-clear-config.yaml'
      ),
    ['pi-new-clear-config.yaml.orchestrator.grammar.pi.clear_command', '/clear', 'rotates the pi session']
  );
}

function runSlotCompositionValidationSelfTests(): void {
  const slotsConfig = (slotsYaml: string): string =>
    `issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\norchestrator:\n  issue_master_context_threshold: 150000\n  checkpoint_context_threshold:\n    claude: 120000\n  slots:\n${slotsYaml}`;
  assertThrows(
    () => parseIssuesConfig(slotsConfig('    a:\n      runtime: claude\n'), 'missing-slot-b-config.yaml'),
    'missing-slot-b-config.yaml.orchestrator.slots.b'
  );
  assertThrows(
    () =>
      parseIssuesConfig(
        slotsConfig('    a:\n      runtime: codex\n    b:\n      runtime: pi\n'),
        'bad-slot-runtime-config.yaml'
      ),
    'bad-slot-runtime-config.yaml.orchestrator.slots.a.runtime'
  );
  assertThrows(
    () =>
      parseIssuesConfig(
        slotsConfig('    a:\n      runtime: claude\n      effort: medium\n    b:\n      runtime: pi\n'),
        'unknown-slot-key-config.yaml'
      ),
    'unknown-slot-key-config.yaml.orchestrator.slots.a.effort'
  );
}

function runContextThresholdTypeSelfTests(): void {
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\norchestrator:\n  enabled: false\n',
        'missing-threshold-config.yaml'
      ),
    ['missing-threshold-config.yaml.orchestrator.issue_master_context_threshold', 'positive integer']
  );
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\norchestrator:\n  enabled: true\n  issue_master_context_threshold: 150000\n  checkpoint_context_threshold:\n    claude: 120000\n',
        'missing-enabled-merge-gate-config.yaml'
      ),
    ['missing-enabled-merge-gate-config.yaml.orchestrator.gates.merge', 'add merge: operator-release']
  );
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\norchestrator:\n  enabled: true\n  gates:\n    planning_synth: operator\n  issue_master_context_threshold: 150000\n  checkpoint_context_threshold:\n    claude: 120000\n',
        'missing-merge-key-config.yaml'
      ),
    ['missing-merge-key-config.yaml.orchestrator.gates.merge', 'add merge: operator-release']
  );
  assertThrows(
    () =>
      parseIssuesConfig(
        'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\norchestrator:\n  enabled: true\n  gates:\n    merge: immediate\n  issue_master_context_threshold: 150000\n',
        'bad-gate-enum-config.yaml'
      ),
    'bad-gate-enum-config.yaml.orchestrator.gates.merge'
  );
  assertThrows(
    () =>
      parseIssuesConfig(
        'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\norchestrator:\n  rebuttal_rounds: 3\n  issue_master_context_threshold: 150000\n  checkpoint_context_threshold:\n    claude: 120000\n',
        'bad-rebuttal-enum-config.yaml'
      ),
    'bad-rebuttal-enum-config.yaml.orchestrator.rebuttal_rounds'
  );
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\norchestrator:\n  issue_master_context_threshold: threshold\n',
        'string-threshold-config.yaml'
      ),
    ['string-threshold-config.yaml.orchestrator.issue_master_context_threshold', 'positive integer']
  );
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\norchestrator:\n  issue_master_context_threshold: true\n',
        'boolean-threshold-config.yaml'
      ),
    ['boolean-threshold-config.yaml.orchestrator.issue_master_context_threshold', 'positive integer']
  );
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\norchestrator:\n  issue_master_context_threshold: 0\n',
        'zero-threshold-config.yaml'
      ),
    ['zero-threshold-config.yaml.orchestrator.issue_master_context_threshold', 'positive integer']
  );
}

function runContextThresholdRangeSelfTests(): void {
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\norchestrator:\n  issue_master_context_threshold: 0.15\n',
        'fraction-threshold-config.yaml'
      ),
    ['fraction-threshold-config.yaml.orchestrator.issue_master_context_threshold', 'positive integer']
  );
}

function runEnabledCheckpointGateSelfTests(): void {
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\norchestrator:\n  issue_master_context_threshold: -0.1\n',
        'negative-threshold-config.yaml'
      ),
    ['negative-threshold-config.yaml.orchestrator.issue_master_context_threshold', 'positive integer']
  );
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\norchestrator:\n  issue_master_context_threshold: 1.1\n',
        'above-one-threshold-config.yaml'
      ),
    ['above-one-threshold-config.yaml.orchestrator.issue_master_context_threshold', 'positive integer']
  );
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\norchestrator:\n  issue_master_context_threshold: .nan\n',
        'nan-threshold-config.yaml'
      ),
    ['nan-threshold-config.yaml.orchestrator.issue_master_context_threshold', 'positive integer']
  );
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\norchestrator:\n  issue_master_context_threshold: .inf\n',
        'infinity-threshold-config.yaml'
      ),
    ['infinity-threshold-config.yaml.orchestrator.issue_master_context_threshold', 'positive integer']
  );
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\norchestrator:\n  issue_master_context_threshold: -.inf\n',
        'negative-infinity-threshold-config.yaml'
      ),
    ['negative-infinity-threshold-config.yaml.orchestrator.issue_master_context_threshold', 'positive integer']
  );
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\norchestrator:\n  enabled: true\n  issue_master_context_threshold: 150000\n  checkpoint_context_threshold:\n    claude: 120000\n',
        'missing-enabled-merge-gate-checkpoint-config.yaml'
      ),
    ['missing-enabled-merge-gate-checkpoint-config.yaml.orchestrator.gates.merge', 'add merge: operator-release']
  );
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\norchestrator:\n  enabled: true\n  gates:\n    planning_synth: operator\n  issue_master_context_threshold: 150000\n  checkpoint_context_threshold:\n    claude: 120000\n',
        'missing-merge-key-checkpoint-config.yaml'
      ),
    ['missing-merge-key-checkpoint-config.yaml.orchestrator.gates.merge', 'add merge: operator-release']
  );
}

function runCheckpointThresholdShapeSelfTests(): void {
  assertThrows(
    () =>
      parseIssuesConfig(
        'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\norchestrator:\n  enabled: true\n  gates:\n    merge: immediate\n  checkpoint_context_threshold:\n    claude: 120000\n',
        'bad-gate-enum-checkpoint-config.yaml'
      ),
    'bad-gate-enum-checkpoint-config.yaml.orchestrator.gates.merge'
  );
}

function runCheckpointThresholdRangeSelfTests(): void {
  assertThrows(
    () =>
      parseIssuesConfig(
        'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\norchestrator:\n  rebuttal_rounds: 3\n  issue_master_context_threshold: 150000\n  checkpoint_context_threshold:\n    claude: 120000\n',
        'bad-rebuttal-enum-checkpoint-config.yaml'
      ),
    'bad-rebuttal-enum-checkpoint-config.yaml.orchestrator.rebuttal_rounds'
  );
  assertThrows(
    () =>
      parseIssuesConfig(
        'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\norchestrator:\n  enabled: false\n  issue_master_context_threshold: 150000\n',
        'missing-checkpoint-threshold-config.yaml'
      ),
    'missing-checkpoint-threshold-config.yaml.orchestrator.checkpoint_context_threshold'
  );
  assertThrows(
    () =>
      parseIssuesConfig(
        'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\norchestrator:\n  issue_master_context_threshold: 150000\n  checkpoint_context_threshold: {}\n',
        'empty-threshold-config.yaml'
      ),
    'empty-threshold-config.yaml.orchestrator.checkpoint_context_threshold.claude'
  );
  assertThrows(
    () =>
      parseIssuesConfig(
        'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\norchestrator:\n  issue_master_context_threshold: 150000\n  checkpoint_context_threshold:\n    pi: 0.15\n',
        'missing-claude-threshold-config.yaml'
      ),
    'missing-claude-threshold-config.yaml.orchestrator.checkpoint_context_threshold.pi'
  );
  assertThrows(
    () =>
      parseIssuesConfig(
        'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\norchestrator:\n  issue_master_context_threshold: 150000\n  checkpoint_context_threshold:\n    pi: 0.15\n',
        'bad-threshold-runtime-config.yaml'
      ),
    'bad-threshold-runtime-config.yaml.orchestrator.checkpoint_context_threshold.pi'
  );
  assertThrows(
    () =>
      parseIssuesConfig(
        'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\norchestrator:\n  issue_master_context_threshold: 150000\n  checkpoint_context_threshold:\n    claude: 120000\n    pi: 0.15\n',
        'extra-threshold-runtime-config.yaml'
      ),
    'extra-threshold-runtime-config.yaml.orchestrator.checkpoint_context_threshold.pi'
  );
}

function runCheckpointThresholdScalarSelfTests(): void {
  assertThrows(
    () =>
      parseIssuesConfig(
        'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\norchestrator:\n  issue_master_context_threshold: 150000\n  checkpoint_context_threshold:\n    claude: -0.1\n',
        'negative-checkpoint-threshold-config.yaml'
      ),
    'negative-checkpoint-threshold-config.yaml.orchestrator.checkpoint_context_threshold.claude'
  );
  assertThrows(
    () =>
      parseIssuesConfig(
        'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\norchestrator:\n  issue_master_context_threshold: 150000\n  checkpoint_context_threshold:\n    claude: 0\n',
        'zero-checkpoint-threshold-config.yaml'
      ),
    'zero-checkpoint-threshold-config.yaml.orchestrator.checkpoint_context_threshold.claude'
  );
  assertThrows(
    () =>
      parseIssuesConfig(
        'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\norchestrator:\n  issue_master_context_threshold: 150000\n  checkpoint_context_threshold:\n    claude: 0.15\n',
        'fraction-checkpoint-threshold-config.yaml'
      ),
    'fraction-checkpoint-threshold-config.yaml.orchestrator.checkpoint_context_threshold.claude'
  );
  assertThrows(
    () =>
      parseIssuesConfig(
        'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\norchestrator:\n  issue_master_context_threshold: 150000\n  checkpoint_context_threshold:\n    claude: .nan\n',
        'nan-checkpoint-threshold-config.yaml'
      ),
    'nan-checkpoint-threshold-config.yaml.orchestrator.checkpoint_context_threshold.claude'
  );
  assertThrows(
    () =>
      parseIssuesConfig(
        'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\norchestrator:\n  issue_master_context_threshold: 150000\n  checkpoint_context_threshold:\n    claude: .inf\n',
        'infinite-checkpoint-threshold-config.yaml'
      ),
    'infinite-checkpoint-threshold-config.yaml.orchestrator.checkpoint_context_threshold.claude'
  );
  assertThrows(
    () =>
      parseIssuesConfig(
        'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\norchestrator:\n  issue_master_context_threshold: 150000\n  checkpoint_context_threshold: 0.15\n',
        'scalar-threshold-config.yaml'
      ),
    'scalar-threshold-config.yaml.orchestrator.checkpoint_context_threshold'
  );
  assert(
    parseWorktreePorcelain(process.cwd()).length >= 1,
    'expected porcelain parser to return at least one worktree for current checkout'
  );
}
