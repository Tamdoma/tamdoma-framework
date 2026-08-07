#!/usr/bin/env bun

import type { IssuesConfig } from '../lifecycle-model';

export interface CliContext {
  execRoot: string;
  log: (message: string) => void;
}

export interface CliOutcome {
  handled: boolean;
  exitCode: number;
}

export interface TransitionCliContext {
  context: CliContext;
  controlRoot: string;
  controlConfig: IssuesConfig;
}

export const STATUS_READ_USAGE =
  'Usage: lifecycle.ts status-read <slug> OR lifecycle.ts status-read issue <slug> OR lifecycle.ts status-read series <series> <leaf>';

export const STATUS_MIGRATE_USAGE =
  'Usage: lifecycle.ts status-migrate <slug> OR lifecycle.ts status-migrate issue <slug> OR lifecycle.ts status-migrate series <series> <leaf>';

export const STATUS_RECONCILE_MERGE_USAGE =
  'Usage: lifecycle.ts reconcile-merge <slug> OR lifecycle.ts reconcile-merge issue <slug> OR lifecycle.ts reconcile-merge series <series> <leaf>';

export const STATUS_WRITE_USAGE =
  'Usage: lifecycle.ts status-write <slug> <next-step> OR lifecycle.ts status-write issue <slug> <next-step> OR lifecycle.ts status-write series <series> <leaf> <next-step>';

export const STATUS_VERDICT_USAGE =
  'Usage: lifecycle.ts status-verdict <slug> <a|b> <merge-ready|not-yet-merge-ready> OR lifecycle.ts status-verdict issue <slug> <a|b> <merge-ready|not-yet-merge-ready> OR lifecycle.ts status-verdict series <series> <leaf> <a|b> <merge-ready|not-yet-merge-ready>';

export const ARTIFACT_USAGE =
  'Usage: lifecycle.ts <record-artifact|retire-artifact> issue <slug> <artifact-json> OR lifecycle.ts <record-artifact|retire-artifact> series <series> <leaf> <artifact-json>';
