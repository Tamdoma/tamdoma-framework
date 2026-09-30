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
 * published count. Noindex entries are dropped from the walked pages by
 * an _emdash_seo ID lookup batched with the counts: the list loader
 * never selects _emdash_seo (the SEO fold runs on the single-entry path
 * only), so walked data.seo is always absent and the builder's own
 * noindex check cannot fire. The response is tagged with every walked
 * collection's cache hint, empty ones included, so a first publish
 * purges the sitemap.
 */

import type { APIRoute } from "astro";
import { getEmDashCollection } from "emdash";
import { getDb } from "emdash/runtime";
import { sql } from "kysely";

import entryIds from "../emdash/entry-ids.json";
import {
  buildSitemapUrls,
  renderUrlset,
  sitemapCacheHint,
  type CollectionPage,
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

/** Canonical path for one entry, or null when it is non-canonical. */
function resolveEntryPath(
  urlPattern: string | null,
  collection: string,
  entry: SitemapEntry,
): string | null {
  const slug = entry.data.slug;
  if (typeof slug !== "string" || slug.length === 0) return null;
  const pattern = urlPattern ?? `/${collection}/{slug}`;
  const path = pattern.replaceAll("{slug}", slug);
  // Patterns with tokens this route does not resolve (e.g. {year}) are
  // non-canonical here and drop out of the sitemap.
  return path.includes("{") ? null : path;
}

export const GET: APIRoute = async (context) => {
  const db = await getDb();

  const collections = await db
    .selectFrom("_emdash_collections")
    .select(["slug", "url_pattern"])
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
      const [countResult, noindexResult] = await Promise.all([
        sql<{ total: number }>`
          SELECT COUNT(*) AS total
          FROM ${sql.ref(`ec_${col.slug}`)} AS c
          WHERE c.status = 'published'
          AND c.deleted_at IS NULL
        `.execute(db),
        sql<{ content_id: string }>`
          SELECT content_id FROM _emdash_seo
          WHERE collection = ${col.slug} AND seo_no_index = 1
        `.execute(db),
      ]);
      return {
        slug: col.slug,
        total: Number(countResult.rows[0]?.total ?? 0),
        noindexIds: new Set(noindexResult.rows.map((row) => row.content_id)),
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

  const patterns = new Map(
    collections.map((col) => [col.slug, col.url_pattern] as const),
  );

  // Drop noindex entries before buildSitemapUrls and subtract each
  // collection's dropped count from its pages' expectedCount so
  // SITEMAP_PARTIAL_WALK still compares walked entries against the
  // indexable published total.
  const dropped = new Map<string, number>();
  for (const page of pages) {
    const ids = counts.find((row) => row.slug === page.collection)?.noindexIds;
    const kept = page.entries.filter((entry) => !ids?.has(entry.data.id));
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
    (collection, entry) =>
      resolveEntryPath(patterns.get(collection) ?? null, collection, entry),
    staticRoutesJson.routes,
    entryIds.home,
  );

  context.cache.set(sitemapCacheHint(pages));

  const origin = context.site?.origin;
  if (!origin) {
    // astro.config.mjs always sets site via site-url.cjs; a missing value
    // means the config pattern was edited.
    throw new Error("sitemap.xml: Astro.site is unset");
  }

  return new Response(renderUrlset(urls, origin), {
    headers: { "Content-Type": "application/xml" },
  });
};
