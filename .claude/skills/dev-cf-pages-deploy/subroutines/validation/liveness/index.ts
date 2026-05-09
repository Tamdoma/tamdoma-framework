import { DeploymentRun, DeployLog } from "../../../scripts/libraries/contracts";
import { halt } from "../../../scripts/libraries/halt-codes";

const titleFromHtml = (html: string): string | null => {
  const match = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  return match?.[1]?.trim() || null;
};

export const checkLiveness = async (run: DeploymentRun): Promise<DeployLog["liveness_check"]> => {
  const url = `https://${run.domain}/`;
  if (run.skipLiveness) return { skipped: true, reason: "operator requested liveness follow-up" };
  if (run.dryRun) return { skipped: false, attempts: 0, status_code: 200, url, title: "dry-run", duration_seconds: 0 };
  const attempts = 5;
  const timeoutSeconds = run.config.infrastructure.liveness_check_timeout_seconds ?? 30;
  const backoffSeconds = run.config.infrastructure.liveness_check_backoff_seconds ?? 30;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    const started = performance.now();
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(timeoutSeconds * 1000) });
      const duration = Math.max(0, (performance.now() - started) / 1000);
      const contentType = response.headers.get("content-type") ?? "";
      if (response.status !== 200) halt("LIVENESS_HTTP_ERROR", `expected HTTP 200 from ${url}, got ${response.status}`, "validation/liveness", { status_code: response.status });
      if (!contentType.toLowerCase().includes("text/html")) halt("LIVENESS_HTTP_ERROR", `expected text/html from ${url}`, "validation/liveness", { status_code: response.status });
      const title = titleFromHtml(await response.text());
      if (title === null) halt("LIVENESS_HTTP_ERROR", `missing non-empty title from ${url}`, "validation/liveness", { status_code: response.status });
      return { skipped: false, attempts: attempt, status_code: response.status, url, title: title ?? "", duration_seconds: duration };
    } catch (error) {
      if (error instanceof Error && error.message.startsWith("LIVENESS_HTTP_ERROR")) throw error;
      if (attempt < attempts) await Bun.sleep(backoffSeconds * 1000);
    }
  }
  halt("LIVENESS_CHECK_FAILED", `failed to fetch ${url}`, "validation/liveness", { url });
  throw new Error("unreachable");
};
