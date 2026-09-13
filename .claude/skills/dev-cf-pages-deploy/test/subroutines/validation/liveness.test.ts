import { afterEach, expect, test } from "bun:test";
import { checkLiveness } from "../../../subroutines/validation/liveness";

const originalFetch = globalThis.fetch;

const htmlFetch = (async () =>
  new Response("<!doctype html><title>ok</title>", { status: 200, headers: { "content-type": "text/html" } })) as unknown as typeof fetch;

const input = (infrastructure: Record<string, unknown> = {}) => ({
  domain: "site-1.example.test",
  url: "https://site-1.example.test/",
  skipLiveness: false,
  dryRun: false,
  config: { infrastructure: { cf_hosting_pool: [], liveness_check_timeout_seconds: 1, ...infrastructure } },
} as unknown as Parameters<typeof checkLiveness>[0]);

const resolvedLookup = async () => [{ address: "203.0.113.1", family: 4 }];
const noSleep = async () => {};

afterEach(() => {
  globalThis.fetch = originalFetch;
});

test("liveness requires text/html title", async () => {
  globalThis.fetch = htmlFetch;
  const result = await checkLiveness(input(), { lookup: resolvedLookup, sleep: noSleep });
  expect(result.skipped).toBe(false);
  if (!result.skipped) expect(result.title).toBe("ok");
});

test("liveness rejects non-html response", async () => {
  globalThis.fetch = (async () =>
    new Response("{}", { status: 200, headers: { "content-type": "application/json" } })) as unknown as typeof fetch;
  await expect(checkLiveness(input(), { lookup: resolvedLookup, sleep: noSleep })).rejects.toThrow("LIVENESS_HTTP_ERROR");
});

test("liveness settles after lookup failures then probes once", async () => {
  let lookups = 0;
  let fetches = 0;
  globalThis.fetch = (async () => {
    fetches += 1;
    return new Response("<!doctype html><title>ok</title>", { status: 200, headers: { "content-type": "text/html" } });
  }) as unknown as typeof fetch;
  const result = await checkLiveness(input(), {
    lookup: async () => {
      lookups += 1;
      if (lookups < 3) throw new Error("ENOTFOUND");
      return [{ address: "203.0.113.1", family: 4 }];
    },
    sleep: noSleep,
  });
  expect(lookups).toBe(3);
  expect(fetches).toBe(1);
  expect(result.skipped).toBe(false);
});

test("liveness settle timeout halts before any fetch", async () => {
  let fetches = 0;
  globalThis.fetch = (async () => {
    fetches += 1;
    return new Response("<!doctype html><title>ok</title>", { status: 200, headers: { "content-type": "text/html" } });
  }) as unknown as typeof fetch;
  await expect(checkLiveness(input({ liveness_settle_timeout_sec: 0 }), {
    lookup: async () => { throw new Error("ENOTFOUND"); },
    sleep: noSleep,
  })).rejects.toThrow("LIVENESS_SETTLE_TIMEOUT");
  expect(fetches).toBe(0);
});

test("liveness honors configured attempts", async () => {
  let fetches = 0;
  globalThis.fetch = (async () => {
    fetches += 1;
    throw new Error("cert provisioning");
  }) as unknown as typeof fetch;
  await expect(checkLiveness(input({ liveness_check_attempts: 2, liveness_check_backoff_seconds: 0 }), {
    lookup: resolvedLookup,
    sleep: noSleep,
  })).rejects.toThrow("LIVENESS_CHECK_FAILED");
  expect(fetches).toBe(2);
});
