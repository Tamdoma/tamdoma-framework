import { expect, test } from "@playwright/test";
import sharp from "sharp";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import net from "node:net";
import path from "node:path";

import { startLocalEmDash } from "../../kit/emdash/local-dev";
import { toSchemaSlug } from "../../kit/emdash/schema-slug";
// @ts-expect-error untyped .mjs shared library, loadable by Node and Bun without a build step
import { createFixtureRoot } from "../../../_shared/libraries/fixture-install/index.mjs";

// Playwright runs specs under Node while local-dev.ts targets Bun globals;
// the three members it touches map onto Node primitives.
const bunGlobal = globalThis as { Bun?: Record<string, unknown> };
// bun test also matches *.spec.ts; the Playwright API cannot register
// under Bun, so the suite below is skipped there. Captured before the
// shim below defines globalThis.Bun.
const underBun = bunGlobal.Bun !== undefined;
bunGlobal.Bun ??= {
  write: (file: string, data: string) => writeFile(file, data),
  spawn: (cmd: string[], opts: Record<string, unknown>) => {
    const child = spawn(cmd[0]!, cmd.slice(1), opts as never);
    return Object.assign(child, {
      exited: new Promise<number>((resolve) => child.once("exit", (code) => resolve(code ?? 1))),
    });
  },
  spawnSync: (cmd: string[], opts: Record<string, unknown>) => {
    const res = spawnSync(cmd[0]!, cmd.slice(1), opts as never);
    return { success: res.status === 0, exitCode: res.status };
  },
};

const HERE = __dirname;
const SOURCE = path.join(HERE, "site");
// SITE is rebound to the per-run fixture copy in beforeAll.
let SITE = SOURCE;
const ENTRY_IDS_PATH = path.join(SOURCE, "src/emdash/entry-ids.json");
// The committed bytes hold placeholders; seed-apply gives slugged entries
// fresh persisted ULIDs, so beforeAll writes the recorded IDs into the
// fixture copy and the committed file stays byte-identical.
const COMMITTED_ENTRY_IDS = readFileSync(ENTRY_IDS_PATH);
const committedEntryIds = JSON.parse(COMMITTED_ENTRY_IDS.toString("utf8")) as {
  home: string;
  site: string;
  offers: Record<string, string>;
};
const securityHeaders = JSON.parse(
  readFileSync(path.join(SITE, "src/emdash/security-headers.json"), "utf8"),
) as Record<string, string>;
let WRANGLER_JSONC = path.join(SITE, "wrangler.jsonc");
let LOCAL_WRANGLER = path.join(SITE, ".emdash", "wrangler.local.jsonc");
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
let fixtureRoot: { fixtureDir: string; dispose(): void } | undefined;
// Persisted IDs recorded after the seed fill, for the entry-ids assertions.
let recordedEntryIds: { home: string; site: string; offers: Record<string, string> } | undefined;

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

async function sitemapPaths(origin: string): Promise<string[]> {
  return (await sitemapLocs(origin)).map((loc) => new URL(loc).pathname);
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

async function seoPut(collection: string, id: string, seo: Record<string, unknown>): Promise<void> {
  const res = await fetch(`${originOf()}/_emdash/api/content/${collection}/${id}`, {
    method: "PUT",
    headers: authHeaders(),
    body: JSON.stringify({ seo }),
  });
  expect(res.status).toBe(200);
}

async function createPost(slug: string, seo?: Record<string, unknown>): Promise<string> {
  const res = await fetch(`${originOf()}/_emdash/api/content/blog`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({
      data: { title: "E2E " + slug, excerpt: "e2e" },
      slug,
      ...(seo === undefined ? {} : { seo }),
    }),
  });
  const body = (await res.json()) as { data?: { item?: { id?: string } } };
  expect(res.status).toBe(201);
  const id = body.data?.item?.id;
  expect(typeof id).toBe("string");
  return id!;
}

async function publishEntry(collection: string, id: string): Promise<void> {
  const res = await fetch(`${originOf()}/_emdash/api/content/${collection}/${id}/publish`, {
    method: "POST",
    headers: authHeaders(),
    body: "{}",
  });
  expect(res.status).toBe(200);
}

if (!underBun) {
  test.describe.configure({ timeout: 300_000 });

  test.describe("emdash-kit e2e", () => {
    // biome-ignore lint/correctness/noEmptyPattern: hook testInfo is the second parameter; no fixtures needed.
    test.beforeAll(async ({}, testInfo) => {
      // Cold runs install deps, boot twice (record IDs, restart same localId)
      // and fill: beyond Playwright's 30s hook default.
      testInfo.setTimeout(300_000);
      fixtureRoot = createFixtureRoot(SOURCE, { installs: ["."] }) as {
        fixtureDir: string;
        dispose(): void;
      };
      SITE = fixtureRoot.fixtureDir;
      copyFileSync(
        path.join(HERE, "../../kit/emdash/pattern-emdash-rest-route.astro"),
        path.join(SITE, "src/pages/[...route].astro"),
      );
      WRANGLER_JSONC = path.join(SITE, "wrangler.jsonc");
      LOCAL_WRANGLER = path.join(SITE, ".emdash", "wrangler.local.jsonc");
      wranglerHashBefore = createHash("sha256")
        .update(execFileSync("cat", [WRANGLER_JSONC]))
        .digest("hex");
      server = await startLocalEmDash({
        projectPath: SITE,
        port: await freePort(),
        localId: "e2e-kit-1",
      });
      // "/" 500s until setup is filled and the recorded entry IDs
      // land in entry-ids.json; the restart below serves the real site.
      const bypass = await fetch(`${server.origin}/_emdash/api/setup/dev-bypass?token=1`);
      const body = (await bypass.json()) as { data?: { token?: string } };
      if (bypass.status !== 200 || typeof body.data?.token !== "string") {
        throw new Error(`dev-bypass fill failed: HTTP ${bypass.status}`);
      }
      token = body.data.token;

      // Record the persisted IDs: slugged seed entries get fresh ULIDs, so
      // the committed placeholders are replaced with what the API reports.
      const [homeItem, offerItem, siteItem] = await Promise.all([
        contentGet("pages", "home"),
        contentGet("spring_sale", "spring-sale"),
        contentGet("site", "site:main"),
      ]);
      recordedEntryIds = {
        home: homeItem.id,
        site: siteItem.id,
        offers: { spring_sale: offerItem.id },
      };
      writeFileSync(
        path.join(SITE, "src/emdash/entry-ids.json"),
        JSON.stringify(recordedEntryIds, null, 2) + "\n",
      );

      // Restart on the SAME localId so the seeded local D1 carries over
      // (stable D1), now serving against the recorded IDs.
      {
        const running = server;
        server = undefined;
        await running.stop();
        server = await startLocalEmDash({
          projectPath: SITE,
          port: await freePort(),
          localId: "e2e-kit-1",
        });
      }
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
      // beforeAll only rewrote the fixture copy; the committed file must
      // still be byte-identical.
      const status = execFileSync("git", ["status", "--porcelain", "--", ENTRY_IDS_PATH], {
        cwd: HERE,
      }).toString("utf8");
      expect(status).toBe("");
      fixtureRoot?.dispose();
      fixtureRoot = undefined;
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
      // Hero image, the two client-gallery repeater images, the plain-image
      // block's <img> and its four wrapper probes.
      expect(tags.length).toBe(8);

      const attr = (tag: string, name: string): string | undefined =>
        new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1];
      const hero = tags.find((t) => attr(t, "fetchpriority") === "high");
      const gallery = tags.filter((t) => attr(t, "alt")?.startsWith("Fixture dice") && attr(t, "fetchpriority") !== "high");
      expect(hero).toBeTruthy();
      expect(gallery.length).toBe(2);
      for (const [tag, label] of [
        [hero!, "hero"],
        ...gallery.map((t, i) => [t, `gallery-${i}`] as const),
      ] as const) {
        for (const name of ["srcset", "sizes", "width", "height", "alt"]) {
          expect(attr(tag, name), `${label} missing ${name}`).toBeTruthy();
        }
      }
      expect(attr(hero!, "loading")).toBe("eager");
      for (const tag of gallery) expect(attr(tag, "loading")).toBe("lazy");

      // Every gallery image actually delivers: the /_image URL and the
      // internal media-file route it wraps both respond 200.
      for (const tag of gallery) {
        const galleryUrl = new URL(attr(tag, "src")!.replace(/&amp;/g, "&"), originOf());
        const galleryMedia = galleryUrl.searchParams.get("href");
        expect(galleryMedia).toBeTruthy();
        for (const url of [galleryUrl, new URL(galleryMedia!)]) {
          const res = await request.get(url.toString());
          expect(res.status(), `${url.toString()} must serve image bytes`).toBe(200);
        }
      }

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

    test("adapter-fed <img> renders the delivery URL and it decodes under 1920px", async ({ request }) => {
      const res = await request.get(`${originOf()}/`);
      const html = await res.text();
      const attr = (tag: string, name: string): string | undefined =>
        new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1];
      const tags = [...html.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]!);

      // The plain-image block renders the adapter's mediaPath.src directly:
      // the delivery URL must be the /_image transform of the file route.
      const plain = tags.find((t) => attr(t, "alt") === "Fixture wide source");
      expect(plain).toBeTruthy();
      const rawSrc = attr(plain!, "src") ?? "";
      expect(rawSrc, "plain <img> rendered no src").toBeTruthy();
      const plainUrl = new URL(rawSrc.replace(/&amp;/g, "&"), originOf());
      expect(plainUrl.pathname).toBe("/_image");
      expect(plainUrl.searchParams.get("w")).toBe("1920");
      expect(plainUrl.searchParams.get("f")).toBe("webp");
      const fileRoute = plainUrl.searchParams.get("href");
      expect(fileRoute?.startsWith("/_emdash/api/media/file/")).toBe(true);

      // Fetching the delivery URL returns a decodable image no wider than
      // 1920px for a source wider than 1920px (local IMAGES binding).
      const imageRes = await request.get(plainUrl.toString());
      expect(imageRes.status()).toBe(200);
      const bytes = Buffer.from(await imageRes.body());
      const meta = await sharp(bytes).metadata();
      expect(meta.format).toBe("webp");
      expect(meta.width).toBeLessThanOrEqual(1920);

      // The wrapper renders its probe inputs through core Image once: no
      // rendered URL nests /_image inside its own href parameter.
      const deliveryUrls = tags
        .map((t) => attr(t, "src") ?? "")
        .filter((src) => src.replace(/&amp;/g, "&").includes("/_image"));
      expect(deliveryUrls.length).toBeGreaterThan(0);
      for (const src of deliveryUrls) {
        const url = new URL(src.replace(/&amp;/g, "&"), originOf());
        expect(url.searchParams.get("href"), src).not.toContain("/_image");
      }
      const probeSrcs = [
        "Keyed record probe",
        "String probe",
        "Explicit probe",
        "Transformed probe",
      ].map((alt) => {
        const tag = tags.find((t) => attr(t, "alt") === alt);
        expect(tag, `${alt} missing`).toBeTruthy();
        return attr(tag!, "src")!.replace(/&amp;/g, "&");
      });
      for (const src of probeSrcs) {
        const url = new URL(src, originOf());
        expect(url.pathname, src).toBe("/_image");
      }
      // A keyed record with an explicit non-adapter src keeps that src as the
      // transform's href rather than the media storage key.
      const explicit = new URL(probeSrcs[2]!, originOf());
      const explicitHref = explicit.searchParams.get("href")!;
      expect(new URL(explicitHref, originOf()).pathname).toBe("/_emdash/api/media/file/probe-explicit.png");
    });

    test("sitemap is one flat urlset; collection sitemaps 404", async ({ request }) => {
      const res = await request.get(`${originOf()}/sitemap.xml`);
      expect(res.status()).toBe(200);
      const xml = await res.text();
      expect(xml).toContain("<urlset");
      expect(xml).not.toContain("<sitemapindex");
      const paths = await sitemapPaths(originOf());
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

    test("entry pages render the entry hero", async ({ request }) => {
      const about = await request.get(`${originOf()}/about`);
      expect(about.status()).toBe(200);
      const aboutHtml = await about.text();
      // The pages entry's heading lands in the hero's <h1>, the locations
      // entry has no hero heading and renders no <h1>.
      const h1 = /<h1[^>]*>([^<]*)<\/h1>/.exec(aboutHtml);
      expect(h1?.[1]).toBe("About the fixture");
      const home = await (await request.get(`${originOf()}/`)).text();
      expect(/<h1[^>]*>([^<]*)<\/h1>/.exec(home)?.[1]).toBe("Fixture Site heading");
      const offer = await (await request.get(`${originOf()}/spring-sale`)).text();
      expect(/<h1[^>]*>([^<]*)<\/h1>/.exec(offer)?.[1]).toBe("Spring Sale headline");
      const location = await (await request.get(`${originOf()}/locations/north-town`)).text();
      expect(location).not.toContain("<h1");
    });

    test("home renders the repeater block content", async ({ request }) => {
      const html = await (await request.get(`${originOf()}/`)).text();
      // faq items[question, answer] repeater: both stored items render.
      expect(html).toContain("First fixture question?");
      expect(html).toContain("Second fixture question?");
      expect(html).toContain("First fixture answer.");
      expect(html).toContain("Second fixture answer.");
      // client_gallery images repeater: both stored media rows render.
      expect(html).toContain('alt="Fixture dice"');
      expect(html).toContain('alt="Fixture dice two"');
      // Nested body_prose blocks and gallery headline/subhead/photos render.
      expect(html).toContain("Fixture prose content.");
      expect(html).toContain("Fixture client logos.");
      expect(html).toContain("Fixture client gallery content.");
      expect(html).toContain("Fixture client logo");
      expect(html).toContain("Fixture client card");
    });

    test("publish into the empty collection lands in the sitemap", async () => {
      const id = await createPost("e2e-post");
      await publishEntry("blog", id);
      expect(await sitemapPaths(originOf())).toContain("/blog/e2e-post");
    });

    test("non-self canonical posts drop out; self-canonical post stays", async () => {
      const origin = originOf();
      const canonicalId = await createPost("e2e-canonical", {
        canonical: "https://elsewhere.example/blog/e2e-canonical?view=print",
      });
      await publishEntry("blog", canonicalId);
      const selfId = await createPost("e2e-self", {
        canonical: `${origin}/blog/e2e-self`,
      });
      await publishEntry("blog", selfId);
      const queryId = await createPost("e2e-query", {
        canonical: `${origin}/blog/e2e-query?view=print`,
      });
      await publishEntry("blog", queryId);

      const paths = await sitemapPaths(origin);
      expect(paths).not.toContain("/blog/e2e-canonical");
      expect(paths).toContain("/blog/e2e-self");
      expect(paths).not.toContain("/blog/e2e-query");
      expect(paths).toContain("/blog/e2e-post");

      // Both pages still serve; each head names its explicit canonical.
      const canonicalPage = await (await fetch(`${origin}/blog/e2e-canonical`)).text();
      expect(canonicalPage).toContain(
        '<link rel="canonical" href="https://elsewhere.example/blog/e2e-canonical?view=print"',
      );
      const selfPage = await (await fetch(`${origin}/blog/e2e-self`)).text();
      expect(selfPage).toContain(`<link rel="canonical" href="${origin}/blog/e2e-self"`);
      const queryPage = await (await fetch(`${origin}/blog/e2e-query`)).text();
      expect(queryPage).toContain(`<link rel="canonical" href="${origin}/blog/e2e-query?view=print"`);
    });

    test("noindex write and family-entry delete update the sitemap", async () => {
      const northTown = await contentGet("locations", "north-town");
      await seoPut("locations", northTown.id, {
        noIndex: true,
        canonical: `${originOf()}/locations/north-town`,
      });

      const southTown = await contentGet("locations", "south-town");
      const del = await fetch(`${originOf()}/_emdash/api/content/locations/${southTown.id}`, {
        method: "DELETE",
        headers: authHeaders(),
      });
      expect(del.status).toBe(200);

      const paths = await sitemapPaths(originOf());
      expect(paths).toContain("/blog/e2e-post");
      expect(paths).not.toContain("/locations/south-town");
      expect(paths).not.toContain("/locations/north-town");
    });

    test("noindex on about and home drops them from the sitemap", async () => {
      const about = await contentGet("pages", "about");
      await seoPut("pages", about.id, { noIndex: true });
      const home = await contentGet("pages", "home");
      await seoPut("pages", home.id, { noIndex: true });

      // The pages still serve; noindex only removes them from the map.
      expect((await fetch(`${originOf()}/about`)).status).toBe(200);
      expect((await fetch(`${originOf()}/`)).status).toBe(200);

      const paths = await sitemapPaths(originOf());
      expect(paths).not.toContain("/about");
      expect(paths).not.toContain("/");
      expect(paths).toContain("/spring-sale");
      expect(paths).toContain("/blog/e2e-post");
    });

    test("hyphenated offer slug resolves through entryIds", async ({ request }) => {
      expect(toSchemaSlug("spring-sale")).toBe("spring_sale");
      // The committed file holds placeholders; the run recorded the real IDs.
      expect(committedEntryIds.home).toContain("ULID_RECORDED_AFTER_SETUP");
      expect(committedEntryIds.offers[toSchemaSlug("spring-sale")]).toContain(
        "ULID_RECORDED_AFTER_SETUP",
      );
      expect(recordedEntryIds?.offers[toSchemaSlug("spring-sale")]).toMatch(/^[0-9A-Z]{26}$/);
      expect(recordedEntryIds?.home).toMatch(/^[0-9A-Z]{26}$/);
      expect(recordedEntryIds?.site).toBe("site:main");
      const res = await request.get(`${originOf()}/spring-sale`);
      expect(res.status()).toBe(200);
      expect(await res.text()).toContain("Spring Sale headline");
    });

    test("unknown URLs return the site's real 404 page", async ({ request }) => {
      for (const route of ["/no-such-page", "/locations/nowhere", "/spring-sale/v/nope", "/home", "/locations/nowhere/unmapped"]) {
        const res = await request.get(`${originOf()}${route}`);
        expect(res.status(), route).toBe(404);
        const body = await res.text();
        // The site's 404 page, not a plain-text body: robots noindex, the
        // 404 copy and the rendered chrome.
        expect(body, route).toContain('<meta name="robots" content="noindex"');
        expect(body, route).toContain("Page not found");
        expect(body, route).toContain("<header");
      }

      // static-head-and-urls: north-town is still noindexed from the earlier
      // sitemap test; its head carries the static-kit form — robots noindex
      // and no canonical. The earlier expectation of "noindex, nofollow"
      // plus canonical is outdated by that decision.
      const page = await (await fetch(`${originOf()}/locations/north-town`)).text();
      expect(page).toContain('<meta name="robots" content="noindex"');
      expect(page).not.toContain('rel="canonical"');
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
