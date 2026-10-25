# Rebuttal, seat C: speedup-shape

Disagreements only, plus the two requested final positions.

## Wrong or unsafe in the merged picks

1. **Q1: "same runtime as `bun run` reports it" is not a usable denominator for I1.** `bun run --parallel` and `--sequential` over a script list print per-member `Done in` lines, no total. In my two runs today the totals exist only as external wall clock (26.7 s sequential, 14.1 s parallel). Fix the brief to external wall time of the complete command, same timer both sides. (For I2 `bun test` does print a total, 98.17 s, matching wall; either source works there if used on both sides.)
2. **Q1/Q4: "alternating before/after pairs" is unsafe if read as switching one worktree between base and head.** The leaf worktree holds the uncommitted or committed leaf work; repeated checkouts there risk measuring the wrong tree. The safe form is two pinned worktrees (base in one, head in the other) with runs alternating between them. The merged text does not say which, and the brief must.
3. **Q3: "temporary instrumentation is removed (B)" is recorded inside pick 3a tagged (A,B,C). I do not hold that as a blanket rule.** This same test already permanently injects an IntersectionObserver recording wrapper (`window.__ioCalls`, `playback-probe.test.ts` in the test at line 116) as its evidence mechanism. If an in-page pause/play event witness is what separates a missed click from a product defect, removing it after diagnosis deletes the evidence that justified the fix and lets a silent burn return. Diagnostic prints go; a witness the assertions stand on stays.

## Final position: Q3 inconclusive diagnosis

I concede B's line for the truly inconclusive case, and hold a narrower version of mine:

- If diagnosis cannot tell a missed click from a delayed or reverted pause, **no shorter attempt window and no new retry policy**. A re-click on a video that did pause and then resumed (the page's IO re-entry `play()` is documented in this test) toggles it the wrong way and changes the evidence. On a purely inconclusive result the leaf reports failure of the speed claim rather than restructuring the wait.
- "First click produced no pause at all," shown by an in-page pause-event witness plus `v.paused` staying false, **is** a conclusive diagnosis. Only then may the leaf re-resolve the toggle point and re-click inside the existing overall 60 s ceiling. That is not a shorter timeout: the overall bound, `measurePausePersist`, and every assertion after the paused precondition stay byte-identical, and a never-pausing toggle still fails. The existing test already re-clicks (retry loop, lines 184-188); the change is re-clicking on evidence of a miss instead of after a blind 60 s.
- Per-attempt timing stays out: no new 5 s (or any) attempt deadline is introduced without witness evidence for what the first click did.

## Final position: Q4 measurement windows

Rule in each leaf brief, self-arbitrated; no door coordination (A is right that the door has no post-handoff mechanism, and B's coordination has no enforcer). But alternating pairs alone are not enough, so the brief rule needs three concrete parts:

1. Two pinned worktrees, base and head, alternating runs between them (point 2 above).
2. A pair is taken only when no `framework:verify` or other leaf's timed proof is running on the host, checked at pair start (active run in `issues/timings.jsonl` check_start/check_end, or a matching process), with loadavg recorded beside each run as already agreed. A pair that overlaps a verify start is discarded and retaken.
3. Reason alternating alone fails: a concurrent core run does not inflate both sides equally. Sequential cheap under contention mostly waits its turn member by member; a 20-process parallel cheap competes as a burst, so the before/after ratio itself moves with load. My own numbers show load moving individual checks by 2-25× (`test:emdash-kit` 95.4 s loaded median vs 3.8 s idle), so ratio-under-load is not evidence for a 20% claim in either direction.
