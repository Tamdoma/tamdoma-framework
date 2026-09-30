import { expect, test } from "bun:test";
import {
  buildSitemapUrls,
  isCanonicalLocal,
  renderUrlset,
  sitemapCacheHint,
  type CollectionPage,
  type SitemapEntry,
} from "../../kit/emdash/sitemap-builder";

const entry = (over: Record<string, unknown> = {}): SitemapEntry => ({
  id: String(over.slug ?? "entry"),
  data: { id: `ulid-${String(over.slug ?? "entry")}`, slug: "entry", status: "published", ...over },
});

const resolver = (collection: string, e: SitemapEntry): string | null =>
  `/${collection}/${e.data.slug}`;

const collectionPage = (
  entries: SitemapEntry[],
  collection = "pages",
  expectedCount = 0,
): CollectionPage => ({
  collection,
  hint: { tags: [collection] },
  expectedCount,
  entries,
});

test("a full paged walk of 5 entries at page size 2 passes", () => {
  const five = Array.from({ length: 5 }, (_, i) =>
    entry({ id: `s${i}`, slug: `s${i}` }),
  );
  const pages: CollectionPage[] = [
    collectionPage(five.slice(0, 2), "posts"),
    collectionPage(five.slice(2, 4), "posts"),
    collectionPage(five.slice(4), "posts"),
  ];
  const urls = buildSitemapUrls(pages, resolver, [], "ulid-nope");
  expect(urls).toHaveLength(5);
  expect(urls[0]).toBe("/posts/s0");
});

test("a walk that stops before expectedCount throws SITEMAP_PARTIAL_WALK", () => {
  const pages: CollectionPage[] = [
    collectionPage([entry({ slug: "a" }), entry({ slug: "b" })], "posts", 5),
    collectionPage([entry({ slug: "c" }), entry({ slug: "d" })], "posts", 5),
  ];
  expect(() => buildSitemapUrls(pages, resolver, [], "x")).toThrow(/^SITEMAP_PARTIAL_WALK/);
});

test("draft entries are dropped", () => {
  const pages = [collectionPage([entry({ slug: "ok" }), entry({ slug: "no", status: "draft" })])];
  expect(buildSitemapUrls(pages, resolver, [], "x")).toEqual(["/pages/ok"]);
});

test("entries of the site collection are dropped", () => {
  const pages = [
    { collection: "site", hint: { tags: ["site"] }, expectedCount: 1, entries: [entry()] },
    collectionPage([entry({ slug: "ok" })]),
  ];
  expect(buildSitemapUrls(pages, resolver, [], "x")).toEqual(["/pages/ok"]);
});

test("noindex entries are dropped", () => {
  const pages = [
    collectionPage([entry({ slug: "ok" }), entry({ slug: "hidden", seo: { noIndex: true } })]),
  ];
  expect(buildSitemapUrls(pages, resolver, [], "x")).toEqual(["/pages/ok"]);
});

test("entries the resolver returns null for are dropped", () => {
  const partial = (_c: string, e: SitemapEntry): string | null =>
    e.data.slug === "ok" ? "/ok" : null;
  const pages = [collectionPage([entry({ slug: "ok" }), entry({ slug: "off" })])];
  expect(buildSitemapUrls(pages, partial, [], "x")).toEqual(["/ok"]);
});

test("the entry whose data.id is homeId maps to /", () => {
  const pages = [collectionPage([entry({ slug: "home", id: "ulid-home" }), entry({ slug: "about" })])];
  const urls = buildSitemapUrls(pages, resolver, [], "ulid-home");
  expect(urls).toEqual(["/", "/pages/about"]);
});

test("static code routes are appended", () => {
  const pages = [collectionPage([entry({ slug: "about" })])];
  const urls = buildSitemapUrls(pages, resolver, ["/products", "/categories/x"], "x");
  expect(urls).toEqual(["/pages/about", "/products", "/categories/x"]);
});

test("isCanonicalLocal: a canonical that names the rendered URL stays", () => {
  const origin = "http://127.0.0.1:4321";
  expect(isCanonicalLocal("http://127.0.0.1:4321/blog/a", origin, "/blog/a")).toBe(true);
  expect(isCanonicalLocal("http://127.0.0.1:4321/", origin, "/")).toBe(true);
});

test("isCanonicalLocal: trailing-slash variants compare equal", () => {
  const origin = "http://127.0.0.1:4321";
  expect(isCanonicalLocal("http://127.0.0.1:4321/blog/a/", origin, "/blog/a")).toBe(true);
  expect(isCanonicalLocal("http://127.0.0.1:4321/blog/a", origin, "/blog/a/")).toBe(true);
  expect(isCanonicalLocal("http://127.0.0.1:4321/", origin, "/")).toBe(true);
});

test("isCanonicalLocal: a canonical pointing elsewhere drops", () => {
  const origin = "http://127.0.0.1:4321";
  // different path, different origin, different scheme, malformed value
  expect(isCanonicalLocal("http://127.0.0.1:4321/blog/b", origin, "/blog/a")).toBe(false);
  expect(isCanonicalLocal("https://elsewhere.example/blog/a", origin, "/blog/a")).toBe(false);
  expect(isCanonicalLocal("https://127.0.0.1:4321/blog/a", origin, "/blog/a")).toBe(false);
  expect(isCanonicalLocal(":::bad", origin, "/blog/a")).toBe(false);
});

test("isCanonicalLocal: query-different canonical drops, query-equal stays", () => {
  const origin = "https://site.example";
  expect(isCanonicalLocal("https://site.example/about?view=print", origin, "/about")).toBe(false);
  expect(isCanonicalLocal("https://site.example/about?view=print", origin, "/about?view=print")).toBe(true);
  expect(isCanonicalLocal("https://site.example/about?view=print", origin, "/about?view=other")).toBe(false);
});

test("isCanonicalLocal: hash-only difference stays", () => {
  const origin = "https://site.example";
  expect(isCanonicalLocal("https://site.example/about#section", origin, "/about")).toBe(true);
  expect(isCanonicalLocal("https://site.example/about", origin, "/about#section")).toBe(true);
  expect(isCanonicalLocal(
    "https://site.example/about?view=print#section",
    origin,
    "/about?view=print",
  )).toBe(true);
});

// Entries with no canonical never reach isCanonicalLocal: the route's
// _emdash_seo map has no row for them, so they stay (e2e-proven).

test("sitemapCacheHint unions every collection hint, empty ones included", () => {
  const pages: CollectionPage[] = [
    { collection: "posts", hint: { tags: ["posts", "posts:b2"] }, expectedCount: 0, entries: [] },
    { collection: "empty", hint: { tags: ["empty"] }, expectedCount: 0, entries: [] },
    { collection: "site", hint: { tags: ["site"] }, expectedCount: 0, entries: [] },
  ];
  expect(sitemapCacheHint(pages)).toEqual({ tags: ["posts", "posts:b2", "empty", "site"] });
});

test("renderUrlset renders a flat urlset at the origin", () => {
  const xml = renderUrlset(["/", "/posts/a"], "http://127.0.0.1:4321");
  expect(xml).toContain("<urlset");
  expect(xml).toContain("<loc>http://127.0.0.1:4321/</loc>");
  expect(xml).toContain("<loc>http://127.0.0.1:4321/posts/a</loc>");
});
