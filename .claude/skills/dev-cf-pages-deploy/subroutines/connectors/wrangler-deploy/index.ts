import { DeploymentRun } from "../../../scripts/libraries/contracts";
import { halt } from "../../../scripts/libraries/halt-codes";

type DeploymentRecord = {
  id?: string;
  environment?: string;
  url?: string;
};

export const deployPages = async (run: DeploymentRun): Promise<string | null> => {
  if (run.dryRun) return null;
  const output = await run.wrangler.text([
    "pages",
    "deploy",
    run.distPath,
    "--project-name",
    run.projectName,
    "--branch",
    "main",
    "--commit-dirty=true",
  ], "connectors/wrangler-deploy", "WRANGLER_DEPLOY_FAILED", {
    retries: run.config.infrastructure.cf_api_max_retries ?? 5,
    initialBackoffSeconds: run.config.infrastructure.cf_api_initial_backoff_seconds ?? 2,
    maxBackoffSeconds: run.config.infrastructure.cf_api_max_backoff_seconds ?? 60,
  });
  const match = output.match(/deployment(?:\s+id)?:\s*([a-zA-Z0-9_-]+)/i);
  return match?.[1] ?? halt("DEPLOYMENT_PROMOTION_FAILED", "wrangler deploy output did not include a deployment id", "connectors/wrangler-deploy");
};

export const verifyProductionDeployment = async (run: DeploymentRun, deploymentId: string | null): Promise<void> => {
  if (run.dryRun) return;
  if (deploymentId === null) {
    halt("DEPLOYMENT_PROMOTION_FAILED", "missing deployment id for production verification", "connectors/wrangler-deploy");
  }
  const deployments = await run.wrangler.json<DeploymentRecord[] | { result?: DeploymentRecord[] }>([
    "pages",
    "deployment",
    "list",
    "--project-name",
    run.projectName,
    "--environment=production",
    "--json",
  ], "connectors/wrangler-deploy", "DEPLOYMENT_PROMOTION_FAILED");
  const records = Array.isArray(deployments) ? deployments : deployments.result ?? [];
  if (!records.some((deployment) => deployment.id === deploymentId)) {
    halt("DEPLOYMENT_PROMOTION_FAILED", "fresh deployment id was not found in production deployment list", "connectors/wrangler-deploy", { deployment_id: deploymentId });
  }
};
