import { afterEach, expect, test } from "bun:test";
import { CfTransportError, requestCf } from "./index";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

test("dry run returns shaped result without fetch", async () => {
  let fetches = 0;
  globalThis.fetch = (async () => {
    fetches += 1;
    return new Response("{}", { status: 500 });
  }) as unknown as typeof fetch;

  const response = await requestCf({
    auth: { apiToken: "secret-token", baseUrl: "https://api.cloudflare.com/client/v4/accounts/account-1" },
    path: "/workers/scripts",
    init: { method: "GET" },
    operation: "cf-test-dry-run",
    dryRun: true,
    dryRunResult: [{ id: "dry-run-worker", tag: "dry-run-tag" }],
  });

  expect(response.result).toEqual([{ id: "dry-run-worker", tag: "dry-run-tag" }]);
  expect(fetches).toBe(0);
});

test("api envelope failures are redacted typed errors", async () => {
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({
      success: false,
      result: {},
      errors: [{ code: 1000, message: "token secret-token cannot access this account" }],
    }), { status: 200 })) as unknown as typeof fetch;

  await expect(requestCf({
    auth: { apiToken: "secret-token", baseUrl: "https://api.cloudflare.com/client/v4/accounts/account-1" },
    path: "/builds/tokens",
    init: { method: "GET" },
    operation: "cf-test-envelope",
    dryRun: false,
    dryRunResult: [],
  })).rejects.toMatchObject({
    name: "CfTransportError",
    kind: "api_error",
    status: 200,
    body: '[{"code":1000,"message":"token <redacted> cannot access this account"}]',
  } satisfies Partial<CfTransportError>);
});

test("malformed success JSON raises a typed transport error", async () => {
  globalThis.fetch = (async () =>
    new Response("{not-json", { status: 200 })) as unknown as typeof fetch;

  await expect(requestCf({
    auth: { apiToken: "secret-token", baseUrl: "https://api.cloudflare.com/client/v4/accounts/account-1" },
    path: "/builds/tokens",
    init: { method: "GET" },
    operation: "cf-test-malformed-json",
    dryRun: false,
    dryRunResult: [],
  })).rejects.toMatchObject({
    name: "CfTransportError",
    kind: "api_error",
    status: 200,
    body: "{not-json",
  } satisfies Partial<CfTransportError>);
});

test("rate limits retry before raising typed rate limit error", async () => {
  const waits: number[] = [];
  globalThis.fetch = (async () =>
    new Response("rate limited", { status: 429, headers: { "Retry-After": "1" } })) as unknown as typeof fetch;

  await expect(requestCf({
    auth: { apiToken: "secret-token", baseUrl: "https://api.cloudflare.com/client/v4/accounts/account-1" },
    path: "/workers/scripts",
    init: { method: "GET" },
    operation: "cf-test-rate-limit",
    dryRun: false,
    dryRunResult: [],
    retries: 1,
    sleep: async (milliseconds) => {
      waits.push(milliseconds);
    },
  })).rejects.toMatchObject({ kind: "rate_limit", status: 429 });
  expect(waits).toEqual([1000]);
});

test("server errors retry and return the later success envelope", async () => {
  const statuses = [500, 200];
  const waits: number[] = [];
  globalThis.fetch = (async () => {
    const status = statuses.shift() ?? 200;
    return status === 200
      ? new Response(JSON.stringify({ success: true, result: [{ id: "worker", tag: "tag" }] }), { status })
      : new Response("temporary outage", { status });
  }) as unknown as typeof fetch;

  const response = await requestCf({
    auth: { apiToken: "secret-token", baseUrl: "https://api.cloudflare.com/client/v4/accounts/account-1" },
    path: "/workers/scripts",
    init: { method: "GET" },
    operation: "cf-test-server-retry",
    dryRun: false,
    dryRunResult: [],
    retries: 1,
    sleep: async (milliseconds) => {
      waits.push(milliseconds);
    },
  });

  expect(response.result).toEqual([{ id: "worker", tag: "tag" }]);
  expect(waits).toEqual([2000]);
});
