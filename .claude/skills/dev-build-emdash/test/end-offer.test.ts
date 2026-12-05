/**
 * end-offer tests. The pure cases and the request-counting refusal run without
 * EmDash. Every other case runs against a real local EmDash from
 * test/helpers/offer-hub.ts, with the overlay in test/helpers/offer-hub-end.ts:
 * spring-sale gets a second real variant plus its disclaimer and privacy pages.
 * Nothing is recorded or replayed. The stubs are a Bun.serve that counts
 * requests (refusal proof), a counting proxy in front of the real server, and
 * for off_site a recorded-call double for the join deploy (it needs Cloudflare
 * and GitHub). The off_site redirect itself is answered by the project's real
 * kit worker.ts under the pinned workerd.
 *
 * The ended offer's variants come from src/offers/spring-sale/variants.ts: the
 * fixture has no variant-manifest.json.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { detachRm } from "./helpers/dev-boot";
import { readFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { SiteCapture } from "../../dev-cf-workers-deploy/scripts/libraries/unchanged-output";
import { matchWorkerRedirect, type WorkerRedirectTable } from "../../dev-build-astro/kit/emdash/worker-redirects";
import {
  applyOfferEnd,
  assertAdsConfirmed,
  captureRoutes,
  cliMain,
  endedChecks,
  END_STEPS,
  endReceiptPath,
  finalAnswerOf,
  loadEndRun,
  loadOfferVariants,
  otherRoutes,
  parseEndTarget,
  planOfferEnd,
  writeWorkerRedirects,
  type EndedChecks,
  type EndStepName,
  type EndOfferDeps,
  type EndOfferReceipt,
  type EndTarget,
  type OfferEndPlan,
} from "../scripts/end-offer";
import { createEmDashApi, type EmDashApi } from "../scripts/lib/emdash-api";
import { CodedError } from "../scripts/lib/offer-content";
import type { OfferHub } from "./helpers/offer-hub";
import {
  ADDED_VARIANT,
  DISCLAIMER_ROUTE,
  ENDED_OFFER,
  PRIVACY_ROUTE,
  listHubRedirects,
  startCountingProxy,
  startEndHub,
  startKitWorker,
  type CountingProxy,
  type KitWorker,
} from "./helpers/offer-hub-end";

const HOOK_TIMEOUT_MS = 900000;
const MARK_WRITE_TABLE = "DEP writeWorkerTable";
const MARK_JOIN_DEPLOY = "DEP joinDeploy";
const API = "/_emdash/api";
const ENDED_COLLECTION = "spring_sale";
const SCRIPT_ETAG = '"v1"';

const OFFER = { slug: "spring-sale", variants: ["alt", "beta"] } as const;
const STEP_ORDER: EndStepName[] = [...END_STEPS];

function codeOfSync(run: () => unknown): string {
  try {
    run();
  } catch (error: unknown) {
    if (error instanceof CodedError) return error.code;
    throw error;
  }
  throw new Error("expected a CodedError, the call succeeded");
}

describe("planOfferEnd", () => {
  const gone: EndTarget = { kind: "gone" };

  test("sources are the offer path plus one path per variant", () => {
    expect(planOfferEnd(OFFER, gone).sources).toEqual(["/spring-sale", "/spring-sale/v/alt", "/spring-sale/v/beta"]);
  });

  test("a repeated variant yields one source", () => {
    expect(planOfferEnd({ slug: "spring-sale", variants: ["alt", "alt"] }, gone).sources).toEqual(["/spring-sale", "/spring-sale/v/alt"]);
  });

  test("the disclaimer and privacy routes are kept and never sources", () => {
    const plan = planOfferEnd(OFFER, gone);
    expect(plan.keepRoutes).toEqual(["/spring-sale/disclaimer", "/privacy"]);
    expect(plan.sources.filter((source) => plan.keepRoutes.includes(source))).toEqual([]);
  });

  test("on_site writes one 301 per source to the path in group offer-end-<slug>", () => {
    const plan = planOfferEnd(OFFER, { kind: "on_site", path: "/about" });
    expect(plan.writes).toEqual({
      via: "api",
      redirects: plan.sources.map((source) => ({ source, destination: "/about", type: 301, groupName: "offer-end-spring-sale" })),
    });
  });

  test("gone writes one 410 per source with no destination key", () => {
    const plan = planOfferEnd(OFFER, gone);
    expect(plan.writes).toEqual({
      via: "api",
      redirects: plan.sources.map((source) => ({ source, type: 410, groupName: "offer-end-spring-sale" })),
    });
    if (plan.writes.via === "api") {
      for (const redirect of plan.writes.redirects) expect("destination" in redirect).toBe(false);
    }
  });

  test("off_site writes one worker table rule per source", () => {
    const plan = planOfferEnd(OFFER, { kind: "off_site", url: "https://example.com/new" });
    expect(plan.writes).toEqual({
      via: "worker_table",
      rules: plan.sources.map((source) => ({ source, destination: "https://example.com/new", status: 301 })),
    });
  });

  test("the plan names the collection slug", () => {
    expect(planOfferEnd(OFFER, gone).collection).toBe("spring_sale");
  });

  test("an on_site path that is one of the sources is a loop", () => {
    expect(codeOfSync(() => planOfferEnd(OFFER, { kind: "on_site", path: "/spring-sale/v/alt" }))).toBe("END_TARGET_LOOP");
  });

  test("planOfferEnd does not change its input", () => {
    const offer = { slug: "spring-sale", variants: ["alt", "beta"] };
    planOfferEnd(offer, gone);
    expect(offer).toEqual({ slug: "spring-sale", variants: ["alt", "beta"] });
  });
});

// ---- real server ----

function need<T>(value: T | undefined, what: string): T {
  if (value === undefined) throw new Error(what + " was not set up");
  return value;
}

async function codeOf(run: Promise<unknown>): Promise<string> {
  try {
    await run;
  } catch (error: unknown) {
    if (error instanceof CodedError) return error.code;
    throw error;
  }
  throw new Error("expected a CodedError, the call succeeded");
}

async function sitemapLocs(origin: string): Promise<string[]> {
  const xml: string = await (await fetch(origin + "/sitemap.xml")).text();
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match): string => new URL(match[1] as string).pathname);
}

/** Raw admin call, outside EmDashApi: the leaf has no delete, the tests clean up through the site's own admin API. */
async function adminDelete(hub: OfferHub, route: string): Promise<void> {
  const res: Response = await fetch(hub.origin + API + route, { method: "DELETE", headers: { Authorization: "Bearer " + hub.token, "X-EmDash-Request": "1" } });
  if (!res.ok) throw new Error("DELETE " + route + " " + String(res.status) + " " + (await res.text()));
}

const workerTableFile = (hub: OfferHub): string => path.join(hub.projectDir, "src", "emdash", "worker-redirects.json");
const readWorkerTable = (hub: OfferHub): WorkerRedirectTable => JSON.parse(readFileSync(workerTableFile(hub), "utf8")) as WorkerRedirectTable;

/** Recorded-call double for the join deploy (it needs Cloudflare and GitHub): it fails unless the Worker table already holds every source. */
function recordedDeps(hub: OfferHub, proxy: CountingProxy, plan: OfferEndPlan): EndOfferDeps {
  return {
    writeWorkerTable: async (rules) => {
      proxy.log.push(MARK_WRITE_TABLE);
      await writeWorkerRedirects(hub.projectDir, rules);
    },
    joinDeploy: async () => {
      proxy.log.push(MARK_JOIN_DEPLOY);
      const table: WorkerRedirectTable = readWorkerTable(hub);
      const missing: string[] = plan.sources.filter((source) => matchWorkerRedirect(new URL(source, hub.origin), table) === null);
      if (missing.length > 0) throw new Error("joinDeploy was called before the Worker table held " + missing.join(", "));
    },
  };
}

const isUnpublish = (entry: string): boolean => entry.startsWith("POST ") && entry.endsWith("/unpublish");
const isRedirectCreate = (entry: string): boolean => entry === "POST " + API + "/redirects";

interface Ended {
  hub: OfferHub;
  proxy: CountingProxy;
  direct: EmDashApi;
  plan: OfferEndPlan;
  receipt: EndOfferReceipt;
  checks: EndedChecks;
  sitemapBefore: string[];
  tableBefore: WorkerRedirectTable;
}

/** With `cliTarget` the run is the real CLI through the counting proxy, otherwise the exported functions. */
function endSuite(target: EndTarget, cliTarget: string | null): void {
  describe("end offer " + target.kind + (cliTarget === null ? " via functions" : " via the CLI"), () => {
    const stops: Array<() => Promise<void> | void> = [];
    let ended: Ended | undefined;

    beforeAll(async () => {
      const hub: OfferHub = await startEndHub();
      stops.push(() => hub.stop());
      const proxy: CountingProxy = startCountingProxy(hub.origin);
      stops.push(() => proxy.stop());
      const direct: EmDashApi = createEmDashApi({ siteUrl: hub.origin, token: hub.token });
      const plan: OfferEndPlan = planOfferEnd({ slug: ENDED_OFFER, variants: await loadOfferVariants(hub.projectDir, ENDED_OFFER) }, target);
      const sitemapBefore: string[] = await sitemapLocs(hub.origin);
      const tableBefore: WorkerRedirectTable = readWorkerTable(hub);
      let receipt: EndOfferReceipt;
      let checks: EndedChecks;
      if (cliTarget !== null) {
        process.env["EMDASH_TOKEN"] = hub.token;
        stops.push(() => void delete process.env["EMDASH_TOKEN"]);
        await cliMain([
          "--project", hub.projectDir,
          "--workspace", hub.workspace,
          "--offer", ENDED_OFFER,
          "--site-url", proxy.url,
          "--evidence-dir", hub.evidenceDir,
          "--target", cliTarget,
          "--confirm-ads-stopped",
        ]);
        receipt = JSON.parse(readFileSync(endReceiptPath(hub.evidenceDir), "utf8")) as EndOfferReceipt;
        checks = JSON.parse(readFileSync(path.join(hub.evidenceDir, "ended-checks.json"), "utf8")) as EndedChecks;
      } else {
        const before: SiteCapture = await captureRoutes(hub.origin, await otherRoutes(hub.origin, plan));
        const api: EmDashApi = createEmDashApi({ siteUrl: proxy.url, token: hub.token });
        receipt = await applyOfferEnd(plan, api, await loadEndRun(hub.evidenceDir, plan, true), recordedDeps(hub, proxy, plan));
        const worker: KitWorker | null = target.kind === "off_site" ? await startKitWorker(hub.projectDir) : null;
        if (worker !== null) stops.push(() => worker.stop());
        checks = await endedChecks({
          plan,
          siteUrl: hub.origin,
          sourceOrigin: worker === null ? hub.origin : worker.origin,
          workerTable: target.kind === "off_site" ? readWorkerTable(hub) : null,
          capturesBefore: before,
          evidenceDir: hub.evidenceDir,
        });
      }
      ended = { hub, proxy, direct, plan, receipt, checks, sitemapBefore, tableBefore };
    }, HOOK_TIMEOUT_MS);

    afterAll(async () => {
      while (stops.length > 0) await (stops.pop() as () => Promise<void> | void)();
    }, HOOK_TIMEOUT_MS);

    const failing = (name: string): string[] =>
      need(ended, "the end run").checks.checks.filter((check) => check.name === name && !check.pass).map((check) => check.route + " expected " + check.expected + " got " + check.actual);

    test("the offer had two real variants and the sitemap listed the offer before the run", () => {
      const { plan, sitemapBefore } = need(ended, "the end run");
      expect(plan.sources).toEqual(["/" + ENDED_OFFER, "/" + ENDED_OFFER + "/v/alt", "/" + ENDED_OFFER + "/v/" + ADDED_VARIANT]);
      expect(sitemapBefore).toContain("/" + ENDED_OFFER);
    });

    test("each variant path answers the chosen end", () => {
      const answers = need(ended, "the end run").checks.checks.filter((check) => check.name === "source_answers_end");
      expect(answers).toHaveLength(3);
      expect(failing("source_answers_end")).toEqual([]);
    });

    if (cliTarget !== null) {
      test("the disclaimer and privacy routes still return 200", () => {
        const legal = need(ended, "the end run").checks.checks.filter((check) => check.name === "legal_route_answers_200").map((check) => check.route);
        expect(legal).toEqual([DISCLAIMER_ROUTE, PRIVACY_ROUTE]);
        expect(failing("legal_route_answers_200")).toEqual([]);
      });
    }

    if (cliTarget !== null) {
      test("the sitemap no longer lists the offer or its variants", () => {
        expect(failing("sitemap_omits_offer")).toEqual([]);
      });
    }

    if (cliTarget !== null) {
      test("the hub's other routes match their earlier captureSite", () => {
        const { unchanged } = need(ended, "the end run").checks;
        expect(unchanged.routesCompared).toBeGreaterThanOrEqual(4);
        expect(unchanged.diffs).toEqual([]);
      });
    }

    if (cliTarget !== null) {
      test("ended-checks.json is written and passes", () => {
        const { hub, checks } = need(ended, "the end run");
        expect(JSON.parse(readFileSync(path.join(hub.evidenceDir, "ended-checks.json"), "utf8")) as EndedChecks).toEqual(checks);
        expect(checks.pass).toBe(true);
      });
    }

    if (cliTarget !== null) {
      test("the receipt records the six steps in order, all done, and is on disk", () => {
        const { hub, receipt } = need(ended, "the end run");
        expect(receipt.steps.map((step) => step.name)).toEqual(STEP_ORDER);
        expect(receipt.steps.filter((step) => step.status !== "done")).toEqual([]);
        expect(JSON.parse(readFileSync(endReceiptPath(hub.evidenceDir), "utf8"))).toEqual(receipt);
        expect(receipt.target).toEqual(target);
      });
    }

    if (target.kind !== "on_site") {
      test("the redirect exists before the first unpublish call", () => {
        const { proxy, plan } = need(ended, "the end run");
        const firstUnpublish: number = proxy.log.findIndex(isUnpublish);
        expect(firstUnpublish).toBeGreaterThan(-1);
        if (target.kind === "off_site") {
          expect(proxy.log.filter(isRedirectCreate)).toHaveLength(0);
          expect(proxy.log.indexOf(MARK_WRITE_TABLE)).toBeGreaterThan(-1);
          expect(proxy.log.indexOf(MARK_WRITE_TABLE)).toBeLessThan(proxy.log.indexOf(MARK_JOIN_DEPLOY));
          expect(proxy.log.indexOf(MARK_JOIN_DEPLOY)).toBeLessThan(firstUnpublish);
        } else {
          const created: number[] = proxy.log.flatMap((entry, index) => (isRedirectCreate(entry) ? [index] : []));
          expect(created).toHaveLength(plan.sources.length);
          expect(Math.max(...created)).toBeLessThan(firstUnpublish);
        }
      });
    }

    if (cliTarget !== null) {
      test("the request log holds no DELETE", () => {
        expect(need(ended, "the end run").proxy.log.filter((entry) => entry.startsWith("DELETE "))).toEqual([]);
      });
    }

    if (cliTarget !== null) {
      test("each unpublished entry reads back by id as a draft", async () => {
        const { direct, receipt, plan } = need(ended, "the end run");
        const ids: string[] = receipt.steps.find((step) => step.name === "unpublish")?.ids ?? [];
        expect(ids.length).toBeGreaterThan(0);
        const statuses: string[] = await Promise.all(ids.map(async (id) => (await direct.getEntry(plan.collection, id)).item.status));
        expect(statuses).toEqual(ids.map(() => "draft"));
      });
    }

    if (cliTarget !== null) {
      test("GET /schema/collections still lists the hidden collection", async () => {
        const listed = (await need(ended, "the end run").direct.listCollections()).items.find((item) => item.slug === ENDED_COLLECTION);
        expect(listed?.hidden).toBe(true);
      });
    }

    if (target.kind === "off_site") {
      test("the Worker table matches each source and keeps the hub's earlier rules", () => {
        const { hub, plan, tableBefore } = need(ended, "the end run");
        expect(failing("worker_table_matches")).toEqual([]);
        const table: WorkerRedirectTable = readWorkerTable(hub);
        expect(table.rules.filter((rule) => plan.sources.includes(rule.source))).toHaveLength(plan.sources.length);
        expect(table.rules.filter((rule) => !plan.sources.includes(rule.source))).toEqual(tableBefore.rules);
      });
    }
  });
}

endSuite({ kind: "on_site", path: "/about" }, null);
endSuite({ kind: "off_site", url: "https://example.com/new-home" }, null);
endSuite({ kind: "gone" }, "gone");

describe("resume", () => {
  const stops: Array<() => Promise<void> | void> = [];
  let state: { hub: OfferHub; proxy: CountingProxy; api: EmDashApi; plan: OfferEndPlan; partial: EndOfferReceipt; resumed: EndOfferReceipt; resumeLog: string[] } | undefined;

  beforeAll(async () => {
    const hub: OfferHub = await startEndHub();
    stops.push(() => hub.stop());
    const proxy: CountingProxy = startCountingProxy(hub.origin);
    stops.push(() => proxy.stop());
    const api: EmDashApi = createEmDashApi({ siteUrl: proxy.url, token: hub.token });
    const plan: OfferEndPlan = planOfferEnd({ slug: ENDED_OFFER, variants: await loadOfferVariants(hub.projectDir, ENDED_OFFER) }, { kind: "on_site", path: "/about" });
    const stopped: EmDashApi = {
      ...api,
      unpublish: () => Promise.reject(new Error("stopped before the first unpublish")),
    };
    await expect(applyOfferEnd(plan, stopped, await loadEndRun(hub.evidenceDir, plan, true))).rejects.toThrow("stopped before the first unpublish");
    const partial: EndOfferReceipt = JSON.parse(readFileSync(endReceiptPath(hub.evidenceDir), "utf8")) as EndOfferReceipt;
    proxy.log.length = 0;
    const resumed: EndOfferReceipt = await applyOfferEnd(plan, api, await loadEndRun(hub.evidenceDir, plan, true));
    state = { hub, proxy, api, plan, partial, resumed, resumeLog: [...proxy.log] };
  }, HOOK_TIMEOUT_MS);

  afterAll(async () => {
    while (stops.length > 0) await (stops.pop() as () => Promise<void> | void)();
  }, HOOK_TIMEOUT_MS);

  test("the stopped run left redirects done and unpublish not done", () => {
    const { partial } = need(state, "the resume run");
    expect(partial.steps.filter((step) => step.status === "done").map((step) => step.name)).toEqual(["ads_confirmed", "list_entries", "redirects"]);
  });

  test("the resumed run creates no second redirect", async () => {
    const { hub, plan, resumeLog } = need(state, "the resume run");
    expect(resumeLog.filter(isRedirectCreate)).toEqual([]);
    const held = (await listHubRedirects(hub)).filter((redirect) => redirect.groupName === plan.groupName);
    expect(held.map((redirect) => redirect.source).sort()).toEqual([...plan.sources].sort());
  });

  test("the resumed run repeats no done step", () => {
    const { resumeLog } = need(state, "the resume run");
    expect(resumeLog.filter((entry) => entry.includes("status=published"))).toEqual([]);
  });

  test("the resumed run finishes every step and the entry reads back as a draft", async () => {
    const { api, resumed, plan } = need(state, "the resume run");
    expect(resumed.steps.map((step) => step.name)).toEqual(STEP_ORDER);
    expect(resumed.steps.filter((step) => step.status !== "done")).toEqual([]);
    const id: string = resumed.steps.find((step) => step.name === "unpublish")?.ids[0] as string;
    expect((await api.getEntry(plan.collection, id)).item.status).toBe("draft");
  });

  test("a recorded entry id missing from the hub stops with RECEIPT_DRIFT and sends no write", async () => {
    const { hub, proxy, api, plan, resumed } = need(state, "the resume run");
    const id: string = resumed.steps.find((step) => step.name === "list_entries")?.ids[0] as string;
    await adminDelete(hub, "/content/" + plan.collection + "/" + id);
    const mark: number = proxy.log.length;
    expect(await codeOf(applyOfferEnd(plan, api, await loadEndRun(hub.evidenceDir, plan, true)))).toBe("RECEIPT_DRIFT");
    expect(proxy.log.slice(mark).filter((entry) => !entry.startsWith("GET "))).toEqual([]);
  });
});

// ---- refusals (no EmDash) ----

interface RequestCounter {
  url: string;
  count: () => number;
  stop: () => void;
}

/** A server that answers 500 to everything and counts what reached it. */
function startRequestCounter(): RequestCounter {
  let seen = 0;
  const server = Bun.serve({
    port: 0,
    fetch: (): Response => {
      seen += 1;
      return new Response("counter stub", { status: 500 });
    },
  });
  return { url: "http://127.0.0.1:" + String(server.port), count: () => seen, stop: () => void server.stop(true) };
}

describe("refusals", () => {
  test("applyOfferEnd without the ads confirmation throws ADS_NOT_CONFIRMED and sends zero requests", async () => {
    const counter: RequestCounter = startRequestCounter();
    try {
      const api: EmDashApi = createEmDashApi({ siteUrl: counter.url, token: "counter-token" });
      const plan: OfferEndPlan = planOfferEnd(OFFER, { kind: "gone" });
      const run = { evidenceDir: "/nonexistent-evidence-dir", adsConfirmed: false, receipt: { offer_slug: plan.slug, target: plan.target, steps: [] } };
      expect(await codeOf(applyOfferEnd(plan, api, run))).toBe("ADS_NOT_CONFIRMED");
      expect(counter.count()).toBe(0);
    } finally {
      counter.stop();
    }
  });

  test("the CLI without --confirm-ads-stopped throws ADS_NOT_CONFIRMED and sends zero requests", async () => {
    const counter: RequestCounter = startRequestCounter();
    try {
      const args: string[] = ["--project", "/nonexistent-project", "--workspace", "ws", "--offer", ENDED_OFFER, "--site-url", counter.url, "--evidence-dir", "/nonexistent-evidence-dir", "--target", "gone"];
      expect(await codeOf(cliMain(args))).toBe("ADS_NOT_CONFIRMED");
      expect(counter.count()).toBe(0);
    } finally {
      counter.stop();
    }
  });

  test("assertAdsConfirmed passes when confirmed", () => {
    expect(() => assertAdsConfirmed(true)).not.toThrow();
  });

  test("a bad --target value throws END_TARGET_INVALID", async () => {
    const args: string[] = ["--project", "p", "--workspace", "ws", "--offer", ENDED_OFFER, "--site-url", "http://127.0.0.1:1", "--evidence-dir", "e", "--target", "nowhere", "--confirm-ads-stopped"];
    expect(await codeOf(cliMain(args))).toBe("END_TARGET_INVALID");
  });
});

/**
 * A site whose pages share one script that the browser revalidates with If-None-Match. captureSite records only
 * the full (200) answers, so in one shared browser the script lands on the route that got the full answer. A
 * dev server decides that on its own (a changed ETag), so it differs between two captures of an unchanged site.
 * Here the test picks which script request gets a full answer.
 */
interface RevalidatingSite {
  url: string;
  /** Count script requests from zero again and answer request number `n` in full even to a revalidation. */
  fullAnswerAt: (n: number) => void;
  stop: () => void;
}

function startRevalidatingSite(): RevalidatingSite {
  let scriptRequests = 0;
  let fullAt = 0;
  const server = Bun.serve({
    port: 0,
    fetch: (request: Request): Response => {
      const route: string = new URL(request.url).pathname;
      if (route === "/shared.js") {
        scriptRequests += 1;
        const revalidating: boolean = request.headers.get("if-none-match") === SCRIPT_ETAG;
        if (revalidating && scriptRequests !== fullAt) return new Response(null, { status: 304, headers: { etag: SCRIPT_ETAG, "cache-control": "no-cache" } });
        return new Response("window.shared = 1;", { headers: { "content-type": "text/javascript", etag: SCRIPT_ETAG, "cache-control": "no-cache" } });
      }
      if (route === "/sitemap.xml") {
        const origin: string = new URL(request.url).origin;
        return new Response("<urlset><url><loc>" + origin + "/a</loc></url><url><loc>" + origin + "/b</loc></url></urlset>", { headers: { "content-type": "application/xml" } });
      }
      if (route.startsWith("/spring-sale") && route !== "/spring-sale/disclaimer") return new Response(null, { status: 301, headers: { location: "/a" } });
      return new Response("<!doctype html><html><head><title>" + route + '</title></head><body><script src="/shared.js"></script></body></html>', { headers: { "content-type": "text/html" } });
    },
  });
  return {
    url: "http://127.0.0.1:" + String(server.port),
    fullAnswerAt: (n) => {
      scriptRequests = 0;
      fullAt = n;
    },
    stop: () => void server.stop(true),
  };
}

describe("captures of the other routes", () => {
  test("an unchanged site matches its earlier capture when a different route gets the full script answer in the second capture", async () => {
    const site: RevalidatingSite = startRevalidatingSite();
    const evidenceDir: string = await mkdtemp(path.join(os.tmpdir(), "end-offer-cache-"));
    try {
      const plan: OfferEndPlan = planOfferEnd({ slug: "spring-sale", variants: ["alt"] }, { kind: "on_site", path: "/a" });
      site.fullAnswerAt(0);
      const before: SiteCapture = await captureRoutes(site.url, await otherRoutes(site.url, plan));
      site.fullAnswerAt(4);
      const checks: EndedChecks = await endedChecks({ plan, siteUrl: site.url, sourceOrigin: site.url, workerTable: null, capturesBefore: before, evidenceDir, timeoutMs: 1000 });
      expect(checks.unchanged.routesCompared).toBe(4);
      expect(checks.unchanged.diffs).toEqual([]);
      expect(checks.pass).toBe(true);
    } finally {
      site.stop();
      detachRm(evidenceDir);
    }
  }, 120000);

  test("a changed route still fails the comparison", async () => {
    const site: RevalidatingSite = startRevalidatingSite();
    const evidenceDir: string = await mkdtemp(path.join(os.tmpdir(), "end-offer-changed-"));
    try {
      const plan: OfferEndPlan = planOfferEnd({ slug: "spring-sale", variants: ["alt"] }, { kind: "on_site", path: "/a" });
      const before: SiteCapture = await captureRoutes(site.url, await otherRoutes(site.url, plan));
      const changed: SiteCapture = { ...before, routes: { ...before.routes, "/b": { ...(before.routes["/b"] as SiteCapture["routes"][string]), htmlNormalized: "changed" } } };
      const checks: EndedChecks = await endedChecks({ plan, siteUrl: site.url, sourceOrigin: site.url, workerTable: null, capturesBefore: changed, evidenceDir, timeoutMs: 1000 });
      expect(checks.unchanged.diffs.map((diff) => diff.route + " " + diff.kind)).toEqual(["/b html"]);
      expect(checks.pass).toBe(false);
    } finally {
      site.stop();
      detachRm(evidenceDir);
    }
  }, 120000);
});

describe("finalAnswerOf", () => {
  // The hub's Workers static serving redirects a prerendered bare route to its
  // trailing-slash page (307), so the kept legal routes are checked on the final
  // answer, while the offer's own sources still use the manual-redirect answer.
  test("a same-origin redirect to 200 reads as 200", async () => {
    const server = Bun.serve({
      port: 0,
      fetch: (request: Request): Response => {
        const route: string = new URL(request.url).pathname;
        if (route === "/privacy") return new Response(null, { status: 307, headers: { location: "/privacy/" } });
        if (route === "/privacy/") return new Response("ok");
        return new Response(null, { status: 404 });
      },
    });
    try {
      expect(await finalAnswerOf(server.url + "/privacy")).toBe("200");
      expect(await finalAnswerOf(server.url + "/missing")).toBe("404");
    } finally {
      server.stop(true);
    }
  });
});

describe("parseEndTarget", () => {
  test("accepts the three forms", () => {
    expect(parseEndTarget("gone")).toEqual({ kind: "gone" });
    expect(parseEndTarget("on_site:/about")).toEqual({ kind: "on_site", path: "/about" });
    expect(parseEndTarget("off_site:https://example.com/a?b=c")).toEqual({ kind: "off_site", url: "https://example.com/a?b=c" });
  });

  test.each(["", "gone:/x", "on_site:about", "on_site://evil.example", "off_site:/about", "off_site:ftp://x.example", "off_site:https://", "other:/x"])("rejects %p", (value) => {
    expect(codeOfSync(() => parseEndTarget(value))).toBe("END_TARGET_INVALID");
  });
});
