import { afterEach, beforeEach, expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createMonkeyIndexerRestClient } from "../libraries/monkey-indexer-rest";
import { IndexingRecord } from "../libraries/indexing-record";
import { main, runIndexRequest } from "../run-index-urls";
import { RecordedRequest, installMiFetchMock, jsonResponse } from "./_helpers/mi-rest-mock";

const originalEnv = { ...process.env };
const originalFetch = globalThis.fetch;
const originalLog = console.log;
const originalError = console.error;
const originalSleep = Bun.sleep;
const requests: RecordedRequest[] = [];

const tempRoot = (): string => mkdtempSync(join(tmpdir(), "index-urls-"));

const readRecord = (recordPath: string): IndexingRecord => JSON.parse(readFileSync(recordPath, "utf8")) as IndexingRecord;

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
  Bun.sleep = originalSleep;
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

test("a thrown fetch becomes a NETWORK_ERROR halt naming method and path", async () => {
  globalThis.fetch = Object.assign(async (): Promise<Response> => {
    throw new Error("socket gone");
  }, { preconnect: originalFetch.preconnect });
  const client = createMonkeyIndexerRestClient(0);
  const failure = await client.submit(["https://fixture.test/"]).catch((error: unknown) => error);
  expect(failure).toBeInstanceOf(Error);
  expect(String(failure)).toContain("NETWORK_ERROR");
  expect(String(failure)).toContain("POST /submit");
  expect(String(failure)).toContain("socket gone");
  expect(String(failure)).not.toContain("monkey-secret");
});

test("GET /me retries on 429 and then succeeds", async () => {
  const sleepCalls: number[] = [];
  Bun.sleep = (async (milliseconds: number): Promise<void> => {
    sleepCalls.push(milliseconds);
  }) as typeof Bun.sleep;
  let meAttempts = 0;
  installMiFetchMock(requests, (request) => {
    if (!request.url.includes("/me")) return undefined;
    meAttempts += 1;
    return meAttempts === 1 ? jsonResponse({ error: "busy" }, { status: 429 }) : undefined;
  });
  const client = createMonkeyIndexerRestClient();
  const me = await client.me();
  expect(me.credits.available).toBe(1000);
  expect(me.rate_limit).toEqual({ remaining_minute: 100, remaining_day: 10000 });
  expect(sleepCalls).toEqual([1000]);
  expect(meAttempts).toBe(2);
});

test("a POST is sent exactly once on a 500", async () => {
  installMiFetchMock(requests, (request) => request.url.includes("/submit")
    ? jsonResponse({ error: "down" }, { status: 500 })
    : undefined);
  const client = createMonkeyIndexerRestClient();
  await expect(client.submit(["https://fixture.test/"])).rejects.toThrow("SERVER_ERROR");
  expect(requests.filter((request) => request.url.includes("/submit"))).toHaveLength(1);
});

test("quote writes quoted batches, submit spends only the approved quote, and a re-quote counts confirmed pages", async () => {
  const root = tempRoot();
  const recordPath = join(root, "indexing-record.json");
  try {
    const quote = await runIndexRequest({
      action: "quote",
      record_path: recordPath,
      indexer: "monkey",
      source: { kind: "urls", urls: ["https://fixture.test/a", "https://fixture.test/b", "https://fixture.test/a"] },
    });
    expect(quote.status).toBe("ok");
    expect(quote.new_pages).toBe(2);
    expect(quote.duplicates_dropped).toBe(1);
    expect(quote.cost).toBe(2);
    expect(quote.balance).toBe(1000);
    expect(quote.batches).toHaveLength(1);
    expect(readRecord(recordPath).batches[0]?.state).toBe("quoted");

    const refused = await runIndexRequest({ action: "submit", record_path: recordPath, approved_quote_id: "q-other" });
    expect(refused.status).toBe("halted");
    expect(refused.halt?.code).toBe("APPROVAL_MISMATCH");
    expect(requests.filter((request) => request.url.includes("/submit"))).toHaveLength(0);

    const submitted = await runIndexRequest({ action: "submit", record_path: recordPath, approved_quote_id: quote.quote_id ?? "" });
    expect(submitted.status).toBe("ok");
    expect(submitted.batches?.[0]?.state).toBe("confirmed");
    expect(submitted.batches?.[0]?.tracking_ids).toHaveLength(2);
    expect(requests.filter((request) => request.url.includes("/submit"))).toHaveLength(1);
    expect(readRecord(recordPath).batches[0]?.state).toBe("confirmed");

    installMiFetchMock(requests, (request) => request.url.includes("primeindexer.com")
      ? new Response(JSON.stringify({ balance: 1000 }), { status: 200 })
      : undefined);
    const requote = await runIndexRequest({
      action: "quote",
      record_path: recordPath,
      indexer: "prime",
      source: { kind: "urls", urls: ["https://fixture.test/a", "https://fixture.test/b", "https://fixture.test/c"] },
    });
    expect(requote.status).toBe("ok");
    expect(requote.already_confirmed).toBe(2);
    expect(requote.new_pages).toBe(1);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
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
