import { HaltCode } from "./halt-codes";

export type CfHostingPoolEntry = {
  cf_hosting_label: string;
  account_id: string;
  account_id_env: string;
  api_token_env: string;
};

export type NetworkConfig = {
  network_id: string;
  infrastructure: {
    cf_hosting_pool: CfHostingPoolEntry[];
    cf_deploy_rotation_strategy?: "round_robin" | "sticky";
    cf_api_max_retries?: number;
    cf_api_initial_backoff_seconds?: number;
    cf_api_max_backoff_seconds?: number;
    cf_pages_project_name_template?: string;
    cf_pages_compatibility_date?: string;
    liveness_check_timeout_seconds?: number;
    liveness_check_backoff_seconds?: number;
    liveness_check_attempts?: number;
    liveness_settle_timeout_sec?: number;
    url_smoke_concurrency?: number;
    cf_deploy_max_concurrent_per_account?: number;
    cf_account_quota_warn_threshold_pct?: number;
    cf_account_project_hard_limit?: number;
    cf_worker_name_template?: string;
    cf_workers_compatibility_date?: string;
  };
  deployment?: {
    jitter_min_hours?: number;
    jitter_max_hours?: number;
  };
  per_site_overrides?: Array<{
    site_id: string;
    overrides: {
      cf_hosting_label?: string;
    };
  }>;
};

export type SiteLedger = {
  site_id: string;
  current_state: string;
  artifact_root: string;
  domain: null | {
    mode: string;
    name: string;
    status: string;
  };
  last_updated_at: string;
  cf_hosting_label?: string;
  cf_account_id?: string;
  cf_account_id_env?: string;
  cf_api_token_env?: string;
  cf_pages_project_name?: string | null;
  hosting_platform?: "cloudflare_pages" | "cloudflare_workers";
  cf_worker_name?: string | null;
  _deployed_dist_tree_hash?: string;
  live_url?: string;
  deploy_log?: string;
};

export type PhaseLogEntry = {
  phase: string;
  site_id: string | null;
  started_at: string;
  completed_at: string | null;
  status: "started" | "completed" | "failed" | "skipped";
  input_hash: string;
  output_hash: string;
  deliverables: string[];
  error: string | null;
  event_type?: string;
};

export type Ledger = {
  _schema_version: "0.3.0" | "0.4.0";
  current_state: string;
  updated_at: string;
  sites: SiteLedger[];
  phase_log: PhaseLogEntry[];
};

export type BaseHandoff = {
  $schema: "handoff-v1";
  id: string;
  objective?: string;
  outputs: {
    log_path: string;
  };
  subroutines?: string[];
};

export type SatelliteHandoff = BaseHandoff & {
  inputs: {
    deploy_mode: "satellite";
    site_id: string;
    site_root: string;
    network_root?: string;
    network_config_path: string;
    ledger_path: string;
    dry_run?: boolean;
    skip_liveness_check?: boolean;
    deploy_at_planned?: string;
  };
};

export type SatelliteNetworkHandoff = BaseHandoff & {
  inputs: {
    deploy_mode: "satellite-network";
    network_config_path: string;
    ledger_path: string;
    network_root: string;
    dry_run?: boolean;
    skip_liveness_check?: boolean;
    deploy_at_planned?: string;
  };
};

export type PitchHandoff = BaseHandoff & {
  inputs: {
    deploy_mode: "pitch";
    pitch_id: string;
    pitch_root: string;
    pitch_deploy_mode: "subfolder" | "subdomain";
    target_project_name: string;
    hosting_account_label: string;
    cf_account_id_env: string;
    cf_api_token_env: string;
    target_host: string;
    target_path?: string;
    pitch_ledger_path?: string;
    cf_workers_compatibility_date?: string;
  };
};

export type Handoff = SatelliteHandoff | SatelliteNetworkHandoff | PitchHandoff;

export type ShutdownRouteLink = {
  url: string;
  anchor_text: string;
  position: "footer" | "body";
};
export type ShutdownRoute = {
  slug: string;
  route_path: string;
  dist_file: string;
  live_url: string;
  client_links: ShutdownRouteLink[];
};
export type ShutdownHandoffInputs = {
  mode: "link-removal-only" | "restore-link";
  site_id: string;
  site_root: string;
  deploy_log_path: string;
  dry_run?: boolean;
  routes: ShutdownRoute[];
  restore_source_dist?: string;
};
export type ShutdownHandoff = BaseHandoff & {
  inputs: ShutdownHandoffInputs;
};
export type ShutdownSiteReport = {
  site_id: string;
  link_removed: boolean;
  link_removed_at: string | null;
  deploy_log_path: string;
};

export type ResolvedCloudflareAccount = CfHostingPoolEntry & {
  resolved_account_id: string;
  resolved_api_token: string;
};

export type WranglerInvocation = {
  args: string[];
  exit_code: number;
  stdout: string;
  stderr: string;
  env_vars_used: string[];
  duration_seconds: number;
  retry_index: number;
};

export type LivenessCheck =
  | {
    skipped: false;
    attempts: number;
    status_code: number;
    url: string;
    title: string;
    duration_seconds: number;
  }
  | {
    skipped: true;
    reason: string;
  };

// Post-deploy URL smoke evidence: every emitted page URL fetched with
// redirects off answered 200 and each indexable page was self-canonical.
export type UrlSmoke =
  | {
    skipped: false;
    urls_checked: number;
    duration_seconds: number;
  }
  | {
    skipped: true;
    reason: string;
  };

// Post-deploy edge evidence: the plain host and the www host probed from
// outside. Each probe is exactly one of a redirect/response record, an
// unresolved-DNS record, or an error record, distinguished by key presence.
export type EdgeProbeRecord = { url: string; pass: boolean } & (
  | { status_code: number; location: string | null }
  | { unresolved: string }
  | { error: string }
);
export type EdgeCheck =
  | { skipped: true; reason: string }
  | { skipped: false; http: EdgeProbeRecord; www: EdgeProbeRecord };
export type SiteDeployOutcome = { log: DeployLog; edge: EdgeCheck | null };

// 09-deploy/deploy_pending.json: written before any activating wrangler call on
// the satellite-network deploy route; the reconcile pass resolves it.
export type DeployPending = {
  attempt_id: string;
  prior_state: "domain_ready" | "live";
  previous_version_id: string | null;
  attempted_dist_tree_hash: string;
  attempted_build_record_hash: string;
  worker_name: string;
  started_at: string;
  uploaded_version_id: string | null;
};

export type DeployLog = {
  _schema_version: "1.1.0";
  _deploy_run_id: string;
  _deployer_skill_version: string;
  _wrangler_version: string;
  _deploy_log_parser_version: string;
  site_id: string;
  network_id: string;
  dry_run: boolean;
  cf_hosting_label: string;
  cf_account_id: string;
  cf_account_id_env: string;
  cf_api_token_env: string;
  hosting_platform: "cloudflare_pages" | "cloudflare_workers";
  cf_pages_project_name: string | null;
  cf_worker_name: string | null;
  _deployment_id: string | null;
  cf_pages_preview_url: string | null;
  domain: string;
  live_url: string;
  _deployed_dist_tree_hash: string;
  _deployed_build_record_hash?: string | null;
  deploy_at_planned: string | null;
  deploy_at_actual: string;
  quota_check: {
    project_count: number | null;
    hard_limit: number | null;
    warn_threshold_pct: number | null;
    warning: string | null;
  };
  liveness_check: LivenessCheck;
  url_smoke: UrlSmoke;
  edge_check?: EdgeCheck;
  wrangler_invocations: WranglerInvocation[];
  iso_timestamp: string;
  link_removed?: boolean;
  link_removed_at?: string | null;
};

export type PitchDeployLog = {
  _schema_version: "1.1.0";
  _deploy_run_id: string;
  _deployer_skill_version: string;
  _wrangler_version: string;
  pitch_id: string;
  pitch_deploy_mode: "subfolder" | "subdomain";
  cf_hosting_label: string;
  cf_account_id: string;
  cf_account_id_env: string;
  cf_api_token_env: string;
  hosting_platform: "cloudflare_pages" | "cloudflare_workers";
  cf_pages_project_name: string | null;
  cf_worker_name: string | null;
  _deployment_id: string | null;
  target_host: string;
  target_path: string;
  live_url: string;
  deploy_at_actual: string;
  liveness_check: LivenessCheck;
  wrangler_invocations: WranglerInvocation[];
  iso_timestamp: string;
};

export type PitchDeploymentRun = {
  handoff: PitchHandoff;
  config: NetworkConfig;
  account: ResolvedCloudflareAccount;
  projectName: string;
  domain: string;
  targetPath: string;
  distPath: string;
  deployRunId: string;
  startedAt: string;
  wrangler: {
    invocations: WranglerInvocation[];
    json<T>(args: string[], phase: string, failureCode?: HaltCode): Promise<T>;
    text(args: string[], phase: string, failureCode?: HaltCode, retry?: { retries: number; initialBackoffSeconds: number; maxBackoffSeconds: number }): Promise<string>;
  };
  wranglerVersion: string;
  compatibilityDate: string;
};

export type DeploymentRun = {
  handoff: SatelliteHandoff;
  config: NetworkConfig;
  account: ResolvedCloudflareAccount;
  projectName: string;
  domain: string;
  distPath: string;
  deployDir: string;
  deployRunId: string;
  startedAt: string;
  dryRun: boolean;
  skipLiveness: boolean;
  ledger: Ledger;
  networkMode: boolean;
  priorState: "domain_ready" | "live" | null;
  pending: DeployPending | null;
  activatedVersionId: string | null;
  wrangler: {
    invocations: WranglerInvocation[];
    json<T>(args: string[], phase: string, failureCode?: HaltCode): Promise<T>;
    text(args: string[], phase: string, failureCode?: HaltCode, retry?: { retries: number; initialBackoffSeconds: number; maxBackoffSeconds: number }): Promise<string>;
  };
  wranglerVersion: string;
  compatibilityDate: string;
  quotaCheck: DeployLog["quota_check"];
};

export type DeployError = {
  _schema_version: "1.0.0";
  error_code: HaltCode;
  error_message: string;
  wrangler_invocations: WranglerInvocation[];
  _deploy_run_id: string;
  iso_timestamp: string;
  cf_hosting_label: string | null;
  cf_account_id: string | null;
  phase: string;
};

export type DeployIndex = {
  _schema_version: "1.1.0";
  network_id: string;
  updated_at: string;
  sites: Array<{
    site_id: string;
    state: string;
    cf_hosting_label: string;
    cf_account_id: string;
    hosting_platform: "cloudflare_pages" | "cloudflare_workers";
    cf_pages_project_name: string | null;
    cf_worker_name: string | null;
    live_url: string;
    deploy_log_path: string;
  }>;
};
