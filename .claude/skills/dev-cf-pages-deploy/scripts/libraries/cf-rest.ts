import { NetworkConfig, ResolvedCloudflareAccount } from "./contracts";
import { halt } from "./halt-codes";
import { redact } from "../../../_shared/libraries/secret-env";

export type CfRestClient = {
  attachDomain(projectName: string, domain: string): Promise<void>;
  domainStatus(projectName: string, domain: string): Promise<string>;
};

type CfResponse<T> = {
  success: boolean;
  result: T;
  errors?: Array<{ code: number; message: string }>;
};

const quotaExhausted = (value: string): boolean =>
  /quota|too many pages projects|project limit/i.test(value);

export const createCfRestClient = (
  account: ResolvedCloudflareAccount,
  config: NetworkConfig,
  dryRun: boolean,
): CfRestClient => {
  const retries = config.infrastructure.cf_api_max_retries ?? 5;
  const initialBackoff = config.infrastructure.cf_api_initial_backoff_seconds ?? 2;
  const maxBackoff = config.infrastructure.cf_api_max_backoff_seconds ?? 60;

  const request = async <T>(path: string, init: RequestInit, phase: string): Promise<CfResponse<T>> => {
    if (dryRun) return { success: true, result: {} as T };
    let lastBody = "";
    for (let attempt = 0; attempt <= retries; attempt += 1) {
      const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account.resolved_account_id}${path}`, {
        ...init,
        headers: {
          Authorization: `Bearer ${account.resolved_api_token}`,
          "Content-Type": "application/json",
        },
      });
      const body = await response.text();
      lastBody = redact(body);
      if (response.ok) return JSON.parse(lastBody) as CfResponse<T>;
      if (quotaExhausted(body)) halt("CF_ACCOUNT_QUOTA_EXHAUSTED", lastBody, phase, { status: response.status });
      if (response.status === 429) {
        if (attempt === retries) halt("CF_API_RATE_LIMIT_EXCEEDED", lastBody, phase, { status: response.status });
        const retryAfter = Number(response.headers.get("Retry-After") ?? initialBackoff);
        await Bun.sleep(Math.min(retryAfter, maxBackoff) * 1000);
      } else if (response.status >= 500 && attempt < retries) {
        await Bun.sleep(Math.min(initialBackoff * 2 ** attempt, maxBackoff) * 1000);
      } else {
        halt("CF_CUSTOM_DOMAIN_FAILED", lastBody, phase, { status: response.status });
      }
    }
    halt("CF_CUSTOM_DOMAIN_FAILED", lastBody, phase);
    throw new Error("unreachable");
  };

  return {
    async attachDomain(projectName: string, domain: string): Promise<void> {
      const response = await request<Record<string, unknown>>(
        `/pages/projects/${projectName}/domains`,
        { method: "POST", body: JSON.stringify({ name: domain }) },
        "connectors/cf-custom-domain",
      );
      const errors = JSON.stringify(response.errors ?? []);
      if (quotaExhausted(errors)) halt("CF_ACCOUNT_QUOTA_EXHAUSTED", redact(errors), "connectors/cf-custom-domain");
      if (!response.success) halt("CF_CUSTOM_DOMAIN_FAILED", redact(errors), "connectors/cf-custom-domain");
    },
    async domainStatus(projectName: string, domain: string): Promise<string> {
      const response = await request<{ status?: string }>(
        `/pages/projects/${projectName}/domains/${domain}`,
        { method: "GET" },
        "connectors/cf-custom-domain",
      );
      return response.result.status ?? "unknown";
    },
  };
};
