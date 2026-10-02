import type { Alert, CheckResult, CheckStatus, HealthRecord } from "./contracts";

export const HEALTH_MAX_AGE_MINUTES = 120;
export const BACKUP_MAX_AGE_MINUTES = 1560;
export const D1_WARN_RATIO = 0.8;
export const D1_LIMIT_BYTES = 10 * 1024 ** 3;
export const OVERDUE_GRACE_MINUTES = 5;

export type TransitionContext = { alertInbox: string; runId: string; now: string };

type Change = "fail" | "recovered";

const changeFor = (previous: CheckStatus | undefined, current: CheckStatus): Change | null => {
  if (current === "fail" && previous !== "fail") return "fail";
  if (current === "pass" && previous === "fail") return "recovered";
  return null;
};

const describe = (check: CheckResult): string => `observed: ${check.observed} (raw_status: ${check.raw_status})`;

const alertFor = (worker: string, check: CheckResult, change: Change, ctx: TransitionContext): Alert => ({
  _schema_version: "1.0.0",
  id: `${ctx.runId}-${worker}-${check.id}-${change}`,
  created_at: ctx.now,
  source: "health",
  worker,
  alert_inbox: ctx.alertInbox,
  subject: change === "fail" ? `Health fail: ${check.id} on ${worker}` : `Health recovered: ${check.id} on ${worker}`,
  body:
    change === "fail"
      ? `Health check "${check.id}" on ${worker} is failing: ${describe(check)}`
      : `Health check "${check.id}" on ${worker} recovered: ${describe(check)}`,
});

export const transitions = (previous: HealthRecord | null, current: HealthRecord, ctx: TransitionContext): Alert[] => {
  const previousById = new Map((previous?.checks ?? []).map((check) => [check.id, check.status]));
  return current.checks
    .map((check) => ({ check, change: changeFor(previousById.get(check.id), check.status) }))
    .filter((entry): entry is { check: CheckResult; change: Change } => entry.change !== null)
    .map(({ check, change }) => alertFor(current.worker, check, change, ctx));
};
