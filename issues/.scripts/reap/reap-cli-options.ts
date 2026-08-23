#!/usr/bin/env bun

import type { ArtifactTarget } from '../lifecycle';
import type { TargetReapRequest } from './reap-model';

export interface ReapCliOptions {
  execute: boolean;
  shellScript?: string;
  target?: ArtifactTarget;
}

export function requireWorkspaceId(env: NodeJS.ProcessEnv): string {
  const workspaceId = (env.HERDR_WORKSPACE_ID ?? '').trim();
  if (workspaceId.length === 0) throw new Error('reap requires HERDR_WORKSPACE_ID; launch it from inside a Herdr pane');
  return workspaceId;
}

export function requireTargetCallerIdentity(env: NodeJS.ProcessEnv): TargetReapRequest['caller'] {
  const workspaceId = requireWorkspaceId(env);
  const tabId = (env.HERDR_TAB_ID ?? '').trim();
  const paneId = (env.HERDR_PANE_ID ?? '').trim();
  if (tabId.length === 0 || paneId.length === 0)
    throw new Error('target reap requires HERDR_TAB_ID and HERDR_PANE_ID; launch it from inside a Herdr pane');
  return { workspaceId, tabId, paneId };
}

const REAP_USAGE =
  'Usage: reap.ts [--execute] [--shell-script <path>] | --target issue <slug> --execute | --target series <series> <leaf> --execute';

function optionIndexes(args: string[], option: string): number[] {
  return args.flatMap((argument, index) => (argument === option ? [index] : []));
}

function parseTarget(args: string[], index: number): { target: ArtifactTarget; width: number } {
  const kind = args[index + 1];
  const first = args[index + 2];
  const second = args[index + 3];
  if (kind === 'issue' && first !== undefined && !first.startsWith('--'))
    return { target: { target: 'issue', slug: first }, width: 3 };
  if (
    kind === 'series' &&
    first !== undefined &&
    second !== undefined &&
    !first.startsWith('--') &&
    !second.startsWith('--')
  )
    return { target: { target: 'series', series: first, leaf: second }, width: 4 };
  throw new Error(REAP_USAGE);
}

function parseShellScript(args: string[], indexes: number[]): string | undefined {
  if (indexes.length === 0) return undefined;
  const value = args[indexes[0] + 1];
  if (indexes.length !== 1 || value === undefined || value.startsWith('--')) throw new Error(REAP_USAGE);
  return value;
}

function assertSingleOptions(executeIndexes: number[], targetIndexes: number[]): void {
  if (executeIndexes.length > 1 || targetIndexes.length > 1) throw new Error(REAP_USAGE);
}

function parsedTarget(args: string[], indexes: number[]): { target: ArtifactTarget; width: number } | undefined {
  const index = indexes[0];
  return index === undefined ? undefined : parseTarget(args, index);
}

function assertTargetMode(target: ArtifactTarget | undefined, execute: boolean, shellScript: string | undefined): void {
  if (target !== undefined && (!execute || shellScript !== undefined)) throw new Error(REAP_USAGE);
}

export function parseReapCliOptions(args: string[]): ReapCliOptions {
  const executeIndexes = optionIndexes(args, '--execute');
  const shellScript = parseShellScript(args, optionIndexes(args, '--shell-script'));
  const targetIndexes = optionIndexes(args, '--target');
  assertSingleOptions(executeIndexes, targetIndexes);
  const targetOption = parsedTarget(args, targetIndexes);
  const execute = executeIndexes.length === 1;
  const consumed = executeIndexes.length + Number(shellScript !== undefined) * 2 + (targetOption?.width ?? 0);
  if (consumed !== args.length) throw new Error(REAP_USAGE);
  const target = targetOption?.target;
  assertTargetMode(target, execute, shellScript);
  return {
    execute,
    ...(shellScript === undefined ? {} : { shellScript }),
    ...(target === undefined ? {} : { target })
  };
}
