# Sub-brief 1: report reads take pages from the plan (U1)

Worktree: `/home/ivan/.akrogon/worktrees/framework/read-pages-from-plan-u1`, created with `git worktree add --detach` at leaf commit `63af54246752a48ef613dc7fa27cf389071b0fac` (the commit you cherry-pick-read nothing of; it is your base and holds the already-committed red tests).

## 1. Goal

Plan decision D1 of leaf `read-pages-from-plan`: in `.claude/skills/arch-extract-competition-data/scripts/competition-reads.ts`, `buildReport` writes each `reads[]` entry's `pages` copied verbatim (order included) from the `plan.reads` entry with the same id, never from the saved read file's frozen `pages`. Which pages a read serves is a fact of the current plan; a saved read file is frozen history.

## 2. Numbered acceptance criteria

1. Running `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'rpf-c1'` in the worker worktree exits 0: the `[rpf-c1]` case (report pages exactly equal to the plan entries over a drifted hand-written run folder) and the `[rpf-c1-bytes]` case (saved read files byte-identical before and after) both pass.
2. `savedReads` and `buildRead` are unchanged; `buildRead` still writes the plan's pages at read time.
3. The strict `REPORT_SHAPE` is unchanged; report entries still carry `id`, `file`, `status`, optional `failure`, `pages` as before.

These tests are already committed on the leaf branch (your worktree HEAD). You write and edit no test: if `[rpf-c1]`/`[rpf-c1-bytes]` stays red once your code is correct, or its expectation looks wrong, return a mismatch with evidence — never a test fix.

## 3. Read-first list

- `.claude/skills/arch-extract-competition-data/scripts/competition-reads.ts` — `buildReport` (~L408-435), `savedReads` (~L405), `REPORT_SHAPE` (~L99).
- `.claude/skills/arch-extract-competition-data/scripts/report-reads.ts` — the CLI consumer.
- `.claude/hooks/tests/ia-spine.test.ts` — `[rpf-c1]`/`[rpf-c1-bytes]` (stage 3 describe end) and `driftedCompetition` (~L2824) for what they pin.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

- Owned path: `.claude/skills/arch-extract-competition-data/scripts/competition-reads.ts` only. No other file.
- Change: `buildReport` currently re-keys saved reads into `byId` and flattens `done` to `SavedRead[]`, losing the plan entry. Keep plan read and saved read paired through the lookup, and write `pages` from the plan entry. Everything downstream of the pairing is unchanged — `status`, `failure`, `file` keep coming from the saved read (`file: reads/${read.id}.yaml`), `skipped_pages`/`unread_pages` counting is untouched.
- Interfaces: `ReadsPlan`/`PlannedRead`/`SavedRead`/`ReadsReport` types are already exported from the same file; no new exports, no type changes.
- Chunks that must land first: none. Shared test resource: none. Consumed worker output: none.
- Creation commit: `63af54246752a48ef613dc7fa27cf389071b0fac`.

## 5. Do-not, reasons and exceptions

- Do not touch `ia-plan.ts` or any file outside the owned path — unit 2 owns `ia-plan.ts` in parallel; touching it collides. Exception: none.
- Do not write or edit tests — tests are A's, committed already. Exception: none; a wrong or red planned test is a mismatch return.
- Do not change `savedReads`, `buildRead`, the shapes or any CLI — the design locks them unchanged. Exception: a revised brief from A.
- Do not run `git stash` in any form: every worktree of the repo shares one stash and a pop can lift a sibling worker's edit. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft 63af54246752a48ef613dc7fa27cf389071b0fac` and make the unit's one returned commit, so the cherry-pick carries all the work. To check base behavior use a separate worktree of the base instead.
- Do not migrate or rewrite saved read files anywhere — signpost 8a: saved files stay frozen history.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: no files outside the owned path (collision with unit 2), no test edits (tests are locked and owned by A), no locked-surface changes (design), no stash ever (shared-ref hazard; use the WIP-commit/reset replacement), no saved-file writes (locked exclusion), mismatch instead of scope change unless A revises the brief.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in your worktree (dependencies are not committed).
2. Read `buildReport` and the `[rpf-c1]` test; run the section-7 command once to see the current red (`city/alpha/bees` leaking into the report entry).
3. Edit `competition-reads.ts` `buildReport` so `pages` comes from the plan entry.
4. Run the section-7 command; both cases must pass.
5. Commit exactly one commit with a message like `fix(competition-reads): report writes each read's pages from the current plan` — no `Test-Change` trailer needed since you change no test file.
6. Fill section 8 and return.

Advisory size: 1 file, under 8 turns.

## 7. Commands

Targeted test command, run in your worktree root:

```
akrogon run-check --name rpf-u1 -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'rpf-c1'
```

Cite the printed `check rpf-u1: <exit> <path>` line in your report. No other test command; never `akrogon verify`.

## 8. Done-when, evidence and report

Both `[rpf-c1]` and `[rpf-c1-bytes]` green (exit 0) on your commit, pasted `check` line, one commit on the detached HEAD, no other file touched. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
