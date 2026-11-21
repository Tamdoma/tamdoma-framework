# Design: status-page-obligations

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

Excluded here: signposts 1 (chart order) and 7 (new capabilities). Contracts picks 3 to 8 belong to other leaves; lock #769 is built by `forms-declared-by-script` and `form-declarations-gate`.

### Taken: contracts.md (A, under full autopilot)

A's picks under full autopilot, 2026-11-20, not operator words. Final-shape check: slots/final-check-B.md, slots/final-check-D.md (2026-11-20); their corrections are applied below and marked (final check).

1. **1a.** Keep lock #775 as written. Reason: signpost 2a; B's consequence does not occur in a run that follows Step 8 (B withdrew), and a conditional panel would make #762's StatusPanel obligation false again. Rejected 1b: rewrites D1's "At its start" with no failing case. Binding: the #775 leaf carries a Korvat-shape case: with no forms, a project 404 and no panel, the generator halts `STATUS_PANEL_MISSING` and writes nothing; a finalize that follows Step 8 ends with a design panel, meets the `StatusPanel.astro` obligation and leaves the project 404 byte-identical. The full formless check-4 pass belongs to `status-page-obligations` (final check: D X1, B F1). The unused panel is recorded under decision-775 `## Findings` as a non-blocking finding.
2. **2a.** Drop `thank-you.astro`, `form-error.astro` and `src/data/pages/` from finalize `outputs_written`; keep 404, robots, intent, bindings, writer and StatusPanel. `src/data/pages/` is false on an offer-bound finalize, where `content-extraction.md` and `shared-data-prepass.md` write under `src/offers/<slug>/data/` (final check: B F2, confirmed in both files; the landing blueprint routes `development-page-assembly-finalize` to `page-assembly-finalize`). The `form-declarations` gate gains one finding for a rendered Formspark form whose `_redirect` or `_error` target, compared by path on the build's own origin, is not a built route (final check: D X4; formspark.md Step 3 emits absolute URLs with a query). Done when: a formless Korvat-shape finalize and a formless offer-bound landing finalize each pass completion check 4. Reason: 4a allows a check when nothing else catches the failure, and after the drop nothing does; it sits in the script that already reads rendered forms, so no new gate. Rejected 2b: a form site whose finalize got a short `--forms` list ships a broken post-submit redirect unseen. Rejected: a conditional field in the verifier (against 4a and main's three precedents). Standing dissent: B preferred drop only.

Split (A's, after 1a to 8a): one standalone issue per seed, each the completion owner of its GitHub identity.
- `forms-script-declaration` (#769): leaves `forms-declared-by-script` and `form-declarations-gate`, the gate blocked by the script (consumed output `scripts/declare-forms.ts`: the ported forms-declaration test spawns the gate self-test, and the landing case runs both; final check: D X2). The gate self-test case and the landing case belong to the gate leaf.
- `status-panel-from-design` (#775): leaf `status-panel-from-design`.
- `finalize-status-obligations` (#762): leaf `status-page-obligations`, blocked by `status-panel-from-design` (the panel present after Step 8) and `form-declarations-gate` (adds a finding to its script).
- `planned-status-routes` (#752): leaves `status-page-schema-graph` (items 1 and 3) and `mockup-file-coverage` (item 2), independent.
- `form-component-wiring` (#754): leaf `form-component-wiring`.
- `redirect-after-finalize` (#760): leaf `redirect-after-finalize`.
- `assembly-recordings` (unsourced): leaves `composition-spine-rerecord`, `schema-spine-rerecord` and `gate-route-binding-rerecord`, blocked as in pick 8, each waiting on needs row N1.

### Seed decision: decision-775.md (excluded)

Lock #775 is built by `status-panel-from-design`; this leaf relies only on its D2 postcondition that Step 8 always ends with a project panel.

/home/ivan/.akrogon/releases/ceb444fa08d15c8f39ccbbe1bcf5edea0bae2b40/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: red-before: the formless cases fail check 4 on main with the three Korvat paths and pass after. One right answer for the target finding (a path is or is not in the build). No model or outside stage, no machinery: the existing completion suite builds temp projects and the forms suite already builds pages.

## Held disagreements

- not a decision, the decision stands: B preferred dropping the obligations with no target check (forks/contracts.md pick 2, standing dissent); unanswered by the operator.

## Leaf architecture

Owned surfaces: `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` `outputs_written`, the target finding and its cases in `scripts/verify-form-declarations.js` and `test/forms-declaration/`, the formless cases in `.claude/hooks/tests/deliverable-verification.test.ts`.

Interfaces: a finding code named like the gate's others (Open for the plan: the code name, for example `FORM_TARGET_NOT_BUILT`), printed per form and target.

State the change alters and its consumers: `.claude/hooks/infrastructure/deliverable-verification.ts` `collectRouteObligations` and check 4 read `outputs_written`. Open for the plan: every other reader of the finalize `outputs_written` list (subroutine registry, contracts verification, declared-surfaces fixtures) that assumes the three dropped paths.

Exclusions: no conditional field in the verifier (rejected, pick 2); the panel itself (`status-panel-from-design`); the gate's existing findings (`form-declarations-gate`); landing admission of `schema_recommendations_path` (CHART.md Off route).

Dependencies: blocked by `status-panel-from-design` (the panel exists after Step 8, so StatusPanel stays an obligation) and `form-declarations-gate` (adds a finding to `scripts/verify-form-declarations.js`). File overlap only: open leaf `accepted-deliverable-close/deliverable-acceptance-close` owns `deliverable-verification.ts` and its test; whichever lands second rebases (slots/leaf-review-D.md LR6).
