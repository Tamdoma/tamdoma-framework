# Implementation report: satellite-command-set

Serial-solo run (plan: every wave holds one unit). Base `2f1ce72a0d4d544b6ef000ca03840a94aa4585e4`, head `ceb4afd6813051c0ff6e10a39a349a132f3dd791`.

## Refresh

- Pass opened on `origin/main` = `72abc1ff8d` (same as base; no-op).
- Post-commit refresh: `origin/main` moved to `2f1ce72a0d`; branch rebased, prior head `257749cc5b`, new head `ceb4afd68` (3 commits, incl. Applied-pin fixup).

## Changed files

- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` (`f5a4b1e1e5`): hand lists `satelliteSkillNames`/`satelliteAliases` deleted. Public set derived at run time from `admin-satellite-*` folders whose `SKILL.md` front matter carries `user-invocable: true` (new `satelliteSkills()`, `primaryAliases()`). `admin-satellite-skills` asserts front-matter validity + `name === folder` over all admin-satellite folders, lists the derived public set in detail. New `operator-header-parity` result (still `validateStatusHeaderBehavior` for registry row 4): renders `renderNetworkHeader` with a synthetic `NetworkState`, extracts `/cmd` tokens from the nav, and compares with each public skill's primary `satellite-*` alias in both directions (`missing=`/`extra=` name each command; `unresolved=`/`ambiguous=` name each skill). `discoverability` now asserts each public skill's primary alias resolves to the skill through `getSkillByName` (help-file assertion dropped per design exclusion).
- `learnings/LESSONS.md` (`b2c3d32445`): 2026-09-13 satellite-skill-enumeration-drift line removed.
- `learnings/history/2026-09-13-satellite-skill-enumeration-drift.md` (`b2c3d32445`, re-pinned `ceb4afd68`): `Applied 2026-11-18 by f5a4b1e1e5: the blueprint test derives satellite commands from skill front matter`.

## Criterion proofs

1. **Blueprint test green, derived set holds `admin-satellite-republish`, no hand list.** `akrogon run-check --name blueprint-rebased -- bun run test:satellite-network-blueprint` → `check blueprint-rebased: 0`, log `implementation/check-blueprint-rebased-1795007813415-2438554.log`, run on `ceb4afd68`. `admin-satellite-skills` detail lists 12 public skills including `admin-satellite-republish`; `operator-header-parity` lists 12 primary aliases including `satellite-republish`, `missing=`/`extra=` empty. Diff removes both constants. (Earlier same-run greens: `check blueprint-rewrite-2: 0` pre-rebase on `61b8775969`, `check blueprint-restored: 0`.)
2. **Each direction fails by name.** Two uncommitted-edit runs on the pre-rebase content (`61b8775969`; identical source to `f5a4b1e1e5`):
   - (a) synthetic `.claude/skills/admin-satellite-planbreak/SKILL.md` (`user-invocable: true`, alias `satellite-planbreak`) → `check break-new-skill: 1`, log `implementation/check-break-new-skill-1795007766535-2373020.log`: `FAIL operator-header-parity … missing=satellite-planbreak`. The skill also entered the derived `public=` list, proving set derivation.
   - (b) restored (a), appended `/satellite-headeronly` to `operatorCommands` → `check break-header-only: 1`, log `implementation/check-break-header-only-1795007777754-2386248.log`: `FAIL operator-header-parity … extra=satellite-headeronly`.
   - Both edits restored; `check blueprint-restored: 0` confirmed the tree clean before commit.
3. **Lesson stopped.** Diff removes the LESSONS.md line; history file carries `Applied 2026-11-18 by f5a4b1e1e5: the blueprint test derives satellite commands from skill front matter` (hash pinned to the rebased commit in `ceb4afd68`).

## Checks

- `akrogon verify` on `ceb4afd68` → `verify leaf ceb4afd6813051c0ff6e10a39a349a132f3dd791: green` (config `checks.cheap`).
- `bun run hooks:typecheck` → exit 0 during development.
- One in-flight defect found and fixed before commit: nav regex `/[a-z0-9-]*/` matched `</span>`/`</a>` closers (`check blueprint-rewrite: 1`, `extra=span,a`); anchored to element text `>\s*/([a-z0-9][a-z0-9-]*)<`, re-run green. No red with no cause in the diff; no known-red judgments needed.

## Wall time

- `test:satellite-network-blueprint` full run ≈ 35-40 s per run (5 runs this pass, all `akrogon run-check`).
- `akrogon verify` ≈ 4 min.

## Known limitations / unverified

- Criterion-2 break runs ran on the pre-rebase commit `61b8775969`; the rebase onto `2f1ce72a0d` touched no file the breaks depend on (identical test source, same header/skills), so the proof stands on the rebased content.
- `operator-header-parity` judges the rendered nav only; a command rendered outside `<nav>` would be invisible to the check (by design — the nav is the operator surface).
- No grant count lines: `grants: []`, no paid or live operations.
