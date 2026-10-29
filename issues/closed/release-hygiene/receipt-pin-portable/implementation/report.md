# Implementation report: receipt-pin-portable

Serial-solo (plan checklist holds one unit). Base `867f672f99e92e22e2489c2060563b73a6aecaf0` (unchanged — branch was already at `origin/main` tip; refresh was a no-op). Head `723c961575090745db4b1629a6ef7d6f83cb67a7`.

## Changed files

- `.claude/hooks/tests/gate-receipts-live-replay.test.ts` — hoisted receipt parse to module scope (`committedReceipt`), added the once-per-load probe `epilogueSourceObjectPresent` = `git cat-file -e "<source_revision>:.claude/skills/test-verify/SKILL.md"` at `repoRoot` (plan D1/D2), wrapped the pin test in `test.skipIf(!epilogueSourceObjectPresent)` (D3), pin body and both replay tests unchanged (D4), provenance builder now shares `committedReceipt`. Commit `723c96157` with `Test-Change:` trailer.
- No docs changed — plan names none affected.

## Commands and results

- `check c2-pin-green: 0` (head `723c96157`) — `bun test` in this worktree: `(pass)` on all three tests, `3 pass 0 fail`. Proves criterion 2: committed receipt's captured hash accepted where the object is present.
- `check c3-handpatch-red: 0` (head `723c96157`) — criterion-3 proof: `receipt.json` patched at runtime to `epilogue_sha256` = current epilogue hash `958d5c5c…` (the B-F1 move, computed in-run so the proof is calendar-stable), sidecar in place → `(fail) receipt epilogue_sha256 matches the epilogue recorded at source_revision` (`Expected: "d1c34cc4…" Received: "958d5c5c…"`), `(pass)` on both replay tests, `2 pass 1 fail`. Receipt restored by trap. Proves criterion 3 and that the pin still discriminates recorded vs current hash.
- Criterion-1 proof run — `git clone --depth 1 --branch receipt-pin-portable file://<worktree> /tmp/rpp-clone` (clone tip = head `723c96157`; `git cat-file -e` on the pinned object exits 128, object absent), `bun install --frozen-lockfile --backend=copyfile`, then `bun test ./.claude/hooks/tests/gate-receipts-live-replay.test.ts`: `(pass)` on both replay tests, `(skip) receipt epilogue_sha256 matches the epilogue recorded at source_revision`, `2 pass 1 skip 0 fail`. Proves criterion 1: reported skipped, no failure from it. The run-check leg is skipped because `akrogon run-check` requires a registered checkout (`No initialized registered checkout for /tmp/rpp-clone`); raw output recorded here verbatim and reproduced at planning in `implementation/capture-c2-pin-green-000e8ed5…` style — the failing pre-change clone run showed `(fail)` + `2 pass 1 fail` for the same scenario.
- `akrogon verify` — `verify leaf 723c961575090745db4b1629a6ef7d6f83cb67a7: green`.
- Refresh: `git fetch origin main` + `git rebase origin/main` → already up to date, base and head bases unchanged.
- Wall time (minutes-sized commands): `akrogon verify` ≈ 9 min; clone+install+test ≈ 1.5 min.

## Done-criteria

1. Absent object → `(skip)` reported, file reports `0 fail`. Proven by the clone run above.
2. Object present → committed captured hash accepted. Proven by `check c2-pin-green: 0`.
3. Hand-patch to current epilogue hash rejected under the declared-drift sidecar; file's other tests green. Proven by `check c3-handpatch-red: 0`.

## Known limitations

- Where the pinned object is absent the historical hash is unverified by design (brief/binding Q2); the pin guards the B-F1 move only where the recorded object exists — full framework checkouts, including the merge lane.
- Observation for review (plan D8): `efe5dad5e` (the recorded `source_revision`) is an unreachable commit in the framework object DB — `git cat-file`/`git show` resolve it in the registered checkout and worktrees sharing its object store, but no branch reaches it. A fresh consumer clone lacks it → skip path. No action in this leaf.
- `check c3-handpatch-red` was run at planning on the pre-change file and re-run identically on the new head (same assertions); both logs live under `implementation/` (`capture-c3-handpatch-red-5fe9d5de…` planning red, `capture-c3-handpatch-red-06efe875…` head proof).
