export const HALT_CODES = [
  "INVALID_HANDOFF",
  "INVALID_CONFIG",
  "INVALID_DEPLOY_LOG",
  "EMPTY_HOSTING_POOL",
  "INVALID_HOSTING_LABEL",
  "STICKY_REQUIRES_LABEL",
  "MISSING_ENV",
  "WRANGLER_VERSION_MISMATCH",
  "WRANGLER_NOT_INSTALLED",
  "CF_ACCOUNT_FINGERPRINT_MISMATCH",
  "POOL_ACCOUNT_DRIFT",
  "STALE_BUILD_DETECTED",
  "MISSING_RECORDED_HASH",
  "DOMAIN_NOT_READY",
  "LEDGER_STATE_CONTRACT_VIOLATION",
  "LEDGER_ILLEGAL_TRANSITION",
  "WRANGLER_PROJECT_FAILED",
  "PROJECT_CREATE_FAILED",
  "WRANGLER_DEPLOY_FAILED",
  "CF_API_RATE_LIMIT_EXCEEDED",
  "CF_ACCOUNT_PROJECT_LIMIT_PROJECTED",
  "CF_ACCOUNT_QUOTA_EXHAUSTED",
  "CF_CUSTOM_DOMAIN_FAILED",
  "DEPLOYMENT_PROMOTION_FAILED",
  "LIVENESS_HTTP_ERROR",
  "LIVENESS_CHECK_FAILED",
  "LIVENESS_SETTLE_TIMEOUT",
  "LIVENESS_SKIPPED",
  "URL_SMOKE_FAILED",
  "URL_SMOKE_EMPTY",
  "DEPLOY_INDEX_CORRUPTED",
  "DEPLOY_RECONCILE_UNRELATED_VERSION",
  "DEPLOY_RECONCILE_DIST_CHANGED",
  "DEPLOY_RECONCILE_UNRESOLVED",
  "DEPLOY_PENDING_RECONCILIATION",
  "SNAPSHOT_SOURCE_CHANGED",
  "NETWORK_INCOMPLETE",
  "SHUTDOWN_UNKNOWN_MODE",
  "SHUTDOWN_BASELINE_MISMATCH",
] as const;

export type HaltCode = (typeof HALT_CODES)[number];

export class DeployHalt extends Error {
  readonly code: HaltCode;
  readonly phase: string;
  readonly context: Record<string, string | number | boolean | null>;

  constructor(code: HaltCode, message: string, phase: string, context: Record<string, string | number | boolean | null> = {}) {
    super(`${code}: ${message}`);
    this.name = "DeployHalt";
    this.code = code;
    this.phase = phase;
    this.context = context;
  }
}

// function declaration, not a const arrow: tsc only applies never-return
// reachability narrowing to function declarations, and shutdown-core relies on it.
export function halt(
  code: HaltCode,
  message: string,
  phase: string,
  context: Record<string, string | number | boolean | null> = {},
): never {
  throw new DeployHalt(code, message, phase, context);
}
