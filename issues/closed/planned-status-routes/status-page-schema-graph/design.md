# Design: status-page-schema-graph

## Binding decisions, verbatim

### Signposts (forks/signposts.md; A's picks under full autopilot, not operator words)

Questions:
2. Operator decisions (12 locks proven on Buffalo Exterminators). 2a land as decided; the consumer diff is evidence ported per mechanism after inspection on main, adapting mechanics to main's newer contracts; stale hunks dropped; a mistake found is fixed by A as a dated correction under the operator's 2026-11-20 words. 2b port consumer diffs whole. Steers every lock leaf.
3. "Decisions (lead agent, delegated)" headings (#748 to #754, #757, #760, #764). 3a ordinary forks with the lead agent's pick as the starting recommendation, kept unless main, a lock or question 4 contradicts it. 3b treat them as locks. Steers extraction, composition, assembly and browser-gate charts.
4. Where fixes sit. 4a fix the producer of the wrong state or the false check itself; no new acceptance path, gate or fallback unless a lock names it or nothing else catches the failure. 4b add an acceptance path per false positive. Steers #772, #762 and every checker leaf.
5. Proof and split. 5a recordings and synthetic fixtures; recorded evidence stays tied to the inputs it captured and changed behavior is proven separately; a paid re-record only when a leaf changes a model-facing input, under an operator-approved grant, one re-record leaf per recording family when several leaves change its inputs; deterministic work split from re-record work; one leaf per independently checkable outcome; blocked-by only on consumed output. 5b fresh live runs, one leaf per seed. Steers grants, the needs sheet and leaf split.
6. Consumers. 6a consumer repos are evidence, never edited; no migration of deployed sites; a producer that changes a field makes its consumer fail loud with no old-shape fallback, and a kit-file change's finding line names the re-copy. 6b leaves carry migrations. Steers every producer and kit leaf.

A's picks under full autopilot (signposts: A), 2026-11-20, not operator words:
- 2a, adapting mechanics to main's contracts (C Q9 9a), and where the map finds a site shape a lock's proof did not cover that breaks on main or the consumer copy, the leaf carries that case as a done-criterion with one right answer and A records the fix as a dated correction (D Q1 O2, narrowed to found breaks). Reason: the consumer diff is two "add issues" commits over 208 files and carries hunks already on main (D P2); the operator asked for anticipated breakages. Rejected 2b, a live Korvat run (D O3).
- 3a, bounded by 4a: a lead-agent pick that adds a check is kept only when nothing else catches that failure (D Q3 O2). Reason: removing over adding. Rejected 3b.
- 4a. Reason: removing over adding; #772 and #762 both have a producer-side fix (D P4, C P4). Rejected 4b.
- 5a, with re-records batched per recording family behind the leaves that change its inputs (D Q2 O2, C Q8 8a), and recorded evidence tied to its captured inputs (B Q1 O1). Reason: price and speed; six earlier charts already wait on paid grants. Rejected 5b.
- 6a. Reason: consumer repos are outside the destination; migrations are unasked scope. Rejected 6b.
Hard limits: no edit in any consumer repo; no live mutating outside call (Cloudflare, registrars, Lens, hosting ledger) without a grant on a throwaway target; no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

Excluded here: signposts 1 (chart order) and 7 (new capabilities). Contracts picks 1 to 3 and 5 to 7 belong to other leaves.

### Source decision: #752 lead agent (starting recommendation under signpost 3a; contracts pick 4 governs item 1)

#### Decisions (lead agent, delegated by Ivan Juras, 2026-11-20)

Items 1 and 2 were decided 2026-11-19. Item 1's reasoning was wrong and is corrected below. Item 3 was added 2026-11-20.

1. **Prep does not halt on the status pages.** `dev-build-astro/subroutines/prep/compute-batch-assignments.md` Step 2.2 halts `SCHEMA_FACTS_MISSING` only for an *indexable* planned route with no page unit. The noindex status pages that page-assembly finalize generates (`/thank-you`, `/form-error`, `scripts/generate-status-pages.mjs`) are named in the log instead. Correction: the 2026-11-19 note said post-build `schema-conformance` checks indexable routes only. That is wrong. The gate checks every planned route, noindex included (schema-machine plan D12, `schema-spine.test.ts` 'a planned noindex route is still checked', fixture `noindex-planned`). `post-build-gate.md` said 'per indexable route' and now says 'per planned route (noindex included) and per indexable unplanned route'.
2. **Mockup path as file or folder.** `scripts/lib/architecture/structure-checks.js` `checkComponentCoverage` reads a single HTML file when `--mockup-path` is a file. It walks the folder otherwise. `component-map.js` already accepted both.
3. **Generated status pages emit their planned graph.** On Buffalo Exterminators, finalize (handoff fdd621f8) failed `schema-conformance` with 14 findings on `/thank-you` and `/form-error`, because nothing rendered their planned graph. The fix keeps D12 and the plan unchanged:
   - `generate-status-pages.mjs` takes `--schema-facts <inject-schema-facts.ts output>`. A generated page at a planned route inlines that route's graph verbatim as its one `application/ld+json` script (escaped like page-assembly pages). A preserved page at a planned route without one reports `STATUS_PAGE_REPAIR:<page>:application/ld+json:<owner>`. Self-test fixture S covers both, plus an unplanned 404 that gets no graph.
   - `finalize/page-assembly-finalize.md` Step 8 runs the injector (facts.json as in prep Step 2.2) and passes its output. Step 9 now says finalize never *authors* a graph, and status pages inline the injector's graph.
   - Rejected: making the gate skip noindex routes. That reverses D12 and fails `schema-spine.test.ts`.

Not in scope: whether the schema planner should bind noindex status pages at all.

Done when: prep with a schema plan that binds `/thank-you` and `/form-error` reaches batch assignment, finalize's generated status pages pass `schema-conformance`, and `verify-astro-architecture.js <project> --mockup-path <file.html>` runs check 7.

### Taken: contracts.md (A, under full autopilot)

A's picks under full autopilot, 2026-11-20, not operator words. Final-shape check: slots/final-check-B.md, slots/final-check-D.md (2026-11-20); their corrections are applied below and marked (final check).

4. **4a.** Prep Step 2.2 does not halt on a planned route the status-page generator targets for the run's form-keys.yaml rows: `/404` always; when rows exist, `/form-error`, `/thank-you` for an owner `site` row and `/<slug>/thank-you` for each owner `offer/<slug>` row, as the generator's `pagePathOf` derives them; it names them in the log. Any other planned route with no unit still halts. form-keys.yaml has no `thank_you_path` field (final check: D X3, B F3). Done when: an offer-only map is tested against a planned `/thank-you` (halts) and `/<slug>/thank-you` (passes); a planned noindex `/404` passes `verify-schema-conformance.js` under `trailing_slash: always` with directory format, where main keys the emitted `404.html` as `/404` and the plan as `/404/` and reports `SCHEMA_PLANNED_ROUTE_MISSING:/404` (final check: B F4, B's in-memory run), reconciled without weakening the planned-noindex check. Reason: a formless plan binding `/thank-you` has no producer and should stop before batches run. Rejected 4b (lead agent's "indexable" wording): defers that stop to the finalize gate. Correction 2026-11-20 (A; slots/leaf-review-B.md F4, slots/leaf-review-D.md LR7): the Step 2.2 halt is agent prose with no script, so the offer-only pair (`/thank-you` halts, `/<slug>/thank-you` passes) is read by the reviewing seat against the generator's `targets`, not tested; no recording exercises it. A script for it would be a new check (4a). The `/404` key fix sits in `verify-schema-conformance.js`, not `fileUrl`, which five other gates read (LR8).
8. **8a.** This chart owns re-record leaves for composition-spine stage-10 and schema-spine worker (blocked by `form-component-wiring`) and gate-route-binding (blocked by `form-declarations-gate`, `status-page-schema-graph` and `status-page-obligations`, which change its gate list, post-build-gate wording and gate script). internal-gate-function goes to extraction-lane, whose #750 and #753 change fidelity-gate.md and compute-batch-assignments.md; #755 and #764 only cite this chart's files (final check: B F6, confirmed in the seed text). Recorded as a dated N1 correction in the signposts original and this chart's copy. Reason: signpost 5a, one re-record per family. Rejected 8b: a paid re-record per chart for the same family. Correction 2026-11-20 (A, leaf review): each re-record leaf owns the recorder staging its capture needs, checked before the paid launch: the gate-route-binding recorder stages `forms_path` with a synthetic forms.yaml and retires every exclusion the fresh capture makes obsolete (B F9, F10; D LR3 placed the recorder edit in `form-declarations-gate`, A took B's owner because the leaf that spends the grant checks admission first); the schema-spine worker staging meets page-assembly.md's approved-mirror contract (B F8); meta clauses read what each recorder writes (D LR4); `recordings/live-build/` is excluded (B F11).

Split (A's, after 1a to 8a): one standalone issue per seed, each the completion owner of its GitHub identity.
- `forms-script-declaration` (#769): leaves `forms-declared-by-script` and `form-declarations-gate`, the gate blocked by the script (consumed output `scripts/declare-forms.ts`: the ported forms-declaration test spawns the gate self-test, and the landing case runs both; final check: D X2). The gate self-test case and the landing case belong to the gate leaf.
- `status-panel-from-design` (#775): leaf `status-panel-from-design`.
- `finalize-status-obligations` (#762): leaf `status-page-obligations`, blocked by `status-panel-from-design` (the panel present after Step 8) and `form-declarations-gate` (adds a finding to its script).
- `planned-status-routes` (#752): leaves `status-page-schema-graph` (items 1 and 3) and `mockup-file-coverage` (item 2), independent.
- `form-component-wiring` (#754): leaf `form-component-wiring`.
- `redirect-after-finalize` (#760): leaf `redirect-after-finalize`.
- `assembly-recordings` (unsourced): leaves `composition-spine-rerecord`, `schema-spine-rerecord` and `gate-route-binding-rerecord`, blocked as in pick 8, each waiting on needs row N1.

/home/ivan/.akrogon/releases/ceb444fa08d15c8f39ccbbe1bcf5edea0bae2b40/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: red-before: the planned-404 key case and the generated-graph cases fail on main and pass after; the planned-noindex check keeps its existing red case. No model or outside stage, no machinery: the generator self-test and the schema spine replay exist. Prep Step 2.2 is agent prose: it is read, not tested; no recording exercises an offer-only map (slots/leaf-review-B.md F4).

## Leaf architecture

Owned surfaces (under `.claude/skills/dev-build-astro/`): `subroutines/prep/compute-batch-assignments.md` Step 2.2 halt line, `scripts/generate-status-pages.mjs` `--schema-facts` and fixture S, `subroutines/finalize/page-assembly-finalize.md` Steps 8 and 9 injector lines and the matching Validation Checklist line, `subroutines/phases/post-build-gate.md` schema wording, `scripts/verify-schema-conformance.js` route keying (`emittedRouteKey`, `canonicalRouteKey`, `inspectRoutes`), `.claude/hooks/tests/schema-spine.test.ts` cases.

State the change alters and its consumers: the exempt set mirrors the generator's `targets` and `pagePathOf`; offer thank-you paths come from the row owner, not a form-keys.yaml field (there is none). The `/404` key fix sits in `verify-schema-conformance.js` only; `_shared/libraries/file-route/index.js` `fileUrl` is unchanged because `verify-page-map.js`, `verify-sitemap.js`, `verify-href-gate.js`, `verify-nav-closure.js` and `lib/link-resolution.js` also read it (slots/leaf-review-D.md LR8). `.claude/skills/_shared/scripts/inject-schema-facts.ts` is reused as is; its output shape was checked by B against `schema-spine.test.ts` (slots/map-B.md).

Exclusions: whether the planner should bind noindex status pages (#752 Not in scope); mockup path (`mockup-file-coverage`); the panel (`status-panel-from-design`).

Dependencies: none. File overlap only: generator and Step 8 with `status-panel-from-design`; `post-build-gate.md` with `form-declarations-gate`.
