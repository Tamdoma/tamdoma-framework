# Rebuttal, fork review-facts, slot D

Disagreements only. Code read at HEAD 07d7438ba6 on 2026-11-12. Paths are under `.claude/`.

## Q1

- R1 I drop my O3 for O1. C's reason against O1 does not hold: `handoff-resolver.ts:948` fills a declared input key from `context.blueprintBindings[entry.key]`, the route declares `network_id` as a required input (`rendered-review-verify.md` frontmatter), and the blueprint binds it (`satellite-network-v2.md:10,101`). O1 needs no stamp reader, so it has fewer parts than O3.
- R2 O1 has a pitfall with no removing step. The writer takes the network from argv (`verify-rendered-review.ts` usage line, `<network_id> <gate_handoff_path>`) and only requires `id` in the handoff (`readGateHandoff`, :128-150). The close would take it from `inputs.network_id`. Two sources for one value can differ. Removing step: the writer halts when the handoff's `inputs.network_id` is missing or differs from argv, or reads it only from the handoff.
- R3 B's "only candidate for this gate" needs a stated key. `gateReceiptDirs` sees `handoff.phase` and `handoff.skill`, not the route. The spine fixture's gate handoff names skill `test-rendered-satellite-batch` while the blueprint row names `test-audit-satellite-network` (`satellite-review-spine.test.ts:215`, blueprint :71-73). The leaf must name the key and fix the fixture to match.
- R4 Line 17 is incomplete. `batch-lane.ts:451-455` fails `GATE_RECEIPT_UNBOUND` unless the envelope's directory is in `gateReceiptDirs`. So the repair dispatch for this gate breaks under any option that moves the writer without changing that list. O1 covers it. The `run-dir` CLI (`gateRunDir`) does not, and must not be used for this gate after the change.
- R5 Line 22, "Removed by a fixture", is a test, not a removing step. Fact now confirmed: the writer never deletes anything (no `unlink` or `rm` call in `verify-rendered-review.ts`), so after an accepted round a halted rerun leaves the accepted envelope in place and `resolve-gate.ts:62-71` reads it with no id binding. The subroutine's "absent on any HALT" is false in that case. Removing step: the writer removes the envelope at the start of each run, which makes the documented sentence true.

## Q2

- R6 O1 (A,B) has a pitfall with no removing step for built networks. "Fix forward" clears a stale halt only when the phase reruns. `network-plan`, `network-init` and `network-build` do not rerun on a finished network, so #614's network and every built network keep the stale halt on STATUS for good. Signpost 6a asks for a path to built networks. B's legacy inference is the only step offered, and C already calls it fragile.
- R7 O1's premise for `render-sites.ts` is wrong for one case. A pre-pass failure before the per-site loop (favicon plan, `recordPrepassFailure`, :536-543) has no site by nature. "Names its recorded targets" turns one network failure into N per-site failed entries, and a later run must then write N completions to clear them. That is more records for the same fact.
- R8 Line 32 lists "null covers every site as the halt source" as rejected by A, B and C, but C's own O2 treats null entries as covering every site for the displayed last error. The difference between C and me is only whether a failed latest entry sets the action. The wrong-clear case under my O3 needs a site that failed the plan, was then left out of the affected set, and is not `halted` in the ledger. No slot showed a path that produces such a site and still needs operator action.

## Q3

- R9 O2 (B,C) is judged without one fact. `checkPurchaseApproval` (`purchase-approval.ts:142-143`) already repeats the composition `sitesNeedingPurchase` then `assignedHostingAccounts` that `purchaseApprovalFor` (:120-121) holds. STATUS under O2 would be the third copy of the set-and-order choice. The extraction in O1 gives all three one call.
- R10 B's empty-pool branch before the resolver is a second copy of the condition at `purchase-approval.ts:97`. Catching the named halt keeps one condition.
- R11 Tag on line 53: I did not write the `per_site_overrides` label step. My notes said the ledger label, else "no purchase planned". I accept C's addition, since init records the assignment there.

## Q4

- R12 Line 67 may be read as "the verify run does not fail". It does. I ran `bun run --parallel --no-exit-on-error ok bad` on a two-script package: exit code 1. The flag only lets the other scripts finish. So wiring the file does block, and it is an N4 item as B and I said.
- R13 A's O3 premise, "a stale unit test reaches no production", misses the cost that was paid: #611 was filed because a leaf's own check ran this file and went red on base. Unwired tests still block leaves that name them, with no owner. Either wire it or delete the file. Leaving it unrun and present is the one state with no upside.
