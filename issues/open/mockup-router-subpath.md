# Seeded Issue

## User Intent Snapshot

Mockups are shared with clients as a review URL on the Lens mockup host, where each build is served under a path prefix (`/<client_slug>/`). The operator wants every internal page to render correctly the first time a reviewer opens or navigates to it — using the site's own in-page navigation — with no hard reload, private window, or manual cache-bypass. The mockup should behave like the real site: click a nav link, land on a fully styled subpage.

## Observed Symptom

On a prefix-served mockup, the entry page renders correctly, but clicking any internal navigation link produces a subpage with **no CSS** — unstyled, visually broken. Only a hard reload (a full document load of the subpage URL) renders it correctly. During the in-page navigation the browser refetches the site's stylesheet, scripts, and fonts from the **host root** (`/_astro/...`) instead of under the prefix (`/<client_slug>/_astro/...`), and every one returns `404`.

## Expected Behavior

Internal navigation resolves all assets under the served prefix and renders each subpage fully styled on the first click — identical to a full page load — without any hard reload or cache trick.

## Violated Intent

The mockup build ships two mechanisms that are mutually incompatible under a path prefix:

- The build rewrites every root-absolute asset reference to a path **relative to its own file** (e.g. `../_astro/app.css`), so the artifact is slug-independent and survives being served under any prefix. This is correct for a full document load, where relative URLs resolve against the served page's own path.
- The layout ships a **client-side router** (view-transition-style navigation) that intercepts internal link clicks, fetches the destination document, and swaps its `<head>` in place instead of doing a full browser navigation. During that swap the browser re-resolves the incoming document's relative asset URLs against the wrong base, dropping the prefix — so they land at the host root and `404`.

Neither the build rewriter nor the host upload gate detects this: both reason about the static text of a single document, while the failure only manifests at runtime, across a client-side navigation between two documents. The result is an **unowned interaction defect**: the relative-path strategy and the client-side router each work in isolation but destroy each other under prefix serving, and nothing in the pipeline reconciles them.

## Why This Is Systemic

This is not specific to one page or one client. The client-side router is a default of the shared layout, and the per-file-relative rewrite is a fixed step of the mockup build. Every mockup produced by this pipeline and served under a prefix inherits both, so every one breaks the same way on internal navigation — the exact interaction a reviewer performs. The one-off appearance ("only the home page works") is a direct consequence of a structural incompatibility baked into the build, not a per-page bug.

## Broken Systemic Contract

"A mockup served under `/<client_slug>/` resolves its assets correctly during the site's own in-page navigation, not only on a full page load."

This is false because the mockup build couples a client-side router (which re-resolves relative URLs against the wrong base on in-page navigation) with a per-file-relative asset-rewrite strategy (which is only correct for full document loads), and no build or upload step reconciles the two.

## Scope Of The Problem

- Every prefix-served mockup from this pipeline is affected on every internal navigation, because both the router and the relative-path rewrite are pipeline defaults.
- The break is a hard one (unstyled page), not a subtle one, because the primary stylesheet itself `404`s.
- It is invisible to a full-page load and to any single-document validation, so it ships silently and only surfaces when a human clicks an internal link in a browser.
- Full-page loads, hard reloads, and production serving at root (`/`, base `/`) are unaffected — the router is correct there because assets are root-absolute and the base is the origin root.

## Recommended Direction

The pipeline must decide how a prefix-served mockup handles in-page navigation. The proven direction:

- **Omit the client-side router in the mockup build only.** With no in-page routing, every navigation is a full document load, where the per-file-relative paths already resolve correctly. Production keeps the router untouched. A verified reference implementation gates the router behind a mockup-build mode flag; internal navigation then resolves all assets under the prefix with zero host-root `404`s.
- **Restore a non-router init path for components that depend on router lifecycle events.** Components that initialize only on the router's page-navigation event go dead when the router is absent; they need a native-load fallback so interactive elements (galleries, modals) still work in the mockup.
- **Extend the reference rewrite to the whole static-text surface.** Root-absolute `url()` in HTML inline styles (e.g. hero `background-image`) was previously rewritten only inside `.css` files, so prefix-served heroes `404`ed; the rewriter should cover inline styles too. (Runtime URLs a component computes in JavaScript remain a separate gap — see the sibling seed below.)
- Consider a **detection gate** that fails a mockup whose in-page navigation would resolve an asset at the host root, so this class cannot ship silently again.

The alternative — keep the router and make relative paths survive it via an injected base — is not viable: the host rejects a root-absolute `<base href>`, and relative paths under view-transition navigation are unreliable by design. Omitting the router for the static review artifact is the durable choice; a review mockup does not need in-page transition animations.

This is a sibling of two existing seeds on the same Lens serving/publish contract: `mockup-subpath-base.md` (JavaScript-emitted asset URLs never rebased) and `mockup-html-cache.md` (stale HTML served without revalidation). All three are prefix-serving gaps; they fail different promises (in-page-navigation resolution here, JS-emitted resolution there, freshness in the third) and are independently fixable.

## Acceptance Criteria

- A prefix-served mockup renders every internal page fully styled on the first in-page navigation, with no hard reload, private window, or query-string trick.
- The chosen owner of in-page-navigation behavior in the mockup build is explicit, and the "assets resolve under the prefix" contract is restated to cover in-page navigation, not only full document loads.
- Components that relied on router lifecycle events still initialize in the mockup build.
- Production serving at root (`/`) keeps its client-side router and is otherwise unaffected.
- A prefixed-serve verification confirms a home-to-subpage in-page navigation resolves all assets under the prefix across a representative multi-page build.

## Constraints And Exclusions

- **Excluded — JavaScript-emitted asset URLs.** The runtime `define:vars`/inline-script URL-rebasing gap is the distinct systemic contract tracked in `mockup-subpath-base.md`; do not fold it into this navigation issue.
- **Excluded — HTML caching/freshness.** The stale-HTML-on-revisit gap is tracked in `mockup-html-cache.md`.
- **Excluded — missing hero image assets.** Hero background images referenced on many pages (e.g. `images/locations-hero.jpg`, `images/services-hero.jpg`) do not exist in the project and `404` on a correct path; this is a missing-content defect that also affects production, unrelated to the router/prefix contract.
- Must not regress production root serving or remove its client-side router.
- Keep the fix slug-independent — no client slug hardcoded into build output or components.

## Sanitized Evidence Summary

On a freshly loaded prefix-served mockup with no prior cache, the entry page resolved all assets under the client prefix, but a single in-page navigation to a subpage caused the browser to refetch the primary stylesheet, scripts, and fonts from the host root, each returning `404`, leaving the subpage unstyled; a hard reload of the same subpath then rendered it correctly. Inspection showed the mockup build emits per-file-relative asset paths (correct only for full document loads) while the layout ships a client-side router whose in-page navigation re-resolves those relative paths against the wrong base. Omitting the router in a mockup-only build mode made every in-page navigation a full load and eliminated the host-root `404`s across a multi-page verification, confirming the incompatibility and the direction.

## Grounding Anchors

- `src/layouts/BaseLayout.astro`
- `scripts/build-mockup.ts`
- `integrations/lens/README.md`
- `src/components/layout/SectionBeforeAfter.astro`
- `src/components/layout/ConsultationModal.astro`
- `astro.config.mjs`
- `.claude/docs/reference-index.md`

## Doc/Code Tensions

- `integrations/lens/README.md` ("Publishing Mockups") and `scripts/build-mockup.ts` each accurately document their own scope (serving under `/<client_slug>/` with no base mechanism; rewriting a closed static-reference inventory, never script text). Neither documents that the layout's client-side router is incompatible with the relative-path rewrite the same pipeline depends on. The defect is not a doc-vs-code contradiction but an **uncovered interaction** between two independently-correct, independently-documented mechanisms — no surface owns the in-page-navigation contract under prefix serving. No direct divergence observed.
