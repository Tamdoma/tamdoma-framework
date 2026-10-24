# Review A: late-failure-supersede (check.review)

- Base (`AKROGON_BASE` per report): `5ccdda904cb41179a619325d85014d653f77c198`
- Reviewed head: `8a80781b477f487c012ab16da67aec112b40190e` (working tree clean, matches)
- Diff: 2 commits — `b2d8870c9` tests (130 lines, red-first), `8a80781b4` product (29 lines)
- Frozen test file `phase-advance-decisions.test.ts` blob `a868f4c88e7bda026cf5c8dc3f719e0f9b9c40ba` matches `state.yaml` frozen hash; no post-fix test edits.

## Verification evidence

- `check review-a-decisions: 0` — `implementation/check-review-a-decisions-1792571174626-2341964.log` — full decision file, 88 pass / 0 fail on reviewed head.
- `akrogon verify` — receipt `3c58e879-342a-464f-8e31-dd86b82ca4ec` reused, tree `76ad282...` matches head; cheap green per `implementation/check-cheap-1792570949589-2294133.log`.
- Report's cited logs confirmed on disk: C1 red at base (`Expected "advanced" Received "refused"`, c1-late-rerun-red), C2 red at base on the cross-slot half (c2-worker-identity-red), C1+C2 green at head (c1-c2-green), C3/C4 green at base and head (preservation), 88-pass full file, 37-pass replays.

## Criterion-by-criterion

- **C1 (failed units record, clean rerun opened before it closed):** `recordSupersededByRerun` bounds `other.record.opened_at > entry.record.opened_at` with `completed_at !== undefined` and `failure_evidence === undefined`, identity on `handoff.skill` + blueprint + phase, per D1. Test seeds `record.skill: meta-batch-slot-6` / `-7` with `handoff.skill` the worker name (D5); `evaluateAttempt` runs in `seedRecord` so unit outcomes are real. Red on base code, green on head. Passes.
- **C2 (worker identity across slots):** same-slot other-worker (`test-pa-peer` on `meta-batch-slot-6`) refuses `not superseded`; same worker on `meta-batch-slot-8` advances. Exercises both directions of `handoff.skill` identity. Red on base, green on head. Passes.
- **C3 (unproven unit still blocks):** manifest rewrite drops `u2`; the failed record's `handoffUnitIds` still demands `u2`, which never proves. Refusal names `u2`. Green at base and head. Passes.
- **C4 (gate record keeps opened-after-closed):** gate path via `checkGateRule` → untouched `recordSuperseded` (`opened_at > closed_at`); test moves `opened_at` past the close to advance. Green at base and head. Passes.

## Plan decisions

- D1 `recordSupersededByRerun` split, no mode flag: implemented verbatim, `attempt_records` branch mirrors with `handoff.skill` identity (D7 — `attempt.skill` copies `record.skill`, so the `attempt.skill ??` fallback would make the branch dead for slot reruns; deviation documented in plan D7 and correct).
- D2 `recordSuperseded` untouched: confirmed byte-for-byte outside the diff; all other call sites (manifest no-units :492, gate :538, plain phase :861, triage `replaced` :729) keep opened-after-closed + `record.skill`.
- D4 gate paths keep `record.skill`: gate phases are direct Skill invocations; limitation recorded in plan/report, not a defect.
- D6 docs: `halt.md` describes the unchanged gate/plain rule ("later same-skill dispatch supersedes") — accurate. `parallel.md` close contract ("excused by acceptance or proof") still holds; the units-path supersession is the proof mechanism. No documented behavior changed.
- `records` is always `blueprintPhaseRecords(state, blueprint, from)` — blueprint+phase pre-filtered, so the `replacements` filter's skill-only match is consistent with `recordSuperseded`'s shape.
- Unfinished-with-`failure_evidence` records: `recordSupersededByRerun` drops `recordSuperseded`'s `completed_at === undefined` early-false, but `recordExcusedByProof` still requires `termination_records[key]` for unfinished forked records (live-writer lock) and `isNeverForked` covers the rest. Semantics preserved.

## Nits

- **N1 — `replacements` filter (D3) has no coverage.** The four tests never seed `state.hard_breaks`, so `dispatchBreakBlocking` returns false before the `replacements` filter runs; the `record.skill → handoff.skill` change there is unexercised. Deferred: no done-criterion names the hard-break-with-replacement scenario, the change is in the direction of worker-identity correctness, and the old path had no coverage either. Promoting evidence: a seeded `hard_breaks` entry on the failed dispatch where only a different-slot same-worker record proves the units — if the close still refuses, this becomes a Fix.
- **N2 — none material beyond N1.** `recordSupersededByRerun` self-match impossible (`opened_at > opened_at`); empty `handoff_path` handled identically to `recordSuperseded`.

## Verdict

`nits`
