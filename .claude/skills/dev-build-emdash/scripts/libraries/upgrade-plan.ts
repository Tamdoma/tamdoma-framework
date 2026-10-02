/**
 * upgrade-plan.ts -- pure plan + record-shape library for the `upgrade` route.
 *
 * No IO, no env, no fetch, no git: unit tests import this module directly and
 * run-upgrade.ts injects the IO. freezePlan() is the single source for the
 * freeze path values passed to L5's pathFreezePlan, so openGate, proveGate and
 * scripts/freeze-check.spec.ts all prove the same paths. The upgrade record
 * type covers the design's field list; data/upgrade-record.schema.json is the
 * on-disk contract.
 */

import type { ProjectDeployConfig } from "../../../dev-cf-workers-deploy/scripts/libraries/contracts";

export const UPGRADE_HALT_CODES = [
  "UPGRADE_SCHEDULED_DUE",
  "UPGRADE_BUMP_VERSION_MISMATCH",
  "UPGRADE_BUMP_VERSION_RANGE",
  "UPGRADE_BUMP_NO_CHANGE",
  "UPGRADE_DECISION_NOT_AWAITED",
  "UPGRADE_DECISION_TIMEOUT",
  "UPGRADE_CANARY_MISSING",
  "UPGRADE_DRILL_COMMIT_MISMATCH",
] as const;

export type UpgradeHaltCode = (typeof UPGRADE_HALT_CODES)[number];

/** DeployHalt-shaped error: callers and tests assert on `code`. */
export class UpgradeHalt extends Error {
  readonly code: UpgradeHaltCode;
  readonly phase: string;
  readonly context: Record<string, string | number | boolean | null>;

  constructor(
    code: UpgradeHaltCode,
    message: string,
    phase: string,
    context: Record<string, string | number | boolean | null> = {},
  ) {
    super(`${code}: ${message}`);
    this.name = "UpgradeHalt";
    this.code = code;
    this.phase = phase;
    this.context = context;
  }
}

export const halt: (
  code: UpgradeHaltCode,
  message: string,
  phase: string,
  context?: Record<string, string | number | boolean | null>,
) => never = (
  code: UpgradeHaltCode,
  message: string,
  phase: string,
  context: Record<string, string | number | boolean | null> = {},
): never => {
  throw new UpgradeHalt(code, message, phase, context);
};

const PHASE = "upgrade";

export const FREEZE_ALLOW_PATHS = ["/_emdash/admin", "/_emdash/api"] as const;
export const FREEZE_BYPASS_PATHS = ["/_emdash/api/media/file"] as const;

export type FreezePlan = { host: string; allowPaths: string[]; bypassPaths: string[] };

/**
 * The freeze gates the admin path and the write API on the one canonical
 * host. /_emdash/api/media/file stays public through the more specific
 * bypass app; /_emdash/media/asset is deliberately outside both lists.
 */
export const freezePlan = (config: ProjectDeployConfig): FreezePlan => ({
  host: config.worker.canonical_host,
  allowPaths: [...FREEZE_ALLOW_PATHS],
  bypassPaths: [...FREEZE_BYPASS_PATHS],
});

export type ScheduledItem = {
  status: string;
  scheduledAt: string | null;
} & Record<string, unknown>;

/**
 * Items due in [now, now + windowMinutes] or already past. Judged by
 * status/scheduledAt, never published_at: the caller fetches the scheduled
 * and published collections, so an item counts whenever it carries a valid
 * scheduledAt no later than the window end.
 */
export const dueScheduled = (items: ScheduledItem[], now: Date, windowMinutes: number): ScheduledItem[] => {
  const windowEnd = now.getTime() + windowMinutes * 60_000;
  return items.filter((item) => {
    if (typeof item.scheduledAt !== "string") return false;
    const at = Date.parse(item.scheduledAt);
    return !Number.isNaN(at) && at <= windowEnd;
  });
};

export type UpgradePackageJson = {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
};

export const EMDASH_PACKAGES = ["emdash", "@emdash-cms/cloudflare"] as const;

const EXACT_VERSION = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;

/**
 * A specifier that resolves to more than one version: ^ and ~ prefixes,
 * comparators, wildcards or x segments, partial versions, and the multi-spec
 * forms (whitespace, hyphen ranges, || unions).
 */
const isRangeSpecifier = (target: string): boolean => {
  if (/\s/.test(target) || target.includes("||")) return true;
  if (/^[~^<>=]/.test(target)) return true;
  if (target.includes("*")) return true;
  if (/(?:^|\.)x(?:\.|$)/i.test(target)) return true;
  if (/^\d+(?:\.\d+)?$/.test(target)) return true;
  return false;
};

/**
 * Refuses a bump that could give emdash and @emdash-cms/cloudflare different
 * versions: a range target resolves independently per package, and any other
 * non-exact target (a dist-tag, a URL) resolves to whatever the registry
 * says. Only an exact x.y.z makes the pair provably equal; both packages must
 * already be pinned so the bump edits them in place.
 */
export const assertExactPair = (pkg: UpgradePackageJson, target: string): void => {
  const trimmed = target.trim();
  if (!EXACT_VERSION.test(trimmed)) {
    if (isRangeSpecifier(trimmed)) {
      halt("UPGRADE_BUMP_VERSION_RANGE", `upgrade target must be one exact semver, got range specifier ${JSON.stringify(target)}`, PHASE, {
        target,
      });
    }
    halt("UPGRADE_BUMP_VERSION_MISMATCH", `upgrade target must be one exact semver, got ${JSON.stringify(target)}`, PHASE, { target });
  }
  const pins: string[] = [];
  for (const name of EMDASH_PACKAGES) {
    const pin = pkg.dependencies?.[name] ?? pkg.devDependencies?.[name];
    if (typeof pin !== "string" || !EXACT_VERSION.test(pin)) {
      halt("UPGRADE_BUMP_VERSION_MISMATCH", `package.json has no exact ${name} pin to bump`, PHASE, { package: name });
    }
    pins.push(pin);
  }
  if (pins[0] !== pins[1]) {
    halt("UPGRADE_BUMP_VERSION_MISMATCH", "emdash and @emdash-cms/cloudflare pins already differ; refuse to bump", PHASE, {
      emdash: pins[0] as string,
      cloudflare: pins[1] as string,
    });
  }
};

export type UpgradeAwaitingStep = "bump" | "push";
export type UpgradeDecision = "go" | "no-go";
export type UpgradeStepDecision = { decision: UpgradeDecision; decided_at: string };

/**
 * The upgrade record (.spec/workspaces/<ws>/infrastructure/upgrade-<v>-<ts>.json).
 * Step payloads the design leaves to the runner (freeze, prove, scheduled,
 * recovery, push, results, rollback, time_travel) stay unknown here; the JSON
 * schema validates their shape on disk.
 */
export type UpgradeRecord = {
  record_version: string;
  target_version: string;
  worker: string;
  window_minutes: number;
  canary: boolean;
  started_at: string;
  status: string;
  closed: boolean;
  closed_at?: string;
  awaiting: UpgradeAwaitingStep | null;
  decisions: Partial<Record<UpgradeAwaitingStep, UpgradeStepDecision>>;

  freeze?: unknown;
  prove?: unknown;
  scheduled?: unknown;
  recovery?: unknown;
  pre_bump_head?: string;
  bump?: "none" | "committed";
  bump_commit?: string;
  push?: unknown;
  results?: unknown;
  rollback?: unknown;
  db_restore?: "not_run" | { undo_bookmark: string; recorded_at: string };
  time_travel?: unknown;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const isWaiting = (record: UpgradeRecord, step: UpgradeAwaitingStep): boolean => record.awaiting === step;

export const assertAwaiting = (record: UpgradeRecord, step: UpgradeAwaitingStep): void => {
  if (record.awaiting !== step) {
    halt("UPGRADE_DECISION_NOT_AWAITED", `upgrade record is not awaiting a ${step} decision`, PHASE, {
      step,
      awaiting: record.awaiting,
    });
  }
};

/** Returns a new record with the decision recorded and the wait cleared. */
export const applyDecision = (
  record: UpgradeRecord,
  step: UpgradeAwaitingStep,
  decision: UpgradeDecision,
  at: string | Date,
): UpgradeRecord => {
  assertAwaiting(record, step);
  return {
    ...record,
    awaiting: null,
    decisions: {
      ...record.decisions,
      [step]: { decision, decided_at: at instanceof Date ? at.toISOString() : at },
    },
  };
};

/** A non-canary run needs a canary record showing success for the target. */
export const assertCanaryRecord = (record: unknown): asserts record is UpgradeRecord => {
  if (!isRecord(record) || (record["status"] !== "ok" && record["status"] !== "success")) {
    halt("UPGRADE_CANARY_MISSING", "no successful canary upgrade record in the backup bucket", PHASE);
  }
};
