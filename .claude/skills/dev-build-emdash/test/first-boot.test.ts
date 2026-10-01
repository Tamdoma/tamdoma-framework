import { expect, test } from "bun:test";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { join } from "node:path";
import os from "node:os";
import { freePort } from "./helpers/index";
import { verifyFirstBoot } from "../scripts/verify-first-boot";
const HOME_BODY: string = "<html><head><title>t</title></head><body><h1>Home</h1><p>Hero body first paragraph</p><p>Second</p><p>\u010d\u0107\u017e</p><p>Col1 Col2</p><p>Nested 1a</p><a href=\"/about\">about</a></body></html>";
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
  cacheMode?: "pass" | "fail";
  lensMode?: "pass" | "fail";
  siteUrlSet?: boolean;
  imageMode?: "pass" | "fail";
  manifestMode?: "pass" | "fail";
  entryMode?: "pass" | "fail";
  receiptMode?: "pass" | "fail";
  crawlExit?: number;
  draftLeak?: boolean;
  publishMode?: "pass" | "fail-put" | "fail-prove";
  sitemapMode?: "pass" | "fail";
  fieldMode?: "pass" | "fail-html" | "fail-type";
  tailMode?: "pass" | "fail";
}
function makeStub(base: string, opts: StubOpts): { fetchImpl: typeof fetch; spawnImpl: (argv: string[]) => { exitCode: number; out: string }; state: { marker: string; published: boolean; rev: number; homeCalls: number } } {
  const state = { marker: "", published: false, rev: 1, homeCalls: 0 };
  let tempSlug = "";
  let tempMarker = "";
  let tempPublished = false;
  let tempDeleted = false;
  let storedData: Record<string, unknown> = { blocks: [{ _key: "b1", heading: "Intro heading", body: "Hero body first paragraph" }] };
  const fetchImpl = (async (url: unknown, init?: RequestInit): Promise<Response> => {
    const u: string = String(url);
    const method: string = (init?.method ?? "GET").toUpperCase();
    if (u === base + "/" && method === "GET") {
      state.homeCalls += 1;
      const cf: string = state.homeCalls === 1 ? "MISS" : "HIT";
      if (opts.cacheMode === "fail") {
        return new Response(HOME_BODY, { status: 200, headers: { "Content-Type": "text/html", "cache-control": "max-age=3600", "cf-cache-status": cf } });
      }
      let body: string = HOME_BODY;
      if (opts.lensMode === "fail") {
        body = "<html><head><script src=\"https://lens.tamdoma.ai/widget-runtime.js\"></script></head><body><script src=\"https://lens.tamdoma.ai/widget.js\"></script></body></html>";
      } else if (opts.fieldMode === "fail-html") {
        body = "<html><head></head><body><h1>Home</h1><p>nothing</p></body></html>";
      } else if (state.published && state.marker !== "") {
        body = HOME_BODY + "<p>" + state.marker + "</p>";
      }
      return new Response(body, { status: 200, headers: { "Content-Type": "text/html", "cache-control": "no-cache", "cf-cache-status": cf } });
    }
    if (u === base + "/images/brand/logo.svg" && method === "GET") {
      if (opts.imageMode === "fail") {
        return new Response("svg", { status: 200, headers: { "cache-control": "public, max-age=60" } });
      }
      return new Response("svg", { status: 200, headers: { "cache-control": "public, max-age=3600" } });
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
      if (opts.sitemapMode === "fail") return new Response("err", { status: 500 });
      return new Response("<urlset><url><loc>" + base + "/</loc></url></urlset>", { status: 200, headers: { "Content-Type": "application/xml" } });
    }
    if (u.startsWith(base + "/_emdash/api/content/") && u.endsWith("/compare")) {
      return jsonRes({ success: true, data: { hasChanges: false } }, 200);
    }
    if (u.startsWith(base + "/") && method === "GET" && !u.startsWith(base + "/_emdash/") && u !== base + "/" && u !== base + "/sitemap.xml" && !u.startsWith(base + "/images/")) {
      const slug: string = u.slice((base + "/").length);
      if (slug === tempSlug && tempSlug !== "") {
        if (tempDeleted) return new Response("gone", { status: 404 });
        if (!tempPublished) {
          if (opts.draftLeak === true) return new Response("<html><body><p>" + tempMarker + "</p></body></html>", { status: 200, headers: { "Content-Type": "text/html" } });
          return new Response("not found", { status: 404 });
        }
        return new Response("<html><body><p>" + tempMarker + "</p></body></html>", { status: 200, headers: { "Content-Type": "text/html" } });
      }
      return new Response("nf", { status: 404 });
    }
    if (u.startsWith(base + "/_emdash/api/content/") && u.endsWith("/publish") && method === "POST") {
      state.rev += 1;
      if (u.includes("home-id-1")) state.published = true;
      if (u.includes("temp-1")) tempPublished = true;
      return jsonRes({ success: true, data: { item: { updatedAt: "2026-10-01T00:00:00Z", liveRevisionId: "live-1" }, _rev: "rev-" + String(state.rev) } }, 200);
    }
    if (u === base + "/_emdash/api/content/pages" && method === "POST") {
      const raw: string = typeof init?.body === "string" ? (init.body as string) : "{}";
      try {
        const parsed: unknown = JSON.parse(raw) as unknown;
        if (typeof parsed === "object" && parsed !== null) {
          const rec = parsed as Record<string, unknown>;
          if (typeof rec["slug"] === "string") tempSlug = rec["slug"] as string;
          const d: unknown = rec["data"];
          if (typeof d === "object" && d !== null && Array.isArray((d as Record<string, unknown>)["blocks"])) {
            for (const b of (d as Record<string, unknown>)["blocks"] as unknown[]) {
              if (typeof b === "object" && b !== null) {
                for (const v of Object.values(b as Record<string, unknown>)) {
                  if (typeof v === "string" && v.startsWith("FIRSTBOOT-DRAFT-")) tempMarker = v;
                }
              }
            }
          }
        }
      } catch {
        // ignore
      }
      tempPublished = false;
      tempDeleted = false;
      return jsonRes({ success: true, data: { item: { id: "temp-1" }, _rev: "rev-temp" } }, 201);
    }
    if (u.startsWith(base + "/_emdash/api/content/") && method === "DELETE") {
      if (u.includes("temp-1")) tempDeleted = true;
      return jsonRes({ success: true, data: {} }, 200);
    }
    if (u.startsWith(base + "/_emdash/api/content/") && method === "GET") {
      if (opts.entryMode === "fail" && u.includes("home-id-1")) return new Response("nf", { status: 404 });
      if (u.includes("home-id-1")) {
        if (opts.fieldMode === "fail-type") {
          return jsonRes({ success: true, data: { item: { id: "home-id-1", data: { blocks: storedData["blocks"], featured: 1, archived: 0 } }, _rev: "rev-" + String(state.rev) } }, 200);
        }
        return jsonRes({ success: true, data: { item: { id: "home-id-1", data: storedData }, _rev: "rev-" + String(state.rev) } }, 200);
      }
      if (u.includes("site-id-1")) {
        return jsonRes({ success: true, data: { item: { id: "site-id-1", data: { blocks: [] } }, _rev: "rev-1" } }, 200);
      }
      return new Response("nf", { status: 404 });
    }
    if (u.startsWith(base + "/_emdash/api/content/") && method === "PUT") {
      if (opts.publishMode === "fail-put") return jsonRes({ success: false, error: { code: "CONFLICT" } }, 409);
      const raw: string = typeof init?.body === "string" ? (init.body as string) : "{}";
      let parsed: unknown = {};
      try {
        parsed = JSON.parse(raw) as unknown;
      } catch {
        parsed = {};
      }
      if (typeof parsed === "object" && parsed !== null && "data" in (parsed as Record<string, unknown>)) {
        const d: unknown = (parsed as Record<string, unknown>)["data"];
        if (typeof d === "object" && d !== null) {
          storedData = d as Record<string, unknown>;
          const blocks: unknown = storedData["blocks"];
          if (Array.isArray(blocks)) {
            for (const b of blocks) {
              if (typeof b === "object" && b !== null) {
                for (const v of Object.values(b as Record<string, unknown>)) {
                  if (typeof v === "string" && v.startsWith("FIRSTBOOT-")) state.marker = v;
                }
              }
            }
          }
        }
      }
      state.rev += 1;
      return jsonRes({ success: true, data: { item: { id: "home-id-1", updatedAt: "2026-10-01T00:00:00Z" }, _rev: "rev-" + String(state.rev) } }, 200);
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
  const result = await withToken(() => verifyFirstBoot({ siteUrl: base, projectRoot: root, tailText: tailFor({}), fetchImpl: stub.fetchImpl, spawnImpl: stub.spawnImpl }));
  expect(result.ok).toBe(true);
  expect(result.findings).toEqual([]);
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
test("field roundtrip fails on html", async () => {
  const root: string = writeProject();
  const base = "https://first-boot.invalid";
  const stub = makeStub(base, { fieldMode: "fail-html" });
  const result = await withToken(() => verifyFirstBoot({ siteUrl: base, projectRoot: root, tailText: tailFor({}), fetchImpl: stub.fetchImpl, spawnImpl: stub.spawnImpl }));
  expect(result.ok).toBe(false);
  expect(result.findings.some((f) => f.code === "FIRST_BOOT_FIELD_ROUNDTRIP")).toBe(true);
}, 30000);
test("field roundtrip fails on boolean type", async () => {
  const root: string = writeProject();
  const base = "https://first-boot.invalid";
  const stub = makeStub(base, { fieldMode: "fail-type" });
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
      if (url.pathname === "/images/brand/logo.svg") {
        return new Response("svg", { status: 200, headers: { "cache-control": "public, max-age=3600" } });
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
      if (u === base + "/images/brand/logo.svg") return await fetch(u, init);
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
      if (url.pathname === "/images/brand/logo.svg") {
        return new Response("svg", { status: 200, headers: { "cache-control": "public, max-age=3600" } });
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
      if (u === base + "/images/brand/logo.svg") return await fetch(u, init);
      return await stub.fetchImpl(url as never, init);
    }) as unknown as typeof fetch;
    const result = await withToken(() => verifyFirstBoot({ siteUrl: base, projectRoot: root, tailText: tailFor({}), fetchImpl: wrap, spawnImpl: stub.spawnImpl }));
    expect(result.ok).toBe(false);
    expect(result.findings.some((f) => f.code === "FIRST_BOOT_CACHE_HEADERS")).toBe(true);
  } finally {
    server.stop();
  }
}, 30000);
test("image headers fail via local server", async () => {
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
      if (url.pathname === "/images/brand/logo.svg") {
        return new Response("svg", { status: 200, headers: { "cache-control": "public, max-age=60, stale-while-revalidate=30" } });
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
      if (u === base + "/images/brand/logo.svg") return await fetch(u, init);
      return await stub.fetchImpl(url as never, init);
    }) as unknown as typeof fetch;
    const result = await withToken(() => verifyFirstBoot({ siteUrl: base, projectRoot: root, tailText: tailFor({}), fetchImpl: wrap, spawnImpl: stub.spawnImpl }));
    expect(result.ok).toBe(false);
    expect(result.findings.some((f) => f.code === "FIRST_BOOT_IMAGE_HEADERS")).toBe(true);
  } finally {
    server.stop();
  }
}, 30000);
test("token reads only via secret-env", () => {
  for (const rel of ["../scripts/verify-first-boot.ts", "../scripts/run-acceptance.ts"]) {
    const abs: string = join(import.meta.dir, rel);
    const src: string = readFileSync(abs, "utf8");
    expect(src.includes("secret-env")).toBe(true);
    expect(src.includes("readSecret") || src.includes("resolveSecret")).toBe(true);
    const lines: string[] = src.split("\n");
    for (const line of lines) {
      if (!line.includes("EMDASH_TOKEN")) continue;
      const trimmed: string = line.trim();
      if (trimmed.startsWith("*") || trimmed.startsWith("//")) continue;
      const okLine: boolean = line.includes("readSecret") || line.includes("resolveSecret") || line.includes("readEnvValue") || line.includes('process.env["EMDASH_TOKEN"] =') || line.includes("delete process.env") || line.includes("EMDASH_TOKEN for publish") || line.includes("missing EMDASH_TOKEN");
      expect(okLine).toBe(true);
    }
  }
});
