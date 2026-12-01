import { afterEach, expect, test } from "bun:test";
import { detachRm } from "./helpers/dev-boot";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { dump as dumpYaml } from "js-yaml";
import { CodedError, verifyGoLive } from "../scripts/verify-go-live";
import type { GoLiveContentDeps } from "../scripts/verify-go-live";
import { publishRevision } from "../scripts/content-update";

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
    detachRm(root);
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

// Stateful homepage cache model: the crawl step fetches every page-map
// route incl. "/", warming the edge; a successful publish POST purges it
// cold. Reads are recorded in record.homeReads so tests can prove the
// MISS-then-HIT sequence only follows a purge.
const makeSpawn = (routes: Routes, record: { argvs: string[][]; homeReads?: string[] }, opts?: { crawlExit?: number; neverWarm?: boolean; noPurge?: boolean }) => {
  const homeReads: string[] = [];
  record.homeReads = homeReads;
  let homeWarm = false;
  const readHome = (): string => {
    const cf: string = homeWarm ? "HIT" : "MISS";
    if (opts?.neverWarm !== true) homeWarm = true;
    return cf;
  };
  const publishSuffix = "/_emdash/api/content/pages/" + R6_HOME_ID + "/publish";
  return async (argv: string[]): Promise<{ stdout: string; stderr: string; exitCode: number }> => {
    record.argvs.push([...argv]);
    if (argv[0] !== "curl") {
      homeReads.push(readHome());
      return { stdout: "", stderr: "", exitCode: opts?.crawlExit ?? 0 };
    }
    const url = argv.find((a: string) => a.startsWith("https://")) ?? "";
    if (url === "https://" + DOMAIN + "/") {
      const cf: string = readHome();
      homeReads.push(cf);
      const head: string = "HTTP/1.1 200 OK\r\nCache-Control: no-cache\r\nCf-Cache-Status: " + cf + "\r\n\r\n";
      return { stdout: head, stderr: "", exitCode: 0 };
    }
    const route: Route | undefined = routes[url];
    if (route !== undefined && url.endsWith(publishSuffix) && route.status === 200 && opts?.noPurge !== true) homeWarm = false;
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
  await writeR6Project(fix.dir);
  const fetchRec = { urls: [] as string[], accepts: [] as Array<string | null> };
  const spawnRec = { argvs: [] as string[][] };
  const res = await verifyGoLive({
    domain: DOMAIN, goLiveEvidencePath: fix.evidencePath, deployConfigPath: fix.configPath,
    adminUserId: ADMIN_ID, token: TOKEN, fetchImpl: makeFetch(fetchRec), spawnImpl: makeSpawn(r6Routes(), spawnRec, { crawlExit: 0 }),
    projectRoot: fix.dir, contentDeps: r6Content({}),
  });
  expect(res.ok).toBe(true);
  expect(res.findings).toEqual([]);
});

test("AC1 every fetch hits cloudflare-dns.com and every curl carries --resolve", async () => {
  const fix = await writeFixture({});
  await writeFile(path.join(fix.dir, "page-entry-map.json"), JSON.stringify([{ route: "/", data_file: "src/data/pages/home.json", collection: "pages", entry_id: "home-id-1", blocks: [] }]));
  const fetchRec = { urls: [] as string[], accepts: [] as Array<string | null> };
  const spawnRec = { argvs: [] as string[][] };
  const contentPass: GoLiveContentDeps = {
    applyContentFix: (async () => ({ status: "applied", owner: "emdash", collection: "pages", entryId: "home-id-1", revAfterPublish: "rev-2", revAfterPut: "rev-2", updatedAtOrRevisionId: "rev-2", fieldPath: "blocks.b1.body", oldValue: "x", newValue: "y", dataPath: "src/data/pages/home.json", field: "body" })) as unknown as GoLiveContentDeps["applyContentFix"],
    publishRevision,
    proveServedPage: (async () => ({ ok: true, url: "", polls: [] })) as unknown as GoLiveContentDeps["proveServedPage"],
  };
  await verifyGoLive({
    domain: DOMAIN, goLiveEvidencePath: fix.evidencePath, deployConfigPath: fix.configPath,
    adminUserId: ADMIN_ID, token: TOKEN, fetchImpl: makeFetch(fetchRec), spawnImpl: makeSpawn(r6Routes(), spawnRec, { crawlExit: 0 }),
    projectRoot: fix.dir, contentDeps: contentPass,
  });
  expect(fetchRec.urls.length).toBe(2);
  for (const url of fetchRec.urls) {
    expect(new URL(url).hostname).toBe("cloudflare-dns.com");
    expect(url).toContain("type=1");
  }
  expect(fetchRec.urls[0]).toContain("name=" + DOMAIN);
  expect(fetchRec.urls[1]).toContain("name=" + WORKERS_HOST);
  for (const accept of fetchRec.accepts) expect(accept).toBe("application/dns-json");
  expect(spawnRec.argvs.length).toBeGreaterThan(0);
  const crawlCalls: string[][] = [];
  for (const argv of spawnRec.argvs) {
    if (argv[0] !== "curl") {
      crawlCalls.push(argv);
      expect(argv.join(" ")).toContain("crawl-compare.ts");
      expect(argv).toContain("--project");
      expect(argv).toContain("--base-url");
      expect(argv).toContain("--resolve");
      const rIdx = argv.indexOf("--resolve");
      expect(argv[rIdx + 1]).toBe(DOMAIN + ":443:" + DOMAIN_IP);
      continue;
    }
    expect(argv).toContain("--resolve");
    const rIdx = argv.indexOf("--resolve");
    const spec = argv[rIdx + 1] as string;
    expect(spec).toMatch(/:443:(203\.0\.113\.\d+)$/);
  }
  expect(crawlCalls.length).toBe(1);
  const bearerCalls = spawnRec.argvs.filter((a: string[]) => a[0] === "curl" && a.includes("-H"));
  expect(bearerCalls.length).toBeGreaterThan(0);
  for (const argv of bearerCalls) {
    const hIdx = argv.indexOf("-H");
    expect(argv[hIdx + 1]).toMatch(/^authorization: bearer /i);
    expect(argv[hIdx + 1]).toContain(TOKEN);
  }
});

const CNAME_FIRST_FIXTURE = path.resolve(
  import.meta.dir,
  "../../_shared/libraries/cf-transport/test-fixtures/doh/cloudflare-www.github.com-A.json",
);

// DoH fetch that serves `domainBody` for DOMAIN and DOH_WORKERS_PAYLOAD for
// WORKERS_HOST; any other name gets NXDOMAIN.
const makeCnameDohFetch = (domainBody: string): typeof fetch => {
  const fn = (async (input: string | URL | Request): Promise<Response> => {
    const parsed = new URL(String(input));
    if (parsed.hostname !== "cloudflare-dns.com") return new Response("unexpected host", { status: 404 });
    const name = parsed.searchParams.get("name");
    const body = name === DOMAIN ? domainBody : name === WORKERS_HOST ? JSON.stringify(DOH_WORKERS_PAYLOAD) : null;
    if (body === null) return new Response(JSON.stringify({ Status: 3 }), { status: 200, headers: { "Content-Type": "application/dns-json" } });
    return new Response(body, { status: 200, headers: { "Content-Type": "application/dns-json" } });
  }) as unknown as typeof fetch;
  return fn;
};

test("go-live pins the type-A address when a CNAME precedes it in the DoH answer", async () => {
  const fix = await writeFixture({});
  await writeR6Project(fix.dir);
  const fixtureBody = await readFile(CNAME_FIRST_FIXTURE, "utf8");
  const spawnRec = { argvs: [] as string[][] };
  await verifyGoLive({
    domain: DOMAIN, goLiveEvidencePath: fix.evidencePath, deployConfigPath: fix.configPath,
    adminUserId: ADMIN_ID, token: TOKEN, fetchImpl: makeCnameDohFetch(fixtureBody),
    spawnImpl: makeSpawn(r6Routes(), spawnRec, { crawlExit: 0 }),
    projectRoot: fix.dir, contentDeps: r6Content({}),
  });
  const resolveArgs = spawnRec.argvs.flatMap((argv: string[]) => argv.filter((a: string) => a.startsWith(DOMAIN + ":443:")));
  expect(resolveArgs.length).toBeGreaterThan(0);
  for (const spec of resolveArgs) expect(spec).toBe(DOMAIN + ":443:140.82.121.3");
});

test("go-live fails GO_LIVE_DNS_FAILED when the answer holds no type-A record", async () => {
  const fix = await writeFixture({});
  await writeR6Project(fix.dir);
  const spawnRec = { argvs: [] as string[][] };
  const err = await captureCoded(() => verifyGoLive({
    domain: DOMAIN, goLiveEvidencePath: fix.evidencePath, deployConfigPath: fix.configPath,
    adminUserId: ADMIN_ID, token: TOKEN,
    fetchImpl: makeCnameDohFetch(JSON.stringify({ Status: 0, Answer: [{ name: DOMAIN + ".", type: 5, TTL: 60, data: "github.com." }] })),
    spawnImpl: makeSpawn(r6Routes(), spawnRec, { crawlExit: 0 }),
    projectRoot: fix.dir, contentDeps: r6Content({}),
  }));
  expect(err.code).toBe("GO_LIVE_DNS_FAILED");
});

test("go-live fails GO_LIVE_DNS_FAILED on a DoH HTTP failure", async () => {
  const fix = await writeFixture({});
  await writeR6Project(fix.dir);
  const spawnRec = { argvs: [] as string[][] };
  const failingFetch = (async (): Promise<Response> => new Response("upstream error", { status: 500 })) as unknown as typeof fetch;
  const err = await captureCoded(() => verifyGoLive({
    domain: DOMAIN, goLiveEvidencePath: fix.evidencePath, deployConfigPath: fix.configPath,
    adminUserId: ADMIN_ID, token: TOKEN, fetchImpl: failingFetch,
    spawnImpl: makeSpawn(r6Routes(), spawnRec, { crawlExit: 0 }),
    projectRoot: fix.dir, contentDeps: r6Content({}),
  }));
  expect(err.code).toBe("GO_LIVE_DNS_FAILED");
});

test("AC2 missing evidence halts before any poll", async () => {
  const fix = await writeFixture({});
  const fetchRec = { urls: [] as string[], accepts: [] as Array<string | null> };
  const spawnRec = { argvs: [] as string[][] };
  const err = await captureCoded(() => verifyGoLive({
    domain: DOMAIN, goLiveEvidencePath: path.join(fix.dir, "nope.json"), deployConfigPath: fix.configPath,
    adminUserId: ADMIN_ID, token: TOKEN, fetchImpl: makeFetch(fetchRec), spawnImpl: makeSpawn(baseRoutes(404), spawnRec),
    projectRoot: fix.dir,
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
    projectRoot: fix.dir,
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
    projectRoot: fix.dir,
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
    projectRoot: fix.dir,
  });
  expect(res.ok).toBe(false);
  expect(codes(res.findings)).toContain("GO_LIVE_WORKERS_DEV");
});

test("GO_LIVE_WORKERS_DEV passes on 200 when keep_enabled", async () => {
  const fix = await writeFixture({ workersMode: "keep_enabled" });
  await writeR6Project(fix.dir);
  const fetchRec = { urls: [] as string[], accepts: [] as Array<string | null> };
  const spawnRec = { argvs: [] as string[][] };
  const routes = r6Routes();
  routes["https://" + WORKERS_HOST + "/"] = { status: 200 };
  const res = await verifyGoLive({
    domain: DOMAIN, goLiveEvidencePath: fix.evidencePath, deployConfigPath: fix.configPath,
    adminUserId: ADMIN_ID, token: TOKEN, fetchImpl: makeFetch(fetchRec), spawnImpl: makeSpawn(routes, spawnRec, { crawlExit: 0 }),
    projectRoot: fix.dir, contentDeps: r6Content({}),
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
    projectRoot: fix.dir,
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
    projectRoot: fix.dir,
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
    projectRoot: fix.dir,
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
    projectRoot: fix.dir,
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
    projectRoot: fix.dir,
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
    projectRoot: fix.dir,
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
    projectRoot: fix.dir,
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
    projectRoot: fix.dir,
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
    projectRoot: fix.dir,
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
    projectRoot: fix.dir,
  });
  expect(res.ok).toBe(false);
  for (const f of res.findings) {
    expect(f.detail).not.toContain(TOKEN);
    expect(JSON.stringify(f)).not.toContain(TOKEN);
  }
});

const R6_HOME_ID = "home-id-1";
const R6_ENTRY_GET = JSON.stringify({ success: true, data: { item: { id: R6_HOME_ID, data: { blocks: [{ _key: "b1", body: "Original text" }] } }, _rev: "rev-1" } });
const R6_PUBLISH_OK = JSON.stringify({ success: true, data: { item: { id: R6_HOME_ID, liveRevisionId: "rev-3", updatedAt: "2026-01-01T00:00:00.000Z" }, _rev: "rev-3" } });

const writeR6Project = async (dir: string): Promise<void> => {
  await writeFile(path.join(dir, "page-entry-map.json"), JSON.stringify([{ route: "/", data_file: "src/data/pages/home.json", collection: "pages", entry_id: R6_HOME_ID, blocks: [] }]));
};

const r6Routes = (): Routes => {
  const routes: Routes = baseRoutes(404);
  routes["https://" + DOMAIN + "/_emdash/api/content/pages/" + R6_HOME_ID] = { status: 200, headers: { "Content-Type": "application/json" }, body: R6_ENTRY_GET };
  routes["https://" + DOMAIN + "/_emdash/api/content/pages/" + R6_HOME_ID + "/compare"] = { status: 200, headers: { "Content-Type": "application/json" }, body: '{"success":true,"data":{"hasChanges":false}}' };
  routes["https://" + DOMAIN + "/_emdash/api/content/pages/" + R6_HOME_ID + "/publish"] = { status: 200, headers: { "Content-Type": "application/json" }, body: R6_PUBLISH_OK };
  return routes;
};

// publishRevision runs real: the cache precondition drives it through the
// pinned fetch, so the spawn stub sees the publish POST and cools the model.
const r6Content = (opts: { proveOk?: boolean; applyCalls?: { count: number } }): GoLiveContentDeps => ({
  applyContentFix: (async () => {
    if (opts.applyCalls !== undefined) opts.applyCalls.count += 1;
    return { status: "applied", owner: "emdash", collection: "pages", entryId: R6_HOME_ID, revAfterPublish: "rev-2", revAfterPut: "rev-2", updatedAtOrRevisionId: "rev-2", fieldPath: "blocks.b1.body", oldValue: "x", newValue: "y", dataPath: "src/data/pages/home.json", field: "body" };
  }) as unknown as GoLiveContentDeps["applyContentFix"],
  publishRevision,
  proveServedPage: (async () => ({ ok: opts.proveOk ?? true, url: "", polls: [] })) as unknown as GoLiveContentDeps["proveServedPage"],
});

test.each([true, false])("unlinked OAuth runs agent domain proofs and retains their result (proof ok: %s)", async (proveOk: boolean) => {
  const fix: Fixture = await writeFixture({});
  await writeR6Project(fix.dir);
  const fetchRec: { urls: string[]; accepts: Array<string | null> } = { urls: [], accepts: [] };
  const spawnRec: { argvs: string[][]; homeReads?: string[] } = { argvs: [] };
  const routes: Routes = r6Routes();
  routes["https://" + DOMAIN + "/_emdash/api/admin/users/" + ADMIN_ID] = {
    status: 200, body: JSON.stringify({ data: { item: { id: ADMIN_ID, oauthAccounts: [] } } }),
  };
  const applyCalls: { count: number } = { count: 0 };
  const res: Awaited<ReturnType<typeof verifyGoLive>> = await verifyGoLive({
    domain: DOMAIN, goLiveEvidencePath: fix.evidencePath, deployConfigPath: fix.configPath,
    adminUserId: ADMIN_ID, token: TOKEN, fetchImpl: makeFetch(fetchRec),
    spawnImpl: makeSpawn(routes, spawnRec, { crawlExit: 0 }),
    projectRoot: fix.dir, contentDeps: r6Content({ proveOk, applyCalls }),
  });
  expect(res.ok).toBe(false);
  expect(codes(res.findings)).toEqual(proveOk ? ["GO_LIVE_OAUTH_UNLINKED"] : ["GO_LIVE_OAUTH_UNLINKED", "GO_LIVE_PURGE"]);
  expect(spawnRec.argvs.some((argv: string[]) => argv.includes(path.join(import.meta.dir, "../scripts/crawl-compare.ts")))).toBe(true);
  expect(spawnRec.homeReads).toEqual(["MISS", "MISS", "HIT"]);
  expect(applyCalls.count).toBe(2);
});

test("unlinked OAuth does not bypass unsafe domain preconditions", async () => {
  const fix: Fixture = await writeFixture({});
  await writeR6Project(fix.dir);
  const fetchRec: { urls: string[]; accepts: Array<string | null> } = { urls: [], accepts: [] };
  const spawnRec: { argvs: string[][]; homeReads?: string[] } = { argvs: [] };
  const routes: Routes = r6Routes();
  routes["https://" + DOMAIN + "/_emdash/api/admin/users/" + ADMIN_ID] = {
    status: 200, body: JSON.stringify({ data: { item: { id: ADMIN_ID, oauthAccounts: [] } } }),
  };
  routes["https://" + DOMAIN + "/_emdash/api/manifest"] = { status: 403 };
  const applyCalls: { count: number } = { count: 0 };
  const res: Awaited<ReturnType<typeof verifyGoLive>> = await verifyGoLive({
    domain: DOMAIN, goLiveEvidencePath: fix.evidencePath, deployConfigPath: fix.configPath,
    adminUserId: ADMIN_ID, token: TOKEN, fetchImpl: makeFetch(fetchRec),
    spawnImpl: makeSpawn(routes, spawnRec, { crawlExit: 0 }),
    projectRoot: fix.dir, contentDeps: r6Content({ applyCalls }),
  });
  expect(res.ok).toBe(false);
  expect(codes(res.findings)).toContain("GO_LIVE_MANIFEST");
  expect(spawnRec.argvs.every((argv: string[]) => argv[0] === "curl")).toBe(true);
  expect(spawnRec.homeReads).toEqual([]);
  expect(applyCalls.count).toBe(0);
});

test("GO_LIVE_CRAWL fails on non-zero crawl exit", async () => {
  const fix = await writeFixture({});
  await writeR6Project(fix.dir);
  const fetchRec = { urls: [] as string[], accepts: [] as Array<string | null> };
  const spawnRec = { argvs: [] as string[][] };
  const res = await verifyGoLive({
    domain: DOMAIN, goLiveEvidencePath: fix.evidencePath, deployConfigPath: fix.configPath,
    adminUserId: ADMIN_ID, token: TOKEN, fetchImpl: makeFetch(fetchRec),
    spawnImpl: makeSpawn(r6Routes(), spawnRec, { crawlExit: 1 }),
    projectRoot: fix.dir, contentDeps: r6Content({}),
  });
  expect(res.ok).toBe(false);
  expect(codes(res.findings)).toContain("GO_LIVE_CRAWL");
  const crawl = spawnRec.argvs.find((a: string[]) => a[0] !== "curl") as string[];
  expect(crawl).toBeDefined();
  expect(crawl).toContain("--resolve");
  expect(crawl[crawl.indexOf("--resolve") + 1]).toBe(DOMAIN + ":443:" + DOMAIN_IP);
});

test("GO_LIVE_CACHE fails when second read is not HIT", async () => {
  const fix = await writeFixture({});
  await writeR6Project(fix.dir);
  const fetchRec = { urls: [] as string[], accepts: [] as Array<string | null> };
  const spawnRec = { argvs: [] as string[][] };
  const res = await verifyGoLive({
    domain: DOMAIN, goLiveEvidencePath: fix.evidencePath, deployConfigPath: fix.configPath,
    adminUserId: ADMIN_ID, token: TOKEN, fetchImpl: makeFetch(fetchRec),
    spawnImpl: makeSpawn(r6Routes(), spawnRec, { crawlExit: 0, neverWarm: true }),
    projectRoot: fix.dir, contentDeps: r6Content({}),
  });
  expect(res.ok).toBe(false);
  expect(codes(res.findings)).toContain("GO_LIVE_CACHE");
});

test("GO_LIVE_CACHE passes on MISS after purge then HIT and records the crawl warm read", async () => {
  const fix = await writeFixture({});
  await writeR6Project(fix.dir);
  const fetchRec = { urls: [] as string[], accepts: [] as Array<string | null> };
  const spawnRec: { argvs: string[][]; homeReads?: string[] } = { argvs: [] };
  const res = await verifyGoLive({
    domain: DOMAIN, goLiveEvidencePath: fix.evidencePath, deployConfigPath: fix.configPath,
    adminUserId: ADMIN_ID, token: TOKEN, fetchImpl: makeFetch(fetchRec),
    spawnImpl: makeSpawn(r6Routes(), spawnRec, { crawlExit: 0 }),
    projectRoot: fix.dir, contentDeps: r6Content({}),
  });
  expect(res.ok).toBe(true);
  // Crawl read, post-purge poll MISS, asserted HIT.
  expect(spawnRec.homeReads).toEqual(["MISS", "MISS", "HIT"]);
});

test("GO_LIVE_CACHE fails on permanent HIT when publish does not purge", async () => {
  const fix = await writeFixture({});
  await writeR6Project(fix.dir);
  const fetchRec = { urls: [] as string[], accepts: [] as Array<string | null> };
  const spawnRec: { argvs: string[][]; homeReads?: string[] } = { argvs: [] };
  const res = await verifyGoLive({
    domain: DOMAIN, goLiveEvidencePath: fix.evidencePath, deployConfigPath: fix.configPath,
    adminUserId: ADMIN_ID, token: TOKEN, fetchImpl: makeFetch(fetchRec),
    spawnImpl: makeSpawn(r6Routes(), spawnRec, { crawlExit: 0, noPurge: true }),
    projectRoot: fix.dir, contentDeps: r6Content({}), cachePollTimeoutMs: 0,
  });
  expect(res.ok).toBe(false);
  expect(codes(res.findings)).toContain("GO_LIVE_CACHE");
  expect(spawnRec.homeReads).toEqual(["MISS", "HIT"]);
});

test("GO_LIVE_CACHE fails when the purge publish fails", async () => {
  const fix = await writeFixture({});
  await writeR6Project(fix.dir);
  const fetchRec = { urls: [] as string[], accepts: [] as Array<string | null> };
  const spawnRec = { argvs: [] as string[][] };
  const routes = r6Routes();
  routes["https://" + DOMAIN + "/_emdash/api/content/pages/" + R6_HOME_ID + "/publish"] = { status: 500, body: '{"success":false,"error":{"code":"INTERNAL"}}' };
  const res = await verifyGoLive({
    domain: DOMAIN, goLiveEvidencePath: fix.evidencePath, deployConfigPath: fix.configPath,
    adminUserId: ADMIN_ID, token: TOKEN, fetchImpl: makeFetch(fetchRec),
    spawnImpl: makeSpawn(routes, spawnRec, { crawlExit: 0 }),
    projectRoot: fix.dir, contentDeps: r6Content({}),
  });
  expect(res.ok).toBe(false);
  expect(codes(res.findings)).toContain("GO_LIVE_CACHE");
  expect(codes(res.findings)).not.toContain("GO_LIVE_PURGE");
});

test("GO_LIVE_CACHE stops without publishing when the home entry has a pending draft", async () => {
  const fix = await writeFixture({});
  await writeR6Project(fix.dir);
  const fetchRec = { urls: [] as string[], accepts: [] as Array<string | null> };
  const spawnRec = { argvs: [] as string[][] };
  const routes = r6Routes();
  routes["https://" + DOMAIN + "/_emdash/api/content/pages/" + R6_HOME_ID + "/compare"] = { status: 200, headers: { "Content-Type": "application/json" }, body: '{"success":true,"data":{"hasChanges":true}}' };
  const res = await verifyGoLive({
    domain: DOMAIN, goLiveEvidencePath: fix.evidencePath, deployConfigPath: fix.configPath,
    adminUserId: ADMIN_ID, token: TOKEN, fetchImpl: makeFetch(fetchRec),
    spawnImpl: makeSpawn(routes, spawnRec, { crawlExit: 0 }),
    projectRoot: fix.dir, contentDeps: r6Content({}),
  });
  expect(res.ok).toBe(false);
  const cache = res.findings.find((f) => f.code === "GO_LIVE_CACHE");
  expect(cache?.detail).toContain("pending draft");
  // The purge-proof section publishes its own edit (rev-2); the cache precondition would publish the home's current rev-1.
  const purgedPendingRev: boolean = spawnRec.argvs.some((a: string[]) => a.some((x: string) => x.endsWith("/" + R6_HOME_ID + "/publish")) && a.some((x: string) => x.includes("rev-1")));
  expect(purgedPendingRev).toBe(false);
});

test("GO_LIVE_PURGE fails on proof failure and still reverts", async () => {
  const fix = await writeFixture({});
  await writeR6Project(fix.dir);
  const fetchRec = { urls: [] as string[], accepts: [] as Array<string | null> };
  const spawnRec = { argvs: [] as string[][] };
  const applyCalls = { count: 0 };
  const res = await verifyGoLive({
    domain: DOMAIN, goLiveEvidencePath: fix.evidencePath, deployConfigPath: fix.configPath,
    adminUserId: ADMIN_ID, token: TOKEN, fetchImpl: makeFetch(fetchRec),
    spawnImpl: makeSpawn(r6Routes(), spawnRec, { crawlExit: 0 }),
    projectRoot: fix.dir, contentDeps: r6Content({ proveOk: false, applyCalls }),
  });
  expect(res.ok).toBe(false);
  expect(codes(res.findings)).toContain("GO_LIVE_PURGE");
  expect(applyCalls.count).toBe(2);
});

test("R6 full pass with crawl, cache, and purge green", async () => {
  const fix = await writeFixture({});
  await writeR6Project(fix.dir);
  const fetchRec = { urls: [] as string[], accepts: [] as Array<string | null> };
  const spawnRec = { argvs: [] as string[][] };
  const res = await verifyGoLive({
    domain: DOMAIN, goLiveEvidencePath: fix.evidencePath, deployConfigPath: fix.configPath,
    adminUserId: ADMIN_ID, token: TOKEN, fetchImpl: makeFetch(fetchRec),
    spawnImpl: makeSpawn(r6Routes(), spawnRec, { crawlExit: 0 }),
    projectRoot: fix.dir, contentDeps: r6Content({}),
  });
  expect(res.ok).toBe(true);
  expect(res.findings).toEqual([]);
  expect(fetchRec.urls.length).toBe(2);
  for (const argv of spawnRec.argvs) {
    expect(argv).toContain("--resolve");
  }
});

test("GO_LIVE_NO_PROJECT halts on missing or empty projectRoot before any poll", async () => {
  const fix = await writeFixture({});
  const fetchRec = { urls: [] as string[], accepts: [] as Array<string | null> };
  const spawnRec = { argvs: [] as string[][] };
  const errMissing = await captureCoded(() => verifyGoLive({
    domain: DOMAIN, goLiveEvidencePath: fix.evidencePath, deployConfigPath: fix.configPath,
    adminUserId: ADMIN_ID, token: TOKEN, fetchImpl: makeFetch(fetchRec), spawnImpl: makeSpawn(baseRoutes(404), spawnRec),
  } as unknown as Parameters<typeof verifyGoLive>[0]));
  expect(errMissing.code).toBe("GO_LIVE_NO_PROJECT");
  expect(fetchRec.urls).toEqual([]);
  expect(spawnRec.argvs).toEqual([]);
  const fetchRec2 = { urls: [] as string[], accepts: [] as Array<string | null> };
  const spawnRec2 = { argvs: [] as string[][] };
  const errEmpty = await captureCoded(() => verifyGoLive({
    domain: DOMAIN, goLiveEvidencePath: fix.evidencePath, deployConfigPath: fix.configPath,
    adminUserId: ADMIN_ID, token: TOKEN, fetchImpl: makeFetch(fetchRec2), spawnImpl: makeSpawn(baseRoutes(404), spawnRec2),
    projectRoot: "",
  }));
  expect(errEmpty.code).toBe("GO_LIVE_NO_PROJECT");
  expect(fetchRec2.urls).toEqual([]);
  expect(spawnRec2.argvs).toEqual([]);
});
