import { expect, test } from "@playwright/test";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import net from "node:net";
import path from "node:path";

import { startLocalEmDash } from "../../kit/emdash/local-dev";
import { toSchemaSlug } from "../../kit/emdash/schema-slug";

// Playwright runs specs under Node while local-dev.ts targets Bun globals;
// the three members it touches map onto Node primitives.
const bunGlobal = globalThis as { Bun?: Record<string, unknown> };
// bun test also matches *.spec.ts; the Playwright API cannot register
// under Bun, so the suite below is skipped there. Captured before the
// shim below defines globalThis.Bun.
const underBun = bunGlobal.Bun !== undefined;
bunGlobal.Bun ??= {
  write: (file: string, data: string) => writeFile(file, data),
  spawn: (cmd: string[], opts: Record<string, unknown>) => spawn(cmd[0]!, cmd.slice(1), opts as never),
  spawnSync: (cmd: string[], opts: Record<string, unknown>) => {
    const res = spawnSync(cmd[0]!, cmd.slice(1), opts as never);
    return { success: res.status === 0, exitCode: res.status };
  },
};

const HERE = __dirname;
const SITE = path.join(HERE, "site");
const entryIds = JSON.parse(
  readFileSync(path.join(SITE, "src/emdash/entry-ids.json"), "utf8"),
) as { home: string; site: string; offers: Record<string, string> };
const securityHeaders = JSON.parse(
  readFileSync(path.join(SITE, "src/emdash/security-headers.json"), "utf8"),
) as Record<string, string>;
const WRANGLER_JSONC = path.join(SITE, "wrangler.jsonc");
const LOCAL_WRANGLER = path.join(SITE, ".emdash", "wrangler.local.jsonc");
const DEPLOYED_ORIGIN = "https://fixture-e2e.example.com";
const INDEXABLE_PATHS = ["/", "/about", "/locations/north-town", "/spring-sale", "/spring-sale/v/alt"];
const COLLECTION_SITEMAP_404S = [
  "/sitemap-pages.xml",
  "/sitemap-locations.xml",
  "/sitemap-spring_sale.xml",
  "/sitemap-blog.xml",
  "/sitemap-site.xml",
];

// The dev-bypass token is a live admin credential: it stays in this variable
// and is never printed or written.
let token = "";
let server: { origin: string; stop: () => Promise<void> } | undefined;
let wranglerHashBefore = "";

const authHeaders = () => ({
  Authorization: `Bearer ${token}`,
  "Content-Type": "application/json",
});

/** Free ephemeral port: bind :0, read the assignment, release it. */
function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const address = probe.address();
      if (address === null || typeof address === "string") {
        probe.close(() => reject(new Error("listen(0) returned no port")));
        return;
      }
      const port = address.port;
      probe.close(() => resolve(port));
    });
  });
}

/** Poll a URL until predicate passes or the deadline runs out. */
async function pollUntil(
  url: string,
  ok: (res: { status: number; body: string }) => boolean,
  deadlineMs = 120_000,
): Promise<void> {
  const deadline = Date.now() + deadlineMs;
  let last = "no response";
  for (;;) {
    try {
      const res = await fetch(url);
      const body = await res.text();
      if (ok({ status: res.status, body })) return;
      last = `HTTP ${res.status}`;
    } catch {
      last = "connection refused";
    }
    if (Date.now() > deadline) throw new Error(`pollUntil timeout on ${url}: last=${last}`);
    await new Promise((r) => setTimeout(r, 1500));
  }
}

/** Origin the kit runner promises: http://127.0.0.1:<port>. */
function originOf(): string {
  if (!server) throw new Error("server not started");
  return server.origin;
}

async function sitemapLocs(origin: string): Promise<string[]> {
  const res = await fetch(`${origin}/sitemap.xml`);
  expect(res.status).toBe(200);
  const xml = await res.text();
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]!);
}

async function contentGet(collection: string, id: string): Promise<{ id: string }> {
  const res = await fetch(`${originOf()}/_emdash/api/content/${collection}/${id}`, {
    headers: authHeaders(),
  });
  const body = (await res.json()) as { data?: { item?: { id?: string } } };
  if (res.status !== 200 || typeof body.data?.item?.id !== "string") {
    throw new Error(`GET ${collection}/${id} -> ${res.status}`);
  }
  return { id: body.data.item.id };
}

if (!underBun) {
  test.describe.configure({ timeout: 300_000 });

  test.describe("emdash-kit e2e", () => {
    test.beforeAll(async () => {
      if (!existsSync(path.join(SITE, "node_modules"))) {
        execFileSync("bun", ["install"], { cwd: SITE, stdio: "inherit" });
      }
      wranglerHashBefore = createHash("sha256")
        .update(execFileSync("cat", [WRANGLER_JSONC]))
        .digest("hex");
      // Miniflare persists local D1/KV under .wrangler across runs; a stale
      // database would carry prior mutations into baseline assertions.
      rmSync(path.join(SITE, ".wrangler"), { recursive: true, force: true });
      server = await startLocalEmDash({
        projectPath: SITE,
        port: await freePort(),
        localId: "e2e-kit-1",
      });
      // Server up = the origin answers at all; "/" 500s until setup is filled.
      await pollUntil(`${server.origin}/`, () => true);
      const bypass = await fetch(`${server.origin}/_emdash/api/setup/dev-bypass?token=1`);
      const body = (await bypass.json()) as { data?: { token?: string } };
      if (bypass.status !== 200 || typeof body.data?.token !== "string") {
        throw new Error(`dev-bypass fill failed: HTTP ${bypass.status}`);
      }
      token = body.data.token;
      // Poll "/" until the seeded site serves a real 200.
      await pollUntil(
        `${server.origin}/`,
        ({ status, body: html }) => status === 200 && html.includes("Fixture Site"),
      );
    });

    test.afterAll(async () => {
      const running = server;
      server = undefined;
      await running?.stop();
    });

    test("routing and SEO head", async ({ request }) => {
      for (const route of INDEXABLE_PATHS) {
        const res = await request.get(`${originOf()}${route}`);
        expect(res.status(), route).toBe(200);
        const html = await res.text();
        expect(html, route).toMatch(/<title>[^<]+ \| Fixture Site<\/title>/);

        const ldJsonBodies = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map(
          (m) => m[1]!,
        );
        expect(ldJsonBodies.length, route).toBe(1);
        const graph = JSON.parse(ldJsonBodies[0]!) as Record<string, unknown>;
        expect(Array.isArray(graph["@graph"]), route).toBe(true);
        expect(ldJsonBodies[0], route).not.toContain("EmDash");

        expect(html, route).not.toContain("emdash-toolbar");
        expect(html, route).not.toContain("/_emdash/toolbar");
        expect(html, route).not.toContain("data-emdash-toolbar");

        // Routes emit canonical only when the entry sets one; whenever one is
        // emitted it must name the local origin.
        const canonical = /<link rel="canonical" href="([^"]+)"/.exec(html)?.[1];
        if (canonical !== undefined) {
          expect(canonical.startsWith(originOf()), route).toBe(true);
        }
      }

      // Baseline: the /about entry sets no canonical in the seed, so the
      // route falls back to siteUrl + path and emits the local origin.
      const about = await request.get(`${originOf()}/about`);
      const aboutHtml = await about.text();
      expect(aboutHtml).toContain(`<link rel="canonical" href="${originOf()}/about"`);
    });

    test("security headers on every page", async ({ request }) => {
      const expected = securityHeaders;
      for (const route of [...INDEXABLE_PATHS, "/locations/south-town", "/blog/e2e-post"]) {
        const res = await request.get(`${originOf()}${route}`);
        for (const [name, value] of Object.entries(expected)) {
          expect(res.headers()[name.toLowerCase()], `${route} ${name}`).toBe(value);
        }
      }
    });

    test("image markup and media cache headers", async ({ request }) => {
      const res = await request.get(`${originOf()}/`);
      const html = await res.text();
      const tags = [...html.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]!);
      expect(tags.length).toBe(2);

      const attr = (tag: string, name: string): string | undefined =>
        new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1];
      const hero = tags.find((t) => attr(t, "fetchpriority") === "high");
      const gallery = tags.find((t) => attr(t, "fetchpriority") !== "high");
      expect(hero).toBeTruthy();
      expect(gallery).toBeTruthy();
      for (const [tag, label] of [
        [hero!, "hero"],
        [gallery!, "gallery"],
      ] as const) {
        for (const name of ["srcset", "sizes", "width", "height", "alt"]) {
          expect(attr(tag, name), `${label} missing ${name}`).toBeTruthy();
        }
      }
      expect(attr(hero!, "loading")).toBe("eager");
      expect(attr(gallery!, "loading")).toBe("lazy");

      // Media responses carry the fixed cache header and no SWR, on both the
      // resized /_image URL and the internal media-file route it wraps.
      const imageUrl = new URL(attr(hero!, "src")!.replace(/&amp;/g, "&"), originOf());
      const mediaFileUrl = imageUrl.searchParams.get("href");
      expect(mediaFileUrl).toBeTruthy();
      for (const url of [imageUrl, new URL(mediaFileUrl!)]) {
        const media = await request.get(url.toString());
        expect(media.status()).toBe(200);
        const cc = media.headers()["cache-control"] ?? "";
        expect(cc).toBe("public, max-age=3600");
        expect(cc).not.toContain("stale-while-revalidate");
      }
    });

    test("sitemap is one flat urlset; collection sitemaps 404", async ({ request }) => {
      const res = await request.get(`${originOf()}/sitemap.xml`);
      expect(res.status()).toBe(200);
      const xml = await res.text();
      expect(xml).toContain("<urlset");
      expect(xml).not.toContain("<sitemapindex");
      const locs = await sitemapLocs(originOf());
      const paths = locs.map((loc) => new URL(loc).pathname);
      expect(paths).toContain("/");
      expect(paths).not.toContain("/home");
      expect(paths).toEqual(
        expect.arrayContaining([
          "/locations/north-town",
          "/locations/south-town",
          "/about",
          "/spring-sale",
          "/spring-sale/v/alt",
        ]),
      );
      for (const route of COLLECTION_SITEMAP_404S) {
        const sub = await request.get(`${originOf()}${route}`);
        expect(sub.status(), route).toBe(404);
      }
    });

    test("publish into the empty collection lands in the sitemap", async () => {
      const created = await fetch(`${originOf()}/_emdash/api/content/blog`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ data: { title: "E2E Post", excerpt: "e2e" }, slug: "e2e-post" }),
      });
      const createdBody = (await created.json()) as { data?: { item?: { id?: string } } };
      expect(created.status).toBe(201);
      const id = createdBody.data?.item?.id;
      expect(typeof id).toBe("string");
      const publish = await fetch(`${originOf()}/_emdash/api/content/blog/${id}/publish`, {
        method: "POST",
        headers: authHeaders(),
        body: "{}",
      });
      expect(publish.status).toBe(200);
      expect((await sitemapLocs(originOf())).map((loc) => new URL(loc).pathname)).toContain(
        "/blog/e2e-post",
      );
    });

    test("noindex write and family-entry delete update the sitemap", async () => {
      const northTown = await contentGet("locations", "north-town");
      const put = await fetch(`${originOf()}/_emdash/api/content/locations/${northTown.id}`, {
        method: "PUT",
        headers: authHeaders(),
        body: JSON.stringify({
          seo: { noIndex: true, canonical: `${originOf()}/locations/north-town` },
        }),
      });
      expect(put.status).toBe(200);

      const southTown = await contentGet("locations", "south-town");
      const del = await fetch(`${originOf()}/_emdash/api/content/locations/${southTown.id}`, {
        method: "DELETE",
        headers: authHeaders(),
      });
      expect(del.status).toBe(200);

      // The entry page still serves, now with robots noindex and the local-origin
      // canonical the write set.
      const page = await (await fetch(`${originOf()}/locations/north-town`)).text();
      expect(page).toContain('<meta name="robots" content="noindex, nofollow"');
      expect(page).toContain(`<link rel="canonical" href="${originOf()}/locations/north-town"`);

      const paths = (await sitemapLocs(originOf())).map((loc) => new URL(loc).pathname);
      expect(paths).toContain("/blog/e2e-post");
      expect(paths).not.toContain("/locations/south-town");
      expect(paths).not.toContain("/locations/north-town");
    });

    test("hyphenated offer slug resolves through entryIds", async ({ request }) => {
      expect(toSchemaSlug("spring-sale")).toBe("spring_sale");
      const offers = entryIds.offers;
      expect(offers[toSchemaSlug("spring-sale")]).toBe("offer:spring-sale");
      const res = await request.get(`${originOf()}/spring-sale`);
      expect(res.status()).toBe(200);
      expect(await res.text()).toContain("Spring Sale headline");
    });

    test("unknown URLs return real 404", async ({ request }) => {
      for (const route of ["/no-such-page", "/locations/nowhere", "/spring-sale/v/nope"]) {
        const res = await request.get(`${originOf()}${route}`);
        expect(res.status(), route).toBe(404);
      }
    });

    test("local origin everywhere; wrangler.jsonc byte-identical", async ({ request }) => {
      const origin = originOf();
      const locs = await sitemapLocs(origin);
      expect(locs.length).toBeGreaterThan(0);
      for (const loc of locs) expect(loc.startsWith(origin)).toBe(true);

      const robots = await (await request.get(`${origin}/robots.txt`)).text();
      expect(robots).toContain(`Sitemap: ${origin}/sitemap.xml`);
      expect(robots).not.toContain(DEPLOYED_ORIGIN);

      const admin = await request.get(`${origin}/_emdash/admin`, { maxRedirects: 0 });
      expect(admin.status()).toBe(302);
      expect(admin.headers()["location"] ?? "").toMatch(
        new RegExp(`^${origin.replaceAll(".", "\\.")}/_emdash/admin/login`),
      );

      const hashAfter = createHash("sha256")
        .update(execFileSync("cat", [WRANGLER_JSONC]))
        .digest("hex");
      expect(hashAfter).toBe(wranglerHashBefore);
    });

    test("admin shows branding; core-update latest is null", async ({ page, request }) => {
      const origin = originOf();
      // Sign the browser context in through the auth dev-bypass (sets the
      // astro-session cookie), then load the admin shell.
      await page.request.get(`${origin}/_emdash/api/auth/dev-bypass`);
      await page.goto(`${origin}/_emdash/admin`, { waitUntil: "domcontentloaded" });
      await expect(page).toHaveTitle("Fixture Site Admin");
      const html = await page.content();
      expect(html).toContain('/images/brand/favicon.svg');
      expect(html).toContain('/images/brand/logo.svg');
      expect(html).toContain("Fixture Site");

      const manifest = await request.get(`${origin}/_emdash/api/manifest`, {
        headers: authHeaders(),
      });
      const manifestBody = (await manifest.json()) as { data?: { admin?: Record<string, unknown> } };
      expect(manifestBody.data?.admin).toMatchObject({
        siteName: "Fixture Site",
        logo: "/images/brand/logo.svg",
        favicon: "/images/brand/favicon.svg",
        footerLabel: "Fixture Agency",
      });

      const update = await request.get(`${origin}/_emdash/api/admin/core-update`, {
        headers: authHeaders(),
      });
      const updateBody = (await update.json()) as { data?: { latest?: unknown } };
      expect(updateBody.data?.latest).toBeNull();
    });

    test("fresh localId with content=0 serves an empty collection", async () => {
      {
        const running = server;
        server = undefined;
        await running?.stop();
      }

      const second = await startLocalEmDash({
        projectPath: SITE,
        port: await freePort(),
        localId: "e2e-kit-2",
      });
      server = second;
      try {
        await pollUntil(`${second.origin}/`, () => true);
        const bypass = await fetch(`${second.origin}/_emdash/api/setup/dev-bypass?token=1&content=0`);
        const body = (await bypass.json()) as { data?: { token?: string } };
        expect(bypass.status).toBe(200);
        const freshToken = body.data?.token;
        const list = await fetch(`${second.origin}/_emdash/api/content/pages`, {
          headers: { Authorization: `Bearer ${freshToken}` },
        });
        const listBody = (await list.json()) as { data?: { total?: number } };
        expect(listBody.data?.total).toBe(0);
      } finally {
        try {
          await second.stop();
        } finally {
          server = undefined;
        }
      }
      expect(existsSync(LOCAL_WRANGLER)).toBe(false);
    });
  });
}
