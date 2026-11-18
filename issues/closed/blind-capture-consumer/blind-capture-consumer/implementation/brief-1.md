# Brief 1: shared consumer-exclusion list wired into both builders

## 1. Goal

Plan D1–D4: one exclusion list defined once and used by both consumer builders, plus the replay builder's refusal of a non-empty destination. Criteria 1 and 2 of the leaf brief.

## 2. Acceptance criteria

1. New file `.claude/workflow/scripts/lib/consumer-exclusions.ts` exports `CONSUMER_EXCLUDED_DIRS`, `CONSUMER_EXCLUDED_RELS`, `CONSUMER_EXCLUDED_GLOBS`, `CONSUMER_ARCHIVE_PATHSPECS` with the contents below.
2. `createReplayConsumer` applies `CONSUMER_ARCHIVE_PATHSPECS` to its `git archive` and refuses a destination `consumer/` that already holds files: error message names the consumer path; no archive, no extraction, stale bytes untouched.
3. `createAcceptanceConsumer` applies `CONSUMER_ARCHIVE_PATHSPECS` in place of `':!issues'`; its whole-folder delete and lane lock stay as they are.
4. The already-committed tests pass: `bun test --isolate ./.claude/hooks/tests/satellite-replay-consumer.test.ts` and `bun test --isolate ./.claude/hooks/tests/context-acceptance-consumer-lock.test.ts` both exit 0.

## 3. Read-first list

- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` — `createReplayConsumer` (archive call ~line 193), `runGit`.
- `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` — `createAcceptanceConsumer` (archive call `runGit(['archive', '-o', archivePath, 'HEAD', ':!issues'], sourceRoot)` ~line 320).
- `.claude/hooks/tests/satellite-replay-consumer.test.ts` — expected exports and assertions (`EXCLUDED_JUDGE_RELS`, `KEPT_CONSUMER_RELS`, refusal test).
- `.claude/hooks/tests/context-acceptance-consumer-lock.test.ts` — new exclusion case.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths (this unit only):

- `.claude/workflow/scripts/lib/consumer-exclusions.ts` (NEW)
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts`
- `.claude/workflow/scripts/lib/context-acceptance-consumer.ts`

Wave/commit records: wave 1 of 3, no prerequisites, no shared test resource, worker worktree created at the leaf's committed HEAD.

Exclusion list contents (verbatim from plan D4):

```ts
export const CONSUMER_EXCLUDED_DIRS: readonly string[] = [
  'issues',
  'learnings',
  '.claude/hooks/tests/fixtures',
  '.claude/workflow/scripts/fixtures',
  '.claude/workflow/scripts/recordings',
  '.claude/workspaces/seo/satellite-network/test/fixture-network',
  '.claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings',
  '.claude/skills/test-audit-technical-seo/kit/fixtures/recordings',
];
export const CONSUMER_EXCLUDED_GLOBS: readonly string[] = ['**/*.test.*'];
export const CONSUMER_EXCLUDED_RELS: readonly string[] = [
  '.claude/workflow/scripts/lib/satellite-trial.ts',
  '.claude/workflow/scripts/lib/satellite-trial-ledger.ts',
  '.claude/workflow/scripts/lib/satellite-trial-cases.ts',
  '.claude/workflow/scripts/trial-segment-guard.ts',
  '.claude/workflow/scripts/run-satellite-live-replay.ts',
  '.claude/workflow/scripts/check-satellite-live-replay.ts',
  '.claude/workflow/scripts/run-satellite-update-replay.ts',
  '.claude/workflow/scripts/run-satellite-cadence-capture.ts',
];
```

`CONSUMER_ARCHIVE_PATHSPECS` = `['--', '.', ...dirs.map((d) => ':(exclude)' + d), ...globs.map((g) => ':(exclude,glob)' + g), ...rels.map((r) => ':(exclude,glob)' + r)]`. Build it once at module level from the three lists — one definition, no copies. Do not add a leading slash; the repo tests assert the `:(exclude,glob)` prefix-free relative form works (verified on this repo).

`createReplayConsumer` change: after the dirty-tree check and revision resolve, before `fs.mkdirSync(consumerRoot, { recursive: true })`, refuse when `fs.existsSync(consumerRoot) && fs.readdirSync(consumerRoot).length > 0` — throw an `Error` whose message contains `consumerRoot` (the test asserts the full `evidence/consumer` path is present). Archive call becomes `runGit(['archive', '-o', archivePath, revision, ...CONSUMER_ARCHIVE_PATHSPECS], sourceRoot)`.

`createAcceptanceConsumer` change: `runGit(['archive', '-o', archivePath, 'HEAD', ':!issues'], sourceRoot)` → `runGit(['archive', '-o', archivePath, 'HEAD', ...CONSUMER_ARCHIVE_PATHSPECS], sourceRoot)`. Nothing else changes: sweep, lock, delete, trust check stay verbatim.

Update the file-header comments in both libs where they describe the archive (satellite lib says "materializes the named revision into <evidenceDir>/consumer"; acceptance lib documents the `':!issues'` exclusion) so the comment matches behavior — one line each, no docs pass.

## 5. Do-not, reasons and exceptions

- Do not add exclude pathspecs beyond the list; the shared list is the single definition and extra entries would silently widen scope.
- Do not change `createAcceptanceConsumer`'s delete/lock/trust order; crash recovery at the fixed trusted path depends on it.
- Do not touch tests, fixtures, drivers or learnings; later units own them.
- Return a mismatch with evidence to A instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Never run any `git stash` subcommand (worktrees share one stash); to check base behavior use a second worktree of the base. To set work aside commit it as WIP, then `git reset --soft <creation commit>` and make the one returned commit.

## 6. Ordered steps

1. Write `consumer-exclusions.ts` (criteria 1).
2. Edit `satellite-replay-consumer.ts`: import, pathspecs in archive call, non-empty-destination refusal (criteria 2).
3. Edit `context-acceptance-consumer.ts`: import, pathspecs replacing `':!issues'` (criterion 3).
4. Run the two targeted test commands; both green.
5. Commit all changes as ONE commit.

Advisory size: about 3 files and under 15 turns.

## 7. Commands

- `bun test --isolate ./.claude/hooks/tests/satellite-replay-consumer.test.ts`
- `bun test --isolate ./.claude/hooks/tests/context-acceptance-consumer-lock.test.ts`

Run each via `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line. `bun install --frozen-lockfile --backend=copyfile` first in the worker worktree.

## 8. Done-when, evidence and report

Both test commands exit 0; one commit on the worktree HEAD carrying all changes. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
