import { resolveSecret } from "../../../_shared/libraries/secret-env";
import {
  IndexerHalt,
  IndexerHaltCode,
  JsonValue,
  RequestSummary,
  createIndexerTransport,
  parseJsonBody,
  requireNumber,
  requireString,
  toRecord,
} from "./indexer-transport";

export type PrimeIndexerRestClient = {
  balance(): Promise<number>;
  createProject(name: string, urls: string[]): Promise<{ projectId: string; creditsDeducted: number }>;
};

const baseUrl = "https://app.primeindexer.com/api/v1";

const haltCodeFor = (status: number): IndexerHaltCode => {
  if (status === 401) return "INVALID_API_KEY";
  if (status === 402) return "INSUFFICIENT_CREDITS";
  if (status === 405) return "METHOD_NOT_ALLOWED";
  if (status === 422) return "INVALID_INPUT";
  if (status === 429) return "RATE_LIMITED";
  return "SERVER_ERROR";
};

export const createPrimeIndexerRestClient = (retries = 2): PrimeIndexerRestClient => {
  const apiKey = resolveSecret("PRIMEINDEXER_API_KEY", ".env");
  const transport = createIndexerTransport(baseUrl, (key) => ({ "x-api-key": key }), apiKey, retries);

  return {
    async balance(): Promise<number> {
      const summary: RequestSummary = { method: "GET", path: "/balance" };
      const response = await transport("GET", "/balance", undefined);
      if (response.status < 200 || response.status > 299) {
        throw new IndexerHalt(haltCodeFor(response.status), response.status, response.body, summary);
      }
      const record = toRecord(parseJsonBody(response.body, response.status, summary), "balance", response.status, response.body, summary);
      return requireNumber(record.balance, "balance.balance", response.status, response.body, summary);
    },
    async createProject(name: string, urls: string[]): Promise<{ projectId: string; creditsDeducted: number }> {
      const body: JsonValue = { name, urls, googleIndexing: true, bingIndexing: false };
      const summary: RequestSummary = { method: "POST", path: "/projects", body };
      const response = await transport("POST", "/projects", body);
      if (response.status < 200 || response.status > 299) {
        throw new IndexerHalt(haltCodeFor(response.status), response.status, response.body, summary);
      }
      const record = toRecord(parseJsonBody(response.body, response.status, summary), "project", response.status, response.body, summary);
      return {
        projectId: requireString(record.projectId, "project.projectId", response.status, response.body, summary),
        creditsDeducted: requireNumber(record.creditsDeducted, "project.creditsDeducted", response.status, response.body, summary),
      };
    },
  };
};
