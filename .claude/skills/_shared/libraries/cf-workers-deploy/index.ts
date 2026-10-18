import { redact } from "../secret-env";
import { cloudflareTransport } from "../cf-transport";
export { quotaExhausted as workersQuotaExhausted } from "../cf-transport";

export type WorkersStaticAssetsConfig = {
  name: string;
  compatibility_date: string;
  assets: {
    directory: string;
    not_found_handling: "404-page";
    html_handling?: "drop-trailing-slash";
  };
  routes: Array<{
    pattern: string;
    custom_domain: true;
  }>;
  workers_dev: boolean;
};

export type WorkerScriptDeleteOutcome = "deleted" | "already_absent";

export type CloudflareWorkersApiResult<T> = {
  status: number;
  ok: boolean;
  bodyText: string;
  payload: T;
};

export const requestCloudflareWorkersApi = async <T>(
  input: {
    url: string;
    apiToken: string;
    method: "GET" | "DELETE";
    retries: number;
    initialBackoffSeconds: number;
    maxBackoffSeconds: number;
  },
): Promise<CloudflareWorkersApiResult<T>> => {
  let lastError: Error | null = null;
  for (let attempt = 0; attempt <= input.retries; attempt += 1) {
    try {
      const response = await cloudflareTransport().fetch(input.url, {
        method: input.method,
        headers: {
          Authorization: `Bearer ${input.apiToken}`,
          "Content-Type": "application/json",
        },
      });
      const bodyText = await response.text();
      const shouldRetry = (response.status === 429 || response.status >= 500) && attempt < input.retries;
      if (shouldRetry) {
        console.warn(JSON.stringify({
          event: "cf_workers_api_retry",
          method: input.method,
          url: input.url,
          status: response.status,
          attempt,
        }));
        const retryAfter = Number(response.headers.get("Retry-After") ?? input.initialBackoffSeconds);
        await Bun.sleep(Math.min(retryAfter, input.maxBackoffSeconds) * 1000);
      } else {
        return {
          status: response.status,
          ok: response.ok,
          bodyText,
          payload: (bodyText.length === 0 ? {} : JSON.parse(bodyText)) as T,
        };
      }
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      if (attempt === input.retries) {
        throw new Error(`Cloudflare Workers API request failed: ${JSON.stringify({
          method: input.method,
          url: input.url,
          cause: redact(lastError.message),
        })}`);
      }
      console.warn(JSON.stringify({
        event: "cf_workers_api_retry",
        method: input.method,
        url: input.url,
        attempt,
        cause: redact(lastError.message),
      }));
      await Bun.sleep(Math.min(input.initialBackoffSeconds * 2 ** attempt, input.maxBackoffSeconds) * 1000);
    }
  }
  throw new Error(`Cloudflare Workers API request failed: ${JSON.stringify({
    method: input.method,
    url: input.url,
    cause: lastError === null ? null : redact(lastError.message),
  })}`);
};

export const renderWorkersStaticAssetsConfig = (
  input: {
    workerName: string;
    compatibilityDate: string;
    assetsDirectory: string;
    customDomains: string[];
    workersDev: boolean;
    htmlHandling?: "drop-trailing-slash";
  },
): WorkersStaticAssetsConfig => ({
  name: input.workerName,
  compatibility_date: input.compatibilityDate,
  assets: {
    directory: input.assetsDirectory,
    not_found_handling: "404-page",
    ...(input.htmlHandling === undefined ? {} : { html_handling: input.htmlHandling }),
  },
  routes: input.customDomains.map((hostname) => ({
    pattern: hostname,
    custom_domain: true,
  })),
  workers_dev: input.workersDev,
});

export const workerScriptDeleteOutcome = (
  status: number,
  errors: Array<{ code: number; message: string }>,
): WorkerScriptDeleteOutcome | null => {
  if (status === 200) return "deleted";
  if (status === 404 && errors.some((error) => error.code === 10007)) return "already_absent";
  return null;
};
