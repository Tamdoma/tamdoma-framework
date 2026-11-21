# Leaf review B: satellite-ops-fixes

Checked on main at 34b0efd19. Paths are relative to `.claude/`.

## proposal-binding-scope

- **D1. Criterion 2's rebalance case cannot fail on main.** Rebalance covers never-deployed sites only (`skills/write-satellite-content/scripts/rebalance-dilutors.ts:85-87`). The reader loops the proposal's sites (`skills/arch-plan-satellite-network/scripts/link-allocator.ts:199`), and the proposal lists only engine-processed live or handed-off sites (`skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts:506-508`). A rebalance entry's site is never in the proposal, so it is never checked. The preview also clears cycles on a non-live network (`skills/_shared/scripts/site-draws.ts:663`). My map and the brief's Why were wrong to list rebalance. Consequence: a "failing on main first" proof that passes on main. Drop rebalance from criterion 2 and from the Why. Republish and the swap add remain.
- **D2. "Both callers" is not reachable through one command.** `network-plan.ts --preview` runs its own reader call at `network-plan.ts:1189` before it calls `previewSiteDraws` at `:1202`, so the first call refuses and the site-draws call at `site-draws.ts:828` never decides. `site-draws.ts` has no CLI. Consequence: criterion 3 "through both callers" cannot be shown at the CLI. Name `previewSiteDraws` called directly as the second boundary.
- **Open item settled.** The callers pass the open entry and the reader decides. Returning null from the callers puts the rule in two files (`network-plan.ts:1191`, `site-draws.ts:830`).

## redesign-carries-reason

- **D3. Boundary validation blocks networks holding a consumed old-shape request.** The design validates "every named site present" in `operator_reasons` on every prep run. A consumed request stays on disk, because `consume` rewrites it in place (`skills/design-satellite-homepage/scripts/design-prep.ts:243-250`). A named site is live only while `isDesignRequestConsumed` is false (`design-prep.ts:612`, `skills/_shared/libraries/site-design.ts:1131-1141`). Consequence: every consumer network that ever ran an operator redesign refuses `DESIGN_REQUEST_INVALID` on its next prep until someone edits a spent file. Require a reason only for named sites whose request is not consumed. Criterion 3 needs that wording.
- **D4. Criterion 2 cannot fail on main first.** Main carries no blocked rows at all, so "an earlier-revision row is not carried" passes on main. Proof should be a deliberate break (dropping the revision filter).
- **D5. A named site with no saved package has no home for its reason.** The `redesign` object exists only "over a saved package". Prep emits a fresh unit for a named site without one (`design-prep.ts:749-751`, case at `skills/design-satellite-homepage/test/design-prep.test.ts:396`). Consequence: the operator's text is required and then dropped. Either carry it on that unit too or state the exclusion.

## gate-status-path-doc

No disagreement. The doc's `## Process` step 6 names no STATUS path (`skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` § Process), so only the frontmatter line changes.

## domain-ready-command

- **D6. `zone.branch` for a new-mode site has no home.** The schema requires `branch` from `auto`, `explicit`, `adopted` (`skills/dev-cf-domain-purchase/data/purchase-log.schema.json:65-69`). `cf-zone-resolve.md` defines `explicit` as "list zones and create … only if absent", and decision 2a removes creation. Consequence: the terminal log fails schema validation or the planner invents the value. State it: `explicit` for a zone found by lookup, and `cf-zone-resolve.md` redefines the word.
- **D7. The route log has two writers.** `purchase-domains.ts` writes `outputs.log_path` with `DONE` while sites are only `registered` (`skills/dev-cf-domain-purchase/scripts/purchase-domains.ts:398-401`, `:571-594` per my reader). The design says that log "is never overwritten" and also that "one command owns the route's log", left open. With one phase handoff both cannot hold. Consequence: the phase reads complete before any site is `domain_ready`, or the new command has nowhere to report. Settle at charting: the new command takes its own handoff with its own `log_path`, and the route text says the phase is complete only on the new command's log.
- **D8. Criterion 6's second half is a claim about test files.** "The prose pin … and the env-file launch list … include the command" names assertions as the outcome. State the behavior: the command is launched with the env-file rule the route text gives. The two tests are its proof.
- Existing-mode `configured` is written today only by a CLI line in prose (`skills/dev-cf-domain-purchase/subroutines/prep/adopt-existing-zone.md:40`). The plan must find the ledger function behind `write-site-domain`. This is a fact for the plan, not a disagreement.
