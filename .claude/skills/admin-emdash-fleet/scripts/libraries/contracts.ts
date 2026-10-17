import type { ProjectDeployConfig, ResolvedCloudflareAccount } from "../../../dev-cf-workers-deploy/scripts/libraries/contracts";

export type FleetSite = {
  repo_root: string;
  workspace: string;
};

export type Fleet = {
  _schema_version: "1.0.0";
  sites: FleetSite[];
};

export type BackupMediaEntry = {
  storage_key: string;
  sha1: string;
};

export type BackupManifest = {
  _schema_version: "1.0.0";
  worker: string;
  run_id: string;
  created_at: string;
  d1_database_id: string;
  time_travel_bookmark: string;
  deployed_commit: string;
  deployed_commit_source?: "build" | "inferred";
  build_id: string;
  active_worker_version: string;
  emdash_version: string;
  emdash_cloudflare_version: string;
  lockfile_sha256: string;
  export_key: string;
  export_sha256: string;
  media_prefix: string;
  media: BackupMediaEntry[];
};

export type BackupRunStatus = "ok" | "failed";

export type BackupRunRecord = {
  _schema_version: "1.0.0";
  run_id: string;
  worker: string;
  status: BackupRunStatus;
  started_at: string;
  finished_at: string;
  manifest_key: string | null;
  alert_inbox: string;
  error: { code: string; message: string } | null;
};

export type Alert = {
  _schema_version: "1.0.0";
  id: string;
  created_at: string;
  source: "backup" | "health" | "runner";
  worker: string;
  alert_inbox: string;
  subject: string;
  body: string;
};

export type CheckStatus = "pass" | "fail" | "unknown";

export type CheckId =
  | "homepage"
  | "sitemap"
  | "admin-login"
  | "latest-build"
  | "scheduled-task"
  | "worker-errors"
  | "overdue-publications"
  | "backup-freshness"
  | "usage";

export type CheckResult = { id: CheckId; status: CheckStatus; observed: string; raw_status: string | number | null };

export type HealthRecord = {
  _schema_version: "1.0.0";
  worker: string;
  run_id: string;
  checked_at: string;
  checks: CheckResult[];
};

export type WatchState = {
  runner_alerts: Array<{ inbox: string; kind: "health" | "backup"; sent_for_heartbeat_finished_at: string }>;
};

export type FleetHeartbeat = {
  run_id: string;
  kind: "backup" | "health";
  started_at: string;
  finished_at: string;
  sites: Array<{ worker: string; status: BackupRunStatus; alert_inbox: string }>;
};

export type HealthHeartbeat = FleetHeartbeat;

export type SiteResult = {
  worker: string;
  status: BackupRunStatus;
  alert_inbox: string;
  account_label: string;
  run_id: string;
};

export type SiteContext = {
  site: FleetSite;
  config: ProjectDeployConfig;
  account: ResolvedCloudflareAccount;
  appRoot: string;
  bucket: string;
  workerName: string;
};
