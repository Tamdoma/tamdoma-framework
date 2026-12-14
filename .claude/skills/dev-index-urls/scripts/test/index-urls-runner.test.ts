import { afterEach, beforeEach, expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createMonkeyIndexerRestClient } from "../libraries/monkey-indexer-rest";
import { main, type IndexRequest, type RunnerOutput } from "../run-index-urls";
import { RecordedRequest, installMiFetchMock, jsonResponse } from "./_helpers/mi-rest-mock";

const originalEnv = { ...process.env };
const originalFetch = globalThis.fetch;
const originalLog = console.log;
const originalError = console.error;
const requests: RecordedRequest[] = [];

const tempRoot = (): string => mkdtempSync(join(tmpdir(), "index-urls-"));

beforeEach(() => {
  process.env = { ...originalEnv, MONKEY_INDEXER_API_KEY: "monkey-secret", PRIMEINDEXER_API_KEY: "prime-secret" };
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
});

test("Monkey client resolves the key once, sends one page as a urls array, and redacts error bodies", async () => {
  const client = createMonkeyIndexerRestClient(0);
  await client.submit(["https://fixture.test/"]);
  const submitRequest = requests.find((request) => request.url.includes("/submit"));
  expect(submitRequest?.authorization).toBe("Bearer monkey-secret");
  expect(JSON.parse(submitRequest?.body ?? "{}")).toEqual({ urls: ["https://fixture.test/"] });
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
  const client = createMonkeyIndexerRestClient(0);
  await expect(client.submit(["https://fixture.test/"])).rejects.toThrow("SERVER_ERROR");
});

test("a POST is sent exactly once on a 500", async () => {
  installMiFetchMock(requests, (request) => request.url.includes("/submit")
    ? jsonResponse({ error: "down" }, { status: 500 })
    : undefined);
  const client = createMonkeyIndexerRestClient();
  await expect(client.submit(["https://fixture.test/"])).rejects.toThrow("SERVER_ERROR");
  expect(requests.filter((request) => request.url.includes("/submit"))).toHaveLength(1);
});

const runDirect = async (urls: string[]): Promise<RunnerOutput> => {
  const root = tempRoot();
  const record_path = join(root, "indexing-record.json");
  const file = join(root, "request.json");
  const invoke = async (request: IndexRequest): Promise<RunnerOutput> => {
    const lines: string[] = [];
    console.log = (line: string): void => { lines.push(line); };
    writeFileSync(file, JSON.stringify(request));
    await main(["--request", file]);
    return JSON.parse(lines[0]) as RunnerOutput;
  };
  try {
    const quote = await invoke({ action: "quote", record_path, indexer: "monkey", source: { kind: "urls", urls } });
    if (quote.status === "halted") return quote;
    return await invoke({ action: "submit", record_path, approved_quote_id: quote.quote_id! });
  } finally {
    console.log = originalLog;
    rmSync(root, { recursive: true, force: true });
  }
};

test("all accepted URLs produce a confirmed batch", async () => {
  const result = await runDirect(["https://fixture.test/a", "https://fixture.test/b"]);
  expect(result.status).toBe("ok");
  expect(result.halt).toBeNull();
  expect(result.batches?.[0]).toMatchObject({ state: "confirmed", url_count: 2, credits_remaining: 98 });
  expect(result.batches?.[0]?.tracking_ids).toHaveLength(2);
});

test("a key with no expiry is accepted", async () => {
  installMiFetchMock(requests, (request) => request.url.includes("/me")
    ? jsonResponse({ credits: { balance: 100, reserved: 0, available: 100 }, rate_limit: { remaining_minute: 10, remaining_day: 100 }, token: { expires_at: null } })
    : undefined);
  const result = await runDirect(["https://fixture.test/a"]);
  expect(result.status).toBe("ok");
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
    })
    : undefined);
  const result = await runDirect(["https://fixture.test/a", "https://fixture.test/rejected", "notaurl"]);
  expect(result.status).toBe("halted");
  expect(result.halt?.code).toBe("PARTIAL_REJECT");
});

test("insufficient credits preflight halts before submit", async () => {
  installMiFetchMock(requests, (request) => request.url.includes("/me")
    ? jsonResponse({ credits: { balance: 1, reserved: 0, available: 1 }, token: { expires_at: "2099-01-01T00:00:00.000Z" } }, { status: 402 })
    : undefined);
  const result = await runDirect(["https://fixture.test/a", "https://fixture.test/b"]);
  expect(result.status).toBe("halted");
  expect(result.halt?.code).toBe("INSUFFICIENT_CREDITS");
  expect(requests.filter((request) => request.url.includes("/submit"))).toHaveLength(0);
});

test("503 indexing_paused maps to INDEXING_PAUSED without retries", async () => {
  installMiFetchMock(requests, (request) => request.url.includes("/submit")
    ? jsonResponse({ error_code: "indexing_paused" }, { status: 503 })
    : undefined);
  const result = await runDirect(["https://fixture.test/a"]);
  expect(result.status).toBe("halted");
  expect(result.halt?.code).toBe("INDEXING_PAUSED");
});

test("503 without indexing_paused maps to SERVER_ERROR without retries", async () => {
  installMiFetchMock(requests, (request) => request.url.includes("/submit")
    ? jsonResponse({ error_code: "maintenance" }, { status: 503 })
    : undefined);
  const result = await runDirect(["https://fixture.test/a"]);
  expect(result.status).toBe("halted");
  expect(result.halt?.code).toBe("SERVER_ERROR");

  expect(requests.filter((request) => request.url.includes("/submit"))).toHaveLength(1);
});

test("401 surfaces INVALID_API_KEY immediately", async () => {
  installMiFetchMock(requests, (request) => request.url.includes("/submit")
    ? jsonResponse({ error: "monkey-secret" }, { status: 401 })
    : undefined);
  const result = await runDirect(["https://fixture.test/a"]);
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
  const result = await runDirect(["notaurl"]);
  expect(result.status).toBe("halted");
  expect(result.halt?.code).toBe("INVALID_INPUT");
  expect(result.halt?.status).toBe(422);
  expect(requests.filter((request) => request.url.includes("/submit"))).toHaveLength(1);
});

test("non-enveloped error bodies use the strict SERVER_ERROR parse behavior", async () => {
  installMiFetchMock(requests, (request) => request.url.includes("/submit")
    ? new Response(JSON.stringify({ error: "monkey-secret" }), { status: 401 })
    : undefined);
  const result = await runDirect(["https://fixture.test/a"]);
  expect(result.status).toBe("halted");
  expect(result.halt?.code).toBe("SERVER_ERROR");
  expect(result.halt?.status).toBe(401);
  expect(result.halt?.response_body).toContain("<redacted>");
});

test("runner chunks 120 URLs into three submit calls", async () => {
  const urls = Array.from({ length: 120 }, (_, index) => `https://fixture.test/${index}`);
  const result = await runDirect(urls);
  const submitRequests = requests.filter((request) => request.url.includes("/submit"));
  expect(result.status).toBe("ok");
  expect(result.batches?.length).toBe(3);
  expect(submitRequests).toHaveLength(3);
  expect(submitRequests.flatMap((request) => JSON.parse(request.body!).urls)).toEqual(urls);
  expect(result.batches?.flatMap((batch) => batch.tracking_ids)).toHaveLength(120);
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
    })
    : undefined);
  const result = await runDirect(["https://fixture.test/a", "https://fixture.test/b"]);
  expect(result.status).toBe("halted");
  expect(result.halt?.code).toBe("SERVER_ERROR");
  expect(result.halt?.message).toContain("tracking_ids count mismatch");
});

test("mid-run halt keeps accepted URLs before a credit halt", async () => {
  const urls = Array.from({ length: 120 }, (_, index) => `https://fixture.test/${index}`);
  let submitAttempts = 0;
  installMiFetchMock(requests, (request) => {
    if (!request.url.includes("/submit")) return undefined;
    submitAttempts += 1;
    return submitAttempts === 2
      ? jsonResponse({ error: "credits" }, { status: 402 })
      : undefined;
  });
  const result = await runDirect(urls);
  expect(result.status).toBe("halted");
  expect(result.halt?.code).toBe("INSUFFICIENT_CREDITS");
  expect(result.batches?.[0]).toMatchObject({ state: "confirmed", url_count: 50 });
  expect(result.batches?.[0]?.tracking_ids).toHaveLength(50);
  expect(requests.filter((request) => request.url.includes("/submit"))).toHaveLength(2);
});

test("empty urls in direct mode halts with EMPTY_URL_LIST before any fetch", async () => {
  const result = await runDirect([]);
  expect(result.status).toBe("halted");
  expect(result.halt?.code).toBe("EMPTY_URL_LIST");
  expect(requests).toHaveLength(0);
});

test("main prints exactly one parseable JSON line for a quote", async () => {
  const root = tempRoot();
  const lines: string[] = [];
  try {
    const requestPath = join(root, "request.json");
    writeFileSync(requestPath, `${JSON.stringify({
      action: "quote",
      record_path: join(root, "indexing-record.json"),
      indexer: "monkey",
      source: { kind: "urls", urls: ["https://fixture.test/a"] },
    })}\n`, "utf8");
    console.log = (message?: unknown): void => {
      lines.push(String(message));
    };
    const exitCode = await main(["--request", requestPath]);
    expect(exitCode).toBe(0);
    expect(lines).toHaveLength(1);
    const printed = JSON.parse(lines[0]) as { status: string; action: string; new_pages: number; halt: unknown };
    expect(printed).toMatchObject({ status: "ok", action: "quote", new_pages: 1, halt: null });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
