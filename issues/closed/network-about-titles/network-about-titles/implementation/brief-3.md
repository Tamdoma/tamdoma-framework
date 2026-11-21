# Brief 3: U3b replay and recorder drivers (network-about-titles)

## 1. Goal

Fresh plans now stop with `HALT: ABOUT_TITLES_MISSING` unless `00-network/pools/about-titles.json` names a title for every fresh site. The four non-test drivers that build or plan the pilot-trials or three-theme network must freeze the committed research file with the real title freeze before their first fresh draw. Plan D12 in `/home/ivan/Work/infra/tamdoma/framework/issues/open/network-about-titles/network-about-titles/plan.md` (binding; read D8, D12 and Implementation notes).

## 2. Acceptance criteria

1. `.claude/workflow/scripts/run-satellite-live-replay.ts` `buildResearchOutputs` (`:1294`) runs the freeze `build-pools.ts --about-titles <pilot research> --network-config <cfg> --output-dir <00-network>` before its pools `--check` (`:1303`), with the same `runBun` failure handling as its other build-pools calls.
2. `.claude/workflow/scripts/run-satellite-cadence-capture.ts` runs the freeze after `restoreSnapshot` (`:598`) and before its first plan (`:631`).
3. `.claude/workflow/scripts/run-satellite-update-replay.ts` runs the freeze after its research session and before `planFirstBuild` (`:1353`, called `:1391`). Later cycle plans keep deployed personas and need no title.
4. `.claude/workflow/scripts/record-topic-ownership.ts`: `stageNetwork` (`:97`) copies the three-theme research file to `<net00>/about-titles-research.json`; `replay()` (`:146`) runs the freeze between the plain build and the owned build. The recorded outputs (`appended-observations.json`, `topic-ownership-judgments.json`, `accepted-records.json`, `meta.json`, `receipt.json`) are not re-recorded and not edited.
5. The research files are already committed by A; use them by path:
   - pilot: `.claude/workflow/scripts/fixtures/pilot-trials/about-titles-research.json`
   - three-theme: `.claude/workspaces/seo/satellite-network/test/three-theme-network/00-network/about-titles-research.json`
6. No paid or live session runs. Each driver's existing unpaid tests (find them with `grep -rln "<driver basename without .ts>" .claude --include=*.test.ts`) stay green.

## 3. Read first

- plan.md D8, D12, Implementation notes.
- The four drivers at the cited lines, and how each already calls build-pools (spawned `runBun`/`spawnBun` or in-process `buildPoolsMain`). Copy that style.
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts:204-232` (A's freeze step in `execPoolBuild`, the pattern).
- `/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/implement-issue/ponytail.md`.

## 4. Change list

Owned paths (only these): the four driver files above. Shared test resource: the pilot-trials snapshot and the three-theme recording, read-only. Prerequisites: U1 and A's research files (landed at the worktree commit). Worktree created at commit: a6f1b42b0403715c648c1f5a30f5bfd0cd8288d7 (worktree /home/ivan/.akrogon/worktrees/framework/network-about-titles-u3).

## 5. Do-not, reasons, exceptions

- Do not edit any path with a `test`, `tests`, `fixture(s)` segment or `*.test.*` name: test paths are A's. A red existing test you cannot fix from the driver returns a mismatch with its output.
- Do not run any paid or live session, any `--live`/record mode, or anything that calls a model or DataForSEO. Do not touch recordings, ledgers or `snapshot/` files: recordings are re-recorded, never hand-patched.
- No broad try/catch, no fallback: a freeze failure stops the driver like its other build-pools failures.
- Never run any `git stash` subcommand: all worktrees share one stash. Set work aside as a WIP commit; before returning, `git reset --soft <creation commit>` and make one commit for the unit. No co-author line in the commit.
- Scope or interface changes go to A as a mismatch.

Reasons restated: test paths and recordings have other owners; paid runs are out of scope; the stash is shared.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. record-topic-ownership.ts (criterion 4).
3. run-satellite-live-replay.ts (1).
4. run-satellite-cadence-capture.ts (2).
5. run-satellite-update-replay.ts (3).
6. Find and run each driver's unpaid tests; run the typechecks.

Advisory size: 4 files, under 25 turns.

## 7. Commands

- `akrogon run-check --name u3b-drivers -- sh -c 'bun test <each driver test file found in step 6>'`
- `akrogon run-check --name u3b-typecheck -- sh -c 'bun run skills:typecheck && bun run hooks:typecheck'`

## 8. Done-when and report

Criteria 1-6 met, the found driver tests and typechecks green, one commit. Return the commit id, the test files you ran and the `check <label>: <exit> <path>` lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
