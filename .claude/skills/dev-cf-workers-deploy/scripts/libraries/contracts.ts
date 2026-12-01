import type { HaltCode } from "./halt-codes";
import type { ReviewCspObservedPolicy, ReviewCspVerdict } from "../../../../../integrations/lens/review-csp-contract";

export type DeployAction = "prep" | "bring_up" | "review_deploy" | "go_live";

export type DeployAccount = {
  label: string;
  cf_account_id_env: string;
  cf_api_token_env: string;
  github_owner: string;
  github_provider_account_id: string;
  workers_dev_subdomain: string;
  build_token_uuid_env?: string;
  github_token_env?: string;
  emdash?: {
    email_sender_domain_env: string;
    admin_email_env?: string;
    footer_label_env?: string;
    backup_bucket_env?: string;
    worker_secret_envs?: string[];
  };
};

export type EmdashPlacement = { mode: "smart" };

export const EMDASH_LOCATION_HINTS = ["wnam", "enam", "weur", "eeur", "apac", "oc"] as const;

export type EmdashLocationHint = (typeof EMDASH_LOCATION_HINTS)[number];

export type EmdashResources = {
  d1_database_id?: string;
  session_kv_id?: string;
  worker_tag?: string;
};

export type EmdashConfig = {
  d1_database_name: string;
  media_bucket_name: string;
  session_kv_title: string;
  placement: EmdashPlacement;
  site_url: string;
  bun_version: string;
  alert_inbox: string;
  location?: EmdashLocationHint;
  resources?: EmdashResources;
};

export type EmdashEntryProof = {
  config_path: string;
  main: string;
  bindings: string[];
};

export type EmdashPreflightEvidence = {
  workers_paid: true;
  images_paid: true;
  sender_domain: string;
  secret_envs: string[];
  wrangler_version: string;
  d1_count: number;
  trigger_count?: number;
};

export type ResolvedEmdashAccount = {
  senderDomain: string;
  workerSecretEnvs: string[];
};

export type DeployAccountsRegistry = {
  _schema_version: "1.0.0";
  accounts: DeployAccount[];
};

export type ProjectDeployBuildIdentifiers = {
  repo_connection_uuid: string;
  production_trigger_uuid: string;
  preview_trigger_uuid: string;
  build_token_uuid: string;
};

export type ProjectDeployBuilds =
  | (Partial<ProjectDeployBuildIdentifiers> & { provisioned?: never })
  | (ProjectDeployBuildIdentifiers & { provisioned: true });

export type ProjectDeployConfig = {
  _schema_version: "4.0.0";
  account_label: string;
  repo: {
    owner: string;
    name: string;
    id: string;
  };
  worker: {
    name: string;
    production_branch: string;
    compatibility_date: string;
    build_command: string;
    output_dir: string;
    repo_subdirectory: string;
    artifact_authority: {
      mode: "canonical_build_closure";
      finalizer_contract_version?: "1.0.0";
    };
    workers_dev_url: string;
    liveness_routes?: string[];
    build_env?: string[];
    zone_id: string | null;
    custom_domains: string[];
    canonical_host: string;
    workers_dev_post_go_live: "keep_enabled" | "disable_after_config_sync";
    build_poll_budget_seconds?: number;
    runtime?: "static" | "emdash";
    uploads?: { bucket_name: string };
    emdash?: EmdashConfig;
  };
  builds: ProjectDeployBuilds;
  live_commit_sha?: string;
  live_commit_at?: string;
  go_live: {
    durability_model: "api_preserved" | "config_declared";
    completed_at?: string;
    config_sync_smoke?: {
      durability_model: "api_preserved" | "config_declared";
      workers_dev_post_go_live: "keep_enabled" | "disable_after_config_sync";
      smoke_target: string;
      observed_at: string;
    };
  };
  review?: {
    mode: "on" | "off";
    wrapper_path: string;
    build_evidence_path?: string;
    probe_evidence_path?: string;
  };
};

export type ProjectDeployBuildResourceKey = keyof ProjectDeployBuildIdentifiers;

export type PersistProjectDeployBuildResource = (
  configPath: string,
  config: ProjectDeployConfig,
  key: ProjectDeployBuildResourceKey,
  value: string,
) => Promise<ProjectDeployConfig>;

type ProjectDeployOwnedRegionDefinition = {
  readonly path: readonly string[];
  readonly presence: "required" | "optional";
  readonly owner: DeployAction;
  readonly writers: readonly DeployAction[];
};

// worker.workers_dev_post_go_live and go_live.durability_model are prep-owned constants with no downstream writer.
export const PROJECT_DEPLOY_OWNED_REGIONS = {
  builds: {
    path: ["builds"],
    presence: "required",
    owner: "bring_up",
    writers: ["bring_up"],
  },
  live_commit_sha: {
    path: ["live_commit_sha"],
    presence: "optional",
    owner: "bring_up",
    writers: ["bring_up", "go_live"],
  },
  live_commit_at: {
    path: ["live_commit_at"],
    presence: "optional",
    owner: "bring_up",
    writers: ["bring_up", "go_live"],
  },
  "go_live.config_sync_smoke": {
    path: ["go_live", "config_sync_smoke"],
    presence: "optional",
    owner: "bring_up",
    writers: ["bring_up"],
  },
  "go_live.completed_at": {
    path: ["go_live", "completed_at"],
    presence: "optional",
    owner: "bring_up",
    writers: ["bring_up", "go_live"],
  },
  review: {
    path: ["review"],
    presence: "optional",
    owner: "review_deploy",
    writers: ["review_deploy", "go_live", "prep"],
  },
  emdash_resources: {
    path: ["worker", "emdash", "resources"],
    presence: "optional",
    owner: "bring_up",
    writers: ["bring_up"],
  },
  emdash_location: {
    path: ["worker", "emdash", "location"],
    presence: "optional",
    owner: "prep",
    writers: ["prep"],
  },
  uploads: {
    path: ["worker", "uploads"],
    presence: "optional",
    owner: "prep",
    writers: ["prep"],
  },
} as const satisfies Record<string, ProjectDeployOwnedRegionDefinition>;

export type ProjectDeployOwnedRegion = keyof typeof PROJECT_DEPLOY_OWNED_REGIONS;

type ValueAtPath<Value, Path extends readonly PropertyKey[]> =
  Path extends readonly [infer Head extends keyof NonNullable<Value>, ...infer Tail extends readonly PropertyKey[]]
    ? ValueAtPath<NonNullable<Value>[Head], Tail>
    : NonNullable<Value>;

export type ProjectDeployOwnedProjection = {
  readonly [Region in ProjectDeployOwnedRegion]?: ValueAtPath<
    ProjectDeployConfig,
    (typeof PROJECT_DEPLOY_OWNED_REGIONS)[Region]["path"]
  >;
};

export type ConfigSyncSmoke = NonNullable<ProjectDeployConfig["go_live"]["config_sync_smoke"]>;

export type DnsRecord = {
  id: string;
  name: string;
  type: string;
  content: string;
  proxied: boolean;
  ttl: number;
};

export type CutoverPlanEntry = {
  hostname: string;
  zone_id: string;
  action: "attach_worker_custom_domain";
  deleted_records: DnsRecord[];
  preserved_records: DnsRecord[];
};

export type CutoverSummary = {
  deleted_records: DnsRecord[];
  preserved_records: DnsRecord[];
};

export type PrecutoverSnapshot = {
  _schema_version: "1.0.0";
  zone_id: string;
  hostnames: string[];
  deleted_records: DnsRecord[];
  iso_timestamp: string;
};

export type RollbackResult = {
  restored_records: DnsRecord[];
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

export type PrepHandoff = BaseHandoff & {
  inputs: {
    deploy_action: "prep";
    project_root: string;
    project_config_path: string;
    workspace: string;
    account_label: string;
    repo_owner: string;
    repo_name: string;
    repo_id: string;
    worker_name: string;
    production_branch: string;
    compatibility_date: string;
    build_command: string;
    output_dir: string;
    repo_subdirectory?: string;
    workers_dev_url: string;
    liveness_routes?: string[];
    build_env?: string[];
    zone_id: string | null;
    custom_domains: string[];
    canonical_host: string;
    build_poll_budget_seconds?: number;
    dist_root?: string;
    runtime?: "static" | "emdash";
    emdash_placement?: EmdashPlacement;
    emdash_alert_inbox?: string;
    emdash_location?: EmdashLocationHint;
    dry_run?: boolean;
  };
};

export type BringUpHandoff = BaseHandoff & {
  inputs: {
    deploy_action: "bring_up";
    project_root: string;
    project_config_path: string;
    registry_path: string;
    join_stage?: "draft";
    dry_run?: boolean;
  };
};

export type GoLiveHandoff = BaseHandoff & {
  inputs: {
    deploy_action: "go_live";
    project_root: string;
    project_config_path: string;
    registry_path: string;
    confirm_cutover: boolean;
    approved_redirect_map_path?: string;
    existing_url_inventory_path?: string;
    dry_run?: boolean;
  };
};

export type ReviewDeployHandoff = BaseHandoff & {
  inputs: {
    deploy_action: "review_deploy";
    project_root: string;
    project_config_path: string;
    registry_path: string;
    affected_files: string[];
    dry_run?: boolean;
  };
};

export type Handoff = PrepHandoff | BringUpHandoff | ReviewDeployHandoff | GoLiveHandoff;

export type ResolvedCloudflareAccount = DeployAccount & {
  resolved_account_id: string;
  resolved_api_token: string;
  resolved_build_token_uuid: string | null;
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

export type HttpLivenessCheck =
  | {
    skipped: false;
    attempts: number;
    status_code: number;
    url: string;
    title: string;
    duration_seconds: number;
    routes?: Array<{
      path: string;
      status_code: number;
      attempts: number;
      duration_seconds: number;
    }>;
  }
  | {
    skipped: true;
    reason: string;
  };

export type CspServedPolicyCheck =
  | {
    skipped: false;
    expected_policy: string;
    routes: Array<{
      path: string;
      url: string;
      status_code: number;
      served_policy: string | null;
      matches: boolean;
      error?: string;
    }>;
  }
  | {
    skipped: true;
    reason: string;
  };

export type SitemapVerification =
  | {
    skipped: false;
    shape: "flat" | "index";
    resolved_url: string;
    expected_host: string;
    chunk_count: number;
    leaf_entry_count: number;
    status: "ok";
  }
  | {
    skipped: true;
    reason: string;
  };

export type CustomDomainReadiness =
  | {
    skipped: true;
    reason: string;
  }
  | {
    skipped: false;
    verdict:
      | "ready"
      | "authoritative_dns_mismatch"
      | "dns"
      | "connect"
      | "certificate"
      | "http"
      | "cert_pack_scope_unavailable";
    authoritative_dns: {
      hostname: string;
      expected_target: string;
      observed_target: string;
      matches_expected: boolean;
      placeholder_backed: boolean;
    };
    resolvers: Array<{
      resolver_id: string;
      a: string[];
      aaaa: string[];
      error?: string;
      local?: boolean;
      working: boolean;
    }>;
    probes: Array<{
      address: string;
      reachable: boolean;
      verified: boolean;
      error?: string;
      certificate?: {
        subject: string;
        san: string[];
        issuer: string;
      };
    }>;
    verified_address: string | null;
    sni: {
      subject: string;
      san: string[];
      issuer: string;
      covers_host: boolean;
    };
    routes: Array<{
      path: string;
      status: number;
      hops?: Array<{
        status: number;
        location?: string;
      }>;
    }>;
    cert_pack_status:
      | { status: "not_checked"; reason: string }
      | { status: "available"; hosts: string[] }
      | { status: "missing"; hosts: string[] }
      | { status: "pending"; hosts: string[] }
      | { status: "permission_missing" };
  };

export type PrepEvidence = {
  _schema_version: "3.0.0";
  _deploy_run_id: string;
  deploy_action: "prep";
  dry_run: boolean;
  wrangler_config_path?: string;
  project_config_path: string;
  worker_name: string;
  forbidden_routing_keys_present: string[];
  zone_id_replaced?: string;
  dist_scan?: {
    status: string;
    page_count: number;
  };
  sitemap_skip?: {
    reason: "all_noindex";
    page_count: number;
  };
  iso_timestamp: string;
};

export type MediaCheckResult = {
  path: string;
  url: string;
  range: string;
  status: number;
  content_range: string | null;
  bytes: number;
  bytes_equal: boolean;
  length: number;
  commit_sha: string;
};

export type MediaCheckEvidence =
  | { status: "checked"; results: MediaCheckResult[] }
  | { status: "none"; commit_sha: string }
  | { status: "not-checked"; reason: "dry_run" | "cutover_not_confirmed" | "emdash_runtime" | "no_live_commit" };

export type BringUpEvidence = {
  _schema_version: "2.0.0";
  _deploy_run_id: string;
  deploy_action: "bring_up";
  media: MediaCheckEvidence;
  dry_run: boolean;
  _wrangler_version: string;
  account_label: string;
  cf_account_id: string;
  worker_name: string;
  worker_tag: string;
  commit_sha?: string;
  remote_commit_verified?: true;
  repo_connection_uuid: string;
  production_trigger_uuid: string;
  preview_trigger_uuid?: string;
  first_build_uuid: string;
  first_build_status: string;
  emdash_resources?: {
    d1_database_id?: string;
    session_kv_id?: string;
  };
  emdash_secret_names?: string[];
  emdash_bun_version?: string;
  emdash_d1_location?: string | null;
  preview_trigger_removed?: boolean;
  first_response_seconds?: number;
  emdash_entry_proof?: EmdashEntryProof;
  emdash_preflight?: EmdashPreflightEvidence;
  workers_dev_url: string;
  liveness_check: HttpLivenessCheck;
  sitemap_verification: SitemapVerification;
  dist_scan?: {
    status: string;
    page_count: number;
  };
  wrangler_invocations: WranglerInvocation[];
  iso_timestamp: string;
};

export type GoLiveEvidence = {
  _schema_version: "2.0.0";
  _deploy_run_id: string;
  deploy_action: "go_live";
  media: MediaCheckEvidence;
  dry_run: boolean;
  durability_model: "api_preserved" | "config_declared";
  worker_name: string;
  wrangler_config_path?: string;
  custom_domains: string[];
  canonical_host: string;
  dns_preview: CutoverPlanEntry[];
  cutover_summary: CutoverSummary;
  precutover_snapshot_path?: string;
  custom_domain_results: Array<{
    hostname: string;
    status: string;
  }>;
  canonical_redirect_status: string;
  liveness_check: HttpLivenessCheck;
  csp_served_policy: CspServedPolicyCheck;
  custom_domain_readiness?: CustomDomainReadiness;
  old_url_check: "run" | "not requested" | "skipped (dry run)" | "skipped (cutover not confirmed)";
  old_url_verdict?: OldUrlCheckVerdict;
  emdash_site_url?: string;
  wrangler_invocations?: WranglerInvocation[];
  iso_timestamp: string;
};

export type OldUrlCheckVerdict = {
  verdict: "PASS" | "FAIL";
  urls: Array<{
    url: string;
    row_source: string;
    disposition: string;
    hops: Array<{ status: number; location?: string }>;
    result: string;
    reason?: string;
  }>;
  map_path: string;
  inventory_path?: string;
  next_step?: string;
};

export type ReviewProbePlacement = {
  status_code: number;
  content_type: string;
  runtime_count: number;
  widget_count: number;
  runtime_in_head: boolean;
  widget_in_body: boolean;
};

export type VerifiedReviewProof = {
  status: "verified";
  policies: ReviewCspObservedPolicy[];
  verdicts: ReviewCspVerdict[];
};

export type DryRunReviewProof = { status: "not-required"; reason: "dry_run" };
export type ReviewAbsentProof = { status: "not-required"; reason: "review_absent" };

export type VerifiedReviewProbe = ReviewProbePlacement & { csp_proof: VerifiedReviewProof };

export type DryRunReviewProbe = {
  status_code: 0;
  content_type: "dry_run";
  runtime_count: 0;
  widget_count: 0;
  runtime_in_head: false;
  widget_in_body: false;
  csp_proof: DryRunReviewProof;
};

export type ReviewAbsentProbe = Omit<ReviewProbePlacement, "runtime_count" | "widget_count" | "runtime_in_head" | "widget_in_body"> & {
  runtime_count: 0;
  widget_count: 0;
  runtime_in_head: false;
  widget_in_body: false;
  csp_proof: ReviewAbsentProof;
};

type ReviewDeployEvidenceCommon = {
  _schema_version: "3.0.0";
  _deploy_run_id: string;
  deploy_action: "review_deploy";
  media: MediaCheckEvidence;
  worker_name: string;
  wrangler_config_path: string;
  wrapper_path: string;
  affected_files: string[];
  commit_sha: string;
  remote_commit_verified: boolean;
  build_uuid: string;
  build_status: string;
  workers_dev_url: string;
  iso_timestamp: string;
};

export type ReviewDeployEvidence = ReviewDeployEvidenceCommon & (
  | { dry_run: true; widget_probe: DryRunReviewProbe }
  | { dry_run: false; widget_probe: VerifiedReviewProbe }
);

export type ReviewOffEvidence = {
  _schema_version: "3.0.0";
  _deploy_run_id: string;
  deploy_action: "review_off";
  media: MediaCheckEvidence;
  dry_run: false;
  worker_name: string;
  wrangler_config_path: string;
  commit_sha: string;
  remote_commit_verified: true;
  build_uuid: string;
  build_status: "success";
  static_config_proof:
    | {
        main: string;
        run_worker_first: string[];
      }
    | {
        main: string;
        run_worker_first: string[];
        r2_binding: string;
        ratelimit_bindings: string[];
      };
  workers_dev_url: string;
  widget_probe: ReviewAbsentProbe;
  iso_timestamp: string;
};

export type DeployError = {
  _schema_version: "1.2.0";
  error_code: HaltCode;
  error_message: string;
  phase: string;
  _deploy_run_id: string;
  iso_timestamp: string;
  build_uuid?: string;
  context?: Record<string, string | number | boolean | null>;
  custom_domain_readiness?: CustomDomainReadiness;
  old_url_verdict?: OldUrlCheckVerdict;
  wrangler_invocations?: WranglerInvocation[];
  recovery?: RecoveryResources;
};

export type DeployEvidence = PrepEvidence | BringUpEvidence | ReviewDeployEvidence | ReviewOffEvidence | GoLiveEvidence;

export type RecoveryReadbackStatus = "not_attempted_recorded_state_primary" | "unavailable_api_version";

export type RecoveryResources = {
  readback_status: RecoveryReadbackStatus;
  worker_tag?: string;
  repo_connection_uuid?: string;
  build_token_uuid?: string;
  production_trigger_uuid?: string;
  preview_trigger_uuid?: string;
  first_build_uuid?: string;
};
