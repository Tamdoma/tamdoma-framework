// Subfolder client-site fixture for the criterion 1/2 script-boundary cases.
// A synthetic client repo whose deploy.yaml declares repo_subdirectory
// "website", with a recording wrangler shim installed in BOTH the repo root
// and the website app root. Each shim logs `<cwd>|<argv>` to one shared log
// and then answers through store-wrangler's recorded wrangler 4.143.1 world,
// so the tests observe which root every wrangler invocation ran in.

import { chmodSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { dump } from "js-yaml";

export const FIXTURE_ENV = {
  account: "AR_ACCOUNT_ID",
  token: "AR_API_TOKEN",
  sender: "AR_SENDER_DOMAIN",
  bucket: "AR_BACKUP_BUCKET",
} as const;

export const FIXTURE_BUCKET = "fixture-backups";
export const FIXTURE_WORKSPACE = "site-a";

export type AppRootFixture = {
  repoRoot: string;
  websiteRoot: string;
  logPath: string;
  storeDir: string;
  env: Record<string, string>;
};

const registry = {
  _schema_version: "1.0.0",
  accounts: [
    {
      label: "ar-account",
      cf_account_id_env: FIXTURE_ENV.account,
      cf_api_token_env: FIXTURE_ENV.token,
      github_owner: "Tamdoma",
      github_provider_account_id: "1",
      workers_dev_subdomain: "ar",
      emdash: { email_sender_domain_env: FIXTURE_ENV.sender, backup_bucket_env: FIXTURE_ENV.bucket },
    },
  ],
};

const deployConfig = {
  _schema_version: "4.0.0",
  account_label: "ar-account",
  repo: { owner: "tamdoma", name: "ar-site", id: "1" },
  worker: {
    name: FIXTURE_WORKSPACE,
    production_branch: "main",
    compatibility_date: "2026-06-11",
    build_command: "bun run build",
    output_dir: "./dist",
    repo_subdirectory: "website",
    artifact_authority: { mode: "canonical_build_closure" },
    workers_dev_url: "https://site-a.ar.workers.dev/",
    zone_id: "zone-1",
    custom_domains: ["example.test"],
    canonical_host: "example.test",
    workers_dev_post_go_live: "keep_enabled",
    runtime: "emdash",
    emdash: {
      d1_database_name: "site-a-db",
      media_bucket_name: "site-a-media",
      session_kv_title: "site-a-sessions",
      placement: { mode: "smart" },
      site_url: "https://example.test",
      bun_version: "1.3.0",
      alert_inbox: "ops@example.test",
      resources: { worker_tag: "worker-tag-a", d1_database_id: "d1-id-1" },
    },
  },
  builds: {},
  go_live: { durability_model: "config_declared" },
};

export const buildAppRootFixture = (options: { emdashToken?: string | null } = {}): AppRootFixture => {
  const repoRoot = mkdtempSync(path.join(tmpdir(), "ar-site-"));
  const websiteRoot = path.join(repoRoot, "website");
  const storeDir = mkdtempSync(path.join(tmpdir(), "ar-store-"));
  const logPath = path.join(mkdtempSync(path.join(tmpdir(), "ar-log-")), "wrangler.log");
  const write = (root: string, rel: string, content: string): void => {
    mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    writeFileSync(path.join(root, rel), content);
  };
  write(repoRoot, ".spec/shared/infrastructure/deploy-accounts.yaml", dump(registry));
  write(repoRoot, `.spec/workspaces/${FIXTURE_WORKSPACE}/infrastructure/deploy.yaml`, dump(deployConfig));
  const storeWrangler = path.resolve(import.meta.dir, "store-wrangler.ts");
  const shim = `#!/bin/sh\nprintf '%s|%s\\n' "$(pwd)" "$*" >> '${logPath}'\nexec bun '${storeWrangler}' '${storeDir}' "$@"\n`;
  for (const root of [repoRoot, websiteRoot]) {
    write(root, "node_modules/.bin/wrangler", shim);
    chmodSync(path.join(root, "node_modules/.bin/wrangler"), 0o755);
  }
  write(repoRoot, ".env", `${FIXTURE_ENV.account}=ar-account-id\n${FIXTURE_ENV.token}=ar-api-token\n`);
  if (options.emdashToken !== null) {
    write(websiteRoot, ".env", `EMDASH_TOKEN=${options.emdashToken ?? "ar-emdash-token"}\n`);
  }
  return {
    repoRoot,
    websiteRoot,
    logPath,
    storeDir,
    env: {
      [FIXTURE_ENV.account]: "ar-account-id",
      [FIXTURE_ENV.token]: "ar-api-token",
      [FIXTURE_ENV.sender]: "alerts.example.test",
      [FIXTURE_ENV.bucket]: FIXTURE_BUCKET,
    },
  };
};
