# Sub-brief 2: IA reads carry report pages (U2)

Worktree: `/home/ivan/.akrogon/worktrees/framework/read-pages-from-plan-u2`, created with `git worktree add --detach` at leaf commit `63af54246752a48ef613dc7fa27cf389071b0fac` (your base; it holds the already-committed red tests).

## 1. Goal

Plan decision D2 of leaf `read-pages-from-plan`: in `.claude/skills/arch-create-ia/scripts/ia-plan.ts`, `readInputs` gives each read loaded from `report.reads[].file` the `pages` of its `report.yaml` entry (overriding the frozen `pages` key inside the saved read file). Which pages a read serves is a fact of the current plan, and `report.yaml` is the plan-derived surface the IA consumes; saved read files are frozen history.

## 2. Numbered acceptance criteria

1. Running `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'rpf-c2'` in the worker worktree exits 0: over the drifted hand-written run folder, `plan-pages.ts` treats the dropped page `city/alpha/bees` as having no read (pair band `unread`, no `suggestions_due` entry) and the added page `city/beta/bees` as read (merge band, due suggestion).
2. Consumers are untouched: `readHolding`, `cityBand`, `suggestionsDue`, `entryProblems` `readsOf`, `homeReads`, `readMarks` and everything else in the file keep their current code — the fix is confined to the `readInputs` load.
3. No type or export changes: `Inputs.okReads` stays `SavedRead[]`; nothing new is exported.

The test is already committed on the leaf branch (your worktree HEAD). You write and edit no test: if `[rpf-c2]` stays red once your code is correct, or its expectation looks wrong, return a mismatch with evidence — never a test fix.

## 3. Read-first list

- `.claude/skills/arch-create-ia/scripts/ia-plan.ts` — `readInputs` (~L177-191), `readHolding` (~L207).
- `.claude/hooks/tests/ia-spine.test.ts` — `[rpf-c2]` (stage 4 describe start) and `driftedCompetition` (~L2824) for what it pins.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

- Owned path: `.claude/skills/arch-create-ia/scripts/ia-plan.ts` only. No other file.
- Change: in `readInputs`, the line `const current = report.reads.map((entry) => readSavedRead(path.join(files.competition, entry.file)));` currently trusts the saved file's frozen `pages`. Each loaded read must instead carry `entry.pages` (the report entry's list). Minimal shape: spread the saved read and override `pages` with the report entry's.
- Everything downstream (`okReads` filter, `classes`, `localFacts`, `bands`) is unchanged.
- Chunks that must land first: none — the `[rpf-c2]` test hand-writes `report.yaml` itself and does not depend on unit 1's `buildReport` fix. Shared test resource: none. Consumed worker output: none.
- Creation commit: `63af54246752a48ef613dc7fa27cf389071b0fac`.

## 5. Do-not, reasons and exceptions

- Do not touch `competition-reads.ts` or any file outside the owned path — unit 1 owns it in parallel; touching it collides. Exception: none.
- Do not write or edit tests — tests are A's, committed already. Exception: none; a wrong or red planned test is a mismatch return.
- Do not touch `homeReads` or `geoPages` beyond what `readInputs` already feeds them — the sibling leaf `geo-reads-leave-ia-plan` owns their removal; your change must leave them working unchanged. Exception: none.
- Do not change any consumer (`cityBand`, `suggestionsDue`, `unreadReason`, `entryProblems`) — the design locks them unchanged; the whole point is they become correct once their input is correct. Exception: a revised brief from A.
- Do not run `git stash` in any form: every worktree of the repo shares one stash and a pop can lift a sibling worker's edit. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft 63af54246752a48ef613dc7fa27cf389071b0fac` and make the unit's one returned commit, so the cherry-pick carries all the work. To check base behavior use a separate worktree of the base instead.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: no files outside the owned path (collision with unit 1), no test edits (tests are locked and owned by A), no consumer edits (locked design), no stash ever (shared-ref hazard; use the WIP-commit/reset replacement), mismatch instead of scope change unless A revises the brief.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in your worktree (dependencies are not committed).
2. Read `readInputs` and the `[rpf-c2]` test; run the section-7 command once to see the current red (ghost merge band on alpha).
3. Edit `readInputs` so loaded reads carry the report entry's `pages`.
4. Run the section-7 command; it must pass.
5. Commit exactly one commit with a message like `fix(ia-plan): loaded reads carry the report entry's pages` — no `Test-Change` trailer needed since you change no test file.
6. Fill section 8 and return.

Advisory size: 1 file, under 8 turns.

## 7. Commands

Targeted test command, run in your worktree root:

```
akrogon run-check --name rpf-u2 -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'rpf-c2'
```

Cite the printed `check rpf-u2: <exit> <path>` line in your report. No other test command; never `akrogon verify`.

## 8. Done-when, evidence and report

`[rpf-c2]` green (exit 0) on your commit, pasted `check` line, one commit on the detached HEAD, no other file touched. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
