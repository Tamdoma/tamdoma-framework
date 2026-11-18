# Merged map: built-output-gates

Merged by A from map-A, map-B, map-C, map-D and map-E. Tags name the seats whose own map says the point.

## Seeds at head (all seats ran or read at `def6a2465a`)

- #646, #662, #683, #651, #654, #655, #660, #657 still reproduce (A,B,C,D,E). B, C, D and E reproduced most of them with scratch fixtures.
- #647 is partial. Checks 10, 12 and 13 were deleted and Check 8 was fixed in `aef9445676` (A,B,C,D,E). The documented pre-page command dropped `--composition-maps-path` in `2eece96b47`, so Checks 16 and 18 skip there (A,B,C,D,E). That same command passes no `--dist-root`, so the script exits `DIST_ROOT_MISSING` before any check runs (B,C,D, scratch runs); Checks 21 and 29 also read dist unconditionally (C). Supplying a dist needs a build, and before page assembly the build throws `PAGE_MAP_BINDINGS_INVALID` (B,C,D). Check 19 still fails a file that is only imported with `layer(components)` (A,B,C,D,E; B, C, D and E ran it).
- Extra instances found: `composition-checks.js` `extractRenderOrder` splits on `'---'` (A,D). Docs `prohibitions.md` and `view-transitions-guide.md` teach the `document` form too (B,D,E). The committed schema-conformance ecommerce fixture has a directory-shaped dist while its `.build-origin.json` says format `file` (E). The `sitemap-membership.test.ts` test pins the `Inlinks === 0` rule (D). The emdash kit test site layout copies the `document` form (C).
- Paid-recording locks (C; A verified the first and third): `pre-page-gate.md` is hashed by the recorded `pre-page` gate-function session (`.claude/hooks/tests/internal-gate-function.test.ts`, `fixtures/internal-gate-function/recordings/pre-page/meta.json`, real `claude -p`, sonnet), so editing it forces a paid re-record. The schema producer docs feed the `schema-spine` producer recordings (`.claude/hooks/tests/fixtures/schema-spine/stages.json`). The hand-written `triage-rule-edges` crawl bundle feeds a recorded ingest session (`test-audit-technical-seo/test/ingest-recording.test.ts`); its `desc*` pages carry `Inlinks` 2 with no `Hyperlink` rows in `all_inlinks.csv`.
- In the real `modernmedicalfl-g2b-full` export, `Inlinks` equals the count of `Hyperlink` rows to the page, self-links included (C).

## Mechanisms (all seats, same five; C splits #654 out as a point defect)

1. Reachability read from a declaration or a summary count, not from link rows (#646, #662, #683) (A,B,C,D,E).
2. A route and its id tokens compared without the build record's URL policy (#655, #660) (A,B,C,D,E).
3. A gate placed before its evidence exists (#647 pre-page) (B,C,D,E; A named it as open).
4. A file set made by walking a folder and subtracting a skip list, when the page map names the members (#651) (A,B,C,D,E).
5. A source-text check of a runtime or cascade property, then copied into the kit, docs and migration until the copy looks standard (#657, Check 19, #654) (A,B,C,D,E).

## Systems pass (agreed)

- Stocks: blocking gates that each parse dist or source their own way; many route normalizers (A counted 6 forms, D about 25 functions); hand-kept exception rows (intent rows per product, two skip lists, `site-url` in each route binding); self-tests that pin the defect (`spec-absent`, Check 23 literals, `verify-mockup-prefix.js` assertion, `Inlinks === 0` test, the schema fixture dist that contradicts its record) (A,B,C,D,E).
- Flows: escapes flow in as a new check, skip or row; only a dedicated deletion leaf ever flows a check out (`aef9445676`, `d9cd08aa7c`) (A,C,D,E).
- Reinforcing loops: exception growth (A,B,C,D,E); pin and copy between a check and the kit (A,B,C,D,E); hard stops before their evidence push agents to build dummy evidence (B,C,D); each verifier invents its own form of route, fence or file set (D,E).
- Balancing loops that under-correct: the post-launch audit catches orphans the build passed but has the same proxy hole (A,B,C,D,E); residue acceptance clears the run, not the gate (A,B,C,D,E).
- What stops the class: read the evidence the build already makes (built anchors, build record, page map, the import graph); delete the proxy, the pin and the copies; add no new gate (A,B,C,D,E). Paid recordings are part of the system: a fix that edits a recorded model-facing input costs a paid re-record, so the cheapest fix leaves recorded inputs unchanged where it can (C).

## Forks

### F1 orphan-evidence (#646, #662, #683)

Q1 What makes an indexable built page linked?
- O1 at least one `<a href>` from a different built page, resolved under the URL policy; `/` exempt (A,B,E). Matches the audit side and the usual SEO meaning of an orphan page. Cost: two orphan pages that link only each other pass.
- O2 reachable from `/` through built links, intent-file routes as extra entry points (C,D). Catches the orphan pair. Cost: a new graph walk and a stricter promise than either reporter or the audit makes.
- Rejected by all: fail closed when the spec is absent (keeps #662, dead-ends older sites, against 5a); keep residency and add links as a second accept path (keeps two models).
- Sub-points agreed: noindex source pages still count as a link (E, D); `nofollow` links count (D); SSR-only targets reuse href-gate's `unproven` pattern and never fail (D); JS-only links are invisible in dist, covered by the exception rows (D,E).

Q2 Where does the rule run, and what happens to the nav spec and intent file?
- O1 keep `verify-nav-closure.js` and its gate id; it reads built anchors through one anchor walk and resolver shared with `verify-href-gate.js`; nav-spec shape validation stays and runs only when a spec exists; the intent file stays for pages deliberately left unlinked, and a listed route that is in fact linked becomes stale (B,C,D,E). Cost: a small shared module.
- O2 move the orphan finding into `verify-href-gate.js` and delete `verify-nav-closure.js`, its bindings in both skills and the intent contract (A). Cost: href-gate owns two properties and its exact-output cases change (D); nav-spec shape loses its reader.
- Pitfall: Korvat's generated intent file turns all-stale on the first run; the finding names the recovery (delete the rows) (D).

Q3 What is the audit-side rule?
- O1 a sitemap member is an orphan when no `Hyperlink` row in the link export has it as Destination with a different Source; `Source` becomes a required link column; an export without it reports the section as not available, never "all orphan" (A,B,D,E). Cost: changes the mapper output on the hand-written `triage-rule-edges` bundle, whose `desc*` pages have `Inlinks` but no hyperlink rows, so its recorded ingest session goes stale (C).
- O3 a member is an orphan when its `Inlinks` minus its self `Hyperlink` rows (Source equals Destination) is 0; `Source` becomes required (C). Same answer as O1 on a real export, where `Inlinks` counts the hyperlink rows; keeps the recorded bundle's output identical.
- O2 empty `Crawl Depth` (D, as a probe-only alternative; its meaning for sitemap-found URLs is unverified).
- Pitfalls: canonical, sitemap and other non-hyperlink rows must not count (A,D); URL form differences between Source and Destination (D).

### F2 schema-identity (#655, #660)

Q1 How are routes compared? All: one policy-based key from `_shared/libraries/file-route` (`fileUrl` pathname under the build record), as href-gate does (A,B,C,D,E). Pitfalls: base-prefixed sites, two plan keys that normalize to one (a collision error), a planned route that is truly absent still reports (B,E). The ecommerce fixture dist is rebuilt to match its record (C,E).

Q2 Where do id token values come from?
- O1 the verifier takes `[site-url]`, `[home-url]` and `[current-url]` from the build record (`dist/.build-origin.json` site and the route); route tokens still override (A,C,D). A and D also had the three producer docs stop asking for those values; C shows those docs feed the `schema-spine` producer recordings, so editing them forces paid re-records, and the defaults work without any doc change (C). The renderer already takes `[site-url]` from the Astro `site` (`schema-graph-rendering.md`, token table). Cost: the plan's Token Sources URL is no longer compared; site URL correctness stays with the site-url check.
- O2 a plan-wide token-values map in `schema-plan`, per-route values override, and `parseSchemaPlan` refuses a used token bound nowhere (E); C adds an optional `plan.token_values` honored by both the verifier and `inject-schema-facts.ts` on top of O1's defaults (C). Cost: a second owner of the site URL that can disagree with the build (D).
- O3 the verifier reads the resolved facts the renderer used (`_shared/scripts/inject-schema-facts.ts`: globals, route facts, binding) (B). Cost: standalone build-verify may have no facts file; needs a probe.

### F3 pre-page-gate (#647 timing)

- O1 delete the automated architecture command from `pre-page-gate.md`; keep the manual checklist; the post-build gate runs the script one route later (B,D). Cost: a component-level finding shows up after assembly (D); and editing `pre-page-gate.md` forces a paid re-record of the `pre-page` gate-function recording (C, verified by A), which no grant covers.
- O3 when the verifier runs without `--dist-root` and without `--strict` (the documented pre-page command, unchanged), it skips the dist and page-map checks (21, 29, 16 to 18) with a printed skip line; the bound post-build gate passes `--strict` and `--dist-root`, and `--strict` without a dist still exits `DIST_ROOT_MISSING` (C). Cost: one evidence branch in the script.
- O2 Checks 16 and 18 return a recorded skip when `.page-map.json` is missing (E). Cost: does not fix `DIST_ROOT_MISSING`; at post-build a missing page map is a real failure, so the skip needs a mode.
- Rejected by all: a probe build with stub bindings, a pre-page mode flag.

### F4 check-19-layers (#647 CSS)

- O1 repair: a stylesheet reached from the Tailwind entry only through `@import "<file>" layer(<name>)` counts as layered; a file also imported without a layer still fails (A,C,D,E). It is the only owner of a real property: unlayered first-party CSS beats every Tailwind v4 utility.
- O2 delete Check 19 unless layer discipline is a required rule; rendered fidelity review owns appearance (B).

### F5 lifecycle-target (#657)

Q1 What does the kit and the migration write? All: `pageshow` and `pagehide` on `window` in the kit layout, typed header, emdash layout, guides, `migrate-to-baseline.js` and the test fixtures (MPA, emdash kit, version migration); `DOMContentLoaded` stays on `document` (A,B,C,D,E). Migration also rewrites an existing `document` form (C,E). D adds one mount function in the kit observer that the layouts call, so the listeners exist once.

Q2 What replaces Check 23's listener regexes?
- O1 delete the listener-shape regexes and the `verify-mockup-prefix.js` literal assertion; keep the import and call checks; prove restore and teardown in the existing Playwright `test/mpa-navigation/e2e/mpa.spec.ts` with a deliberate wrong-target break (A,B,D). Cost: one slow e2e gains a case.
- O2 rewrite the regexes to require `window`, add the migration rewrite as the named recovery, and add the Chromium assertion (C,E). Reason: Check 23 is the only check that reads a consumer's own layout; the e2e runs only on the framework fixture (C). Cost: still a literal pin (4a).
- Pitfalls: the e2e must run the kit's own lifecycle code, not a hand-fixed fixture copy (B); A checked that the MPA fixture's `motion-observer.js` already differs from `kit/pattern-motion-observer.js`; Playwright must keep `channel: 'chromium'` and the back-forward cache enabled as `playwright.config.ts` does (C); built client sites keep the `document` form until `migrate-to-baseline.js` runs (A,D,E); the typed header's listener is menu state, not motion (D,E).

### F6 page-data-set (#651)

All: the data files are the page map's non-null `data_file` entries, read from `_approved/` when the mirror exists; delete the walk, `ANALYTICS_SINK_PATH` and the skips on this path; `approved-page-data.js` keeps mirroring (A,B,D,E; C would also stop it mirroring the sink and `ui/`). Keep the halt for a mapped file that is missing or whose route has no built page (A,B,C,D). C deletes the two #458 fixtures that pin the skip list. Pitfalls: a map may spell `data_file` with or without `_approved/`; handle both once, never double-prefix (B,C,E); a page data file no entry names is no longer reported here, and the page-map and composition-coverage gates own that (D,E); `data_file: null` entries and `.ts` modules need a stated rule (D,E).

### F7 fence-reader (#654)

All: `frontmatterPrerendered` uses the line-anchored `splitFrontmatter` from `scan-helpers.js` and keeps Babel for the prerender value (A,B,C,D,E). A and D also move `extractRenderOrder`. Pitfalls: CRLF, a closing fence at end of file with no newline, delimiter-like text in template literals (A,B); the proof checks a link is still judged, not only "no crash" (B).

## Leaf split (agreed shape)

One leaf per mechanism, no `blocked-by`, repo `framework` (A,B,C,D,E). Seats differ on grouping: build and audit orphan rule as one leaf (B,C,E) or two (A,D); #655 and #660 as one leaf (A,C,D,E) or two (B); #657 and Check 19 as one leaf (D) or two (A,B,C,E); pre-page timing and Check 19 as one leaf (C,E) or two (A,B,D).

## Probes A ran at charting (2026-11-18)

- `node verify-nav-closure.js --self-test`, `verify-href-gate.js --self-test`, `verify-schema-conformance.js --self-test`: exit 0.
- `bun test ./.claude/skills/test-audit-technical-seo/test/sitemap-membership.test.ts`: 7 pass.
- `bun run validators:verify-render-coverage-fixtures`: exit 0.
- `verify-astro-architecture.js --self-test-motion-mount` and `--self-test-source-checks`: exit 0.
- Chromium 153 (Playwright 1.63, `channel: 'chromium'`, back-forward cache enabled; C ran the same probe with the same result): `document` listeners for `pageshow` and `pagehide` never fired; `window` got `pageshow` persisted false on load and persisted true after Back; `pagehide` fired on `window` only. Scratch script discarded after the record.
