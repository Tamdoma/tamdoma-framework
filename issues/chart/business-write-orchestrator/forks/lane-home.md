# Where the fix lives and how it reaches korvat

## Question

Q1: Where does the fix live: a late declared lane, prevention at info-gathering, a non-resetting return, softened consumers, or a combination?
Q2: How does the fix reach the korvat run stuck at `content-writing-prep`?

### Carries

- #109 Taken (operator 2026-10-01, `issues/chart/business-write-grant/forks/grant.md`): "no permissions for me to grant, just make it possible to write into during the info-gathering phase"; every other phase denies; no grant record.
- #109 owners Taken: business root holds only operator-owned facts.
- #179 (`issues/chart/analytics-apply-declined/CHART.md`): a late-needed record was moved into info-gathering.
- Map: [slots/map-merged.md](../slots/map-merged.md) F1, F4; rebuttals [B](../slots/map-rebuttal-B.md), [C](../slots/map-rebuttal-C.md).

## Findings

- (A,B,C) The declared-output branch of `business-write-gate.ts` `decideBusinessWrite` already lets a subagent write a declared business path in any phase, after invalid-selection, from-client, symlink and lookalike refusals (B correction: invalid selection refuses first). No skill declares `team/overview.md` or `products/sample-products/<slug>.md`, so `validate-handoff-schema.ts` `validateBusinessPaths` refuses such a dispatch today.
- (A,B,C) `ecommerce-website.md` Phase 0 has no `team/` folder and Phase 1 asks for no team record, while `write-content` Step 0.5 makes team mandatory for eight in-scope types (C correction: homepage, about, service, location, solution, industry, case-study, resource pages). Every ecommerce run reaches prep short of team.
- (A,B,C) `enter-blueprint.ts --at` resets the tuple and dispatch records (`hook-state-checkpoint.ts` `enterBlueprintChecked`). B: a separately designed non-resetting return is possible but adds suspended-phase state; rejected on cost, not impossibility.
- (B) Early collection can cover products known from an existing catalog, but cannot guarantee later discoveries, so prevention alone does not meet the destination.
- (C) The lane does not reopen #109's no-grant decision: the declared branch already precedes the phase check. A new arming record would reopen it.
- (B,C) Delivery to korvat is `/admin-factory-update`; acceptance on a disposable fixture, not on the operator's manual workaround. (C) The acceptance replay must write through Write, not Bash, since Bash never reaches the business gate (`pretool/pretool-bash-lease.ts` guards only `select-mockup.ts`).
- Research: better-than-training, inspected repo files above, 2026-10-21. Model-knowledge: workflow engines validate late-needed inputs before the gate that needs them rather than reopening earlier approvals; no practitioner write-up specific to phase-gated business records was found.

## Taken

A's pick under autopilot, 2026-10-21 (round 1 "1a 2a"):
- Q1 1a: one named collection skill writes missing business records through the existing declared-output lane in any phase, and ecommerce info-gathering collects team so the team halt stops recurring. Reason: only a late lane reaches a run past info-gathering without re-approval (destination), and the team gap is a blueprint omission every ecommerce run hits. Rejected: lane only (every ecommerce run still halts once on team), prevention only (fails the destination, korvat stays stuck), non-resetting return (adds suspended-phase state across tuple, checkpoints and dispatch records; B dissent: possible, only costlier), softened consumers (team gates generic copy on eight types), operator grant or arming record (reopens #109).
- Q2 2a: normal release; the operator updates korvat with `/admin-factory-update` and then uses the lane; acceptance is a disposable fixture seeded at `content-writing-prep` written through Write; the operator's manual write stays the stopgap for that one run. Rejected: pre-release korvat patch (separate approval and reconciliation).
