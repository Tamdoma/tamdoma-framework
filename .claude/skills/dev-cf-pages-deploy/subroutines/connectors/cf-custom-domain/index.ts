import { DeploymentRun } from "../../../scripts/libraries/contracts";
import { createCfRestClient } from "../../../scripts/libraries/cf-rest";
import { halt } from "../../../scripts/libraries/halt-codes";

export const pollDomainActive = async (run: DeploymentRun): Promise<void> => {
  const client = createCfRestClient(run.account, run.config, run.dryRun);
  await client.attachDomain(run.projectName, run.domain);
  const deadline = Date.now() + (run.config.infrastructure.liveness_check_timeout_seconds ?? 30) * 5 * 1000;
  do {
    const status = await client.domainStatus(run.projectName, run.domain);
    if (status === "active" || run.dryRun) return;
    await Bun.sleep(15000);
  } while (Date.now() < deadline);
  halt("CF_CUSTOM_DOMAIN_FAILED", "custom domain did not become active", "connectors/cf-custom-domain", { domain: run.domain });
};
