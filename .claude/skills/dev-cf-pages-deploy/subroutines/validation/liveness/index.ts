import { DeployLog, NetworkConfig } from "../../../scripts/libraries/contracts";
import { cloudflareTransport } from "../../../../_shared/libraries/cf-transport";
import { halt } from "../../../scripts/libraries/halt-codes";

const SETTLE_POLL_SECONDS = 5;

export type LivenessInput = {
  domain: string;
  url: string;
  config: NetworkConfig;
  skipLiveness?: boolean;
  dryRun?: boolean;
};

export type LivenessDeps = {
  lookup?: (hostname: string) => Promise<unknown[]>;
  fetch?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
};

const titleFromHtml = (html: string): string | null => {
  const match = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  return match?.[1]?.trim() || null;
};

export const checkLiveness = async (input: LivenessInput, deps: LivenessDeps = {}): Promise<DeployLog["liveness_check"]> => {
  const { domain, url, config } = input;
  if (input.skipLiveness) return { skipped: true, reason: "operator requested liveness follow-up" };
  if (input.dryRun) return { skipped: false, attempts: 0, status_code: 200, url, title: "dry-run", duration_seconds: 0 };
  const transport = cloudflareTransport();
  const lookupHost = deps.lookup ?? transport.lookup;
  const fetcher = deps.fetch ?? transport.fetch;
  const sleep = deps.sleep ?? ((ms: number) => Bun.sleep(ms));
  const settleTimeoutSeconds = config.infrastructure.liveness_settle_timeout_sec ?? 1800;
  const deadline = Date.now() + settleTimeoutSeconds * 1000;
  for (;;) {
    const resolved = await lookupHost(domain).then((records) => records.length > 0, () => false);
    if (resolved) break;
    const remaining = deadline - Date.now();
    if (remaining <= 0) {
      halt("LIVENESS_SETTLE_TIMEOUT", `domain ${domain} did not resolve within ${settleTimeoutSeconds}s`, "validation/liveness", { domain, timeout_seconds: settleTimeoutSeconds });
    }
    await sleep(Math.min(SETTLE_POLL_SECONDS * 1000, remaining));
  }
  const attempts = config.infrastructure.liveness_check_attempts ?? 60;
  const timeoutSeconds = config.infrastructure.liveness_check_timeout_seconds ?? 30;
  const backoffSeconds = config.infrastructure.liveness_check_backoff_seconds ?? 30;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    const started = performance.now();
    try {
      const response = await fetcher(url, { signal: AbortSignal.timeout(timeoutSeconds * 1000) });
      const duration = Math.max(0, (performance.now() - started) / 1000);
      const contentType = response.headers.get("content-type") ?? "";
      if (response.status !== 200) halt("LIVENESS_HTTP_ERROR", `expected HTTP 200 from ${url}, got ${response.status}`, "validation/liveness", { status_code: response.status });
      if (!contentType.toLowerCase().includes("text/html")) halt("LIVENESS_HTTP_ERROR", `expected text/html from ${url}`, "validation/liveness", { status_code: response.status });
      const title = titleFromHtml(await response.text());
      if (title === null) halt("LIVENESS_HTTP_ERROR", `missing non-empty title from ${url}`, "validation/liveness", { status_code: response.status });
      return { skipped: false, attempts: attempt, status_code: response.status, url, title: title ?? "", duration_seconds: duration };
    } catch (error) {
      if (error instanceof Error && error.message.startsWith("LIVENESS_HTTP_ERROR")) throw error;
      if (attempt < attempts) await sleep(backoffSeconds * 1000);
    }
  }
  halt("LIVENESS_CHECK_FAILED", `failed to fetch ${url}`, "validation/liveness", { url });
  throw new Error("unreachable");
};
