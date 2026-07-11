import { resolveCname } from "node:dns/promises";
import tls from "node:tls";
import type { CustomDomainReadiness } from "./contracts";
import type { HaltCode } from "./halt-codes";

export type CertificatePackLookup = Exclude<CustomDomainReadiness, { skipped: true }>["cert_pack_status"];

export type AuthoritativeDnsObservation = Exclude<CustomDomainReadiness, { skipped: true }>["authoritative_dns"];
export type ResolverObservation = Exclude<CustomDomainReadiness, { skipped: true }>["resolvers"][number];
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

export type RouteCollectorInput = ReadinessCollectorInput & {
  route_path: string;
};

export type CustomDomainReadinessDependencies = {
  authoritativeDns(input: ReadinessCollectorInput): Promise<AuthoritativeDnsObservation>;
  resolvers(input: ReadinessCollectorInput): Promise<ResolverObservation[]>;
  sni(input: ReadinessCollectorInput): Promise<SniObservation>;
  route(input: RouteCollectorInput): Promise<RouteObservation>;
  certificatePacks(input: ReadinessCollectorInput): Promise<CertificatePackLookup>;
};

type DohAnswer = {
  type: number;
  data: string;
};

type DohResponse = {
  Answer?: DohAnswer[];
};

type ReadinessFetch = (input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => Promise<Response>;
export type CnameResolver = (hostname: string) => Promise<string[]>;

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

const sanCoversHost = (pattern: string, hostname: string): boolean => {
  const normalizedPattern = normalizeReadinessTarget(pattern);
  const normalizedHost = normalizeReadinessTarget(hostname);
  if (normalizedPattern === normalizedHost) return true;
  if (!normalizedPattern.startsWith("*.")) return false;
  const suffix = normalizedPattern.slice(1);
  return normalizedHost.endsWith(suffix) && normalizedHost.slice(0, -suffix.length).split(".").length === 1;
};

const parseSubjectAlternativeNames = (value: string): string[] =>
  value.split(", ").map((entry) => entry.replace(/^DNS:/, "")).filter((entry) => entry.length > 0);

const fetchDohTarget = async (fetcher: ReadinessFetch, url: string, hostname: string): Promise<string> => {
  const endpoint = `${url}?name=${encodeURIComponent(hostname)}&type=CNAME`;
  const response = await fetcher(endpoint, {
    headers: { accept: "application/dns-json" },
    signal: AbortSignal.timeout(30000),
  });
  const payload = await response.json() as DohResponse;
  const cname = payload.Answer?.find((answer) => answer.type === 5)?.data ?? "";
  return normalizeReadinessTarget(cname);
};

const resolverObservedTargetMatchesExpected = (observedTarget: string, expectedTarget: string): boolean =>
  observedTarget === "" || observedTarget === normalizeReadinessTarget(expectedTarget);

const resolverObservedExpectedTarget = (resolver: ResolverObservation, expectedTarget: string): boolean =>
  resolver.observed_target === normalizeReadinessTarget(expectedTarget);

const resolverConverged = (resolver: ResolverObservation, expectedTarget: string): boolean =>
  !resolver.is_stale && resolverObservedTargetMatchesExpected(resolver.observed_target, expectedTarget);

const resolverConvergenceProven = (resolvers: ResolverObservation[], expectedTarget: string): boolean =>
  resolvers.some((resolver) => resolverObservedExpectedTarget(resolver, expectedTarget))
  && resolvers.every((resolver) => resolverConverged(resolver, expectedTarget));

export const createResolverCollector = (
  fetcher: ReadinessFetch,
  resolveCnameForHost: CnameResolver,
): CustomDomainReadinessDependencies["resolvers"] => async (input): Promise<ResolverObservation[]> => {
  const dohResults = await Promise.allSettled(resolverIds.map(async (resolver) => ({
    resolver_id: resolver.resolver_id,
    observed_target: await fetchDohTarget(fetcher, resolver.url, input.hostname),
  })));
  const dohObservations = dohResults.map((result, index) => {
    const resolverId = result.status === "fulfilled" ? result.value.resolver_id : resolverIds[index].resolver_id;
    const observedTarget = result.status === "fulfilled" ? result.value.observed_target : "";
    return {
      resolver_id: resolverId,
      observed_target: observedTarget,
      is_stale: observedTarget !== "" && observedTarget !== normalizeReadinessTarget(input.expected_target),
    };
  });
  const systemTargets = await resolveCnameForHost(input.hostname).then((targets) => targets, () => []);
  const systemTarget = normalizeReadinessTarget(systemTargets.join(","));
  return [
    ...dohObservations,
    {
      resolver_id: "system",
      observed_target: systemTarget,
      is_stale: systemTarget !== "" && systemTarget !== normalizeReadinessTarget(input.expected_target),
    },
  ];
};

const defaultResolvers = createResolverCollector(async (input, init) => await fetch(input, init), resolveCname);

const defaultSni = async (input: ReadinessCollectorInput): Promise<SniObservation> =>
  await new Promise((resolve, reject) => {
    const socket = tls.connect({
      host: input.hostname,
      port: 443,
      servername: input.hostname,
      rejectUnauthorized: false,
    }, () => {
      const certificate = socket.getPeerCertificate();
      const subject = certificate.subject.CN ?? "";
      const san = parseSubjectAlternativeNames(certificate.subjectaltname ?? "");
      const issuer = certificate.issuer.CN ?? "";
      socket.end();
      resolve({
        subject,
        san,
        issuer,
        covers_host: san.some((entry) => sanCoversHost(entry, input.hostname)) || sanCoversHost(subject, input.hostname),
      });
    });
    socket.once("error", () => {
      resolve({
        subject: "",
        san: [],
        issuer: "",
        covers_host: false,
      });
    });
    socket.setTimeout(30000, () => {
      socket.destroy();
      resolve({
        subject: "",
        san: [],
        issuer: "",
        covers_host: false,
      });
    });
  });

const defaultRoute = async (input: RouteCollectorInput): Promise<RouteObservation> => {
  const response = await fetch(`https://${input.hostname}${input.route_path}`, { signal: AbortSignal.timeout(30000) })
    .then((result) => result, () => new Response("", { status: 599 }));
  return { path: input.route_path, status: response.status };
};

export const createDefaultReadinessDependencies = (
  authoritativeDns: CustomDomainReadinessDependencies["authoritativeDns"],
  certificatePacks: CustomDomainReadinessDependencies["certificatePacks"],
): CustomDomainReadinessDependencies => ({
  authoritativeDns,
  resolvers: defaultResolvers,
  sni: defaultSni,
  route: defaultRoute,
  certificatePacks,
});

export const classifyReadiness = (facts: ReadinessFacts): CustomDomainReadiness => {
  if (!facts.authoritative_dns.matches_expected) return { ...facts, verdict: "authoritative_dns_mismatch" };
  if (facts.resolvers.some((resolver) => resolver.is_stale)) return { ...facts, verdict: "resolver_stale" };
  if (!facts.authoritative_dns.placeholder_backed
    && !resolverConvergenceProven(facts.resolvers, facts.authoritative_dns.expected_target)) {
    return { ...facts, verdict: "dns_convergence_pending" };
  }
  if (!facts.sni.covers_host && facts.cert_pack_status.status === "permission_missing") {
    return { ...facts, verdict: "cert_pack_scope_unavailable" };
  }
  if (!facts.sni.covers_host) return { ...facts, verdict: "edge_certificate_unready" };
  if (facts.routes.some((route) => route.status !== 200)) return { ...facts, verdict: "route_http_failure" };
  return { ...facts, verdict: "ready" };
};

export const collectCustomDomainReadiness = async (
  input: ReadinessCollectorInput,
  dependencies: CustomDomainReadinessDependencies,
): Promise<CustomDomainReadiness> => {
  if (input.dry_run) return { skipped: true, reason: "dry_run" };
  const authoritativeDns = await dependencies.authoritativeDns(input);
  const [resolvers, sni, routes] = await Promise.all([
    dependencies.resolvers(input),
    dependencies.sni(input),
    Promise.all(input.route_paths.map(async (routePath) => await dependencies.route({ ...input, route_path: routePath }))),
  ]);
  const dnsConverged = authoritativeDns.matches_expected
    && (authoritativeDns.placeholder_backed || resolverConvergenceProven(resolvers, input.expected_target));
  const certPackStatus = dnsConverged && !sni.covers_host
    ? await dependencies.certificatePacks(input)
    : { status: "not_checked" as const, reason: "not_terminal_edge_certificate_branch" };
  return classifyReadiness({
    skipped: false,
    verdict: "ready",
    authoritative_dns: authoritativeDns,
    resolvers,
    sni,
    routes,
    cert_pack_status: certPackStatus,
  });
};

export type ReadinessFailureHaltCode = Extract<HaltCode,
  | "CUSTOM_DOMAIN_AUTH_DNS_MISMATCH"
  | "CUSTOM_DOMAIN_RESOLVER_STALE"
  | "CUSTOM_DOMAIN_DNS_CONVERGENCE_PENDING"
  | "CUSTOM_DOMAIN_EDGE_CERTIFICATE_UNREADY"
  | "CUSTOM_DOMAIN_ROUTE_HTTP_FAILURE"
  | "CUSTOM_DOMAIN_CERT_PACK_SCOPE_UNAVAILABLE"
>;

type ReadinessFailureVerdict = Exclude<ReadinessFacts["verdict"], "ready">;

const readinessHaltCodes: Record<ReadinessFailureVerdict, ReadinessFailureHaltCode> = {
  authoritative_dns_mismatch: "CUSTOM_DOMAIN_AUTH_DNS_MISMATCH",
  resolver_stale: "CUSTOM_DOMAIN_RESOLVER_STALE",
  dns_convergence_pending: "CUSTOM_DOMAIN_DNS_CONVERGENCE_PENDING",
  edge_certificate_unready: "CUSTOM_DOMAIN_EDGE_CERTIFICATE_UNREADY",
  route_http_failure: "CUSTOM_DOMAIN_ROUTE_HTTP_FAILURE",
  cert_pack_scope_unavailable: "CUSTOM_DOMAIN_CERT_PACK_SCOPE_UNAVAILABLE",
};

export const haltCodeForReadiness = (readiness: CustomDomainReadiness): ReadinessFailureHaltCode => {
  if (readiness.skipped || readiness.verdict === "ready") throw new Error("readiness halt requires a non-ready verdict");
  return readinessHaltCodes[readiness.verdict];
};
