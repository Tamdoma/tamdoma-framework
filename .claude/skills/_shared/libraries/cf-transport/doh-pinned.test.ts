import { afterEach, expect, test } from "bun:test";
import https from "node:https";
import net from "node:net";
import { existsSync } from "node:fs";
import { mkdir, readFile, mkdtemp, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { cloudflareTransport } from "./index";
import type { CloudflareTransport, DohQueryInput, DohQueryResult } from "./index";
import { checkLiveness } from "../../../dev-cf-pages-deploy/subroutines/validation/liveness";

const FIXTURES = fileURLToPath(new URL("./test-fixtures/doh", import.meta.url));
const CLOUDFLARE = "https://cloudflare-dns.com/dns-query";
const GOOGLE = "https://dns.google/resolve";

const originalFetch = globalThis.fetch;
const roots: string[] = [];
afterEach(async () => {
  globalThis.fetch = originalFetch;
  for (const root of roots.splice(0)) await import("node:fs/promises").then((fs) => fs.rm(root, { recursive: true, force: true }));
});

const fixtureBody = async (resolver: "cloudflare" | "google", name: string, type: "A" | "AAAA"): Promise<string> =>
  readFile(path.join(FIXTURES, `${resolver}-${name}-${type}.json`), "utf8");

// DoH fake: routes resolver URL + query params to the recorded bodies and
// hand-written negatives; anything else records the URL and throws so a
// hostname fetch (the criterion-6 boundary) can never silently pass.
type DohRoute = { kind: "fixture"; file: string } | { kind: "json"; body: string; status?: number } | { kind: "hang" } | { kind: "throw"; message: string };
const dohFetch = (routes: Record<string, DohRoute>, seen: string[]) =>
  (async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = new URL(typeof input === "string" || input instanceof URL ? String(input) : input.url);
    seen.push(url.href);
    if (url.hostname !== "cloudflare-dns.com" && url.hostname !== "dns.google") {
      throw new TypeError("offline test: non-DoH fetch " + url.href);
    }
    const key = `${url.hostname}|${url.searchParams.get("name")}|${url.searchParams.get("type")}`;
    const route = routes[key] ?? routes[`${url.hostname}|*|*`] ?? { kind: "json", body: '{"Status":3}' } as DohRoute;
    if (route.kind === "hang") {
      await new Promise((resolve, reject) => {
        const onAbort = () => reject(new DOMException("The operation timed out.", "TimeoutError"));
        if (init?.signal?.aborted) onAbort();
        else init?.signal?.addEventListener("abort", onAbort);
      });
    }
    if (route.kind === "throw") throw new TypeError(route.message);
    const body = route.kind === "fixture" ? await readFile(path.join(FIXTURES, route.file), "utf8") : route.body;
    return new Response(body, {
      status: route.kind === "json" && route.status !== undefined ? route.status : 200,
      headers: { "content-type": "application/dns-json" },
    });
  }) as typeof fetch;

const query = (input: Omit<DohQueryInput, "fetcher">, fetcher: typeof fetch) =>
  cloudflareTransport().queryDns({ ...input, fetcher });

test("a recorded CNAME-first reply yields only the type-A address", async () => {
  const seen: string[] = [];
  const fetcher = dohFetch({ [`cloudflare-dns.com|www.github.com|1`]: { kind: "fixture", file: "cloudflare-www.github.com-A.json" } }, seen);
  const result = await query({ hostname: "www.github.com", resolvers: [CLOUDFLARE], types: [1], perRequestCapMs: 5000 }, fetcher);
  expect(result.positive.get(1)).toEqual(["140.82.121.3"]);
  expect(seen).toEqual([`${CLOUDFLARE}?name=www.github.com&type=1`]);
});

test("one resolver hung or failing does not block the other in one poll", async () => {
  const seen: string[] = [];
  const fetcher = dohFetch({
    [`cloudflare-dns.com|example.com|1`]: { kind: "hang" },
    [`dns.google|example.com|1`]: { kind: "fixture", file: "google-example.com-A.json" },
  }, seen);
  const started = performance.now();
  const result = await query({ hostname: "example.com", resolvers: [CLOUDFLARE, GOOGLE], types: [1], perRequestCapMs: 200 }, fetcher);
  const elapsed = performance.now() - started;
  expect(result.positive.get(1)).toEqual(["172.66.147.243", "104.20.23.154"]);
  // The first positive returns without waiting for the other resolver: the
  // hung one may still be in flight, so only its timing is asserted.
  expect(elapsed).toBeLessThan(200);
  const google = result.outcomes.find((outcome) => outcome.resolver === GOOGLE);
  expect(google?.outcome.kind).toBe("addresses");
});

test("NXDOMAIN and failure outcomes stay apart, and every failure is named per resolver", async () => {
  const fetcher = dohFetch({
    [`cloudflare-dns.com|deploy-lane-proof.invalid|1`]: { kind: "fixture", file: "cloudflare-deploy-lane-proof.invalid-A.json" },
    [`dns.google|deploy-lane-proof.invalid|1`]: { kind: "throw", message: "ECONNREFUSED" },
  }, []);
  const result = await query({ hostname: "deploy-lane-proof.invalid", resolvers: [CLOUDFLARE, GOOGLE], types: [1], perRequestCapMs: 5000 }, fetcher);
  expect(result.positive.get(1)).toBeUndefined();
  const cloudflare = result.outcomes.find((outcome) => outcome.resolver === CLOUDFLARE);
  const google = result.outcomes.find((outcome) => outcome.resolver === GOOGLE);
  expect(cloudflare?.outcome.kind).toBe("nxdomain");
  expect(google?.outcome.kind).toBe("failure");
  expect(google?.outcome.kind === "failure" ? google.outcome.error : "").toContain("ECONNREFUSED");
});

test("a positive for one type never cuts off another type still pending", async () => {
  const fetcher = dohFetch({
    [`cloudflare-dns.com|example.com|1`]: { kind: "fixture", file: "cloudflare-example.com-A.json" },
    [`cloudflare-dns.com|example.com|28`]: { kind: "hang" },
  }, []);
  // With types [1, 28] the type-28 request is deliberately capped well past
  // the point the type-1 positive lands: a shared first-positive return would
  // drop the 28 outcome entirely.
  const result = await query({ hostname: "example.com", resolvers: [CLOUDFLARE], types: [1, 28], perRequestCapMs: 150 }, fetcher);
  expect(result.positive.get(1)).toEqual(["104.20.23.154", "172.66.147.243"]);
  const typeAaaa = result.outcomes.find((outcome) => outcome.type === 28);
  expect(typeAaaa).toBeDefined();
});

test("a completed type does not wait for a redundant resolver after the other type has no answer", async () => {
  const fetcher: typeof fetch = dohFetch({
    [`cloudflare-dns.com|example.com|1`]: { kind: "fixture", file: "cloudflare-example.com-A.json" },
    [`dns.google|example.com|1`]: { kind: "hang" },
    [`cloudflare-dns.com|example.com|28`]: { kind: "json", body: '{"Status":0,"Answer":[]}' },
    [`dns.google|example.com|28`]: { kind: "json", body: '{"Status":0,"Answer":[]}' },
  }, []);
  const result = await query({ hostname: "example.com", resolvers: [CLOUDFLARE, GOOGLE], types: [1, 28], perRequestCapMs: 150 }, fetcher);
  expect(result.positive.get(1)).toEqual(["104.20.23.154", "172.66.147.243"]);
  expect(result.outcomes.filter((outcome) => outcome.type === 28)).toHaveLength(2);
  expect(result.outcomes.some((outcome) => outcome.resolver === GOOGLE && outcome.type === 1)).toBe(false);
});

// Criterion 2: a successful AAAA reply keeps its own positive next to A.
// Dropping type-28 answers from the result must turn this case red.
test("a successful AAAA reply lands in its own positive beside A", async () => {
  const fetcher = dohFetch({
    [`cloudflare-dns.com|example.com|1`]: { kind: "fixture", file: "cloudflare-example.com-A.json" },
    [`cloudflare-dns.com|example.com|28`]: { kind: "fixture", file: "cloudflare-example.com-AAAA.json" },
    [`dns.google|example.com|1`]: { kind: "fixture", file: "google-example.com-A.json" },
    [`dns.google|example.com|28`]: { kind: "json", body: '{"Status":0,"Answer":[]}' },
  }, []);
  const result = await query({ hostname: "example.com", resolvers: [CLOUDFLARE, GOOGLE], types: [1, 28], perRequestCapMs: 5000 }, fetcher);
  // Either resolver may win the raced A request; only Google answers AAAA.
  expect(result.positive.get(1)).toSatisfy((addresses) =>
    ["104.20.23.154", "172.66.147.243"].every((a) => addresses.includes(a)) && addresses.length === 2);
  expect(result.positive.get(28)).toEqual(["2606:4700:10::6814:179a", "2606:4700:10::ac42:93f3"]);
});

test("Status values other than 0 and 3 and non-JSON bodies are DoH failures", async () => {
  const servfail = dohFetch({
    [`cloudflare-dns.com|example.com|1`]: { kind: "json", body: '{"Status":2,"Answer":[]}' },
  }, []);
  const servfailResult = await query({ hostname: "example.com", resolvers: [CLOUDFLARE], types: [1], perRequestCapMs: 5000 }, servfail);
  expect(servfailResult.outcomes[0]?.outcome.kind).toBe("failure");

  const garbage = dohFetch({ [`cloudflare-dns.com|example.com|1`]: { kind: "json", body: "not-json{" } }, []);
  const garbageResult = await query({ hostname: "example.com", resolvers: [CLOUDFLARE], types: [1], perRequestCapMs: 5000 }, garbage);
  expect(garbageResult.outcomes[0]?.outcome.kind).toBe("failure");

  const httpError = dohFetch({ [`cloudflare-dns.com|example.com|1`]: { kind: "json", body: "{}", status: 503 } }, []);
  const httpResult = await query({ hostname: "example.com", resolvers: [CLOUDFLARE], types: [1], perRequestCapMs: 5000 }, httpError);
  expect(httpResult.outcomes[0]?.outcome.kind).toBe("failure");

  // One resolver is a supported call: its own answer comes back.
  const single = dohFetch({ [`dns.google|example.com|1`]: { kind: "fixture", file: "google-example.com-A.json" } }, []);
  const singleResult = await query({ hostname: "example.com", resolvers: [GOOGLE], types: [1], perRequestCapMs: 5000 }, single);
  expect(singleResult.positive.get(1)).toEqual(["172.66.147.243", "104.20.23.154"]);
});

// Pinned fetch at the real boundary: a local TLS server under a test CA, the
// hostname URL never leaving as a hostname (readiness proof 3 shape).
const runOpenssl = async (args: string[]): Promise<void> => {
  const proc = Bun.spawn(["openssl", ...args], { stdout: "pipe", stderr: "pipe" });
  const [exitCode, stdout, stderr] = await Promise.all([
    proc.exited,
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
  ]);
  if (exitCode !== 0) throw new Error("openssl " + args.join(" ") + " failed: " + stderr + stdout);
};

type TlsServer = { port: number; ca: string; hostHeader: string | null; serverName: string | null; close: () => Promise<void> };

const tlsServer = async (hosts: string[]): Promise<TlsServer> => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "doh-pinned-tls-"));
  roots.push(dir);
  const caKey = path.join(dir, "ca.key");
  const caCrt = path.join(dir, "ca.crt");
  await runOpenssl(["req", "-x509", "-newkey", "rsa:2048", "-keyout", caKey, "-out", caCrt, "-days", "825", "-nodes", "-subj", "/CN=Test CA"]);
  const serverKey = path.join(dir, "server.key");
  const serverCsr = path.join(dir, "server.csr");
  const serverCrt = path.join(dir, "server.crt");
  const sanFile = path.join(dir, "san.ext");
  await runOpenssl(["req", "-newkey", "rsa:2048", "-nodes", "-keyout", serverKey, "-out", serverCsr, "-subj", "/CN=" + hosts[0]]);
  await writeFile(sanFile, "subjectAltName=" + hosts.map((host) => "DNS:" + host).join(",") + "\n");
  await runOpenssl(["x509", "-req", "-in", serverCsr, "-CA", caCrt, "-CAkey", caKey, "-CAcreateserial", "-out", serverCrt, "-days", "825", "-extfile", sanFile]);
  const [ca, key, cert] = await Promise.all([readFile(caCrt, "utf8"), readFile(serverKey, "utf8"), readFile(serverCrt, "utf8")]);
  const state: TlsServer = { port: 0, ca, hostHeader: null, serverName: null, close: async () => {} };
  const server = https.createServer({ key, cert }, (req, res) => {
    state.hostHeader = req.headers.host ?? null;
    res.writeHead(200, { "content-type": "text/html" });
    res.end("<!doctype html><title>tls-ok</title>");
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve());
  });
  const address = server.address();
  state.port = typeof address === "object" && address !== null ? address.port : 0;
  state.close = () => new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
  return state;
};

test("pinned fetch serves the page at the address with the hostname certificate, keeping port and Host", async () => {
  const server = await tlsServer(["site-1.example.test"]);
  try {
    const transport = cloudflareTransport();
    const response = await transport.pinnedFetch(
      `https://site-1.example.test:${server.port}/page`,
      "127.0.0.1",
      { tls: { ca: server.ca } } as RequestInit,
    );
    expect(response.status).toBe(200);
    expect(await response.text()).toContain("tls-ok");
    expect(server.hostHeader).toBe("site-1.example.test");
  } finally {
    await server.close();
  }
});

test("pinned fetch rejects an address whose certificate does not match the hostname", async () => {
  const server = await tlsServer(["other.example.test"]);
  try {
    const transport = cloudflareTransport();
    await expect(
      transport.pinnedFetch(`https://site-1.example.test:${server.port}/`, "127.0.0.1", { tls: { ca: server.ca } } as RequestInit),
    ).rejects.toThrow();
  } finally {
    await server.close();
  }
});

test("without a caller ca the same connection fails, proving ca is applied and verification stays on", async () => {
  const server = await tlsServer(["site-1.example.test"]);
  try {
    const transport = cloudflareTransport();
    await expect(
      transport.pinnedFetch(`https://site-1.example.test:${server.port}/`, "127.0.0.1"),
    ).rejects.toThrow();
  } finally {
    await server.close();
  }
});

test("one liveness round reaches the serving TLS address after another address times out", async () => {
  const server: TlsServer = await tlsServer(["site-1.example.test"]);
  const sockets: Set<net.Socket> = new Set();
  const stalled: net.Server = net.createServer((socket: net.Socket): void => { sockets.add(socket); });
  try {
    await new Promise<void>((resolve, reject): void => {
      stalled.once("error", reject);
      stalled.listen(server.port, "127.0.0.2", resolve);
    });
    const config: Parameters<typeof checkLiveness>[0]["config"] = {
      network_id: "tls-round",
      infrastructure: { cf_hosting_pool: [], liveness_check_attempts: 1, liveness_check_timeout_seconds: 1 },
    };
    const doh = async (): Promise<DohQueryResult> => ({
      positive: new Map([[1, ["127.0.0.2", "127.0.0.1"]]]), outcomes: [],
    });
    const pinned: CloudflareTransport["pinnedFetch"] = (url, address, init): Promise<Response> =>
      cloudflareTransport().pinnedFetch(url, address, { ...init, tls: { ca: server.ca } } as RequestInit);
    const result: Awaited<ReturnType<typeof checkLiveness>> = await checkLiveness({
      domain: "site-1.example.test", url: `https://site-1.example.test:${server.port}/`, config,
    }, { doh, pinned });
    expect(result.livenessCheck).toMatchObject({ skipped: false, attempts: 1, status_code: 200, title: "tls-ok" });
    expect(server.hostHeader).toBe("site-1.example.test");
  } finally {
    for (const socket of sockets) socket.destroy();
    await new Promise<void>((resolve, reject): void => {
      stalled.close((error?: Error): void => { if (error) reject(error); else resolve(); });
    });
    await server.close();
  }
});
