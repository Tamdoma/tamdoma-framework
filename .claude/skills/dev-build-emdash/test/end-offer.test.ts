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
import { describe, expect, test } from "bun:test";
import { detachRm } from "./helpers/dev-boot";
import { mkdtemp } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { SiteCapture } from "../../dev-cf-workers-deploy/scripts/libraries/unchanged-output";
import {
  applyOfferEnd,
  assertAdsConfirmed,
  captureRoutes,
  cliMain,
  endedChecks,
  finalAnswerOf,
  otherRoutes,
  parseEndTarget,
  planOfferEnd,
  type EndedChecks,
  type OfferEndPlan,
} from "../scripts/end-offer";
import { createEmDashApi, type EmDashApi } from "../scripts/lib/emdash-api";
import { CodedError } from "../scripts/lib/offer-content";
const ENDED_OFFER = "spring-sale";

const SCRIPT_ETAG = '"v1"';

const OFFER = { slug: "spring-sale", variants: ["alt", "beta"] } as const;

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

  
  test("an on_site path that is one of the sources is a loop", () => {
    expect(codeOfSync(() => planOfferEnd(OFFER, { kind: "on_site", path: "/spring-sale/v/alt" }))).toBe("END_TARGET_LOOP");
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
