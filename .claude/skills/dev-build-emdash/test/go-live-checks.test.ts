import { afterEach, expect, test } from "bun:test";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { dump as dumpYaml } from "js-yaml";
import { CodedError, verifyGoLive } from "../scripts/verify-go-live";

const DOMAIN = "example.test";
const DOMAIN_IP = "203.0.113.10";
const WORKERS_HOST = "test-worker.example.workers.dev";
const WORKERS_URL = "https://" + WORKERS_HOST;
const WORKERS_IP = "203.0.113.20";
const ADMIN_ID = "admin-1";
const TOKEN = "tok-go-live-test-12345";

// Recorded DoH JSON payloads (shape from cloudflare-dns.com/dns-query).
const DOH_DOMAIN_PAYLOAD = {
  Status: 0, TC: false, RD: true, RA: true, AD: false, CD: false,
  Question: [{ name: DOMAIN + ".", type: 1 }],
  Answer: [{ name: DOMAIN + ".", type: 1, TTL: 300, data: DOMAIN_IP }],
};
const DOH_WORKERS_PAYLOAD = {
  Status: 0, TC: false, RD: true, RA: true, AD: false, CD: false,
  Question: [{ name: WORKERS_HOST + ".", type: 1 }],
  Answer: [{ name: WORKERS_HOST + ".", type: 1, TTL: 300, data: WORKERS_IP }],
};

const scratchRoots: string[] = [];
afterEach(async () => {
  while (scratchRoots.length > 0) {
    const root = scratchRoots.pop() as string;
    await rm(root, { recursive: true, force: true });
  }
});

const captureCoded = async (run: () => Promise<unknown>): Promise<CodedError> => {
  try {
    await run();
  } catch (error) {
    if (error instanceof CodedError) return error;
    throw error;
  }
  throw new Error("expected CodedError, call succeeded");
};

interface Fixture {
  dir: string;
  evidencePath: string;
  configPath: string;
}

const writeFixture = async (opts: {
  customStatus?: string;
  siteUrl?: string | null;
  workersMode?: "keep_enabled" | "disable_after_config_sync";
}): Promise<Fixture> => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "go-live-"));
  scratchRoots.push(dir);
  const evidence = {
    _schema_version: "2.0.0",
    _deploy_run_id: "go-live-test",
    deploy_action: "go_live",
    custom_domain_results: [{ hostname: DOMAIN, status: opts.customStatus ?? "declared_in_wrangler_config" }],
    ...(opts.siteUrl === null ? {} : { emdash_site_url: opts.siteUrl ?? "https://" + DOMAIN }),
  };
  const evidencePath = path.join(dir, "go-live-evidence.json");
  await writeFile(evidencePath, JSON.stringify(evidence, null, 2) + "\n");
  const config = {
    _schema_version: "4.0.0",
    account_label: "test",
    worker: {
      name: "test-worker",
      workers_dev_url: WORKERS_URL,
      workers_dev_post_go_live: opts.workersMode ?? "disable_after_config_sync",
    },
  };
  const configPath = path.join(dir, "deploy.yaml");
  await writeFile(configPath, dumpYaml(config));
  await mkdir(path.join(dir, "evidence"), { recursive: true });
  return { dir, evidencePath, configPath };
};

type Route = { status: number; headers?: Record<string, string>; body?: string };
type Routes = Record<string, Route>;

const SITEMAP_OK = '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://' + DOMAIN + '/page</loc></url></urlset>';
const ROBOTS_OK = "User-agent: *\nAllow: /\nSitemap: https://" + DOMAIN + "/sitemap.xml\n";
const MEDIA_LIST_OK = JSON.stringify({ data: { items: [{ id: "m1", storageKey: "key1", url: "/_emdash/api/media/file/key1" }], nextCursor: null, totalCount: 1 } });
const USERS_ONE = JSON.stringify({ data: { items: [{ id: ADMIN_ID, role: 50 }], nextCursor: null } });
const ADMIN_LINKED = JSON.stringify({ data: { item: { id: ADMIN_ID, oauthAccounts: [{ provider: "github", createdAt: "2026-01-01T00:00:00.000Z" }] } } });

const baseRoutes = (workersStatus: number): Routes => ({
  ["https://" + WORKERS_HOST + "/"]: { status: workersStatus },
  ["https://" + DOMAIN + "/sitemap.xml"]: { status: 200, body: SITEMAP_OK },
  ["https://" + DOMAIN + "/robots.txt"]: { status: 200, body: ROBOTS_OK },
  ["https://" + DOMAIN + "/_emdash/api/manifest"]: { status: 200 },
  ["https://" + DOMAIN + "/_emdash/admin"]: { status: 302, headers: { Location: "/_emdash/admin/login" } },
  ["https://" + DOMAIN + "/_emdash/api/media?limit=5"]: { status: 200, headers: { "Content-Type": "application/json" }, body: MEDIA_LIST_OK },
  ["https://" + DOMAIN + "/_emdash/api/media/file/key1"]: { status: 200, headers: { "Cache-Control": "public, max-age=3600", "Content-Type": "image/png" } },
  ["https://" + DOMAIN + "/_emdash/api/admin/users?limit=100"]: { status: 200, headers: { "Content-Type": "application/json" }, body: USERS_ONE },
  ["https://" + DOMAIN + "/_emdash/api/admin/users/" + ADMIN_ID]: { status: 200, headers: { "Content-Type": "application/json" }, body: ADMIN_LINKED },
});

const makeFetch = (record: { urls: string[]; accepts: Array<string | null> }): typeof fetch => {
  const fn = (async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    const url = String(input);
    record.urls.push(url);
    const headers = new Headers(init?.headers);
    record.accepts.push(headers.get("Accept"));
    const parsed = new URL(url);
    if (parsed.hostname !== "cloudflare-dns.com") return new Response("unexpected host", { status: 404 });
    const name = parsed.searchParams.get("name");
    const payload = name === DOMAIN ? DOH_DOMAIN_PAYLOAD : name === WORKERS_HOST ? DOH_WORKERS_PAYLOAD : null;
    if (payload === null) return new Response(JSON.stringify({ Status: 3 }), { status: 200, headers: { "Content-Type": "application/dns-json" } });
    return new Response(JSON.stringify(payload), { status: 200, headers: { "Content-Type": "application/dns-json" } });
  }) as unknown as typeof fetch;
  return fn;
};

const makeSpawn = (routes: Routes, record: { argvs: string[][] }) => {
  return async (argv: string[]): Promise<{ stdout: string; stderr: string; exitCode: number }> => {
    record.argvs.push([...argv]);
    const url = argv.find((a: string) => a.startsWith("https://")) ?? "";
    const route: Route | undefined = routes[url];
    if (route === undefined) return { stdout: "HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\n\r\n", stderr: "", exitCode: 0 };
    const oIdx = argv.indexOf("-o");
    const wantBody = oIdx >= 0 && argv[oIdx + 1] === "-";
    const reason = route.status === 200 ? "OK" : route.status === 302 ? "Found" : route.status === 404 ? "Not Found" : "Status";
    let head = "HTTP/1.1 " + String(route.status) + " " + reason + "\r\n";
    for (const [k, v] of Object.entries(route.headers ?? {})) head += k + ": " + v + "\r\n";
    head += "\r\n";
    const stdout = wantBody ? head + (route.body ?? "") : head;
    return { stdout, stderr: "", exitCode: 0 };
  };
};

const codes = (findings: Array<{ code: string }>): string[] => findings.map((f) => f.code);

test("happy path ok with disable_after_config_sync and 404 workers.dev", async () => {
  const fix = await writeFixture({});
  const fetchRec = { urls: [] as string[], accepts: [] as Array<string | null> };
  const spawnRec = { argvs: [] as string[][] };
  const res = await verifyGoLive({
    domain: DOMAIN, goLiveEvidencePath: fix.evidencePath, deployConfigPath: fix.configPath,
    adminUserId: ADMIN_ID, token: TOKEN, fetchImpl: makeFetch(fetchRec), spawnImpl: makeSpawn(baseRoutes(404), spawnRec),
  });
  expect(res.ok).toBe(true);
  expect(res.findings).toEqual([]);
});

test("AC1 every fetch hits cloudflare-dns.com and every curl carries --resolve", async () => {
  const fix = await writeFixture({});
  const fetchRec = { urls: [] as string[], accepts: [] as Array<string | null> };
  const spawnRec = { argvs: [] as string[][] };
  await verifyGoLive({
    domain: DOMAIN, goLiveEvidencePath: fix.evidencePath, deployConfigPath: fix.configPath,
    adminUserId: ADMIN_ID, token: TOKEN, fetchImpl: makeFetch(fetchRec), spawnImpl: makeSpawn(baseRoutes(404), spawnRec),
  });
  expect(fetchRec.urls.length).toBe(2);
  for (const url of fetchRec.urls) {
    expect(new URL(url).hostname).toBe("cloudflare-dns.com");
    expect(url).toContain("type=A");
  }
  expect(fetchRec.urls[0]).toContain("name=" + DOMAIN);
  expect(fetchRec.urls[1]).toContain("name=" + WORKERS_HOST);
  for (const accept of fetchRec.accepts) expect(accept).toBe("application/dns-json");
  expect(spawnRec.argvs.length).toBeGreaterThan(0);
  for (const argv of spawnRec.argvs) {
    expect(argv[0]).toBe("curl");
    expect(argv).toContain("--resolve");
    const rIdx = argv.indexOf("--resolve");
    const spec = argv[rIdx + 1] as string;
    expect(spec).toMatch(/:443:(203\.0\.113\.\d+)$/);
  }
  const bearerCalls = spawnRec.argvs.filter((a: string[]) => a.includes("-H"));
  expect(bearerCalls.length).toBeGreaterThan(0);
  for (const argv of bearerCalls) {
    const hIdx = argv.indexOf("-H");
    expect(argv[hIdx + 1]).toBe("Authorization: Bearer " + TOKEN);
  }
});

test("AC2 missing evidence halts before any poll", async () => {
  const fix = await writeFixture({});
  const fetchRec = { urls: [] as string[], accepts: [] as Array<string | null> };
  const spawnRec = { argvs: [] as string[][] };
  const err = await captureCoded(() => verifyGoLive({
    domain: DOMAIN, goLiveEvidencePath: path.join(fix.dir, "nope.json"), deployConfigPath: fix.configPath,
    adminUserId: ADMIN_ID, token: TOKEN, fetchImpl: makeFetch(fetchRec), spawnImpl: makeSpawn(baseRoutes(404), spawnRec),
  }));
  expect(err.code).toBe("GO_LIVE_NO_DEPLOY_EVIDENCE");
  expect(fetchRec.urls).toEqual([]);
  expect(spawnRec.argvs).toEqual([]);
});

test("AC2 non-success custom_domain_results halts before any poll", async () => {
  const fix = await writeFixture({ customStatus: "dry_run_config_declared" });
  const fetchRec = { urls: [] as string[], accepts: [] as Array<string | null> };
  const spawnRec = { argvs: [] as string[][] };
  const err = await captureCoded(() => verifyGoLive({
    domain: DOMAIN, goLiveEvidencePath: fix.evidencePath, deployConfigPath: fix.configPath,
    adminUserId: ADMIN_ID, token: TOKEN, fetchImpl: makeFetch(fetchRec), spawnImpl: makeSpawn(baseRoutes(404), spawnRec),
  }));
  expect(err.code).toBe("GO_LIVE_NO_DEPLOY_EVIDENCE");
  expect(fetchRec.urls).toEqual([]);
  expect(spawnRec.argvs).toEqual([]);
});

test("GO_LIVE_WORKERS_DEV fails on 200 when disable_after_config_sync expects 404", async () => {
  const fix = await writeFixture({ workersMode: "disable_after_config_sync" });
  const fetchRec = { urls: [] as string[], accepts: [] as Array<string | null> };
  const spawnRec = { argvs: [] as string[][] };
  const res = await verifyGoLive({
    domain: DOMAIN, goLiveEvidencePath: fix.evidencePath, deployConfigPath: fix.configPath,
    adminUserId: ADMIN_ID, token: TOKEN, fetchImpl: makeFetch(fetchRec), spawnImpl: makeSpawn(baseRoutes(200), spawnRec),
  });
  expect(res.ok).toBe(false);
  expect(codes(res.findings)).toContain("GO_LIVE_WORKERS_DEV");
});

test("GO_LIVE_WORKERS_DEV fails on 404 when keep_enabled expects 200", async () => {
  const fix = await writeFixture({ workersMode: "keep_enabled" });
  const fetchRec = { urls: [] as string[], accepts: [] as Array<string | null> };
  const spawnRec = { argvs: [] as string[][] };
  const res = await verifyGoLive({
    domain: DOMAIN, goLiveEvidencePath: fix.evidencePath, deployConfigPath: fix.configPath,
    adminUserId: ADMIN_ID, token: TOKEN, fetchImpl: makeFetch(fetchRec), spawnImpl: makeSpawn(baseRoutes(404), spawnRec),
  });
  expect(res.ok).toBe(false);
  expect(codes(res.findings)).toContain("GO_LIVE_WORKERS_DEV");
});

test("GO_LIVE_WORKERS_DEV passes on 200 when keep_enabled", async () => {
  const fix = await writeFixture({ workersMode: "keep_enabled" });
  const fetchRec = { urls: [] as string[], accepts: [] as Array<string | null> };
  const spawnRec = { argvs: [] as string[][] };
  const res = await verifyGoLive({
    domain: DOMAIN, goLiveEvidencePath: fix.evidencePath, deployConfigPath: fix.configPath,
    adminUserId: ADMIN_ID, token: TOKEN, fetchImpl: makeFetch(fetchRec), spawnImpl: makeSpawn(baseRoutes(200), spawnRec),
  });
  expect(res.ok).toBe(true);
});

test("GO_LIVE_SITEMAP_HOST fails when sitemap names another host", async () => {
  const fix = await writeFixture({});
  const fetchRec = { urls: [] as string[], accepts: [] as Array<string | null> };
  const spawnRec = { argvs: [] as string[][] };
  const routes = baseRoutes(404);
  routes["https://" + DOMAIN + "/sitemap.xml"] = { status: 200, body: '<urlset><url><loc>https://other.test/page</loc></url></urlset>' };
  const res = await verifyGoLive({
    domain: DOMAIN, goLiveEvidencePath: fix.evidencePath, deployConfigPath: fix.configPath,
    adminUserId: ADMIN_ID, token: TOKEN, fetchImpl: makeFetch(fetchRec), spawnImpl: makeSpawn(routes, spawnRec),
  });
  expect(res.ok).toBe(false);
  expect(codes(res.findings)).toContain("GO_LIVE_SITEMAP_HOST");
});

test("GO_LIVE_ROBOTS_HOST fails when robots names another host", async () => {
  const fix = await writeFixture({});
  const fetchRec = { urls: [] as string[], accepts: [] as Array<string | null> };
  const spawnRec = { argvs: [] as string[][] };
  const routes = baseRoutes(404);
  routes["https://" + DOMAIN + "/robots.txt"] = { status: 200, body: "User-agent: *\nSitemap: https://other.test/sitemap.xml\n" };
  const res = await verifyGoLive({
    domain: DOMAIN, goLiveEvidencePath: fix.evidencePath, deployConfigPath: fix.configPath,
    adminUserId: ADMIN_ID, token: TOKEN, fetchImpl: makeFetch(fetchRec), spawnImpl: makeSpawn(routes, spawnRec),
  });
  expect(res.ok).toBe(false);
  expect(codes(res.findings)).toContain("GO_LIVE_ROBOTS_HOST");
});

test("GO_LIVE_SITE_URL fails when evidence lacks the deployed site url", async () => {
  const fix = await writeFixture({ siteUrl: null });
  const fetchRec = { urls: [] as string[], accepts: [] as Array<string | null> };
  const spawnRec = { argvs: [] as string[][] };
  const res = await verifyGoLive({
    domain: DOMAIN, goLiveEvidencePath: fix.evidencePath, deployConfigPath: fix.configPath,
    adminUserId: ADMIN_ID, token: TOKEN, fetchImpl: makeFetch(fetchRec), spawnImpl: makeSpawn(baseRoutes(404), spawnRec),
  });
  expect(res.ok).toBe(false);
  expect(codes(res.findings)).toContain("GO_LIVE_SITE_URL");
});

test("GO_LIVE_MEDIA_HEADERS fails on wrong cache-control", async () => {
  const fix = await writeFixture({});
  const fetchRec = { urls: [] as string[], accepts: [] as Array<string | null> };
  const spawnRec = { argvs: [] as string[][] };
  const routes = baseRoutes(404);
  routes["https://" + DOMAIN + "/_emdash/api/media/file/key1"] = { status: 200, headers: { "Cache-Control": "public, max-age=0, must-revalidate" } };
  const res = await verifyGoLive({
    domain: DOMAIN, goLiveEvidencePath: fix.evidencePath, deployConfigPath: fix.configPath,
    adminUserId: ADMIN_ID, token: TOKEN, fetchImpl: makeFetch(fetchRec), spawnImpl: makeSpawn(routes, spawnRec),
  });
  expect(res.ok).toBe(false);
  expect(codes(res.findings)).toContain("GO_LIVE_MEDIA_HEADERS");
});

test("GO_LIVE_MEDIA_HEADERS fails on stale-while-revalidate", async () => {
  const fix = await writeFixture({});
  const fetchRec = { urls: [] as string[], accepts: [] as Array<string | null> };
  const spawnRec = { argvs: [] as string[][] };
  const routes = baseRoutes(404);
  routes["https://" + DOMAIN + "/_emdash/api/media/file/key1"] = { status: 200, headers: { "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400" } };
  const res = await verifyGoLive({
    domain: DOMAIN, goLiveEvidencePath: fix.evidencePath, deployConfigPath: fix.configPath,
    adminUserId: ADMIN_ID, token: TOKEN, fetchImpl: makeFetch(fetchRec), spawnImpl: makeSpawn(routes, spawnRec),
  });
  expect(res.ok).toBe(false);
  expect(codes(res.findings)).toContain("GO_LIVE_MEDIA_HEADERS");
});

test("GITHUB_SECOND_USER fails when users list holds a second user", async () => {
  const fix = await writeFixture({});
  const fetchRec = { urls: [] as string[], accepts: [] as Array<string | null> };
  const spawnRec = { argvs: [] as string[][] };
  const routes = baseRoutes(404);
  routes["https://" + DOMAIN + "/_emdash/api/admin/users?limit=100"] = {
    status: 200, headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ data: { items: [{ id: ADMIN_ID, role: 50 }, { id: "second-1", role: 50 }], nextCursor: null } }),
  };
  const res = await verifyGoLive({
    domain: DOMAIN, goLiveEvidencePath: fix.evidencePath, deployConfigPath: fix.configPath,
    adminUserId: ADMIN_ID, token: TOKEN, fetchImpl: makeFetch(fetchRec), spawnImpl: makeSpawn(routes, spawnRec),
  });
  expect(res.ok).toBe(false);
  expect(codes(res.findings)).toContain("GITHUB_SECOND_USER");
});

test("GO_LIVE_OAUTH_UNLINKED fails when admin has no github account", async () => {
  const fix = await writeFixture({});
  const fetchRec = { urls: [] as string[], accepts: [] as Array<string | null> };
  const spawnRec = { argvs: [] as string[][] };
  const routes = baseRoutes(404);
  routes["https://" + DOMAIN + "/_emdash/api/admin/users/" + ADMIN_ID] = {
    status: 200, headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ data: { item: { id: ADMIN_ID, oauthAccounts: [] } } }),
  };
  const res = await verifyGoLive({
    domain: DOMAIN, goLiveEvidencePath: fix.evidencePath, deployConfigPath: fix.configPath,
    adminUserId: ADMIN_ID, token: TOKEN, fetchImpl: makeFetch(fetchRec), spawnImpl: makeSpawn(routes, spawnRec),
  });
  expect(res.ok).toBe(false);
  expect(codes(res.findings)).toContain("GO_LIVE_OAUTH_UNLINKED");
});

test("GO_LIVE_MANIFEST fails on non-200 bearer manifest", async () => {
  const fix = await writeFixture({});
  const fetchRec = { urls: [] as string[], accepts: [] as Array<string | null> };
  const spawnRec = { argvs: [] as string[][] };
  const routes = baseRoutes(404);
  routes["https://" + DOMAIN + "/_emdash/api/manifest"] = { status: 403 };
  const res = await verifyGoLive({
    domain: DOMAIN, goLiveEvidencePath: fix.evidencePath, deployConfigPath: fix.configPath,
    adminUserId: ADMIN_ID, token: TOKEN, fetchImpl: makeFetch(fetchRec), spawnImpl: makeSpawn(routes, spawnRec),
  });
  expect(res.ok).toBe(false);
  expect(codes(res.findings)).toContain("GO_LIVE_MANIFEST");
});

test("GO_LIVE_ADMIN_REDIRECT fails when anonymous admin is not a login 302", async () => {
  const fix = await writeFixture({});
  const fetchRec = { urls: [] as string[], accepts: [] as Array<string | null> };
  const spawnRec = { argvs: [] as string[][] };
  const routes = baseRoutes(404);
  routes["https://" + DOMAIN + "/_emdash/admin"] = { status: 200 };
  const res = await verifyGoLive({
    domain: DOMAIN, goLiveEvidencePath: fix.evidencePath, deployConfigPath: fix.configPath,
    adminUserId: ADMIN_ID, token: TOKEN, fetchImpl: makeFetch(fetchRec), spawnImpl: makeSpawn(routes, spawnRec),
  });
  expect(res.ok).toBe(false);
  expect(codes(res.findings)).toContain("GO_LIVE_ADMIN_REDIRECT");
});

test("token never appears in findings", async () => {
  const fix = await writeFixture({});
  const fetchRec = { urls: [] as string[], accepts: [] as Array<string | null> };
  const spawnRec = { argvs: [] as string[][] };
  const routes = baseRoutes(200);
  routes["https://" + DOMAIN + "/sitemap.xml"] = { status: 200, body: '<urlset><url><loc>https://other.test/x</loc></url></urlset>' };
  const res = await verifyGoLive({
    domain: DOMAIN, goLiveEvidencePath: fix.evidencePath, deployConfigPath: fix.configPath,
    adminUserId: ADMIN_ID, token: TOKEN, fetchImpl: makeFetch(fetchRec), spawnImpl: makeSpawn(routes, spawnRec),
  });
  expect(res.ok).toBe(false);
  for (const f of res.findings) {
    expect(f.detail).not.toContain(TOKEN);
    expect(JSON.stringify(f)).not.toContain(TOKEN);
  }
});
