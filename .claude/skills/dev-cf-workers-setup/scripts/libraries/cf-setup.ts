import { CfTransportError, requestCf } from "../../../_shared/libraries/cf-transport";
import { halt } from "./setup-halt-codes";

export type CfSetupClient = {
  listAccounts(): Promise<Array<{ id: string; name?: string }>>;
  listZones(accountId: string): Promise<Array<{ id: string; name: string }>>;
  listWorkerScripts(accountId: string): Promise<Array<{ id: string; tag: string }>>;
  listBuildTokens(accountId: string): Promise<Array<{ build_token_uuid: string; build_token_name?: string }>>;
};

const rootBaseUrl = "https://api.cloudflare.com/client/v4";

const mapTransport = async <T>(operation: string, thunk: () => Promise<T>): Promise<T> => {
  try {
    return await thunk();
  } catch (error) {
    if (!(error instanceof CfTransportError)) throw error;
    halt("PROVIDER_ACCESS_FAILED", error.body, operation, error.status === null ? {} : { status: error.status });
  }
};

export const createCfSetupClient = (apiToken: string, dryRun: boolean): CfSetupClient => ({
  async listAccounts(): Promise<Array<{ id: string; name?: string }>> {
    const response = await mapTransport("connectors/cf-account-list", async () =>
      await requestCf<Array<{ id: string; name?: string }>>({
        auth: { apiToken, baseUrl: rootBaseUrl },
        path: "/accounts",
        init: { method: "GET" },
        operation: "connectors/cf-account-list",
        dryRun,
        dryRunResult: [{ id: "dry-run-account", name: "dry run account" }],
      }));
    return response.result;
  },
  async listZones(accountId: string): Promise<Array<{ id: string; name: string }>> {
    const response = await mapTransport("connectors/cf-zone-list", async () =>
      await requestCf<Array<{ id: string; name: string }>>({
        auth: { apiToken, baseUrl: rootBaseUrl },
        path: `/zones?account.id=${encodeURIComponent(accountId)}`,
        init: { method: "GET" },
        operation: "connectors/cf-zone-list",
        dryRun,
        dryRunResult: [{ id: "dry-run-zone", name: "smoke.example.test" }],
      }));
    return response.result;
  },
  async listWorkerScripts(accountId: string): Promise<Array<{ id: string; tag: string }>> {
    const response = await mapTransport("connectors/cf-workers-scripts", async () =>
      await requestCf<Array<{ id: string; tag: string }>>({
        auth: { apiToken, baseUrl: `${rootBaseUrl}/accounts/${accountId}` },
        path: "/workers/scripts",
        init: { method: "GET" },
        operation: "connectors/cf-workers-scripts",
        dryRun,
        dryRunResult: [{ id: "dry-run-worker", tag: "dry-run-worker-tag" }],
      }));
    return response.result;
  },
  async listBuildTokens(accountId: string): Promise<Array<{ build_token_uuid: string; build_token_name?: string }>> {
    const response = await mapTransport("connectors/cf-builds-tokens", async () =>
      await requestCf<Array<{ build_token_uuid: string; build_token_name?: string }>>({
        auth: { apiToken, baseUrl: `${rootBaseUrl}/accounts/${accountId}` },
        path: "/builds/tokens",
        init: { method: "GET" },
        operation: "connectors/cf-builds-tokens",
        dryRun,
        dryRunResult: [{ build_token_uuid: "dry-run-build-token", build_token_name: "dry-run" }],
      }));
    return response.result;
  },
});
