// Liveness probe (brief criterion 1). Resolution is decided by public DNS
// over HTTPS (Cloudflare + Google), never the OS resolver, so a dead
// systemd-resolved negative cache cannot stall a deploy. Every page request
// is pinned to the settled address list: the GET goes to the address while
// TLS and Host keep the hostname, so a stale OS record can never reach the
// wire.
//
// Contract (plan D3):
//   - the domain is settled through DoH first; an empty round retries until
//     liveness_settle_timeout_sec, then halts LIVENESS_SETTLE_TIMEOUT naming
//     each resolver's last error
//   - one attempt is a bounded round across the settled addresses; a
//     refused or timed-out GET fails over inside the same attempt
//   - redirects are followed manually (limit 20) so every hop host is
//     resolved and pinned the same way
//   - a transient 5xx answer retries through the same backoff/attempt
//     budget (never failing over mid-attempt); only the last attempt
//     halts LIVENESS_HTTP_ERROR with status_code
//   - the settled addresses travel beside the DeployLog liveness_check
//     value so the smoke run can reuse them; the log schema is unchanged

import { DeployLog, NetworkConfig } from "../../../scripts/libraries/contracts";
import { cloudflareTransport, type DohQueryInput, type DohQueryResult } from "../../../../_shared/libraries/cf-transport";
import { DeployHalt, halt } from "../../../scripts/libraries/halt-codes";

const SETTLE_POLL_SECONDS = 5;
const REDIRECT_LIMIT = 20;

export const RESOLVERS = ["https://cloudflare-dns.com/dns-query", "https://dns.google/resolve"] as const;
export const PAGE_DNS_TYPES = [1];

export type LivenessInput = {
  domain: string;
  url: string;
  config: NetworkConfig;
  skipLiveness?: boolean;
  dryRun?: boolean;
};

export type DohDeps = {
  doh?: (input: DohQueryInput) => Promise<DohQueryResult>;
  fetch?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
};

export type LivenessDeps = DohDeps & {
  pinned?: (hostnameUrl: string | URL, address: string, init?: RequestInit) => Promise<Response>;
};

export type LivenessResult = {
  livenessCheck: DeployLog["liveness_check"];
  addresses: string[];
};

const titleFromHtml = (html: string): string | null => {
  const match = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  return match?.[1]?.trim() || null;
};

const defaultSleep = (ms: number): Promise<void> => Bun.sleep(ms);

// One settle round over every resolver: the query's first positive answer
// per type wins, so a failing or hung resolver never stalls the round. Each
// request is capped by capMs and may share the caller's abort signal.
export const settleAddresses = async (
  host: string,
  config: NetworkConfig,
  deps: DohDeps,
  capMs: number = SETTLE_POLL_SECONDS * 1000,
  signal?: AbortSignal,
): Promise<string[]> => {
  const query = await queryAddresses(host, config, deps, capMs, signal);
  return mergeAddresses(query.result);
};

const mergeAddresses = (result: DohQueryResult): string[] =>
  [...new Set([...(result.positive.get(1) ?? []), ...(result.positive.get(28) ?? [])])];

export const queryAddresses = async (
  host: string,
  config: NetworkConfig,
  deps: DohDeps,
  capMs: number,
  signal?: AbortSignal,
): Promise<{ result: DohQueryResult; detail: string }> => {
  const transport = cloudflareTransport();
  const doh = deps.doh ?? transport.queryDns;
  const result = await doh({
    hostname: host,
    resolvers: [...RESOLVERS],
    types: [...PAGE_DNS_TYPES],
    perRequestCapMs: capMs,
    fetcher: deps.fetch ?? transport.fetch,
    ...(signal === undefined ? {} : { signal }),
  });
  const detail = result.outcomes
    .map((outcome) => {
      if (outcome.outcome.kind === "failure") return `${outcome.resolver} type ${outcome.type}: ${outcome.outcome.error}`;
      if (outcome.outcome.kind === "nxdomain") return `${outcome.resolver} type ${outcome.type}: NXDOMAIN`;
      if (outcome.outcome.kind === "no-answer") return `${outcome.resolver} type ${outcome.type}: NOANSWER`;
      return `${outcome.resolver} type ${outcome.type}: ok`;
    })
    .join("; ");
  return { result, detail };
};

// The settle loop shared by liveness and the no-liveness smoke path: an
// empty round retries until the settle timeout, then halts naming every
// resolver's last answer. Exported so url-smoke settles a run exactly once.
export const resolveLivenessAddresses = async (
  host: string,
  config: NetworkConfig,
  deps: DohDeps = {},
): Promise<string[]> => {
  const sleep = deps.sleep ?? defaultSleep;
  const settleTimeoutSeconds = config.infrastructure.liveness_settle_timeout_sec ?? 1800;
  const deadline = Date.now() + settleTimeoutSeconds * 1000;
  // An already-expired budget halts without launching a query; each resolver
  // is named with its per-type "no answer before deadline" placeholder so
  // the operator sees every endpoint that would have answered.
  const settleHalt = (detail: string): never =>
    halt(
      "LIVENESS_SETTLE_TIMEOUT",
      `domain ${host} did not resolve within ${settleTimeoutSeconds}s; ${detail}`,
      "validation/liveness",
      { domain: host, timeout_seconds: settleTimeoutSeconds },
    );
  const noAnswers = () =>
    RESOLVERS.flatMap((resolver) => [...PAGE_DNS_TYPES].map((type) => `${resolver} type ${type}: no answer before deadline`)).join("; ");
  let lastDetail = noAnswers();
  for (;;) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) settleHalt(lastDetail);
    const { result, detail } = await queryAddresses(host, config, deps, Math.min(SETTLE_POLL_SECONDS * 1000, remaining));
    lastDetail = detail;
    const addresses = mergeAddresses(result);
    if (addresses.length > 0 && Date.now() <= deadline) return addresses;
    if (deadline - Date.now() <= 0) settleHalt(lastDetail);
    await sleep(Math.min(SETTLE_POLL_SECONDS * 1000, deadline - Date.now()));
  }
};

// A 5xx is the transient-server-answer contract surface shared with the
// url-smoke unit; 4xx and every other status are permanent and halt at once.
export const isTransientStatus = (status: number): boolean => status >= 500 && status <= 599;

export const checkLiveness = async (input: LivenessInput, deps: LivenessDeps = {}): Promise<LivenessResult> => {
  const { domain, url, config } = input;
  if (input.skipLiveness) return { livenessCheck: { skipped: true, reason: "operator requested liveness follow-up" }, addresses: [] };
  if (input.dryRun) {
    return { livenessCheck: { skipped: false, attempts: 0, status_code: 200, url, title: "dry-run", duration_seconds: 0 }, addresses: [] };
  }
  const transport = cloudflareTransport();
  const pinned = deps.pinned ?? transport.pinnedFetch;
  const sleep = deps.sleep ?? defaultSleep;

  const addresses = await resolveLivenessAddresses(domain, config, deps);

  const attempts = config.infrastructure.liveness_check_attempts ?? 60;
  const timeoutSeconds = config.infrastructure.liveness_check_timeout_seconds ?? 30;
  const backoffSeconds = config.infrastructure.liveness_check_backoff_seconds ?? 30;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    const started = performance.now();
    try {
      let currentUrl = new URL(url);
      let currentAddresses = addresses;
      let response: Response | null = null;
      for (let hops = 0; response === null; hops += 1) {
        let redirectLocation: string | null = null;
        for (const address of currentAddresses) {
          try {
            const candidate = await pinned(currentUrl, address, {
              signal: AbortSignal.timeout(timeoutSeconds * 1000),
              redirect: "manual",
            });
            const location = candidate.headers.get("location");
            if (location !== null && candidate.status >= 300 && candidate.status < 400) {
              redirectLocation = location;
            } else {
              response = candidate;
            }
            break;
          } catch {
            // A refused or timed-out GET fails over to the next settled
            // address inside the same attempt (B F23).
          }
        }
        if (response !== null) break;
        if (redirectLocation === null) break;
        if (hops >= REDIRECT_LIMIT) {
          halt("LIVENESS_CHECK_FAILED", `more than ${REDIRECT_LIMIT} redirect hops from ${url}`, "validation/liveness", { url });
        }
        const hop = new URL(redirectLocation, currentUrl);
        if (hop.protocol !== "https:" && hop.protocol !== "http:") {
          halt("LIVENESS_CHECK_FAILED", `refusing non-http redirect to ${hop.protocol}`, "validation/liveness", { url });
        }
        const hopAddresses = hop.hostname === currentUrl.hostname
          ? currentAddresses
          : await settleAddresses(hop.hostname, config, deps, timeoutSeconds * 1000, AbortSignal.timeout(timeoutSeconds * 1000)).catch(() => []);
        if (hopAddresses.length === 0) break;
        currentUrl = hop;
        currentAddresses = hopAddresses;
      }
      if (response === null) throw new Error(`no settled address answered ${url}`);
      if (isTransientStatus(response.status) && attempt < attempts) {
        await response.body?.cancel();
        await sleep(backoffSeconds * 1000);
        continue;
      }
      const duration = Math.max(0, (performance.now() - started) / 1000);
      const finalUrl = currentUrl.toString();
      const contentType = response.headers.get("content-type") ?? "";
      if (response.status !== 200) {
        halt("LIVENESS_HTTP_ERROR", `expected HTTP 200 from ${url}, got ${response.status}`, "validation/liveness", { status_code: response.status });
      }
      if (!contentType.toLowerCase().includes("text/html")) {
        halt("LIVENESS_HTTP_ERROR", `expected text/html from ${url}`, "validation/liveness", { status_code: response.status });
      }
      const title = titleFromHtml(await response.text());
      if (title === null) {
        halt("LIVENESS_HTTP_ERROR", `missing non-empty title from ${url}`, "validation/liveness", { status_code: response.status });
      }
      return { livenessCheck: { skipped: false, attempts: attempt, status_code: response.status, url: finalUrl, title, duration_seconds: duration }, addresses };
    } catch (error) {
      if (error instanceof DeployHalt) throw error;
      if (attempt < attempts) await sleep(backoffSeconds * 1000);
    }
  }
  halt("LIVENESS_CHECK_FAILED", `failed to fetch ${url}`, "validation/liveness", { url });
};
