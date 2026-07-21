# Seeded Issue

## User Intent Snapshot

Mockups are shared with clients as a review URL on the Lens mockup host. The operator wants a redeploy of a corrected mockup to reach anyone who opens or reloads that URL — including a client who saw an earlier build — on a normal load, with no hard reload, private window, or manual cache-bypass. A shared review link must render the current build the first time and after every redeploy.

## Observed Symptom

After a corrected build is uploaded, a returning viewer still sees the previous (broken) build on a normal reload; only a hard reload (cache-bypass) shows the fix. Because a redeploy replaces content-hashed CSS/JS and the host prunes the old hashes, the stale cached HTML points at assets that no longer exist, so the page renders unstyled/broken rather than merely out of date. In-page navigation compounds this: the client-side router fetches inner pages over HTTP and reuses cached copies, so stale pages persist across a browsing session.

## Expected Behavior

A normal reload — and normal in-site navigation — reflects the latest uploaded build to every viewer, including one with a prior cached visit, without a hard reload. Content-hashed assets may stay long-cached; the HTML entry documents must revalidate so a redeploy is picked up immediately.

## Violated Intent

The mockup host serves review HTML with a short but non-revalidating cache policy: a small `max-age` and **no validator token** (`ETag`/`Last-Modified`). Within that window a browser reuses its cached copy without contacting the server; with no validator it cannot make a conditional request either. Nothing in the publish/upload path can influence these response headers — the serving layer owns them — so a returning viewer is served a stale document that a redeploy does not reach until the window lapses or the cache is bypassed. The promise "the shared URL shows the current build" is not honored on re-visit.

## Why This Is Systemic

This is not specific to one page or one client. It is a property of how the host serves every review artifact: HTML is cached without a revalidation mechanism, and the publish pipeline has no lever to change that. Every redeploy of any mockup reproduces the same window in which returning viewers — the exact audience a review link is for — see a stale, and often hard-broken, build. The failure is structural to the serving contract, not incidental to a particular build.

## Broken Systemic Contract

"A redeploy of a mockup is reflected to a returning reviewer on a normal reload of the shared URL."

This is false because review HTML is served with a short, validator-less cache and no serve-time revalidation, while the publish path exposes no way to set cache headers — so a returning browser answers from its own stale cache instead of fetching the redeployed build.

## Scope Of The Problem

- Every mockup served from the host is affected on re-visit after any redeploy, for the duration of the HTML cache window.
- The impact is amplified into a hard break (not a soft staleness) because the exact-mirror upload prunes superseded content-hashed assets, leaving cached HTML referencing files that are gone.
- Client-side routed navigation propagates the stale copy across a session, so a single cached entry can taint multiple pages until each is individually cache-bypassed.
- First-time viewers with no prior cache are unaffected; the defect is confined to returning viewers within the cache window.

## Recommended Direction

The correction belongs at the **serving layer**, because the publish/upload path has no honest lever over response headers and client-side cache hints (`<meta http-equiv>`) are ignored by browsers for document caching. Direction:

- Serve **HTML** with a revalidating policy — `Cache-Control: no-cache` (or `max-age=0, must-revalidate`) plus an `ETag`/`Last-Modified` validator — so every load revalidates and a redeploy is picked up on the next normal reload.
- Keep **content-hashed assets** (`/_astro/*` and equivalents) on a long/immutable cache; their names change when their bytes change, so they never need revalidation and stay fast.
- Optionally, retain a short grace window of superseded hashed assets after a mirror, so any HTML still in flight during a redeploy degrades to old-but-styled rather than hard-broken.

This is a sibling of the base-path resolution seed (`mockup-subpath-base.md`): both are gaps in the same Lens serving/publish contract and are best planned together, but they fail different promises (freshness here vs. URL resolution there) and are independently fixable. The ownership question this seed resolves is where HTML cache policy is set and validated for shared review artifacts.

## Acceptance Criteria

- Review HTML is served with a revalidation mechanism (`no-cache`/`must-revalidate` plus a validator) so a returning viewer's normal reload reflects the latest upload.
- Content-hashed assets retain long/immutable caching; a redeploy does not force re-download of unchanged assets.
- After a redeploy, a browser holding a prior visit shows the new build on a normal reload and normal in-site navigation, with no hard reload, private window, or query-string trick required.
- A returning-viewer verification confirms a redeploy is reflected across a representative multi-page build on ordinary reloads.
- Production serving at root (`/`) is unaffected.

## Constraints And Exclusions

- **Excluded — base-path/URL resolution.** The JS-emitted-URL resolution gap is a distinct systemic contract tracked in `mockup-subpath-base.md`; do not fold it into this cache issue.
- **Excluded — the missing `images/shared/why-choose-us.jpg` asset.** A separate missing-file content defect on a correct path, unrelated to caching.
- **Excluded — client-side cache hints as the fix.** `<meta http-equiv="Cache-Control">`/`Pragma` are unreliable and browser-ignored for document caching; they must not be treated as the remedy.
- Must not weaken caching of content-hashed assets (no blanket `no-cache` across all responses).
- Must not regress root-served production builds.

## Sanitized Evidence Summary

A corrected build was uploaded and confirmed served fresh to a cache-cold request, yet a returning browser continued to render the prior build on a normal reload and only showed the fix after a cache-bypass. Inspection of the served responses showed review HTML carrying a short `max-age` with no `ETag`/`Last-Modified` validator, and the publish/upload path exposes no cache-header control. Because superseded content-hashed assets are pruned on the exact-mirror upload, the stale cached HTML referenced assets that no longer existed, turning staleness into a hard render break. The freshness contract for shared review URLs is therefore broken on re-visit, independent of the separately-tracked URL-resolution gap.

## Grounding Anchors

- `integrations/lens/README.md`
- `scripts/build-mockup.ts`
- `src/layouts/BaseLayout.astro`
- `.claude/docs/reference-index.md`

## Doc/Code Tensions

- `integrations/lens/README.md` documents the "Publishing Mockups" serving contract (extension allowlist, exact-mirror prune, serving under `/<client_slug>/`) but does not specify a cache-control or revalidation policy for served HTML, and the integration exposes no cache-header control. The observed short, validator-less `max-age` on served HTML is consistent with the docs' silence on caching — the gap is an unspecified/uncovered serving policy rather than a doc-vs-code contradiction. No direct divergence observed.
