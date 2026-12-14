import { redact } from "../../../_shared/libraries/secret-env";

export type IndexerHaltCode =
  | "EMPTY_URL_LIST"
  | "MISSING_ENV"
  | "INSUFFICIENT_CREDITS"
  | "INVALID_API_KEY"
  | "INVALID_INPUT"
  | "INVALID_INDEXER"
  | "APPROVAL_MISMATCH"
  | "SENT_BATCH_UNRESOLVED"
  | "NETWORK_ERROR"
  | "PARTIAL_REJECT"
  | "METHOD_NOT_ALLOWED"
  | "RATE_LIMITED"
  | "SERVER_ERROR"
  | "INDEXING_PAUSED"
  | "RECORD_UNPARSEABLE"
  | "LOCK_TIMEOUT"
  | "SITEMAP_ERROR"
  | "CSV_MISSING"
  | "CSV_STALE";

export type JsonScalar = string | number | boolean | null;
export type JsonValue = JsonScalar | JsonValue[] | { [key: string]: JsonValue };
export type JsonRecord = { [key: string]: JsonValue };

export type RequestSummary = {
  method: "GET" | "POST";
  path: string;
  body?: JsonValue;
};

export class IndexerHalt extends Error {
  readonly code: IndexerHaltCode;
  readonly status: number | null;
  readonly body: string;
  readonly request: RequestSummary;

  constructor(code: IndexerHaltCode, status: number | null, body: string, request: RequestSummary) {
    super(`${code}: status=${status ?? "n/a"} body=${body}`);
    this.name = "IndexerHalt";
    this.code = code;
    this.status = status;
    this.body = body;
    this.request = request;
  }
}

export type TransportResponse = {
  status: number;
  body: string;
  headers: Headers;
};

export type IndexerTransport = (
  method: "GET" | "POST",
  path: string,
  body: JsonValue | undefined,
) => Promise<TransportResponse>;

const sleepFor = async (response: Response, attempt: number): Promise<void> => {
  const retryAfter = Number(response.headers.get("Retry-After") ?? attempt + 1);
  await Bun.sleep(Math.min(Number.isFinite(retryAfter) ? retryAfter : attempt + 1, 5) * 1000);
};

// The one boundary both providers share: a thrown fetch or body read becomes
// a NETWORK_ERROR halt naming the method, path and redacted cause (#1013).
// GETs retry on 429 and any 5xx; a POST is sent exactly once, never follows
// a redirect, and its caller leaves the batch `sent` on any failure.
export const createIndexerTransport = (
  baseUrl: string,
  authHeader: (apiKey: string) => Record<string, string>,
  apiKey: string,
  retries = 2,
): IndexerTransport => {
  const request = async (method: "GET" | "POST", path: string, body: JsonValue | undefined): Promise<TransportResponse> => {
    const summary: RequestSummary = { method, path, ...(body === undefined ? {} : { body }) };
    for (let attempt = 0; attempt <= retries; attempt += 1) {
      let response: Response;
      let text: string;
      try {
        response = await fetch(`${baseUrl}${path}`, {
          method,
          headers: {
            Accept: "application/json",
            ...authHeader(apiKey),
            ...(body === undefined ? {} : { "Content-Type": "application/json" }),
          },
          ...(body === undefined ? {} : { body: JSON.stringify(body) }),
          ...(method === "POST" ? { redirect: "manual" as const } : {}),
        });
        text = await response.text();
      } catch (error) {
        const cause = error instanceof Error ? error.message : String(error);
        throw new IndexerHalt("NETWORK_ERROR", null, redact(`${method} ${path} failed: ${cause}`), summary);
      }
      const redactedBody = redact(text);
      const retryable = method === "GET" && (response.status === 429 || (response.status >= 500 && response.status <= 599));
      if (retryable && attempt < retries) {
        await sleepFor(response, attempt);
        continue;
      }
      return { status: response.status, body: redactedBody, headers: response.headers };
    }
    // The final attempt always returns or throws above.
    throw new Error("Unreachable: request loop exhausted without returning");
  };
  return request;
};

export const parseJsonBody = (body: string, status: number, request: RequestSummary): JsonValue => {
  try {
    return JSON.parse(body) as JsonValue;
  } catch (error) {
    if (error instanceof SyntaxError) throw new IndexerHalt("SERVER_ERROR", status, `malformed JSON; response_body=${body}`, request);
    throw error;
  }
};

export const toRecord = (value: JsonValue, context: string, status: number, body: string, request: RequestSummary): JsonRecord => {
  if (value !== null && typeof value === "object" && !Array.isArray(value)) return value;
  throw new IndexerHalt("SERVER_ERROR", status, `${context}: expected object; response_body=${body}`, request);
};

export const requireString = (value: JsonValue, context: string, status: number, body: string, request: RequestSummary): string => {
  if (typeof value === "string") return value;
  throw new IndexerHalt("SERVER_ERROR", status, `${context}: expected string; response_body=${body}`, request);
};

export const requireNumber = (value: JsonValue, context: string, status: number, body: string, request: RequestSummary): number => {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  throw new IndexerHalt("SERVER_ERROR", status, `${context}: expected number; response_body=${body}`, request);
};

export const requireStringArray = (value: JsonValue, context: string, status: number, body: string, request: RequestSummary): string[] => {
  if (Array.isArray(value) && value.every((entry): entry is string => typeof entry === "string")) return value;
  throw new IndexerHalt("SERVER_ERROR", status, `${context}: expected string array; response_body=${body}`, request);
};
