/// <reference types="@cloudflare/workers-types" />
/**
 * EmDash cache provider (src/emdash/cache-provider.ts in the project).
 *
 * Registered in astro.config.mjs as the cache provider under the name
 * "cloudflare" so the adapter still turns Workers Cache on. Wraps the stock
 * @astrojs/cloudflare provider: setHeaders is the stock implementation
 * unchanged; invalidate adds the refusal log the stock provider drops.
 *
 * Cloudflare can refuse a purge without throwing (rate budget shared by
 * every site on the account: {"success":false,"errors":[...]}). The stock
 * provider drops that result, so an editor's save succeeds while pages
 * stay silently stale. This invalidate writes exactly one structured
 * console.error, a single object carrying message, tags and the
 * result's errors, on a resolved result that does not report success —
 * the shape may drift upstream, so the guard reads the negative, never a
 * strict false or an error code. It never throws on a refusal and
 * never retries: the purge budget is shared account-wide, so a retry
 * spends tokens sibling sites need, and expiry already bounds staleness.
 * A purge that rejects passes through unchanged, exactly as with the
 * stock provider. A runtime without cache.purge at all (workerd in
 * local mode, where no edge cache exists to purge) logs once per
 * invalidation and continues.
 */

import stockFactory from "@astrojs/cloudflare/cache/provider";
import { collectInvalidationTags } from "astro/cache/provider-utils";
import type { CacheProvider, CacheProviderFactory, InvalidateOptions } from "astro";

const factory: CacheProviderFactory = (config) => {
  const stock: CacheProvider = stockFactory(config);
  return {
    name: "cloudflare",
    setHeaders: stock.setHeaders,
    async invalidate(options: InvalidateOptions): Promise<void> {
      const { cache } = await import("cloudflare:workers");
      const tags: string[] = collectInvalidationTags(options);
      if (tags.length > 0) {
        if (typeof cache.purge !== "function") {
          console.error({ message: "Cloudflare cache purge unavailable in this runtime", tags });
          return;
        }
        const result: unknown = await cache.purge({ tags });
        if (result !== null && typeof result === "object" && (result as { success?: unknown }).success !== true) {
          console.error({ message: "Cloudflare cache purge refused", tags, errors: (result as { errors?: unknown }).errors });
        }
      }
    },
  };
};

export default factory;
