# Brief: built-link-orphans

## What

`verify-nav-closure.js` stops judging menu residency. It fails an indexable built page that is not reachable from `/` over built `<a href>` edges, read through the anchor walk and link resolution `verify-href-gate.js` already uses, moved into one import-safe module both scripts share (B). Routes in `.navigation-closure-intent.json` are extra entry points, and an intent route that is already reachable is reported stale. `_navigation-spec.json` shape validation runs only when a spec exists, and a missing spec never passes empty.

`map-sitemap-membership.ts` stops reading `Inlinks === 0`. A sitemap member is an orphan when its link rows are complete and no `Hyperlink` row has it as Destination with a different internal Source. Members whose rows fall short of their crawl `Inlinks` are listed as link export incomplete.

## Why

Seeds #646, #662 and #683. The build gate passes every site with no navigation spec, fails every grid-linked product on sites that have one, and the audit misses any orphan that links to itself, because Screaming Frog counts self-links in `Inlinks`.

## Done-criteria

1. On a built fixture with no `_navigation-spec.json`, an indexable page that no other built page links to makes `verify-nav-closure.js` exit non-zero naming that route, and the same fixture with one link to it from a reachable page exits 0 (#646).
2. On a built fixture with a navigation spec and a non-root `base`, a product page linked only by a relative link from a reachable grid page passes the real `verify-nav-closure.js` CLI with no intent entry (#662) (B).
3. An indexable page whose only inbound link is a link to itself fails, named by route (D).
4. Two indexable pages that link only each other and are not reachable from `/` both fail, named by route.
5. A route in `.navigation-closure-intent.json` is accepted as an entry point when unreachable, and is reported stale with a non-zero exit when it is already reachable from `/`.
6. The dev-build-emdash nav-closure gate passes on the emdash test fixture builds, whose pages are reached through real built anchors or listed intent entry points (C).
7. A malformed `_navigation-spec.json` still exits with `NAV_CLOSURE_SPEC_INVALID`, and a project with no spec still runs the reachability check.
8. On a temp crawl bundle, a sitemap member whose only `Hyperlink` rows are self-links (Source equals Destination after stripping `#fragment`) and whose `Inlinks` equals that row count is an orphan (#683), and a member with one row from another internal page is not.
9. A member whose `Hyperlink` row count as Destination is below its crawl `Inlinks` appears in the `sitemap_membership` section data as link export incomplete, never as an orphan and never as a `findings[]` item, and a link export without a `Source` column gives the existing single `data_not_available` finding.
10. On the committed `triage-rule-edges` crawl bundle the orphan set is `/orphan/` alone, and every member whose `Hyperlink` rows fall short of its `Inlinks`, including `/`, `/about/` and the `desc*` pages, is listed as link export incomplete (C).
