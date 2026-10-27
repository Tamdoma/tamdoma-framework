# Implementation report: cheap-parallel

Base: `f0fdc4bc0f9766cfefd5f7ac68d88be743300cfc` · Committed head: `57478074cc8e1c3daae439600427d6ef27a5d613` (branch `cheap-parallel`)

Serial-solo run (plan D7): one unit, no workers, no sub-briefs. Shared context refresh ran first: clean tree, `git fetch origin`, `origin/main` = `f0fdc4bc0` = leaf base, rebase a no-op, `AKROGON_BASE` unchanged.

## Changed files and reasons

| File | Commit | Reason |
| --- | --- | --- |
| `.claude/hooks/tests/verify-aliases.test.ts` | `50499ff53` | `framework:verify:cheap runner` pin → `bun run --parallel --no-exit-on-error ` (plan D2, deliberate) |
| `.claude/hooks/tests/run-with-root-state-guard.test.ts` | `50499ff53` | same pin + test name `…and runs its members in parallel` (plan D2, deliberate) |
| `package.json` | `57478074c` | `framework:verify:cheap` runner flag `--sequential` → `--parallel`; member list and order untouched (plan D1) |

No doc affected (plan D8).

## Proof results

Every `AKROGON_BASE` invocation used `AKROGON_BASE=f0fdc4bc0f9766cfefd5f7ac68d88be743300cfc`. All proofs ran on head `57478074c` except where noted; deliberate breaks were uncommitted, run, and reverted.

### C1 — every member once, concurrently, exit 0 on green

`akrogon run-check --name cheap-parallel-green -- env AKROGON_BASE=… bun run framework:verify:cheap` → `check cheap-parallel-green: 0` `implementation/check-cheap-parallel-green-1792957427218-317016.log`. The log's first lines show member prefixes interleaved from start (`test:sb-forms-declaration`, `test:browser-owner`, `test:backlink-disavow-build`, `test:backlink-audit-spine`, `test:backlink-promotion-map`, `test:sb-offer-forms`, `validators:verify-secret-env`, `bun:verify-pin`, `sections:scan`, `test:schema-version-bumps` in the first 25 lines); a prefix count shows each of the 21 member names exactly once (no `Exited with code` line for any member). Run was green on the parallel head.

### C2 — two broken members both named, stage after cheap not run

Deliberate break (uncommitted): `bun:verify-pin` → `exit 3`, `lint` → `exit 4` in worktree `package.json` (plan D4).

- `check cheap-two-break: 3` `implementation/check-cheap-two-break-1792957515561-672246.log` — log names both: `bun:verify-pin | Exited with code 3`, `lint | Exited with code 4`, `error: script "framework:verify:cheap" exited with code 3`.
- `check stages-stop-after-cheap: 3` `implementation/check-stages-stop-after-cheap-1792957538022-721431.log` — `verify-stage framework:verify:cheap wall_time=14.0s exit_code=3`, `verify-stage framework:verify:core not_run`, `[verify-stages] framework:verify:core did not run: framework:verify:cheap failed`.
- Reverted with `git checkout -- package.json`; post-revert `git status --porcelain` empty and cheap script confirmed `bun run --parallel`.

### C3 — three consecutive runs identical, tree unchanged

- `check cheap-parallel-green: 0` (run 1, above) · `check cheap-repeat-2: 0` `implementation/check-cheap-repeat-2-1792957480495-653600.log` · `check cheap-repeat-3: 0` `implementation/check-cheap-repeat-3-1792957496096-666682.log`.
- Same exit (0) and same all-pass member set in all three; `git status --porcelain` before run 1 vs after run 3: identical (empty). Wall times (external, see C5 table): head runs 18.71 s / 15.32 s / 14.40 s.
- Concurrency caveat: `contracts:verify` may append findings to the git common dir's `tamdoma-blocks.jsonl` on failures only; green runs add nothing.

### C4 — membership, stage order, reach-once

- `check cheap-membership-pins: 0` `implementation/check-cheap-membership-pins-1792957557523-763987.log` — 9 pass/0 fail across `browser-owner.test.ts` + `promotion-map.test.ts`; `test:browser-owner` and `test:backlink-promotion-map` still in cheap.
- `check cheap-alias-guards: 0` `implementation/check-cheap-alias-guards-1792957561650-841919.log` — 26 pass/0 fail, both reach-once tests green on the parallel list.
- `check cheap-stage-pins: 0` `implementation/check-cheap-stage-pins-1792957563858-842329.log` — 39 pass/0 fail; `framework public wrapper` pin holds cheap as the lone stage before core; renamed `framework cheap is the lone stage before core and runs its members in parallel` passes.
- Deliberate break (uncommitted): `lint` appended to `framework:verify:core` member list → `check c4-alias-in-both-stages: 1` `implementation/check-c4-alias-in-both-stages-1792957580082-863083.log` — red exactly on `no executable check alias is reached twice across cheap+core` with `"lint reached 2 times via framework:verify:cheap, framework:verify:core"`. Reverted, `git status` clean.

### C5 — cost ≤ 0.80×

Measurement per design rule: two pinned worktrees, base = `f0fdc4bc0` at a `$TMPDIR` worktree (detached), head = leaf worktree at `57478074c`; each installed with `bun install --frozen-lockfile --backend=copyfile`; alternating base/head runs, 3 per side, no discards needed; `AKROGON_BASE` exported in both; external `date +%s.%N` wall around the whole command; pair-start process check found no `framework:verify`/timed proof active (sibling leaf's worktree exists but no run was in flight). Wall column is the external timer; run logs: base `implementation/base-{1,2,3}.log`, head `check c5-head-*` logs.

| Run | Wall s | rc | loadavg | child bun (node_modules/.bin) | parent bun | Log |
| --- | --- | --- | --- | --- | --- | --- |
| base-1 | 34.53 | 0 | 8.03 11.81 15.25 | 1.4.3 | 1.4.4 | `implementation/base-1.log` |
| head-1 | 18.71 | 0 | 11.11 12.06 15.20 | 1.4.3 | 1.4.4 | `check c5-head-1: 0 implementation/check-c5-head-1-1792957663773-1083197.log` |
| base-2 | 30.37 | 0 | 21.09 14.42 15.92 | 1.4.3 | 1.4.4 | `implementation/base-2.log` |
| head-2 | 15.32 | 0 | 18.87 14.44 15.88 | 1.4.3 | 1.4.4 | `check c5-head-2: 0 implementation/check-c5-head-2-1792957709548-1248405.log` |
| base-3 | 27.43 | 0 | 15.74 13.98 15.70 | 1.4.3 | 1.4.4 | `implementation/base-3.log` |
| head-3 | 14.40 | 0 | 13.84 13.72 15.57 | 1.4.3 | 1.4.4 | `check c5-head-3: 0 implementation/check-c5-head-3-1792957751469-1283573.log` |

Median head = 15.32 s, median base = 30.37 s, ratio = **0.504 ≤ 0.80** — criterion met. All six runs exited 0 with valid functional results (green trees). Loadavg was elevated (ambient host load, no verify runs at pair starts); alternating order bounds drift. Full `framework:verify` impact recorded only: cheap is ~30.4 s→~15.3 s of the staged run; not gated.

## Configured checks

`akrogon verify` on head `57478074c` → `verify cheap: 0 implementation/check-cheap-1792957779436-1288609.log`; `verify leaf 57478074c…: green`. The configured `checks.cheap` command (flock install + `akrogon guard own-modules` + `bun run framework:verify:cheap`) ran the parallel list green on the fresh checkout — head member executes inside the same `bun run` invocation the criterion names.

## Limitations and unverified criteria

- None unverified. Note: C5 base runs could not go through `akrogon run-check` (it refuses outside the leaf worktree); base walls/logs were captured with the same external timer into the leaf implementation folder.
- Sibling leaf `playback-pause-wait` shares the host; its worktree was idle during all timed pairs (process check each pair start).

## Command wall times (minutes-sized commands)

cheap green/break/stage runs: 14–19 s each; membership pin file: 15 s; stage-pin file: 2 s; alias-guard file: 0.2 s; C5 loop: 6 timed runs totaling ≈141 s; `akrogon verify`: cheap check ≈75 s end to end including flock install.
