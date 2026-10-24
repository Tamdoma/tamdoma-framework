# Implementation report: satellite-upgrade-seed-release

Serial-solo run (single one-unit wave). Base `bce7309df` → head `7935f1a48` on branch `satellite-upgrade-seed-release`. Rebase onto `origin/main` ran twice, both already current.

## Changed files

- `.claude/skills/dev-render-satellite/scripts/variant-assignment.ts` — one shared `protectedHolder` predicate hoisted before the `plannedVersions` loop replaces both `protectedFlag` definitions (pair dims and profile dim): built holders are protected unless `isTarget && upgradeListed && file.source === 'seed'`; unbuilt holders keep the old `review|fixture` rule. Both `VARIANT_ASSIGNMENT_INVALID` protected-collision halts append `; request renderer_upgrade covering the colliding sites`. Step-3 doc comment updated.
- `.claude/skills/dev-render-satellite/test/variant-assignment.test.ts` — planned tests from the plan commit (`059d17b55`), then two A-side corrections: planted slots for the newer-version leg derived from the OLD table (planted files must parse on 1.7.0), and strict-typecheck fixes (`map` arity, `Map.get` narrowing).

## In-run plan correction

The plan's D1 snippet `!(plan.built && plan.isTarget && plan.upgradeListed && source==='seed')` made every unbuilt seed protected (unbuilt fails the `built` conjunct). `net-pp-f` and the chrome-exhaustion test caught it. Corrected to the three-state form (built→release-gated, unbuilt→old rule); `plan.md` D1 updated in the leaf folder.

## Commands and results

- `bun test ./.claude/skills/dev-render-satellite/test/variant-assignment.test.ts` — 36 pass / 0 fail at `7935f1a48` (worktree run).
- Criterion proofs, green on head `7935f1a48`:
  - c1: `akrogon run-check --name c1 -- bun test ./.claude/skills/dev-render-satellite/test/variant-assignment.test.ts -t "built seed targets release"` → `check c1: 0` (`implementation/check-c1-1792741292755-1668879.log`). Red on base: `VARIANT_ASSIGNMENT_INVALID protected sites s-1 and s-2 share the hero x columns pair` (`implementation/check-c1-1792741042682-1460557.log`).
  - c2: `akrogon run-check --name c2 -- bun test ... -t "protected holders win"` → `check c2: 0` (`implementation/check-c2-1792741292911-1669050.log`). Red on base: `protected sites r-1 and x-2` (`implementation/check-c2-1792741050542-1461375.log`).
  - c3: `akrogon run-check --name c3 -- bun test ... -t "released built seed"` → `check c3: 0` (`implementation/check-c3-1792741293065-1669199.log`). Red on base: `VARIANT_ASSIGNMENT_INVALID` where `VARIANT_SPREAD_EXHAUSTED` was expected (`implementation/check-c3-1792741052699-1461508.log`).
- `akrogon verify` → `verify cheap: 0` green (`implementation/check-cheap-1792741331193-1671178.log`). An earlier run at `bd6ba0339` was red on `skills:typecheck` only (my test file's strict-mode errors, fixed by `7935f1a48`).

## Criterion linkage

1. Built seed upgrade targets release colliding pairs/profiles at pinned and newer versions → c1 test, red→green.
2. Protected holders keep bytes and win; listed protected collision halts naming `renderer_upgrade`; migration, allocation and unbuilt release unchanged (existing tests `net-pp-a/b/f/g/h` green) → c2 test, red→green.
3. Pair and eligible-profile exhaustion halt before any write; rerun writes nothing → c3 test plus rerun assertions in c1/c2, red→green.

## check.fix — F1 (protected-profile collision case)

B's only Fix was a missing criterion-2 case: two protected holders sharing a profile (distinct pairs) must halt `VARIANT_ASSIGNMENT_INVALID` naming both sites and `renderer_upgrade`. Added to the existing c2 fixture (commit `4a1dac762`), shown red on the head against a deliberate weakening of the profile halt to `>= 3` protected holders (`implementation/check-c2-profile-break-1792741663791-1947878.log`), then green after revert (`implementation/check-c2-1792741673091-1955555.log`). Proofs rerun on `4a1dac762` since the test file changed: `check-c1-1792741677071-1958434.log`, `check-c2-1792741673091-1955555.log`, `check-c3-1792741677278-1958744.log`. `akrogon verify` green on `4a1dac762` (`check-cheap-1792741716414-1962324.log`).

## Limitations

None beyond the plan's preserved one: listed review/fixture records stay protected (binding Q2 2a). No `merge_checks` run (no criterion names a whole-suite run). No env names; no grants or produces used.
