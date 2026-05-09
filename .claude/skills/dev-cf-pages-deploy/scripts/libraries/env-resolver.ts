import { NetworkConfig, ResolvedCloudflareAccount } from "./contracts";
import { halt } from "./halt-codes";
import { registerSecret } from "./redact";

export const resolveAccount = (entry: NetworkConfig["infrastructure"]["cf_hosting_pool"][number]): ResolvedCloudflareAccount => {
  const resolvedAccountId = process.env[entry.account_id_env] ?? halt("MISSING_ENV", entry.account_id_env, "validation/preflight", { env_var: entry.account_id_env });
  const resolvedApiToken = process.env[entry.api_token_env] ?? halt("MISSING_ENV", entry.api_token_env, "validation/preflight", { env_var: entry.api_token_env });
  registerSecret(resolvedApiToken);
  return {
    ...entry,
    resolved_account_id: resolvedAccountId,
    resolved_api_token: resolvedApiToken,
  };
};
