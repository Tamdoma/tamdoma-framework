#!/usr/bin/env bun

import { parseIssuesConfig } from '../config-state-codec';
import { ORCHESTRATOR_CONTEXT_POLICIES } from '../lifecycle-model';
import { assert } from '../repository-discovery';
import { assertThrows, assertThrowsContaining, fixtureConfigYaml } from './fixture-repository';
import { runCheckpointThresholdConfigSelfTests } from './config-checkpoint-self-test';
import {
  runImplementationRebuttalGateConfigSelfTests,
  runPlanningSynthGateConfigSelfTests
} from './config-gate-self-test';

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
  runRetiredCheckConfigSelfTests();
  runRetiredSlotModelConfigSelfTests();
  runBoardPushConfigSelfTests();
  runContextPolicyConfigSelfTests();
  runDrillConfigSelfTests();
}

function runDrillConfigSelfTests(): void {
  const fixture = requiredOrchestrator(parseIssuesConfig(fixtureConfigYaml, 'fixture-config.yaml')).drill;
  assert(fixture?.enabled === false && fixture.window === 20 && fixture.floor === 0.8, 'drill config round-trip');
  const configured = requiredOrchestrator(
    parseIssuesConfig(
      `${ESCALATION_CONFIG_PREFIX}  drill:\n    enabled: true\n    window: 30\n    floor: 0.9\n`,
      'drill-config.yaml'
    )
  ).drill;
  assert(
    configured?.enabled === true && configured.window === 30 && configured.floor === 0.9,
    'configured drill values round-trip'
  );
  assert(
    requiredOrchestrator(parseIssuesConfig(ESCALATION_CONFIG_PREFIX, 'absent-drill.yaml')).drill === undefined,
    'absent drill config'
  );
  assertThrowsContaining(
    () => parseIssuesConfig(`${ESCALATION_CONFIG_PREFIX}  drill:\n    window: 0\n`, 'zero-drill-window.yaml'),
    ['orchestrator.drill.window']
  );
  assertThrowsContaining(
    () => parseIssuesConfig(`${ESCALATION_CONFIG_PREFIX}  drill:\n    floor: 2\n`, 'high-drill-floor.yaml'),
    ['orchestrator.drill.floor']
  );
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        `${ESCALATION_CONFIG_PREFIX}  drill:\n    enabled: false\n    unexpected: 1\n`,
        'unexpected-drill-key.yaml'
      ),
    ['orchestrator.drill.unexpected']
  );
}

function runBoardPushConfigSelfTests(): void {
  const fixture = requiredOrchestrator(parseIssuesConfig(fixtureConfigYaml, 'fixture-config.yaml'));
  assert(fixture.board_push?.threshold === 6 && fixture.board_push.queue_weight === 1, 'board push round-trip');
  const absent = requiredOrchestrator(parseIssuesConfig(ESCALATION_CONFIG_PREFIX, 'absent-board-push.yaml'));
  assert(absent.board_push === undefined, 'board push absence');
  const invalid = `${ESCALATION_CONFIG_PREFIX}  board_push:\n    threshold: 0\n`;
  assertThrowsContaining(
    () => parseIssuesConfig(invalid, 'zero-board-push-threshold.yaml'),
    ['orchestrator.board_push.threshold']
  );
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

// U2 retired the overlap gate, so `orchestrator.check` is no longer a configuration surface at all.
// Fail-closed exact-key validation means the retired block must be rejected rather than tolerated: a
// repository still carrying it gets a parse error naming the key, not a silently ignored setting.
function runRetiredCheckConfigSelfTests(): void {
  assertThrowsContaining(
    () => parseIssuesConfig(`${ESCALATION_CONFIG_PREFIX}  check:\n    overlap_floor: 0.25\n`, 'retired-check.yaml'),
    ['orchestrator.check']
  );
  assertThrowsContaining(
    () => parseIssuesConfig(`${ESCALATION_CONFIG_PREFIX}  check: {}\n`, 'empty-check.yaml'),
    ['orchestrator.check']
  );
}

// A slot's model moved to `model_roles`, which is the one table that names a model. A repository
// still declaring `slots.<slot>.model` is describing staffing nothing reads, so the key is rejected
// by name rather than ignored — the whole point of the move is that there is one source.
function runRetiredSlotModelConfigSelfTests(): void {
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        `${ESCALATION_CONFIG_PREFIX}  slots:\n    a:\n      runtime: claude\n      model: "some-model"\n    b:\n      runtime: pi\n`,
        'retired-slot-model.yaml'
      ),
    ['orchestrator.slots.a.model']
  );
}

function runFullConfigRoundTripSelfTest(): void {
  const config = parseIssuesConfig(fixtureConfigYaml, 'fixture-config.yaml');
  const orchestrator = requiredOrchestrator(config);
  assertFullConfigBasics(config);
  assertFullOrchestrator(orchestrator);
  assert(config.branch_prefix === 'worktree-', 'expected config round-trip');
}

function assertFullConfigBasics(config: ReturnType<typeof parseIssuesConfig>): void {
  if (config.grounding === 'none') throw new Error('Expected grounding fixture config');
  if (config.broadcast === undefined) throw new Error('Expected broadcast fixture config');
  assert(config.grounding.index === '.claude/docs/reference-index.md', 'expected grounding config round-trip');
  assert(
    config.grounding.surfaces?.join('|') === 'issues/.scripts/lifecycle.ts|issues/config.yaml',
    'expected grounding surfaces round-trip'
  );
  assert(
    config.broadcast.discord.webhook_env.join('|') === 'DISCORD_WEBHOOK_URL',
    'expected broadcast webhook env round-trip'
  );
}

// Each runtime carries its in-session switch syntax and its launch-flag spelling, and the two do not
// follow from each other: one runtime spells reasoning effort `--effort` on the command line, another
// `--thinking`.
function assertRuntimeGrammar(
  grammar: NonNullable<ReturnType<typeof parseIssuesConfig>['orchestrator']>['grammar']
): void {
  assert(
    [grammar?.claude.invocation === '/{skill}', grammar?.pi.clear_command === '/clear'].every(Boolean),
    'expected runtime grammar to parse'
  );
  assert(
    [
      grammar?.claude.model_flag === '--model',
      grammar?.claude.effort_flag === '--effort',
      grammar?.pi.effort_flag === '--thinking'
    ].every(Boolean),
    'expected per-runtime launch flags to parse'
  );
}

function assertFullOrchestrator(orchestrator: NonNullable<ReturnType<typeof parseIssuesConfig>['orchestrator']>): void {
  assert(
    [orchestrator.enabled === true, orchestrator.rebuttal_rounds === 'auto'].every(Boolean),
    'expected orchestrator scalar config round-trip'
  );
  assert(
    orchestrator.drill?.enabled === false && orchestrator.drill.window === 20 && orchestrator.drill.floor === 0.8,
    'expected orchestrator drill config to parse'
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
  assertRuntimeGrammar(orchestrator.grammar);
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
}

function assertSlotComposition(
  slots: NonNullable<ReturnType<typeof parseIssuesConfig>['orchestrator']>['slots']
): void {
  if (slots === undefined) throw new Error('Expected orchestrator slots fixture config');
  assert(
    [slots.a.runtime === 'claude', slots.b.runtime === 'pi'].every(Boolean),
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
  const alternateOrchestratorRaw =
    'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\norchestrator:\n  enabled: true\n  rebuttal_rounds: 2\n  gates:\n    implementation_synth: operator\n    merge: auto-drain\n  prompts:\n    seed_import: "{skill} {target_path} slot {slot}"\n  issue_master_context_threshold: 150000\n  checkpoint_context_threshold:\n    claude: 120000\n';
  const alternateOrchestratorConfig = parseIssuesConfig(alternateOrchestratorRaw, 'alternate-orchestrator-config.yaml');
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
  runPlanningSynthGateConfigSelfTests();
  runConfigKeyValidationSelfTests();
  runContextThresholdTypeSelfTests();
  runContextThresholdRangeSelfTests();
  runEnabledCheckpointGateSelfTests();
  runCheckpointThresholdConfigSelfTests();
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
