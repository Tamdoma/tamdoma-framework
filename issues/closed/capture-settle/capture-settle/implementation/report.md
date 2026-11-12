# Implementation report: capture-settle

Serial-solo run (plan U1, one unit): no workers, no sub-briefs.

Base: `ee56902b25443fecdbceacfdf2300057f65a4b4e` (AKROGON_BASE). Head: `8c668c4f24fe89e1bdd03da2b09498f960527b13`. Shared-context refresh: `git fetch origin` + `git rebase origin/main` — branch already up to date, no move. Setup: `flock ... bun install --frozen-lockfile --backend=copyfile` — no changes.

## Changed files

- `.claude/skills/_shared/libraries/page-measure.mjs` (`b0c9f4a83`): `JS_SETTLE_BODY` + `EXPR_SETTLE` + `settlePage`; settle calls in `measureOnce` (before screenshot, after `emulate_media reduced-motion`, after the flip back to `none`), `captureMenuOpen`, `captureNavGroupsOpen` (inside `EXPR_NAV_GROUP_STATE`, between open and measure), `captureScrolled`, `captureAnchor`, `measureHeaderFit`, `measurePhoneHeader`; `EXPR_MOTION` moved ahead of the screenshot; module header notes the at-rest contract. No exported signature change.
- `.claude/skills/_shared/libraries/page-measure.test.ts` (`efec6b9d6e`, plan pass): five criterion tests, shown red at base.
- `.claude/skills/_shared/libraries/page-measure.test.ts` (`8c668c4f2`, this pass): fixture correction — `finish()` on a non-fill animation reverts to the underlying style, so the criterion-2 `::before` carries its end colour as the base style and its keyframes the mid-flight frame. Cited real output; `Test-Change:` trailer on the commit.

No agent or human doc affected; `.claude/skills/AREA.md` and consumer SKILL.mds describe outcomes, not capture internals.

## Proofs (done-criteria)

All run in the worktree on committed head `8c668c4f24fe` via `akrogon run-check` / `akrogon verify`; sizes "minutes" per plan, wall times recorded.

| Criterion | Command | Log | Result |
|---|---|---|---|
| 1 | `bun test --isolate --timeout=240000 ./.claude/skills/_shared/libraries/page-measure.test.ts -t 'criterion [12]'` | `check-c12-green-1794508763351-2493357.log` | pass (c1 green; c2 red on `::before`, fixture corrected) |
| 2 | same file `-t 'criterion 2'` | `check-c2-green-1794508897548-2539224.log` | pass, ~1.3 s |
| 3 | same file `-t 'criterion [345]'` | `check-c345-green-1794508908535-2539806.log` | pass (c3 ~4.5 s, c4 ~0.8 s, c5 ~3.1 s) |
| 4 | same command as 3 | same log | pass |
| 5 | same command as 3 | same log | pass |
| whole pair | `bun test --isolate --timeout=240000 ./.claude/skills/_shared/libraries/page-measure.test.ts ./.claude/skills/_shared/libraries/satellite-site-capture.test.ts` | `check-full-green-1794509074030-2543198.log` | 50 pass, 0 fail, 162 s |
| checks | `akrogon verify` | `check-cheap-1794509108381-2645320.log` | `verify leaf 8c668c4f24…: green` |

## Condition checks from plan

- C2's deliberate break, run at check.fix (review-B F1): the `playState`, `timeline` and `playbackRate` conditions were temporarily dropped from `JS_SETTLE_BODY` (uncommitted, restored after). `check c2-break-red: 1 .../check-c2-break-red-1794509367264-2836617.log` — criterion 2 went red: `blepsis eval failed: ... Uncaught (in promise)`, because `finish()` throws on the paused animation the `playState` condition excludes, which also proves the exclusions load-bearing before the paused/scroll-driven/zero-rate assertions could run. Restored head rerun `check c2-restore-green: 0 .../check-c2-restore-green-1794509381007-2838198.log` — pass, six assertions.
- C4's ordering half remains a limitation, as planned: finished effects stay in `getAnimations()`, so `motion_observed` cannot discriminate read order through its output; `newly_hidden` supplies the discriminating red→green.
- Criterion-5 mechanism confirmed live: the held PNG's strip edge used the fallback monospace (23 px delta vs instant), matching the base red; with the font wait both rasterize Inter (edge within 4 px).

## check.fix repair (2026-11-12)

Review-B F1 (Handed to A): record the locked deliberate filter break for criterion 2. Done above: red recorded under the break, head restored, green rerun recorded. No code or test changed in the repair; the report's "covered by construction" claim was replaced by the recorded evidence. Branch refresh after repair: already up to date with `origin/main`. Proofs rerun: criterion 2 only (`c2-restore-green`); the other four criterion greens stand — no committed change to their tests, commands or inputs since `check-full-green`. `akrogon verify` reused receipt `a1bc411d-a368-48d6-92fc-59a42d4a351e` (tree `1e1d88d4` unchanged by the reverted break): green on `8c668c4f24fe`.

## Grants and env

No grants, no env names, no `Missing:` lines — no count lines needed and no paid or live operations ran.

## Known limitations / unverified

- `motion_observed` read-order is not test-discriminable (carried from plan).
- Script-chained motion remains out of reach per the locked design.
- Criterion 1's base red relied on click→screenshot latency < 220 ms on this host (observed); the post-fix green is deterministic.
- Slow runs: none (all proofs minutes; `akrogon verify` is the receipted check run).
