import { expect, test } from "bun:test";
import { checkEdge, edgeFailureSummary } from "../../../subroutines/validation/edge-check";
import type { DohQueryInput, DohQueryResult } from "../../../../_shared/libraries/cf-transport";

// Edge-check unit cases (deploy-edge-report criterion 1): injected doh/pinned
// seams in the liveness.test.ts style. The default world is the #855 failure
// mode — every probe answers 200 without a redirect — and each case programs
// only the answers it needs.

const DOMAIN = "site-1.example.test";
const WWW = "www.site-1.example.test";
const APEX = `https://${DOMAIN}/`;

type Config = Parameters<typeof checkEdge>[0]["config"];
const config = (infrastructure: Record<string, unknown> = {}): Config => ({
  network_id: "test-network",
  infrastructure: { cf_hosting_pool: [], liveness_check_timeout_seconds: 5, ...infrastructure },
}) as Config;

const input = (overrides: Record<string, unknown> = {}) => ({
  domain: DOMAIN,
  apexAddresses: ["203.0.113.10"],
  config: config(),
  skipLiveness: false,
  dryRun: false,
  ...overrides,
}) as Parameters<typeof checkEdge>[0];

// Deterministic DoH double in the liveness.test.ts style: positive answers
// resolve every world host; `nxdomainNames` answer Status 3 shaped outcomes.
const dohOf = (replies: (query: DohQueryInput) => Record<string, { kind: "addresses"; addresses: string[] } | { kind: "nxdomain" } | { kind: "failure"; error: string }>) => {
  const calls: DohQueryInput[] = [];
  const doh = async (query: DohQueryInput): Promise<DohQueryResult> => {
    calls.push(query);
    const positive = new Map<number, string[]>();
    const outcomes: DohQueryResult["outcomes"] = [];
    for (const [key, outcome] of Object.entries(replies(query))) {
      const [resolver, typeText] = key.split("|");
      const type = Number(typeText);
      outcomes.push({ resolver, type, outcome });
      if (outcome.kind === "addresses" && outcome.addresses.length > 0 && !positive.has(type)) positive.set(type, outcome.addresses);
    }
    return { positive, outcomes };
  };
  return { doh, calls };
};

const perPair = (query: DohQueryInput, outcome: { kind: "addresses"; addresses: string[] } | { kind: "nxdomain" } | { kind: "failure"; error: string }) =>
  Object.fromEntries(query.resolvers.flatMap((resolver) => query.types.map((type) => [`${resolver}|${type}`, outcome] as const)));

const positiveDoh = () => dohOf((query) => perPair(query, { kind: "addresses", addresses: ["203.0.113.10"] }));

// Pinned double: per-url-href answers, recording every call. A missing entry
// answers the #855 default — 200 with no redirect. `throws` entries reject.
type PinnedAnswer = { status: number; location?: string } | "throw";
const pinnedOf = (answers: Record<string, PinnedAnswer>) => {
  const calls: { url: string; address: string; signal: AbortSignal | undefined }[] = [];
  const pinned = async (hostnameUrl: string | URL, address: string, init?: RequestInit): Promise<Response> => {
    const href = new URL(String(hostnameUrl)).href;
    calls.push({ url: href, address, signal: init?.signal ?? undefined });
    const answer = answers[href];
    if (answer === "throw") throw new TypeError("cert provisioning");
    const resolved = answer ?? { status: 200 };
    return new Response("<html></html>", {
      status: resolved.status,
      headers: resolved.location === undefined ? {} : { location: resolved.location },
    });
  };
  return { pinned, calls };
};

test("http 301 and www 308 redirecting exactly to the apex record passing", async () => {
  const { doh, calls: dohCalls } = positiveDoh();
  const { pinned } = pinnedOf({
    [`http://${DOMAIN}/`]: { status: 301, location: APEX },
    [`https://${WWW}/`]: { status: 308, location: APEX },
  });
  const edge = await checkEdge(input(), { doh, pinned });
  expect(edge).toEqual({
    skipped: false,
    http: { url: `http://${DOMAIN}/`, pass: true, status_code: 301, location: APEX },
    www: { url: `https://${WWW}/`, pass: true, status_code: 308, location: APEX },
  });
  // www resolution is one capped DoH round: exactly one query for the www
  // host, never a settle loop.
  expect(dohCalls.length).toBe(1);
  expect(dohCalls[0].hostname).toBe(WWW);
});

test("a 200 with no Location records failing for both probes", async () => {
  const { doh } = positiveDoh();
  const { pinned } = pinnedOf({});
  const edge = await checkEdge(input(), { doh, pinned });
  if (edge.skipped) throw new Error("expected a run check");
  expect(edge.http.pass).toBe(false);
  expect(edge.http).toMatchObject({ status_code: 200, location: null });
  expect(edge.www.pass).toBe(false);
  expect(edge.www).toMatchObject({ status_code: 200, location: null });
});

test("a 302 to the apex records failing — only 301/308 pass", async () => {
  const { doh } = positiveDoh();
  const { pinned } = pinnedOf({
    [`http://${DOMAIN}/`]: { status: 302, location: APEX },
    [`https://${WWW}/`]: { status: 308, location: APEX },
  });
  const edge = await checkEdge(input(), { doh, pinned });
  if (edge.skipped) throw new Error("expected a run check");
  expect(edge.http).toMatchObject({ pass: false, status_code: 302, location: APEX });
  expect(edge.www.pass).toBe(true);
});

test("a 301 to another host records failing with the foreign location", async () => {
  const foreign = "https://other.example.net/";
  const { doh } = positiveDoh();
  const { pinned } = pinnedOf({
    [`http://${DOMAIN}/`]: { status: 301, location: foreign },
  });
  const edge = await checkEdge(input(), { doh, pinned });
  if (edge.skipped) throw new Error("expected a run check");
  expect(edge.http).toMatchObject({ pass: false, status_code: 301, location: foreign });
});

test("a 301 to a deep apex URL records failing — the compare is the exact apex root", async () => {
  const deep = `https://${DOMAIN}/home`;
  const { doh } = positiveDoh();
  const { pinned } = pinnedOf({
    [`http://${DOMAIN}/`]: { status: 301, location: deep },
  });
  const edge = await checkEdge(input(), { doh, pinned });
  if (edge.skipped) throw new Error("expected a run check");
  expect(edge.http.pass).toBe(false);
});

test("an unresolved www records each resolver's answer and costs one DoH round", async () => {
  const { doh, calls } = dohOf((query) => perPair(query, { kind: "nxdomain" }));
  const { pinned, calls: pinnedCalls } = pinnedOf({
    [`http://${DOMAIN}/`]: { status: 301, location: APEX },
  });
  const edge = await checkEdge(input(), { doh, pinned });
  if (edge.skipped) throw new Error("expected a run check");
  expect("unresolved" in edge.www).toBe(true);
  if (!("unresolved" in edge.www)) throw new Error("unreachable");
  expect(edge.www.pass).toBe(false);
  expect(edge.www.unresolved).toContain("cloudflare-dns.com");
  expect(edge.www.unresolved).toContain("dns.google");
  expect(edge.www.unresolved).toContain("NXDOMAIN");
  // One round, never the settle loop, and no www request is attempted.
  expect(calls.length).toBe(1);
  expect(pinnedCalls.some((call) => call.url === `https://${WWW}/`)).toBe(false);
});

test("a rejected request records its error text and never throws", async () => {
  const { doh } = positiveDoh();
  const { pinned } = pinnedOf({
    [`http://${DOMAIN}/`]: "throw",
    [`https://${WWW}/`]: { status: 301, location: APEX },
  });
  const edge = await checkEdge(input(), { doh, pinned });
  if (edge.skipped) throw new Error("expected a run check");
  expect("error" in edge.http).toBe(true);
  if (!("error" in edge.http)) throw new Error("unreachable");
  expect(edge.http.pass).toBe(false);
  expect(edge.http.error).toContain("cert provisioning");
  expect(edge.www.pass).toBe(true);
});

test("failover across apex addresses shares one timeout signal", async () => {
  const { doh } = positiveDoh();
  const calls: { url: string; signal: AbortSignal | undefined }[] = [];
  let first = true;
  const pinned = async (hostnameUrl: string | URL, _address: string, init?: RequestInit): Promise<Response> => {
    calls.push({ url: new URL(String(hostnameUrl)).href, signal: init?.signal ?? undefined });
    if (first) {
      first = false;
      throw new TypeError("connection refused");
    }
    return new Response("", { status: 301, headers: { location: APEX } });
  };
  const edge = await checkEdge(input({ apexAddresses: ["203.0.113.10", "203.0.113.11"] }), { doh, pinned: pinned as never });
  if (edge.skipped) throw new Error("expected a run check");
  expect(edge.http.pass).toBe(true);
  const httpCalls = calls.filter((call) => call.url === `http://${DOMAIN}/`);
  expect(httpCalls.length).toBe(2);
  expect(httpCalls[0].signal).toBe(httpCalls[1].signal);
});

test("the http probe reuses the apex addresses and never resolves the apex again", async () => {
  const { doh, calls } = positiveDoh();
  const { pinned, calls: pinnedCalls } = pinnedOf({
    [`http://${DOMAIN}/`]: { status: 301, location: APEX },
    [`https://${WWW}/`]: { status: 308, location: APEX },
  });
  await checkEdge(input({ apexAddresses: ["203.0.113.99"] }), { doh, pinned });
  // Only the www lookup queries; the apex itself is never looked up.
  expect(calls.every((query) => query.hostname === WWW)).toBe(true);
  const httpCall = pinnedCalls.find((call) => call.url === `http://${DOMAIN}/`);
  expect(httpCall?.address).toBe("203.0.113.99");
});

test("unread probe bodies are cancelled", async () => {
  const { doh } = positiveDoh();
  let cancelled = 0;
  const pinned = async (): Promise<Response> => {
    const stream = new ReadableStream({
      start() {},
      cancel() {
        cancelled += 1;
      },
    });
    return new Response(stream, { status: 301, headers: { location: APEX } });
  };
  await checkEdge(input(), { doh, pinned: pinned as never });
  expect(cancelled).toBe(2);
});

test("dry run records skipped with the dry-run reason, never a passing result", async () => {
  const { doh, calls } = positiveDoh();
  const edge = await checkEdge(input({ dryRun: true }), { doh });
  expect(edge).toEqual({ skipped: true, reason: "dry-run" });
  expect(calls.length).toBe(0);
});

test("skip_liveness records skipped with the operator reason and takes precedence over dry run", async () => {
  const { doh, calls } = positiveDoh();
  const edge = await checkEdge(input({ skipLiveness: true, dryRun: true }), { doh });
  expect(edge).toEqual({ skipped: true, reason: "operator requested liveness follow-up" });
  expect(calls.length).toBe(0);
});

// edgeFailureSummary owns the reply-line rendering rule: failing probes are
// named with their failing answers; passing or skipped edges render nothing.
test("edgeFailureSummary names failing probes and nothing else", () => {
  expect(edgeFailureSummary({ skipped: true, reason: "dry-run" })).toBeNull();
  expect(
    edgeFailureSummary({
      skipped: false,
      http: { url: `http://${DOMAIN}/`, pass: true, status_code: 301, location: APEX },
      www: { url: `https://${WWW}/`, pass: true, status_code: 308, location: APEX },
    }),
  ).toBeNull();
  expect(
    edgeFailureSummary({
      skipped: false,
      http: { url: `http://${DOMAIN}/`, pass: false, status_code: 200, location: null },
      www: { url: `https://${WWW}/`, pass: false, status_code: 200, location: null },
    }),
  ).toBe("http 200; www 200");
  expect(
    edgeFailureSummary({
      skipped: false,
      http: { url: `http://${DOMAIN}/`, pass: true, status_code: 301, location: APEX },
      www: { url: `https://${WWW}/`, pass: false, unresolved: "NXDOMAIN" },
    }),
  ).toBe("www unresolved");
  expect(
    edgeFailureSummary({
      skipped: false,
      http: { url: `http://${DOMAIN}/`, pass: false, error: "cert provisioning" },
      www: { url: `https://${WWW}/`, pass: true, status_code: 301, location: APEX },
    }),
  ).toBe("http error");
  expect(
    edgeFailureSummary({
      skipped: false,
      http: { url: `http://${DOMAIN}/`, pass: false, status_code: 301, location: "https://other.example.net/" },
      www: { url: `https://${WWW}/`, pass: true, status_code: 301, location: APEX },
    }),
  ).toBe("http 301 to https://other.example.net/");
});
