# Brief: copy-judgment-bound

## What

`write-satellite-content/scripts/verify-network.ts`, its verify phase procedure (`subroutines/phases/verify.md`) and the content-verify route in `_shared/scripts/gate-repairs.ts` make one content-verify phase entry a bounded copy cycle:

- The first judged verdict of the entry is a full whole-network judgment, as today. Later judged passes are rechecks: recorded findings are kept or closed by reference to the stored verdict, and a new finding must name a page whose judged evidence entry changed since the latest judged verdict, routing repairs only to its changed affected pages.
- The cycle state lives in `00-network/copy-judgment-state.json`, written only by `verify-network.ts`, keyed to the phase entry read through `hooks/infrastructure/phase-actor.ts`, and counts copy repair rounds (bound 2).
- At the bound, or when a residual routes to no page, the run halts fail-closed with no `repairs.json`, naming each residual by reference. The operator's per-residual answer (accept with a reason, repair again, or stop) goes to the next run as decision arguments; accepted residuals are emitted as `operator_dispositions` with the reason, so `repairs: []` lets `advance-phase.ts` close content-verify unchanged.

Floor findings (`cross_site_sentence_repeat`, `cross_site_heading_repeat`) and every other check stay fresh and blocking on every run.

## Why

GitHub Tamdoma/tamdoma-framework#505: on a 10-site consumer network, judged copy repair rounds grew 39, 96, 101 entries at roughly 1-1.5M tokens a round, because every repair stales a verdict bound to every page body, the session re-judges the whole network with no memory, the HALT Protocol's 2-round bound is counted by nothing, and residual copy findings have no accept path, so a non-empty `repairs` list holds the gate forever.

## Done-criteria

1. Within one content-verify phase entry, the copy repair-round count survives a new gate handoff id, a rerun and a changed evidence hash, and a run under a different phase entry starts a full judgment with count 0; a missing or mismatched phase entry and an unparseable state file each halt naming the condition, never starting a fresh cycle; for the invalid state the halt names the operator's `discard state` decision, which (with a reason) keeps the invalid file aside and starts a full judgment with count 0 in the current entry, and is refused while the state is valid. (A, from C)
2. A recheck verdict's recorded finding kept by reference (also as a subset of its pages) routes to its original affected pages even when they are unchanged; a new finding naming only unchanged pages is COPY_VERDICT_INVALID; a new finding on a changed page routes only to its changed affected pages; a page whose body changed outside the judged fields (headings, opening_paragraph, client_mentions, heading_sequence, exempt_sentences) does not count as changed, and a page absent from the baseline does.
3. The run that would route a third copy repair round, or whose only remaining copy finding routes to no affected page, halts with no `repairs.json` in the gate run directory and names each residual with its reference, pages and passages; `advance-phase.ts` then refuses to close content-verify.
4. A rerun carrying an accept decision with a reason for every residual emits those residuals as `operator_dispositions` with the reason and `repairs: []`, and `advance-phase.ts` closes content-verify; with a floor item still present on an accepted page, that item still routes and close is refused.
5. An accept decision is void when a judged entry of one of the finding's pages changed since the residual was recorded, and kept when only that page's body outside the judged fields changed; a decision naming a reference outside the awaiting set halts; an exactly repeated decision is a no-op; a repair-again decision allows exactly one further bounded attempt for the sent-back residuals, and a residual that routes to no page cannot be repaired again.

Proof: the existing suites, run directly by the implementer (`bun run test:satellite-content`; the content-verify close cases in `.claude/workspaces/seo/satellite-network/test/v2-close-order.test.ts`), with hand-written verdict, evidence and phase-state fixtures; every existing `test:satellite-content` consumer of the verifier keeps its outcome, with its fixture given the phase-entry state it now needs (B F27); merge verify runs them again. No live judge call.
