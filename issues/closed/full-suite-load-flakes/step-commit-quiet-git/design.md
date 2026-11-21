# Design: step-commit-quiet-git

## Binding decisions, verbatim

### Session signposts (issues/chart/design-lane-runs/forks/signposts.md, copy in issues/chart/full-suite-load-flakes/forks/signposts.md)

A's picks under full autopilot (signposts: A), 2026-11-19, not operator words:

- 1a. Reason: locked decisions settle design-lane-runs fastest and the consumer already runs that change; review-copy-cost next because its consumer patch must land before the consumer's framework:update --overwrite (B R3) and it consumes the #734 pin leaf; area-facts-in-context last because it rewrites text the waiting town-pages leaf owns (B G1, C Q4). Rejected 1b: delays the consumer-patch charts. Rejected C's test-run-fixes first: lowest value.
- 2a. Reason: locks are operator answers; whole consumer patches carry stale hunks (C). Rejected 2b, 2c.
- 3a. Reason: removing over adding; standing-design script-check line. Rejected 3b.
- 4a. Reason: price and speed; last session's paid launches were refused by this host and parked whole charts (B, C). Rejected 4b.
- 5a. Reason: chart-issues split rule; #729 is a bundle (B, C). Rejected 5b.
- 6a. Reason: consumer repos are outside the destination; live-network migration is unasked scope (B Q4). Rejected 6b.
- 7a. Reason: #734 is locked; 7b needs a Fix-bar finding against it, which no one showed. Standing dissent: C prefers 7b.

Account: the session prioritizes landing the operator's locked decisions and consumer patches upstream, fixing wrong state where it is created, and dispatchable leaves proven on recorded data; it gives up live runs, migrations of deployed networks and any compatibility fallback.

Hard limits: no edit in any consumer repo; no live mutating outside call (Cloudflare, D1 hosting ledger, Lens, registrars); no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

### Operator rule carried from merge-gate (issues/chart/merge-gate/forks/load-flakes.md, Taken 2026-10-10, operator)

"Foreclosed: retries, capacity limits, a global timeout raise, a file-level deadline text check." Proof rule 5a there: a repair is proven by the failure reproduced, then passing, or the failing code path removed plus a test showing the replacement gives the same results.

### Split (issues/chart/full-suite-load-flakes/CHART.md)

A's pick under full autopilot, 2026-11-19, not operator words: four independent leaves under one issue, no blocked-by, by signpost 5a. The foundation-split case is excluded: owned by issues/open/phase-stamp-race/phase-stamp-fixtures.

### git-fixture (issues/chart/full-suite-load-flakes/forks/git-fixture.md)

A's pick under full autopilot (not operator words), 2026-11-19: 1a. The test's temp repo disables git's background work at init (auto maintenance and auto gc), so no detached git child writes into the gitdir. The forced-failure case keeps its rename. Done-criterion observes the trace: with GIT_TRACE2 on over the file's run, the fixture's commits start no detached maintenance, gc or repack child at head, and do at base; the five named cases pass at head.
Reason: removes the racing writer at the point it is created (signpost 3a); one setting, no new repo plumbing (B D5).
Rejected: 1b (needs a repoRoot rebind and cache invalidations for no remaining race, B D5); 1c (retries foreclosed 2026-10-10, guards the symptom).
Standing dissent: none. C originally proposed 1b plus a smaller initial commit and accepted 1a at the final check.

/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:

- Red-first: the bug is the background child writing into the gitdir. Criterion 1 reproduces it at base by trace and shows it gone at head. No added assertion on config keys (B D6).
- No retry around the rename and no second repo for the forced case (fork Taken).
- No load harness needed: the cause is a racing process, not a deadline.

## Leaf architecture

- Owned: `.claude/hooks/tests/step-commit.test.ts` (fixture setup at the top of the file, where the temp repo is initialized).
- Not owned: `.claude/hooks/infrastructure/step-commit.ts` and its production commit path. Detached maintenance in client repos is normal git and out of scope.
- Fact (B GIT_TRACE2 run, 2026-11-19, git 2.56.1): every fixture commit ran `git maintenance run --auto --no-quiet --detach`; the first spawned `git repack -d -l --cruft --write-midx`.
- Open for the plan: which settings stop every detached child on the installed git (auto maintenance and auto gc are named in the fork; B did not test `gc.auto=0` alone), confirmed by criterion 1's trace.
- Exclusion: `.claude/hooks/tests/held-files.test.ts` also renames `.git` but has no recorded red; not touched.
