# Fork notes brief: reservation-size (slot B)

You are slot B for the chart door (slot A, t3k) in /home/ivan/Work/infra/tamdoma/framework, full autopilot. Work read-only except your return file.

## Task

Write blind notes for this fork, per the note definition in /home/ivan/.claude/skills/chart-issues/assets/questions.md, section `## Blind peer exchange` (the paragraph defining the five parts of a returned peer file). Your own position, not a review.

## Fork

/home/ivan/Work/infra/tamdoma/framework/issues/chart/link-plan-drift/forks/reservation-size.md, sections `## Question` and `### Carries`: how many candidates a pending dilutor_refresh idea reserves, keeping fair-share non-overlap and the global carrier cap (#573, first half). The withdrawn-link verify question is a separate fork; do not settle it here.

Settle at minimum: why pass 2 of `selectSwapCandidates` exists (what the dilutor_choice judge needs from a list longer than one, and what a null choice costs: NO_REPLACEMENT_CHOSEN, REBALANCE_SAME_CANDIDATES); whether the fix is a smaller per-idea reservation, a re-share of all unchosen same-site pending ideas whenever a new same-site idea arrives (the drain/rewrite path already rewrites pending ideas holding a withdrawn URL), or something else; what happens to an idea that already holds a valid choice file; how predeploy swaps and rebalance-dilutors (same selector) both behave; and the cost in paid choice re-judgments.

## Permitted context

- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/link-plan-drift/INTAKE.md, section `## Source: Tamdoma/tamdoma-framework#573`.
- Signposts: /home/ivan/Work/infra/tamdoma/framework/issues/chart/link-plan-drift/forks/signposts.md.
- Live surface: `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts` (selectSwapCandidates, passOneMatching, recordSwapIdeas, pending drain), predeploy-dilutor-swap.ts, rebalance-dilutors.ts, update-units.ts (choice validity), finalize-network.ts (NO_REPLACEMENT_CHOSEN), subroutines/units/dilutor-choice.md, `.claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts` (cap, projectedDilutorTally), `.claude/workspaces/seo/satellite-network/runbook.md` (predeploy_dilutor_swap, rebalance_dilutors), issues/closed/recorded-plan-fit/fair-share-candidates/ (brief, design, plan), and any closed leaf for #551 or #543 you find.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges. You still choose your own evidence.

## Return

Write your notes to /home/ivan/Work/infra/tamdoma/framework/issues/chart/link-plan-drift/slots/reservation-size-B.md, then run:

hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/link-plan-drift/slots/reservation-size-B.md"
