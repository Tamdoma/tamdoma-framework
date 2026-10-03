import { expect, test } from "bun:test";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import os from "node:os";
import { freePort } from "./helpers/index";
import { verifyFirstBoot } from "../scripts/verify-first-boot";
import { runAcceptance } from "../scripts/run-acceptance";
import type { OpenSessionFn } from "../scripts/verify-first-boot";
const stubSession = (async () => {
  const page = { goto: async () => {}, content: async () => "", close: async () => {} };
  return { newPage: async () => page, browser: () => ({ close: async () => {} }) };
}) as unknown as OpenSessionFn;
const HOME_BODY: string = "<html><head><title>t</title></head><body><h1>Home</h1><p>Intro heading</p><p>Hero body first paragraph</p><p>Second</p><p>\u010d\u0107\u017e</p><p>Col1 Col2</p><p>Nested 1a</p><a href=\"/about\">about</a></body></html>";
function writeProject(): string {
  const root: string = mkdtempSync(join(os.tmpdir(), "firstboot-"));
  mkdirSync(join(root, "src", "emdash"), { recursive: true });
  mkdirSync(join(root, ".emdash"), { recursive: true });
  writeFileSync(join(root, "src", "emdash", "entry-ids.json"), JSON.stringify({ home: "home-id-1", site: "site-id-1" }));
  writeFileSync(join(root, ".emdash", "seed.json"), JSON.stringify({ collections: [{ slug: "pages" }, { slug: "site" }] }));
  writeFileSync(join(root, ".emdash", "import-receipt.json"), JSON.stringify({ state: "complete", verification: "verified", receiptDigestValid: true, receipt: { verification: "verified" } }));
  writeFileSync(join(root, "page-entry-map.json"), JSON.stringify([{ route: "/", data_file: "src/data/pages/home.json", collection: "pages", entry_id: "home-id-1", blocks: [] }]));
  return root;
}
function jsonRes(obj: unknown, status: number): Response {
  return new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json" } });
}
interface StubOpts {
  cacheMode?: "pass" | "fail" | "stale-then-miss" | "stale-always";
  lensMode?: "pass" | "fail";
  siteUrlSet?: boolean;
  mediaMode?: "pass" | "bad-headers" | "fail-upload";
  manifestMode?: "pass" | "fail";
  entryMode?: "pass" | "fail";
  receiptMode?: "pass" | "fail";
  crawlExit?: number;
  draftLeak?: boolean;
  publishMode?: "pass" | "fail-put" | "fail-prove" | "revert-conflict";
  sitemapMode?: "pass" | "fail" | "stale";
  fieldMode?: "pass" | "fail-bool" | "fail-served";
  tailMode?: "pass" | "fail";
  strictRev?: boolean;
  pendingDraft?: boolean;
  /** Live edge behavior: an anonymous 404 stays cached for its exact URL after publish. */
  edgeCaches404?: boolean;
  /** Live edge behavior: sitemap reads right after a delete return the pre-delete copy this many times. */
  staleSitemapReadsAfterDelete?: number;
}
interface TempRec {
  id: string;
  slug: string;
  data: Record<string, unknown>;
  seo: Record<string, unknown>;
  published: boolean;
  deleted: boolean;
}
interface StubState {
  marker: string;
  published: boolean;
  rev: number;
  homeCalls: number;
  publishes: string[];
  deletes: string[];
  sitemapCalls: number;
  mediaListCalls: number;
  mediaFileCalls: number;
  mediaUploadCalls: number;
  mediaDeletes: string[];
  homeNoIndex: boolean;
  revs: Record<string, string>;
  temps: Record<string, TempRec>;
  callOrder: string[];
  tempCounter: number;
  cached404: string[];
  staleSitemap: { xml: string; reads: number };
}
function makeStub(base: string, opts: StubOpts): { fetchImpl: typeof fetch; spawnImpl: (argv: string[]) => { exitCode: number; out: string }; state: StubState } {
  const state: StubState = { marker: "", published: false, rev: 1, homeCalls: 0, publishes: [], deletes: [], sitemapCalls: 0, mediaListCalls: 0, mediaFileCalls: 0, mediaUploadCalls: 0, mediaDeletes: [], homeNoIndex: false, revs: { "pages/home-id-1": "rev-1", "site/site-id-1": "rev-1" }, temps: {}, callOrder: [], tempCounter: 0, cached404: [], staleSitemap: { xml: "", reads: 0 } };
  const currentSitemapXml = (): string => {
    let xml: string = "<urlset>";
    if (!state.homeNoIndex) xml += "<url><loc>" + base + "/</loc></url>";
    for (const t of Object.values(state.temps)) {
      if (t.published && !t.deleted) xml += "<url><loc>" + base + "/" + t.slug + "</loc></url>";
    }
    return xml + "</urlset>";
  };
  let storedData: Record<string, unknown> = { title: "Home title", eyebrow: "Home eyebrow", heading: "Home heading", subheadline: "Home subheadline", body: "Home body", kind: "page", cta_text: "Start", cta_href: "/contact", blocks: [{ _key: "b1", _type: "body_prose", heading: "Intro heading", body: "Hero body first paragraph" }, { _key: "b2", _type: "body_prose", body: "Second block body" }] };
  const strict: boolean = opts.strictRev !== false;
  function nextRev(): string {
    state.rev += 1;
    return "rev-" + String(state.rev);
  }
  function parseEntryKey(u: string, suffix: string): { collection: string; entryId: string; key: string } | null {
    const prefix: string = base + "/_emdash/api/content/";
    if (!u.startsWith(prefix)) return null;
    let rest: string = u.slice(prefix.length);
    if (suffix !== "" && !rest.endsWith(suffix)) return null;
    if (suffix !== "") rest = rest.slice(0, rest.length - suffix.length);
    const parts: string[] = rest.split("/");
    if (parts.length !== 2) return null;
    const collection: string = decodeURIComponent(parts[0] as string);
    const entryId: string = parts[1] as string;
    return { collection, entryId, key: collection + "/" + entryId };
  }
  const fetchImpl = (async (url: unknown, init?: RequestInit): Promise<Response> => {
    const u: string = String(url);
    const method: string = (init?.method ?? "GET").toUpperCase();
    if (u === base + "/" && method === "GET") {
      state.homeCalls += 1;
      state.callOrder.push("home");
      let cf: string;
      if (opts.cacheMode === "stale-then-miss") {
        if (state.homeCalls <= 2) cf = "HIT";
        else if (state.homeCalls === 3) cf = "MISS";
        else cf = "HIT";
      } else if (opts.cacheMode === "stale-always") {
        cf = "HIT";
      } else {
        cf = state.homeCalls === 1 ? "MISS" : "HIT";
      }
      if (opts.cacheMode === "fail") {
        return new Response(HOME_BODY, { status: 200, headers: { "Content-Type": "text/html", "cache-control": "max-age=3600", "cf-cache-status": cf } });
      }
      let body: string = HOME_BODY;
      if (opts.lensMode === "fail") {
        body = "<html><head><script src=\"https://lens.tamdoma.ai/widget-runtime.js\"></script></head><body><script src=\"https://lens.tamdoma.ai/widget.js\"></script></body></html>";
      } else if (state.published && state.marker !== "") {
        body = HOME_BODY + "<p>" + state.marker + "</p>";
      }
      return new Response(body, { status: 200, headers: { "Content-Type": "text/html", "cache-control": "no-cache", "cf-cache-status": cf } });
    }
    if (u === base + "/_emdash/api/manifest") {
      if (opts.manifestMode === "fail") return jsonRes({ success: true, data: { collections: { pages: {} } } }, 200);
      return jsonRes({ success: true, data: { collections: { pages: {}, site: {} } } }, 200);
    }
    if (u === base + "/_emdash/api/settings") {
      if (opts.siteUrlSet === true) return jsonRes({ success: true, data: { title: "T", url: "https://example.com" } }, 200);
      return jsonRes({ success: true, data: { title: "T", tagline: "", url: "" } }, 200);
    }
    if (u === base + "/sitemap.xml") {
      state.sitemapCalls += 1;
      state.callOrder.push("sitemap");
      if (opts.sitemapMode === "fail") return new Response("err", { status: 500 });
      if (opts.sitemapMode === "stale") {
        return new Response("<urlset><url><loc>" + base + "/</loc></url></urlset>", { status: 200, headers: { "Content-Type": "application/xml" } });
      }
      if (state.staleSitemap.reads > 0) {
        state.staleSitemap.reads -= 1;
        return new Response(state.staleSitemap.xml, { status: 200, headers: { "Content-Type": "application/xml", "cf-cache-status": "HIT" } });
      }
      return new Response(currentSitemapXml(), { status: 200, headers: { "Content-Type": "application/xml" } });
    }
    if (u.startsWith(base + "/_emdash/api/media/file/") && method === "GET") {
      state.mediaFileCalls += 1;
      if (opts.mediaMode === "bad-headers") {
        return new Response("bin", { status: 200, headers: { "Content-Type": "image/png", "cache-control": "public, max-age=60, stale-while-revalidate=30" } });
      }
      return new Response("bin", { status: 200, headers: { "Content-Type": "image/png", "cache-control": "public, max-age=3600" } });
    }
    if (u === base + "/_emdash/api/media" && method === "POST") {
      state.mediaUploadCalls += 1;
      state.callOrder.push("media-upload");
      // Mirrors the real API: uploads without fieldId pass GLOBAL_UPLOAD_ALLOWLIST,
      // which excludes image/svg+xml.
      const uploadType: string = init?.body instanceof FormData && init.body.get("file") instanceof File ? (init.body.get("file") as File).type : "";
      if (uploadType === "image/svg+xml") return jsonRes({ success: false, error: { code: "INVALID_TYPE", message: "File type not allowed" } }, 400);
      if (opts.mediaMode === "fail-upload") return new Response("err", { status: 500 });
      return jsonRes({ success: true, data: { item: { id: "media-1", url: "/_emdash/api/media/file/key1", storageKey: "key1" } } }, 201);
    }
    if (u.startsWith(base + "/_emdash/api/media/") && method === "DELETE" && !u.includes("/file/")) {
      const mid: string = u.slice((base + "/_emdash/api/media/").length);
      state.mediaDeletes.push(mid);
      state.callOrder.push("media-delete:" + mid);
      return jsonRes({ success: true, data: {} }, 200);
    }
    if ((u === base + "/_emdash/api/media" || u.startsWith(base + "/_emdash/api/media?")) && method === "GET") {
      state.mediaListCalls += 1;
      return jsonRes({ success: true, data: { items: [] } }, 200);
    }
    if (u.startsWith(base + "/_emdash/api/content/") && u.endsWith("/compare")) {
      return jsonRes({ success: true, data: { hasChanges: opts.pendingDraft === true && u.includes("/pages/home-id-1/") } }, 200);
    }
    if (u.startsWith(base + "/") && method === "GET" && !u.startsWith(base + "/_emdash/") && u !== base + "/" && u !== base + "/sitemap.xml" && !u.startsWith(base + "/images/")) {
      if (state.cached404.includes(u)) return new Response("nf", { status: 404, headers: { "cf-cache-status": "HIT" } });
      const slug: string = u.slice((base + "/").length).split("?")[0] as string;
      let found: TempRec | null = null;
      for (const t of Object.values(state.temps)) {
        if (t.slug === slug) found = t;
      }
      if (found === null || found.deleted) return new Response("nf", { status: 404 });
      if (!found.published) {
        if (opts.edgeCaches404 === true) state.cached404.push(u);
        if (opts.draftLeak === true && slug.startsWith("first-boot-draft-")) {
          return new Response("<html><body><p>" + JSON.stringify(found.data) + "</p></body></html>", { status: 200, headers: { "Content-Type": "text/html" } });
        }
        return new Response("not found", { status: 404 });
      }
      if (opts.fieldMode === "fail-served" && slug.startsWith("first-boot-fields-")) {
        return new Response("<html><body><p>empty</p></body></html>", { status: 200, headers: { "Content-Type": "text/html" } });
      }
      return new Response("<html><body><p>" + JSON.stringify(found.data) + "</p></body></html>", { status: 200, headers: { "Content-Type": "text/html" } });
    }
    if (u.startsWith(base + "/_emdash/api/content/") && u.endsWith("/publish") && method === "POST") {
      const ek = parseEntryKey(u, "/publish");
      if (ek === null) return new Response("nf", { status: 404 });
      const raw: string = typeof init?.body === "string" ? (init.body as string) : "{}";
      let bodyRev = "";
      try {
        const pb: unknown = JSON.parse(raw) as unknown;
        if (typeof pb === "object" && pb !== null && typeof (pb as Record<string, unknown>)["_rev"] === "string") bodyRev = (pb as Record<string, unknown>)["_rev"] as string;
      } catch {
        bodyRev = "";
      }
      const cur: string | undefined = state.revs[ek.key];
      if (cur === undefined) return jsonRes({ success: false, error: { code: "NOT_FOUND" } }, 404);
      if (strict && bodyRev !== cur) return jsonRes({ success: false, error: { code: "CONFLICT" } }, 409);
      const nr: string = nextRev();
      state.revs[ek.key] = nr;
      if (ek.key === "pages/home-id-1") state.published = true;
      const tmp: TempRec | undefined = state.temps[ek.entryId];
      if (tmp !== undefined && ek.collection === "pages") tmp.published = true;
      state.publishes.push(ek.key);
      state.callOrder.push("publish:" + ek.key);
      return jsonRes({ success: true, data: { item: { updatedAt: "2026-10-01T00:00:00Z", liveRevisionId: "live-1" }, _rev: nr } }, 200);
    }
    if (u === base + "/_emdash/api/content/pages" && method === "POST") {
      const raw: string = typeof init?.body === "string" ? (init.body as string) : "{}";
      let slug = "";
      let pdata: Record<string, unknown> = {};
      let pseo: Record<string, unknown> = { noIndex: false };
      try {
        const parsed: unknown = JSON.parse(raw) as unknown;
        if (typeof parsed === "object" && parsed !== null) {
          const rec = parsed as Record<string, unknown>;
          if (typeof rec["slug"] === "string") slug = rec["slug"] as string;
          if (typeof rec["data"] === "object" && rec["data"] !== null) pdata = rec["data"] as Record<string, unknown>;
          if (typeof rec["seo"] === "object" && rec["seo"] !== null) pseo = { ...pseo, ...(rec["seo"] as Record<string, unknown>) };
        }
      } catch {
        slug = "";
      }
      if ("featured" in pdata || "archived" in pdata) return jsonRes({ success: false, error: { code: "SCHEMA_UNKNOWN_FIELD" } }, 400);
      for (const k of ["title", "eyebrow", "heading", "subheadline"]) {
        if (typeof pdata[k] !== "string" || (pdata[k] as string) === "") return jsonRes({ success: false, error: { code: "SCHEMA_REQUIRED" } }, 400);
      }
      state.tempCounter += 1;
      const newId: string = "temp-" + String(state.tempCounter);
      const nr: string = nextRev();
      state.temps[newId] = { id: newId, slug, data: pdata, seo: pseo, published: false, deleted: false };
      state.revs["pages/" + newId] = nr;
      return jsonRes({ success: true, data: { item: { id: newId }, _rev: nr } }, 201);
    }
    if (u.startsWith(base + "/_emdash/api/content/") && method === "DELETE") {
      const ek = parseEntryKey(u, "");
      if (ek !== null) {
        state.deletes.push(ek.key);
        state.callOrder.push("delete:" + ek.key);
        const tmp: TempRec | undefined = state.temps[ek.entryId];
        if (tmp !== undefined && ek.collection === "pages") {
          state.staleSitemap = { xml: currentSitemapXml(), reads: opts.staleSitemapReadsAfterDelete ?? 0 };
          tmp.deleted = true;
        }
      }
      return jsonRes({ success: true, data: {} }, 200);
    }
    if (u.startsWith(base + "/_emdash/api/content/") && method === "GET") {
      if (opts.entryMode === "fail" && u.includes("home-id-1")) return new Response("nf", { status: 404 });
      if (u.includes("home-id-1")) {
        const cur: string = state.revs["pages/home-id-1"] ?? "rev-1";
        return jsonRes({ success: true, data: { item: { id: "home-id-1", data: storedData, seo: { noIndex: state.homeNoIndex } }, _rev: cur } }, 200);
      }
      if (u.includes("site-id-1")) {
        const cur: string = state.revs["site/site-id-1"] ?? "rev-1";
        return jsonRes({ success: true, data: { item: { id: "site-id-1", data: { blocks: [] } }, _rev: cur } }, 200);
      }
      for (const t of Object.values(state.temps)) {
        if (u.includes(t.id)) {
          if (t.deleted) return new Response("nf", { status: 404 });
          const cur: string = state.revs["pages/" + t.id] ?? "rev-1";
          const outData: Record<string, unknown> = t.data;
          let outSeo: Record<string, unknown> = t.seo;
          if (opts.fieldMode === "fail-bool" && t.slug.startsWith("first-boot-fields-")) {
            outSeo = { ...t.seo, noIndex: 1 };
          }
          return jsonRes({ success: true, data: { item: { id: t.id, data: outData, seo: outSeo }, _rev: cur } }, 200);
        }
      }
      return new Response("nf", { status: 404 });
    }
    if (u.startsWith(base + "/_emdash/api/content/") && method === "PUT") {
      const ek = parseEntryKey(u, "");
      if (ek === null) return new Response("nf", { status: 404 });
      if (opts.publishMode === "fail-put") return jsonRes({ success: false, error: { code: "CONFLICT" } }, 409);
      const raw: string = typeof init?.body === "string" ? (init.body as string) : "{}";
      let parsed: unknown = {};
      try {
        parsed = JSON.parse(raw) as unknown;
      } catch {
        parsed = {};
      }
      const rec: Record<string, unknown> = typeof parsed === "object" && parsed !== null ? (parsed as Record<string, unknown>) : {};
      const bodyRev: string = typeof rec["_rev"] === "string" ? (rec["_rev"] as string) : "";
      const cur: string | undefined = state.revs[ek.key];
      if (cur === undefined) return jsonRes({ success: false, error: { code: "NOT_FOUND" } }, 404);
      if (strict && bodyRev !== cur) return jsonRes({ success: false, error: { code: "CONFLICT" } }, 409);
      if (opts.publishMode === "revert-conflict" && ek.key === "pages/home-id-1") {
        const d: unknown = rec["data"];
        const flat: string = typeof d === "object" && d !== null ? JSON.stringify(d) : "";
        if (flat.includes("Intro heading") && state.marker !== "") return jsonRes({ success: false, error: { code: "CONFLICT" } }, 409);
      }
      if (ek.key === "pages/home-id-1") {
        if (typeof rec["data"] === "object" && rec["data"] !== null) {
          storedData = rec["data"] as Record<string, unknown>;
          let foundMarker = "";
          const blocks: unknown = storedData["blocks"];
          if (Array.isArray(blocks)) {
            for (const b of blocks) {
              if (typeof b === "object" && b !== null) {
                for (const v of Object.values(b as Record<string, unknown>)) {
                  if (typeof v === "string" && v.startsWith("FIRSTBOOT-")) foundMarker = v;
                }
              }
            }
          }
          if (foundMarker !== "") {
            state.marker = foundMarker;
          } else {
            state.marker = "";
          }
        }
        if (typeof rec["seo"] === "object" && rec["seo"] !== null) {
          const seo = rec["seo"] as Record<string, unknown>;
          if (typeof seo["noIndex"] === "boolean") state.homeNoIndex = seo["noIndex"] as boolean;
        }
      } else {
        const tmp: TempRec | undefined = state.temps[ek.entryId];
        if (tmp !== undefined) {
          if (typeof rec["data"] === "object" && rec["data"] !== null) tmp.data = rec["data"] as Record<string, unknown>;
          if (typeof rec["seo"] === "object" && rec["seo"] !== null) tmp.seo = { ...tmp.seo, ...(rec["seo"] as Record<string, unknown>) };
        }
      }
      const nr: string = nextRev();
      state.revs[ek.key] = nr;
      return jsonRes({ success: true, data: { item: { id: ek.entryId, updatedAt: "2026-10-01T00:00:00Z" }, _rev: nr } }, 200);
    }
    return new Response("not found " + u, { status: 404 });
  }) as unknown as typeof fetch;
  const spawnImpl = (_argv: string[]): { exitCode: number; out: string } => {
    if (opts.crawlExit !== undefined && opts.crawlExit !== 0) return { exitCode: opts.crawlExit, out: "COMPARE_MISMATCH route=/ aspect=text" };
    return { exitCode: 0, out: "crawl-compare: ok" };
  };
  return { fetchImpl, spawnImpl, state };
}

async function withToken<T>(fn: () => Promise<T>): Promise<T> {
  process.env["EMDASH_TOKEN"] = "test-token-firstboot";
  try {
    return await fn();
  } finally {
    delete process.env["EMDASH_TOKEN"];
  }
}
function tailFor(opts: StubOpts): string {
  if (opts.tailMode === "fail") return "worker started, no cron yet";
  return "{\"event\":\"scheduled\",\"cron\":\"* * * * *\"}";
}
test("complete recording passes", async () => {
  const root: string = writeProject();
  const base = "https://first-boot.invalid";
  const stub = makeStub(base, {});
  const result = await withToken(() => verifyFirstBoot({ siteUrl: base, projectRoot: root, tailText: tailFor({}), fetchImpl: stub.fetchImpl, spawnImpl: stub.spawnImpl, clientEnvPath: join(root, "client.env"), openSession: stubSession }));
  expect(result.ok).toBe(true);
  expect(result.findings).toEqual([]);
}, 30000);
test("admin proof fails closed without client env", async () => {
  const root: string = writeProject();
  const base = "https://first-boot.invalid";
  const stub = makeStub(base, {});
  const result = await withToken(() => verifyFirstBoot({ siteUrl: base, projectRoot: root, tailText: tailFor({}), fetchImpl: stub.fetchImpl, spawnImpl: stub.spawnImpl }));
  expect(result.ok).toBe(false);
  expect(result.findings.some((f) => f.code === "FIRST_BOOT_SIGNED_IN_LEAK")).toBe(true);
}, 30000);
test("collection drift on missing entry", async () => {
  const root: string = writeProject();
  const base = "https://first-boot.invalid";
  const stub = makeStub(base, { entryMode: "fail" });
  const result = await withToken(() => verifyFirstBoot({ siteUrl: base, projectRoot: root, tailText: tailFor({}), fetchImpl: stub.fetchImpl, spawnImpl: stub.spawnImpl }));
  expect(result.ok).toBe(false);
  expect(result.findings.some((f) => f.code === "FIRST_BOOT_COLLECTION_DRIFT" && f.check === "1")).toBe(true);
}, 30000);
test("collection drift on bad receipt", async () => {
  const root: string = writeProject();
  writeFileSync(join(root, ".emdash", "import-receipt.json"), JSON.stringify({ state: "complete", verification: "failed", receiptDigestValid: false, receipt: { verification: "failed" } }));
  const base = "https://first-boot.invalid";
  const stub = makeStub(base, {});
  const result = await withToken(() => verifyFirstBoot({ siteUrl: base, projectRoot: root, tailText: tailFor({}), fetchImpl: stub.fetchImpl, spawnImpl: stub.spawnImpl }));
  expect(result.ok).toBe(false);
  expect(result.findings.some((f) => f.code === "FIRST_BOOT_COLLECTION_DRIFT")).toBe(true);
}, 30000);
test("crawl failure maps to collection drift check 2", async () => {
  const root: string = writeProject();
  const base = "https://first-boot.invalid";
  const stub = makeStub(base, { crawlExit: 1 });
  const result = await withToken(() => verifyFirstBoot({ siteUrl: base, projectRoot: root, tailText: tailFor({}), fetchImpl: stub.fetchImpl, spawnImpl: stub.spawnImpl }));
  expect(result.ok).toBe(false);
  expect(result.findings.some((f) => f.code === "FIRST_BOOT_COLLECTION_DRIFT" && f.check === "2")).toBe(true);
}, 30000);
test("lens widget present fails", async () => {
  const root: string = writeProject();
  const base = "https://first-boot.invalid";
  const stub = makeStub(base, { lensMode: "fail" });
  const result = await withToken(() => verifyFirstBoot({ siteUrl: base, projectRoot: root, tailText: tailFor({}), fetchImpl: stub.fetchImpl, spawnImpl: stub.spawnImpl }));
  expect(result.ok).toBe(false);
  expect(result.findings.some((f) => f.code === "FIRST_BOOT_LENS_WIDGET")).toBe(true);
}, 30000);
test("site url set fails", async () => {
  const root: string = writeProject();
  const base = "https://first-boot.invalid";
  const stub = makeStub(base, { siteUrlSet: true });
  const result = await withToken(() => verifyFirstBoot({ siteUrl: base, projectRoot: root, tailText: tailFor({}), fetchImpl: stub.fetchImpl, spawnImpl: stub.spawnImpl }));
  expect(result.ok).toBe(false);
  expect(result.findings.some((f) => f.code === "FIRST_BOOT_SITE_URL_SET")).toBe(true);
}, 30000);
test("draft visible fails", async () => {
  const root: string = writeProject();
  const base = "https://first-boot.invalid";
  const stub = makeStub(base, { draftLeak: true });
  const result = await withToken(() => verifyFirstBoot({ siteUrl: base, projectRoot: root, tailText: tailFor({}), fetchImpl: stub.fetchImpl, spawnImpl: stub.spawnImpl }));
  expect(result.ok).toBe(false);
  expect(result.findings.some((f) => f.code === "FIRST_BOOT_DRAFT_VISIBLE")).toBe(true);
}, 30000);
test("publish slow on put conflict", async () => {
  const root: string = writeProject();
  const base = "https://first-boot.invalid";
  const stub = makeStub(base, { publishMode: "fail-put" });
  const result = await withToken(() => verifyFirstBoot({ siteUrl: base, projectRoot: root, tailText: tailFor({}), fetchImpl: stub.fetchImpl, spawnImpl: stub.spawnImpl }));
  expect(result.ok).toBe(false);
  expect(result.findings.some((f) => f.code === "FIRST_BOOT_PUBLISH_SLOW")).toBe(true);
}, 30000);
test("sitemap stale fails", async () => {
  const root: string = writeProject();
  const base = "https://first-boot.invalid";
  const stub = makeStub(base, { sitemapMode: "fail" });
  const result = await withToken(() => verifyFirstBoot({ siteUrl: base, projectRoot: root, tailText: tailFor({}), fetchImpl: stub.fetchImpl, spawnImpl: stub.spawnImpl }));
  expect(result.ok).toBe(false);
  expect(result.findings.some((f) => f.code === "SITEMAP_STALE")).toBe(true);
}, 30000);
test("field fixtures round-trip and cleanup deletes temp", async () => {
  const root: string = writeProject();
  const base = "https://first-boot.invalid";
  const stub = makeStub(base, {});
  const result = await withToken(() => verifyFirstBoot({ siteUrl: base, projectRoot: root, tailText: tailFor({}), fetchImpl: stub.fetchImpl, spawnImpl: stub.spawnImpl, clientEnvPath: join(root, "client.env"), openSession: stubSession }));
  expect(result.ok).toBe(true);
  let fieldsId = "";
  for (const t of Object.values(stub.state.temps)) {
    if (t.slug.startsWith("first-boot-fields-")) {
      fieldsId = t.id;
      expect(typeof t.data["title"]).toBe("string");
      expect(typeof t.data["eyebrow"]).toBe("string");
      expect(typeof t.data["heading"]).toBe("string");
      expect(typeof t.data["subheadline"]).toBe("string");
      expect("featured" in t.data).toBe(false);
      expect("archived" in t.data).toBe(false);
      expect("eventDate" in t.data).toBe(false);
    }
  }
  expect(fieldsId !== "").toBe(true);
  expect(stub.state.deletes.includes("pages/" + fieldsId)).toBe(true);
}, 30000);
test("field create transport failure becomes a finding, not a throw", async () => {
  const root: string = writeProject();
  const base = "https://first-boot.invalid";
  const stub = makeStub(base, {});
  const inner = stub.fetchImpl;
  const flaky = (async (input: unknown, init?: unknown): Promise<Response> => {
    const urlStr: string = String(typeof input === "string" ? input : (input as { url: string }).url);
    const method: string = String((init as { method?: string } | undefined)?.method ?? "GET");
    if (urlStr.endsWith("/_emdash/api/content/pages") && method === "POST") throw new TypeError("Unable to connect");
    return (inner as (i: unknown, x?: unknown) => Promise<Response>)(input, init);
  }) as unknown as typeof globalThis.fetch;
  const result = await withToken(() => verifyFirstBoot({ siteUrl: base, projectRoot: root, tailText: tailFor({}), fetchImpl: flaky, spawnImpl: stub.spawnImpl }));
  expect(result.ok).toBe(false);
  expect(result.findings.some((f) => f.code === "FIRST_BOOT_FIELD_ROUNDTRIP")).toBe(true);
}, 30000);
test("field roundtrip fails on boolean type and still deletes", async () => {
  const root: string = writeProject();
  const base = "https://first-boot.invalid";
  const stub = makeStub(base, { fieldMode: "fail-bool" });
  const result = await withToken(() => verifyFirstBoot({ siteUrl: base, projectRoot: root, tailText: tailFor({}), fetchImpl: stub.fetchImpl, spawnImpl: stub.spawnImpl }));
  expect(result.ok).toBe(false);
  expect(result.findings.some((f) => f.code === "FIRST_BOOT_FIELD_ROUNDTRIP")).toBe(true);
  let fieldsId = "";
  for (const t of Object.values(stub.state.temps)) {
    if (t.slug.startsWith("first-boot-fields-")) fieldsId = t.id;
  }
  expect(fieldsId !== "").toBe(true);
  expect(stub.state.deletes.includes("pages/" + fieldsId)).toBe(true);
}, 30000);
test("field roundtrip fails on served content", async () => {
  const root: string = writeProject();
  const base = "https://first-boot.invalid";
  const stub = makeStub(base, { fieldMode: "fail-served" });
  const result = await withToken(() => verifyFirstBoot({ siteUrl: base, projectRoot: root, tailText: tailFor({}), fetchImpl: stub.fetchImpl, spawnImpl: stub.spawnImpl }));
  expect(result.ok).toBe(false);
  expect(result.findings.some((f) => f.code === "FIRST_BOOT_FIELD_ROUNDTRIP")).toBe(true);
}, 30000);
test("cron missing fails", async () => {
  const root: string = writeProject();
  const base = "https://first-boot.invalid";
  const stub = makeStub(base, { tailMode: "fail" });
  const result = await withToken(() => verifyFirstBoot({ siteUrl: base, projectRoot: root, tailText: tailFor({ tailMode: "fail" }), fetchImpl: stub.fetchImpl, spawnImpl: stub.spawnImpl }));
  expect(result.ok).toBe(false);
  expect(result.findings.some((f) => f.code === "FIRST_BOOT_CRON_MISSING")).toBe(true);
}, 30000);
test("signed-in leak on bad passkey via real openAdminSession", async () => {
  const root: string = writeProject();
  const base = "https://first-boot.invalid";
  const stub = makeStub(base, {});
  const badEnv: string = join(root, "bad.env");
  writeFileSync(badEnv, "EMDASH_ADMIN_PASSKEY=not-json\n");
  const result = await withToken(() => verifyFirstBoot({ siteUrl: base, projectRoot: root, tailText: tailFor({}), fetchImpl: stub.fetchImpl, spawnImpl: stub.spawnImpl, clientEnvPath: badEnv }));
  expect(result.ok).toBe(false);
  expect(result.findings.some((f) => f.code === "FIRST_BOOT_SIGNED_IN_LEAK")).toBe(true);
}, 30000);
test("cache headers pass via local server", async () => {
  const root: string = writeProject();
  const port: number = await freePort();
  let count = 0;
  const server = Bun.serve({
    port,
    fetch(req: Request): Response {
      const url = new URL(req.url);
      if (url.pathname === "/") {
        count += 1;
        const cf: string = count === 1 ? "MISS" : "HIT";
        return new Response(HOME_BODY, { status: 200, headers: { "Content-Type": "text/html", "cache-control": "no-cache", "cf-cache-status": cf } });
      }
      if (url.pathname === "/_emdash/api/media/file/key1") {
        return new Response("bin", { status: 200, headers: { "Content-Type": "image/png", "cache-control": "public, max-age=3600" } });
      }
      return new Response("nf", { status: 404 });
    },
  });
  try {
    const base: string = "http://127.0.0.1:" + String(server.port);
    const stub = makeStub(base, {});
    let homeDelegated = 0;
    const wrap: typeof fetch = (async (url: unknown, init?: RequestInit): Promise<Response> => {
      const u: string = String(url);
      if (u === base + "/" && (init?.method ?? "GET") === "GET") {
        homeDelegated += 1;
        if (homeDelegated <= 2) return await fetch(u, init);
      }
      if (u === base + "/_emdash/api/media/file/key1") return await fetch(u, init);
      return await stub.fetchImpl(url as never, init);
    }) as unknown as typeof fetch;
    const result = await withToken(() => verifyFirstBoot({ siteUrl: base, projectRoot: root, tailText: tailFor({}), fetchImpl: wrap, spawnImpl: stub.spawnImpl }));
    expect(result.findings.filter((f) => f.code === "FIRST_BOOT_CACHE_HEADERS")).toEqual([]);
    expect(result.findings.filter((f) => f.code === "FIRST_BOOT_IMAGE_HEADERS")).toEqual([]);
  } finally {
    server.stop();
  }
}, 30000);
test("cache headers fail via local server", async () => {
  const root: string = writeProject();
  const port: number = await freePort();
  const server = Bun.serve({
    port,
    fetch(req: Request): Response {
      const url = new URL(req.url);
      if (url.pathname === "/") {
        return new Response(HOME_BODY, { status: 200, headers: { "Content-Type": "text/html", "cache-control": "max-age=3600", "cf-cache-status": "MISS", "Cache-Tag": "emdash:page" } });
      }
      if (url.pathname === "/_emdash/api/media/file/key1") {
        return new Response("bin", { status: 200, headers: { "Content-Type": "image/png", "cache-control": "public, max-age=3600" } });
      }
      return new Response("nf", { status: 404 });
    },
  });
  try {
    const base: string = "http://127.0.0.1:" + String(server.port);
    const stub = makeStub(base, {});
    let homeDelegated = 0;
    const wrap: typeof fetch = (async (url: unknown, init?: RequestInit): Promise<Response> => {
      const u: string = String(url);
      if (u === base + "/" && (init?.method ?? "GET") === "GET") {
        homeDelegated += 1;
        if (homeDelegated <= 2) return await fetch(u, init);
      }
      if (u === base + "/_emdash/api/media/file/key1") return await fetch(u, init);
      return await stub.fetchImpl(url as never, init);
    }) as unknown as typeof fetch;
    const result = await withToken(() => verifyFirstBoot({ siteUrl: base, projectRoot: root, tailText: tailFor({}), fetchImpl: wrap, spawnImpl: stub.spawnImpl }));
    expect(result.ok).toBe(false);
    expect(result.findings.some((f) => f.code === "FIRST_BOOT_CACHE_HEADERS")).toBe(true);
  } finally {
    server.stop();
  }
}, 30000);
test("media headers fail via local server", async () => {
  const root: string = writeProject();
  const port: number = await freePort();
  let count = 0;
  const server = Bun.serve({
    port,
    fetch(req: Request): Response {
      const url = new URL(req.url);
      if (url.pathname === "/") {
        count += 1;
        const cf: string = count === 1 ? "MISS" : "HIT";
        return new Response(HOME_BODY, { status: 200, headers: { "Content-Type": "text/html", "cache-control": "no-cache", "cf-cache-status": cf } });
      }
      if (url.pathname === "/_emdash/api/media/file/key1") {
        return new Response("bin", { status: 200, headers: { "Content-Type": "image/png", "cache-control": "public, max-age=60, stale-while-revalidate=30" } });
      }
      return new Response("nf", { status: 404 });
    },
  });
  try {
    const base: string = "http://127.0.0.1:" + String(server.port);
    const stub = makeStub(base, {});
    let homeDelegated = 0;
    const wrap: typeof fetch = (async (url: unknown, init?: RequestInit): Promise<Response> => {
      const u: string = String(url);
      if (u === base + "/" && (init?.method ?? "GET") === "GET") {
        homeDelegated += 1;
        if (homeDelegated <= 2) return await fetch(u, init);
      }
      if (u === base + "/_emdash/api/media/file/key1") return await fetch(u, init);
      return await stub.fetchImpl(url as never, init);
    }) as unknown as typeof fetch;
    const result = await withToken(() => verifyFirstBoot({ siteUrl: base, projectRoot: root, tailText: tailFor({}), fetchImpl: wrap, spawnImpl: stub.spawnImpl }));
    expect(result.ok).toBe(false);
    expect(result.findings.some((f) => f.code === "FIRST_BOOT_IMAGE_HEADERS")).toBe(true);
  } finally {
    server.stop();
  }
}, 30000);

test("cache purge publishes home before MISS then HIT", async () => {
  const root: string = writeProject();
  const base = "https://first-boot.invalid";
  const stub = makeStub(base, {});
  const result = await withToken(() => verifyFirstBoot({ siteUrl: base, projectRoot: root, tailText: tailFor({}), fetchImpl: stub.fetchImpl, spawnImpl: stub.spawnImpl, clientEnvPath: join(root, "client.env"), openSession: stubSession }));
  expect(result.ok).toBe(true);
  expect(stub.state.publishes.includes("pages/home-id-1")).toBe(true);
  const firstPub: number = stub.state.callOrder.findIndex((c) => c === "publish:pages/home-id-1");
  const firstHome: number = stub.state.callOrder.findIndex((c) => c === "home");
  expect(firstPub >= 0 && firstHome >= 0 && firstPub < firstHome).toBe(true);
}, 30000);
test("cache purge stops without publishing when the home entry has a pending draft", async () => {
  const root: string = writeProject();
  const base = "https://first-boot.invalid";
  const stub = makeStub(base, { pendingDraft: true });
  const result = await withToken(() => verifyFirstBoot({ siteUrl: base, projectRoot: root, tailText: tailFor({}), fetchImpl: stub.fetchImpl, spawnImpl: stub.spawnImpl, clientEnvPath: join(root, "client.env"), openSession: stubSession }));
  expect(result.ok).toBe(false);
  expect(result.findings.some((f) => f.code === "FIRST_BOOT_PUBLISH_SLOW" && f.detail.includes("pending draft"))).toBe(true);
  // Check 4 publishes its own edit later; the cache purge publish would come before the first home read.
  const firstPub: number = stub.state.callOrder.findIndex((c) => c === "publish:pages/home-id-1");
  const firstHome: number = stub.state.callOrder.findIndex((c) => c === "home");
  expect(firstPub < 0 || firstHome < firstPub).toBe(true);
}, 30000);
test("cache purge with no home entry fails without HOME mutation", async () => {
  const root: string = writeProject();
  writeFileSync(join(root, "page-entry-map.json"), JSON.stringify([]));
  const base = "https://first-boot.invalid";
  const stub = makeStub(base, {});
  const result = await withToken(() => verifyFirstBoot({ siteUrl: base, projectRoot: root, tailText: tailFor({}), fetchImpl: stub.fetchImpl, spawnImpl: stub.spawnImpl }));
  expect(result.ok).toBe(false);
  expect(result.findings.some((f) => f.code === "FIRST_BOOT_PUBLISH_SLOW")).toBe(true);
  expect(stub.state.publishes.includes("pages/home-id-1")).toBe(false);
}, 30000);
test("media upload passes without listing", async () => {
  const root: string = writeProject();
  const base = "https://first-boot.invalid";
  const stub = makeStub(base, {});
  const result = await withToken(() => verifyFirstBoot({ siteUrl: base, projectRoot: root, tailText: tailFor({}), fetchImpl: stub.fetchImpl, spawnImpl: stub.spawnImpl, clientEnvPath: join(root, "client.env"), openSession: stubSession }));
  expect(result.ok).toBe(true);
  expect(stub.state.mediaListCalls).toBe(0);
  expect(stub.state.mediaUploadCalls).toBe(1);
  expect(stub.state.mediaFileCalls).toBe(1);
  expect(stub.state.mediaDeletes.includes("media-1")).toBe(true);
}, 30000);
test("media bad headers fails", async () => {
  const root: string = writeProject();
  const base = "https://first-boot.invalid";
  const stub = makeStub(base, { mediaMode: "bad-headers" });
  const result = await withToken(() => verifyFirstBoot({ siteUrl: base, projectRoot: root, tailText: tailFor({}), fetchImpl: stub.fetchImpl, spawnImpl: stub.spawnImpl }));
  expect(result.ok).toBe(false);
  expect(result.findings.some((f) => f.code === "FIRST_BOOT_IMAGE_HEADERS")).toBe(true);
  expect(stub.state.mediaUploadCalls).toBe(1);
  expect(stub.state.mediaDeletes.includes("media-1")).toBe(true);
}, 30000);
test("media upload failure fails", async () => {
  const root: string = writeProject();
  const base = "https://first-boot.invalid";
  const stub = makeStub(base, { mediaMode: "fail-upload" });
  const result = await withToken(() => verifyFirstBoot({ siteUrl: base, projectRoot: root, tailText: tailFor({}), fetchImpl: stub.fetchImpl, spawnImpl: stub.spawnImpl }));
  expect(result.ok).toBe(false);
  expect(result.findings.some((f) => f.code === "FIRST_BOOT_IMAGE_HEADERS")).toBe(true);
}, 30000);
test("cache stale HIT then MISS passes", async () => {
  const root: string = writeProject();
  const base = "https://first-boot.invalid";
  const stub = makeStub(base, { cacheMode: "stale-then-miss" });
  const result = await withToken(() => verifyFirstBoot({ siteUrl: base, projectRoot: root, tailText: tailFor({}), fetchImpl: stub.fetchImpl, spawnImpl: stub.spawnImpl, clientEnvPath: join(root, "client.env"), openSession: stubSession }));
  expect(result.ok).toBe(true);
  expect(stub.state.homeCalls >= 4).toBe(true);
}, 30000);
test("cache permanent HIT fails", async () => {
  const root: string = writeProject();
  const base = "https://first-boot.invalid";
  const stub = makeStub(base, { cacheMode: "stale-always" });
  const result = await withToken(() => verifyFirstBoot({ siteUrl: base, projectRoot: root, tailText: tailFor({}), fetchImpl: stub.fetchImpl, spawnImpl: stub.spawnImpl }));
  expect(result.ok).toBe(false);
  expect(result.findings.some((f) => f.code === "FIRST_BOOT_CACHE_HEADERS")).toBe(true);
}, 60000);
test("sitemap unchanged-200 fails", async () => {
  const root: string = writeProject();
  const base = "https://first-boot.invalid";
  const stub = makeStub(base, { sitemapMode: "stale" });
  const result = await withToken(() => verifyFirstBoot({ siteUrl: base, projectRoot: root, tailText: tailFor({}), fetchImpl: stub.fetchImpl, spawnImpl: stub.spawnImpl }));
  expect(result.ok).toBe(false);
  expect(result.findings.some((f) => f.code === "SITEMAP_STALE")).toBe(true);
}, 30000);
test("sitemap presence then absence passes", async () => {
  const root: string = writeProject();
  const base = "https://first-boot.invalid";
  const stub = makeStub(base, {});
  const result = await withToken(() => verifyFirstBoot({ siteUrl: base, projectRoot: root, tailText: tailFor({}), fetchImpl: stub.fetchImpl, spawnImpl: stub.spawnImpl, clientEnvPath: join(root, "client.env"), openSession: stubSession }));
  expect(result.ok).toBe(true);
  expect(stub.state.sitemapCalls >= 3).toBe(true);
  let draftId = "";
  for (const t of Object.values(stub.state.temps)) {
    if (t.slug.startsWith("first-boot-draft-")) draftId = t.id;
  }
  expect(draftId !== "").toBe(true);
  expect(stub.state.deletes.includes("pages/" + draftId)).toBe(true);
}, 30000);
test("draft publication fails when the same URL keeps a cached 404", async () => {
  const root: string = writeProject();
  const base = "https://first-boot.invalid";
  const stub = makeStub(base, { edgeCaches404: true });
  const result = await withToken(() => verifyFirstBoot({ siteUrl: base, projectRoot: root, tailText: tailFor({}), fetchImpl: stub.fetchImpl, spawnImpl: stub.spawnImpl, clientEnvPath: join(root, "client.env"), openSession: stubSession }));
  expect(result.findings.some((f) => f.code === "FIRST_BOOT_PUBLISH_SLOW" && f.detail.includes("temp not visible"))).toBe(true);
  expect(result.ok).toBe(false);
}, 60000);
test("sitemap read right after delete may be stale and still passes within the window", async () => {
  const root: string = writeProject();
  const base = "https://first-boot.invalid";
  const stub = makeStub(base, { staleSitemapReadsAfterDelete: 1 });
  const result = await withToken(() => verifyFirstBoot({ siteUrl: base, projectRoot: root, tailText: tailFor({}), fetchImpl: stub.fetchImpl, spawnImpl: stub.spawnImpl, clientEnvPath: join(root, "client.env"), openSession: stubSession }));
  expect(result.findings.filter((f) => f.detail.includes("deleted slug"))).toEqual([]);
  expect(result.ok).toBe(true);
}, 60000);
test("sitemap that keeps listing a deleted slug fails", async () => {
  const root: string = writeProject();
  const base = "https://first-boot.invalid";
  const stub = makeStub(base, { staleSitemapReadsAfterDelete: 1000 });
  const result = await withToken(() => verifyFirstBoot({ siteUrl: base, projectRoot: root, tailText: tailFor({}), fetchImpl: stub.fetchImpl, spawnImpl: stub.spawnImpl, clientEnvPath: join(root, "client.env"), openSession: stubSession }));
  expect(result.ok).toBe(false);
  expect(result.findings.some((f) => f.code === "SITEMAP_STALE" && f.detail.includes("deleted slug"))).toBe(true);
}, 60000);
/** Minimal site for runAcceptance: home edits plus a temp page, and an edge that keeps an anonymous 404 per exact URL. Media upload fails so the run ends right after the draft steps. */
function makeAcceptanceFetch(base: string): typeof fetch {
  let homeData: Record<string, unknown> = { blocks: [{ _key: "b1", _type: "body_prose", heading: "Intro heading" }] };
  let rev = 1;
  const temps: Record<string, { slug: string; data: Record<string, unknown>; published: boolean; deleted: boolean }> = {};
  const cached404: string[] = [];
  const json = (obj: unknown, status: number): Response => jsonRes(obj, status);
  const page = (data: Record<string, unknown>): Response => new Response("<html><body>" + JSON.stringify(data) + "</body></html>", { status: 200, headers: { "cf-cache-status": "HIT" } });
  return (async (url: unknown, init?: RequestInit): Promise<Response> => {
    const u: string = String(url);
    const method: string = (init?.method ?? "GET").toUpperCase();
    const body: Record<string, unknown> = typeof init?.body === "string" ? (JSON.parse(init.body) as Record<string, unknown>) : {};
    const apiRev = (): string => "rev-" + String(++rev);
    if (method === "GET" && u === base + "/") return page(homeData);
    if (method === "GET" && u === base + "/_emdash/api/content/pages?limit=100") return json({ success: true, data: { items: [{ id: "home-id", slug: "home" }] } }, 200);
    if (method === "GET" && u === base + "/_emdash/api/content/pages/home-id") return json({ success: true, data: { item: { id: "home-id", data: homeData }, _rev: "rev-" + String(rev) } }, 200);
    if (method === "PUT" && u === base + "/_emdash/api/content/pages/home-id") {
      homeData = body["data"] as Record<string, unknown>;
      return json({ success: true, data: { item: { id: "home-id" }, _rev: apiRev() } }, 200);
    }
    if (method === "POST" && u === base + "/_emdash/api/content/pages") {
      const id = "temp-" + String(Object.keys(temps).length + 1);
      temps[id] = { slug: body["slug"] as string, data: body["data"] as Record<string, unknown>, published: false, deleted: false };
      return json({ success: true, data: { item: { id }, _rev: apiRev() } }, 201);
    }
    const publish = /\/_emdash\/api\/content\/pages\/([^/]+)\/publish$/.exec(u);
    if (method === "POST" && publish !== null) {
      const temp = temps[publish[1] as string];
      if (temp !== undefined) temp.published = true;
      return json({ success: true, data: { item: { updatedAt: "2026-10-01T00:00:00Z", liveRevisionId: "live-1" }, _rev: apiRev() } }, 200);
    }
    const del = /\/_emdash\/api\/content\/pages\/([^/]+)$/.exec(u);
    if (method === "DELETE" && del !== null) {
      const temp = temps[del[1] as string];
      if (temp !== undefined) temp.deleted = true;
      return json({ success: true, data: {} }, 200);
    }
    if (method === "POST" && u === base + "/_emdash/api/media") return new Response("media down", { status: 500 });
    if (method === "GET" && !u.startsWith(base + "/_emdash/")) {
      if (cached404.includes(u)) return new Response("nf", { status: 404, headers: { "cf-cache-status": "HIT" } });
      const slug: string = u.slice((base + "/").length).split("?")[0] as string;
      const temp = Object.values(temps).find((t) => t.slug === slug);
      if (temp !== undefined && temp.published && !temp.deleted) return page(temp.data);
      cached404.push(u);
      return new Response("nf", { status: 404 });
    }
    return new Response("unexpected " + method + " " + u, { status: 501 });
  }) as unknown as typeof fetch;
}
test("acceptance draft publication fails when the same URL keeps a cached 404", async () => {
  const base = "https://acceptance.invalid";
  const realFetch: typeof fetch = globalThis.fetch;
  globalThis.fetch = makeAcceptanceFetch(base);
  try {
    await expect(withToken(() => runAcceptance({ siteUrl: base, evidenceDir: mkdtempSync(join(os.tmpdir(), "acceptance-")) }))).rejects.toThrow("draft-publish: draft not served");
  } finally {
    globalThis.fetch = realFetch;
  }
}, 60000);
test("revert conflict fails", async () => {
  const root: string = writeProject();
  const base = "https://first-boot.invalid";
  const stub = makeStub(base, { publishMode: "revert-conflict" });
  const result = await withToken(() => verifyFirstBoot({ siteUrl: base, projectRoot: root, tailText: tailFor({}), fetchImpl: stub.fetchImpl, spawnImpl: stub.spawnImpl }));
  expect(result.ok).toBe(false);
  expect(result.findings.some((f) => f.code === "FIRST_BOOT_PUBLISH_SLOW" && f.detail.includes("revert not applied"))).toBe(true);
}, 30000);

test("findings never echo the env token when the crawl output contains it", async () => {
  const root: string = writeProject();
  const base = "https://first-boot.invalid";
  const stub = makeStub(base, {});
  const probeToken: string = "fb-leak-probe-9c31";
  process.env["EMDASH_TOKEN"] = probeToken;
  try {
    const echoSpawn = (_argv: string[]): { exitCode: number; out: string } => ({ exitCode: 1, out: "refused: " + probeToken });
    const result = await verifyFirstBoot({ siteUrl: base, projectRoot: root, tailText: tailFor({}), fetchImpl: stub.fetchImpl, spawnImpl: echoSpawn });
    expect(result.ok).toBe(false);
    for (const f of result.findings) {
      expect(f.detail.includes(probeToken)).toBe(false);
    }
  } finally {
    delete process.env["EMDASH_TOKEN"];
  }
}, 30000);
test("findings never echo the token read from the client env file", async () => {
  const root: string = writeProject();
  writeFileSync(join(root, "client.env"), "EMDASH_TOKEN=fb-file-probe-77de\n");
  const base = "https://first-boot.invalid";
  const stub = makeStub(base, {});
  const echoSpawn = (_argv: string[]): { exitCode: number; out: string } => ({ exitCode: 1, out: "refused: fb-file-probe-77de" });
  const result = await verifyFirstBoot({ siteUrl: base, projectRoot: root, tailText: tailFor({}), fetchImpl: stub.fetchImpl, spawnImpl: echoSpawn, clientEnvPath: join(root, "client.env"), openSession: stubSession });
  expect(result.ok).toBe(false);
  for (const f of result.findings) {
    expect(f.detail.includes("fb-file-probe-77de")).toBe(false);
  }
}, 30000);
test("acceptance errors never echo the token from a failing response body", async () => {
  const base = "https://acceptance-leak.invalid";
  const probeToken: string = "acc-leak-probe-52ad";
  const leakFetch = (async (url: unknown, _init?: RequestInit): Promise<Response> => {
    const u: string = String(url);
    if (u === base + "/_emdash/api/content/pages?limit=100") {
      return new Response("server echoed " + probeToken, { status: 500 });
    }
    return new Response("not found " + u, { status: 404 });
  }) as unknown as typeof fetch;
  const realFetch: typeof fetch = globalThis.fetch;
  globalThis.fetch = leakFetch;
  process.env["EMDASH_TOKEN"] = probeToken;
  try {
    let thrown = "";
    try {
      await runAcceptance({ siteUrl: base, evidenceDir: mkdtempSync(join(os.tmpdir(), "acceptance-leak-")) });
    } catch (error: unknown) {
      thrown = error instanceof Error ? error.message : String(error);
    }
    expect(thrown.includes("ACCEPTANCE_FAILED")).toBe(true);
    expect(thrown.includes(probeToken)).toBe(false);
    expect(thrown.includes("<redacted>")).toBe(true);
  } finally {
    delete process.env["EMDASH_TOKEN"];
    globalThis.fetch = realFetch;
  }
}, 30000);
