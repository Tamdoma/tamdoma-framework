/**
 * Sitemap route (src/pages/sitemap.xml.ts).
 *
 * One flat urlset: every published, indexable entry of every routable SEO
 * collection at its resolved URL, the recorded home entry at "/", then
 * the static code routes from static-routes.json. Routable collections
 * are read from _emdash_collections through getDb() (never the
 * request-locals db handle, which anonymous visitors do not get). Each
 * collection is walked in cursor pages; buildSitemapUrls throws
 * SITEMAP_PARTIAL_WALK when a walk comes back short of the collection's
 * published count. Entry paths resolve from route-collections.json, the
 * served-route record the conversion wrote; a collection absent from the
 * record emits no URLs. Noindex entries are dropped from the walked pages by
 * an _emdash_seo ID lookup batched with the counts: the list loader
 * never selects _emdash_seo (the SEO fold runs on the single-entry path
 * only), so walked data.seo is always absent and the builder's own
 * noindex check cannot fire. The same lookup carries seo_canonical, and
 * walked entries whose explicit canonical names a URL different from
 * the one rendered here drop out too (trailing-slash-insensitive on
 * origin+pathname; self-canonical entries stay). The response is tagged
 * with every walked collection's cache hint, empty ones included, so a
 * first publish purges the sitemap.
 */

import type { APIRoute } from "astro";
import { getEmDashCollection } from "emdash";
import { getDb } from "emdash/runtime";
import { sql } from "kysely";

import entryIds from "../emdash/entry-ids.json";
import routeCollections from "../emdash/route-collections.json";
// The build record write-profile.ts writes before the build; it always
// matches the contract shape ({ version, trailing_slash, title_form }) and
// only trailing_slash is read here: always-slash locs carry the slash.
import staticBuild from "../emdash/static-build.json";
import {
  buildSitemapUrls,
  entryPattern,
  isCanonicalLocal,
  renderUrlset,
  sitemapCacheHint,
  type CollectionPage,
  type RouteCollectionsRecord,
  type SitemapEntry,
} from "../emdash/sitemap-builder";
import staticRoutesJson from "../emdash/static-routes.json";

const PAGE_LIMIT = 200;

/**
 * Keyset walk of one collection, one chunk per getEmDashCollection page.
 * Recursion keeps the loader call out of any loop or map callback (the
 * query checker's FETCH_IN_LOOP rule). Each chunk carries the
 * collection's published count as expectedCount so the builder can fail
 * a partial listing.
 */
async function walkCollection(
  collection: string,
  expectedCount: number,
  cursor?: string,
): Promise<CollectionPage[]> {
  const result = await getEmDashCollection(collection, {
    limit: PAGE_LIMIT,
    status: "published",
    ...(cursor === undefined ? {} : { cursor }),
  });
  if (result.error) throw result.error;
  // The loader's ContentEntry carries the system fields on data; the
  // builder only reads id/slug/status/seo.
  const page: CollectionPage = {
    collection,
    hint: result.cacheHint,
    expectedCount,
    entries: result.entries as unknown as SitemapEntry[],
  };
  if (result.nextCursor === undefined) return [page];
  return [page, ...(await walkCollection(collection, expectedCount, result.nextCursor))];
}

/** Canonical path for one entry, resolved from the served-route record. */
function resolveEntryPath(
  record: RouteCollectionsRecord,
  collection: string,
  entry: SitemapEntry,
): string | null {
  const slug = entry.data.slug;
  if (typeof slug !== "string" || slug.length === 0) return null;
  // Patterns with tokens this route does not resolve (e.g. {year}) are
  // non-canonical here and drop out of the sitemap.
  return entryPattern(record, collection, slug);
}

export const GET: APIRoute = async (context) => {
  const db = await getDb();

  const collections = await db
    .selectFrom("_emdash_collections")
    .select("slug")
    .where("has_seo", "=", 1)
    .where("routable", "=", 1)
    .execute();

  // Published count per collection feeds expectedCount so a short walk
  // fails SITEMAP_PARTIAL_WALK instead of publishing a partial map.
  // Noindex content IDs are batched here: _emdash_seo is never selected
  // on the list path, so walked entries carry no data.seo and this set
  // is the only noindex signal the sitemap can act on.
  const counts = await Promise.all(
    collections.map(async (col) => {
      const [countResult, seoResult] = await Promise.all([
        sql<{ total: number }>`
          SELECT COUNT(*) AS total
          FROM ${sql.ref(`ec_${col.slug}`)} AS c
          WHERE c.status = 'published'
          AND c.deleted_at IS NULL
        `.execute(db),
        sql<{ content_id: string; seo_no_index: number; seo_canonical: string | null }>`
          SELECT content_id, seo_no_index, seo_canonical FROM _emdash_seo
          WHERE collection = ${col.slug}
        `.execute(db),
      ]);
      return {
        slug: col.slug,
        total: Number(countResult.rows[0]?.total ?? 0),
        noindexIds: new Set(
          seoResult.rows.filter((row) => row.seo_no_index === 1).map((row) => row.content_id),
        ),
        canonicalById: new Map(
          seoResult.rows
            .filter((row) => row.seo_canonical !== null)
            .map((row) => [row.content_id, row.seo_canonical as string]),
        ),
      };
    }),
  );

  const pages = (
    await Promise.all(
      collections.map((col) => {
        const expectedCount =
          counts.find((row) => row.slug === col.slug)?.total ?? 0;
        return walkCollection(col.slug, expectedCount);
      }),
    )
  ).flat();

  const record = routeCollections as RouteCollectionsRecord;

  const origin = context.site?.origin;
  if (!origin) {
    // astro.config.mjs always sets site via site-url.cjs; a missing value
    // means the config pattern was edited.
    throw new Error("sitemap.xml: Astro.site is unset");
  }

  // Drop noindex and canonical-divergent entries before buildSitemapUrls
  // and subtract each collection's dropped count from its pages'
  // expectedCount so SITEMAP_PARTIAL_WALK still compares walked entries
  // against the indexable published total. An explicit canonical that
  // does not name the URL this sitemap renders (home mapped to "/", the
  // resolved pattern path otherwise) drops the entry; self-canonical and
  // canonical-free entries stay.
  const dropped = new Map<string, number>();
  for (const page of pages) {
    const row = counts.find((r) => r.slug === page.collection);
    const kept = page.entries.filter((entry) => {
      if (row?.noindexIds.has(entry.data.id)) return false;
      const canonical = row?.canonicalById.get(entry.data.id);
      if (canonical === undefined) return true;
      const rendered =
        entry.data.id === entryIds.home
          ? "/"
          : resolveEntryPath(record, page.collection, entry);
      return rendered !== null && isCanonicalLocal(canonical, origin, rendered);
    });
    dropped.set(
      page.collection,
      (dropped.get(page.collection) ?? 0) + page.entries.length - kept.length,
    );
    page.entries = kept;
  }
  for (const page of pages) {
    page.expectedCount -= dropped.get(page.collection) ?? 0;
  }

  const urls = buildSitemapUrls(
    pages,
    (collection, entry) => resolveEntryPath(record, collection, entry),
    // Noindex retained rows leave the sitemap: build-seed records them
    // beside routes; older records carry no key and filter nothing.
    staticRoutesJson.routes.filter(
      (route) => !((staticRoutesJson as { noindex?: string[] }).noindex ?? []).includes(route),
    ),
    entryIds.home,
    (staticBuild as { trailing_slash: string }).trailing_slash,
  );

  context.cache.set(sitemapCacheHint(pages));

  return new Response(renderUrlset(urls, origin), {
    headers: { "Content-Type": "application/xml" },
  });
};
