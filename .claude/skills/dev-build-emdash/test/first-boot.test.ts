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
interface WriteProjectOptions {
  homeCollection?: string;
  homeUrlPattern?: string | null;
  textField?: boolean;
  homeEventDate?: boolean;
}
function writeProject(options: WriteProjectOptions = {}): string {
  const root: string = mkdtempSync(join(os.tmpdir(), "firstboot-"));
  mkdirSync(join(root, "src", "emdash"), { recursive: true });
  mkdirSync(join(root, ".emdash"), { recursive: true });
  const homeCollection: string = options.homeCollection ?? "pages";
  writeFileSync(join(root, "src", "emdash", "entry-ids.json"), JSON.stringify({ home: "home-id-1", site: "site-id-1" }));
  const homeFields: Array<Record<string, unknown>> = [{ slug: "title", label: "Title", type: "string", required: true }, { slug: "blocks", label: "Blocks", type: "blocks" }];
  if (options.homeEventDate === true) homeFields.push({ slug: "eventDate", label: "Event date", type: "date" });
  const homeRow: Record<string, unknown> = { slug: homeCollection, label: "Pages", labelSingular: "Page", supports: ["seo"], fields: homeFields };
  if (options.homeUrlPattern !== null) homeRow["urlPattern"] = options.homeUrlPattern ?? "/{slug}";
  const homeBlockFields: Array<Record<string, unknown>> = [{ slug: "heading", label: "Heading", type: "string" }];
  if (options.textField !== false) homeBlockFields.push({ slug: "body", label: "Body", type: "text" });
  const seed: Record<string, unknown> = {
    version: 1,
    collections: [homeRow, { slug: "site", label: "Site", routable: false, admin: { quickCreate: false }, fields: [{ slug: "site_name", label: "Site name", type: "string" }] }],
    blockTypes: [{ slug: "body_prose", label: "Body prose", currentVersion: 1, versions: [{ version: 1, fields: homeBlockFields }] }],
  };
  writeFileSync(join(root, ".emdash", "seed.json"), JSON.stringify(seed));
  writeFileSync(join(root, ".emdash", "import-receipt.json"), JSON.stringify({ state: "complete", verification: "verified", receiptDigestValid: true, receipt: { verification: "verified" } }));
  writeFileSync(join(root, "page-entry-map.json"), JSON.stringify([{ route: "/", data_file: "src/data/pages/home.json", collection: homeCollection, entry_id: "home-id-1", blocks: [] }]));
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
  createStatus?: number;
  createProbe?: string;
  homeEventDate?: boolean;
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
  collection: string;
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
  if (opts.homeEventDate === true) storedData["eventDate"] = "2026-05-01";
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
      return jsonRes({ success: true, data: { collections: { pages: {}, ofis: {}, site: {} } } }, 200);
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
      const pathPart: string = u.slice((base + "/").length).split("?")[0] as string;
      const segments: string[] = pathPart.split("/");
      const slug: string = segments[segments.length - 1] as string;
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
      state.callOrder.push("serve:" + u);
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
      if (ek.entryId === "home-id-1") state.published = true;
      const tmp: TempRec | undefined = state.temps[ek.entryId];
      if (tmp !== undefined) tmp.published = true;
      state.publishes.push(ek.key);
      state.callOrder.push("publish:" + ek.key);
      return jsonRes({ success: true, data: { item: { updatedAt: "2026-10-01T00:00:00Z", liveRevisionId: "live-1" }, _rev: nr } }, 200);
    }
    const createMatch = /^\/_emdash\/api\/content\/([^/?]+)$/.exec(u.slice(base.length));
    if (createMatch !== null && method === "POST" && typeof opts.createStatus === "number" && opts.createStatus !== 201) {
      return new Response("create failed probe" + (typeof opts.createProbe === "string" ? " " + opts.createProbe : ""), { status: opts.createStatus ?? 500 });
    }
    if (createMatch !== null && method === "POST") {
      const collection: string = decodeURIComponent(createMatch[1] as string);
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
      if (collection === "pages") {
        if ("featured" in pdata || "archived" in pdata) return jsonRes({ success: false, error: { code: "SCHEMA_UNKNOWN_FIELD" } }, 400);
        for (const k of ["title", "eyebrow", "heading", "subheadline"]) {
          if (typeof pdata[k] !== "string" || (pdata[k] as string) === "") return jsonRes({ success: false, error: { code: "SCHEMA_REQUIRED" } }, 400);
        }
      }
      state.tempCounter += 1;
      const newId: string = "temp-" + String(state.tempCounter);
      const nr: string = nextRev();
      state.temps[newId] = { id: newId, slug, data: pdata, seo: pseo, published: false, deleted: false, collection };
      state.revs[collection + "/" + newId] = nr;
      return jsonRes({ success: true, data: { item: { id: newId }, _rev: nr } }, 201);
    }
    if (u.startsWith(base + "/_emdash/api/content/") && method === "DELETE") {
      const ek = parseEntryKey(u, "");
      if (ek !== null) {
        state.deletes.push(ek.key);
        state.callOrder.push("delete:" + ek.key);
        const tmp: TempRec | undefined = state.temps[ek.entryId];
        if (tmp !== undefined) {
          state.staleSitemap = { xml: currentSitemapXml(), reads: opts.staleSitemapReadsAfterDelete ?? 0 };
          tmp.deleted = true;
        }
      }
      return jsonRes({ success: true, data: {} }, 200);
    }
    if (u.startsWith(base + "/_emdash/api/content/") && method === "GET") {
      if (opts.entryMode === "fail" && u.includes("home-id-1")) return new Response("nf", { status: 404 });
      if (u.includes("home-id-1")) {
        const homeKey = parseEntryKey(u, "");
        const key: string = homeKey !== null ? homeKey.key : "pages/home-id-1";
        if (state.revs[key] === undefined) state.revs[key] = "rev-1";
        const cur: string = state.revs[key] as string;
        return jsonRes({ success: true, data: { item: { id: "home-id-1", data: storedData, seo: { noIndex: state.homeNoIndex } }, _rev: cur } }, 200);
      }
      if (u.includes("site-id-1")) {
        const cur: string = state.revs["site/site-id-1"] ?? "rev-1";
        return jsonRes({ success: true, data: { item: { id: "site-id-1", data: { blocks: [] } }, _rev: cur } }, 200);
      }
      for (const t of Object.values(state.temps)) {
        if (u.includes(t.id)) {
          if (t.deleted) return new Response("nf", { status: 404 });
          const cur: string = state.revs[t.collection + "/" + t.id] ?? "rev-1";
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
      if (ek.entryId === "home-id-1") {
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
function firstBootClientArgs(root: string): { clientEnvPath: string; openSession: OpenSessionFn } {
  return { clientEnvPath: join(root, "client.env"), openSession: stubSession };
}
test("check 5 writes all six values into the first text field of a custom home collection", async () => {
  const root: string = writeProject({ homeCollection: "ofis", homeUrlPattern: "/ofis/{slug}" });
  const base = "https://first-boot.invalid";
  const stub = makeStub(base, {});
  const result = await withToken(() => verifyFirstBoot({ siteUrl: base, projectRoot: root, tailText: tailFor({}), fetchImpl: stub.fetchImpl, spawnImpl: stub.spawnImpl, ...firstBootClientArgs(root) }));
  expect(result.ok).toBe(true);
  let fieldsTemp: TempRec | null = null;
  for (const t of Object.values(stub.state.temps)) {
    if (t.slug.startsWith("first-boot-fields-")) fieldsTemp = t;
  }
  expect(fieldsTemp).not.toBeNull();
  const temp: TempRec = fieldsTemp as TempRec;
  expect(temp.collection).toBe("ofis");
  const blocks: unknown = temp.data["blocks"];
  expect(Array.isArray(blocks)).toBe(true);
  const first: unknown = (blocks as unknown[])[0];
  expect(typeof first === "object" && first !== null).toBe(true);
  const body: unknown = (first as Record<string, unknown>)["body"];
  expect(typeof body).toBe("string");
  const combined: string = body as string;
  for (const need of ["\u010d\u0107\u017e", "Field line one", "Field line two", "Col1", "Nested 1a", "/about"]) {
    expect(combined.includes(need)).toBe(true);
  }
  const lines: string[] = combined.split("\n");
  expect(lines.some((l) => l.includes("Field line one"))).toBe(true);
  expect(lines.some((l) => l.includes("Field line two"))).toBe(true);
  expect(combined.includes("[about](/about)") || combined.includes("/about")).toBe(true);
  expect(stub.state.callOrder).toContain("serve:" + base + "/ofis/" + temp.slug);
  expect(stub.state.deletes.includes("ofis/" + temp.id)).toBe(true);
}, 30000);
test("check 5 carries a schema-declared eventDate through the verbatim clone", async () => {
  const root: string = writeProject({ homeEventDate: true });
  const base = "https://first-boot.invalid";
  const stub = makeStub(base, { homeEventDate: true });
  const result = await withToken(() => verifyFirstBoot({ siteUrl: base, projectRoot: root, tailText: tailFor({}), fetchImpl: stub.fetchImpl, spawnImpl: stub.spawnImpl, ...firstBootClientArgs(root) }));
  expect(result.ok).toBe(true);
  let fieldsTemp: TempRec | null = null;
  for (const t of Object.values(stub.state.temps)) {
    if (t.slug.startsWith("first-boot-fields-")) fieldsTemp = t;
  }
  expect(fieldsTemp).not.toBeNull();
  expect((fieldsTemp as TempRec).data["eventDate"]).toBe("2026-05-01");
}, 30000);
test("check 5 fails naming the missing text field when no home block has one", async () => {
  const root: string = writeProject({ textField: false });
  const base = "https://first-boot.invalid";
  const stub = makeStub(base, {});
  const result = await withToken(() => verifyFirstBoot({ siteUrl: base, projectRoot: root, tailText: tailFor({}), fetchImpl: stub.fetchImpl, spawnImpl: stub.spawnImpl }));
  expect(result.ok).toBe(false);
  const finding = result.findings.find((f) => f.code === "FIRST_BOOT_FIELD_ROUNDTRIP" && f.check === "5");
  expect(finding !== undefined).toBe(true);
  expect((finding as { detail: string }).detail.toLowerCase().includes("text")).toBe(true);
  expect(Object.values(stub.state.temps).filter((t) => t.slug.startsWith("first-boot-fields-")).length).toBe(0);
}, 30000);
test("check 5 fails naming the missing urlPattern when the home collection lacks one", async () => {
  const root: string = writeProject({ homeUrlPattern: null });
  const base = "https://first-boot.invalid";
  const stub = makeStub(base, {});
  const result = await withToken(() => verifyFirstBoot({ siteUrl: base, projectRoot: root, tailText: tailFor({}), fetchImpl: stub.fetchImpl, spawnImpl: stub.spawnImpl }));
  expect(result.ok).toBe(false);
  const finding = result.findings.find((f) => f.code === "FIRST_BOOT_FIELD_ROUNDTRIP" && f.check === "5");
  expect(finding !== undefined).toBe(true);
  expect((finding as { detail: string }).detail.includes("urlPattern")).toBe(true);
  expect(Object.values(stub.state.temps).filter((t) => t.slug.startsWith("first-boot-fields-")).length).toBe(0);
}, 30000);
test("check 5 reports the redacted response body when the fixture create is not 201", async () => {
  const root: string = writeProject();
  const base = "https://first-boot.invalid";
  const probeToken: string = "fb5-probe-88ce";
  process.env["EMDASH_TOKEN"] = probeToken;
  try {
    const longBody: string = "x".repeat(600);
    const stub = makeStub(base, { createStatus: 500, createProbe: probeToken + " " + longBody });
    const result = await verifyFirstBoot({ siteUrl: base, projectRoot: root, tailText: tailFor({}), fetchImpl: stub.fetchImpl, spawnImpl: stub.spawnImpl });
    expect(result.ok).toBe(false);
    const finding = result.findings.find((f) => f.code === "FIRST_BOOT_FIELD_ROUNDTRIP" && f.check === "5");
    expect(finding !== undefined).toBe(true);
    const detail: string = (finding as { detail: string }).detail;
    expect(detail.includes(probeToken)).toBe(false);
    expect(detail.includes("<redacted>")).toBe(true);
    expect(detail.includes("create")).toBe(true);
    expect(detail.includes(longBody.slice(0, 300))).toBe(true);
    expect(detail.includes(longBody.slice(0, 500))).toBe(false);
  } finally {
    delete process.env["EMDASH_TOKEN"];
  }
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
export interface AcceptanceStubOptions {
  menuFailOn?: "new" | "old";
  mediaDeleteFails?: boolean;
  mediaUploadFails?: boolean;
  imageField?: boolean;
  publishFailsOnContent?: string;
  draftPublishFails?: boolean;
  concurrentEdit?: boolean;
  concurrentEditSameField?: boolean;
  concurrentEditAfterPublish?: boolean;
  editorSaveAfterImage?: boolean;
  editorImageRefInDraft?: boolean;
  editorSecondImageRef?: boolean;
  publishCommitThenFail?: boolean;
  publishCommitDeferred?: boolean;
  menuHidden?: boolean;
  settingHidden?: boolean;
  edgeCaches404?: boolean;
  record?: { puts: Array<{ url: string; body: Record<string, unknown> }>; menuPuts: Array<{ itemId: string; body: Record<string, unknown> }>; settingPosts: Array<Record<string, unknown>>; mediaDeletes: string[]; calls: string[]; contentDeletes?: string[] };
}
export function makeAcceptanceFetch(base: string, options: AcceptanceStubOptions = {}): typeof fetch {
  const firstBlock: Record<string, unknown> = { _key: "b1", _type: "body_prose", heading: "Intro heading", body: "Hero body first paragraph" };
  if (options.imageField === true) firstBlock["gallery"] = [{ media: { id: "orig-media" }, altText: "Original alt" }];
  let homeData: Record<string, unknown> = { blocks: [firstBlock] };
  let liveData: Record<string, unknown> = structuredClone(homeData);
  let pendingDeferredCommit: Record<string, unknown> | null = null;
  let imageRefSeen = false;
  const settings: Record<string, unknown> = { tagline: "Line" };
  let rev = 1;
  const temps: Record<string, { slug: string; data: Record<string, unknown>; published: boolean; deleted: boolean }> = {};
  const cached404: string[] = [];
  const menuItem: Record<string, unknown> = { id: "menu-item-1", label: "Home", customUrl: "/" };
  const json = (obj: unknown, status: number): Response => jsonRes(obj, status);
  const page = (data: Record<string, unknown>): Response => new Response("<html><body>" + JSON.stringify(data) + "</body></html>", { status: 200, headers: { "cf-cache-status": "HIT" } });
  return (async (url: unknown, init?: RequestInit): Promise<Response> => {
    const u: string = String(url);
    const method: string = (init?.method ?? "GET").toUpperCase();
    const body: Record<string, unknown> = typeof init?.body === "string" ? (JSON.parse(init.body) as Record<string, unknown>) : {};
    const apiRev = (): string => "rev-" + String(++rev);
    if (method === "GET" && u === base + "/") {
      const surface: Record<string, unknown> = {};
      if (options.menuHidden !== true) surface["menuLabel"] = menuItem["label"];
      if (options.settingHidden !== true) surface["settingTagline"] = settings["tagline"];
      return page(Object.assign(surface, structuredClone(liveData)));
    }
    if (method === "GET" && u === base + "/_emdash/api/menus/primary") return json({ success: true, data: { items: [menuItem] } }, 200);
    if (method === "PUT" && u === base + "/_emdash/api/menus/primary/items/menu-item-1") {
      if (options.record !== undefined) options.record.menuPuts.push({ itemId: "menu-item-1", body });
      const label: unknown = body["label"];
      const mode: "new" | "old" = typeof label === "string" && label.includes("ACC-") ? "new" : "old";
      if (options.menuFailOn === mode) return new Response("menu write down", { status: 500 });
      if (typeof label === "string") menuItem["label"] = label;
      return json({ success: true, data: {} }, 200);
    }
    if (method === "GET" && u === base + "/_emdash/api/settings") return json({ success: true, data: { title: "T", ...settings } }, 200);
    if (method === "POST" && u === base + "/_emdash/api/settings") {
      for (const k of Object.keys(body)) settings[k] = body[k];
      if (options.record !== undefined) options.record.settingPosts.push({ ...body });
      return json({ success: true, data: {} }, 200);
    }
    if (method === "GET" && u === base + "/_emdash/api/content/pages?limit=100") return json({ success: true, data: { items: [{ id: "home-id", slug: "home" }] } }, 200);
    if (method === "GET" && u === base + "/_emdash/api/content/pages/home-id") return json({ success: true, data: { item: { id: "home-id", data: homeData }, _rev: "rev-" + String(rev) } }, 200);
    if (method === "GET" && u === base + "/_emdash/api/content/pages/home-id/compare") {
      if (options.editorImageRefInDraft === true && imageRefSeen && !JSON.stringify(liveData).includes("acc-media-1") && !JSON.stringify(homeData).includes("acc-media-1")) {
        homeData = structuredClone(homeData);
        (homeData["blocks"] as unknown[]).push({ _key: "editor-draft-block", _type: "body_prose", heading: "Editor draft ref", gallery: [{ media: { id: "acc-media-1" }, altText: "Editor draft image" }] });
        apiRev();
        options.editorImageRefInDraft = false;
      }
      return json({ success: true, data: { hasChanges: true, live: structuredClone(liveData), draft: structuredClone(homeData) } }, 200);
    }
    if (method === "PUT" && u === base + "/_emdash/api/content/pages/home-id") {
      if (pendingDeferredCommit !== null) {
        liveData = pendingDeferredCommit;
        pendingDeferredCommit = null;
      }
      const putRev: string = apiRev();
      if (JSON.stringify(body["data"]).includes("acc-media-1")) imageRefSeen = true;
      homeData = body["data"] as Record<string, unknown>;
      const isFirstBlockEdit: boolean = JSON.stringify(homeData).includes("ACC-BLOCK-");
      if (isFirstBlockEdit && options.concurrentEdit === true) {
        homeData["title"] = "Editor concurrent save";
        apiRev();
        options.concurrentEdit = false;
      }
      if (isFirstBlockEdit && options.concurrentEditSameField === true) {
        homeData = structuredClone(homeData);
        const blocksArr: unknown = homeData["blocks"];
        if (Array.isArray(blocksArr)) {
          for (const b of blocksArr) {
            if (typeof b === "object" && b !== null && (b as Record<string, unknown>)["_key"] === "b1") (b as Record<string, unknown>)["heading"] = "Editor heading save";
          }
        }
        apiRev();
        options.concurrentEditSameField = false;
      }
      if (options.record !== undefined) {
        options.record.puts.push({ url: u, body });
        options.record.calls.push("put:home");
      }
      return json({ success: true, data: { item: { id: "home-id" }, _rev: putRev } }, 200);
    }
    if (method === "POST" && u === base + "/_emdash/api/content/pages") {
      const id = "temp-" + String(Object.keys(temps).length + 1);
      temps[id] = { slug: body["slug"] as string, data: body["data"] as Record<string, unknown>, published: false, deleted: false };
      return json({ success: true, data: { item: { id }, _rev: apiRev() } }, 201);
    }
    const publish = /\/_emdash\/api\/content\/pages\/([^/]+)\/publish$/.exec(u);
    if (method === "POST" && publish !== null) {
      if (publish[1] === "home-id" && body["_rev"] !== "rev-" + String(rev)) {
        return json({ success: false, error: { code: "CONFLICT", message: "stale revision" } }, 409);
      }
      if ((publish[1] as string) === "home-id" && typeof options.publishFailsOnContent === "string" && JSON.stringify(homeData).includes(options.publishFailsOnContent)) {
        return new Response("publish down", { status: 500 });
      }
      if (publish[1] === "home-id" && options.publishCommitThenFail === true) {
        liveData = structuredClone(homeData);
        return new Response("publish committed but response failed", { status: 502 });
      }
      if (publish[1] === "home-id" && options.publishCommitDeferred === true && JSON.stringify(homeData).includes("ACC-BLOCK-")) {
        pendingDeferredCommit = structuredClone(homeData);
        options.publishCommitDeferred = false;
        return new Response("gateway timeout while publish was still processing", { status: 504 });
      }
      const temp = temps[publish[1] as string];
      if (temp !== undefined && temp.slug.startsWith("acc-draft-") && options.draftPublishFails === true) {
        return new Response("draft publish down", { status: 500 });
      }
      if (temp !== undefined) temp.published = true;
      if (publish[1] === "home-id") liveData = structuredClone(homeData);
      if (publish[1] === "home-id" && options.concurrentEditAfterPublish === true && JSON.stringify(homeData).includes("ACC-BLOCK-")) {
        homeData = structuredClone(homeData);
        homeData["title"] = "Editor post-publish save";
        apiRev();
        options.concurrentEditAfterPublish = false;
      }
      if (publish[1] === "home-id" && options.editorSaveAfterImage === true && JSON.stringify(homeData).includes("acc-media-1")) {
        homeData = structuredClone(homeData);
        homeData["title"] = "Editor image-time save";
        apiRev();
        options.editorSaveAfterImage = false;
      }
      if (publish[1] === "home-id" && options.editorSecondImageRef === true && JSON.stringify(homeData).includes("acc-media-1")) {
        homeData = structuredClone(homeData);
        (homeData["blocks"] as unknown[]).push({ _key: "editor-live-block", _type: "body_prose", heading: "Editor live ref", gallery: [{ media: { id: "acc-media-1" }, altText: "Editor published image" }] });
        liveData = structuredClone(homeData);
        apiRev();
        options.editorSecondImageRef = false;
      }
      return json({ success: true, data: { item: { updatedAt: "2026-10-01T00:00:00Z", liveRevisionId: "live-1" }, _rev: apiRev() } }, 200);
    }
    const del = /\/_emdash\/api\/content\/pages\/([^/]+)$/.exec(u);
    if (method === "DELETE" && del !== null) {
      if (options.record !== undefined) {
        if (options.record.contentDeletes === undefined) options.record.contentDeletes = [];
        options.record.contentDeletes.push(del[1] as string);
        options.record.calls.push("content-delete:" + (del[1] as string));
      }
      const temp = temps[del[1] as string];
      if (temp !== undefined) temp.deleted = true;
      return json({ success: true, data: {} }, 200);
    }
    if (method === "POST" && u === base + "/_emdash/api/media") {
      if (options.mediaUploadFails !== false) return new Response("media down", { status: 500 });
      return json({ success: true, data: { item: { id: "acc-media-1", url: "/_emdash/api/media/file/key1", storageKey: "key1" } } }, 201);
    }
    if (method === "DELETE" && u.startsWith(base + "/_emdash/api/media/")) {
      const mediaId: string = u.slice((base + "/_emdash/api/media/").length);
      if (options.record !== undefined) {
        options.record.mediaDeletes.push(mediaId);
        options.record.calls.push("media-delete:" + mediaId);
      }
      if (options.mediaDeleteFails === true) return new Response("media delete down", { status: 500 });
      return json({ success: true, data: {} }, 200);
    }
    if (method === "GET" && !u.startsWith(base + "/_emdash/")) {
      const cache404: boolean = options.edgeCaches404 !== false;
      if (cache404 && cached404.includes(u)) return new Response("nf", { status: 404, headers: { "cf-cache-status": "HIT" } });
      const slug: string = u.slice((base + "/").length).split("?")[0] as string;
      const temp = Object.values(temps).find((t) => t.slug === slug);
      if (temp !== undefined && temp.published && !temp.deleted) return page(temp.data);
      if (cache404) cached404.push(u);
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

interface RunOutcome {
  error: Error | null;
}
async function captureRunError(run: Promise<unknown>): Promise<RunOutcome> {
  try {
    await run;
    return { error: null };
  } catch (error: unknown) {
    return { error: error instanceof Error ? error : new Error(String(error)) };
  }
}
function undoRecordOf(err: Error): string {
  const record: unknown = (err as unknown as Record<string, unknown>)["undo"];
  return typeof record === "string" ? record : JSON.stringify(record ?? null);
}
function runAcceptanceAgainst(base: string, options: AcceptanceStubOptions, record: NonNullable<AcceptanceStubOptions["record"]>): Promise<RunOutcome> {
  const merged: AcceptanceStubOptions = { ...options, record };
  const realFetch: typeof fetch = globalThis.fetch;
  globalThis.fetch = makeAcceptanceFetch(base, merged);
  return captureRunError(withToken(() => runAcceptance({ siteUrl: base, evidenceDir: mkdtempSync(join(os.tmpdir(), "acceptance-undo-")) }))).finally(() => {
    globalThis.fetch = realFetch;
  });
}
test("acceptance undoes the image write before deleting the media when its publish fails", async () => {
  const base = "https://acceptance-undo-image.invalid";
  const record: NonNullable<AcceptanceStubOptions["record"]> = { puts: [], menuPuts: [], settingPosts: [], mediaDeletes: [], calls: [] };
  const outcome = await runAcceptanceAgainst(base, { edgeCaches404: false, mediaUploadFails: false, imageField: true, publishFailsOnContent: "ACC-IMG-" }, record);
  expect(outcome.error).not.toBeNull();
  const err: Error = outcome.error as Error;
  expect(err.message.includes("publish down") || err.message.includes("publish")).toBe(true);
  const lastPut: Record<string, unknown> | undefined = record.puts[record.puts.length - 1]?.body;
  expect(lastPut !== undefined).toBe(true);
  const flat: string = JSON.stringify(lastPut);
  expect(flat.includes("Original alt")).toBe(true);
  expect(flat.includes("orig-media")).toBe(true);
  expect(flat.includes("ACC-IMG-")).toBe(false);
  const undoPutIndex: number = record.calls.lastIndexOf("put:home");
  const mediaDeleteIndex: number = record.calls.indexOf("media-delete:acc-media-1");
  expect(undoPutIndex >= 0).toBe(true);
  expect(mediaDeleteIndex > undoPutIndex).toBe(true);
  expect(undoRecordOf(err)).toBe("null");
}, 60000);
test("acceptance reports a failing undo beside the original failure", async () => {
  const base = "https://acceptance-undo-fail.invalid";
  const record: NonNullable<AcceptanceStubOptions["record"]> = { puts: [], menuPuts: [], settingPosts: [], mediaDeletes: [], calls: [] };
  const outcome = await runAcceptanceAgainst(base, { edgeCaches404: false, mediaUploadFails: false, imageField: true, menuFailOn: "old" }, record);
  expect(outcome.error).not.toBeNull();
  const err: Error = outcome.error as Error;
  expect(err.message.includes("menu write down")).toBe(true);
  const undo: string = undoRecordOf(err);
  expect(undo).not.toBe("null");
  expect(undo.includes("menu write down") || undo.includes("undo")).toBe(true);
}, 60000);
test("acceptance undoes menu and setting writes newest-first when the setting proof fails", async () => {
  const base = "https://acceptance-undo-settingproof.invalid";
  const record: NonNullable<AcceptanceStubOptions["record"]> = { puts: [], menuPuts: [], settingPosts: [], mediaDeletes: [], calls: [] };
  const outcome = await runAcceptanceAgainst(base, { edgeCaches404: false, mediaUploadFails: false, imageField: true, settingHidden: true }, record);
  expect(outcome.error).not.toBeNull();
  const err: Error = outcome.error as Error;
  expect(err.message.includes("setting-edit: setting not served")).toBe(true);
  expect(record.settingPosts.length).toBe(2);
  const undoPost: Record<string, unknown> = record.settingPosts[1] as Record<string, unknown>;
  const tagline: unknown = undoPost["tagline"];
  expect(typeof tagline === "string" && (tagline as string).includes("ACC-") === false && (tagline as string).includes("Line")).toBe(true);
  expect(record.menuPuts.length).toBe(2);
  const undoMenu: Record<string, unknown> = (record.menuPuts[1] as { body: Record<string, unknown> }).body;
  expect(undoMenu["label"]).toBe("Home");
  expect(undoRecordOf(err)).toBe("null");
}, 60000);
test("acceptance stops at the first failing step and does not write the menu or the setting", async () => {
  const base = "https://acceptance-undo-stopfirst.invalid";
  const record: NonNullable<AcceptanceStubOptions["record"]> = { puts: [], menuPuts: [], settingPosts: [], mediaDeletes: [], calls: [] };
  const outcome = await runAcceptanceAgainst(base, { edgeCaches404: false, mediaUploadFails: false, imageField: true, publishFailsOnContent: "ACC-IMG-" }, record);
  expect(outcome.error).not.toBeNull();
  expect(record.menuPuts.length).toBe(0);
  expect(record.settingPosts.length).toBe(0);
}, 60000);
test("acceptance deletes the uploaded media when no image field exists", async () => {
  const base = "https://acceptance-undo-noimage.invalid";
  const record: NonNullable<AcceptanceStubOptions["record"]> = { puts: [], menuPuts: [], settingPosts: [], mediaDeletes: [], calls: [] };
  const outcome = await runAcceptanceAgainst(base, { edgeCaches404: false, mediaUploadFails: false, imageField: false }, record);
  expect(outcome.error).not.toBeNull();
  const err: Error = outcome.error as Error;
  expect(err.message.includes("no image object field")).toBe(true);
  expect(record.mediaDeletes.includes("acc-media-1")).toBe(true);
}, 60000);

test("acceptance undo preserves a concurrent editor save to another field", async () => {
  const base = "https://acceptance-undo-concurrent.invalid";
  const record: NonNullable<AcceptanceStubOptions["record"]> = { puts: [], menuPuts: [], settingPosts: [], mediaDeletes: [], calls: [] };
  const outcome = await runAcceptanceAgainst(base, { edgeCaches404: false, publishFailsOnContent: "ACC-BLOCK-", concurrentEdit: true }, record);
  expect(outcome.error).not.toBeNull();
  const undoPut: Record<string, unknown> | undefined = record.puts[record.puts.length - 1]?.body;
  expect(undoPut !== undefined).toBe(true);
  const flat: string = JSON.stringify(undoPut);
  expect(flat.includes("Editor concurrent save")).toBe(true);
}, 60000);
test("acceptance undo refuses to overwrite a concurrent editor save of the same field", async () => {
  const base = "https://acceptance-undo-samefield.invalid";
  const record: NonNullable<AcceptanceStubOptions["record"]> = { puts: [], menuPuts: [], settingPosts: [], mediaDeletes: [], calls: [] };
  const outcome = await runAcceptanceAgainst(base, { edgeCaches404: false, concurrentEditSameField: true }, record);
  expect(outcome.error).toMatchObject({ status: 409 });
  const err: Error = outcome.error as Error;
  const undo: string = undoRecordOf(err);
  expect(undo).not.toBe("null");
  expect(undo.includes("block-edit")).toBe(true);
  expect(record.puts.length).toBe(1);
  expect(JSON.stringify(record.puts[0]?.body)).toContain('"heading":"ACC-BLOCK-');
}, 60000);
test("acceptance deletes the draft entry when its publish fails", async () => {
  const base = "https://acceptance-undo-draft.invalid";
  const record: NonNullable<AcceptanceStubOptions["record"]> = { puts: [], menuPuts: [], settingPosts: [], mediaDeletes: [], calls: [], contentDeletes: [] };
  const outcome = await runAcceptanceAgainst(base, { edgeCaches404: false, draftPublishFails: true }, record);
  expect(outcome.error).not.toBeNull();
  const err: Error = outcome.error as Error;
  expect(err.message.includes("draft")).toBe(true);
  const deletes: string[] = record.contentDeletes as string[];
  expect(deletes.length).toBeGreaterThan(0);
  expect(deletes.some((id) => id.startsWith("temp-"))).toBe(true);
}, 60000);
test("acceptance surfaces a failed media delete instead of treating it as completed cleanup", async () => {
  const base = "https://acceptance-media-delete.invalid";
  const record: NonNullable<AcceptanceStubOptions["record"]> = { puts: [], menuPuts: [], settingPosts: [], mediaDeletes: [], calls: [] };
  const outcome = await runAcceptanceAgainst(base, { edgeCaches404: false, mediaUploadFails: false, imageField: true, mediaDeleteFails: true }, record);
  expect(outcome.error).not.toBeNull();
  const err: Error = outcome.error as Error;
  expect(err.message.includes("media")).toBe(true);
  expect(record.mediaDeletes).toEqual(["acc-media-1", "acc-media-1"]);
  expect(undoRecordOf(err)).toContain("media-upload");
}, 60000);
test("acceptance CLI reports the undo failure beside the original error with redaction", async () => {
  const probeToken: string = "cli-undo-probe-41cf";
  let putCount = 0;
  const homeEntry: Record<string, unknown> = { blocks: [{ _key: "b1", _type: "body_prose", body: "Hero body" }] };
  const server = Bun.serve({
    port: 0,
    fetch(req: Request): Response {
      const u: string = new URL(req.url).pathname;
      const method: string = req.method.toUpperCase();
      const json = (obj: unknown, status: number): Response => new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json" } });
      if (method === "GET" && u === "/") return new Response("<html><body>home</body></html>", { status: 200, headers: { "cf-cache-status": "HIT" } });
      if (method === "GET" && u === "/_emdash/api/content/pages") return json({ success: true, data: { items: [{ id: "home-id", slug: "home" }] } }, 200);
      if (method === "GET" && u === "/_emdash/api/content/pages/home-id") return json({ success: true, data: { item: { id: "home-id", data: homeEntry }, _rev: "rev-1" } }, 200);
      if (method === "PUT" && u === "/_emdash/api/content/pages/home-id") {
        putCount += 1;
        if (putCount === 1) return json({ success: true, data: { item: { id: "home-id" }, _rev: "rev-2" } }, 200);
        return new Response("undo write down, echoed " + probeToken, { status: 500 });
      }
      if (method === "POST" && u.endsWith("/publish")) return new Response("publish down", { status: 500 });
      return new Response("unexpected " + method + " " + u, { status: 404 });
    },
  });
  try {
    const base: string = "http://127.0.0.1:" + String(server.port);
    const evidence: string = mkdtempSync(join(os.tmpdir(), "acceptance-cli-"));
    const proc = Bun.spawn(["bun", ".claude/skills/dev-build-emdash/scripts/run-acceptance.ts", "--site-url", base, "--evidence-dir", evidence], { env: { ...process.env, EMDASH_TOKEN: probeToken }, stdout: "pipe", stderr: "pipe" });
    const exitCode: number = await proc.exited;
    const stderr: string = await new Response(proc.stderr).text();
    expect(exitCode).toBe(1);
    expect(stderr.includes("publish")).toBe(true);
    expect(stderr.includes("undo")).toBe(true);
    expect(stderr.includes("block-edit")).toBe(true);
    expect(stderr.includes(probeToken)).toBe(false);
  } finally {
    server.stop();
  }
}, 60000);
test("acceptance undo does not make a concurrent unpublished editor save live", async () => {
  const base = "https://acceptance-undo-publish-state.invalid";
  const record: NonNullable<AcceptanceStubOptions["record"]> = { puts: [], menuPuts: [], settingPosts: [], mediaDeletes: [], calls: [] };
  const realFetch: typeof fetch = globalThis.fetch;
  const stub: typeof fetch = makeAcceptanceFetch(base, { edgeCaches404: false, concurrentEdit: true, record });
  globalThis.fetch = stub;
  try {
    const outcome = await captureRunError(withToken(() => runAcceptance({ siteUrl: base, evidenceDir: mkdtempSync(join(os.tmpdir(), "acceptance-undo-")) })));
    expect(outcome.error).not.toBeNull();
  } finally {
    globalThis.fetch = realFetch;
  }
  const livePage: Response = await stub(base + "/");
  const liveText: string = await livePage.text();
  expect(liveText.includes("Editor concurrent save")).toBe(false);
}, 60000);
test("acceptance CLI redacts the full error body before clipping so no token fragment leaks", async () => {
  const probeToken: string = "zzprobe9f27c4ad81b6e053aa11bb2";
  const fragment: string = probeToken.slice(0, 8);
  const padding: string = "x".repeat(392);
  const stub: typeof fetch = makeAcceptanceFetch("https://acceptance-clip.invalid", { edgeCaches404: false, mediaUploadFails: false, imageField: true });
  const server = Bun.serve({
    port: 0,
    async fetch(req: Request): Promise<Response> {
      const u: string = new URL(req.url);
      const rewritten: string = "https://acceptance-clip.invalid" + u.pathname + u.search;
      const contentType: string = req.headers.get("content-type") ?? "";
      const rawBody: string = req.method === "GET" || req.method === "HEAD" || !contentType.includes("application/json") ? "" : await req.text();
      const init: RequestInit = { method: req.method, headers: req.headers, body: rawBody === "" ? undefined : rawBody };
      const res: Response = await (stub as unknown as (url: string, init?: RequestInit) => Promise<Response>)(rewritten, init);
      if (req.method.toUpperCase() === "DELETE" && u.pathname.startsWith("/_emdash/api/media/")) {
        return new Response(padding + probeToken, { status: 500 });
      }
      return res;
    },
  });
  try {
    const base: string = "http://127.0.0.1:" + String(server.port);
    const evidence: string = mkdtempSync(join(os.tmpdir(), "acceptance-cli-"));
    const proc = Bun.spawn(["bun", ".claude/skills/dev-build-emdash/scripts/run-acceptance.ts", "--site-url", base, "--evidence-dir", evidence], { env: { ...process.env, EMDASH_TOKEN: probeToken }, stdout: "pipe", stderr: "pipe" });
    const exitCode: number = await proc.exited;
    const stderr: string = await new Response(proc.stderr).text();
    expect(exitCode).toBe(1);
    expect(stderr.includes(probeToken)).toBe(false);
    expect(stderr.includes(fragment)).toBe(false);
    expect(stderr.includes("media")).toBe(true);
  } finally {
    server.stop();
  }
}, 90000);
test("acceptance undo preserves an editor draft saved after a successful publish", async () => {
  const base = "https://acceptance-after-publish.invalid";
  const record: NonNullable<AcceptanceStubOptions["record"]> = { puts: [], menuPuts: [], settingPosts: [], mediaDeletes: [], calls: [] };
  const realFetch: typeof fetch = globalThis.fetch;
  const stub: typeof fetch = makeAcceptanceFetch(base, { edgeCaches404: false, concurrentEditAfterPublish: true, record });
  globalThis.fetch = stub;
  let outcomeError: unknown = null;
  try {
    outcomeError = (await captureRunError(withToken(() => runAcceptance({ siteUrl: base, evidenceDir: mkdtempSync(join(os.tmpdir(), "acceptance-afterpub-")) })))).error;
  } finally {
    globalThis.fetch = realFetch;
  }
  expect(outcomeError).not.toBeNull();
  const err: Error = outcomeError as Error;
  expect(undoRecordOf(err)).toContain("block-edit");
  const livePage: Response = await stub(base + "/");
  const liveText: string = await livePage.text();
  expect(liveText.includes("Editor post-publish save")).toBe(false);
}, 60000);
test("acceptance undo restores the live entry when the publish response is lost after commit", async () => {
  const base = "https://acceptance-commit-then-fail.invalid";
  const record: NonNullable<AcceptanceStubOptions["record"]> = { puts: [], menuPuts: [], settingPosts: [], mediaDeletes: [], calls: [] };
  const realFetch: typeof fetch = globalThis.fetch;
  const stub: typeof fetch = makeAcceptanceFetch(base, { edgeCaches404: false, publishCommitThenFail: true, record });
  globalThis.fetch = stub;
  try {
    const outcome = await captureRunError(withToken(() => runAcceptance({ siteUrl: base, evidenceDir: mkdtempSync(join(os.tmpdir(), "acceptance-commit-")) })));
    expect(outcome.error).not.toBeNull();
  } finally {
    globalThis.fetch = realFetch;
  }
  const livePage: Response = await stub(base + "/");
  const liveText: string = await livePage.text();
  expect(liveText.includes("ACC-BLOCK-")).toBe(false);
}, 60000);
test("acceptance undo cleans live when the original publish commits between the rollback reads", async () => {
  const base = "https://acceptance-deferred-commit.invalid";
  const record: NonNullable<AcceptanceStubOptions["record"]> = { puts: [], menuPuts: [], settingPosts: [], mediaDeletes: [], calls: [] };
  const realFetch: typeof fetch = globalThis.fetch;
  const stub: typeof fetch = makeAcceptanceFetch(base, { edgeCaches404: false, publishCommitDeferred: true, record });
  globalThis.fetch = stub;
  let outcomeError: unknown = null;
  try {
    outcomeError = (await captureRunError(withToken(() => runAcceptance({ siteUrl: base, evidenceDir: mkdtempSync(join(os.tmpdir(), "acceptance-deferred-")) })))).error;
  } finally {
    globalThis.fetch = realFetch;
  }
  expect(outcomeError).not.toBeNull();
  const err: Error = outcomeError as Error;
  expect(err.message.includes("504") || err.message.includes("publish")).toBe(true);
  const livePage: Response = await stub(base + "/");
  const liveText: string = await livePage.text();
  expect(liveText.includes("ACC-BLOCK-")).toBe(false);
}, 60000);
test("acceptance keeps the upload when the live image revert is refused", async () => {
  const base = "https://acceptance-media-refused.invalid";
  const record: NonNullable<AcceptanceStubOptions["record"]> = { puts: [], menuPuts: [], settingPosts: [], mediaDeletes: [], calls: [] };
  const outcome = await runAcceptanceAgainst(base, { edgeCaches404: false, mediaUploadFails: false, imageField: true, editorSaveAfterImage: true }, record);
  expect(outcome.error).not.toBeNull();
  const err: Error = outcome.error as Error;
  const undo: string = undoRecordOf(err);
  expect(undo).toContain("image-write");
  expect(undo).toContain("media-upload");
  expect(record.mediaDeletes).toEqual([]);
}, 60000);
test("acceptance keeps the upload when an editor draft references it during cleanup", async () => {
  const base = "https://acceptance-media-draft-ref.invalid";
  const record: NonNullable<AcceptanceStubOptions["record"]> = { puts: [], menuPuts: [], settingPosts: [], mediaDeletes: [], calls: [] };
  const outcome = await runAcceptanceAgainst(base, { edgeCaches404: false, mediaUploadFails: false, imageField: true, editorImageRefInDraft: true }, record);
  expect(outcome.error).not.toBeNull();
  const err: Error = outcome.error as Error;
  expect(undoRecordOf(err)).toContain("media-upload");
  expect(record.mediaDeletes).toEqual([]);
}, 60000);
test("acceptance keeps the upload when a second published reference survives the image revert", async () => {
  const base = "https://acceptance-media-live-ref.invalid";
  const record: NonNullable<AcceptanceStubOptions["record"]> = { puts: [], menuPuts: [], settingPosts: [], mediaDeletes: [], calls: [] };
  const outcome = await runAcceptanceAgainst(base, { edgeCaches404: false, mediaUploadFails: false, imageField: true, editorSecondImageRef: true }, record);
  expect(outcome.error).not.toBeNull();
  const err: Error = outcome.error as Error;
  expect(err.message.includes("media")).toBe(true);
  expect(record.mediaDeletes).toEqual([]);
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
