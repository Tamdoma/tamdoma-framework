import { resolve4, resolve6 } from "node:dns/promises";
import http from "node:http";
import https from "node:https";
import tls from "node:tls";
import { cloudflareTransport } from "../../../_shared/libraries/cf-transport";
import type { DohOutcome } from "../../../_shared/libraries/cf-transport";
import type { CustomDomainReadiness } from "./contracts";
import type { HaltCode } from "./halt-codes";

export type CertificatePackLookup = Exclude<CustomDomainReadiness, { skipped: true }>["cert_pack_status"];

export type AuthoritativeDnsObservation = Exclude<CustomDomainReadiness, { skipped: true }>["authoritative_dns"];
export type ResolverAddressObservation = Exclude<CustomDomainReadiness, { skipped: true }>["resolvers"][number];
export type TlsProbeResult = Exclude<CustomDomainReadiness, { skipped: true }>["probes"][number];
export type SniObservation = Exclude<CustomDomainReadiness, { skipped: true }>["sni"];
export type RouteObservation = Exclude<CustomDomainReadiness, { skipped: true }>["routes"][number];
export type ReadinessFacts = Exclude<CustomDomainReadiness, { skipped: true }>;

export type ReadinessCollectorInput = {
  hostname: string;
  expected_target: string;
  zone_id: string;
  route_paths: string[];
  dry_run: boolean;
};

export type TlsProbeInput = {
  hostname: string;
  address: string;
};

export type RouteProbeInput = {
  hostname: string;
  address: string;
  route_paths: string[];
  requests?: { url: string }[];
  declared_hosts?: string[];
  resolveVerifiedAddress: (host: string) => Promise<string | null>;
};

export type CustomDomainReadinessDependencies = {
  authoritativeDns(input: ReadinessCollectorInput): Promise<AuthoritativeDnsObservation>;
  resolvePublicAddresses(input: ReadinessCollectorInput): Promise<ResolverAddressObservation[]>;
  probeTls(input: TlsProbeInput): Promise<TlsProbeResult>;
  probeRoutes(input: RouteProbeInput): Promise<RouteObservation[]>;
  certificatePacks(input: ReadinessCollectorInput): Promise<CertificatePackLookup>;
};

export type SystemAddressResolver = (host: string) => Promise<{ a: string[]; aaaa: string[]; error?: string }>;

export type SystemResolverInput =
  | SystemAddressResolver
  | {
    resolve4: (host: string) => Promise<string[]>;
    resolve6: (host: string) => Promise<string[]>;
  };

export const normalizeReadinessTarget = (value: string): string => value.toLowerCase().replace(/\.$/, "");

export const isPlaceholderRecordContent = (content: string): boolean =>
  ["100::", "192.0.2.1"].includes(normalizeReadinessTarget(content));

export const allPlaceholderBacked = (contents: string[]): boolean =>
  contents.length > 0 && contents.every(isPlaceholderRecordContent);

const resolverIds = [
  { resolver_id: "cloudflare", url: "https://cloudflare-dns.com/dns-query" },
  { resolver_id: "google", url: "https://dns.google/resolve" },
  { resolver_id: "quad9", url: "https://dns.quad9.net:5053/dns-query" },
] as const;

const parseSubjectAlternativeNames = (value: string): string[] =>
  value.split(", ").map((entry) => entry.replace(/^DNS:/, "")).filter((entry) => entry.length > 0);

const resolveSystemAddresses = async (
  system: SystemResolverInput,
  hostname: string,
): Promise<{ a: string[]; aaaa: string[]; error?: string }> => {
  if (typeof system === "function") {
    return await system(hostname);
  }
  const [aSettled, aaaaSettled] = await Promise.allSettled([
    system.resolve4(hostname),
    system.resolve6(hostname),
  ]);
  const a = aSettled.status === "fulfilled" ? aSettled.value : [];
  const aaaa = aaaaSettled.status === "fulfilled" ? aaaaSettled.value : [];
  const errors: string[] = [];
  if (aSettled.status === "rejected") {
    const code = (aSettled.reason as { code?: string } | null | undefined)?.code;
    if (code !== "ENOTFOUND" && code !== "ENODATA") {
      errors.push(aSettled.reason instanceof Error ? aSettled.reason.message : String(aSettled.reason));
    }
  }
  if (aaaaSettled.status === "rejected") {
    const code = (aaaaSettled.reason as { code?: string } | null | undefined)?.code;
    if (code !== "ENOTFOUND" && code !== "ENODATA") {
      errors.push(aaaaSettled.reason instanceof Error ? aaaaSettled.reason.message : String(aaaaSettled.reason));
    }
  }
  if (errors.length === 0) return { a, aaaa };
  return { a, aaaa, error: errors.join("; ") };
};

export const createPublicAddressResolver = (
  fetcher: (input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => Promise<Response>,
  system: SystemResolverInput,
): CustomDomainReadinessDependencies["resolvePublicAddresses"] => async (input): Promise<ResolverAddressObservation[]> => {
  const dohEntries = await Promise.all(resolverIds.map(async (resolver): Promise<ResolverAddressObservation> => {
    const result = await cloudflareTransport().queryDns({
      hostname: input.hostname,
      resolvers: [resolver.url],
      types: [1, 28],
      perRequestCapMs: 30000,
      fetcher: fetcher as typeof fetch,
    });
    const outcomeFor = (type: number): DohOutcome | undefined =>
      result.outcomes.find((entry) => entry.type === type)?.outcome;
    const a = outcomeFor(1);
    const aaaa = outcomeFor(28);
    const errors = [a, aaaa]
      .filter((outcome): outcome is DohOutcome & { kind: "failure" } => outcome?.kind === "failure")
      .map((outcome) => outcome.error);
    return {
      resolver_id: resolver.resolver_id,
      a: a?.kind === "addresses" ? a.addresses : [],
      aaaa: aaaa?.kind === "addresses" ? aaaa.addresses : [],
      ...(errors.length > 0 ? { error: errors.join("; ") } : {}),
      working: false,
    };
  }));
  let systemEntry: ResolverAddressObservation;
  try {
    const systemResult = await resolveSystemAddresses(system, input.hostname);
    systemEntry = {
      resolver_id: "system",
      a: systemResult.a,
      aaaa: systemResult.aaaa,
      ...(systemResult.error !== undefined ? { error: systemResult.error } : {}),
      local: true,
      working: false,
    };
  } catch (error) {
    systemEntry = {
      resolver_id: "system",
      a: [],
      aaaa: [],
      error: error instanceof Error ? error.message : String(error),
      local: true,
      working: false,
    };
  }
  return [...dohEntries, systemEntry];
};

const CERTIFICATE_ERROR_CODES = new Set<string>([
  "UNABLE_TO_VERIFY_LEAF_SIGNATURE",
  "CERT_HAS_EXPIRED",
  "DEPTH_ZERO_SELF_SIGNED_CERT",
  "SELF_SIGNED_CERT_IN_CHAIN",
  "UNABLE_TO_GET_ISSUER_CERT",
  "UNABLE_TO_GET_ISSUER_CERT_LOCALLY",
  "ERR_TLS_CERT_ALTNAME_INVALID",
  "UNABLE_TO_DECRYPT_CERT_SIGNATURE",
  "CERT_SIGNATURE_FAILURE",
  "CERT_NOT_YET_VALID",
]);

const isCertificateErrorCode = (code: string | undefined): boolean => {
  if (code === undefined) return false;
  if (CERTIFICATE_ERROR_CODES.has(code)) return true;
  return code.startsWith("ERR_TLS_CERT_");
};

const toCertificateEvidence = (peer: tls.PeerCertificate): { subject: string; san: string[]; issuer: string } | undefined => {
  if (peer === null || peer === undefined || Object.keys(peer).length === 0) return undefined;
  const subject = String(peer.subject?.CN ?? "");
  const sanRaw = String((peer as { subjectaltname?: string }).subjectaltname ?? "");
  const san = sanRaw === "" ? [] : parseSubjectAlternativeNames(sanRaw);
  const issuer = String(peer.issuer?.CN ?? "");
  if (subject === "" && san.length === 0 && issuer === "") return undefined;
  return { subject, san, issuer };
};

export const createTlsProbe = (options?: { ca?: string | string[]; port?: number }): CustomDomainReadinessDependencies["probeTls"] => async (input): Promise<TlsProbeResult> => {
  const port = options?.port ?? 443;
  return await new Promise<TlsProbeResult>((resolve) => {
    let settled = false;
    const finish = (result: TlsProbeResult): void => {
      if (settled) return;
      settled = true;
      resolve(result);
    };
    const socket = tls.connect({
      host: input.address,
      port,
      servername: input.hostname,
      ...(options?.ca !== undefined ? { ca: options.ca } : {}),
    }, () => {
      const authorizationError = (socket as unknown as { authorizationError?: Error | null }).authorizationError ?? null;
      const certificate = toCertificateEvidence(socket.getPeerCertificate());
      socket.end();
      if (authorizationError === null || authorizationError === undefined) {
        finish({
          address: input.address,
          reachable: true,
          verified: true,
          ...(certificate !== undefined ? { certificate } : {}),
        });
      } else {
        const message = authorizationError instanceof Error ? authorizationError.message : String(authorizationError);
        finish({
          address: input.address,
          reachable: true,
          verified: false,
          error: message,
          ...(certificate !== undefined ? { certificate } : {}),
        });
      }
    });
    socket.once("error", (error: NodeJS.ErrnoException) => {
      const code = (error as { code?: string }).code;
      let certificate: { subject: string; san: string[]; issuer: string } | undefined;
      try {
        certificate = toCertificateEvidence(socket.getPeerCertificate());
      } catch {
        certificate = undefined;
      }
      try {
        socket.destroy();
      } catch {
        // socket already errored
      }
      if (isCertificateErrorCode(code)) {
        finish({
          address: input.address,
          reachable: true,
          verified: false,
          error: error.message,
          ...(certificate !== undefined ? { certificate } : {}),
        });
      } else {
        finish({
          address: input.address,
          reachable: false,
          verified: false,
          error: error.message,
          ...(certificate !== undefined ? { certificate } : {}),
        });
      }
    });
    socket.setTimeout(30000, () => {
      try {
        socket.destroy();
      } catch {
        // already closed
      }
      finish({
        address: input.address,
        reachable: false,
        verified: false,
        error: "TLS probe timed out",
      });
    });
  });
};

const fetchRouteOnce = (
  hostname: string,
  address: string,
  routePath: string,
  ca: string | string[] | undefined,
  port: number,
  secure = true,
): Promise<{ status: number; location?: string }> => new Promise((resolveFetch) => {
  let settled = false;
  const finish = (result: { status: number; location?: string }): void => {
    if (settled) return;
    settled = true;
    resolveFetch(result);
  };
  const request = (secure ? https : http).request({
    host: address,
    port,
    path: routePath,
    method: "GET",
    ...(secure ? { servername: hostname } : {}),
    headers: { host: hostname },
    ...(secure && ca !== undefined ? { ca } : {}),
  }, (response) => {
    const locationRaw = response.headers.location;
    const location = Array.isArray(locationRaw) ? locationRaw[0] : locationRaw;
    response.resume();
    response.once("end", () => {
      finish({ status: response.statusCode ?? 0, ...(location !== undefined ? { location } : {}) });
    });
    response.once("error", () => {
      finish({ status: 0 });
    });
  });
  request.once("error", () => {
    finish({ status: 0 });
  });
  request.setTimeout(30000, () => {
    try {
      request.destroy();
    } catch {
      finish({ status: 0 });
      return;
    }
    finish({ status: 0 });
  });
  request.end();
});

export const createRouteProbe = (options?: { ca?: string | string[]; port?: number; port_http?: number }): CustomDomainReadinessDependencies["probeRoutes"] => async (input): Promise<RouteObservation[]> => {
  const port = options?.port ?? 443;
  const portHttp = options?.port_http ?? 80;
  const ca = options?.ca;
  const results: RouteObservation[] = [];
  for (const routePath of input.route_paths) {
    let currentHostname = input.hostname;
    let currentAddress = input.address;
    let currentPath = routePath;
    let status = 0;
    for (let hop = 0; hop <= 5; hop += 1) {
      const fetched = await fetchRouteOnce(currentHostname, currentAddress, currentPath, ca, port);
      if (fetched.status === 0) {
        status = 0;
        break;
      }
      status = fetched.status;
      const location = fetched.location;
      const isRedirect = status >= 300 && status < 400 && location !== undefined;
      if (!isRedirect || location === undefined) break;
      if (hop >= 5) {
        status = 0;
        break;
      }
      let nextUrl: URL;
      try {
        nextUrl = new URL(location, "https://" + currentHostname + currentPath);
      } catch {
        status = 0;
        break;
      }
      const redirectHost = nextUrl.hostname;
      const nextPath = nextUrl.pathname + nextUrl.search;
      if (redirectHost === "" || normalizeReadinessTarget(redirectHost) === normalizeReadinessTarget(currentHostname)) {
        currentPath = nextPath === "" ? "/" : nextPath;
        continue;
      }
      let verified: string | null = null;
      try {
        verified = await input.resolveVerifiedAddress(nextUrl.hostname);
      } catch {
        verified = null;
      }
      if (verified === null) {
        status = 0;
        break;
      }
      currentHostname = nextUrl.hostname;
      currentAddress = verified;
      currentPath = nextPath === "" ? "/" : nextPath;
    }
    results.push({ path: routePath, status });
  }
  const declaredHosts = input.declared_hosts === undefined
    ? undefined
    : new Set([input.hostname, ...input.declared_hosts].map(normalizeReadinessTarget));
  for (const request of input.requests ?? []) {
    const hops: { status: number; location?: string }[] = [];
    let status = 0;
    let currentUrl: URL | null = null;
    try {
      currentUrl = new URL(request.url);
    } catch {
      currentUrl = null;
    }
    for (let hop = 0; currentUrl !== null && hop <= 5; hop += 1) {
      const requestHost = currentUrl.hostname;
      if (requestHost === "") break;
      if (declaredHosts !== undefined && !declaredHosts.has(normalizeReadinessTarget(requestHost))) break;
      let requestAddress: string | null = null;
      if (normalizeReadinessTarget(requestHost) === normalizeReadinessTarget(input.hostname)) {
        requestAddress = input.address;
      } else {
        try {
          requestAddress = await input.resolveVerifiedAddress(requestHost);
        } catch {
          requestAddress = null;
        }
      }
      if (requestAddress === null) break;
      const secure = currentUrl.protocol !== "http:";
      const requestPort = currentUrl.port === "" ? (secure ? port : portHttp) : Number(currentUrl.port);
      const requestPath = currentUrl.pathname + currentUrl.search;
      const fetched = await fetchRouteOnce(requestHost, requestAddress, requestPath === "" ? "/" : requestPath, ca, requestPort, secure);
      hops.push({ status: fetched.status, ...(fetched.location !== undefined ? { location: fetched.location } : {}) });
      if (fetched.status === 0) {
        status = 0;
        break;
      }
      status = fetched.status;
      const location = fetched.location;
      const isRedirect = status >= 300 && status < 400 && location !== undefined;
      if (!isRedirect) break;
      if (hop >= 5) {
        status = 0;
        break;
      }
      try {
        currentUrl = new URL(location, currentUrl);
      } catch {
        status = 0;
        currentUrl = null;
      }
    }
    results.push({ path: request.url, status, hops });
  }
  return results;
};

export const createDefaultReadinessDependencies = (
  authoritativeDns: CustomDomainReadinessDependencies["authoritativeDns"],
  certificatePacks: CustomDomainReadinessDependencies["certificatePacks"],
): CustomDomainReadinessDependencies => ({
  authoritativeDns,
  resolvePublicAddresses: createPublicAddressResolver(async (input, init) => await fetch(input, init), { resolve4, resolve6 }),
  probeTls: createTlsProbe(),
  probeRoutes: createRouteProbe(),
  certificatePacks,
});

const dedupIpv4Candidates = (observations: ResolverAddressObservation[]): string[] => {
  const seen = new Set<string>();
  const candidates: string[] = [];
  for (const observation of observations) {
    for (const address of observation.a) {
      if (isPlaceholderRecordContent(address)) continue;
      if (seen.has(address)) continue;
      seen.add(address);
      candidates.push(address);
    }
  }
  return candidates;
};

export const classifyReadiness = (facts: ReadinessFacts): CustomDomainReadiness => {
  if (!facts.authoritative_dns.matches_expected) return { ...facts, verdict: "authoritative_dns_mismatch" };
  const workingCount = facts.resolvers.filter((resolver) => !resolver.local && resolver.working).length;
  if (workingCount < 2) return { ...facts, verdict: "dns" };
  if (!facts.probes.some((probe) => probe.reachable)) return { ...facts, verdict: "connect" };
  if (facts.verified_address === null) {
    if (facts.cert_pack_status.status === "permission_missing") return { ...facts, verdict: "cert_pack_scope_unavailable" };
    return { ...facts, verdict: "certificate" };
  }
  if (facts.routes.some((route) => route.status !== 200)) return { ...facts, verdict: "http" };
  return { ...facts, verdict: "ready" };
};

export const collectCustomDomainReadiness = async (
  input: ReadinessCollectorInput,
  dependencies: CustomDomainReadinessDependencies,
): Promise<{ readiness: CustomDomainReadiness; resolveVerifiedAddress: (host: string) => Promise<string | null> }> => {
  const resolveVerifiedAddressForHost = async (host: string): Promise<string | null> => {
    const observations = await dependencies.resolvePublicAddresses({ ...input, hostname: host });
    const hostCandidates = dedupIpv4Candidates(observations);
    const hostProbes = await Promise.all(hostCandidates.map(async (address) => await dependencies.probeTls({ hostname: host, address })));
    return hostProbes.find((probe) => probe.verified)?.address ?? null;
  };
  if (input.dry_run) return { readiness: { skipped: true, reason: "dry_run" }, resolveVerifiedAddress: resolveVerifiedAddressForHost };
  const [authoritativeDns, resolverObservations] = await Promise.all([
    dependencies.authoritativeDns(input),
    dependencies.resolvePublicAddresses(input),
  ]);
  const candidates = dedupIpv4Candidates(resolverObservations);
  const probes = await Promise.all(candidates.map(async (address) => await dependencies.probeTls({ hostname: input.hostname, address })));
  const reachableAddresses = new Set<string>(probes.filter((probe) => probe.reachable).map((probe) => probe.address));
  const resolvers = resolverObservations.map((observation) => ({
    ...observation,
    working: observation.a.some((address) => reachableAddresses.has(address)),
  }));
  const verified_address = probes.find((probe) => probe.verified)?.address ?? null;
  const routes = verified_address === null
    ? []
    : await dependencies.probeRoutes({
      hostname: input.hostname,
      address: verified_address,
      route_paths: input.route_paths,
      resolveVerifiedAddress: resolveVerifiedAddressForHost,
    });
  const cert_pack_status = verified_address === null && probes.some((probe) => probe.reachable)
    ? await dependencies.certificatePacks(input)
    : { status: "not_checked" as const, reason: "not_terminal_certificate_branch" };
  const verifiedProbe = probes.find((probe) => probe.verified);
  const sni: SniObservation = verifiedProbe?.certificate !== undefined
    ? {
      subject: verifiedProbe.certificate.subject,
      san: verifiedProbe.certificate.san,
      issuer: verifiedProbe.certificate.issuer,
      covers_host: true,
    }
    : verifiedProbe !== undefined
      ? { subject: "", san: [], issuer: "", covers_host: true }
      : { subject: "", san: [], issuer: "", covers_host: false };
  return {
    readiness: classifyReadiness({
      skipped: false,
      verdict: "ready",
      authoritative_dns: authoritativeDns,
      resolvers,
      probes,
      verified_address,
      sni,
      routes,
      cert_pack_status,
    }),
    resolveVerifiedAddress: resolveVerifiedAddressForHost,
  };
};

export type ReadinessFailureHaltCode = Extract<HaltCode,
  | "CUSTOM_DOMAIN_AUTH_DNS_MISMATCH"
  | "CUSTOM_DOMAIN_DNS_FAILED"
  | "CUSTOM_DOMAIN_CONNECT_FAILED"
  | "CUSTOM_DOMAIN_CERTIFICATE_FAILED"
  | "CUSTOM_DOMAIN_HTTP_FAILED"
  | "CUSTOM_DOMAIN_CERT_PACK_SCOPE_UNAVAILABLE"
>;

type ReadinessFailureVerdict = Exclude<ReadinessFacts["verdict"], "ready">;

const readinessHaltCodes: Record<ReadinessFailureVerdict, ReadinessFailureHaltCode> = {
  authoritative_dns_mismatch: "CUSTOM_DOMAIN_AUTH_DNS_MISMATCH",
  dns: "CUSTOM_DOMAIN_DNS_FAILED",
  connect: "CUSTOM_DOMAIN_CONNECT_FAILED",
  certificate: "CUSTOM_DOMAIN_CERTIFICATE_FAILED",
  http: "CUSTOM_DOMAIN_HTTP_FAILED",
  cert_pack_scope_unavailable: "CUSTOM_DOMAIN_CERT_PACK_SCOPE_UNAVAILABLE",
};

export const haltCodeForReadiness = (readiness: CustomDomainReadiness): ReadinessFailureHaltCode => {
  if (readiness.skipped || readiness.verdict === "ready") throw new Error("readiness halt requires a non-ready verdict");
  return readinessHaltCodes[readiness.verdict];
};
