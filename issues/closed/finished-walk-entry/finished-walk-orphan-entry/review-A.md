# Review A: finished-walk-orphan-entry

Base: 3695f13851f835aaa10a2d18cfc95fd98d1cc9b8. Reviewed head: 8a193295e17073de327687039be66b717ad0d3bf.
Diff reviewed: 2 commits (`500560f093` tests, `8a193295e1` product), 6 files.

## Evidence read

- `plan.md` (D1–D5, units/waves, CC breaks), `design.md` (Take 1a correction, B F5/F6, D B3/K4), `implementation/report.md` on the leaf folder.
- Product diff: `hook-state-checkpoint.ts` skip predicate + deferral prune, `walk-receipt.ts` optional `completed_at`, `recheck-completion.ts` completed-walk refusal + `phaseNow` hoist.
- Test diff: three new cases in `phase-advance-decisions`, one in `phase-advance-replays`, one in `walk-receipt`.
- Live surfaces: `sameBlueprintIdentity` (canonical file-key identity), `putDeferredProgression` producer key `session_id + ':' + (tool_use_id ?? window_key)`, `withProgression` snapshot parse, `replayKind`/`eligibility`/`main` control flow.
- A's proof logs: c1-green/c4-green/c5-green/reg-decisions/reg-lost-receipt/reg-replays all green on the reviewed head; `akrogon verify` green receipt.

## Criteria check

- C1 met: completed walk + own unfinished last-phase record + passed sibling → `entered`, both swept; proven at the `runEnter` boundary (red at base, green at head).
- C2 met: mid-walk refusal stays green (existing case), other-blueprint orphan still refuses naming its key.
- C3 met: gained-phase blueprint enters; predicate keys on saved phase, no blueprint re-resolution.
- C4 met: unfinished record refuses naming the left phase on both the unclaimed (fork-route) and deferral-carrying records; passed record keeps `completion already passed`.
- C5 met: receipt holds both records, orphan has no `completed_at` key; type optional, `hooks:typecheck` green.
- C6 met: orphan's `session-adv:tu-orphan` deferral deleted; unrelated `sess-other:tu-direct` deferral kept.
- Red-first order held (test commit `500560f093` before product `8a193295e1`); `Test-Change:` trailers present on the test commit; CC1/CC2/CC3/CC6 breaks shown red and reverted.

## Findings

### Fix F1 — stale "refuses on any unfinished record" contract in three doc surfaces the leaf's behavior change made wrong

- Realistic source: the leaf's own scenario — an operator or agent enters a blueprint in a workspace whose completed walk left an unclaimed record (Tamdoma#765, already happened in production on Sun Aesthetic Clinic). The doc texts they read before running the script are the contract.
- Consequence today: `.claude/skills/admin-select-blueprint/SKILL.md:82` tells the entry agent the script "refuses while any blueprint-mode dispatch record is unfinished", and the same claim sits in `.claude/hooks/infrastructure/hook-state-checkpoint.ts:931` (`enterBlueprintChecked` docstring) and `.claude/workflow/scripts/enter-blueprint.ts:4` (script header). All three are now false for a completed walk's own unfinished records, which this leaf deliberately enters and sweeps; a reader relying on the claim misdiagnoses the supported path back out of the orphan state this leaf creates.
- Criterion hit: criterion 1's entry path is the behavior that falsifies the claims.
- `plan.md`'s doc checklist ("no doc is affected — enter-blueprint.ts's header already describes refusal-then-receipt-then-delete without enumerating reasons") is wrong: the header does name the refusal condition ("refuses while any blueprint-mode record is unfinished"), and it is now partially false. Repair is a doc edit in the three spots (SKILL.md line plus the two headers) — e.g. qualify "unfinished" with the completed-walk exception; no test needed (doc claims, not literal-running text).

### Nit N1 — `current_phase_index: 4` in the completed-walk fixtures doesn't match the real final-advance write

`advanceFromChecked` writes `current_phase_index = phases.length` (5 for `test-adv-basic`) when `phase` becomes `completed`; both new `completedWalkState` helpers write 4 (index of `a4`). Nothing in the exercised path reads the index, so no failure today; promoted to a Fix only if a future reader trusts the fixture's tuple as the real completed shape. Reproduction: compare `hook-state-checkpoint.ts` `advanceFromChecked` `nextIdx = phases.length` with the fixture value.

## Verdict

`fix` — F1 (docs repair, one commit per surface acceptable to B; no code or test change needed).

No AREA.md in the diff. Doc check: three wrong claims found (F1); otherwise no documented behavior changed beyond the leaf's intent. No lesson line needed: the doc-gate lesson (grep every claim on a changed surface) already exists (learnings 2026-09-26) and its mechanism is review-side, not stopped by this leaf.
