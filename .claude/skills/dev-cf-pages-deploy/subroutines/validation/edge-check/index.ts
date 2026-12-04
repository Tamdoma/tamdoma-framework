// Edge check (deploy-edge-report criterion 1). After a deploy reaches its
// live URL, the edge contract is that `http://<domain>/` and
// `https://www.<domain>/` both redirect exactly to the apex root
// `https://<domain>/` (301 or 308). The two probes run side by side and
// every outcome is recorded, never thrown: the reply line names failing
// edges instead of the deploy reporting `live` while the edge answers 200
// without a redirect (#855).
//
// Contract (plan D3/D4/D5/D8):
//   - skip rule first, before any network work: `skipLiveness` (verbatim
//     liveness reason, precedence) then `dryRun`; a skipped check makes no
//     DoH call and is never a fake pass
//   - the http probe reuses the apex addresses liveness settled — the apex
//     itself is never resolved again; the www probe runs exactly one
//     queryAddresses round (never the settle loop) and an unresolved www
//     attempts no request
//   - each probe runs under one shared AbortSignal.timeout of
//     infrastructure.liveness_check_timeout_seconds across its DoH round
//     and its address requests; failover across the addresses stays inside
//     the probe
//   - a probe passes when the status is 301 or 308 and the parsed Location
//     equals `https://<domain>/` exactly — a 302, a foreign host or a deep
//     apex URL all fail
//   - records are data: a response records url/pass/status_code/location
//     (location raw or null), an unresolved round records the per-resolver
//     detail, an all-throwing round records the last error's text, and an
//     empty address list records the url-smoke "no settled address" text
//   - unread bodies are cancelled in a cleanup try/catch (url-smoke pattern)

import { EdgeCheck, NetworkConfig } from "../../../scripts/libraries/contracts";
import { cloudflareTransport } from "../../../../_shared/libraries/cf-transport";
import { queryAddresses, type LivenessDeps } from "../liveness";

export type EdgeCheckInput = {
  domain: string;
  apexAddresses: string[];
  config: NetworkConfig;
  skipLiveness?: boolean;
  dryRun?: boolean;
};

// Mirrors contracts.ts EdgeProbeRecord (owned by a parallel unit); the
// module's runtime never reads the contract type, which resolves at merge.
export type EdgeProbeRecord = { url: string; pass: boolean } & (
  | { status_code: number; location: string | null }
  | { unresolved: string }
  | { error: string }
);

// One probe request with failover across the address list under the probe's
// single timeout signal: the first answering address wins and every refusal
// falls through to the next address. When every address throws, the last
// error is the most informative single answer; an empty list yields the
// same "no settled address answered" text url-smoke uses.
const requestProbe = async (
  pinned: NonNullable<LivenessDeps["pinned"]>,
  url: string,
  addresses: string[],
  signal: AbortSignal,
): Promise<Response> => {
  let lastError: unknown = new Error(`no settled address answered ${url}`);
  for (const address of addresses) {
    try {
      return await pinned(url, address, { redirect: "manual", signal });
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
};

// The pass rule is exact: 301/308 and the parsed Location equal to the apex
// root. An unparseable Location is a failing answer, not a thrown probe.
const classifyResponse = (url: string, apex: string, response: Response): EdgeProbeRecord => {
  const location = response.headers.get("location");
  const pass =
    (response.status === 301 || response.status === 308) &&
    location !== null &&
    URL.parse(location, url)?.href === apex;
  return { url, pass, status_code: response.status, location };
};

// The probe body is never read, so the transfer stays open until it is
// cancelled (the url-smoke review F4 lesson); the recorded verdict is
// already decided, so a failing cancel must not mask it.
const cancelBody = async (response: Response): Promise<void> => {
  try {
    await response.body?.cancel();
  } catch {
    // Cancellation cleanup failed; the probe verdict stands.
  }
};

export const checkEdge = async (input: EdgeCheckInput, deps: LivenessDeps = {}): Promise<EdgeCheck> => {
  if (input.skipLiveness) return { skipped: true, reason: "operator requested liveness follow-up" };
  if (input.dryRun) return { skipped: true, reason: "dry-run" };
  const transport = cloudflareTransport();
  const pinned = deps.pinned ?? transport.pinnedFetch;
  const timeoutMs = (input.config.infrastructure.liveness_check_timeout_seconds ?? 30) * 1000;
  const apex = `https://${input.domain}/`;
  const httpUrl = `http://${input.domain}/`;
  const wwwUrl = `https://www.${input.domain}/`;

  // The http probe reuses the apex addresses liveness settled and never
  // resolves the apex again; the pinned requests are the catch region.
  const probeHttp = async (): Promise<EdgeProbeRecord> => {
    const signal = AbortSignal.timeout(timeoutMs);
    let response: Response;
    try {
      response = await requestProbe(pinned, httpUrl, input.apexAddresses, signal);
    } catch (error) {
      return { url: httpUrl, pass: false, error: error instanceof Error ? error.message : String(error) };
    }
    const record = classifyResponse(httpUrl, apex, response);
    await cancelBody(response);
    return record;
  };

  // The www probe resolves `www.<domain>` in exactly one capped DoH round —
  // never the settle loop — with the probe's own signal passed through. An
  // unresolved round records every resolver's answer verbatim and attempts
  // no request.
  const probeWww = async (): Promise<EdgeProbeRecord> => {
    const signal = AbortSignal.timeout(timeoutMs);
    let response: Response;
    try {
      const { result, detail } = await queryAddresses(`www.${input.domain}`, input.config, deps, timeoutMs, signal);
      const addresses = result.positive.get(1) ?? [];
      if (addresses.length === 0) return { url: wwwUrl, pass: false, unresolved: detail };
      response = await requestProbe(pinned, wwwUrl, addresses, signal);
    } catch (error) {
      return { url: wwwUrl, pass: false, error: error instanceof Error ? error.message : String(error) };
    }
    const record = classifyResponse(wwwUrl, apex, response);
    await cancelBody(response);
    return record;
  };

  // Http first inside the Promise.all: a shared injected pinned double sees
  // the apex probe's first request before the www probe's.
  const [http, www] = await Promise.all([probeHttp(), probeWww()]);
  return { skipped: false, http, www };
};

// The reply-line rendering rule (plan D8): failing probes are named with
// their failing answers joined in probe order; passing or skipped edges
// render nothing.
export const edgeFailureSummary = (edge: EdgeCheck): string | null => {
  if (edge.skipped) return null;
  const failing: string[] = [];
  for (const [name, probe] of [["http", edge.http], ["www", edge.www]] as const) {
    if (probe.pass) continue;
    if ("unresolved" in probe) failing.push(`${name} unresolved`);
    else if ("error" in probe) failing.push(`${name} error`);
    else failing.push(`${name} ${probe.status_code}${probe.location === null ? "" : ` to ${probe.location}`}`);
  }
  return failing.length === 0 ? null : failing.join("; ");
};
