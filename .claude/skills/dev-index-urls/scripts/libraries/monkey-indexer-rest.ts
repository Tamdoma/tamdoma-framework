import { resolveSecret } from "../../../_shared/libraries/secret-env";
import {
  IndexerHalt,
  IndexerHaltCode,
  IndexerTransport,
  JsonRecord,
  JsonValue,
  RequestSummary,
  createIndexerTransport,
  parseJsonBody,
  requireNumber,
  requireString,
  requireStringArray,
  toRecord,
} from "./indexer-transport";

export type { IndexerHalt, IndexerHaltCode, JsonValue, RequestSummary } from "./indexer-transport";

export type MonkeyRateLimit = {
  remaining_minute: number | null;
  remaining_day: number | null;
};

export type MonkeyIndexerMe = {
  credits: {
    balance: number;
    reserved: number;
    available: number;
  };
  rate_limit: MonkeyRateLimit;
  token?: {
    expires_at: string | null;
  };
};

export type MonkeyIndexerSubmit = {
  submitted: number;
  rejected: number;
  invalid_urls: string[];
  tracking_ids: string[];
  credits_remaining: number;
};

export type MonkeyIndexerRestClient = {
  me(): Promise<MonkeyIndexerMe>;
  submit(urls: string[]): Promise<MonkeyIndexerSubmit>;
};

const baseUrl = "https://monkeyindexer.com/api/v1";

const haltCodeFor = (status: number, data: JsonValue): IndexerHaltCode => {
  if (status === 401) return "INVALID_API_KEY";
  if (status === 402) return "INSUFFICIENT_CREDITS";
  if (status === 405) return "METHOD_NOT_ALLOWED";
  if (status === 422) return "INVALID_INPUT";
  if (status === 429) return "RATE_LIMITED";
  if (status === 503) {
    const record = data !== null && typeof data === "object" && !Array.isArray(data) ? data : {};
    return record.error_code === "indexing_paused" ? "INDEXING_PAUSED" : "SERVER_ERROR";
  }
  return "SERVER_ERROR";
};

const parseEnvelope = (body: string, status: number, request: RequestSummary): { message: string; data: JsonValue } => {
  const envelope = toRecord(parseJsonBody(body, status, request), "envelope", status, body, request);
  const success = envelope.success;
  if (typeof success !== "boolean") throw new IndexerHalt("SERVER_ERROR", status, `envelope.success: expected boolean; response_body=${body}`, request);
  const message = requireString(envelope.message, "envelope.message", status, body, request);
  if (!Object.hasOwn(envelope, "data")) throw new IndexerHalt("SERVER_ERROR", status, `envelope.data: missing; response_body=${body}`, request);
  return { message, data: envelope.data };
};

const optionalCount = (value: JsonValue | undefined, context: string, status: number, body: string, request: RequestSummary): number | null =>
  value === undefined ? null : requireNumber(value, context, status, body, request);

const parseMe = (data: JsonValue, status: number, body: string, request: RequestSummary): MonkeyIndexerMe => {
  const record = toRecord(data, "data", status, body, request);
  const credits = toRecord(record.credits, "data.credits", status, body, request);
  const token = record.token === undefined ? undefined : toRecord(record.token, "data.token", status, body, request);
  const rateLimit = record.rate_limit === undefined ? undefined : toRecord(record.rate_limit, "data.rate_limit", status, body, request);
  return {
    credits: {
      balance: requireNumber(credits.balance, "data.credits.balance", status, body, request),
      reserved: requireNumber(credits.reserved, "data.credits.reserved", status, body, request),
      available: requireNumber(credits.available, "data.credits.available", status, body, request),
    },
    rate_limit: {
      remaining_minute: rateLimit === undefined ? null : optionalCount(rateLimit.remaining_minute, "data.rate_limit.remaining_minute", status, body, request),
      remaining_day: rateLimit === undefined ? null : optionalCount(rateLimit.remaining_day, "data.rate_limit.remaining_day", status, body, request),
    },
    ...(token === undefined ? {} : { token: { expires_at: token.expires_at === null ? null : requireString(token.expires_at, "data.token.expires_at", status, body, request) } }),
  };
};

const parseSubmit = (data: JsonValue, status: number, body: string, request: RequestSummary): MonkeyIndexerSubmit => {
  const record = toRecord(data, "data", status, body, request);
  return {
    submitted: requireNumber(record.submitted, "data.submitted", status, body, request),
    rejected: requireNumber(record.rejected, "data.rejected", status, body, request),
    invalid_urls: requireStringArray(record.invalid_urls, "data.invalid_urls", status, body, request),
    tracking_ids: requireStringArray(record.tracking_ids, "data.tracking_ids", status, body, request),
    credits_remaining: requireNumber(record.credits_remaining, "data.credits_remaining", status, body, request),
  };
};

export const createMonkeyIndexerRestClient = (retries = 2): MonkeyIndexerRestClient => {
  const apiKey = resolveSecret("MONKEY_INDEXER_API_KEY", ".env");
  const transport: IndexerTransport = createIndexerTransport(baseUrl, (key) => ({ Authorization: `Bearer ${key}` }), apiKey, retries);

  const call = async <T>(
    method: "GET" | "POST",
    path: string,
    body: JsonValue | undefined,
    parse: (data: JsonValue, status: number, redactedBody: string, request: RequestSummary) => T,
  ): Promise<T> => {
    const summary: RequestSummary = { method, path, ...(body === undefined ? {} : { body }) };
    const response = await transport(method, path, body);
    if (response.status < 200 || response.status > 299) {
      const parsed = parseEnvelope(response.body, response.status, summary);
      throw new IndexerHalt(haltCodeFor(response.status, parsed.data), response.status, response.body, summary);
    }
    const envelope = parseEnvelope(response.body, response.status, summary);
    return parse(envelope.data, response.status, response.body, summary);
  };

  return {
    me(): Promise<MonkeyIndexerMe> {
      return call("GET", "/me", undefined, parseMe);
    },
    submit(urls: string[]): Promise<MonkeyIndexerSubmit> {
      return call("POST", "/submit", { urls }, parseSubmit);
    },
  };
};
