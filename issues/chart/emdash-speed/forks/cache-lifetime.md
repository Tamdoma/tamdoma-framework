# Cache lifetime

## Question
Q1: How long do EmDash pages stay in the edge cache?
- Prove on a throwaway site that each edit type (page, menu, settings, redirect, offer) clears the cached pages it changes, then raise maxAge only for routes whose purge is proven (A,B).
- Raise maxAge to one day or more now, because routes carry cache tags that purge on save (C).

Q2: Is `swr: 86400` kept, removed, or kept only where the provider proves it acts?

### Carries
- Locks: [emdash-cms runtime shape](../../emdash-cms/forks/runtime-shape.md) and its rebuttal [C](../../emdash-cms/slots/runtime-shape-rebuttal-C.md) lines 21-23 (a page without a cache hint stays cached and is never purged).
- Related: [emdash-cms landing hub](../../emdash-cms/forks/landing-hub.md) line 56 (redirect creation did not purge for 78 s), [seo surfaces](../../emdash-cms/forks/seo-surfaces.md) line 38 (settings stale 30 s).

## Findings
- `maxAge: 300, swr: 86400` is set at `dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs:44`, `dev-build-emdash/scripts/write-profile.ts:523,533,544`, `scripts/lib/offer-routes.ts:71-72` and `scripts/add-offer.ts:632`, and tests pin 300 (A,B,C). All must change together (C).
- Live 2026-10-15: uncached GETs 2.25 s and 2.91 s with db.total 1.7 to 2.3 s, cached HIT about 0.2 s (A).
- Cloudflare Cache API: cache is local to one data center, and stale-while-revalidate is not supported with cache.put (https://developers.cloudflare.com/workers/runtime-apis/cache/, read 2026-10-15, A,B). So the kit's swr may not act at all.
- The seed's claim that every save purges is not proven (A,B). A longer lifetime turns a missed purge into a lasting stale page (B).
- Keep browser caching revalidatable and anonymous and private sessions separate (B).
