#!/usr/bin/env bun

import type { RuntimeKind } from '../pair-orchestrator/driver-model';

export const FIXER_PROTOCOL = 'fixer/v1';

export type FixerPaneMode = 'orchestrator' | 'worker' | 'issue-master-observer';

export type FixerTurnEndPolicy = 'idle-plus-revision' | 'settle-plus-busy-scan';

export type FixerCompactCommands = Readonly<Record<RuntimeKind, string>>;

export interface FixerGrammarEntry {
  clear_command: string;
}

export type FixerGrammar = Readonly<Record<string, FixerGrammarEntry>>;

export function resolveClearCommand(grammar: FixerGrammar, runtime: string): string {
  const entry = grammar[runtime];
  if (entry === undefined) throw new Error(`Unknown runtime ${runtime}: missing orchestrator.grammar.${runtime}`);
  return entry.clear_command;
}

export interface FixerPaneRow {
  label: string;
  paneId: string;
  runtime: RuntimeKind;
  mode: FixerPaneMode;
  turnEnd: FixerTurnEndPolicy;
  compactAtInputTokens?: number;
}

export interface FixerConfig {
  protocol: typeof FIXER_PROTOCOL;
  workspaceId: string;
  // null runs the watchdog headless: turn-end notices are dropped instead of delivered to a pane.
  notificationPane: string | null;
  handoffPath: string;
  stallAgeMs: number;
  stallRepeatMs: number;
  orchestratorRestartAtInputTokens: number;
  compactCommands: FixerCompactCommands;
  panes: readonly FixerPaneRow[];
}
