import type { ResolvedCloudflareAccount } from "../../../dev-cf-workers-deploy/scripts/libraries/contracts";
import { checkLiveness, verifyDeployedSitemap } from "../../../dev-cf-workers-deploy/scripts/deploy-core";
import { DeployHalt } from "../../../dev-cf-workers-deploy/scripts/libraries/halt-codes";
import type { WranglerRunner } from "../../../dev-cf-workers-deploy/scripts/libraries/wrangler-runner";
import { requestCf } from "../../../_shared/libraries/cf-transport";
import { redact } from "../../../_shared/libraries/secret-env";
import { readRunRecord } from "./backup-store";
import { listBuilds } from "./cf-builds";
import type { CheckResult, CheckStatus } from "./contracts";
import type { Build } from "./deployed-commit";
import { postGraphql } from "./health-graphql";
import { BACKUP_MAX_AGE_MINUTES, D1_LIMIT_BYTES, D1_WARN_RATIO, OVERDUE_GRACE_MINUTES } from "./health-rules";

const PHASE = "health/checks";

export type CheckDeps = {
  siteUrl: string;
  livenessRoutes: string[];
  canonicalHost: string;
  account: ResolvedCloudflareAccount;
  runner: WranglerRunner;
  bucket: string;
  workerName: string;
  workerTag: string;
  d1DatabaseId: string;
  mediaBucket: string;
  alertInbox: string;
  emdashToken: string;
  now: Date;
  io?: Partial<CheckIo>;
};

export type CheckIo = {
  fetch: typeof fetch;
  graphql: <T>(query: string, variables: Record<string, unknown>, operation: string) => Promise<T>;
  listBuilds: () => Promise<Build[]>;
};

export const defaultIo = (deps: CheckDeps): CheckIo => ({
  fetch: ((input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => fetch(input, init)) as typeof fetch,
  graphql: <T>(query: string, variables: Record<string, unknown>, operation: string) => postGraphql<T>(deps.account, query, variables, operation),
  listBuilds: () => listBuilds(deps.account, deps.workerTag),
});

const ioOf = (deps: CheckDeps): CheckIo => ({ ...defaultIo(deps), ...deps.io });

// A fetched HTTP status is a checkable failure; a transport or credential error is unknown (D3).
const haltStatus = (error: DeployHalt): number | null => {
  for (const key of ["status_code", "flat_status", "index_status", "chunk_status"] as const) {
    const value = error.context[key];
    if (typeof value === "number") return value;
  }
  return null;
};

// The site itself failed the check: maps to fail. raw carries a status code when one exists.
class CheckFailedError extends Error {
  readonly raw: string | number | null;

  constructor(detail: string, raw: string | number | null = null) {
    super(detail);
    this.name = "CheckFailedError";
    this.raw = raw;
  }
}

// The emdash API answered with a non-200 or a non-envelope payload: an observation failure, not a site failure.
class HealthApiError extends Error {
  readonly status: number;

  constructor(status: number, detail: string) {
    super(`HTTP ${status}: ${detail}`);
    this.name = "HealthApiError";
    this.status = status;
  }
}

class HealthEnvelopeError extends Error {
  constructor(detail: string) {
    super(detail);
    this.name = "HealthEnvelopeError";
  }
}

const rawOf = (error: Error): { status: CheckStatus; raw: string | number | null } => {
  if (error instanceof CheckFailedError) return { status: "fail", raw: error.raw };
  if (error instanceof DeployHalt) {
    const status = haltStatus(error);
    return status === null ? { status: "unknown", raw: error.code } : { status: "fail", raw: status };
  }
  const status = "status" in error && typeof error.status === "number" ? error.status : null;
  return { status: "unknown", raw: status ?? error.name };
};

const outcome = async (id: CheckResult["id"], observedOf: () => Promise<string>): Promise<CheckResult> => {
  try {
    return { id, status: "pass", observed: await observedOf(), raw_status: null };
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    const mapped = rawOf(error);
    return { id, status: mapped.status, observed: `${error.name}: ${redact(error.message)}`, raw_status: mapped.raw };
  }
};

const apiJson = async (deps: CheckDeps, path: string): Promise<unknown> => {
  const io = ioOf(deps);
  const response = await io.fetch(new URL(path, deps.siteUrl).toString(), {
    headers: { Authorization: `Bearer ${deps.emdashToken}` },
    redirect: "manual",
  });
  if (response.status !== 200) throw new HealthApiError(response.status, path);
  const payload = JSON.parse(await response.text()) as { success?: boolean; data?: unknown };
  if (payload.success !== true || payload.data === undefined) {
    throw new HealthEnvelopeError(`${path} returned no success envelope`);
  }
  return payload.data;
};

export const checkHomepage = (deps: CheckDeps): Promise<CheckResult> =>
  outcome("homepage", async () => {
    const evidence = await checkLiveness(deps.siteUrl, deps.livenessRoutes, PHASE, { timeoutMs: 120000, attempts: 1 });
    if (evidence.skipped) throw new HealthEnvelopeError(`liveness check skipped: ${evidence.reason}`);
    return `HTTP ${evidence.status_code} on ${evidence.routes?.length ?? deps.livenessRoutes.length} route(s)`;
  });

export const checkSitemap = (deps: CheckDeps): Promise<CheckResult> =>
  outcome("sitemap", async () => {
    const evidence = await verifyDeployedSitemap(deps.siteUrl, deps.canonicalHost, PHASE);
    if (evidence.skipped) throw new HealthEnvelopeError(`sitemap verification skipped: ${evidence.reason}`);
    return `${evidence.shape} sitemap, ${evidence.leaf_entry_count} entries on ${deps.canonicalHost}`;
  });

const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);
const ADMIN_LOGIN_PATH = "/_emdash/admin/login";

export const checkAdminLogin = (deps: CheckDeps): Promise<CheckResult> =>
  outcome("admin-login", async () => {
    const io = ioOf(deps);
    const url = new URL("/_emdash/admin", deps.siteUrl).toString();
    const response = await io.fetch(url, { redirect: "manual" });
    if (!REDIRECT_STATUSES.has(response.status)) {
      throw new CheckFailedError(`${url} did not redirect to login`, response.status);
    }
    const location = response.headers.get("location");
    if (location === null || !URL.canParse(location, url) || new URL(location, url).pathname !== ADMIN_LOGIN_PATH) {
      throw new CheckFailedError(`${url} redirected somewhere other than ${ADMIN_LOGIN_PATH}`, response.status);
    }
    return `anonymous GET ${response.status} -> ${ADMIN_LOGIN_PATH}`;
  });

const millis = (iso: string | null): number => (iso === null ? Number.NEGATIVE_INFINITY : Date.parse(iso));

// Newest build by its run window (stopped_on, then running_on), matching newestDeployment-style reduce.
const newestBuild = (builds: Build[]): Build | null =>
  builds.reduce<Build | null>(
    (best, build) => (best === null || millis(build.stopped_on ?? build.running_on) > millis(best.stopped_on ?? best.running_on) ? build : best),
    null,
  );

export const checkLatestBuild = (deps: CheckDeps): Promise<CheckResult> =>
  outcome("latest-build", async () => {
    const newest = newestBuild(await ioOf(deps).listBuilds());
    if (newest === null) throw new HealthEnvelopeError("the account has no builds");
    if (newest.build_outcome !== "success") {
      throw new CheckFailedError(`newest build ${newest.build_uuid} outcome ${newest.build_outcome ?? "null"}`, newest.build_outcome);
    }
    return `newest build ${newest.build_uuid} succeeded`;
  });

export type DashboardData = {
  schedulerHealth: { status: string; lastCompletedAt: string | null };
  collections: Array<{ slug: string; overdueScheduled: number }>;
};

export const readDashboard = async (deps: CheckDeps): Promise<DashboardData> => {
  const data = (await apiJson(deps, "/_emdash/api/dashboard")) as Partial<DashboardData>;
  if (typeof data.schedulerHealth?.status !== "string" || !Array.isArray(data.collections)) {
    throw new HealthEnvelopeError("dashboard response lacks schedulerHealth or collections");
  }
  return data as DashboardData;
};

export const checkScheduledTask = (deps: CheckDeps, dashboard?: DashboardData): Promise<CheckResult> =>
  outcome("scheduled-task", async () => {
    const health = (dashboard ?? (await readDashboard(deps))).schedulerHealth;
    if (health.status !== "healthy") {
      throw new CheckFailedError(`scheduler status ${health.status}, last completed ${health.lastCompletedAt ?? "never"}`, health.status);
    }
    return `scheduler healthy, last completed ${health.lastCompletedAt}`;
  });

const GRAPHQL_INVOCATIONS = `query($accountTag: string!, $scriptName: string!, $since: ISO8601DateTime!) {
  viewer { accounts(filter: {accountTag: $accountTag}) {
    workersInvocationsAdaptive(filter: {scriptName: $scriptName, datetime_gt: $since}, limit: 100) {
      dimensions { status }
      sum { requests }
    }
  }}
}`;

type InvocationsData = {
  viewer?: { accounts?: Array<{ workersInvocationsAdaptive?: Array<{ dimensions?: { status?: string }; sum?: { requests?: number } }> }> };
};

export const checkWorkerErrors = (deps: CheckDeps): Promise<CheckResult> =>
  outcome("worker-errors", async () => {
    const io = ioOf(deps);
    const data = await io.graphql<InvocationsData>(
      GRAPHQL_INVOCATIONS,
      { accountTag: deps.account.resolved_account_id, scriptName: deps.workerName, since: new Date(deps.now.getTime() - 60 * 60 * 1000).toISOString() },
      "health/worker-errors",
    );
    const groups = data.viewer?.accounts?.[0]?.workersInvocationsAdaptive;
    if (!Array.isArray(groups)) throw new HealthEnvelopeError("graphql response lacks workersInvocationsAdaptive");
    const failing = groups.filter((group) => group.dimensions?.status !== "success" && group.dimensions?.status !== "clientDisconnected" && (group.sum?.requests ?? 0) > 0);
    if (failing.length > 0) {
      throw new CheckFailedError(`worker ${deps.workerName} errors last hour: ${failing.map((g) => `${g.dimensions?.status}:${g.sum?.requests}`).join(", ")}`, failing[0].dimensions?.status ?? null);
    }
    const success = groups.filter((group) => group.dimensions?.status === "success").reduce((total, group) => total + (group.sum?.requests ?? 0), 0);
    const disconnected = groups.filter((group) => group.dimensions?.status === "clientDisconnected").reduce((total, group) => total + (group.sum?.requests ?? 0), 0);
    if (disconnected === 0) {
      return `${groups.reduce((total, group) => total + (group.sum?.requests ?? 0), 0)} requests in the last hour, all success`;
    }
    return `${success} success, ${disconnected} clientDisconnected requests in the last hour`;
  });

type ContentListPage = { items?: Array<{ scheduledAt?: string | null; scheduled_at?: string | null }>; nextCursor?: string };

const CONTENT_PAGE_LIMIT = 50;

const scheduledAts = async (deps: CheckDeps, slug: string, status: string): Promise<string[]> => {
  const ats: string[] = [];
  let cursor: string | null = null;
  for (;;) {
    const params = new URLSearchParams({ status, limit: String(CONTENT_PAGE_LIMIT) });
    if (cursor !== null) params.set("cursor", cursor);
    const page = (await apiJson(deps, `/_emdash/api/content/${slug}?${params}`)) as ContentListPage;
    if (!Array.isArray(page.items)) throw new HealthEnvelopeError(`content list for ${slug} lacks items`);
    ats.push(...page.items.map((item) => item.scheduledAt ?? item.scheduled_at ?? null).filter((at): at is string => at !== null));
    cursor = page.nextCursor ?? null;
    if (cursor === null) return ats;
  }
};

export const checkOverduePublications = (deps: CheckDeps, dashboard?: DashboardData): Promise<CheckResult> =>
  outcome("overdue-publications", async () => {
    const data = dashboard ?? (await readDashboard(deps));
    const deadline = deps.now.getTime() - OVERDUE_GRACE_MINUTES * 60 * 1000;
    let checked = 0;
    let worst: string | null = null;
    for (const collection of data.collections.filter(({ overdueScheduled }) => overdueScheduled > 0)) {
      const ats = [...(await scheduledAts(deps, collection.slug, "scheduled")), ...(await scheduledAts(deps, collection.slug, "published"))];
      checked += ats.length;
      for (const at of ats) {
        if (Date.parse(at) <= deadline && (worst === null || at < worst)) worst = at;
      }
    }
    if (worst !== null) {
      throw new CheckFailedError(`${worst} scheduled more than ${OVERDUE_GRACE_MINUTES} min past`, worst);
    }
    return `${checked} scheduled item(s) across ${data.collections.filter(({ overdueScheduled }) => overdueScheduled > 0).length} flagged collection(s), none overdue beyond grace`;
  });

export const checkBackupFreshness = (deps: CheckDeps): Promise<CheckResult> =>
  outcome("backup-freshness", async () => {
    const record = await readRunRecord(deps.runner, deps.bucket, deps.workerName);
    if (record === null) throw new CheckFailedError("no backup run record", "missing");
    if (record.status !== "ok") throw new CheckFailedError(`last backup run ${record.run_id} failed`, record.status);
    const ageMinutes = (deps.now.getTime() - Date.parse(record.finished_at)) / 60000;
    if (ageMinutes > BACKUP_MAX_AGE_MINUTES) {
      throw new CheckFailedError(`last backup finished ${Math.floor(ageMinutes)} min ago (limit ${BACKUP_MAX_AGE_MINUTES})`, Math.floor(ageMinutes));
    }
    return `last backup ${record.run_id} finished ${Math.floor(ageMinutes)} min ago`;
  });

const D1_LIMIT_LABEL = "10 GiB";

export const checkUsage = (deps: CheckDeps): Promise<CheckResult> =>
  outcome("usage", async () => {
    const io = ioOf(deps);
    const d1 = await requestCf<{ file_size?: number | null; name?: string }>({
      auth: { apiToken: deps.account.resolved_api_token, baseUrl: `https://api.cloudflare.com/client/v4/accounts/${deps.account.resolved_account_id}` },
      path: `/d1/database/${deps.d1DatabaseId}`,
      init: { method: "GET" },
      operation: "health/usage-d1",
      dryRun: false,
      dryRunResult: {},
    });
    const fileSize = d1.result.file_size;
    if (typeof fileSize !== "number") throw new HealthEnvelopeError("d1 database response lacks file_size");
    const r2Info = await deps.runner.text(["r2", "bucket", "info", deps.mediaBucket, "--json"], `${PHASE}/usage-r2`, "EMDASH_RESOURCE_CREATE_FAILED");
    const since = new Date(deps.now.getTime() - 60 * 60 * 1000).toISOString();
    const images = await io.graphql<{ viewer?: { accounts?: Array<{ imagesRequestsAdaptiveGroups?: Array<{ sum?: { requests?: number } }> }> } }>(
      `query($accountTag: string!, $since: ISO8601DateTime!) {
        viewer { accounts(filter: {accountTag: $accountTag}) {
          imagesRequestsAdaptiveGroups(filter: {datetime_gt: $since}, limit: 1) { sum { requests } }
        }}
      }`,
      { accountTag: deps.account.resolved_account_id, since },
      "health/usage-images",
    );
    const imageRequests = images.viewer?.accounts?.[0]?.imagesRequestsAdaptiveGroups?.[0]?.sum?.requests ?? 0;
    const ratio = fileSize / D1_LIMIT_BYTES;
    const d1GiB = (fileSize / 1024 ** 3).toFixed(2);
    if (ratio >= D1_WARN_RATIO) {
      throw new CheckFailedError(`d1 ${d1GiB} GiB reaches ${Math.round(ratio * 100)}% of ${D1_LIMIT_LABEL}`, Math.round(ratio * 100));
    }
    return `d1 ${d1GiB} GiB of ${D1_LIMIT_LABEL}; r2 ${r2Info.trim()}; images requests last hour ${imageRequests}`;
  });

export const runChecks = async (deps: CheckDeps): Promise<CheckResult[]> => {
  const dashboard = await readDashboard(deps).catch((error: Error) => error);
  const checks: CheckResult[] = [await checkHomepage(deps), await checkSitemap(deps), await checkAdminLogin(deps), await checkLatestBuild(deps)];
  checks.push(dashboard instanceof Error ? { id: "scheduled-task", status: "unknown", observed: `${dashboard.name}: ${redact(dashboard.message)}`, raw_status: rawOf(dashboard).raw } : await checkScheduledTask(deps, dashboard));
  checks.push(await checkWorkerErrors(deps));
  checks.push(dashboard instanceof Error ? { id: "overdue-publications", status: "unknown", observed: `${dashboard.name}: ${redact(dashboard.message)}`, raw_status: rawOf(dashboard).raw } : await checkOverduePublications(deps, dashboard));
  checks.push(await checkBackupFreshness(deps), await checkUsage(deps));
  return checks;
};
