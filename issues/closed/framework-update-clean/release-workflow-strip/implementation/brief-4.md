# Brief 4 (W2U3): replay-consumer delegates its release build to the shared builder

## 1. Goal

Make `.claude/skills/admin-factory-update/test/replay-consumer.ts`'s `buildRelease` call the shared builder (plan D4): one parent, no previous release.

## 2. Numbered acceptance criteria

1. `buildRelease(ref: string): Release` keeps its signature and its `Release` shape (`repo`, `sha`, `mainSha`, `statusBefore`, `statusAfter`).
2. Its body becomes: `statusBefore` snapshot and `mainSha` resolution unchanged; the bare repo init + `git fetch -q WORKTREE_ROOT +refs/*:refs/*` unchanged; then `const sha = buildReleaseCommit({ repoDir: repo, ref: mainSha, previousRef: null })` imported from `../scripts/release-build`; `git update-ref refs/heads/release <sha>`; `statusAfter` snapshot + unchanged-checkout guard unchanged; return unchanged.
3. Deleted here: the temp `indexDir`/`mkdtempSync("replay-index-")` block, the `read-tree`/`git rm`/`write-tree`/`commit-tree` calls and the `finally` around them — the builder owns the index, drops, message, bot identity and commit.
4. The local `releaseEnv` helper stays — `buildSyntheticRef` in `replayRefusals` still uses it for crafted evil refs; do not touch that function.
5. The header comment's "release-branch.yml transform" line is updated to name the shared builder.
6. `BOT_NAME`/`BOT_EMAIL` constants stay only if still used elsewhere in the file (grep before deleting; the report writer and baseline paths may reference them — keep what is still referenced, delete only truly dead code).

## 3. Read-first

- `.claude/skills/admin-factory-update/test/replay-consumer.ts` — `buildRelease` is around line 285; `releaseEnv` and `buildSyntheticRef` show what stays.
- `.claude/skills/admin-factory-update/scripts/release-build.ts` — the builder interface.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Edit only `test/replay-consumer.ts` (~25 lines changed inside `buildRelease`, plus header comment).
- Consumed interface: `import { buildReleaseCommit } from "../scripts/release-build"` — note the file's existing local `buildRelease` name; alias the import (e.g. `buildReleaseCommit`) to avoid the collision, do not rename the local function (callers use it).

## 5. Do-not, reasons and exceptions

- Do not edit any other file — sibling units own the script, workflow and publisher. Exception: none.
- Do not change `Release` shape, the fetch refspec, `mainSha` resolution, the mutation guard or `buildSyntheticRef` — the replay's provenance and refusal coverage depends on them. Exception: none.
- Do not write or edit tests; a red/wrong planned test is a mismatch returned to A. Exception: none.
- Return a mismatch with evidence rather than changing the interface; the exception is a revised brief from A.

## 6. Ordered steps

1. Read the files in section 3.
2. Apply the section-2 edit.
3. Install deps (`bun install --frozen-lockfile --backend=copyfile`).
4. Typecheck the touched file: `bunx tsc --noEmit -p tsconfig.base.json` is too broad — instead run `bun run skills:typecheck` if it covers this file, or `bun --check`/`bun build` equivalent; name the actual narrow command you ran and its result. Do not run `replay-consumer.ts` end-to-end (it is a ~10 minute live replay; A owns the full suite).
5. Commit only `replay-consumer.ts` with a `Test-Change:` trailer naming the path and the delegation reason, no source needed.

Advisory size: 1 file, under 8 turns.

## 7. Commands

- The narrow typecheck you picked in step 4, via `akrogon run-check --name u4-replay-typecheck -- <cmd>`.
- No fixture run is required from you — `release-strip.fixtures.ts` does not exercise `replay-consumer.ts`; A covers it in the final `test:factory-update` run.

## 8. Done-when, evidence and report

`buildRelease` delegates, no functional surface changed, the typecheck passes, and the commit carries the `Test-Change:` trailer. Commit id returned.

Commit: `4037390df` (detached HEAD, worktree /home/ivan/.akrogon/worktrees/framework/release-workflow-strip-u4)

Changed files and reasons: `.claude/skills/admin-factory-update/test/replay-consumer.ts` — `buildRelease` body replaced by `buildReleaseCommit({ repoDir: repo, ref: mainSha, previousRef: null })` + `update-ref refs/heads/release <sha>`; deleted the temp `indexDir`/`mkdtempSync("replay-index-")` block, the `read-tree`/`git rm`/`write-tree`/`commit-tree` calls and their `finally`; added `import { buildReleaseCommit } from "../scripts/release-build"` (aliased import name, local `buildRelease` unchanged for its callers); criterion-5 heading comment now reads "release build (shared builder, bare repo)". `releaseEnv` and `BOT_NAME`/`BOT_EMAIL` kept — still used by `buildSyntheticRef` (line 457).

Tests run:
- `bun install --frozen-lockfile --backend=copyfile` → 619 packages, no lockfile change.
- `akrogon run-check --name u4-replay-typecheck -- bunx tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun .claude/skills/admin-factory-update/test/replay-consumer.ts` → exit 0, no diagnostics. (File is in `skills:typecheck`'s file list; ran the narrow single-file invocation of the same flags instead of the ~150-file script. `release-build.ts` is pulled in through the import.)
- No end-to-end replay run, per step 4/7.

Known limitations: the builder's default drops are `["issues", ".github/workflows/release-branch.yml"]`, so the replayed release tree now also omits the workflow file where the deleted inline code dropped only `issues`. That is the brief-specified call (no `drops` override) and is the intended D4 behaviour, but it does change the release tree the replay serves; only A's full `test:factory-update` run can confirm the downstream assertions still hold.

Unverified criteria: criterion 1–5 verified by diff and typecheck only, not by execution — the ~10-minute live replay is A's. Criterion 3's "no leftover code" checked by reading the diff, not by a linter.
