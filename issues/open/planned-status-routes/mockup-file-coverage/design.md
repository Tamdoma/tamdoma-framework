# Design: mockup-file-coverage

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

Excluded here: signposts 1 (chart order) and 7 (new capabilities). Contracts picks belong to other leaves.

### Source decision: #752 lead agent (starting recommendation under signpost 3a)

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

/home/ivan/.akrogon/releases/ceb444fa08d15c8f39ccbbe1bcf5edea0bae2b40/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: red-before: the file-path case throws `ENOTDIR` on main and runs check 7 after. No model or outside stage, no machinery: the source-check fixtures exist.

## Leaf architecture

Owned surfaces: `.claude/skills/dev-build-astro/scripts/lib/architecture/structure-checks.js` `checkComponentCoverage`, one source-check fixture case.

State the change alters and its consumers: `scripts/verify-astro-architecture.js` passes `--mockup-path` through; `subroutines/phases/pre-page-gate.md` supplies a file. Unchanged.

Exclusions: items 1 and 3 (`status-page-schema-graph`).

Dependencies: none.
