# Implementation report: model-run-harness

Base: e79e424daec082fc27a9aa2ea42dae0e704064d5 (AKROGON_BASE). Head: a9f37990c3010259b9520343b4afeb2cff56c1cf.

## Changed files and reasons

- `.claude/workflow/scripts/lib/session-trace.ts` — `SkillLaunch.maxBudgetUsd?: number`; `buildArgv` emits `--max-budget-usd <b>` after the prompt positional, before the permissions tail (D1). Existing callers' argv unchanged when absent (argv regression test green).
- `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` — `AcceptanceConsumerOptions.revision` (archives `<rev>`, records resolved sha) and `scratchAssets` (skips probe-skill fixture materialization) (D7). Trust-before-delete, dirty refusal, injector rewrite, install unchanged.
- `.claude/workflow/scripts/lib/consumer-lock.ts` (new) — `LOCK_PATH` sibling of CONSUMER_ROOT, `acquireConsumerLock` with 'wx' create, immediate `ConsumerLockHeldError` on live pid, EPERM-as-live, serialized stale-pid reclaim via rename barrier with restore-on-race, own-pid-only release (D6, B rebuttal correction).
- `.claude/workflow/scripts/run-skill-model.ts` (new) — the harness CLI: flag parse/validation, rev + `.claude/` tree resolution, one `claude --version` probe, lock for the whole invocation, per-run consumer rebuild → input copy → snapshot baseline → detached-pgid launch (SIGTERM→SIGKILL 5s→post-leader group sweep) → stdout capture → judge → post-judge snapshot diff → `files/` copy → record. Persist-before-spawn; admission `spend + maxUsdRun > maxUsdTotal` stops (equality allowed); killed/unfinished charge `maxUsdRun`; judged charge actual cost incl. overshoot. Cache reuse: matching key + skill + `judged` + existing `files/`, distinct ids only. `--runs` counts distinct completed attempts; finished judge failures are finished.
- `.claude/workflow/scripts/run-context-acceptance.ts` — takes the same lock for its live portion; `--help`/`--print-plan` stay lock-free (plan U5).
- `.claude/hooks/tests/run-skill-model-{argv,records,flow}.test.ts`, `consumer-lock.test.ts`, `context-acceptance-consumer-rev.test.ts` (new) — criteria 1-6 evidence (below).
- `.claude/hooks/tests/fixtures/run-skill-model/{claude,fixture.ts}` (new) — executable claude shim (argv capture, env-knob envelope, kill-mode spawn patterns) and two-commit scratch-repo fixture builder.
- `.claude/hooks/checksums.json` — surgical entries for the 5 new test files (generator is whole-tree on a drifting base; per learnings 2026-09-26).
- Fix commits on top: `8604b5b` (consumer-lock dir create; run-context-acceptance lock wiring), `65f545a` (shim exec bit — learnings lesson), `a9f3799` (copyInput directory-structure fix found by dry rehearsal).

## Worker returns (folded)

- U1 runner (worker sa-1, commit c0ce57b, cherry-picked ca9f483): runner + argv/records/flow tests. Limitations reported: setsid grandchild escapes pgid; pipe drain raced at 3s after group death; `--allowedTools Skill` is not tool isolation.
- U2 consumer options (sa-3, cherry-picked 35adf3b): revision archive + scratchAssets skip, 7 tests incl. dirty-refusal for non-HEAD and trust-before-delete.
- U3 lock (sa-2, cherry-picked 2f463fa): 7 tests incl. 8-way concurrent stale-pid race → exactly 1 owner; naive reclaim deliberately broken → 8 owners (red).

## Criterion evidence

| # | Proof | Result |
|---|-------|--------|
| 1 | `bun test ./.claude/hooks/tests/run-skill-model-argv.test.ts` | pass (argv asserts prompt index < `--allowedTools`, no skip flag, `--max-budget-usd` = `--max-usd-run`; deliberate break: prompt moved after `--allowedTools` → all 4 tests red, restored → green) |
| 2 | `run-skill-model-flow.test.ts` kill cases | pass — detached pgid, TERM→KILL(5s) escalation kills TERM-ignoring grandchild; leader-exits-first sweep kills live child; `timed_out` explicit flag; no survivor pids |
| 3 | `run-skill-model-records.test.ts` record field cases | pass — all brief-criterion-3 fields incl. subtype, reported cost, judge output path |
| 4 | `run-skill-model-records.test.ts` admission cases | pass — equality admitted, spend+run>total refused with printed stop, killed reserved at cap, overshoot charged actual, crash-resume keeps unfinished charge |
| 5 | `context-acceptance-consumer-rev.test.ts` + `consumer-lock.test.ts` + flow "peer contract" cases | pass — non-HEAD archive lands that rev's `.claude/`, scratchAssets:false drops probe assets, dirty refuses all revs, trust refusal precedes deletion, live-pid refusal named `consumer-lock-held`, dead-pid reclaim, concurrent single-owner |
| 6 | `run-skill-model-records.test.ts` cache cases | pass — reuse requires key+skill+judged+files/, distinct ids; each component change forces a new run |
| 7 | live run (below) | pass — subtype success, cost $0.1643, judge exit 0, deliverable through hooks |

## Live run (criterion 7)

- Skill: `write-batch` (smallest eligible conservation-5a member by committed size: 5,153 B, 1 file; eligibility = scripted judge exists; write-satellite-batch 9,697 B, write-content 423,645 B, write-satellite-content 907,748 B, dev-build-astro 2,773,968 B; arch-create-ia excluded — its checker is skill-model-rewrite work).
- Revision: `a9f37990c3010259b9520343b4afeb2cff56c1cf` — the leaf's final commit; the run is valid at it.
- Command: `bun .claude/workflow/scripts/run-skill-model.ts --rev HEAD --skill write-batch --input <leaf>/implementation/live-input/input --prompt <leaf>/implementation/live-input/prompt.txt --model claude-sonnet-5-5 --effort low --runs 1 --max-usd-run 2.00 --max-usd-total 3.00 --timeout-s 600 --judge 'bun .claude/skills/test-content-quality/scripts/run-test-content-quality.ts <consumer>/.temp/live-judge/handoff.json' --out <leaf>/implementation/live-run3` — run 2026-10-05T15:03 UTC, 54.4 s.
- Run dir: `implementation/live-run3/runs/run-20261005-150301777Z-001` (record.json, claude.out/err, judge.log, files/).
- Evidence: `subtype=success`, `cost_usd=0.1642618`, `judge_exit=0` (`DONE pass`), `files/` holds `.spec/workspaces/trace/deliverables/writing/pages/trace/pump-overhaul-riverton.md` (the deliverable written through the consumer's hooks), the write-batch log, hook-state and the judge's report.json (`status: pass`).
- Frozen input (`implementation/live-input/input`): `.spec` seeds adapted from `run-batch-lane-trace.ts` `generateTraceSeeds` (one unit `pump-overhaul-riverton`), unit spec per write-content contracts, manifest + `_batch-assignments.yaml`, `mrh-r1-b1.json` handoff emitted by the real `batch-lane create` at rev a9f37990c, judge handoff. Capture command documented in `live-input` tree + this report.
- Grant accounting (readiness.yaml: one run + two repair reruns, ~$5 bound): run1 $0.3591 (judge halted `INVALID_UNIT_SPECS` on frozen spec missing `target_word_count` — input defect, fixed once), run2 $0.1568 (judge fail: meta description 175>160 in frozen spec — fixed once), run3 $0.1643 pass. Total $0.68, 3 launches ≤ grant bound.

## Checks run

- `bun run hooks:typecheck` — clean.
- `bun run hooks:parity` — 17 pass (2.0 s).
- `bun run contracts:verify` — ok (pre-existing warnings only).
- `bun test --isolate ./.claude/hooks/tests` (selftest) — 2228 pass / 0 fail / 150 files (129.9 s).
- `AKROGON_BASE=e79e424… bun run test:changed` — exit 0; ran all 136 leaf suites (fallback sweep: no folder maps these paths) (~11 min; wall: two timed-out/aborted partial runs ~10 min each before install).
- New tests alone: `bun test --isolate` on the 5 files — 44 pass / 0 fail / 224 expects (10.0 s).

## Base-run note (red-sweep classification)

Earlier `test:changed` runs failed inside `dev-build-astro/test/emdash-kit` and `dev-render-satellite` with `Cannot find package/module` (markdown-it, typescript, astro, playwright, miniflare). Cause: this worktree had never run `bun install` (learnings 2026-09-30 missing-deps poison tsc/test baselines). A detached-base worktree at e79e424 (`/tmp/mrh-base.mXnfGz/base.62r3bT`, `bun install`, same command on the emdash-kit subset) reproduced equivalent missing-package reds (`/tmp/base-emdash.log`, `/tmp/base-emdash2.log`). After `bun install` in the leaf worktree the same suites pass clean (`/tmp/leaf-emdash3.log`, 116 pass) and the full changed sweep exits 0 — the base-red explanation is environmental deps, not the diff; recorded, not handed off.

## Known limitations

- `setsid` grandchild escapes the pgid kill (plan D3 limitation, recorded).
- `--allowedTools Skill` grants nothing beyond the operator's normal settings; no tool isolation claimed (proof limit).
- A dead harness leaves the recorded stale pid freed for the next caller, but abandoned descendants are not independently proven dead (B limitation kept).
- Cache reuse is `--out`-local; the key covers the `.claude/` tree at `--rev` plus prompt/input/judge/model/effort/host, not root manifests or user settings.
- `--max-budget-usd` overshoots by at most one turn (P3); admission bounds future launches, and overshoot is charged at actual.
- No judge timeout flag; the lock is held through judging.

## Unverified criteria

None.
