# Review A — agent-ledger-files

- Base reviewed: `ffa7d3117b` (merge-base with `origin/main`)
- Head reviewed: `6164473024` (`f5df96b9f7` tests, `d36ff11e07` module+core, `6164473024` readers+clean:state)
- Verification evidence read: `implementation/report.md`, `check-ledger-criteria-1794404289396-3346995.log` (15/15), `check-ledger-c6-legacy-1794405587627-666100.log` (5072/5073; single fail is the host bun-pin, reproduced on base `check-bun-pin-base-*`), `check-ledger-c6-conv-1794404839381-66406.log` (138/0), `check-ledger-cheap-1794405253036-637453.log` (exit 0), `verify leaf 61644730249a2a…: green` receipt, three break-case red logs, `cleared-d2b0c7b1-…` / `cleared-583c79cd-…`.
- Diff reviewed: `git diff ffa7d3117b...6164473024` — 23 files, +2210/−322.

## AREA.md pointers

`claude/hooks/AREA.md` names `.claude/hooks/infrastructure/agent-ledger.ts`, `hook-state-tracking.ts`, `effort-evidence.ts`, `paths.ts`, `path-security.ts`, `.claude/hooks/validation/`, `.claude/skills/_shared/libraries/fixture-install/index.mjs`, `.claude/hooks/scripts/run-verification-gates.ts` — all exist on the head. `.spec/orchestrator/agent-ledger/` and `.hook-state.json` are runtime paths described as such, not dead pointers. Line: no documented behavior changed beyond the two rewritten lines, both accurate.

## Findings

### Fix 1 — file-ledger reads don't survive the documented concurrent-sweep window

- Source: live hooks plus the scheduled `recheck-completion` on real sessions — the cleanup turn (`sweepLedgerSessions`) and the conversion recopy (`convertLedgerInState`'s `rmSync` + rewrite of `sessions/`) both run concurrently with lock-free readers by design.
- Defect: `readLedgerFilesEntry` calls `fs.existsSync(dir)` then `fs.readdirSync(eventsDir)`, then `fs.readFileSync` per position and for `handback.json`; each guarded call can hit `ENOENT` when the session is swept or `sessions/` is rm'd mid-read. `ledgerFilePositions` has the same existsSync→readdirSync gap (claim dir, events dir). `maybeCleanupTurn`'s `fs.statSync` on the newest claim races the winning cleaner's old-claim unlink. `readLedgerMap`'s session-dir `readdirSync` after `existsSync` has the same gap.
- Consequence today: the throw propagates. In `posttool-skill.ts`'s held-stop drain it is caught by `main()`'s blanket `catch`, logged `Hook error`, and the forked receipt is dropped silently; in `recheck-completion.ts` (`ledgerEntry`, `rejudgeLatestWorkerStop`, `hasLedger`) it exits the recheck run unhandled; inside `bindAndClaimDispatchAttempt`'s `mutateHookStateStrict` it aborts the claim. In a recorder (`recordAgentStop`'s `readLedgerMap` re-judge path — partially caught per-agent but not for a vanished session dir, and `maybeCleanupTurn`'s statSync) the throw fails the receipt's own hook. It also contradicts the design's own reader contract (a reader sees a whole fact or absent), and criterion 3's concurrent-read guarantee is untested against a concurrent sweep.
- Criterion/gap hit: design read contract + the lock-free-reader model these new readers ship; the crash surface is new code, not pre-existing.

## Nits

- **N1 — stale partial read during the conversion recopy.** `convertLedgerInState` copies kept sessions file-by-file inside the locked mutation; a lock-free reader listing a mid-copy kept session sees a partial entry (e.g. `events/` present but empty → a stop judged without prior events). The window is one locked mutation and readers seeing prefix-of-new-state is consistent with lock-free reads, so deferred; promote if a real replay ever misjudges a kept session in that window.
- **N2 — one state mutation per legacy-era recorder call.** `ledgerModeForWrite` does a strict read+write of `.hook-state.json` per recorder until the mode converts, and the first post-grace call runs the `/proc` scan inside the lock. Bounded by the grace window and written per design; note only.
- **N3 — proof-label drift.** `report.md` proves criteria via combined runs (`ledger-criteria`, `ledger-u2-smoke`) rather than the per-criterion `ledger-cN` labels `plan.md` names. Coverage equivalent — same test file, all criterion cases — but a diff-read of report against plan needs the mapping; recorded so the next reader does not chase it.
- **N4 — conservative process counting can hold conversion past the era.** `provenNotOfCheckout` counts any pre-stamp process whose argv resolves under `.claude/` (a long `bun test ./.claude/…` run counts), holding `legacy` longer than strictly needed. Fail-closed per D1b; a conversion delayed by a test suite is benign and self-correcting on the next write.

## Verdict

`fix` — Fix 1 meets the bar: a reachable concurrency crash/swallow on the leaf's own new read path, consequence today (dropped receipt or crashed recheck), criterion hit (the reader contract the design states).
