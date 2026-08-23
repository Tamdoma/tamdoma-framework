#!/usr/bin/env bun

import { parseIssuesConfig } from '../config-state-codec';
import { assertThrowsContaining } from './fixture-repository';
import { assert } from '../repository-discovery';

const GATE_CONFIG_TAIL =
  '\n  issue_master_context_threshold: 150000\n  checkpoint_context_threshold:\n    claude: 120000\n';

const PLANNING_SYNTH_CONFIG_HEAD =
  'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\norchestrator:\n  enabled: false\n  gates:\n    planning_synth: ';

// W3 opened `planning_synth` to `auto`, which is also what an absent key means: the judge's ruling is
// audited after, never approved before, and `operator` is the per-issue opt-back-in. Fail-closed like
// every other gate — a third value is a parse error, not a silently ignored map entry.
export function runPlanningSynthGateConfigSelfTests(): void {
  for (const value of ['operator', 'auto'] as const) {
    const parsed = parseIssuesConfig(
      `${PLANNING_SYNTH_CONFIG_HEAD}${value}${GATE_CONFIG_TAIL}`,
      'planning-synth-config.yaml'
    );
    assert(
      parsed.orchestrator?.gates?.planning_synth === value,
      `expected orchestrator.gates.planning_synth to round-trip ${value}`
    );
  }
  assertThrowsContaining(
    () => parseIssuesConfig(`${PLANNING_SYNTH_CONFIG_HEAD}sometimes${GATE_CONFIG_TAIL}`, 'bad-planning-synth.yaml'),
    ['orchestrator.gates.planning_synth to be one of operator, auto']
  );
}

const REBUTTAL_GATE_CONFIG_HEAD =
  'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\norchestrator:\n  enabled: false\n  gates:\n    implementation_rebuttal: ';

// W7's rebuttal gate is fail-closed like every other config key: the two values round-trip and
// anything else is a parse error rather than a silently ignored map entry.
export function runImplementationRebuttalGateConfigSelfTests(): void {
  for (const value of ['always', 'auto'] as const) {
    const parsed = parseIssuesConfig(
      `${REBUTTAL_GATE_CONFIG_HEAD}${value}\n  issue_master_context_threshold: 150000\n  checkpoint_context_threshold:\n    claude: 120000\n`,
      'rebuttal-gate-config.yaml'
    );
    assert(
      parsed.orchestrator?.gates?.implementation_rebuttal === value,
      `expected orchestrator.gates.implementation_rebuttal to round-trip ${value}`
    );
  }
  assert(
    parseIssuesConfig(
      'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\n',
      'no-orchestrator-config.yaml'
    ).orchestrator?.gates?.implementation_rebuttal === undefined,
    'expected an absent gate to stay absent rather than defaulting inside the parser'
  );
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        `${REBUTTAL_GATE_CONFIG_HEAD}sometimes\n  issue_master_context_threshold: 150000\n  checkpoint_context_threshold:\n    claude: 120000\n`,
        'bad-gate-config.yaml'
      ),
    ['orchestrator.gates.implementation_rebuttal to be one of always, auto']
  );
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\norchestrator:\n  enabled: true\n  gates:\n    merge: operator-release\n    implementation_rebuttal: always\n  issue_master_context_threshold: 150000\n  checkpoint_context_threshold:\n    claude: 120000\n',
        'missing-seed-import-config.yaml'
      ),
    ['missing-seed-import-config.yaml.orchestrator.prompts.seed_import']
  );
}
