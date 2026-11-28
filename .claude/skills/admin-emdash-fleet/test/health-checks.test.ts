import { afterEach, describe, expect, spyOn, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import type { ResolvedCloudflareAccount } from "../../dev-cf-workers-deploy/scripts/libraries/contracts";
import { DeployHalt } from "../../dev-cf-workers-deploy/scripts/libraries/halt-codes";
import { CfTransportError } from "../../_shared/libraries/cf-transport";
import { parseBuilds } from "../scripts/libraries/cf-builds";
import type { BackupRunRecord, CheckResult, HealthRecord, SiteResult } from "../scripts/libraries/contracts";
import { checkAdminLogin, checkBackupFreshness, checkHomepage, checkLatestBuild, checkOverduePublications, checkScheduledTask, checkSitemap, checkUsage, checkWorkerErrors, runChecks, type CheckDeps, type CheckIo, type DashboardData } from "../scripts/libraries/health-checks";
import { postGraphql } from "../scripts/libraries/health-graphql";
import { healthSite, readHealthRecord } from "../scripts/health-site";
import { D1_LIMIT_BYTES } from "../scripts/libraries/health-rules";
import { fakeRunner, replay } from "./helpers/fake-runner";
import * as recordings from "../../_shared/scripts/recording-replay";

const FIXTURES = path.join(import.meta.dir, "fixtures/health");
const fixture = (name: string) => JSON.parse(readFileSync(path.join(FIXTURES, name), "utf8"));

const NOW = new Date("2026-10-02T03:00:00.000Z");

const account = { label: "test-account", resolved_account_id: "acct-1", resolved_api_token: "cf-token", resolved_build_token_uuid: null } as ResolvedCloudflareAccount;

const originalFetch = globalThis.fetch;
const originalSleep = Bun.sleep;
type FetchInput = Parameters<typeof fetch>[0];
type FetchInit = Parameters<typeof fetch>[1];

const useFetch = (implementation: (input: FetchInput, init?: FetchInit) => Promise<Response>): void => {
  globalThis.fetch = Object.assign(implementation, { preconnect: originalFetch.preconnect }) as typeof fetch;
};

afterEach(() => {
  globalThis.fetch = originalFetch;
  Bun.sleep = originalSleep;
});

const deps = (overrides: Partial<CheckDeps> = {}): CheckDeps => ({
  siteUrl: "https://example.test",
  livenessRoutes: ["/"],
  canonicalHost: "example.test",
  account,
  runner: fakeRunner({ respond: (args) => replay(args) }),
  bucket: "fleet-backups",
  workerName: "site-a",
  workerTag: "worker-tag-a",
  d1DatabaseId: "d1-id-1",
  mediaBucket: "site-a-media",
  alertInbox: "ops@example.test",
  emdashToken: "emdash-token-x",
  now: NOW,
  ...overrides,
});

const io = (overrides: CheckDeps["io"]): CheckDeps["io"] => overrides;

describe("homepage (criterion 1)", () => {
  test("a 200 text/html response passes", async () => {
    useFetch(async () => new Response("<html>ok</html>", { status: 200, headers: { "content-type": "text/html" } }));
    const result = await checkHomepage(deps());
    expect(result.id).toBe("homepage");
    expect(result.status).toBe("pass");
    expect(result.raw_status).toBeNull();
    expect(result.observed).toContain("HTTP 200");
    expect(result.observed).toContain("1 route");
  });

  test("an HTTP error maps to fail with raw_status = status code", async () => {
    useFetch(async () => new Response("broken", { status: 500 }));
    const result = await checkHomepage(deps());
    expect(result.status).toBe("fail");
    expect(result.raw_status).toBe(500);
    expect(result.observed).toContain("LIVENESS_HTTP_ERROR");
  });

  test("a transport failure maps to unknown", async () => {
    useFetch(async () => {
      throw new Error("socket hangup");
    });
    const result = await checkHomepage(deps());
    expect(result.status).toBe("unknown");
    expect(result.raw_status).toBe("WORKERS_DEV_LIVENESS_FAILED");
  });
});

const FLAT_SITEMAP = `<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://example.test/</loc></url></urlset>`;

describe("sitemap (criterion 2)", () => {
  const sitemapFetch = (flatStatus: number) =>
    async (input: FetchInput): Promise<Response> => {
      const url = String(input);
      if (url.endsWith("/sitemap.xml")) return new Response(FLAT_SITEMAP, { status: flatStatus });
      if (url.endsWith("/sitemap-index.xml")) return new Response("missing", { status: 404 });
      return new Response("missing", { status: 404 });
    };

  test("a flat sitemap with canonical locs passes", async () => {
    useFetch(sitemapFetch(200));
    const result = await checkSitemap(deps());
    expect(result.id).toBe("sitemap");
    expect(result.status).toBe("pass");
    expect(result.raw_status).toBeNull();
    expect(result.observed).toContain("flat");
    expect(result.observed).toContain("1 entries");
    expect(result.observed).toContain("example.test");
  });

  test("an HTTP error on the sitemap root maps to fail with raw_status = status code", async () => {
    Bun.sleep = async () => {};
    useFetch(sitemapFetch(500));
    const result = await checkSitemap(deps());
    expect(result.status).toBe("fail");
    expect(result.raw_status).toBe(500);
  });

  test("a transport failure maps to unknown", async () => {
    Bun.sleep = async () => {};
    useFetch(async () => {
      throw new Error("dns failure");
    });
    const result = await checkSitemap(deps());
    expect(result.status).toBe("unknown");
    expect(result.raw_status).toBe("SITEMAP_FETCH_FAILED");
  });
});

describe("admin-login (criterion 3)", () => {
  test("a redirect ending at the login path passes", async () => {
    useFetch(async () => new Response(null, { status: 302, headers: { location: "https://example.test/_emdash/admin/login?redirect=%2F_emdash%2Fadmin" } }));
    const result = await checkAdminLogin(deps());
    expect(result.id).toBe("admin-login");
    expect(result.status).toBe("pass");
    expect(result.raw_status).toBeNull();
    expect(result.observed).toContain("302");
    expect(result.observed).toContain("/_emdash/admin/login");
  });

  test("a 200 response fails with raw_status = status", async () => {
    useFetch(async () => new Response("<html>admin</html>", { status: 200 }));
    const result = await checkAdminLogin(deps());
    expect(result.status).toBe("fail");
    expect(result.raw_status).toBe(200);
  });

  test("a redirect to another path fails with raw_status = status", async () => {
    useFetch(async () => new Response(null, { status: 307, headers: { location: "https://evil.test/phish" } }));
    const result = await checkAdminLogin(deps());
    expect(result.status).toBe("fail");
    expect(result.raw_status).toBe(307);
  });
});

describe("latest-build (criterion 4)", () => {
  const ioBuilds = (file: string) => io({ listBuilds: async () => parseBuilds(fixture(file)) });

  test("a newest successful build passes", async () => {
    const result = await checkLatestBuild(deps({ io: ioBuilds("builds-newest-success.json") }));
    expect(result.id).toBe("latest-build");
    expect(result.status).toBe("pass");
    expect(result.raw_status).toBeNull();
    expect(result.observed).toContain("build-success-newest");
  });

  test("a newest failed build fails even when an older build succeeded", async () => {
    const result = await checkLatestBuild(deps({ io: ioBuilds("builds-newest-fail.json") }));
    expect(result.status).toBe("fail");
    expect(result.raw_status).toBe("fail");
    expect(result.observed).toContain("build-failed-newest");
  });
});

const dashboardFetch = (payload: unknown, status = 200) =>
  async (input: FetchInput, init?: FetchInit): Promise<Response> => {
    expect(String(input)).toBe("https://example.test/_emdash/api/dashboard");
    expect(new Headers(init?.headers).get("authorization")).toBe("Bearer emdash-token-x");
    return new Response(JSON.stringify(payload), { status });
  };

describe("scheduled-task (criterion 5)", () => {
  test("a healthy scheduler passes", async () => {
    useFetch(dashboardFetch(fixture("dashboard-healthy.json")));
    const result = await checkScheduledTask(deps());
    expect(result.status).toBe("pass");
    expect(result.observed).toContain("2026-10-02T02:58:00.000Z");
  });

  test("a stale scheduler fails", async () => {
    useFetch(dashboardFetch(fixture("dashboard-stale.json")));
    const result = await checkScheduledTask(deps());
    expect(result.status).toBe("fail");
    expect(result.raw_status).toBe("stale");
  });

  test("a non-200 response maps to unknown", async () => {
    useFetch(dashboardFetch({}, 503));
    const result = await checkScheduledTask(deps());
    expect(result.status).toBe("unknown");
    expect(result.raw_status).toBe(503);
  });

  test("a success:false envelope maps to unknown", async () => {
    useFetch(dashboardFetch({ success: false, error: { code: "DASHBOARD_STATS_ERROR", message: "nope" } }));
    const result = await checkScheduledTask(deps());
    expect(result.status).toBe("unknown");
    expect(result.raw_status).toBe("HealthEnvelopeError");
  });
});

describe("worker-errors (criterion 6)", () => {
  test("only success groups pass", async () => {
    const ioGraphql = io({ graphql: async () => fixture("graphql-worker-clean.json").data });
    const result = await checkWorkerErrors(deps({ io: ioGraphql }));
    expect(result.id).toBe("worker-errors");
    expect(result.status).toBe("pass");
    expect(result.raw_status).toBeNull();
    expect(result.observed).toContain("41");
  });

  test("any non-success group with requests fails", async () => {
    const ioGraphql = io({ graphql: async () => fixture("graphql-worker-errors.json").data });
    const result = await checkWorkerErrors(deps({ io: ioGraphql }));
    expect(result.status).toBe("fail");
    expect(result.raw_status).toBe("scriptThrew");
    expect(result.observed).toContain("scriptThrew:3");
  });

  test("a graphql errors array maps to unknown through postGraphql", async () => {
    useFetch(async () => new Response(JSON.stringify({ data: null, errors: [{ message: "bad field" }] }), { status: 200 }));
    const result = await checkWorkerErrors(deps());
    expect(result.status).toBe("unknown");
    expect(result.raw_status).toBe(200);
  });

  // Charting proof P4 status names: success 89017, clientDisconnected 73,
  // scriptThrewException 6 over 7 days on the real account.
  const groupsOf = (...groups: Array<{ status: string; requests: number }>) => ({
    viewer: { accounts: [{ workersInvocationsAdaptive: groups.map((group) => ({ dimensions: { status: group.status }, sum: { requests: group.requests } })) }] },
  });

  test("clientDisconnected groups pass beside success groups", async () => {
    const ioGraphql = io({ graphql: async () => groupsOf({ status: "success", requests: 89017 }, { status: "clientDisconnected", requests: 73 }) });
    const result = await checkWorkerErrors(deps({ io: ioGraphql }));
    expect(result.status).toBe("pass");
    expect(result.raw_status).toBeNull();
  });

  test("scriptThrewException fails", async () => {
    const ioGraphql = io({ graphql: async () => groupsOf({ status: "success", requests: 89017 }, { status: "scriptThrewException", requests: 6 }) });
    const result = await checkWorkerErrors(deps({ io: ioGraphql }));
    expect(result.status).toBe("fail");
    expect(result.raw_status).toBe("scriptThrewException");
    expect(result.observed).toContain("scriptThrewException:6");
  });

  test("an unknown status fails", async () => {
    const ioGraphql = io({ graphql: async () => groupsOf({ status: "success", requests: 89017 }, { status: "exceededResources", requests: 2 }) });
    const result = await checkWorkerErrors(deps({ io: ioGraphql }));
    expect(result.status).toBe("fail");
    expect(result.raw_status).toBe("exceededResources");
  });

  test("a clientDisconnected group with zero requests does not fail", async () => {
    const ioGraphql = io({ graphql: async () => groupsOf({ status: "success", requests: 10 }, { status: "clientDisconnected", requests: 0 }) });
    const result = await checkWorkerErrors(deps({ io: ioGraphql }));
    expect(result.status).toBe("pass");
  });

  test("the pass observation tells mixed statuses apart instead of claiming all success", async () => {
    const ioGraphql = io({ graphql: async () => groupsOf({ status: "success", requests: 89017 }, { status: "clientDisconnected", requests: 73 }) });
    const result = await checkWorkerErrors(deps({ io: ioGraphql }));
    expect(result.status).toBe("pass");
    expect(result.observed).toContain("89017");
    expect(result.observed).toContain("clientDisconnected");
    expect(result.observed).toContain("73");
    expect(result.observed).not.toContain("all success");
  });
});

const overdueDashboard: DashboardData = {
  schedulerHealth: { status: "healthy", lastCompletedAt: "2026-10-02T02:58:00.000Z" },
  collections: [{ slug: "posts", overdueScheduled: 1 }],
};

const contentPages = (scheduled: string | null, published: string | null = null) => {
  const scheduledItems = scheduled === null ? [] : [{ ...fixture("content-scheduled-overdue.json").data.items[0], scheduledAt: scheduled }];
  const publishedItems = published === null ? [] : [{ ...fixture("content-published-scheduled.json").data.items[0], scheduledAt: published }];
  const bodies: Record<string, unknown> = {
    scheduled: { success: true, data: { items: scheduledItems, total: scheduledItems.length } },
    published: { success: true, data: { items: publishedItems, total: publishedItems.length } },
  };
  return async (input: FetchInput): Promise<Response> => {
    const url = new URL(String(input));
    const body = bodies[url.searchParams.get("status") ?? ""];
    return new Response(JSON.stringify(body), { status: body === undefined ? 500 : 200 });
  };
};

describe("overdue-publications (criterion 7)", () => {
  test("an item due in 10 minutes passes", async () => {
    useFetch(contentPages("2026-10-02T03:10:00.000Z"));
    expect(await checkOverduePublications(deps(), overdueDashboard)).toMatchObject({ id: "overdue-publications", status: "pass" });
  });

  test("an item 2 minutes past is inside grace and passes", async () => {
    useFetch(contentPages("2026-10-02T02:58:00.000Z"));
    expect(await checkOverduePublications(deps(), overdueDashboard)).toMatchObject({ status: "pass" });
  });

  test("an item 10 minutes past fails", async () => {
    useFetch(contentPages("2026-10-02T02:50:00.000Z"));
    const result = await checkOverduePublications(deps(), overdueDashboard);
    expect(result.status).toBe("fail");
    expect(result.raw_status).toBe("2026-10-02T02:50:00.000Z");
  });

  test("a published item still carrying an overdue scheduledAt fails", async () => {
    useFetch(contentPages(null, "2026-10-02T02:40:00.000Z"));
    const result = await checkOverduePublications(deps(), overdueDashboard);
    expect(result.status).toBe("fail");
  });

  test("a snake_case scheduled_at is still read", async () => {
    const item = { ...fixture("content-scheduled-overdue.json").data.items[0] };
    delete item.scheduledAt;
    item.scheduled_at = "2026-10-02T02:40:00.000Z";
    useFetch(async (input) => new Response(JSON.stringify({ success: true, data: { items: [item], total: 1 } })));
    const result = await checkOverduePublications(deps(), overdueDashboard);
    expect(result.status).toBe("fail");
  });

  test("a collection with no overdue count is never listed", async () => {
    const calls: string[] = [];
    useFetch(async (input) => {
      calls.push(String(input));
      return new Response(JSON.stringify({ success: true, data: { items: [], total: 0 } }));
    });
    await checkOverduePublications(deps(), { ...overdueDashboard, collections: [{ slug: "posts", overdueScheduled: 0 }] });
    expect(calls).toEqual([]);
  });

  test("a missing dashboard maps both scheduled-task and overdue-publications to unknown", async () => {
    Bun.sleep = async () => {};
    useFetch(async () => new Response("down", { status: 503 }));
    const checks = await runChecks({
      ...deps(),
      io: io({ listBuilds: async () => parseBuilds(fixture("builds-newest-success.json")), graphql: async () => fixture("graphql-worker-clean.json").data }),
      runner: fakeRunner({ respond: (args) => replay(args) }),
    });
    expect(checks).toHaveLength(9);
    const scheduled = checks.find((check) => check.id === "scheduled-task");
    expect(scheduled?.raw_status).toBe(503);
    const overdue = checks.find((check) => check.id === "overdue-publications");
    expect(scheduled?.status).toBe("unknown");
    expect(overdue?.status).toBe("unknown");
    expect(overdue?.raw_status).toBe(503);
  });
});

const runRecord = (overrides: Partial<BackupRunRecord>): BackupRunRecord => ({
  _schema_version: "1.0.0",
  run_id: "20261002T010000Z",
  worker: "site-a",
  status: "ok",
  started_at: "2026-10-02T01:00:00.000Z",
  finished_at: "2026-10-02T01:30:00.000Z",
  manifest_key: "sites/site-a/20261002T010000Z/manifest.json",
  alert_inbox: "ops@example.test",
  error: null,
  ...overrides,
});

const runnerWith = (record: BackupRunRecord | null) =>
  fakeRunner({
    respond: (args) => {
      if (record === null) return replay(args, { case: "p3-r2-object-get-absent" });
      return replay(args, { case: "p3-r2-object-get", fileContents: { "files/object": JSON.stringify(record) } });
    },
  });

describe("backup-freshness (criterion 8)", () => {
  test("a fresh ok record passes", async () => {
    const result = await checkBackupFreshness(deps({ runner: runnerWith(runRecord({})) }));
    expect(result.id).toBe("backup-freshness");
    expect(result.status).toBe("pass");
    expect(result.raw_status).toBeNull();
    expect(result.observed).toContain("20261002T010000Z");
    expect(result.observed).toContain("90 min");
  });

  test("a record older than 26 hours fails", async () => {
    const old = runRecord({ finished_at: "2026-10-01T00:00:00.000Z" });
    const result = await checkBackupFreshness(deps({ runner: runnerWith(old) }));
    expect(result.status).toBe("fail");
    expect(result.raw_status).toBe(1620);
  });

  test("a failed record fails", async () => {
    const result = await checkBackupFreshness(deps({ runner: runnerWith(runRecord({ status: "failed" })) }));
    expect(result.status).toBe("fail");
    expect(result.raw_status).toBe("failed");
  });

  test("a missing record fails", async () => {
    const result = await checkBackupFreshness(deps({ runner: runnerWith(null) }));
    expect(result.status).toBe("fail");
    expect(result.raw_status).toBe("missing");
  });
});

const d1Fetch = (fileSize: number) =>
  async (input: FetchInput): Promise<Response> => {
    expect(String(input)).toBe("https://api.cloudflare.com/client/v4/accounts/acct-1/d1/database/d1-id-1");
    return new Response(JSON.stringify({ success: true, result: { uuid: "d1-id-1", name: "site-a-db", file_size: fileSize } }), { status: 200 });
  };

const usageDeps = (): CheckDeps =>
  deps({
    runner: fakeRunner({ respond: (args) => replay(args) }),
    io: io({ graphql: async () => fixture("graphql-images.json").data }),
  });

describe("usage (criterion 9)", () => {
  test("79% of the D1 limit passes and records all three sources", async () => {
    useFetch(d1Fetch(Math.floor(D1_LIMIT_BYTES * 0.79)));
    const result = await checkUsage(usageDeps());
    expect(result.status).toBe("pass");
    expect(result.observed).toContain("7.90 GiB");
    expect(result.observed).toContain('"object_count": "0"');
    expect(result.observed).toContain('"bucket_size": "0 B"');
    expect(result.observed).toContain("images requests last hour 128");
  });

  test("80% of the D1 limit fails at the boundary", async () => {
    useFetch(d1Fetch(Math.floor(D1_LIMIT_BYTES * 0.8)));
    const result = await checkUsage(usageDeps());
    expect(result.status).toBe("fail");
    expect(result.raw_status).toBe(80);
  });

  test("a broken r2 read maps to unknown", async () => {
    useFetch(d1Fetch(1024));
    const runner = fakeRunner({ respond: (args) => replay(args, { mutate: (result) => ({ ...result, exit_code: 1, stderr: "r2 bucket info refused" }) }) });
    const lookups = spyOn(recordings, "replayRecording");
    try {
      const result = await checkUsage(deps({ runner, io: io({ graphql: async () => fixture("graphql-images.json").data }) }));
      expect(result.status).toBe("unknown");
      expect(result.raw_status).toBe("EMDASH_RESOURCE_CREATE_FAILED");
      expect(lookups).toHaveBeenCalledTimes(1);
    } finally {
      lookups.mockRestore();
    }
  });
});

describe("postGraphql", () => {
  test("posts the query with the account token and returns data", async () => {
    const requests: Array<{ authorization: string | null; body: string }> = [];
    useFetch(async (_input, init) => {
      requests.push({ authorization: new Headers(init?.headers).get("authorization"), body: String(init?.body) });
      return new Response(JSON.stringify(fixture("graphql-worker-clean.json")), { status: 200 });
    });
    const data = await postGraphql<{ viewer: unknown }>(account, "query { viewer }", {}, "health/test");
    expect(data.viewer).toBeDefined();
    expect(requests[0].authorization).toBe("Bearer cf-token");
  });

  test("an errors array throws CfTransportError", async () => {
    useFetch(async () => new Response(JSON.stringify({ data: null, errors: [{ message: "denied" }] }), { status: 200 }));
    await expect(postGraphql(account, "q", {}, "health/test")).rejects.toThrow(CfTransportError);
  });
});

describe("healthSite (criterion 11)", () => {
  const ctx = {
    repoRoot: "/repo/a",
    bucket: "fleet-backups",
    workerName: "site-a",
    workerTag: "worker-tag-a",
    accountLabel: "test-account",
    siteUrl: "https://example.test",
    livenessRoutes: ["/"],
    canonicalHost: "example.test",
    d1DatabaseId: "d1-id-1",
    mediaBucket: "site-a-media",
    alertInbox: "ops@example.test",
  };

  const checkResults = (overrides: Partial<CheckResult>): CheckResult[] =>
    ["homepage", "sitemap", "admin-login", "latest-build", "scheduled-task", "worker-errors", "overdue-publications", "backup-freshness", "usage"].map((id) => ({
      id: id as CheckResult["id"],
      status: "pass",
      observed: "fine",
      raw_status: null,
      ...overrides,
    }));

  const storeRunner = (objects: Map<string, string>) =>
    fakeRunner({
      respond: (args) => {
        const key = args[3];
        const file = args[args.indexOf("--file") + 1];
        if (args[2] === "put") {
          objects.set(key, readFileSync(file, "utf8"));
          return replay(args);
        }
        const object = objects.get(key);
        if (object === undefined) return replay(args, { case: "p3-r2-object-get-absent" });
        return replay(args, { case: "p3-r2-object-get", fileContents: { "files/object": object } });
      },
    });

  let lastTmpRoot = "";
  const mkdtemp = (): string => {
    lastTmpRoot = mkdtempSync(path.join(tmpdir(), "health-site-test-"));
    return lastTmpRoot;
  };

  test("a clean run writes the health record, no alerts, and reports ok", async () => {
    const objects = new Map<string, string>();
    const result = await healthSite({
      ctx,
      account,
      runner: storeRunner(objects),
      emdashToken: "emdash-token-x",
      runChecks: async () => checkResults({}),
      now: () => NOW,
      tmpRoot: mkdtemp(),
    });
    expect(result).toEqual({ worker: "site-a", status: "ok", alert_inbox: "ops@example.test", account_label: "test-account", run_id: "20261002T030000Z" });
    const record = JSON.parse(objects.get("fleet-backups/_runner/health/site-a.json") ?? "") as HealthRecord;
    expect(record.checks).toHaveLength(9);
    expect([...objects.keys()].filter((key) => key.includes("_alerts"))).toEqual([]);
  });

  test("a failing check reports failed and a previous pass record produces one fail alert", async () => {
    const objects = new Map<string, string>();
    const previous: HealthRecord = {
      _schema_version: "1.0.0",
      worker: "site-a",
      run_id: "20261002T020000Z",
      checked_at: "2026-10-02T02:00:00.000Z",
      checks: checkResults({}),
    };
    objects.set("fleet-backups/_runner/health/site-a.json", JSON.stringify(previous));
    const checks = checkResults({});
    checks[0] = { ...checks[0], status: "fail", observed: "http 500" };
    const result = await healthSite({
      ctx,
      account,
      runner: storeRunner(objects),
      emdashToken: "emdash-token-x",
      runChecks: async () => checks,
      now: () => NOW,
      tmpRoot: mkdtemp(),
    });
    expect(result.status).toBe("failed");
    const alerts = [...objects.keys()].filter((key) => key.includes("_alerts"));
    expect(alerts).toEqual(["fleet-backups/_alerts/20261002T030000Z-site-a-homepage-fail.json"]);
    expect(JSON.parse(objects.get(alerts[0]) ?? "")).toMatchObject({ source: "health", worker: "site-a", subject: "Health fail: homepage on site-a" });
  });

  test("a recovered check writes a recovered alert", async () => {
    const objects = new Map<string, string>();
    const previousChecks = checkResults({});
    previousChecks[3] = { ...previousChecks[3], status: "fail", observed: "bad" };
    objects.set(
      "fleet-backups/_runner/health/site-a.json",
      JSON.stringify({ _schema_version: "1.0.0", worker: "site-a", run_id: "20261002T020000Z", checked_at: "2026-10-02T02:00:00.000Z", checks: previousChecks }),
    );
    const result = await healthSite({
      ctx,
      account,
      runner: storeRunner(objects),
      emdashToken: "emdash-token-x",
      runChecks: async () => checkResults({}),
      now: () => NOW,
      tmpRoot: mkdtemp(),
    });
    expect(result.status).toBe("ok");
    const alerts = [...objects.keys()].filter((key) => key.includes("_alerts"));
    expect(alerts).toEqual(["fleet-backups/_alerts/20261002T030000Z-site-a-latest-build-recovered.json"]);
  });

  test("a missing previous record is tolerated", async () => {
    const objects = new Map<string, string>();
    expect(await readHealthRecord(storeRunner(objects), "fleet-backups", "site-a")).toBeNull();
  });
});
