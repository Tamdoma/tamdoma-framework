# Proposed final shape: built-output-gates (round 1)

A's picks under full autopilot, after the rebuttals in `slots/rebuttal-{B,C,D,E}.md`. Base: `slots/map-merged.md`. Corrections to the merged picks are marked **[corr]** with the seat whose rebuttal drove them. A's charting checks at head `def6a2465a`, 2026-11-18, are marked **[A checked]**.

## F1 orphan-evidence (#646, #662, #683)

- Q1 pick O2: an indexable built page fails when it is not reachable from `/` over built `<a href>` edges, with routes in `.navigation-closure-intent.json` as extra entry points and self-links ignored. **[corr C,D]** Reason: the edges already exist in `verify-href-gate.js`, and reachability also catches an island of pages that link each other while nothing links in, the shape #646's area hub had. Dissent: E and B (the reporters define the defect as no inbound link from another page).
- Q2 pick O1, as merged. Spec shape validation runs only when a spec exists. A missing spec in a bound maps folder still runs the reachability check and never passes empty. **[corr B]** Tested through the gate's argument binding, which always passes `--composition-maps-path` (`dev-build-astro/verification-gates.json` `nav-closure`) **[A checked]**.
- Q3 pick O1, as merged: a member is an orphan when no `Hyperlink` row has it as Destination with a Source that is a different internal crawled URL, compared after stripping `#fragment` **[corr B,C]**. `Source` becomes a required link column, and a missing Source column reports orphan evidence as not available while membership still reports **[corr B]**. A member whose crawl `Inlinks` is above 0 but which has no `Hyperlink` rows at all is reported as "link export incomplete", never as an orphan **[corr D: truncated export]**. Rejected O3 (C,D): it mixes a count with row units (E). C's recording cost does not hold: `test/ingest-recording.test.ts` reads only the recorded outputs and never reruns the mapper, and nothing hashes the bundle's inputs **[A checked]**. The `triage-rule-edges` bundle is not edited. Its `/` and `desc*` pages have `Inlinks` above 0 with no `Hyperlink` rows, so they report "link export incomplete", and its orphan set stays `/orphan/` alone, matching the recording. The free unit test `test/sitemap-membership.test.ts` asserts the new incomplete lines. Dissent: C, D.

## F2 schema-identity (#655, #660)

- Q1 as merged: route keys through `readUrlPolicy` and `fileUrl`. The ecommerce fixture dist is rebuilt to match its record.
- Q2 pick O1 with these changes. `[site-url]` and `[home-url]` are the home URL `fileUrl('index.html', policy)`, never the raw `site` string, so the trailing slash matches the built ids **[corr C,D]**. `[current-url]` and `[page-url]` are the page URL from the Q1 policy, never the plan key **[corr C,D,E]**. For those four URL tokens the build record wins and a route value is ignored. Route tokens override only non-URL tokens **[corr D]**. No producer doc changes, so no `schema-spine` re-record **[corr C,D,E]**. Rejected: O2 plan-wide map and C's optional `plan.token_values` (a second owner of the site URL, D); E's parser refusal for an unbound non-URL token (the verifier already fails those ids per route, and refusal would add a second check per 3a); O3 (B), because standalone `build-verify` has no facts file (C,D). Dissent: B (O3), E (refusal).

## F3 pre-page-gate (#647 timing)

- Pick O3 **[corr: C's option, now C,D,E]**. With no `--dist-root` and no `--strict` (the documented pre-page command, unchanged), the verifier skips the dist assertion and Checks 21 and 29, each with a printed skip line counted in the summary. Checks 16 to 18 already skip without a maps path and need no change **[corr D]**. `--strict` without `--dist-root` still exits `DIST_ROOT_MISSING`. The one blocking binding, `architecture-compliance`, keeps `--strict` and `--dist-root` **[A checked]**. Self-tests that exercise post-build properties pass `--dist-root` **[corr B]**. `pre-page-gate.md` is not edited: its hash pins the paid `pre-page` recording **[A checked]**. Rejected O1 (paid re-record, no grant) and O2 (still `DIST_ROOT_MISSING`). Dissent: B (an omitted argument should not change meaning).

## F4 check-19-layers (#647 CSS)

- Pick O1, as merged: a stylesheet reached from the Tailwind entry only through `@import "<file>" layer(<name>)` counts as layered, nested imports included **[corr B]**. A file also reached by an unlayered import still fails. Dissent: B (O2 delete). Reason it stays: unlayered first-party rules beat every layered utility for normal declarations, whatever the specificity, and Check 19 is the only check that owns this.

## F5 lifecycle-target (#657)

- Q1 as merged without D's mount function **[corr C,E]**: `window` target in the kit layouts, typed header, emdash layout, guides, `verify-mockup-prefix.js`, `migrate-to-baseline.js` and the test fixtures. `DOMContentLoaded` stays on `document`. The MPA e2e imports `kit/pattern-motion-observer.js` itself, not a fixture copy **[corr D]**.
- Q2 new pick O3 **[corr: replaces O1 and O2]**: delete Check 23's positive listener regexes and the literal in `verify-astro-architecture.js` self-test. Check 23 instead fails any `pageshow` or `pagehide` listener bound on `document`, which never fires per the HTML standard and A's Chromium probe. Any `window` shape passes. One correct case and one broken case (4a). Recovery: `migrate-to-baseline.js` rewrites only the kit's own `document` pageshow and pagehide lines. A proof shows an existing router-free MPA layout with the old lines is selected and rewritten, and a second run changes nothing **[corr B]**. The MPA e2e proves bfcache restore with a deliberate wrong-target break. Reason: C is right that only Check 23 reads a consumer layout, and E is right that a positive regex rejects valid shapes. A ban on the known-dead form does neither. Dissent: B (migration rewrite is extra scope).

## F6 page-data-set (#651)

- Pick as merged. `data_file: null` entries stay skipped and `.ts` entries stay in `skippedFiles` **[corr C]**. The leaf states the limit that no gate proves an unbound JSON file was meant as a page **[corr B]**. Rejected: C's change to stop `approved-page-data.js` mirroring the sink and `ui/` (other readers resolve through `_approved/`, D). C's rerun `diff` finding goes off route as a separate seed candidate. Dissent: C.

## F7 fence-reader (#654)

- Pick as merged, with the closing fence allowed at end of file (`\r?\n---[ \t]*(?:\r?\n|$)`) **[corr B,C]**. A file that opens a fence and never closes it is an error, not empty frontmatter **[corr B]**. **[A checked]**: today `splitFrontmatter('---\nexport const prerender = false\n---')` returns empty frontmatter. Rejected: C's Babel retry loop over candidate fences (a lone `---` line inside a template literal is outside #654 and adds a second parser path).

## Leaf split

Seven leaves in one issue, repo `framework`, no `blocked-by`: `built-link-orphans` (F1), `schema-route-identity` (F2), `pre-page-evidence` (F3), `layer-import-check` (F4), `bfcache-window-events` (F5), `page-map-data-pairing` (F6), `astro-fence-reader` (F7). F3 and F4 are two leaves (A,B,D,E) **[corr E]**. Build and audit orphan rules are one leaf, one property in two readers (B,C,E). Shared files are a merge-order matter only.

## Off route

- C: `approved-page-data.js diff` exits 1 on rerun edits to `analytics.public.json` and `ui/*.json` and points recovery at the wrong script (`subroutines/finalize/coverage.md:73`, `scripts/approved-page-data.js:115-144`). Seed candidate, unverified.
- C: `image-slot-coverage` `slot-discovery.ts` may walk `_approved/` duplicates. Seed candidate, unverified.
