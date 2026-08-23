#!/usr/bin/env bun

import { parseIssuesConfig } from '../config-state-codec';
import { assert, parseWorktreePorcelain } from '../repository-discovery';
import { assertThrows } from './fixture-repository';

export function runCheckpointThresholdConfigSelfTests(): void {
  runCheckpointThresholdShapeSelfTests();
  runCheckpointThresholdRangeSelfTests();
  runCheckpointThresholdScalarSelfTests();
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
