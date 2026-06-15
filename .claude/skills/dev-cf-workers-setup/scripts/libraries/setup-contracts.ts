export type SetupAction = "doctor" | "repair_registry" | "smoke_handoff" | "provision_handoff" | "guarded_smoke";

export type ReadinessClass =
  | "automated"
  | "operator_secret"
  | "operator_approval"
  | "operator_dashboard_action"
  | "blocked_external_state";

export type ReadinessStatus = "pass" | "action_required" | "blocked";

export type SetupReadinessItem = {
  id: string;
  class: ReadinessClass;
  status: ReadinessStatus;
  derived_value: string | null;
  ask_reason: string | null;
  doc_anchor_key: string;
  doc_anchor_url: string;
  doc_anchor_status: "official_url_configured";
  next_command: string | null;
};

export type SetupReadiness = {
  _schema_version: "1.0.0";
  status: "ready" | "needs_operator" | "blocked";
  generated_at: string;
  registry_path: string;
  items: SetupReadinessItem[];
  summary: Record<ReadinessClass, number>;
};

export type DeployAccountInput = {
  label: string;
  cf_account_id_env: string;
  cf_api_token_env: string;
  github_owner: string;
  github_provider_account_id: string;
  workers_dev_subdomain: string;
  build_token_uuid_env?: string;
  github_token_env?: string;
};

export type DeployAccount = DeployAccountInput;

export type DeployAccountsRegistry = {
  _schema_version: "1.0.0";
  accounts: DeployAccount[];
};

export type SmokeProjectInput = {
  project_root: string;
  project_config_path: string;
  prep_handoff_path: string;
  bring_up_handoff_path: string;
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
  root_directory: string;
  workers_dev_url: string;
  zone_id: string;
  custom_domains: string[];
  canonical_host: string;
  build_poll_budget_seconds?: number;
};

export type ProvisionProjectInput = Omit<SmokeProjectInput, "bring_up_handoff_path" | "repo_id"> & {
  repo_id?: string;
  repo_visibility: "private" | "public";
  repo_create_policy?: "resolve-only" | "create-then-read-id";
};

export type SetupHandoff = {
  $schema: "handoff-v1";
  objective?: string;
  inputs: {
    setup_action: SetupAction;
    registry_path: string;
    dry_run?: boolean;
    account?: DeployAccountInput;
    smoke?: SmokeProjectInput;
    provision?: ProvisionProjectInput;
    deploy_handoff_path?: string;
    approved_public_hostname?: string;
  };
  outputs: {
    log_path: string;
    readiness_path?: string;
    env_template_path?: string;
    operator_guidance_path?: string;
  };
};

export type ProjectDeployConfig = {
  _schema_version: "1.0.0";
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
    root_directory: string;
    workers_dev_url: string;
    zone_id: string;
    custom_domains: string[];
    canonical_host: string;
    workers_dev_post_go_live: "keep_enabled" | "disable_after_config_sync";
    build_poll_budget_seconds?: number;
  };
  builds: {
    build_token_uuid?: string;
  };
  go_live: {
    durability_model: "api_preserved" | "config_declared";
  };
};
