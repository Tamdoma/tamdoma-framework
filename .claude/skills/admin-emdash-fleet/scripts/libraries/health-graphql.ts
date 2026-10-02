import type { ResolvedCloudflareAccount } from "../../../dev-cf-workers-deploy/scripts/libraries/contracts";
import { CfTransportError, cloudflareTransport } from "../../../_shared/libraries/cf-transport";
import { redact, registerSecret } from "../../../_shared/libraries/secret-env";

const GRAPHQL_URL = "https://api.cloudflare.com/client/v4/graphql";

type GraphqlPayload<T> = { data: T | null; errors?: Array<{ message?: string }> };

const parse = <T>(body: string, operation: string, status: number): GraphqlPayload<T> => {
  try {
    return JSON.parse(body) as GraphqlPayload<T>;
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    throw new CfTransportError("api_error", redact(body), operation, status);
  }
};

// GraphQL responses carry {data, errors} with no Cloudflare success envelope, so requestCf does not fit (plan D6).
export const postGraphql = async <T>(account: ResolvedCloudflareAccount, query: string, variables: Record<string, unknown>, operation: string): Promise<T> => {
  registerSecret(account.resolved_api_token);
  const response = await cloudflareTransport().fetch(GRAPHQL_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${account.resolved_api_token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables }),
  });
  const body = await response.text();
  if (!response.ok) throw new CfTransportError("http", redact(body), operation, response.status);
  const payload = parse<T>(body, operation, response.status);
  if (payload.data === null || (payload.errors !== undefined && payload.errors.length > 0)) {
    throw new CfTransportError("api_error", redact(JSON.stringify(payload.errors ?? "missing data")), operation, response.status);
  }
  return payload.data;
};
