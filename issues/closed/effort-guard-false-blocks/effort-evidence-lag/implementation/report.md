# Implementation report: effort-evidence-lag

Base: `fa6c347b1a36444e4028c8ff7c7aff413db8b30b` (origin/main at dispatch).
Head: `15a464265` on branch `effort-evidence-lag` (10 commits, lane clean).
Worktrees: all six worker worktrees landed and removed. No doc changes (plan names none; no doc references the removed surfaces).

## Changed files and reasons

Wave 1 (lane commits `22dd07588`, `3bdf526d7`, `12b26af6a`):
- `.claude/hooks/scripts/effort-preflight.ts` + new `tests/effort-preflight.test.ts` (U5, `81b114e2d`): installed-only report, six exact keys, no `running_version` (D7).
- `.claude/hooks/infrastructure/effort-guard.ts`, deleted `transcript-host.ts` + `tests/transcript-host.test.ts`, `tests/effort-guard.test.ts` (U1, `cd5331af`): guard drops running version end to end; new effort-missing/version-missing `classifyEvidence` mismatch cases (D1/D2).
- `posttool/skill-completion.ts`, `infrastructure/hook-state-tracking.ts` (+ `hook-state.ts` re-export), `enforcement/rules/verification-gate-failure.ts`, `tests/effort-failures.test.ts`, `tests/subagent-stop-completion.test.ts` (U3, `6b234148`): mismatch-only failure writes, rule filters to `mismatch`, new `takeDeferredProgressionsForRerun` called on verified (D4/D5).

Wave 2 (lane commits `2d1b5d0c6`, `9a019304b`, `8aae0e6a1`):
- `pretool/pretool-skill.ts`, `tests/pretool-skill.test.ts`, `tests/harness/fixtures/pretool-skill-baseline.json` (U2, `9cc1da6f`): no version read, guard on session+tool ids, single-read inline close, slot baselines lose transcripts (D1/D3/D8).
- `scripts/effort-evidence-reconcile.ts`, new `tests/effort-evidence-reconcile.test.ts`, `tests/posttool-skill.test.ts`, `tests/effort-evidence.test.ts` (U4, `d40649eb`): CLI targets open pending/deferred only, no-op on still-incomplete (D6).
- `workflow/scripts/run-effort-guard-live.ts` (U6, `c9eef313`): reconcile scratch root before receipts, logged not fatal (D9).

B repairs between briefs (lane commits `0ecdea753`, `79855df16`, `a42b781fa`):
- `tests/subagent-stop-completion.test.ts`: dropped transcript requirement activates the guard in attributable fixture calls, so the fixture skill is pinned (mirrors posttool-skill fixtures) and the four progression-asserting tests supply verified transcripts (fork transcripts for 2b/2c/2d; inline transcript plus next-dispatch close for 2i).
- `tests/phase-advance-replays.test.ts`: pinned `test-pa-worker` and inline `test-pa-gated` fixtures; `stopAgent` attaches a verified fork transcript matching each dispatch's expected pin unless the caller pins its own evidence; first effort test asserts D4 (unverified writes no failure, close refused naming `deferred_progressions`).
- `tests/dispatch-outcome.test.ts`: one-line D4 assertion fix (unverified writes no `effort_failures` entry).
- `.claude/hooks/checksums.json` (`15a464265`): regenerated last via `bun .claude/hooks/scripts/generate-checksums.ts`.

## Commands run with results

- `bun test --isolate ./.claude/hooks/tests/` (full suite at head): 1895 pass, 0 fail, 123 files, 92s. Log: `/tmp/effort-full-suite.log`.
- `bun run hooks:typecheck`: clean. `bun run hooks:selftest`: 1895 pass, 0 fail.
- `bun run hooks:parity`: 17 pass, 0 fail. `bun run contracts:verify`: `contracts: ok` (pre-existing `test-audit-backlink-portfolio` warnings).
- `git grep -n "findRunningVersion|transcript-host|host-version-unknown|INLINE_RECONCILE_WAIT_MS" -- .claude`: no matches. Same with `-E`: no matches (checksums regenerated, so no stale entries).
- Live run `bun .claude/workflow/scripts/run-effort-guard-live.ts`: 4 runs exit 0, `reconcile: {` line printed, receipts written. Log: `/tmp/effort-live-run.log`.
- `bun .claude/workflow/scripts/check-effort-guard-live.ts --scratch-root <scratch> --receipts .temp/effort-dispatch-guard/runs.json`: exit 0, `pass:false` with 7 failures (missing-verified-evidence, missing block decisions). Identical output at base `fa6c347b1` (verified in a scratch worktree, since removed): pre-existing environmental failure, the `claude -p` runs record only one allow decision and one `missing-evidence-input` record at both revisions.
- Receipts path: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/effort-evidence-lag/.temp/effort-dispatch-guard/runs.json`. Scratch: `.../.temp/effort-dispatch-guard-live`. Checker artifact: `.../.temp/effort-dispatch-guard/live-run.json`.

## Known limitations

- Live checker reports `pass:false` identically at base and head (environmental; `claude -p` runs do not drive the expected Skill flow here). Runner and checker both exit 0; U6's reconcile spawn ran in the scratch root before receipts.
- Reconcile edge cases flagged by U4, implemented per spec: a `mismatch` deferred target re-appends each run while keeping its entry; a deferred target with no evidence record at all falls through with no summary token.
- No invalid-input coverage was added for `takeDeferredProgressionsForRerun` beyond the CLI retire test; matching keys on the stored worker identity (case-insensitive) with per-entry phase fallback `direct-mode`.

## Unverified criteria

- None. Criteria 1-10 verified by the green suite plus greps; criterion 11 verified to exit 0 with the receipts path named above, with the checker's `pass:false` proven pre-existing at base.
