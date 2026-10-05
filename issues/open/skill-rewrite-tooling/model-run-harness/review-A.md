# Review A: model-run-harness

Base: e79e424daec082fc27a9aa2ea42dae0e704064d5 · Reviewed head: a9f37990c3010259b9520343b4afeb2cff56c1cf
Diff: 13 files, +2094/−8 (`git diff e79e424da...a9f37990c`).

## Criterion check (brief §Done)

1. **Argv contract** — `buildArgv` inserts `--max-budget-usd` after the prompt positional, before the `--allowedTools Skill` tail; no skip flag. `run-skill-model-argv.test.ts` asserts index order and exact flag equality; regression tests pin unchanged argv when the field is absent. Pass.
2. **Kill path** — `launchCapped` uses `detached: true` + `process.kill(-pid)` with TERM→(5s)→KILL escalation and a post-leader-exit group sweep at 1.5s. Flow tests prove all three shapes against the shim: TERM-dead group, TERM-ignoring grandchild (KILL), leader-exits-with-live-child (sweep). `timed_out` is explicit. Pass.
3. **Record fields** — every named field asserted; `judge_output` text plus `judge.log` file; `files/` snapshot copy lands only post-input additions. Pass.
4. **Budget admission** — `admitNextRun`: `spend + maxUsdRun > maxUsdTotal` stops, equality admitted; killed/unfinished charge `maxUsdRun`; judged charge actual incl. overshoot; persist-before-spawn verified. `summary.lines` reports stopped/ran/spend. Pass.
5. **Refusal** — live-pid lock → `ConsumerLockHeldError` (`consumer-lock-held`), dead-pid reclaim via rename barrier with restore-on-race (8-way concurrent test → exactly 1 owner); missing trust → `ConsumerTrustError` before any deletion; dirty source → `DirtyWorktreeError` for HEAD and non-HEAD; `revision` archives that rev (rev1's SKILL.md lands). `run-context-acceptance.ts` takes the same lock for its live portion; `--help`/`--print-plan` lock-free. Pass.
6. **Cache** — key = rev tree + prompt + input manifest (incl. empty dirs) + judge command + model + effort + host version; reuse requires key + `skill` + `run_state==judged` + retained `files/`; distinct-id counting; per-component-change tests each force a new launch. Pass.
7. **Live run** — `write-batch` at `a9f37990c` (final commit): `subtype=success`, `cost_usd=0.1642618`, `judge_exit=0` (`DONE pass`), `files/` carries `.spec/workspaces/trace/deliverables/writing/pages/trace/pump-overhaul-riverton.md` and the write-batch log — written through the consumer's real hooks. Grant spend $0.68 over 3 launches (two input repairs), ≤ the ~$5 bound. Pass.

## Change list vs diff

All five items landed as scoped; nothing extra. `session-trace.ts` change is additive only (optional field + comment).

## Worker instructions

Raw spawn path implemented in-runner (`launchCapped`/`launch`) rather than via `launchSkillSession` — that helper drops stdout pipes (cost unparsable) and kills only the leader, so its reuse was impossible without redesign; the plan's D3/D4 detail is preserved. Both new env vars land in `context-acceptance.env`, not consumer-process env — matches the injection seam.

## Docs / AREA.md

`.claude/workflow/AREA.md` enumerates only command-backing scripts (`contracts-verify.ts`); the runner, consumer libs and `session-trace.ts` are not individually indexed there or elsewhere — consistent before and after. `.claude/docs/*` references to consumers/proof-34b describe the workspace `.spec/` contract, not the scratch consumer; no documented behavior changed. No `Test-Change:` trailers needed: no pre-existing test file was modified (diff touches only new test files + `checksums.json`).

## Checks re-run during review

None — A's green results are current for this head: selftest 2228/0, parity 17/17, typecheck clean, contracts ok, `test:changed` exit 0 (missing-deps reds were the never-installed leaf worktree; reproduced at base, resolved by `bun install`). New tests: 44 pass/0 fail. Live-run evidence on disk under `implementation/live-run3/`.

## Nits

- N1 — `snapshotDir` excludes only a top-level `.env`; a skill-produced `.env` in a nested path would be captured into `files/` evidence and the leaf folder is commit-eligible. Deferred: no current input or produced path contains one; promote if a run materializes secrets under evidence.
- N2 — `fixtureAcquireLock` (test mirror) reclaims a stale pid via plain `rm`, lacking the real module's rename barrier. Deferred: it is a deliberately simple double and the real barrier is covered by the 8-way concurrent test in `consumer-lock.test.ts`; promote if flow tests ever flake on lock acquisition.
- N3 — dead surface in `run-skill-model.ts`: `reportSignal`, `scanProcGroup`, the `prebuilt` variant of `Launchable`, plus the lazy `await import` of `consumer-lock` inside `runAll` (a static import suffices). Cosmetic; deferred per keep-diffs-minimal.

## Operator actions

None.

## Verdict

`nits` — all seven criteria proven, no Fix found.
