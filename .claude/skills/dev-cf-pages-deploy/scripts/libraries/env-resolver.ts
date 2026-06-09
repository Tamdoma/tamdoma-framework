import { NetworkConfig, ResolvedCloudflareAccount } from "./contracts";
import { halt } from "./halt-codes";
import { readSecret } from "../../../_shared/libraries/secret-env";

export const resolveAccount = (entry: NetworkConfig["infrastructure"]["cf_hosting_pool"][number]): ResolvedCloudflareAccount => {
  const accountId = readSecret(entry.account_id_env);
  const apiToken = readSecret(entry.api_token_env);
  const resolvedAccountId = accountId.ok ? accountId.value : halt("MISSING_ENV", entry.account_id_env, "validation/preflight", { env_var: entry.account_id_env });
  const resolvedApiToken = apiToken.ok ? apiToken.value : halt("MISSING_ENV", entry.api_token_env, "validation/preflight", { env_var: entry.api_token_env });
  return {
    ...entry,
    resolved_account_id: resolvedAccountId,
    resolved_api_token: resolvedApiToken,
  };
};
