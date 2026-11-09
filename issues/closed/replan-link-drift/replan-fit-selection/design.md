# Design: replan-fit-selection

## Binding decisions, verbatim

Signposts (A's picks under full autopilot, verbatim from forks/signposts.md `## Taken`):

A's picks under full autopilot (operator words "Full autopilot mode (signposts autopilot, too)", door pane t3k 2026-11-08), not operator words:

1a, 2a, 3a, 4a, 5a, 6a, 7a.

Account: this session puts first removing failures at their source with the fewest new parts, keeping consumers independent and normal runs free of new spend. It gives up full feature builds (#575 shared memory, #576 a paid generation lane by default), new repair commands and waiver switches. No handed chart is dropped.

### replan-fit-pages (forks/replan-fit-pages.md `## Taken`, verbatim)

A's pick under full autopilot (not operator words), 2026-11-08: **1a**, against A's first draft (union), after B's evidence.

Decision: the fit page source is stated by the caller, not inferred from the ledger. Plan research (initial plan and cycle-free replan, the blueprint's network-research phase) binds the prospective pages network-plan will emit, through a separate named selection over previewSiteDraws with network-plan's final title projection (business-name home, snapshot titles). Recorded maintenance (runbook swap, rebalance, citation refresh and their topic-facts) keeps recordedFitSites. The choice reaches the research preflight (build-pools check), dilutor-fit (preview, freeze, check) and topic-facts; internally it dispatches to named functions, not a boolean in the shared selector. network-plan's fit gate on a cycle-free rerun compares against the projected draw it already holds, with one home-title form.

Binding avoidance mechanisms: one shared final-title projection (a pre-plan fit stays current after plan, no second fit); the whole prospective preview is certified before hashing and a failed draw halts naming its cause, never falling back to recorded pages; local currentness checks first, so an unchanged rerun judges nothing; recorded consumers reject prospective-only evidence as STALE until the plan commits; an abandoned or failed replan recovers through the existing default recorded fit and topic-facts steps, never by accepting either hash or editing the recorded sitemap.

Reason: removes the ledger-state guess that fails in #574 while keeping recorded-fit-pages' maintenance contract (signposts 4a, 5a, 6a).

Rejected: union of recorded and drawn pages (A's draft: same slug cannot carry two versions under exact coverage and one hash, pagesHash ignores extra pages, maintenance would tolerate redraw failures); always draw (reverses recorded-fit-pages); always recorded or write the sitemap first (deadlock or breaks phase A/B); infer intent from ledger, pools or draw success; change only dilutor-fit (preflight and topic-facts disagree).

Standing dissent: none.

Drawing:

```text
research (plan)  --> fit on drawn pages --> network-plan gate (same draw)
maintenance      --> fit on saved pages --> swap / rebalance / topic-facts
```

Excluded: the recorded-pair re-derive and its comparison (forks/recorded-pair-key.md) belong to recorded-pair-rederive, which consumes this leaf's prospective binding; this leaf changes no link-plan or dilutors allocation.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: Use hand-written judgments as deterministic boundary inputs for the page-selection and allocation cases. Run the real producer and consumer commands. This does not replay a model stage or claim to prove judgment quality, and requires no model call or new proof machinery. (A,B) Criterion 4 is a consequential negative written at charting. No new machinery: fixtures and temporary directories inside tests only. One deliberate break: plan selection falling back to recorded pages turns criterion 4 red.

## Leaf architecture

Owned surfaces: `.claude/skills/_shared/scripts/site-draws.ts` (a named prospective-plan selection beside `fitPageSelection`/`recordedFitSites`, built on `previewSiteDraws` plus network-plan's final title projection); `.claude/skills/arch-discover-providers/scripts/dilutor-fit.ts` (`boundFitInput` and the preview/freeze/check modes take the caller's page source); `topic-facts.ts` (`boundFactsInput` dispatches by the same choice, keeping the recorded API); `build-pools.ts` recorded check and fit verdict; `.claude/skills/arch-discover-providers/SKILL.md` (network-research passes plan selection; maintenance steps keep the default); `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` fit gate (on a cycle-free recorded rerun the expected pages are the projected draw it already holds, one home-title form); the shared final-title projection (business-name home, snapshot titles), extracted so network-plan and the selection use one definition. The finalize/build-pools-file, finalize/dilutor-fit and finalize/topic-facts subroutines carry the caller's page-source choice consistently in their existing command examples and invocation instructions. (A,B)

Literal interface: the page source is an explicit caller choice at the CLI of dilutor-fit, topic-facts and the build-pools check (spelling for the plan; default stays maintenance), dispatching to named functions, never a boolean inside the shared selector.

State changed and consumers: the fit artifact's `pages_sha256` binding may now hash prospective pages. Consumers: `dilutor-opener.ts` `loadSwapContext` (keeps recorded selection, must report STALE on prospective evidence until the plan commits), `network-plan.ts` fit gate (prospective on cycle-free reruns), `topic-facts.ts`, `build-pools.ts`. The dual home-title acceptance in network-plan's gate exists only because two projections existed. Prospective plan checks use the single canonical emitted-title projection. Legacy evidence that disagrees reports STALE and uses the existing producer remedy. Recorded maintenance keeps its recorded-page contract; no alternate hash is accepted as a substitute for the requested projection. (A,B)

Exclusions: update-cycle paths unchanged; pagesHash fields unchanged (subject gap is Off route in the chart); no new repair command.
