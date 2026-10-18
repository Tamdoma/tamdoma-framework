/**
 * offer-routes.ts -- one owner for an offer's route files, shared by
 * write-profile (first offer, flat shape) and add-offer (index shape).
 * Route files come from the kit offer patterns with [OFFER_SLUG] filled and
 * the site URL pinned to the static build origin. Both shapes serve the same
 * URLs: flat writes src/pages/<slug>.astro, index writes
 * src/pages/<slug>/index.astro. The variant route is
 * src/pages/<slug>/v/[variant].astro in both.
 */

import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const KIT_EMDASH = path.join(path.dirname(fileURLToPath(new URL(import.meta.url))), "..", "..", "..", "dev-build-astro", "kit", "emdash");

export type OfferRouteShape = "flat" | "index";

export interface OfferRouteInput {
  slug: string;
  shape: OfferRouteShape;
  staticOrigin: string | null;
  /** Project-relative paths of the offer's page files that exist now; only these can appear in `deletes`. */
  existingFiles?: readonly string[];
}

export interface OfferRouteWrites {
  /** Project-relative path to file content, route file first then variant route. */
  writes: ReadonlyMap<string, string>;
  /** The two astro.config.mjs routeRules lines. */
  routeRules: readonly string[];
  /** Existing static page files to delete. A path can also be in `writes`: delete first, then write. */
  deletes: readonly string[];
}

export function escapeJsString(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

/** Replaces the pattern's siteUrl expression with the static build origin. */
export function pinSiteUrl(source: string, staticOrigin: string | null): string {
  const replacement =
    staticOrigin === null
      ? "Astro.site?.origin"
      : "'" + escapeJsString(staticOrigin) + "'";
  return source.replaceAll("siteUrl: Astro.site?.origin", "siteUrl: " + replacement);
}

const kit = (name: string): string => readFileSync(path.join(KIT_EMDASH, name), "utf8");

export function offerRouteWrites(input: OfferRouteInput): OfferRouteWrites {
  const { slug, shape, staticOrigin } = input;
  const route = pinSiteUrl(kit("pattern-emdash-offer-route.astro"), staticOrigin).replaceAll("[OFFER_SLUG]", slug);
  const routeFile = shape === "flat" ? path.join("src", "pages", slug + ".astro") : path.join("src", "pages", slug, "index.astro");
  const variantFile = path.join("src", "pages", slug, "v", "[variant].astro");
  const writes = new Map<string, string>([
    [
      routeFile,
      shape === "flat"
        ? route
        : route
            .replaceAll('"../emdash/', '"../../emdash/')
            .replaceAll('"../layouts/', '"../../layouts/')
            .replaceAll('"../components/', '"../../components/'),
    ],
    [variantFile, pinSiteUrl(kit("pattern-emdash-offer-variant-route.astro"), staticOrigin).replaceAll("[OFFER_SLUG]", slug)],
  ]);
  const existing = new Set<string>(input.existingFiles ?? []);
  return {
    writes,
    routeRules: [
      "    '/" + slug + "': { maxAge: 300, swr: 86400 }, // offer " + slug,
      "    '/" + slug + "/v/[variant]': { maxAge: 300, swr: 86400 }, // offer " + slug + " variants",
    ],
    deletes: [path.join("src", "pages", slug + ".astro"), path.join("src", "pages", slug, "index.astro"), variantFile].filter((file) => existing.has(file)),
  };
}
