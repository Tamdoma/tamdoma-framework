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
  "BUILD_COMMIT_MISMATCH",
  "CF_API_RATE_LIMIT_EXCEEDED",
  "CF_ACCOUNT_QUOTA_EXHAUSTED",
  "WORKERS_DEV_LIVENESS_FAILED",
  "REVIEW_WRAPPER_MISMATCH",
  "UPLOAD_KIT_MISMATCH",
  "UPLOAD_SCOPE_UNSUPPORTED",
  "UPLOAD_DECLARATION_MISSING",
  "REVIEW_WIDGET_PROBE_FAILED",
  "REVIEW_CSP_REFUSED",
  "REVIEW_MODE_ACTIVE",
  "BUILD_OUTPUT_MISSING",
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
  "CUSTOM_DOMAIN_DNS_FAILED",
  "CUSTOM_DOMAIN_CONNECT_FAILED",
  "CUSTOM_DOMAIN_CERTIFICATE_FAILED",
  "CUSTOM_DOMAIN_HTTP_FAILED",
  "CUSTOM_DOMAIN_CERT_PACK_SCOPE_UNAVAILABLE",
  "EMDASH_ENTRY_PROOF_FAILED",
  "EMDASH_PLAN_MISSING",
  "EMDASH_TOKEN_PERMISSION_MISSING",
  "EMDASH_SENDER_DOMAIN_INVALID",
  "EMDASH_SECRET_ENV_MISSING",
  "EMDASH_RESOURCE_CREATE_FAILED",
  "EMDASH_BUILD_FAILED",
  "EMDASH_SITE_URL_MISMATCH",
  "WRANGLER_NOT_INSTALLED",
  "ACCESS_CREATE_FAILED",
  "ACCESS_READBACK_MISMATCH",
  "ACCESS_PROOF_FAILED",
  "ACCESS_DELETE_UNPROVEN",
  "ACCESS_GATE_ALREADY_OPEN",
  "ACCESS_FREEZE_WORKERS_DEV_ENABLED",
  "HUB_CHECK_FAILED",
  "JOIN_HEAD_MOVED",
  "FORM_RECEIPT_MISSING",
  "FORM_RECEIPT_NOT_READY",
  "UNCHANGED_OUTPUT_FAILED",
  "UNCHANGED_OUTPUT_NOT_COMPARED",
  "GO_LIVE_CSP_MISMATCH",
  "GO_LIVE_CSP_IDENTITY_MISSING",
  "UPLOAD_BUCKET_SETUP_FAILED",
  "UPLOAD_PROBE_FAILED",
  "HEADERS_STALE",
  "MEDIA_RANGE_FAILED",
  "MEDIA_KIT_MISMATCH",
  "OLD_URL_CHECK_FAILED",
  "FORM_DELIVERY_FAILED",
  "FORM_DELIVERY_DIST_MISSING",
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

export class OldUrlCheckHalt extends DeployHalt {
  readonly verdict: unknown;

  constructor(code: HaltCode, message: string, phase: string, verdict: unknown, context: Record<string, string | number | boolean | null> = {}) {
    super(code, message, phase, context);
    this.name = "OldUrlCheckHalt";
    this.verdict = verdict;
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
