# Findings and exit

## Question

Q1 What is one finding? (a) one per cause `{cause, judgment, producer, summary, routes[], evidence}`, the reviewer given the previous round's cause list and a closed judgment list; (b) per-route rows with an added `cause` field grouped in the report.

Q2 Where does an answered decision live? (a) a "change it" answer is a repair in the owning source; a "keep it" answer is a sanction in the existing `sanctions.yaml` scoped to the cause; the reviewer reads sanctions before judging and a sanctioned or operator finding no longer stops a page's carry; (b) a new decisions file; (c) hook state `residue_acceptances`.

Q3 How does a walk's review-repair loop stop? (a) carry by render ends re-raising on unchanged pages, and Repair Lane points at the existing halt-protocol bound (2 repair rounds per check per artifact, `HALT: INCOMPLETE` on exhaustion); (b) the reviewer marks each finding blocking or advisory and the gate passes with advisory items only; (c) an operator-set round or spend cap in the mini-blueprint plan; (d) `batch-lane.ts repair` refuses round 3.

### Carries

- Locks: forks/seed-828.md, seed-829.md, seed-804.md; signposts 1a, 3a.
- Standing design: no count, share or score stands in for a model's choice; a process bound needs a named source.
- Related: forks/review-unit.md.

## Findings

Rebuttals: ../slots/forks-rebuttal-B.md, forks-rebuttal-C.md. A checked `batch-lane.ts` `repair`: it freezes each run's envelope as `<gate id>.<repairs file>` in that gate run's receipt dir and writes handoffs carrying `round`.

See ../slots/map-A.md, map-B.md, map-C.md and ../slots/forks-merged.md.

## Taken

A's picks under full autopilot, 2026-11-22: Q1 a, Q2 a with B's paste-ready entry, Q3 d with carry, with these binding parts.

Q1 a. One finding per cause: `{cause, judgment, producer, summary, routes[], evidence}`. The reviewer gets the previous review's cause list and reuses a cause id or mints one; matching is the reviewer's call, recorded in the finding. `gate-repairs.ts` fans a cause out to repair units by script through `.page-map.json`. The `site-review:<route>:<judgment>` token becomes a cause token. Reason: #828 expected one finding per class with its route list; Buffalo review 53d91305 had 68 summaries for about 15 causes. Rejected: b (the model still writes every row).

Q2 a. A "change it" answer is a repair in the owning source. A "keep it" answer is a `sanctions.yaml` entry with `rule_id` the review's id and `scope` the cause id, written by the operator: `sanctions.md` "hand-written only" stays. The review prints a paste-ready entry (`rule_id`, `scope`, `date`, blank `justification`) for each open operator cause, once per cause with its page count (B D16). The review reads sanctions before judging; a sanctioned cause is one WARN line in the log and is not in `operator_dispositions` (B D18). An open operator cause stays listed once per cause, carried forward on carried pages (B D17). A sanction no finding refers to is printed as unused. The scope-by-cause match lives in the rendered review's resolver only, so other register consumers are unchanged. Reason: one home (signpost 1a), no new file, no agent self-approval. Rejected: C's orchestrator-appends option (changes the rule for every register consumer, so an agent could sanction a build gate, B D16), b (second home), c (voided by every rebuild).

Q3 d with carry. Carry by render (review-unit Q3) stops re-raising on unchanged pages. The existing HALT Protocol bound, 2 repair rounds per check per artifact with artifact read as the repair unit (page file) (B D13), is enforced by `batch-lane.ts repair` from product state: it counts the unit's earlier repair rounds for that phase and refuses a third with `HALT: INCOMPLETE` listing the open causes; the round number is not trusted from the caller (B D12). Repair Lane names this exit and `mini-blueprint-plan.md` points at it. The reviewer may route a cosmetic defect it judges not worth a repair round to `producer: operator` with its reason, one row in the Step 3 producer table, so a nit-only round passes with the nits printed (B D14). Reason: #829's lock asks to remove or simplify; the number is the framework's own contract, and Buffalo's walk ran 9 reviews with the rule present as prose (B D11). Rejected: a alone (prose did not hold), b severity field (drift seen in Buffalo; the operator row already gives the exit, B D14), c (needs an operator figure).

Standing dissent: C prefers a `blocking | advisory` field in the schema (C rebuttal 3); A's pick gives the same exit through the existing producer row.

Correction 2026-11-22 (A, after final checks ../slots/forks-final-check-B.md C2 to C6 and forks-final-check-C.md 3, 4):
- Q1: unit binding stays where Step 4 has it (the assembly and composition manifests via render-coverage "Page-unit derivation"); Step 4 binds each route in a cause's `routes[]`, and `batch-lane.ts repair` already coalesces same `{producer, unit_id, kind}` entries. `gate-repairs.ts` does not read `.page-map.json`. The reviewer's cause list is the previous review's causes plus every sanctioned cause id for the review's `rule_id`; a cause id is a readable slug (B C6).
- Q2: the printed entry carries all of `REQUIRED_FIELDS` (`rule_id`, `scope`, `authority`, `justification`, `date`) as a commented YAML block with placeholders, so pasting it unfilled cannot make `loadSanctions` throw for every register consumer (B C5).
- Q3: the count is per unit and per repair kind (the check), since the phase was entered (`phase_entered_at`, read by `checkGateRule`), over the frozen envelopes earlier gate runs of that phase left; a walk re-entering the phase starts at zero (B C3, C4; C 4). Where those envelopes are found across per-run directories is an `Open for the plan:` item the leaf must answer from product state, never from the caller's `<round>`.

Correction 2 2026-11-22 (A, after leaf reviews ../slots/leaves-review-B.md X1 to X3 and leaves-review-C.md repair-round-bound 1; pending final check):
- Q3: the bound is counted at the gate, not at `batch-lane.ts repair`. Every repair exit on main ends with a gate rerun (`parallel.md` Repair Lane "Exits by cause": batch repair, `apply-change` for a shared project file, the writer and data lanes, the operator lane in `finished-site-review.md` Step 4), and every gate run calls `gate-repairs.ts emit` (Step 4 epilogue). Buffalo's walk never reached `batch-lane.ts repair` (no `findings.json` or `repairs.json` in any review folder, B X1), so a count there would leave #829 unbounded.
- Q3: `gate-repairs.ts emit` counts, per unit and repair kind (the check per artifact), the consecutive earlier runs of the same gate whose findings named that unit with that kind and a non-operator producer; a run where the unit had no such finding ends the chain. When the current run would make a third, emit exits non-zero with `HALT: INCOMPLETE` naming each exhausted unit, its kind and items, and writes no envelope, so `checkGateRule` cannot close the phase. This replaces the `phase_entered_at` bound: mini-blueprint walks run in direct mode, where `phase_entered_at` is not written (C 1). A walk ending in a passing run starts the next at zero; after a halt the unit keeps halting until it passes, is sanctioned, or the operator changes its source.
- Q3: earlier runs of the same gate are found by script from the run directory (`gateRunDir`, the `dirname(log_path)/<id>/` form test-verify gates use) in that directory's parent; run order and telling apart a reused gate handoff id (B X3) are `Open for the plan:` items. Gates whose run directory takes another form (`run_dir`, `report_dir`, `_variant-review`) are unchanged in this leaf, a stated limit.

Correction 3 2026-11-22 (A, after final checks ../slots/round-bound-check-B.md K1 to K5 and round-bound-check-C.md 1 to 3; replaces Correction 2's count details):
- Q3: `gate-repairs.ts emit` counts sibling envelopes (`repairs.json`) of the same gate, keyed by the findings document's `route` and `blueprint` and ordered by envelope file time, per unit and repair kind: consecutive envelopes whose `repairs[]` staged that unit with that kind (C 3, B K4). A third consecutive failing run writes its envelope as today, so `operator_dispositions` still print, and exits non-zero with `HALT: INCOMPLETE` naming each exhausted unit, kind and items; `checkGateRule` already refuses while `repairs` is non-empty (B K5).
- Q3: the chain ends only at a run whose envelope did not stage the unit for that kind (fixed, sanctioned, or moved to operator). After a halt, a later failing run on that unit halts again, in a later walk too: two automated rounds were spent on it, and the operator fixes it by hand or sanctions it (B K3, accepted consequence). "Or the operator changes its source" is dropped (C 2).
- Q3: the rule reads "third consecutive failing run". A unit whose `rendered_review` repair the lane deferred behind `failing_checks` (Repair Lane step 4) can halt after one `rendered_review` round; stated limit (B K2).
- Q3: direct-mode gate runs never reach `emit` (`test-verify/SKILL.md` epilogue runs `run-dir` first, and `resolveHandoffPhaseDetailed` refuses `mode: direct`), so mini-blueprint walks get this bound once mini-blueprint-path (#816) makes their verify handoffs reach `emit`; recorded as an agent finding in that chart's intake (C 1, B K1). Rejected: B's count over the `site-review.json` chain, since a refusal must follow judging and no script runs after judging in direct mode, and a count before judging halts a defect the last repair fixed. Standing dissent: B prefers the chain count (B K1 a).
