# Brief: href-gate

## What
- A new check runs after the build. It reads every `<a href>` in every built page (breadcrumbs, body, cards, header, footer, noindex pages) and fails when a same-site target is proven missing, naming the page and the href.
- A target resolves in this order: a built file, then `_redirects` with its final target, then a server-route pattern. A target whose only evidence is a `prerender = false` pattern is not proven: it is reported once per pattern with a count and examples, never passed silently and never failing on its own. Prerendered `getStaticPaths` families resolve as built files. Server-route patterns include routes an integration injects, such as EmDash's `/_emdash/` routes and Astro's `/_image` endpoint, so a link to one is not proven and never fails on its own (A,C).
- Accepted variations, stated beside the check: relative and same-site absolute links, the base and trailing-slash forms the build serves, files such as PDFs, and redirects whose final target exists. The URL form comes from the module the sitemap finalizer uses. External links are never fetched. No model, no network, no hand-kept exemption list.
- Zero built pages when pages were expected fails, missing input fails, and a page with zero links passes.
- It replaces nav-closure's dead-link part (`NAV_CLOSURE_DANGLING_TARGET`). Nav-closure keeps its orphan-page and intent-manifest checks. The new check runs everywhere nav-closure runs: the dev-build-astro gates (default, build-verify, page-assembly-finalize) and the dev-build-emdash development gates. Each gate entry states the defect it prevents and the variations it accepts.

## Why
#201: on the Face Med Store, breadcrumbs linked to category pages that were never built, and the 404s went unnoticed for months. Nav-closure checks only navigation-spec links against built routes and passes when the spec is absent. Breadcrumbs come from composition maps, so no check ever read them, and no check reads every link a page emits.

## Done-criteria
1. A built site whose body or breadcrumb link points at a page the build never produced fails the check, which names the page and the href. The same site with that page built passes.
2. Relative, same-site absolute, base-path and trailing-slash links to a built page, a link to a built PDF, and a link through `_redirects` whose final target is built all pass. A `_redirects` chain whose final target is missing fails.
3. A link matched only by a `prerender = false` route pattern does not fail and is reported once per pattern with a count and examples. A link into a prerendered `getStaticPaths` family resolves as a built file, so a missing member fails. A link on an EmDash crawl to an integration-injected server route, such as a `/_emdash/api/media/file/` download, is reported as not proven and does not fail (A,C).
4. A dist with zero pages where pages were expected fails, a missing dist or input fails with a named reason, a page with zero links passes, and the check makes no network request.
5. Nav-closure's `dangling-target` fixture, with its built page emitting the navigation link `<a href="/missing">` as the typed navigation renderer would, fails under the new check naming `/missing` (A,B), a navigation link through a redirect to a built page passes, a navigation redirect to a missing terminal fails, nav-closure no longer emits `NAV_CLOSURE_DANGLING_TARGET`, and nav-closure still reports its orphan-page and intent-manifest findings on their fixture cases.
6. The dev-build-astro and dev-build-emdash gate files run the new check in every route or phase where nav-closure runs, each entry stating the defect it prevents and the variations it accepts, and docs naming the removed nav-closure code name the new check.
7. The implementation report records the check's measured wall time on one real built site.
