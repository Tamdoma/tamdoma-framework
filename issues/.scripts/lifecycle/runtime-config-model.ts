#!/usr/bin/env bun

export const MODEL_EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'] as const;

export type ModelEffort = (typeof MODEL_EFFORTS)[number];

export interface IssuesRepo {
  path: string;
  remote: string;
  default_branch: string;
  worktree_root: string;
  env_source: string;
  tab: string;
}

export type IssuesRuntime = 'claude' | 'pi' | 'codex';

export interface IssuesPaneBinding {
  agent_kind: IssuesRuntime;
  create: {
    tab: 'repo';
  };
}

export interface IssuesRoleSeat {
  runtime: IssuesRuntime;
  model: string;
  effort: ModelEffort;
  pane: IssuesPaneBinding;
  compaction?: number | 'default';
}

export interface IssuesRoles {
  arbiter?: IssuesRoleSeat[];
  synthesizer: IssuesRoleSeat[];
  consultant: IssuesRoleSeat[];
  implementer: IssuesRoleSeat[];
  judge: IssuesRoleSeat[];
  verifier: IssuesRoleSeat[];
  docs_lens: IssuesRoleSeat[];
}

export interface IssuesRuntimeLaunch {
  agent_kind: IssuesRuntime;
  command: string;
  args: string[];
  config_home_env: string;
  env?: Record<string, string>;
}

export interface IssuesRuntimeGrammar {
  invocation: string;
  clear_command: string;
  model_command: string;
  effort_command: string;
  model_flag: string;
  effort_flag: string;
  launch: IssuesRuntimeLaunch;
}

export interface IssuesReconciler {
  tick_interval_seconds: number;
  step_timeout_minutes: number;
  median_machine_time_hours: number;
  examine_machine_time_hours: number;
  median_cost_usd: number;
  queue_start_hours: number;
  judge_round_cap?: number;
  herdr_version: string;
  questions_path: string;
}
