# Sub-brief U6+U7+U10 — predeploy opener empty-candidate recording

## 1. Unit name

`predeploy-opener` (U6+U7+U10 of leaf withdrawn-dilutor-drop, wave 2)

## 2. Owned paths

You may modify ONLY:

- `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts`

Any other needed change belongs to another unit or is a mismatch. You may
NOT edit any test file. Do not `git add` anything outside your owned paths.

## 3. Preconditions and dependencies

- Creation commit: the leaf lane HEAD at spawn time, containing the
  wave-1 base `cf643c890c`, the wave-2 red-first tests `1c7af322cb`, and
  the integrated wave-1 implementations. In particular U1 already landed
  in `dilutor-opener.ts`:
  - `selectSwapCandidates` now writes `lists`/`byIndex` for every covered
    idea even when other ideas exhaust;
  - `repeatsRejectedCandidates` gained a fourth optional `withdrawn`
    param and returns false for a withdrawn `replace_url`; the mutable
    re-share rewrite loop already passes the withdrawn set;
  - `replannedPairs` is marked before the no-change check, so a
    drained-empty mutable pending re-selecting empty is not unreplanned.
  Read the current `dilutor-opener.ts` before assuming anything else.
- U2 and U3+U5+U8 are parallel workers in this wave on other files.

## 4. Goal and done-criteria

Brief criterion 1 (and the 5/6/7/8 opener arms): an empty candidate set
on a withdrawn URL is a planned outcome, not a halt.

1. In `predeploy-dilutor-swap.ts` (`runOpener`/`collectSwapIdeas` flow):
   when the selection result for an idea group is an EMPTY candidate
   list AND the idea's `replace_url` is being withdrawn in this run
   (or is already recorded withdrawn), the run records the refresh idea
   with `candidate_urls: []` and continues — exit 0. The withdrawal
   entry write is unchanged. Covered groups in the same run keep their
   real candidates.
2. The `PREDEPLOY_NO_CANDIDATES` halt survives ONLY for non-withdrawn
   exhaustion: a group whose replace_url is not withdrawn and which
   selects nothing still halts exactly as before (fair-share capacity
   exhaustion on live URLs). Check the current halt site and gate it on
   non-withdrawn rather than deleting it — implementation notes N2 in
   the plan: a non-withdrawn URL exhausting to nothing is still
   exceptional input.
3. The mutable re-share rewrite: a re-selecting pending idea whose new
   selection is empty rewrites its stored `candidate_urls` to `[]` in
   place (in the same ledger mutation), and the run does not halt on it.
   U1 already made the drained-empty mutable count as replanned; verify
   the CLI path honors it end to end.
4. The withdrawn exemption for `REBALANCE_SAME_CANDIDATES` is already
   wired inside `recordSwapIdeas` by U1 — verify the CLI passes the
   withdrawn set through correctly wherever it builds the ideas input,
   and make the smallest fix if a call site still withholds it.
5. U7 boundary (record-only, no behavior change): the overlap
   rebalance lane's `REBALANCE_NO_CANDIDATES` halt stays exactly as it
   is — do not touch `rebalance-dilutors.ts` (it is not in your owned
   paths) and do not alter the overlap lane in this file beyond what
   criterion 1-4 require.
6. Header comment of `predeploy-dilutor-swap.ts`: rewrite the behavior
   summary so it no longer claims an empty candidate set halts after
   only the withdrawal entry is added — an empty set now writes the
   withdrawal plus empty-candidate ideas and exits 0; the surviving
   halts are the non-withdrawn `PREDEPLOY_NO_CANDIDATES` lane and the
   overlap-lane `REBALANCE_NO_CANDIDATES`/`REBALANCE_SAME_CANDIDATES`
   rules, and the identical-candidates refusal never applies to a
   withdrawn URL. Keep the comment a summary of CURRENT behavior, no
   history.
7. Everything unrelated stays byte-identical: non-empty selections,
   cadence (slugs-less) re-shares, the deployed/live repair lanes,
   overlap accounting, ledger write shape for non-empty candidates.

## 5. Implementation constraints

- Lazy senior dev: shortest working diff. The empty-candidate recording
  is a continuation of the existing record path, not a parallel one.
- `ponytail:` comments only where you deliberately choose the smaller
  correct option.
- TypeScript strict. `bun run hooks:typecheck` must pass.
- Missing handoff inputs are the ONLY `MISSING_INPUT` cause.
- Do NOT weaken or edit any test. If a red test contradicts a brief
  clause, return a mismatch.
- No new abstractions (YAGNI).

## 6. Test requirements

Red-first proofs are already committed on the lane (eight red tests in
the predeploy suite). Your job is green without editing tests.

```
akrogon run-check --name u6-predeploy -- bun test --timeout 300000 ./.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts
akrogon run-check --name u6-select -- bun test --timeout 300000 ./.claude/skills/write-satellite-content/test/dilutor-opener-select.test.ts
akrogon run-check --name u6-typecheck -- bun run hooks:typecheck
```

The predeploy suite must go fully green — all 50 tests, including the
eight red-first ones: 'criterion 2: an empty candidate set writes the
withdrawal plus empty-candidate ideas and exits 0', 'criterion 4 (fair
share): capacity exhaustion writes empty-candidate ideas beside covered
ones', 'a stale pending idea whose sources no longer fit rewrites to the
empty list on rerun', 'a rejected predeploy group on a withdrawn URL
reopens instead of halting, including legacy ideas', 'withdrawal:
recorded once, deduplicated, and a rerun is never refused as unbound',
'a pending idea holding a valid choice keeps its list and choice bytes;
the blocked group takes the empty-candidate idea', 'a swap-made grouped
live pending drained by a later swap keeps its empty list and exits 0',
'an exhausted live group drains beside a healthy pending and is
byte-quiet on retry'. Cite the `check <name>: <exit> <path>` lines.

## 7. Required report

Fill section 8 with:

- the commit id (exactly one commit on top of the creation head);
- for each done-criterion: done/not-done and the proof;
- changed files with reasons;
- tests run with the `check` lines;
- known limitations and unverified criteria.

## 8. Return report

STATUS: MISMATCH — the brief is implemented and all eight red-first tests pass, but one pre-existing green test contradicts brief clauses 1/2 and plan N3; no implementation satisfies both. Evidence and the verified resolution path below.

Commit: `8faf913950` — exactly one commit on top of creation head `0ad7dcb33f`.

### Done-criteria

1. Empty selection on a withdrawn URL records `candidate_urls: []` and exits 0 — DONE. The exhaustion halt is filtered to non-withdrawn `replace_url`s; `selectedLists` fills uncovered indexes with `[]`, so new groups append empty-candidate ideas and covered groups keep real lists. Proofs: 'criterion 2: an empty candidate set writes the withdrawal plus empty-candidate ideas and exits 0', 'criterion 4 (fair share): capacity exhaustion writes empty-candidate ideas beside covered ones', 'withdrawal: recorded once, deduplicated, and a rerun is never refused as unbound' all PASS.
2. `PREDEPLOY_NO_CANDIDATES` survives only for non-withdrawn exhaustion — DONE. Gate: `exhausted.filter((entry) => !ctx.withdrawn.has(entry.idea.replace_url))`; halt detail iterates the same subset; the drain-persistence condition is untouched. Proof: pre-existing 'a live pending group drained to empty with no eligible replacement persists its drain before halting' (non-withdrawn mutable replace_url) and 'a fixed live pending drained to empty is the post-write halt with the drain persisted' still PASS.
3. Mutable re-selecting empty rewrites stored list to `[]` in place, no halt — DONE. Proof: 'a stale pending idea whose sources no longer fit rewrites to the empty list on rerun', 'a swap-made grouped live pending drained by a later swap keeps its empty list and exits 0', 'an exhausted live group drains beside a healthy pending and is byte-quiet on retry' all PASS.
4. `repeatsRejectedCandidates` withdrawn pass-through — DONE. `ideasFor` now passes its already-computed `lockedWithdrawn` as the fourth argument (the only call site that withheld it). Proof: 'a rejected predeploy group on a withdrawn URL reopens instead of halting, including legacy ideas' PASSES, 'a pending idea holding a valid choice keeps its list and choice bytes; the blocked group takes the empty-candidate idea' PASSES.
5. U7 boundary — DONE: `rebalance-dilutors.ts` untouched (not in owned paths); no overlap-lane change in this file.
6. Header rewrite — DONE: summarizes current behavior (empty set writes withdrawal plus empty-candidate ideas and exits 0; surviving halts are non-withdrawn exhaustion and unreplanned non-cadence drains; identical-candidates refusal never fires for withdrawn). 'docs: the header, runbook, liveness halt text and verify remedy name the command for live sites' PASSES.
7. Unrelated byte-identical — CANNOT CONFIRM: suite is 49/50, see mismatch.

### Changed files

- `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts` — the four changes above plus header; only owned path touched. No test file edited; probe copies used during diagnosis were deleted.

### Tests run

- `check u6-predeploy: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-exits/withdrawn-dilutor-drop/implementation/check-u6-predeploy-1796300362737-2283783.log` — 49 pass, 1 fail of 50; all eight red-first proofs green.
- `check u6-select: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-exits/withdrawn-dilutor-drop/implementation/check-u6-select-1796300366809-2284016.log` — 10 pass, 0 fail.
- `check u6-typecheck: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-exits/withdrawn-dilutor-drop/implementation/check-u6-typecheck-1796300374754-2284132.log` — clean.

### The mismatch

`deployed-dilutor-swap live repair > a cadence idea drained to empty preserves a new repair group on the same live site` (predeploy-dilutor-swap.test.ts:1961). Its fixture phase runs `runOpener(repo, W4)` where live site-3's page-c cites W4 and its eligibility row offers nothing else, then expects `prior.code === 1` with `PREDEPLOY_NO_CANDIDATES` and the cadence idea still holding `[W4]`. That halt fires only in the pre-write selection path, so the test can pass only when a WITHDRAWN-replace_url empty group halts — exactly what brief clauses 1/2 ("empty candidate set on a withdrawn URL is a planned outcome, not a halt"; the halt "survives ONLY for non-withdrawn exhaustion") and plan N3 forbid. Empirical proof on my implementation: run 1 exits 0, drains `cadence-old` to `[]` with `unreplanned cadence:true`, and records site-3's empty-candidate idea — matching the brief; `expect(prior.code).toBe(1)` is then unsatisfiable. The alternative gate that would pass this test (halting empty NEW groups on live sites) halts withdrawn exhaustion against clause 2, contradicts plan N3's "exhaustion of a withdrawn-replace_url idea is always the no-fitting-replacement case", and reopens the no-exit halt loop on live citers that this leaf exists to close. `git log -S` shows red-first commit `1c7af322cb` rewrote eight withdrawal tests but never touched this one; it stayed green only because its fixture transitively depends on the halt the leaf removes.

Verified resolution path (A's call, a test-file change outside worker scope): seed the prior state directly — write a `withdrawn_dilutors` entry for W4 into the ledger, as 'a cadence pending on a live site drained to empty...' and 'a fixed live pending...' already do — and drop the run-1 halt assertions. I verified in a probe copy that every run-2 assertion (empty cadence drain, preserved OLD_URL repair group, unreplanned receipt, empty `reshared`) then passes unchanged against my implementation. The test's purpose (the `drainedOut`/`appending` interaction fixed in `6c47f20aba`) is fully preserved.

### Known limitations / unverified

- `akrogon verify` not run (worker scope); other suites untouched by this file but not run.
- Commit `8faf913950` is the correct implementation per the brief and plan; keep or amend depending on A's resolution of the cadence test.
