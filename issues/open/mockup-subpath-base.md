# Seeded Issue

## User Intent Snapshot

Mockups are reviewed on the Lens mockup host, where each client build is served under a path prefix (`/<client_slug>/`). The operator wants every asset in a served mockup to resolve correctly under that prefix — including images whose URLs are produced by client-side JavaScript — without each component author having to hand-roll its own base-path correction and without the failure being invisible until someone opens the page in a browser.

## Observed Symptom

When an Astro mockup is served under `/<client_slug>/`, any asset URL a component emits from JavaScript (Astro `define:vars`, inline scripts) keeps its build-time leading slash (`/images/…`) and resolves at the **host root** instead of under the prefix, returning `404`.

Concrete instance: the before/after gallery. Its featured image is a static `<img src>` and rendered fine, but every image the lightbox set from its JS-embedded image list `404`'d because those paths were never rebased. Static HTML/CSS on the same page resolved correctly, so the page looked partly working — the failure was confined to the JS-driven surface.

## Expected Behavior

All asset URLs — static **and** JS-emitted — resolve under the served `/<client_slug>/` prefix, slug-independently, from a single shared mechanism. A component author should not need to know the mockup is served under a prefix, and a build that ships an unrebased JS URL should be caught before it reaches a reviewer, not discovered by eye.

## Violated Intent

The build pipeline and the upload gate both promise "the served mockup's references are prefix-safe," but each honors that promise only over a **closed HTML-attribute inventory (plus CSS `url()`)** and neither covers JavaScript-emitted URLs:

- The build-side rewriter that converts root-absolute references to per-file-relative ones operates on HTML attributes and CSS `url()` and, by its own contract, never touches script text.
- The upload-side pre-validation scans the same closed HTML-attribute inventory, explicitly does **not** scan CSS or JavaScript text, and never rewrites artifacts (rewriting is documented as a possible future opt-in, not current behavior).
- The host serves under `/<client_slug>/` with no base mechanism and rejects a root-absolute `<base href>`, so there is no serve-time correction either.

The result is an **unowned gap**: a JS-emitted URL is rebased by nobody and validated by nobody.

## Why This Is Systemic

The failure is not a bug in one gallery. It is a structural boundary defect: the "prefix-safe references" contract is defined only over static markup, while a whole class of references (anything JavaScript computes at runtime) falls outside every checkpoint. Any component that emits a URL from JS — carousels, maps, tabbed or filtered image panels, a second gallery — reproduces the identical `404`, and no gate exists to catch it. The one component fixed so far was fixed by re-deriving the prefix inside that component; that pattern does not generalize and invites silent recurrence.

## Broken Systemic Contract

"A mockup that passes the build's prefix-safe rewrite and the host's upload pre-validation will resolve all of its asset references when served under `/<client_slug>/`."

This contract is false for JavaScript-emitted URLs. Both the build rewriter and the upload validator scope their guarantee to a static HTML-attribute inventory (plus CSS `url()` on the build side), leaving JS-computed references neither rebased nor validated, while the serving layer offers no base mechanism to compensate.

## Scope Of The Problem

- Every served mockup on the prefixed host is exposed wherever a component emits a URL from JavaScript.
- Currently only the before/after gallery emits such URLs, and it has a per-component correction, so the live symptom is presently contained.
- The gap is latent for all future JS-driven components; there is no build or upload gate that would fail such a build, so recurrence would ship silently and only surface on visual review.

## Recommended Direction

The issue must decide **where the base-path correction lives**, because the current per-component approach does not scale. Two candidate directions:

- **(A) Framework-side — one shared runtime base-resolver.** Generalize the per-component correction into a single mechanism the build injects once (e.g. a runtime asset-base value derived from the served depth, consumed by any component that emits URLs from JS), so components stop independently re-deriving the prefix. This is the realistic interim fix and keeps ownership inside the build pipeline, but it is still a workaround: it cannot cover URLs the framework does not author, and it requires every JS component to opt in.

- **(B) Boundary-side — close the gap where the mockup is served/uploaded.** Remove the need for any rebasing: serve-time `<base href="/<client_slug>/">` injection, per-slug origin/root serving, or shipping the "future opt-in" rewriter so it also covers CSS and JavaScript. This makes the entire class of bug disappear for all components regardless of author, and is arguably where the durable fix belongs, at the cost of a change to the serving/upload contract rather than the build.

The planning phase should also add a **detection gate** under whichever direction is chosen — a build/upload check that fails when an unrebased root-absolute URL survives in shipped script text — so the class of defect cannot ship silently again.

Evidence favors treating (B) as the durable target and (A) as the interim, but the ownership decision (build pipeline vs. serving/upload boundary) is the fork this issue exists to resolve.

## Acceptance Criteria

- A single, documented mechanism resolves JS-emitted asset URLs under the served prefix; no component re-derives the base independently.
- A build or upload gate fails when a shipped mockup contains a root-absolute URL in script text that would resolve at the host root under the prefix.
- The chosen owner (build pipeline vs. serving/upload boundary) is explicit, and the "prefix-safe references" contract is restated to cover JS-emitted URLs, not only the static HTML-attribute inventory.
- Production serving at root (`/`) is unaffected by the change.
- A prefixed-serve verification confirms static and JS-emitted assets both resolve across a representative multi-page build.

## Constraints And Exclusions

- **Excluded — the one-off gallery correction.** The existing per-component fix in the before/after component is incidental context, not scope; do not treat re-editing that single component as the systemic remedy.
- **Excluded — the missing `images/shared/why-choose-us.jpg` asset** (currently `404` on the service-detail pages). This is a separate missing-file content defect on a correct prefix path, unrelated to the base-path contract; it must not be folded into this systemic issue.
- Must not regress root-served production builds.
- Keep the fix slug-independent — no client slug hardcoded into build output or components.

## Sanitized Evidence Summary

While a prefix-served mockup was reviewed, static HTML/CSS references resolved under the client prefix but a URL the page's JavaScript computed at runtime kept its build-time leading slash and resolved at the host root, returning `404`. The build's root-absolute-to-relative rewrite and the host's upload pre-validation both scope their prefix-safety guarantee to a static HTML-attribute inventory (build also covers CSS `url()`), and the serving layer provides no base mechanism — so JavaScript-emitted references are corrected and validated by nobody. The one exposed component carries a local runtime workaround; the underlying contract gap remains open for any future JS-driven reference.

## Grounding Anchors

- `scripts/build-mockup.ts`
- `integrations/lens/README.md`
- `src/components/layout/SectionBeforeAfter.astro`
- `astro.config.mjs`
- `.claude/docs/reference-index.md`

## Doc/Code Tensions

- `integrations/lens/README.md` ("Publishing Mockups") and `scripts/build-mockup.ts` are mutually consistent and both accurately state their scope limit (HTML-attribute inventory; build additionally covers CSS `url()`; neither covers script text). No divergence between doc and code was observed. The defect is not a doc/code mismatch but a **contract gap** both surfaces honestly document: neither claims to cover JavaScript-emitted URLs, and no other surface closes it.
