# Design: anchor-peer-charge

## Binding decisions, verbatim

### Signposts (issues/chart/state-field-bugs/forks/signposts.md, Taken)

A's picks under full autopilot, not operator words: `1a 2a 3a 4a 5a 6a 7a`.

- 1a: decided by harm and speed. The first chart's five point defects are independent and quick to chart, and three of them stop live client work today (#631, #634, #649). Rejected 1b: no first-chart leaf depends on test-proof-integrity. Standing dissent: C would take test-proof-integrity and installed-site-recovery first.
- 2a: decided by the systems pass: the check stock only grows, and 19 seeds are checks that fail correct work or pass broken work. Removal over adding. Rejected 2b. No dissent.
- 3a: decided by the lessons-to-checks loop (12 lesson-mined seeds) and the operator's message 4 asking that the essence gets fixed so these do not recur. Rejected 3b. No dissent.
- 4a: decided by the self-pinning finding (C,D,E). Function over form. Rejected 4b. No dissent.
- 5a: decided by the fresh-install loop (all seats). Simplest rule that removes the dead ends without writing consumer project files. Rejected 5b (keeps the lockout) and 5c (writes client files from an update). No dissent.
- 6a: decided by 16 or more seeds read on older installed copies and #647's partial landing at head. Rejected 6b. No dissent.
- 7a: decided by the systems pass and every seat's leaf-size answer. Rejected 7b. No dissent.

Session account: this session prioritizes removing the four root mechanisms over patching each report, and it gives up speed on the low-harm text and feature seeds, which go last.

Hard limits, recorded once: charting proofs and leaves read client repos read-only; no live client writes, deploys, redirect reruns, network-plan reruns or paid calls without an operator grant row; committed fixtures use scrubbed synthetic domains.

Session instructions carried to every chart (operator messages 2 and 3, verbatim in INTAKE.md): after each chart is handed off, A nudges the w-framework tab agent (hc t1xw) so it can start `akrogon next`. The standing grant applies to leaf reviews as recorded under Needs.

### State field fixes (issues/chart/state-field-bugs/forks/state-field-fixes.md, Taken)

- 1a: decided by `peerState` (a peer reaching the allocator has always drawn) and the seed reproduction. Rank and footer halts stay, home sites cycle as today, and the halt names the `anchor_distribution` recovery. Rejected 1b: the drift has no reader. Standing dissent: E would drop the `peerCapacity.home === 0` clause, and C's evidence (config can shift after peers drew) keeps it.

Leaf split: five independent leaves in one issue, with no blocked-by. The shared `unit-outcomes.ts` file is a merge-order matter only.

Excluded here: the other picks belong to their own leaves.

Split correction 2026-11-18 (A, autopilot): four standalone issues of one leaf each, and each leaf's sources name only its own seed. 3a (family-route-unit, #649) is parked off route on late need N7. Source: issues/chart/state-field-bugs/forks/state-field-fixes.md, Taken.

### This leaf's final shape (issues/chart/state-field-bugs/slots/state-field-fixes-final-shape-r3.md, Q1)

· #631 (leaf anchor-peer-charge)

- Delete the `peerCapacity` subtractions in `poolLeft`, `brandedLeft` and `partialLeft` of `assignSiteAnchors`; tokens are plain deficits.
- [corrected, C over D,E] Keep `peerCapacity.home === 0` in the "partial_match needs a home site" halt: it halts only when the network has no home site at all.
- [corrected, B,C,D,E] Keep the existing rank and footer halts for a type that live peers already exhausted; home sites keep cycling as today. The halt text names the recovery: change `anchor_distribution` or the affected set (D).
- Rewrite the test that pins the double charge to assert counts and valid placement; edit the function comment and `anchor-allocation.md` in the same diff.

### Standing design

/home/ivan/.akrogon/current/skills/chart-issues/assets/standing-design.md: interpretation for this leaf. Every done-criterion is proven by its own fixture test at the script or hook boundary, which is the cheapest test that catches the failure. A bug-fix criterion shows its test red before and green after. No model or outside stage is under test, so there are no recordings, paid calls or live runs. A test that pins a literal the change removes is rewritten to assert the property or deleted with its reason (signpost 4a). No test keeps a hand-copied list of another file's entries. Client repos stay read-only, and every proof runs on framework fixtures.

## Leaf architecture

Owned: `network-plan.ts` `assignSiteAnchors` (deficit tokens, the rank, footer and partial halts and their text, the function comment); `.claude/skills/arch-plan-satellite-network/anchor-allocation.md` where it describes the peer charge; `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts`.

Consumers of the changed state: `runPlan` builds `usedByPeers` from the peers' `drawnAnchors` and passes it as `usedSoFar`. It is unchanged and now the only peer count. `peerState` guarantees that every peer has a recorded plan, and this leaf relies on that and does not re-check it. Home sites keep cycling `placeableOrder` (`restHomes`) once the deficit tokens run out, as today.

Open for the plan: whether a live network replanned after this change trips `PLAN_DRIFT` for affected sites planned before it (D). Prove it on a fixture only. No client network is replanned.

The test `anchor fallback beyond the deficit cycles placeable types, never exact_match` pins the double charge; it is rewritten to assert counts and valid placement (signpost 4a).

Excluded: a recorded shortfall field (1b, rejected); `peerState`; `exact_match` handling.
