import { DeployAccountsRegistry, ProjectDeployConfig, ResolvedCloudflareAccount } from "./contracts";
import { halt } from "./halt-codes";
import { readSecret } from "../../../_shared/libraries/secret-env";

export const resolveAccount = (registry: DeployAccountsRegistry, config: ProjectDeployConfig): ResolvedCloudflareAccount => {
  const entry = registry.accounts.find((account) => account.label === config.account_label) ?? halt("INVALID_CONFIG", "account_label not found in deploy registry", "validation/preflight", { account_label: config.account_label });
  const accountId = readSecret(entry.cf_account_id_env);
  const apiToken = readSecret(entry.cf_api_token_env);
  const resolvedAccountId = accountId.ok ? accountId.value : halt("MISSING_ENV", entry.cf_account_id_env, "validation/preflight", { env_var: entry.cf_account_id_env });
  const resolvedApiToken = apiToken.ok ? apiToken.value : halt("MISSING_ENV", entry.cf_api_token_env, "validation/preflight", { env_var: entry.cf_api_token_env });
  const resolvedBuildTokenUuid = entry.build_token_uuid_env === undefined
    ? null
    : (() => {
      const buildTokenUuid = readSecret(entry.build_token_uuid_env);
      return buildTokenUuid.ok
        ? buildTokenUuid.value
        : halt("MISSING_ENV", entry.build_token_uuid_env, "validation/preflight", { env_var: entry.build_token_uuid_env });
    })();
  return {
    ...entry,
    resolved_account_id: resolvedAccountId,
    resolved_api_token: resolvedApiToken,
    resolved_build_token_uuid: resolvedBuildTokenUuid,
  };
};
