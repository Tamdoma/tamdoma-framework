/**
 * Pure sitemap assembly (seo-surfaces 1a).
 * Copied into consumer projects at src/emdash/sitemap-builder.ts.
 * The route pattern walks each routable SEO collection with
 * getEmDashCollection in cursor pages; every chunk lands here as one
 * CollectionPage carrying the collection's published expectedCount.
 */

export interface SitemapCacheHint {
  tags?: string[];
}

/** Loader-shaped entry: data carries the system fields plus the seo fold. */
export interface SitemapEntry {
  id: string;
  data: {
    id: string;
    slug: string;
    status: string;
    seo?: { noIndex?: boolean } | null;
    [key: string]: unknown;
  };
}

export interface CollectionPage {
  collection: string;
  hint: SitemapCacheHint;
  expectedCount: number;
  entries: SitemapEntry[];
}

/** Resolves one entry to its canonical path, or null when non-canonical. */
export type SitemapResolver = (collection: string, entry: SitemapEntry) => string | null;

/**
 * Flat URL list for /sitemap.xml. Drafts, noindex entries and entries whose
 * resolver returns null are dropped; the `site` collection never lists. The
 * entry whose data.id is homeId maps to "/". Static code routes append last.
 * A collection returning fewer entries than expectedCount throws
 * SITEMAP_PARTIAL_WALK instead of publishing a partial map. On an
 * always-slash static build (trailingSlash "always") every emitted path
 * other than "/" gains the trailing slash; any other policy emits the
 * paths exactly as resolved.
 */
export function buildSitemapUrls(
  pages: readonly CollectionPage[],
  resolver: SitemapResolver,
  staticRoutes: readonly string[],
  homeId: string,
  trailingSlash?: string,
): string[] {
  const urls: string[] = [];
  const walked = new Map<string, number>();
  const expected = new Map<string, number>();
  for (const page of pages) {
    walked.set(page.collection, (walked.get(page.collection) ?? 0) + page.entries.length);
    expected.set(page.collection, Math.max(expected.get(page.collection) ?? 0, page.expectedCount));
  }
  for (const [collection, total] of expected) {
    const count = walked.get(collection) ?? 0;
    if (count < total) {
      throw new Error(
        `SITEMAP_PARTIAL_WALK: collection "${collection}" returned ${count} of ${total} expected entries`,
      );
    }
  }
  for (const page of pages) {
    if (page.collection === "site") continue;
    for (const item of page.entries) {
      if (item.data.status !== "published") continue;
      if (item.data.seo?.noIndex === true) continue;
      if (item.data.id === homeId) {
        urls.push("/");
        continue;
      }
      const resolved = resolver(page.collection, item);
      if (resolved === null) continue;
      urls.push(resolved);
    }
  }
  urls.push(...staticRoutes);
  if (trailingSlash === "always") {
    return urls.map((path) => (path !== "/" && !path.endsWith("/") ? path + "/" : path));
  }
  return urls;
}

const stripTrailingSlash = (pathname: string): string =>
  pathname !== "/" && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;

/**
 * True when the entry's explicit canonical names the URL this sitemap
 * renders for it: same origin, same trailing-slash-normalized pathname,
 * and same query string; the hash is ignored. A canonical pointing
 * elsewhere (another origin, path, or query, or an unparseable value)
 * returns false and the route drops the walked entry. Entries with no
 * canonical never reach this check.
 */
export function isCanonicalLocal(canonical: string, origin: string, path: string): boolean {
  let canonicalUrl: URL;
  let expectedUrl: URL;
  try {
    canonicalUrl = new URL(canonical, origin);
    expectedUrl = new URL(path, origin);
  } catch {
    return false;
  }
  return (
    canonicalUrl.origin === origin &&
    stripTrailingSlash(canonicalUrl.pathname) === stripTrailingSlash(expectedUrl.pathname) &&
    canonicalUrl.search === expectedUrl.search
  );
}

/** Union of every walked collection's tags, empty collections included. */
export function sitemapCacheHint(pages: readonly CollectionPage[]): SitemapCacheHint {
  const tags = new Set<string>();
  for (const page of pages) {
    for (const tag of page.hint.tags ?? []) tags.add(tag);
  }
  return { tags: [...tags] };
}

const XML_ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&apos;",
};

const escapeXml = (value: string): string => value.replace(/[&<>"']/g, (c) => XML_ESCAPES[c] ?? c);

/** One flat urlset of absolute locs at the given origin. */
export function renderUrlset(urls: readonly string[], origin: string): string {
  const items = urls.map((path) => `  <url><loc>${escapeXml(origin + path)}</loc></url>`);
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...items,
    "</urlset>",
  ].join("\n");
}

/** Served-route record written by the conversion: parent path -> candidates. */
export interface RouteCollectionsRecord {
  parents: Record<string, Array<{ collection: string; pattern: string }>>;
}

/** The collection's literal pattern, {slug} filled, or null for a non-canonical token. */
export function entryPattern(
  record: RouteCollectionsRecord,
  collection: string,
  slug: string,
): string | null {
  for (const candidates of Object.values(record.parents)) {
    for (const candidate of candidates) {
      if (candidate.collection !== collection) continue;
      const path = candidate.pattern.replaceAll("{slug}", slug);
      return path.includes("{") ? null : path;
    }
  }
  return null;
}
