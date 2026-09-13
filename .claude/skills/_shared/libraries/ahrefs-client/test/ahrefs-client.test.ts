import { afterEach, beforeEach, expect, test } from "bun:test";
import { createAhrefsClient, deriveQuotaState, extractNamedRows } from "../index";

const originalEnv = { ...process.env };
const originalFetch = globalThis.fetch;

type RecordedRequest = {
  url: string;
  authorization: string | null;
};

type MockRoute = (url: string) => Response | undefined;

const requests: RecordedRequest[] = [];

const jsonResponse = (body: object, cost?: string, status = 200, headers: Record<string, string> = {}): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: cost === undefined ? headers : { ...headers, "x-api-units-cost-total-actual": cost },
  });

const authorizationHeader = (headers: HeadersInit | undefined): string | null => {
  if (headers instanceof Headers) return headers.get("Authorization");
  if (Array.isArray(headers)) return headers.find(([key]) => key.toLowerCase() === "authorization")?.[1] ?? null;
  return headers?.Authorization ?? headers?.authorization ?? null;
};

const installFetchMock = (route?: MockRoute): void => {
  const fetchMock = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = String(input);
    requests.push({ url, authorization: authorizationHeader(init?.headers) });
    const routed = route?.(url);
    if (routed !== undefined) return routed;
    if (url.includes("limits-and-usage")) {
      return jsonResponse({ limits_and_usage: {
        units_limit_api_key: 1000,
        units_usage_api_key: 100,
        units_limit_workspace: 1200,
        units_usage_workspace: 200,
      } }, "1");
    }
    if (url.includes("domain-rating")) return jsonResponse({ domain_rating: { domain_rating: 42, ahrefs_rank: 12345 } }, "50");
    if (url.includes("backlinks-stats")) return jsonResponse({ metrics: { live_refdomains: 210, live: 900 } }, "50");
    if (url.includes("/site-explorer/metrics")) return jsonResponse({ metrics: { org_keywords: 1240, org_traffic: 300, org_cost: 5100 } }, "50");
    if (url.includes("organic-keywords")) {
      return jsonResponse({ keywords: [{ keyword: "repair service", best_position: 4, volume: 900, keyword_difficulty: 17, sum_traffic: 120 }] }, "100");
    }
    if (url.includes("organic-competitors")) {
      return jsonResponse({ competitors: [{ competitor_domain: "rival.test", keywords_common: 44, share: 0.2 }] }, "50");
    }
    if (url.includes("matching-terms")) {
      return jsonResponse({ keywords: [{ keyword: "boiler repair", volume: 700, difficulty: 9, cpc: 120, traffic_potential: 850 }] }, "100");
    }
    if (url.includes("/keywords-explorer/overview")) {
      return jsonResponse({ keywords: [{ keyword: "boiler repair", volume: 700, difficulty: 9, cpc: 120, traffic_potential: 850, global_volume: 2100 }] }, "50");
    }
    if (url.includes("/serp-overview/serp-overview")) {
      return jsonResponse({ positions: [{ position: 1, url: "https://rival.test/boilers", type: ["organic"] }] }, "10");
    }
    return jsonResponse({ error: "missing route" }, undefined, 500);
  };
  globalThis.fetch = Object.assign(fetchMock, { preconnect: originalFetch.preconnect });
};

beforeEach(() => {
  process.env = { ...originalEnv, AHREFS_API_KEY: "ahrefs-shared-secret" };
  requests.length = 0;
  installFetchMock();
});

afterEach(() => {
  process.env = { ...originalEnv };
  globalThis.fetch = originalFetch;
});

test("missing API key uses the shared MISSING_ENV halt", () => {
  delete process.env.AHREFS_API_KEY;
  expect(() => createAhrefsClient()).toThrow("MISSING_ENV");
});

test("get sends bearer auth and captures the cost header", async () => {
  const client = createAhrefsClient(0);
  const result = await client.get("/keywords-explorer/overview", new URLSearchParams(), {
    extractRows: extractNamedRows("keywords"),
  });
  expect(requests[0].authorization).toBe("Bearer ahrefs-shared-secret");
  expect(requests[0].url.startsWith("https://api.ahrefs.com/v3/keywords-explorer/overview")).toBe(true);
  expect(result.costUnits).toBe(50);
  expect(result.costWarning).toBeUndefined();
});

const typecheckOnly = (): void => {
  const client = createAhrefsClient(0);
  // @ts-expect-error Generic get requires an explicit response extractor.
  void client.get("/keywords-explorer/overview", new URLSearchParams());
};
void typecheckOnly;

test("get reports a cost warning when the cost header is absent", async () => {
  installFetchMock(() => jsonResponse({ limits_and_usage: {
    units_limit_api_key: 1000,
    units_usage_api_key: 100,
    units_limit_workspace: 1200,
    units_usage_workspace: 200,
  } }));
  const client = createAhrefsClient(0);
  const result = await client.limitsAndUsage();
  expect(result.costUnits).toBeNull();
  expect(result.costWarning).toBe("missing x-api-units-cost-total-actual");
});

test("get retries 429 responses and then succeeds", async () => {
  let attempt = 0;
  installFetchMock(() => {
    attempt += 1;
    return attempt === 1
      ? jsonResponse({ error: "rate limited" }, undefined, 429, { "Retry-After": "0" })
      : jsonResponse({ limits_and_usage: {
        units_limit_api_key: 1000,
        units_usage_api_key: 100,
        units_limit_workspace: 1200,
        units_usage_workspace: 200,
      } }, "1");
  });
  const client = createAhrefsClient(1);
  const result = await client.limitsAndUsage();
  expect(attempt).toBe(2);
  expect(result.rows[0].units_usage_api_key).toBe(100);
});

test("get halts INVALID_API_KEY on 401 without retrying", async () => {
  installFetchMock(() => jsonResponse({ error: "unauthorized" }, undefined, 401));
  const client = createAhrefsClient(2);
  await expect(client.limitsAndUsage()).rejects.toThrow("INVALID_API_KEY: status=401");
  expect(requests).toHaveLength(1);
});

test("get redacts the resolved secret from error bodies", async () => {
  installFetchMock(() => jsonResponse({ error: "ahrefs-shared-secret" }, undefined, 500));
  const client = createAhrefsClient(0);
  await expect(client.limitsAndUsage()).rejects.toThrow("<redacted>");
});

test("get halts API_ERROR on malformed success JSON", async () => {
  const malformedFetch = async (): Promise<Response> => new Response("{", { status: 200 });
  globalThis.fetch = Object.assign(malformedFetch, { preconnect: originalFetch.preconnect });
  const client = createAhrefsClient(0);
  await expect(client.limitsAndUsage()).rejects.toThrow("API_ERROR: status=200");
});

test("limitsAndUsage extracts the strict limits_and_usage record", async () => {
  const client = createAhrefsClient(0);
  const result = await client.limitsAndUsage();
  expect(result.rows).toEqual([{
    units_limit_api_key: 1000,
    units_usage_api_key: 100,
    units_limit_workspace: 1200,
    units_usage_workspace: 200,
  }]);
});

test("list endpoints accept empty arrays and reject legacy and non-array envelopes", async () => {
  const client = createAhrefsClient(0);

  installFetchMock((url) => url.includes("organic-keywords")
    ? jsonResponse({ keywords: [] }, "1")
    : undefined);
  const empty = await client.siteExplorerOrganicKeywords("fixture.test", "us", "2026-07-07");
  expect(empty.rows).toEqual([]);

  installFetchMock((url) => url.includes("organic-keywords")
    ? jsonResponse({ zebra: null, rows: [{ keyword: "legacy" }], alpha: null }, "1")
    : undefined);
  await expect(client.siteExplorerOrganicKeywords("fixture.test", "us", "2026-07-07"))
    .rejects.toThrow("expected array member 'keywords'; actual top-level keys: alpha, rows, zebra");

  installFetchMock((url) => url.includes("organic-keywords")
    ? jsonResponse({ keywords: { keyword: "not-an-array" } }, "1")
    : undefined);
  await expect(client.siteExplorerOrganicKeywords("fixture.test", "us", "2026-07-07"))
    .rejects.toThrow("expected array member 'keywords'; actual top-level keys: keywords");
});

test("authority snapshot rejects a missing named record", async () => {
  installFetchMock((url) => url.includes("domain-rating")
    ? jsonResponse({ unexpected: { domain_rating: 42 } }, "1")
    : undefined);
  const client = createAhrefsClient(0);
  await expect(client.siteExplorerAuthoritySnapshot("fixture.test", "2026-07-07"))
    .rejects.toThrow("expected object member 'domain_rating'; actual top-level keys: unexpected");
});

test("deriveQuotaState encodes bounded, unlimited, invalid, and negative states", () => {
  expect(deriveQuotaState({
    units_limit_api_key: 1000,
    units_usage_api_key: 100,
    units_limit_workspace: 800,
    units_usage_workspace: 200,
  })).toEqual({ kind: "bounded", remaining: 600 });
  expect(deriveQuotaState({
    units_limit_api_key: null,
    units_usage_api_key: 100,
    units_limit_workspace: 800,
    units_usage_workspace: 200,
  })).toEqual({ kind: "bounded", remaining: 600 });
  expect(deriveQuotaState({
    units_limit_api_key: null,
    units_usage_api_key: 100,
    units_limit_workspace: null,
    units_usage_workspace: null,
  })).toEqual({ kind: "unlimited" });
  expect(deriveQuotaState({
    units_limit_api_key: null,
    units_usage_api_key: 100,
    units_limit_workspace: 800,
    units_usage_workspace: null,
  })).toEqual({
    kind: "invalid",
    reason: "units_usage_workspace must be a number when units_limit_workspace is numeric",
  });
  expect(deriveQuotaState({
    units_limit_api_key: 100,
    units_usage_api_key: 120,
    units_limit_workspace: null,
    units_usage_workspace: null,
  })).toEqual({ kind: "bounded", remaining: -20 });
});

test("authority snapshot merges domain rating, backlink stats, and metrics with summed cost", async () => {
  const client = createAhrefsClient(0);
  const result = await client.siteExplorerAuthoritySnapshot("https://fixture.test/", "2026-07-07");
  expect(requests.map((request) => new URL(request.url).pathname)).toEqual([
    "/v3/site-explorer/domain-rating",
    "/v3/site-explorer/backlinks-stats",
    "/v3/site-explorer/metrics",
  ]);
  expect(new URL(requests[0].url).searchParams.get("date")).toBe("2026-07-07");
  expect(result.rows).toEqual([{
    domain_rating: 42,
    ahrefs_rank: 12345,
    live_refdomains: 210,
    live: 900,
    org_keywords: 1240,
    org_traffic: 300,
    org_cost: 5100,
  }]);
  expect(result.costUnits).toBe(150);
});

test("organic keywords requests raw site-explorer fields including keyword_difficulty", async () => {
  const client = createAhrefsClient(0);
  const result = await client.siteExplorerOrganicKeywords("https://fixture.test/", "us", "2026-07-07", 25);
  const url = new URL(requests[0].url);
  expect(url.pathname).toBe("/v3/site-explorer/organic-keywords");
  expect(url.searchParams.get("select")).toBe("keyword,best_position,volume,keyword_difficulty,sum_traffic");
  expect(url.searchParams.get("limit")).toBe("25");
  expect(url.searchParams.get("country")).toBe("us");
  expect(result.rows[0].keyword_difficulty).toBe(17);
});

test("organic competitors requests raw competitor fields", async () => {
  const client = createAhrefsClient(0);
  const result = await client.siteExplorerOrganicCompetitors("https://fixture.test/", "us", "2026-07-07");
  const url = new URL(requests[0].url);
  expect(url.pathname).toBe("/v3/site-explorer/organic-competitors");
  expect(url.searchParams.get("select")).toBe("competitor_domain,keywords_common,share");
  expect(url.searchParams.get("limit")).toBe("10");
  expect(result.rows[0].competitor_domain).toBe("rival.test");
});

test("matching terms requests keywords-explorer fields including difficulty", async () => {
  const client = createAhrefsClient(0);
  const result = await client.keywordsExplorerMatchingTerms(["boiler repair", "boiler service"], "us", 50);
  const url = new URL(requests[0].url);
  expect(url.pathname).toBe("/v3/keywords-explorer/matching-terms");
  expect(url.searchParams.get("keywords")).toBe("boiler repair,boiler service");
  expect(url.searchParams.get("select")).toBe("keyword,volume,difficulty,cpc,traffic_potential");
  expect(url.searchParams.get("limit")).toBe("50");
  expect(url.searchParams.get("order_by")).toBe("volume:desc");
  expect(result.rows[0].difficulty).toBe(9);
});

test("keywords overview requests the overview shortlist fields", async () => {
  const client = createAhrefsClient(0);
  const result = await client.keywordsExplorerOverview(["boiler repair"], "us");
  const url = new URL(requests[0].url);
  expect(url.pathname).toBe("/v3/keywords-explorer/overview");
  expect(url.searchParams.get("select")).toBe("keyword,volume,difficulty,cpc,traffic_potential,global_volume");
  expect(result.rows[0].global_volume).toBe(2100);
});

test("serp overview requests ranking rows and halts SERP_API_ERROR on failure", async () => {
  const client = createAhrefsClient(0);
  const result = await client.serpOverview("boiler repair", "us");
  const url = new URL(requests[0].url);
  expect(url.pathname).toBe("/v3/serp-overview/serp-overview");
  expect(url.searchParams.get("keyword")).toBe("boiler repair");
  expect(url.searchParams.get("select")).toBe("position,url,type");
  expect(result.rows[0].url).toBe("https://rival.test/boilers");
  expect(result.rows[0].type).toBeUndefined();
  installFetchMock((mockUrl) =>
    mockUrl.includes("/serp-overview/serp-overview") ? jsonResponse({ error: "denied" }, undefined, 400) : undefined);
  await expect(client.serpOverview("boiler repair", "us")).rejects.toThrow("SERP_API_ERROR");
});
