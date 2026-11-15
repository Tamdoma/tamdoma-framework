# Implementation report: test-path-fixes

Slot A, 2026-11-13. Delegated run: one wave, one worker (U3). U1 and U2 were closed by the plan-phase test commits (the changed test file is the product for criteria 1–2).

## Branch

- Base after refresh: `379f1cc9a5` (`origin/main`); prior base `048383df93` (AKROGON_BASE at plan). Prior head `4f0521735c`, rebased head chain below. Fetch+rebase clean; one prior head re-run of proofs recorded.
- Head: `74f3572e33` — commits (new→old): `74f3572e33` builder (worker pick), `2994f414bf` C3/C4 tests, `97005ec07c` C2 fix, `435e3bc6ae` C1 fix.

## Changed files and reasons

- `.claude/skills/arch-plan-satellite-network/test/artifact-contracts.test.ts` — shared `RETIRED_LINK_PLAN_GREP_ARGV` gains `-- :!issues`; scratch-repo test proves outside-hit caught / `issues/` ignored (D1–D2). Plan-phase commit.
- `.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts` — `lighthouse=` capture to end of line, `\r` trim, `existsSync` + `not.toMatch(/\r$/)` (D3). Plan-phase commit.
- `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` — `plantDecoy` generalized, decoy bun prepended with `split[0]` guard, `pathWithoutWrangler` `dirs` dropped, wrapper-forms test, `writeWranglerWrapper` via builder (D6–D8). Test part plan-phase, builder part worker commit.
- `.claude/skills/dev-cf-pages-deploy/test/_helpers/site-fixture.ts` — exported `wranglerShimInvocation`; all four fixture invocation sites re-pointed, prefixes kept (D7). Worker commit `e183fa50cd` → picked `74f3572e33`.

## Worker

- brief-1 at `implementation/brief-1.md`, worktree `test-path-fixes-u1` (detached at `2994f414bf`), return folded from `implementation/worker-1-report.md`: commit `e183fa50cd` (+9/−7, both files), targeted tests green (`check deploy-core-wrangler-tests: 0`, `check shutdown-core-wrangler-test: 0` in the worker worktree), `bun install` run there. Worktree removed after pick. No paid operations; no grant count lines needed.

## Commands and proofs (on head `74f3572e33` unless noted)

| Proof | Command | Result / log |
|---|---|---|
| C1 tree green | `bun run test:satellite-network-plan` in spaced clone at new head | 276 pass / 0 fail — `implementation/impl-c1-green-spaced.log` |
| C1 exclusion case | `bun test ./.claude/skills/arch-plan-satellite-network/test/artifact-contracts.test.ts -t 'still catches'` | green at plan — `check plan-c1-green: 0` (file unchanged since) |
| C2 spaced | clone: `bun test ./.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts -t 'real run: a passing page'` | pass 9.86s — `implementation/impl-c2-green-spaced.log` (captured path inside `/tmp/akrogon leaf-spaced` tree, `existsSync` holds) |
| C2 unspaced | same in worktree | pass — `check plan-c2-green-unspaced: 0` (file unchanged since) |
| C3 | `bun test ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts -t 'wrangler runs the project-local binary\|every generated wrapper'` | 2 pass — `check impl-c34: 0` |
| Shutdown regression | `shutdown-core.test.ts -t 'shutdown runs the project-local wrangler'` | pass — `check impl-shutdown: 0` |
| Red evidence | plan-phase: `plan-c1-red` (exclusion dropped → `issues/` hit), `plan-c2-red-spaced` (capture `/tmp/akrogon`), `plan-c3-red` (`WRANGLER_VERSION_MISMATCH` exit 42 from decoy bun), `plan-c4-red` (bare `bun "` tail) | see `plan.md` and the cited logs |

## Verify

`akrogon verify` on head `74f3572e33`: **green** (`verify leaf 74f3572e33265f41219154ec8d8560d7e32d927a: green`).

## Wall time (minute-scale commands)

- Clone `bun install`: <1 min (warm cache); `test:satellite-network-plan` in clone: ~2 min; spaced lighthouse real run: ~10 s each; `akrogon verify`: ~30 min (full checks set).

## Known limitations / unverified criteria

- Windows `.cmd` wrappers changed for consistency only; no Windows runner exists in this repo's checks (design, locked).
- The `lighthouse=` CR trim is unexercised on this host (gate never emits `\r` on Linux); the `not.toMatch(/\r$/)` assertion plus `.+`-to-EOL capture is the guard (traced at plan, D3).
- Clone runs are logged to leaf files, not `run-check` — `akrogon run-check` refuses non-registered checkouts.
- Clone `/tmp/akrogon leaf-spaced` retained for reruns; recreate per `plan.md` if cleaned.

No operator blockers. No credentials required (`env_names: []`, no `Missing:` lines). No doc files affected (test-file-only diff; no AREA.md/SKILL.md claim changes).
