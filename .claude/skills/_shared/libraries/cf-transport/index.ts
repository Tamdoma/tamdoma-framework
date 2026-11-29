import { redact, registerSecret } from "../secret-env";

export { cloudflareTransport, pinnedFetch, queryDns } from "./transport";
export type { CloudflareTransport, DohOutcome, DohQueryInput, DohQueryResult, DohResolverOutcome } from "./transport";

export type CfTransportAuth = {
  apiToken: string;
  baseUrl: string;
};

export type CfTransportErrorKind = "rate_limit" | "quota" | "api_error" | "http";

export class CfTransportError extends Error {
  readonly kind: CfTransportErrorKind;
  readonly status: number | null;
  readonly body: string;
  readonly operation: string;

  constructor(kind: CfTransportErrorKind, body: string, operation: string, status: number | null = null) {
    super(`Cloudflare ${kind} during ${operation}: ${body}`);
    this.name = "CfTransportError";
    this.kind = kind;
    this.status = status;
    this.body = body;
    this.operation = operation;
  }
}

export type CfResultInfo = {
  page?: number;
  per_page?: number;
  count?: number;
  total_count?: number;
  total_pages?: number;
  cursor?: string;
};

export type CfEnvelope<T> = {
  success: boolean;
  result: T;
  errors?: Array<{ code: number; message: string }>;
  result_info?: CfResultInfo;
};

export type CfRequestInput<T> = {
  auth: CfTransportAuth;
  path: string;
  init: RequestInit;
  operation: string;
  dryRun: boolean;
  dryRunResult: T;
  retries?: number;
  initialBackoffSeconds?: number;
  maxBackoffSeconds?: number;
  sleep?: (milliseconds: number) => Promise<void>;
};

export const quotaExhausted = (value: string): boolean =>
  /quota|too many workers|worker limit|script limit/i.test(value);

const defaultSleep = async (milliseconds: number): Promise<void> => {
  await Bun.sleep(milliseconds);
};

const retryAfterSeconds = (response: Response, fallback: number): number =>
  Number(response.headers.get("Retry-After") ?? fallback);

const parseEnvelope = <T>(body: string, operation: string, status: number): CfEnvelope<T> => {
  try {
    return JSON.parse(body) as CfEnvelope<T>;
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    throw new CfTransportError("api_error", redact(body), operation, status);
  }
};

export const requestCf = async <T>({
  auth,
  path,
  init,
  operation,
  dryRun,
  dryRunResult,
  retries = 5,
  initialBackoffSeconds = 2,
  maxBackoffSeconds = 60,
  sleep = defaultSleep,
}: CfRequestInput<T>): Promise<CfEnvelope<T>> => {
  registerSecret(auth.apiToken);
  if (dryRun) return { success: true, result: dryRunResult, result_info: { page: 1, total_pages: 1 } };

  let lastBody = "";
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const response = await fetch(`${auth.baseUrl}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${auth.apiToken}`,
        "Content-Type": "application/json",
      },
    });
    const body = await response.text();
    lastBody = redact(body);

    if (response.ok) {
      const payload = parseEnvelope<T>(body, operation, response.status);
      if (!payload.success) {
        const errors = redact(JSON.stringify(payload.errors ?? []));
        throw new CfTransportError(quotaExhausted(errors) ? "quota" : "api_error", errors, operation, response.status);
      }
      return payload;
    }

    if (quotaExhausted(body)) throw new CfTransportError("quota", lastBody, operation, response.status);
    if (response.status === 429) {
      if (attempt === retries) throw new CfTransportError("rate_limit", lastBody, operation, response.status);
      await sleep(Math.min(retryAfterSeconds(response, initialBackoffSeconds), maxBackoffSeconds) * 1000);
    } else if (response.status >= 500 && attempt < retries) {
      await sleep(Math.min(initialBackoffSeconds * 2 ** attempt, maxBackoffSeconds) * 1000);
    } else {
      throw new CfTransportError("http", lastBody, operation, response.status);
    }
  }

  throw new CfTransportError("http", lastBody, operation);
};
