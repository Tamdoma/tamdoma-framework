import { afterEach, beforeEach, expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createMonkeyIndexerRestClient } from "../libraries/monkey-indexer-rest";
import { main, runIndexUrls } from "../run-index-urls";
import { RecordedRequest, installMiFetchMock, jsonResponse } from "./_helpers/mi-rest-mock";

const originalEnv = { ...process.env };
const originalFetch = globalThis.fetch;
const originalLog = console.log;
const originalError = console.error;
const originalSleep = Bun.sleep;
const requests: RecordedRequest[] = [];

beforeEach(() => {
  process.env = { ...originalEnv, MONKEY_INDEXER_API_KEY: "monkey-secret" };
  requests.length = 0;
  console.log = originalLog;
  console.error = originalError;
  installMiFetchMock(requests);
});

afterEach(() => {
  process.env = { ...originalEnv };
  globalThis.fetch = originalFetch;
  console.log = originalLog;
  console.error = originalError;
  Bun.sleep = originalSleep;
});

test("Monkey Indexer REST resolves the key once and redacts error bodies", async () => {
  const client = createMonkeyIndexerRestClient(0);
  await client.submit(["https://fixture.test/"]);
  expect(requests.find((request) => request.url.includes("/submit"))?.authorization).toBe("Bearer monkey-secret");
  installMiFetchMock(requests, (request) => request.url.includes("/submit")
    ? jsonResponse({ error: "monkey-secret" }, { status: 500 })
    : undefined);
  await expect(client.submit(["https://fixture.test/"])).rejects.toThrow("<redacted>");
});

test("missing API key uses the shared MISSING_ENV halt", () => {
  delete process.env.MONKEY_INDEXER_API_KEY;
  expect(() => createMonkeyIndexerRestClient()).toThrow("MISSING_ENV");
});

test("malformed success envelope becomes SERVER_ERROR", async () => {
  installMiFetchMock(requests, (request) => request.url.includes("/submit")
    ? new Response(JSON.stringify({ success: true, message: "ok" }), { status: 200 })
    : undefined);
  const result = await runIndexUrls({ mode: "direct", urls: ["https://fixture.test/"] });
  expect(result.status).toBe("halted");
  expect(result.halt?.code).toBe("SERVER_ERROR");
});

test("all accepted URLs produce an accepted contract", async () => {
  const result = await runIndexUrls({ mode: "direct", urls: ["https://fixture.test/a", "https://fixture.test/b"] });
  expect(result.status).toBe("accepted");
  expect(result.halt).toBeNull();
  expect(result.submitted).toEqual(["https://fixture.test/a", "https://fixture.test/b"]);
  expect(result.rejected).toBe(0);
  expect(result.tracking_ids).toHaveLength(2);
  expect(result.credits_remaining).toBe(98);
  expect(result.secret_refs).toEqual(["MONKEY_INDEXER_API_KEY"]);
});

test("a key with no expiry is accepted", async () => {
  installMiFetchMock(requests, (request) => request.url.includes("/me")
    ? jsonResponse({ credits: { balance: 100, reserved: 0, available: 100 }, token: { expires_at: null } })
    : undefined);
  const result = await runIndexUrls({ mode: "direct", urls: ["https://fixture.test/a"] });
  expect(result.status).toBe("accepted");
  expect(result.halt).toBeNull();
});

test("rejected or invalid URLs halt with PARTIAL_REJECT", async () => {
  installMiFetchMock(requests, (request) => request.url.includes("/submit")
    ? jsonResponse({
      submitted: 1,
      rejected: 1,
      invalid_urls: ["notaurl"],
      tracking_ids: ["01JTEST"],
      credits_remaining: 98,
      errors: [],
    })
    : undefined);
  const result = await runIndexUrls({ mode: "direct", urls: ["https://fixture.test/a", "https://fixture.test/rejected", "notaurl"] });
  expect(result.status).toBe("halted");
  expect(result.halt?.code).toBe("PARTIAL_REJECT");
});

test("insufficient credits preflight halts before submit", async () => {
  installMiFetchMock(requests, (request) => request.url.includes("/me")
    ? jsonResponse({ credits: { balance: 1, reserved: 0, available: 1 }, token: { expires_at: "2099-01-01T00:00:00.000Z" } }, { status: 402 })
    : undefined);
  const result = await runIndexUrls({ mode: "direct", urls: ["https://fixture.test/a", "https://fixture.test/b"] });
  expect(result.status).toBe("halted");
  expect(result.halt?.code).toBe("INSUFFICIENT_CREDITS");
  expect(requests.filter((request) => request.url.includes("/submit"))).toHaveLength(0);
});

test("mid-submit 402 halts without partial submit context", async () => {
  installMiFetchMock(requests, (request) => request.url.includes("/submit")
    ? jsonResponse({ submitted: 1, credits_remaining: 0 }, { status: 402 })
    : undefined);
  const result = await runIndexUrls({ mode: "direct", urls: ["https://fixture.test/a"] });
  expect(result.status).toBe("halted");
  expect(result.halt?.code).toBe("INSUFFICIENT_CREDITS");
  expect(result.halt).not.toHaveProperty("partial_submit");
});

test("429 retries before accepting", async () => {
  const sleepCalls: number[] = [];
  Bun.sleep = (async (milliseconds: number): Promise<void> => {
    sleepCalls.push(milliseconds);
  }) as typeof Bun.sleep;
  let submitAttempts = 0;
  installMiFetchMock(requests, (request) => {
    if (!request.url.includes("/submit")) return undefined;
    submitAttempts += 1;
    return submitAttempts === 1
      ? jsonResponse({ error: "busy" }, { status: 429 })
      : undefined;
  });
  const result = await runIndexUrls({ mode: "direct", urls: ["https://fixture.test/a"] });
  expect(result.status).toBe("accepted");
  expect(sleepCalls).toEqual([1000]);
  expect(requests.filter((request) => request.url.includes("/submit"))).toHaveLength(2);
});

test("500 retries malformed bodies before raising SERVER_ERROR", async () => {
  const sleepCalls: number[] = [];
  Bun.sleep = (async (milliseconds: number): Promise<void> => {
    sleepCalls.push(milliseconds);
  }) as typeof Bun.sleep;
  installMiFetchMock(requests, (request) => request.url.includes("/submit")
    ? new Response("{", { status: 500 })
    : undefined);
  const result = await runIndexUrls({ mode: "direct", urls: ["https://fixture.test/a"] });
  expect(result.status).toBe("halted");
  expect(result.halt?.code).toBe("SERVER_ERROR");
  expect(result.halt?.status).toBe(500);
  expect(sleepCalls).toEqual([1000, 2000]);
  expect(requests.filter((request) => request.url.includes("/submit"))).toHaveLength(3);
});

test("503 indexing_paused maps to INDEXING_PAUSED after retries", async () => {
  const sleepCalls: number[] = [];
  Bun.sleep = (async (milliseconds: number): Promise<void> => {
    sleepCalls.push(milliseconds);
  }) as typeof Bun.sleep;
  installMiFetchMock(requests, (request) => request.url.includes("/submit")
    ? jsonResponse({ error_code: "indexing_paused" }, { status: 503 })
    : undefined);
  const result = await runIndexUrls({ mode: "direct", urls: ["https://fixture.test/a"] });
  expect(result.status).toBe("halted");
  expect(result.halt?.code).toBe("INDEXING_PAUSED");
  expect(sleepCalls).toEqual([1000, 2000]);
});

test("503 without indexing_paused maps to SERVER_ERROR after retries", async () => {
  const sleepCalls: number[] = [];
  Bun.sleep = (async (milliseconds: number): Promise<void> => {
    sleepCalls.push(milliseconds);
  }) as typeof Bun.sleep;
  installMiFetchMock(requests, (request) => request.url.includes("/submit")
    ? jsonResponse({ error_code: "maintenance" }, { status: 503 })
    : undefined);
  const result = await runIndexUrls({ mode: "direct", urls: ["https://fixture.test/a"] });
  expect(result.status).toBe("halted");
  expect(result.halt?.code).toBe("SERVER_ERROR");
  expect(sleepCalls).toEqual([1000, 2000]);
  expect(requests.filter((request) => request.url.includes("/submit"))).toHaveLength(3);
});

test("401 surfaces INVALID_API_KEY immediately", async () => {
  installMiFetchMock(requests, (request) => request.url.includes("/submit")
    ? jsonResponse({ error: "monkey-secret" }, { status: 401 })
    : undefined);
  const result = await runIndexUrls({ mode: "direct", urls: ["https://fixture.test/a"] });
  expect(result.status).toBe("halted");
  expect(result.halt?.code).toBe("INVALID_API_KEY");
  expect(result.halt?.status).toBe(401);
  expect(result.halt?.response_body).toContain("<redacted>");
  expect(requests.filter((request) => request.url.includes("/submit"))).toHaveLength(1);
});

test("422 surfaces INVALID_INPUT immediately", async () => {
  installMiFetchMock(requests, (request) => request.url.includes("/submit")
    ? jsonResponse({ invalid_urls: ["notaurl"] }, { status: 422 })
    : undefined);
  const result = await runIndexUrls({ mode: "direct", urls: ["notaurl"] });
  expect(result.status).toBe("halted");
  expect(result.halt?.code).toBe("INVALID_INPUT");
  expect(result.halt?.status).toBe(422);
  expect(requests.filter((request) => request.url.includes("/submit"))).toHaveLength(1);
});

test("non-enveloped error bodies use the strict SERVER_ERROR parse behavior", async () => {
  installMiFetchMock(requests, (request) => request.url.includes("/submit")
    ? new Response(JSON.stringify({ error: "monkey-secret" }), { status: 401 })
    : undefined);
  const result = await runIndexUrls({ mode: "direct", urls: ["https://fixture.test/a"] });
  expect(result.status).toBe("halted");
  expect(result.halt?.code).toBe("SERVER_ERROR");
  expect(result.halt?.status).toBe(401);
  expect(result.halt?.response_body).toContain("<redacted>");
});

test("health failure halts before credit spend or submit", async () => {
  const sleepCalls: number[] = [];
  Bun.sleep = (async (milliseconds: number): Promise<void> => {
    sleepCalls.push(milliseconds);
  }) as typeof Bun.sleep;
  installMiFetchMock(requests, (request) => new URL(request.url).pathname === "/api/v1"
    ? jsonResponse({ error: "down" }, { status: 500 })
    : undefined);
  const result = await runIndexUrls({ mode: "direct", urls: ["https://fixture.test/a"] });
  expect(result.status).toBe("halted");
  expect(result.halt?.code).toBe("HEALTH_PREFLIGHT_FAILED");
  expect(sleepCalls).toEqual([1000, 2000]);
  expect(requests.filter((request) => request.url.includes("/submit"))).toHaveLength(0);
});

test("hour or day exhaustion halts instead of sleeping", async () => {
  installMiFetchMock(requests, (request) => request.url.includes("/me")
    ? jsonResponse(
      { credits: { balance: 100, reserved: 0, available: 100 }, token: { expires_at: "2099-01-01T00:00:00.000Z" } },
      { rateLimit: { remaining_hour: 0, remaining_day: 100 } },
    )
    : undefined);
  const result = await runIndexUrls({ mode: "direct", urls: ["https://fixture.test/a"] });
  expect(result.status).toBe("halted");
  expect(result.halt?.code).toBe("RATE_LIMITED");
  expect(requests.filter((request) => request.url.includes("/submit"))).toHaveLength(0);
});

test("minute near-exhaustion sleeps to the reset boundary and proceeds", async () => {
  const sleepCalls: number[] = [];
  Bun.sleep = (async (milliseconds: number): Promise<void> => {
    sleepCalls.push(milliseconds);
  }) as typeof Bun.sleep;
  installMiFetchMock(requests, (request) => request.url.includes("/me")
    ? jsonResponse(
      { credits: { balance: 100, reserved: 0, available: 100 }, token: { expires_at: "2099-01-01T00:00:00.000Z" } },
      { rateLimit: { remaining_minute: 1, reset_minute_seconds: 3 } },
    )
    : undefined);
  const result = await runIndexUrls({ mode: "sitemap", urls: ["https://fixture.test/a", "https://fixture.test/b"] });
  expect(result.status).toBe("accepted");
  expect(sleepCalls).toEqual([3000]);
  expect(requests.filter((request) => request.url.includes("/submit"))).toHaveLength(1);
});

test("runner chunks 120 URLs into three submit calls", async () => {
  const urls = Array.from({ length: 120 }, (_, index) => `https://fixture.test/${index}`);
  const result = await runIndexUrls({ mode: "direct", urls });
  const submitRequests = requests.filter((request) => request.url.includes("/submit"));
  expect(result.status).toBe("accepted");
  expect(result.input.batches).toBe(3);
  expect(submitRequests).toHaveLength(3);
  expect(result.submitted).toEqual(urls);
  expect(result.tracking_ids).toHaveLength(120);
  expect(result.rejected).toBe(0);
  expect(JSON.parse(submitRequests[0].body ?? "{}")).toMatchObject({ urls: urls.slice(0, 50) });
});

test("all-accepted tracking mismatch halts with SERVER_ERROR", async () => {
  installMiFetchMock(requests, (request) => request.url.includes("/submit")
    ? jsonResponse({
      submitted: 2,
      rejected: 0,
      invalid_urls: [],
      tracking_ids: ["01JTEST"],
      credits_remaining: 98,
      errors: [],
    })
    : undefined);
  const result = await runIndexUrls({ mode: "direct", urls: ["https://fixture.test/a", "https://fixture.test/b"] });
  expect(result.status).toBe("halted");
  expect(result.halt?.code).toBe("SERVER_ERROR");
  expect(result.halt?.message).toContain("tracking_ids count mismatch");
});

test("mid-run halt keeps accepted URLs and exact remaining URLs", async () => {
  const urls = Array.from({ length: 120 }, (_, index) => `https://fixture.test/${index}`);
  let submitAttempts = 0;
  installMiFetchMock(requests, (request) => {
    if (!request.url.includes("/submit")) return undefined;
    submitAttempts += 1;
    return submitAttempts === 2
      ? jsonResponse({ error: "credits" }, { status: 402 })
      : undefined;
  });
  const result = await runIndexUrls({ mode: "direct", urls });
  expect(result.status).toBe("halted");
  expect(result.halt?.code).toBe("INSUFFICIENT_CREDITS");
  expect(result.submitted).toEqual(urls.slice(0, 50));
  expect(result.tracking_ids).toHaveLength(50);
  expect(result.halt?.remaining_urls).toEqual(urls.slice(50));
  expect(requests.filter((request) => request.url.includes("/submit"))).toHaveLength(2);
});

test("empty urls in direct mode halts with EMPTY_URL_LIST before any fetch", async () => {
  const result = await runIndexUrls({ mode: "direct", urls: [] });
  expect(result.status).toBe("halted");
  expect(result.halt?.code).toBe("EMPTY_URL_LIST");
  expect(result.input.url_count).toBe(0);
  expect(requests).toHaveLength(0);
});

test("empty urls in sitemap mode halts with EMPTY_URL_LIST before any fetch", async () => {
  const result = await runIndexUrls({ mode: "sitemap", urls: [] });
  expect(result.status).toBe("halted");
  expect(result.halt?.code).toBe("EMPTY_URL_LIST");
  expect(result.input.url_count).toBe(0);
  expect(requests).toHaveLength(0);
});

test("main prints exactly one parseable JSON object", async () => {
  const root = mkdtempSync(join(tmpdir(), "mi-runner-"));
  const lines: string[] = [];
  try {
    const requestPath = join(root, "request.json");
    writeFileSync(requestPath, `${JSON.stringify({ mode: "direct", urls: ["https://fixture.test/a"] })}\n`, "utf8");
    console.log = (message?: unknown): void => {
      lines.push(String(message));
    };
    const exitCode = await main(["--request", requestPath]);
    expect(exitCode).toBe(0);
    expect(lines).toHaveLength(1);
    expect(JSON.parse(lines[0])).toMatchObject({ status: "accepted", halt: null });
    expect(JSON.parse(lines[0]).rate_limit).toEqual({
      remaining_minute: 100,
      remaining_hour: 1000,
      remaining_day: 10000,
    });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
