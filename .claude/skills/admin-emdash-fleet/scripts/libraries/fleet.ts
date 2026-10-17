import { readFileSync } from "fs";
import path from "path";
import { load } from "js-yaml";
import type { DeployAccountsRegistry, ProjectDeployConfig } from "../../../dev-cf-workers-deploy/scripts/libraries/contracts";
import { resolveAccount } from "../../../dev-cf-workers-deploy/scripts/libraries/env-resolver";
import { assertValidSchema } from "../../../dev-cf-workers-deploy/scripts/libraries/json-schema";
import registrySchema from "../../../dev-cf-workers-deploy/data/deploy-accounts.schema.json";
import projectDeploySchema from "../../../dev-cf-workers-deploy/data/project-deploy.schema.json";
import { readSecret } from "../../../_shared/libraries/secret-env";
import fleetSchema from "../../data/emdash-fleet.schema.json";
import type { Fleet, FleetSite, SiteContext } from "./contracts";
import { FleetHalt, fleetHalt } from "./halt";

const readYaml = <T>(filePath: string, schema: object): T => {
  const value = load(readFileSync(filePath, "utf8"));
  assertValidSchema(schema, value, filePath);
  return value as T;
};

export const readFleet = (fleetPath: string): Fleet => readYaml<Fleet>(fleetPath, fleetSchema);

export const addSite = (fleet: Fleet, site: FleetSite): Fleet =>
  fleet.sites.some((existing) => existing.repo_root === site.repo_root && existing.workspace === site.workspace)
    ? fleet
    : { ...fleet, sites: [...fleet.sites, site] };

// Identity, account and bucket of a registered site, resolved without refusing a non-emdash runtime.
export const resolveSite = (site: FleetSite): SiteContext => {
  const registry = readYaml<DeployAccountsRegistry>(
    path.join(site.repo_root, ".spec/shared/infrastructure/deploy-accounts.yaml"),
    registrySchema,
  );
  const config = readYaml<ProjectDeployConfig>(
    path.join(site.repo_root, ".spec/workspaces", site.workspace, "infrastructure/deploy.yaml"),
    projectDeploySchema,
  );
  const account = resolveAccount(registry, config);
  const bucketEnv = account.emdash?.backup_bucket_env ?? fleetHalt("BACKUP_BUCKET_ENV_EMPTY", "registry account has no emdash.backup_bucket_env", { account_label: account.label });
  const bucket = readSecret(bucketEnv);
  const subdirectory = config.worker.repo_subdirectory;
  return {
    site,
    config,
    account,
    appRoot: subdirectory === "/" ? site.repo_root : path.join(site.repo_root, subdirectory),
    bucket: bucket.ok ? bucket.value : fleetHalt("BACKUP_BUCKET_ENV_EMPTY", "backup bucket env is unset or empty", { env_var: bucketEnv, account_label: account.label }),
    workerName: config.worker.name,
  };
};

export const runtimeRefusal = (ctx: SiteContext): FleetHalt | null =>
  ctx.config.worker.runtime === "emdash"
    ? null
    : new FleetHalt("RUNTIME_NOT_EMDASH", "worker.runtime is not emdash", { worker: ctx.workerName, runtime: ctx.config.worker.runtime ?? null });

export const siteContext = (site: FleetSite): SiteContext => {
  const ctx = resolveSite(site);
  const refusal = runtimeRefusal(ctx);
  if (refusal !== null) throw refusal;
  return ctx;
};
