import type { CustomDomainReadiness } from "./contracts";

export const HALT_CODES = [
  "INVALID_HANDOFF",
  "INVALID_CONFIG",
  "MISSING_ENV",
  "WRANGLER_VERSION_MISMATCH",
  "WORKER_ESTABLISH_FAILED",
  "WRANGLER_DEPLOY_FAILED",
  "GITHUB_REPO_RESOLVE_FAILED",
  "GITHUB_REPO_CREATE_FAILED",
  "GITHUB_PUSH_FAILED",
  "SOURCE_COMMIT_FAILED",
  "REMOTE_COMMIT_MISMATCH",
  "GITHUB_APP_NOT_CONNECTED",
  "BUILDS_CONNECTION_FAILED",
  "BUILDS_TOKEN_MISSING",
  "BUILDS_TRIGGER_FAILED",
  "BUILD_POLL_FAILED",
  "CF_API_RATE_LIMIT_EXCEEDED",
  "CF_ACCOUNT_QUOTA_EXHAUSTED",
  "WORKERS_DEV_LIVENESS_FAILED",
  "REVIEW_WRAPPER_MISMATCH",
  "REVIEW_WIDGET_PROBE_FAILED",
  "REVIEW_CSP_REFUSED",
  "REVIEW_MODE_ACTIVE",
  "SITEMAP_HOST_MISMATCH",
  "SITEMAP_MISSING",
  "SITEMAP_EMPTY",
  "SITEMAP_MALFORMED",
  "SITEMAP_MULTIPLE_ARTIFACTS",
  "SITEMAP_HTTP_ERROR",
  "SITEMAP_FETCH_FAILED",
  "DNS_CUTOVER_BLOCKED",
  "CF_CUSTOM_DOMAIN_FAILED",
  "CANONICAL_REDIRECT_FAILED",
  "LIVENESS_HTTP_ERROR",
  "CONFIG_SYNC_SMOKE_REQUIRED",
  "CUSTOM_DOMAIN_AUTH_DNS_MISMATCH",
  "CUSTOM_DOMAIN_RESOLVER_STALE",
  "CUSTOM_DOMAIN_DNS_CONVERGENCE_PENDING",
  "CUSTOM_DOMAIN_EDGE_CERTIFICATE_UNREADY",
  "CUSTOM_DOMAIN_ROUTE_HTTP_FAILURE",
  "CUSTOM_DOMAIN_CERT_PACK_SCOPE_UNAVAILABLE",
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

export class ReadinessHalt extends DeployHalt {
  readonly readiness: CustomDomainReadiness;

  constructor(code: HaltCode, message: string, phase: string, readiness: CustomDomainReadiness) {
    super(code, message, phase);
    this.name = "ReadinessHalt";
    this.readiness = readiness;
  }
}

export const halt: (
  code: HaltCode,
  message: string,
  phase: string,
  context?: Record<string, string | number | boolean | null>,
) => never = (
  code: HaltCode,
  message: string,
  phase: string,
  context: Record<string, string | number | boolean | null> = {},
): never => {
  throw new DeployHalt(code, message, phase, context);
};
