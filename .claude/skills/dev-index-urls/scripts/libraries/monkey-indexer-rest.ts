import { redact, resolveSecret } from "../../../_shared/libraries/secret-env";

export type MonkeyIndexerHaltCode =
  | "MISSING_ENV"
  | "HEALTH_PREFLIGHT_FAILED"
  | "INSUFFICIENT_CREDITS"
  | "INVALID_API_KEY"
  | "PARTIAL_REJECT"
  | "INVALID_INPUT"
  | "METHOD_NOT_ALLOWED"
  | "RATE_LIMITED"
  | "SERVER_ERROR"
  | "INDEXING_PAUSED";

export type JsonScalar = string | number | boolean | null;
export type JsonValue = JsonScalar | JsonValue[] | { [key: string]: JsonValue };
type JsonRecord = { [key: string]: JsonValue };

export type RateLimitSnapshot = {
  remaining_minute: number;
  remaining_hour: number;
  remaining_day: number;
  reset_minute_seconds: number;
  reset_hour_seconds: number;
  reset_day_seconds: number;
};

export type RequestSummary = {
  method: "GET" | "POST";
  path: string;
  body?: JsonValue;
};

export type PartialSubmit = {
  submitted: string[];
  credits_remaining: number | null;
};

export class MonkeyIndexerHalt extends Error {
  readonly code: MonkeyIndexerHaltCode;
  readonly status: number | null;
  readonly body: string;
  readonly request: RequestSummary;
  readonly partialSubmit?: PartialSubmit;

  constructor(code: MonkeyIndexerHaltCode, status: number | null, body: string, request: RequestSummary, partialSubmit?: PartialSubmit) {
    super(`${code}: status=${status ?? "n/a"} body=${body}`);
    this.name = "MonkeyIndexerHalt";
    this.code = code;
    this.status = status;
    this.body = body;
    this.request = request;
    this.partialSubmit = partialSubmit;
  }
}

export type RestResult<T> = {
  data: T;
  message: string;
  rateLimit: RateLimitSnapshot;
};

export type MonkeyIndexerMe = {
  credits: {
    balance: number;
    reserved: number;
    available: number;
  };
  token?: {
    expires_at: string;
  };
};

export type MonkeyIndexerSubmit = {
  submitted: string[];
  rejected: string[];
  invalid_urls: string[];
  tracking_ids: string[];
  credits_remaining: number;
};

export type MonkeyIndexerRestClient = {
  health(): Promise<RestResult<JsonRecord>>;
  me(): Promise<RestResult<MonkeyIndexerMe>>;
  submit(urls: string[]): Promise<RestResult<MonkeyIndexerSubmit>>;
  submissions(query?: Record<string, string>): Promise<RestResult<JsonRecord>>;
};

const baseUrl = "https://api.monkeyindexer.com/v1";
const defaultRateLimit: RateLimitSnapshot = {
  remaining_minute: Number.MAX_SAFE_INTEGER,
  remaining_hour: Number.MAX_SAFE_INTEGER,
  remaining_day: Number.MAX_SAFE_INTEGER,
  reset_minute_seconds: 60,
  reset_hour_seconds: 3600,
  reset_day_seconds: 86400,
};

const toRecord = (value: JsonValue, context: string, status: number, body: string, request: RequestSummary): JsonRecord => {
  if (value !== null && typeof value === "object" && !Array.isArray(value)) return value;
  throw new MonkeyIndexerHalt("SERVER_ERROR", status, `${context}: expected object; response_body=${body}`, request);
};

const requireString = (value: JsonValue, context: string, status: number, body: string, request: RequestSummary): string => {
  if (typeof value === "string") return value;
  throw new MonkeyIndexerHalt("SERVER_ERROR", status, `${context}: expected string; response_body=${body}`, request);
};

const requireNumber = (value: JsonValue, context: string, status: number, body: string, request: RequestSummary): number => {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  throw new MonkeyIndexerHalt("SERVER_ERROR", status, `${context}: expected number; response_body=${body}`, request);
};

const requireStringArray = (value: JsonValue, context: string, status: number, body: string, request: RequestSummary): string[] => {
  if (Array.isArray(value) && value.every((entry): entry is string => typeof entry === "string")) return value;
  throw new MonkeyIndexerHalt("SERVER_ERROR", status, `${context}: expected string array; response_body=${body}`, request);
};

const parseJsonBody = (body: string, status: number, request: RequestSummary): JsonValue => {
  try {
    return JSON.parse(body) as JsonValue;
  } catch (error) {
    if (error instanceof SyntaxError) throw new MonkeyIndexerHalt("SERVER_ERROR", status, `malformed JSON; response_body=${body}`, request);
    throw error;
  }
};

const parseEnvelope = (body: string, status: number, request: RequestSummary): { message: string; data: JsonValue } => {
  const envelope = toRecord(parseJsonBody(body, status, request), "envelope", status, body, request);
  const success = envelope.success;
  if (typeof success !== "boolean") throw new MonkeyIndexerHalt("SERVER_ERROR", status, `envelope.success: expected boolean; response_body=${body}`, request);
  const message = requireString(envelope.message, "envelope.message", status, body, request);
  if (!Object.hasOwn(envelope, "data")) throw new MonkeyIndexerHalt("SERVER_ERROR", status, `envelope.data: missing; response_body=${body}`, request);
  return { message, data: envelope.data };
};

const parseRateLimit = (headers: Headers): RateLimitSnapshot => {
  const numberHeader = (name: string, fallback: number): number => {
    const raw = headers.get(name);
    if (raw === null) return fallback;
    const value = Number(raw);
    return Number.isFinite(value) ? value : fallback;
  };
  return {
    remaining_minute: numberHeader("X-RateLimit-Remaining-Minute", defaultRateLimit.remaining_minute),
    remaining_hour: numberHeader("X-RateLimit-Remaining-Hour", defaultRateLimit.remaining_hour),
    remaining_day: numberHeader("X-RateLimit-Remaining-Day", defaultRateLimit.remaining_day),
    reset_minute_seconds: numberHeader("X-RateLimit-Reset-Minute", defaultRateLimit.reset_minute_seconds),
    reset_hour_seconds: numberHeader("X-RateLimit-Reset-Hour", defaultRateLimit.reset_hour_seconds),
    reset_day_seconds: numberHeader("X-RateLimit-Reset-Day", defaultRateLimit.reset_day_seconds),
  };
};

const partialSubmitFrom = (data: JsonValue): PartialSubmit | undefined => {
  const record = data !== null && typeof data === "object" && !Array.isArray(data) ? data : undefined;
  if (record === undefined) return undefined;
  const submitted = record.submitted;
  const creditsRemaining = record.credits_remaining;
  return Array.isArray(submitted) && submitted.every((entry): entry is string => typeof entry === "string")
    ? { submitted, credits_remaining: typeof creditsRemaining === "number" ? creditsRemaining : null }
    : undefined;
};

const haltCodeFor = (status: number, data: JsonValue): MonkeyIndexerHaltCode => {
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

const shouldRetry = (status: number): boolean => status === 429 || status === 500 || status === 503;

const sleepFor = async (response: Response, attempt: number): Promise<void> => {
  const retryAfter = Number(response.headers.get("Retry-After") ?? attempt + 1);
  await Bun.sleep(Math.min(Number.isFinite(retryAfter) ? retryAfter : attempt + 1, 5) * 1000);
};

const parseMe = (data: JsonValue, status: number, body: string, request: RequestSummary): MonkeyIndexerMe => {
  const record = toRecord(data, "data", status, body, request);
  const credits = toRecord(record.credits, "data.credits", status, body, request);
  const token = record.token === undefined ? undefined : toRecord(record.token, "data.token", status, body, request);
  return {
    credits: {
      balance: requireNumber(credits.balance, "data.credits.balance", status, body, request),
      reserved: requireNumber(credits.reserved, "data.credits.reserved", status, body, request),
      available: requireNumber(credits.available, "data.credits.available", status, body, request),
    },
    ...(token === undefined ? {} : { token: { expires_at: requireString(token.expires_at, "data.token.expires_at", status, body, request) } }),
  };
};

const parseSubmit = (data: JsonValue, status: number, body: string, request: RequestSummary): MonkeyIndexerSubmit => {
  const record = toRecord(data, "data", status, body, request);
  return {
    submitted: requireStringArray(record.submitted, "data.submitted", status, body, request),
    rejected: requireStringArray(record.rejected, "data.rejected", status, body, request),
    invalid_urls: requireStringArray(record.invalid_urls, "data.invalid_urls", status, body, request),
    tracking_ids: requireStringArray(record.tracking_ids, "data.tracking_ids", status, body, request),
    credits_remaining: requireNumber(record.credits_remaining, "data.credits_remaining", status, body, request),
  };
};

export const createMonkeyIndexerRestClient = (retries = 2): MonkeyIndexerRestClient => {
  const apiKey = resolveSecret("MONKEY_INDEXER_API_KEY", ".env");

  const request = async <T>(
    method: "GET" | "POST",
    path: string,
    body: JsonValue | undefined,
    auth: boolean,
    parse: (data: JsonValue, status: number, redactedBody: string, request: RequestSummary) => T,
  ): Promise<RestResult<T>> => {
    const summary: RequestSummary = { method, path, ...(body === undefined ? {} : { body }) };
    let lastHalt: MonkeyIndexerHalt | null = null;
    for (let attempt = 0; attempt <= retries; attempt += 1) {
      const response = await fetch(`${baseUrl}${path}`, {
        method,
        headers: {
          Accept: "application/json",
          ...(auth ? { Authorization: `Bearer ${apiKey}` } : {}),
          ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
      const redactedBody = redact(await response.text());
      if (response.ok) {
        const envelope = parseEnvelope(redactedBody, response.status, summary);
        return {
          data: parse(envelope.data, response.status, redactedBody, summary),
          message: envelope.message,
          rateLimit: parseRateLimit(response.headers),
        };
      }
      if (shouldRetry(response.status) && attempt < retries) {
        await sleepFor(response, attempt);
        continue;
      }
      const parsed = parseEnvelope(redactedBody, response.status, summary);
      const halt = new MonkeyIndexerHalt(haltCodeFor(response.status, parsed.data), response.status, redactedBody, summary, partialSubmitFrom(parsed.data));
      lastHalt = halt;
      throw halt;
    }
    throw lastHalt;
  };

  return {
    health(): Promise<RestResult<JsonRecord>> {
      return request("GET", "/", undefined, false, (data, status, body, summary) => toRecord(data, "data", status, body, summary));
    },
    me(): Promise<RestResult<MonkeyIndexerMe>> {
      return request("GET", "/me", undefined, true, parseMe);
    },
    submit(urls: string[]): Promise<RestResult<MonkeyIndexerSubmit>> {
      const body: JsonValue = urls.length === 1 ? { url: urls[0] } : { urls };
      return request("POST", "/submit", body, true, parseSubmit);
    },
    submissions(query: Record<string, string> = {}): Promise<RestResult<JsonRecord>> {
      const params = new URLSearchParams(query).toString();
      return request("GET", `/submissions${params.length === 0 ? "" : `?${params}`}`, undefined, true, (data, status, body, summary) => toRecord(data, "data", status, body, summary));
    },
  };
};
