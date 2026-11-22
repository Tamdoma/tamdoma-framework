// Authenticated calls to Google's Tag Manager, Analytics Admin and Search
// Console APIs with one OAuth refresh token from the project-root .env (Bun
// loads it; shell curl never sees it). Tag Manager allows 0.25 requests per
// second per project, so its calls are spaced 4.2 seconds apart. Rate-limit and
// server errors retry with a warning, then raise with the full request and
// response context.

import { redact, registerSecret, resolveSecret } from "../secret-env";

export type JsonScalar = string | number | boolean | null;
export type JsonValue = JsonScalar | JsonValue[] | { [key: string]: JsonValue };
export type JsonObject = { [key: string]: JsonValue };

export type GoogleHaltCode = "OAUTH_REFRESH_FAILED" | "GOOGLE_API_ERROR";

export class GoogleApiHalt extends Error {
  readonly code: GoogleHaltCode;
  readonly method: string;
  readonly url: string;
  readonly status: number;
  readonly body: string;

  constructor(code: GoogleHaltCode, method: string, url: string, status: number, body: string) {
    super(redact(`${code}: ${method} ${url} status=${status} body=${body}`));
    this.name = "GoogleApiHalt";
    this.code = code;
    this.method = method;
    this.url = url;
    this.status = status;
    this.body = redact(body);
  }
}

export type GoogleResponse = { status: number; json: JsonObject };

export type GoogleClient = {
  // OAuth scopes the refresh token was granted (from the token response).
  scopes: readonly string[];
  // Resolves for 2xx and for any status in `accepted` (e.g. 404 "no live
  // version", 409 "already exists"); every other status raises GoogleApiHalt.
  request: (method: "GET" | "POST" | "DELETE", url: string, body?: JsonObject, accepted?: number[]) => Promise<GoogleResponse>;
};

export type GoogleClientDeps = {
  fetch: (url: string, init: RequestInit) => Promise<Response>;
  sleep: (ms: number) => Promise<void>;
  warn: (event: string, fields: Record<string, JsonScalar>) => void;
};

export const GOOGLE_OAUTH_ENV_NAMES = ["GOOGLE_OAUTH_CLIENT_ID", "GOOGLE_OAUTH_CLIENT_SECRET", "GOOGLE_OAUTH_REFRESH_TOKEN"] as const;

export const TOKEN_URL = "https://oauth2.googleapis.com/token";
const TAG_MANAGER_HOST = "tagmanager.googleapis.com";
const TAG_MANAGER_SPACING_MS = 4_200;
const RETRY_WAIT_MS = 30_000;
const MAX_RETRIES = 3;
const RATE_REASONS = new Set(["rateLimitExceeded", "userRateLimitExceeded", "quotaExceeded", "RATE_LIMIT_EXCEEDED"]);
// fetch rejects with TypeError when the connection fails (DNS, reset, TLS)
// and with a TimeoutError when REQUEST_TIMEOUT_MS passes without a response.
const NETWORK_STATUS = 0;
const REQUEST_TIMEOUT_MS = 60_000;
const isNetworkFailure = (error: Error): boolean => error instanceof TypeError || error.name === "TimeoutError";

export const defaultDeps: GoogleClientDeps = {
  fetch: (url, init) => fetch(url, init),
  sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  warn: (event, fields) => console.warn(JSON.stringify({ level: "warn", event, ...fields })),
};

const parseBody = (text: string): JsonObject => {
  if (text.trim() === "") return {};
  const parsed = JSON.parse(text) as JsonValue;
  return parsed !== null && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : { value: parsed };
};

// 429, 5xx, or a 403 whose Google error reason is a rate or quota reason
// (Tag Manager reports its per-project limit as 403).
export const isRetryable = (status: number, body: string): boolean => {
  if (status === 429 || status >= 500) return true;
  if (status !== 403) return false;
  const reasons = [...body.matchAll(/"reason"\s*:\s*"([^"]+)"/g)].map((match) => match[1]);
  return reasons.some((reason) => RATE_REASONS.has(reason)) || body.includes("RESOURCE_EXHAUSTED");
};

type Sent = { status: number; ok: boolean; text: string };

// One HTTP exchange with retry: connection failures, 429, 5xx and 403 rate
// reasons retry with a warning, then raise with the last status and body.
const exchange = async (
  deps: GoogleClientDeps,
  code: GoogleHaltCode,
  method: string,
  url: string,
  send: () => Promise<Response>,
  accepted: number[],
): Promise<Sent> => {
  for (let attempt = 0; ; attempt += 1) {
    const sent: Sent = await send().then(
      async (response) => ({ status: response.status, ok: response.ok, text: await response.text() }),
      (error: Error) => {
        if (!isNetworkFailure(error)) throw error;
        return { status: NETWORK_STATUS, ok: false, text: error.message };
      },
    );
    if (sent.ok || accepted.includes(sent.status)) return sent;
    const retryable = sent.status === NETWORK_STATUS || isRetryable(sent.status, sent.text);
    if (!retryable || attempt === MAX_RETRIES) throw new GoogleApiHalt(code, method, url, sent.status, sent.text);
    deps.warn("google_api_retry", { method, url, status: sent.status, attempt: attempt + 1, wait_ms: RETRY_WAIT_MS });
    await deps.sleep(RETRY_WAIT_MS);
  }
};

export type GrantedToken = { accessToken: string; scopes: string[] };

export const refreshAccessToken = async (deps: GoogleClientDeps): Promise<GrantedToken> => {
  const form = new URLSearchParams({
    client_id: resolveSecret("GOOGLE_OAUTH_CLIENT_ID"),
    client_secret: resolveSecret("GOOGLE_OAUTH_CLIENT_SECRET"),
    refresh_token: resolveSecret("GOOGLE_OAUTH_REFRESH_TOKEN"),
    grant_type: "refresh_token",
  });
  const sent = await exchange(deps, "OAUTH_REFRESH_FAILED", "POST", TOKEN_URL, () => deps.fetch(TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: form.toString(),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  }), []);
  const body = parseBody(sent.text);
  const token = body.access_token;
  if (typeof token !== "string" || token === "") {
    throw new GoogleApiHalt("OAUTH_REFRESH_FAILED", "POST", TOKEN_URL, sent.status, "response has no access_token");
  }
  registerSecret(token);
  return { accessToken: token, scopes: typeof body.scope === "string" ? body.scope.split(" ").filter((scope) => scope !== "") : [] };
};

export const createGoogleClient = async (deps: GoogleClientDeps = defaultDeps): Promise<GoogleClient> => {
  const granted = await refreshAccessToken(deps);
  let nextTagManagerSlot = Number.NEGATIVE_INFINITY;

  const send = async (method: string, url: string, body: JsonObject | undefined): Promise<Response> => {
    if (new URL(url).host === TAG_MANAGER_HOST) {
      // The slot is reserved before sleeping, so concurrent callers queue.
      const slot = Math.max(Date.now(), nextTagManagerSlot);
      nextTagManagerSlot = slot + TAG_MANAGER_SPACING_MS;
      const wait = slot - Date.now();
      if (wait > 0) await deps.sleep(wait);
    }
    return deps.fetch(url, {
      method,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      headers: { authorization: `Bearer ${granted.accessToken}`, ...(body === undefined ? {} : { "content-type": "application/json" }) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  };

  const request: GoogleClient["request"] = async (method, url, body, accepted = []) => {
    const sent = await exchange(deps, "GOOGLE_API_ERROR", method, url, () => send(method, url, body), accepted);
    return { status: sent.status, json: parseBody(sent.text) };
  };

  return { scopes: granted.scopes, request };
};
