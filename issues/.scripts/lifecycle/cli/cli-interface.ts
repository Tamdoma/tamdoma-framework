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
  'Usage: lifecycle.ts reconcile-merge <slug> [--candidate <full-commit>] OR lifecycle.ts reconcile-merge issue <slug> [--candidate <full-commit>] OR lifecycle.ts reconcile-merge series <series> <leaf> [--candidate <full-commit>]';

export const STATUS_WRITE_USAGE =
  'Usage: lifecycle.ts status-write <slug> <next-step> OR lifecycle.ts status-write issue <slug> <next-step> OR lifecycle.ts status-write series <series> <leaf> <next-step>';

export const MERGE_HOLD_USAGE =
  'Usage: lifecycle.ts merge-hold <slug> <yes|no> --message <reason> OR lifecycle.ts merge-hold issue <slug> <yes|no> --message <reason> OR lifecycle.ts merge-hold series <series> <leaf> <yes|no> --message <reason>';

export const STATUS_VERDICT_USAGE =
  'Usage: lifecycle.ts status-verdict <slug> <a|b> <merge-ready|not-yet-merge-ready> OR lifecycle.ts status-verdict issue <slug> <a|b> <merge-ready|not-yet-merge-ready> OR lifecycle.ts status-verdict series <series> <leaf> <a|b> <merge-ready|not-yet-merge-ready>';

export const PAUSE_FLAG_PATH_USAGE = 'Usage: lifecycle.ts pause-flag-path <plugin-config-directory>';

export const TOKEN_REPORT_USAGE =
  'Usage: lifecycle.ts token-report --all OR lifecycle.ts token-report <slug> OR lifecycle.ts token-report issue <slug> OR lifecycle.ts token-report series <series> <leaf>';

export const BUDGET_CHECK_USAGE =
  'Usage: lifecycle.ts budget-check <slug> OR lifecycle.ts budget-check issue <slug> OR lifecycle.ts budget-check series <series> <leaf>';

export const DEPENDENCY_SET_USAGE =
  'Usage: lifecycle.ts dependency-set issue <slug> <json>; the json is a non-empty array of kebab-case issue slugs, or [] to clear the declaration';

export const LEDGER_CHILD_ADD_USAGE =
  'Usage: lifecycle.ts ledger-child-add <slug> <json> OR lifecycle.ts ledger-child-add issue <slug> <json> OR lifecycle.ts ledger-child-add series <series> <leaf> <json>; the json carries step, packet (W7 packet child) or slot (bounded judgment child), tier, model, attempt, outcome, reason, cost_usd, task_bytes, spawned_at, settled_at; an escalated row before attempt 3 needs a reason starting with "infrastructure: ", and a budget-exhaustion row is retried with a reason starting with "budget: "';

export const LEDGER_DISPATCH_ADD_USAGE =
  'Usage: lifecycle.ts ledger-dispatch-add <slug> <json> OR lifecycle.ts ledger-dispatch-add issue <slug> <json> OR lifecycle.ts ledger-dispatch-add series <series> <leaf> <json>; the json carries step, slot, runtime, model, context_tokens, the optional component split, optional risk_response and cost_usd, dispatched_at, verified_at. Use it for a pass the driver could not dispatch, so no pass runs outside the ledger';

export const SEED_DEFERRED_USAGE =
  'Usage: lifecycle.ts seed-deferred <slug> <json> OR lifecycle.ts seed-deferred issue <slug> <json> OR lifecycle.ts seed-deferred series <series> <leaf> <json>; the json carries seed_slug, observed, expected, justification, optional where, reproduction, urgency. Files a post-bounce-cap non-blocking review finding as a portable seed in issues/open/, attributed to the source issue; requires a check-phase source with review_rounds at the cap';

export const TOKEN_ROLLUP_USAGE =
  'Usage: lifecycle.ts token-rollup <slug> OR lifecycle.ts token-rollup issue <slug> OR lifecycle.ts token-rollup series <series> <leaf>';

export const GROUNDING_MANIFEST_USAGE =
  'Usage: lifecycle.ts grounding-manifest record <issue <slug>|series <series> <leaf>> <planning|implementation> OR lifecycle.ts grounding-manifest clear <issue <slug>|series <series> <leaf>>';

export const DECISIONS_MERGE_USAGE =
  'Usage: lifecycle.ts decisions-merge <slug> OR lifecycle.ts decisions-merge issue <slug> OR lifecycle.ts decisions-merge series <series> <leaf>';

export const ARTIFACT_USAGE =
  'Usage: lifecycle.ts <record-artifact|retire-artifact> issue <slug> <artifact-json> OR lifecycle.ts <record-artifact|retire-artifact> series <series> <leaf> <artifact-json>';
