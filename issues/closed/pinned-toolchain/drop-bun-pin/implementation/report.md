# Implementation report: drop-bun-pin

Serial-solo run (one unit, one wave — plan's own verdict; `implement: subagents` config but every wave holds one unit, so A implements directly, no workers, no sub-briefs).

Base `AKROGON_BASE`: `25b9ba5ad3f090dc8980720babc44c53b1b164c1`. Branch head: `55d7bcd955ba19c62a60a08c1473514fba50550c` over `origin/main` `25b9ba5ad3`. Refresh: `git fetch origin` + `git rebase origin/main` before the first unit — already up to date (base == tip); no moves, nothing recorded as changed base.

## Changed files and reasons

Product commit `55d7bcd95` (test commits `1dedc71949`, `90748cd21` predate it per tests-first order):

| Path | Change | Reason |
|---|---|---|
| `package.json` | removed `devDependencies.bun`, `trustedDependencies[""bun""]`, script `bun:verify-pin`, token `bun:verify-pin` in `framework:verify:cheap` | D1, binding design Q3/3a |
| `bun.lock` | regenerated via `bun install` (drop `@oven/*` platform packages, `bun` entry, trust name) | D2 |
| `.claude/hooks/scripts/verify-bun-pin.ts` | deleted | D3 |
| `.claude/hooks/tests/verify-bun-pin.test.ts` | deleted (Test-Change trailer) | D3 |
| `.claude/hooks/tests/bun-runtime-pin.test.ts` | dropped `PINNED_REVISION_PREFIX` + pin test; header rewritten to name the repro's reason; `describe` renamed `bun runtime stall repro` (Test-Change trailer) | D4 |
| `.claude/hooks/selftest-timings.json` | removed `verify-bun-pin.test.ts` entry | D5 (file is `--timings` input, not generated) |

Test-commit files: `.claude/skills/admin-factory-update/test/bun-pin-drop.fixtures.ts` (new criterion-3 fixture, D7/D8), `fixture-harness.ts` (gitTry maxBuffer 64MB — real release tree ls-tree ENOBUFS, Test-Change trailer), `.claude/skills/dev-render-satellite/test/render-pinned-runtime.test.ts` (PATH bun, Test-Change trailer, D6).

Docs: none updated — plan found no doc naming the pin; `.claude/hooks/AREA.md` mentions only `--timings`, still true.

## Done-criteria proof

| # | Command (kept via `akrogon run-check`) | Head | Result |
|---|---|---|---|
| 1 | `c1-install`: `rm -rf node_modules` + flocked `bun install --frozen-lockfile --backend=copyfile`, then assert no `node_modules/bun`, no `node_modules/.bin/bun`, no `bun:verify-pin` in package.json | 55d7bcd | `check-c1-install-1794485255106-567100.log` exit 0 (685ms install) |
| 1 | `cheap`: configured check literal (install + `akrogon guard own-modules` + `bun run framework:verify:cheap`) | 55d7bcd | `check-cheap-1794485284442-567468.log` exit 0, ~95s wall; cheap contains no bun-pin check |
| 2 | `hooks-selftest`: `bun run hooks:selftest` | 55d7bcd | `check-hooks-selftest-1794485351080-577411.log` exit 0, 60.9s — 5047 pass incl. `bun runtime stall repro > a spawnSync after…` (log line 9707, 116.73ms) on system bun 1.4.4 |
| 2 aid | `c2-repro`: `bun test --isolate ./.claude/hooks/tests/bun-runtime-pin.test.ts` | 55d7bcd | `check-c2-repro-1794485257771-567204.log` exit 0, 125ms |
| 3 | `c3-consumer`: `bun .claude/skills/admin-factory-update/test/bun-pin-drop.fixtures.ts` | 55d7bcd | `check-c3-consumer-1794485367464-633931.log` exit 0 `bun-pin-drop-ok`, ~140s wall — real consumer at published release 16d679d8, `--ignore-scripts` broken state asserted (placeholder bun.exe, ffmpeg absent), update by live runner built release from the leaf head: `node_modules/bun`+`.bin/bun` absent, `node_modules/ffmpeg-static/ffmpeg` present, `bun run framework:update --check` exit 0 |
| D6 | `d6-render`: `bun test --isolate ./.claude/skills/dev-render-satellite/test/render-pinned-runtime.test.ts` | 55d7bcd | `check-d6-render-1794485258216-567279.log` exit 0, ~300ms — PATH bun spawn while `node_modules/bun` absent |

`akrogon verify` on `55d7bcd955ba19c62a60a08c1473514fba50550c`: **green** (cheap lane on fresh checkout).

Earlier red-at-base evidence recorded in `plan.md` (c3 red4, c1 red, d6 red3, c2 missing-file red) — kept logs listed there.

## Environment note (from planning, still true)

This worktree runs bare `bun` = system bun 1.4.4 (`/usr/bin/bun`); `node_modules/.bin` was only prepended inside `bun run` script envs at base. Criterion 2 was proven on the running bun (system 1.4.4), which is also the consumer-facing runtime the leaf leaves behind. The revision-prefix test was already red at base in this environment — deleted per D4 removes exactly that.

## check.fix — 2026-11-12, F1 repair

B's F1 (`check-b-fresh-clone-1794485521668-650163.log`): `bun-pin-drop.fixtures.ts` resolved the consumer's starting release via `ls-remote WORKTREE_ROOT refs/remotes/origin/release`, which fails in every checkout without that remote-tracking ref — remote-tracking refs are not cloned, and consumers/other checkouts have none.

Repair commit `1ade05db39` (one commit, `Test-Change` trailer citing B's reproduction): the fixture pins the recorded release `16d679d841006c0f235cd8fa9ad7a153f105e2e9` — the real published release for main `07d7438ba6` — and verifies the object exists via `git cat-file -t` inside the locally cloned framework repo. A full clone always carries the object; only the ref was missing. All other assertions unchanged.

Proof after the repair:

- `c3-consumer-f1`: `bun .claude/skills/admin-factory-update/test/bun-pin-drop.fixtures.ts` on `1ade05db39` → `check-c3-consumer-f1-1794485780856-664876.log` exit 0 `bun-pin-drop-ok` (~140s wall).
- `f1-fresh-clone`: same file inside `git clone -q --no-hardlinks` of the leaf head (no `origin/release` — B's exact reproduction setup) → `check-f1-fresh-clone-1794485805509-665845.log` exit 0 `bun-pin-drop-ok`.
- `akrogon verify` on `1ade05db399bd8f8ab51cea4b91dcb5ec1dc5f3a`: **green**.
- Criteria 1 and 2 proofs unchanged inputs — earlier green results stand (`check-c1-install-1794485255106`, `check-cheap-1794485284442`, `check-hooks-selftest-1794485351080`, `check-c2-repro-1794485257771`, `check-d6-render-1794485258216`).

Head after repair: `1ade05db399bd8f8ab51cea4b91dcb5ec1dc5f3a` on base `25b9ba5ad3f090dc8980720babc44c53b1b164c1` (refresh no-op). Prior reviewed head `55d7bcd955`; handed-off head `1ade05db39`.

## Known limitations

- `hooks:selftest` proof ran `bun run` from this worktree whose `node_modules/.bin` has no `bun` — it exercised system bun; the same command inside a `bun run`-spawned env at base used the canary. Both paths resolve one `bun` binary; the repro now guards whichever runs.
- D9 dissent stands: `engines.bun` stays `>=1.3.4` (binding, operator's Off-route item); a consumer on bun <1.4.3 could still hit the stall, caught by name by the kept repro.
- Broken-`bun run` consumers need the operator's one-shot direct start `bun .claude/skills/admin-factory-update/scripts/run-factory-update.ts` (design 6a) — recorded, not automated.

## Grant count lines

No paid or live operations; all proofs local + public downloads (npm registry, GitHub release binaries). `env: []` — no `Missing:` lines. Refresh: `git fetch origin` (coordination command, recorded inline).
