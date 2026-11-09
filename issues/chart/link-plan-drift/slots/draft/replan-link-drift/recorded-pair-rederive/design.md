# Design: recorded-pair-rederive

## Binding decisions, verbatim

Signposts (A's picks under full autopilot, verbatim from forks/signposts.md `## Taken`):

A's picks under full autopilot (operator words "Full autopilot mode (signposts autopilot, too)", door pane t3k 2026-11-08), not operator words:

1a, 2a, 3a, 4a, 5a, 6a, 7a.

Account: this session puts first removing failures at their source with the fewest new parts, keeping consumers independent and normal runs free of new spend. It gives up full feature builds (#575 shared memory, #576 a paid generation lane by default), new repair commands and waiver switches. No handed chart is dropped.

### recorded-pair-key (forks/recorded-pair-key.md `## Taken`, verbatim)

A's pick under full autopilot (not operator words), 2026-11-08: **1a**.

Decision: on a non-update recorded rerun (no cycle history), network-plan derives the link-plan/dilutors pair through the ordinary fresh allocation path (config order, same peer anchor totals, same evolving cap tally, never seeded from the recorded pair), masks `generated_at` and every `verified_at`, and compares canonical documents with array order kept. Match: the recorded bytes stay. Mismatch: both files are replaced together inside the existing phase A/B all-sites stage boundary. An allocation refusal halts with its existing code; never falls back to the recorded pair.

Binding avoidance mechanisms: masked comparison (an unchanged rerun with a different `--now` leaves both files byte-identical); update runs, appended pages, recorded append fits, swaps and checkDrift untouched; written content bytes never touched by network-plan, reconciled by the existing content-prep, writing and content-verify lane; a successful plan claims the plan contract only.

Reason: the derivation is the key, so every input the allocator reads is covered without a hand-kept list (signpost 5a). Decided by signpost 5a.

Rejected: 1b slug equality (misses client target URL, placement, rank/home slug, anchor type, eligibility, page kind); 1c stored input hash (schema bump, drifting dependency list); halt on written content (B, withdrawn: no existing check or recovery could clear it, signpost 4a); always reuse or warn (ships disagreeing files).

Standing dissent: none.

Drawing:

```text
rerun (no cycle history)
  derive pair from current inputs
  mask generated_at / verified_at
  equal? -- yes --> keep recorded bytes
         -- no  --> stage new pair (phase A), rename all sites (phase B)
```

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

replan-fit-pages is copied because this leaf consumes its prospective fit binding; the selection itself is owned by replan-fit-selection (blocked-by).

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: Use hand-written judgments as deterministic boundary inputs for the page-selection and allocation cases. Run the real producer and consumer commands. This does not replay a model stage or claim to prove judgment quality, and requires no model call or new proof machinery. (A,B) Criterion 1 is the masked-comparison property; criterion 4 is the consequential negative. Criterion 5 invokes the real fit producer and network-plan consumer to prove their dependency wiring; hand-written boundary judgments suffice. Page coverage is observed in emitted artifacts. No model-writing or full verify chain is required. (A,B) One deliberate break: reverting to reuse-without-compare turns criterion 2 red.

## Leaf architecture

Owned surfaces: `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` planSites (the recorded branch `if (!updateRun && isPlanRecorded(ledger))` becomes derive-then-compare), the cap tally order in pass 2 phase A, and its tests.

Literal behavior: derive with allocateEligibleDilutors and allocateSiteLinks exactly as the fresh branch does, from `state.drawnSitemap`, placement, anchor type, effective client target, citations, eligibility and the evolving `dilutorTally`; load the recorded pair with the existing typed loader (missing or invalid still halts); compare canonical JSON with `generated_at` and every `verified_at` masked; keep the recorded objects on equality, else use the derived ones; admit the final pair's URLs to the tally once.

State changed and consumers: `04-content/link-plan.json` and `dilutors.json` can now change on a cycle-free rerun. Consumers: write-satellite-content prepare-briefs (re-run in phase order after network-plan), verify-network loadSiteInputs (`PLANNED_PAGES_MISSING`) and its link checks (`client_link_missing`, `dilutor_link_missing`, `outbound_link_unplanned`), checkDrift for snapshot sites (unchanged). Open for the plan: whether the tally must be computed from derived pairs for all affected sites before deciding equality (it must match a fresh run's tally in config order; confirm against the existing fresh-run tests).

Exclusions: `updateRun` path, appended pages, recorded append fits and applyDilutorSwaps unchanged; written content never touched; fit selection owned by replan-fit-selection.
