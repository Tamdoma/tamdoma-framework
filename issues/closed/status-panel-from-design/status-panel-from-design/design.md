# Design: status-panel-from-design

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

Excluded here: signposts 1 (chart order) and 7 (new capabilities). Contracts picks 2 to 8 belong to other leaves.

### Seed decision: decision-775.md (whole Taken)

#### Operator decision (Ivan Juras, 2026-11-20)

The consulted fix below is the solution (AGY Neon and Claude Fable 5.2 high consulted; D1 from Fable, D2 placement from AGY).

- D1. `generate-status-pages.mjs` no longer ships a panel design. `STATUS_PANEL_SOURCE` and its write are removed, and so is `components_written` in the report. At its start the generator halts `STATUS_PANEL_MISSING: <path> does not exist; author it from the design's opening hero component before generating status pages` when `src/components/StatusPanel.astro` is absent.
- D2. StatusPanel is a project component. finalize/page-assembly-finalize Step 8 authors it before running the generator when the project ships none, built on the opening hero component of the site's plainest pages (privacy or terms), never a generic light panel. It takes one `data` prop rendering `hero` (eyebrow, title, lead), `block` (heading, body) and `data.home`, and uses defined tokens and existing components only.
- D3. Tests follow the new contract. The generator self-test fixtures carry a panel by default, and the new fixture P (no panel) halts and writes nothing. The `verify-astro-architecture.js` not-found self-test writes a minimal panel first. The lead-trigger fixture projects `owned-none` and `shared-gtm` gain a minimal `src/components/StatusPanel.astro`.

Verification: generator self-test PASS (53 ok), `test:sb-arch-source-checks` 404-emitted-passes PASS, `test:lead-trigger` ok, `hooks:verify` exit 0 (5499 pass, 0 fail). On Buffalo Exterminators the panel was rebuilt on `SectionHeroMinimal` through dev-build-astro apply-change (handoff 7baaf036), the rebuild (handoff 475d7179) passed all 19 gates, and the render-verify finished-site review (handoff 2bb22879) confirmed from new 360 and 1440 screenshots that the status page header defect is fixed.

Not in scope: an `elementsFromPoint` upgrade of the contrast check (the finished-site review already caught this defect), status page copy, and oklch/oklab color parsing in the contrast script.

Done when: no status page can ship on a panel the design did not provide, and a project with no panel stops in finalize with `STATUS_PANEL_MISSING` instead of getting a generic one.

seed decision from Tamdoma/tamdoma-framework#775, taken at import on 2026-11-20, not asked, decided by ivanjuras

### Taken: contracts.md (A, under full autopilot)

A's picks under full autopilot, 2026-11-20, not operator words. Final-shape check: slots/final-check-B.md, slots/final-check-D.md (2026-11-20); their corrections are applied below and marked (final check).

1. **1a.** Keep lock #775 as written. Reason: signpost 2a; B's consequence does not occur in a run that follows Step 8 (B withdrew), and a conditional panel would make #762's StatusPanel obligation false again. Rejected 1b: rewrites D1's "At its start" with no failing case. Binding: the #775 leaf carries a Korvat-shape case: with no forms, a project 404 and no panel, the generator halts `STATUS_PANEL_MISSING` and writes nothing; a finalize that follows Step 8 ends with a design panel, meets the `StatusPanel.astro` obligation and leaves the project 404 byte-identical. The full formless check-4 pass belongs to `status-page-obligations` (final check: D X1, B F1). The unused panel is recorded under decision-775 `## Findings` as a non-blocking finding.

Split (A's, after 1a to 8a): one standalone issue per seed, each the completion owner of its GitHub identity.
- `forms-script-declaration` (#769): leaves `forms-declared-by-script` and `form-declarations-gate`, the gate blocked by the script (consumed output `scripts/declare-forms.ts`: the ported forms-declaration test spawns the gate self-test, and the landing case runs both; final check: D X2). The gate self-test case and the landing case belong to the gate leaf.
- `status-panel-from-design` (#775): leaf `status-panel-from-design`.
- `finalize-status-obligations` (#762): leaf `status-page-obligations`, blocked by `status-panel-from-design` (the panel present after Step 8) and `form-declarations-gate` (adds a finding to its script).
- `planned-status-routes` (#752): leaves `status-page-schema-graph` (items 1 and 3) and `mockup-file-coverage` (item 2), independent.
- `form-component-wiring` (#754): leaf `form-component-wiring`.
- `redirect-after-finalize` (#760): leaf `redirect-after-finalize`.
- `assembly-recordings` (unsourced): leaves `composition-spine-rerecord`, `schema-spine-rerecord` and `gate-route-binding-rerecord`, blocked as in pick 8, each waiting on needs row N1.

/home/ivan/.akrogon/releases/ceb444fa08d15c8f39ccbbe1bcf5edea0bae2b40/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: red-before: fixture P and the Korvat no-panel case fail on main (the generator writes its own panel) and pass after. No model or outside stage, no machinery. The panel Step 8 authors is a model's design choice: no case holds an expected panel; the reviewing seat reads Step 8. The generator self-test is in no package script (CHART.md Off route), so the leaf's report names its run.

## Held disagreements

- not a decision, the decision stands: against lock #775 D1 "At its start the generator halts". Fact: on a formless site with a project 404 (Korvat, #762), Step 8 still authors a panel that no page imports. Evidence: forks/decision-775.md Findings; slots/contracts-rebuttal-B.md F6, slots/contracts-rebuttal-D.md G2. Consequence: one unused component per such site; no check fails. Raised by B (withdrawn) and D; unanswered by the operator, built as written.
- A's reading under full autopilot, not operator words: when a site has no privacy or terms page, Step 8 builds on the opening hero of the plainest page the site has. Other reading: halt. Taken because D2 names privacy or terms as examples of the plainest pages and adds no halt (slots/contracts-merged.md open question, D Q3).

## Leaf architecture

Owned surfaces (under `.claude/skills/dev-build-astro/`): `scripts/generate-status-pages.mjs` panel removal and `STATUS_PANEL_MISSING` preflight, its self-test fixtures, `subroutines/finalize/page-assembly-finalize.md` Step 8 panel paragraph and the `StatusPanel.astro` `outputs_written` description, `scripts/verify-astro-architecture.js` not-found self-test, `test/lead-trigger/` fixtures `owned-none` and `shared-gtm`.

State the change alters and its consumers: `StatusPanel.astro` becomes a project file every finalize ends with; `outputs_written` keeps it (contracts pick 2) and `.claude/hooks/infrastructure/deliverable-verification.ts` `collectRouteObligations` requires it. Every status page the generator writes imports it. The generator has two other callers on main, `test/lead-trigger/run.js` and `scripts/verify-astro-architecture.js`, both owned here; `distinct-ga4` already has a panel (slots/leaf-review-D.md).

Exclusions: lock Not in scope (contrast upgrade, status copy, oklch parsing); `--schema-facts` (`status-page-schema-graph`); the three path removals from `outputs_written` (`status-page-obligations`).

Dependencies: none. File overlap only: `status-page-schema-graph` edits the same generator and Step 8, `status-page-obligations` the same `outputs_written` list; whichever lands second rebases.
