# Report: finished-walk-orphan-entry

Serial-solo run (every wave held one unit; no workers, no sub-briefs).
Base: 3695f13851f835aaa10a2d18cfc95fd98d1cc9b8 (refresh: prior base 63828a52f3 → rebased onto origin/main 3695f13851; test commit replayed to 500560f093).
Head: 8a193295e17073de327687039be66b717ad0d3bf.

## Changed files and reasons

- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` — `enterBlueprintChecked`: unfinished-record refusal skips a record whose handoff `sameBlueprintIdentity`-matches the leaving `snapshot.blueprint` only when `snapshot.phase === 'completed'` (D1); the entry sweep collects each deleted record's dispatch id (`session_id + ':' + (tool_use_id ?? window_key)`, the `putDeferredProgression` producer key) and deletes those `deferred_progressions` entries, dropping the map when empty (D4, criterion 6).
- `.claude/hooks/infrastructure/walk-receipt.ts` — `WalkReceipt.dispatches[].completed_at` is `completed_at?: number`; `buildWalkReceipt` omits the key when the record is unfinished (D5, criterion 5).
- `.claude/hooks/scripts/recheck-completion.ts` — `main` computes `phaseNow` once and refuses `phase '<phase>' cannot be replayed: the walk completed and left it` before the deferred dispatch and `eligibility`, for any blueprint record with `completion_outcome !== 'passed'` when `phaseNow === 'completed'` (D2/D3, criterion 4); `eligibility` reuses `phaseNow` (same read, one call saved).

## Commands and proof results

All runs through `akrogon run-check`; logs under this folder.

| Criterion | Command | Commit | Result |
|---|---|---|---|
| C1 (entry skips orphan, records swept) | `bun test --timeout=30000 --isolate ./.claude/hooks/tests/phase-advance-decisions.test.ts -t "enter: a completed walk"` | 8a193295e1 | green — `check c1-green: 0 check-c1-green-1795207036901-4033248.log` |
| C2 (other-blueprint refusal kept) | same command's `a completed walk still refuses` case | 8a193295e1 | green (same log) |
| C3 (gained-phase blueprint enters) | same command's `gained a phase` case | 8a193295e1 | green (same log) |
| C4 (recheck names left phase, inline + deferred; passed keeps old text) | `bun test --timeout=30000 --isolate ./.claude/hooks/tests/phase-advance-replays.test.ts -t "recheck completed-walk"` | 8a193295e1 | green — `check c4-green: 0 check-c4-green-1795207040694-4036968.log` |
| C5 (receipt lacks completed_at; typecheck) | `bun test --timeout=30000 --isolate ./.claude/hooks/tests/walk-receipt.test.ts && bun run hooks:typecheck` | 8a193295e1 | green — `check c5-green: 0 check-c5-green-1795207055046-4036971.log` |
| C6 (deferral pruned, unrelated kept) | C1 test's deferred assertions | 8a193295e1 | green (c1-green log) |

Regression (plan § Regression checks), all on 8a193295e1:

- `bun test --timeout=30000 --isolate ./.claude/hooks/tests/phase-advance-decisions.test.ts` — 131 pass, 0 fail (`check reg-decisions: 0 check-reg-decisions-1795207065870-4056769.log`).
- `bun test --timeout=90000 --isolate ./.claude/hooks/tests/lost-receipt-replay.test.ts` — 27 pass, 0 fail; all six `completion already passed` assertions green (`check reg-lost-receipt: 0 check-reg-lost-receipt-1795207074960-4056771.log`).
- `bun test --timeout=90000 --isolate ./.claude/hooks/tests/phase-advance-replays.test.ts` — 51 pass, 0 fail (`check reg-replays: 0 check-reg-replays-1795207113400-4072996.log`).

Configured checks: `akrogon verify` on head 8a193295e1 — `verify leaf 8a193295e1: green` (runs `checks.cheap` on a fresh checkout: `bun install`, `akrogon guard own-modules`, `framework:verify:cheap` including hooks:typecheck). Wall time ~2.5 min (command sized minutes).

Refresh record: fetch+rebase 63828a52f3 → 3695f13851 clean (main +2 commits, no overlap with owned files); no conflicts, no plan correction.

## check.fix, 2026-11-21

B's `Handed to A`: F1 (C4 lacked a registry-inline skill case) and F2 (C4 removed the producer's `completed_at`/blocked shape from the deferred case). Both repaired under the check.fix case-on-existing-tools exception — one new case each in `phase-advance-replays.test.ts`, shown red against a deliberate product break before commit, product code untouched.

- F1 red evidence: guard narrowed with `!isInlineSkill(dispatch.skill)` → `check f1-inline-break-1795207572232-275847.log` — `refused: completion already passed` instead of the left-phase reason. Edit discarded.
- F2 red evidence: guard narrowed with `completed_at === undefined` → `check f2-deferral-break-1795207576792-276471.log` — the persisted blocked deferral fell through to transcript replay (`unresolved: worker transcript does not end on its own successful handback`). Edit discarded.
- Repair commit `6626c8fbc7` (before `9e63aba99c`): adds `test-pa-inline` fixture skill, the inline-skill case, and the persisted blocked-deferral case (existing `seedDeferredRecord` shape kept — blocked outcome, `completed_at` stamped).
- Green proof on `6626c8fbc7`: `check f1f2-green: 0 check-f1f2-green-1795207579750-278996.log` (all three completed-walk cases); whole-file `check reg-replays-2: 0 check-reg-replays-2-1795207606883-286308.log` (53 pass, 0 fail).
- No other done-criterion input changed; earlier green proofs stand. `akrogon verify` on head `6626c8fbc7`: green.
- Repair head: `6626c8fbc77af3b648405043cc4d497ee900ee94`. Refresh: none needed (origin/main unchanged at 3695f13851).

## check.fix round 2, 2026-11-21

B's second `Handed to A`: F4 (C4) — the phase assertions searched whole CLI output, so the echoed `(step '<x>')` could supply the phase while the reason named a wrong one. Repaired by pinning the phase inside the reason string on all three completed-walk cases; the deferral producer-order comment (B's N2) corrected incidentally.

- F4 red evidence: deliberate break making the reason name `phaseNow` (`phase 'completed'`) while the echoed step stays correct → `check f4-wrong-phase-break-1795207840386-500257.log` — all three cases fail on `phase 'completed' cannot be replayed`. Edit discarded.
- Repair commit `3719028366` (before `6626c8fbc7`): reason-anchored assertions `refused: phase 'a4' cannot be replayed: the walk completed and left it` / `'hp1'`, comment fix; no product change.
- Green proof on `3719028366`: `check f4-green: 0 check-f4-green-1795207843521-504635.log`; whole-file `check reg-replays-3: 0 check-reg-replays-3-1795207885892-525409.log` (53 pass, 0 fail).
- `akrogon verify` on head `3719028366`: green. Refresh: none needed (origin/main unchanged).

## Known limitations and unverified criteria

- None unverified; all six done-criteria proven green on head.
- Standing dissent (design): a worker still writing when the next blueprint is entered is not caught — same exposure as every mid-walk advance.
- The saved receipt file has no in-repo reader; downstream consumers outside this repo are unpinned beyond the saved-file read and typecheck (design D B1).
