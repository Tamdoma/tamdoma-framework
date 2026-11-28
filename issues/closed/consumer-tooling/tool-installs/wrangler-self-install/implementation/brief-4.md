# Sub-brief U4: F1+F2 repair in the pages wrangler runner

Worktree: `/home/ivan/.akrogon/worktrees/framework/wrangler-self-install-u4` (created at leaf HEAD `08c2312c5`, detached). Fixes F1 and F2 from `review-B.md` share the same owned file, so they repair as one unit.

## 1. Goal

- F1: post-install halts must carry the expected pin and the reported version (or its explicit absence) in message and context.
- F2: a removal failure inside the installer must not escape as an untyped `Error`; it must surface through the same halt path as any other install failure.

## 2. Acceptance criteria

- `installWranglerTool` never throws: an `rmSync` failure (`error instanceof Error ? error.message : String(error)`) returns `{ exitCode: 1, output: <that message> }`. Only `rmSync` can throw — `spawnSync` returns errors in `result.error`. No broad blanket catch beyond the two `rmSync` calls.
- Post-install second-probe `missing` halt (`WRANGLER_NOT_INSTALLED`): message keeps bin path, install output, and the manual command, and adds the expected pin plus the literal text `no version reported`; context gains `expected: expected` and `actual: null`, keeps `wrangler_bin`.
- Post-install second-probe `failed` halt (`WRANGLER_VERSION_MISMATCH`): same additions — message gains `no version reported`; context gains `expected` and `actual: null`, keeps `exit_code`.
- Post-install `mismatch` halt and all three no-manifest halts: unchanged.
- The committed red tests on your HEAD turn green; the other 80 tests stay green.

## 3. Read-first list

- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts` (~lines 103–150) — the file you edit.
- `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` (~lines 1830–1935) — the committed assertions that pin your messages and context.
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/consumer-tooling/tool-installs/wrangler-self-install/review-B.md` — F1/F2 wording and evidence.
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

One file: `wrangler-runner.ts`. Prerequisite landed: the test commit `08c2312c5` is your base. Owned paths: `wrangler-runner.ts` only. No shared test resource. Worktree creation commit: `08c2312c5`.

Exact green assertions in the committed tests: `context.expected === "4.54.0"`, `context.actual === null`, message contains `no version reported`, `node_modules`, the install output marker, and `bun install --frozen-lockfile --cwd <toolDir>`.

## 5. Do-not, reasons and exceptions

- Do not touch any test file — the new assertions and the reproduction are committed and correct; a red that your code cannot fix is a mismatch return.
- Do not change the no-manifest halts, the mismatch branch, `wrangler-bin.ts`, preflights, or any other file — scope is the two defects.
- Do not add retries, a lock, or a fallback that skips the halt — locked decisions; a failed install must still end in the halt.
- Never run `git stash`; commit work-in-progress instead, then `git reset --soft 08c2312c5` and make the one unit commit before returning.
- Return a mismatch with evidence rather than changing scope; the exception is a revised brief from A.

## 6. Ordered steps

1. `cd` to the worktree; `bun install --frozen-lockfile --backend=copyfile`.
2. Edit `installWranglerTool` so `rmSync` throws become `{exitCode:1, output:<message>}`; edit the `missing` and `failed` post-install halt arms per section 2.
3. Run the targeted command; 83 tests pass. (criteria F1, F2)
4. Commit the single-file change on the detached HEAD; no `Test-Change` trailer (product file only).

Advisory size: 1 file, under 8 turns.

## 7. Commands

- `akrogon run-check --name u4-deploy-core -- bun test ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts`

No other test command; A runs criterion proofs separately.

## 8. Done-when, evidence and report

All section-2 criteria met; `u4-deploy-core` exits 0 with the three previously-red cases green; one commit on the detached HEAD touching only `wrangler-runner.ts`. Cite the `check u4-deploy-core: <exit> <path>` line in the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
