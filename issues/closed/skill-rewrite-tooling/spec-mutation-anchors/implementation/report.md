# Implementation report: spec-mutation-anchors

Base: `852bf22ef1aa098c56bb8cb4c19f2c962e9ff21c` (AKROGON_BASE)
Head: `a6fc2ea15` — `test(spec-contracts): pin wording anchors before mutation` (worker commit `561d099d` cherry-picked; `Test-Change:` trailer carried)

## Changed files and reasons

- `.claude/skills/test-verify/test/spec-contracts.test.ts` (+10/-5): added file-local `replaceAnchor(text, anchor, replacement, expectedCount = 1)` beside `readSpec`; rewrote both wording-test call sites (`:49` report-coverage, `:109` invariant-adherence) to use it. Helper asserts literal occurrence count with diagnostic `anchor "<phrase>"`, asserts the replacement changed the text, then returns it. Replacement strings and both `toEqual([])` checker assertions unchanged. Implements plan D1-D4.

## Four-part proof (design 4a)

All scratch under `mktemp -d` in `$TMPDIR`, removed afterward. Scratch test copies retargeted only the `readSpec` path and the checker import to absolute paths; cwd stayed at the worktree so corpus/emitter/hook reads stayed real.

1. **Old test passes falsely on counterexample.** `git show 852bf22ef:...spec-contracts.test.ts` saved as old source; both anchors reworded in scratch spec copies (`must hard-fail` → `must stop with failure`, `both sections 3 and 4 carry` → `sections 3 and 4 each carry`; grep verified both absent). `bun test $SCRATCH/old.test.ts -t '<each wording test>'` → `1 pass, 0 fail` each. False pass demonstrated.
2. **New test rejects counterexample.** Same scratch specs vs candidate source: `15 pass, 2 fail` — both wording tests fail with `error: anchor "must hard-fail"` / `error: anchor "both sections 3 and 4 carry"`, `Expected: 1, Received: 0`. Duplicate-anchor case (anchor doubled in a scratch spec copy): fails with `Expected: 1, Received: 2`.
3. **New test passes today's text.** `bun test ./.claude/skills/test-verify/test/spec-contracts.test.ts` → `17 pass, 0 fail, 23 expect() calls` (worker ran whole directory: 22 pass / 0 fail).
4. **Counts do not shrink.** `test(`: 17 → 17. `expect(`: 19 → 21 (helper adds 2). Executed assertions: 19 → 23.

## Checks run

- `AKROGON_BASE=852bf22ef bun run hooks:parity` → `17 pass, 0 fail` (worker's identical run also green)
- `bun run contracts:verify` → `contracts: ok`; pre-existing warnings on unrelated `test-audit-backlink-portfolio` files only
- `bun run hooks:selftest` → `2172 pass, 0 fail`, 144 files, ~113 s

## Known limitations

The repaired tests still depend on the two prose anchors; a later rewrite that removes an anchor turns its test red until that test stops reading it. Anchors remain under protection (design: protected until no test reads them).

## Unverified criteria

None. Both done-criteria proven.

## check.fix entry (2026-10-05): merge check `bun run framework:verify`

B's merge attempt reported `framework:verify` exiting `-15` (SIGTERM) mid-`verify:core`, incomplete rather than red; no finding named code, so the repair is a completed green run. Before head = after head: `a6fc2ea15` (no code change needed).

Cause, reconstructed: the run was killed externally under heavy host contention — at least three sibling leaf merges were running `framework:verify` concurrently (context-acceptance, emitter, lane-orphan-check, render-ready-loud PIDs observed). Leaf diff (one test file) cannot produce a SIGTERM.

Evidence:

- Lane run: `cd <leaf worktree> && TMPDIR=/tmp/sma-verify/tmp-lane bun run framework:verify` → both stages completed: `framework:verify:fast Done in 126.17s`, `framework:verify:core Done in 1806.79s`; no `exited with code`/`error:` lines; root-state guard printed no violation → exit 0. Wall time ~32 min. Log: `implementation/merge-evidence/framework-verify-lane.log`.
- Base attempt: detached worktree at `852bf22ef`, same command — deadlocked in `hooks:selftest` (`bun test --isolate` spinning with a 17-min defunct child under load), killed after ~10 min idle; not a red result, no base comparison needed since the lane check went green. Log: `implementation/merge-evidence/framework-verify-base-hung.log`. Base worktree removed.

Scratch TMPDIR had to be short (`/tmp/sma-verify/*`): Chromium's singleton socket aborts `Socket path too long` on the longer akrogon TMPDIR.

Remaining lane checks already green above (parity, contracts, selftest); the leaf's own test run and four-part proof are unchanged by this repair (no code touched).

## Worker return (sa-1)

Commit `561d099d` on worker worktree `spec-mutation-anchors-u1` (removed after pick). Reported: green `bun test` (22 pass / 0 fail whole directory), counts 17 `test(` / 21 `expect(`, parity + contracts green, no limitations, no unverified criteria. Verified by A: diff matches brief, lane cherry-pick clean.
