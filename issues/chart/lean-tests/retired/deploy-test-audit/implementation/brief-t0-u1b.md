# Brief: T0-U1b — deploy-core cases 111-220 verdict table

## 1. Goal

Produce the verdict-table section for the second case range of `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (plan D5, D5a, D9). The file is protected (C-flagged, plan D9): every case is a mechanical KEEP row. No deletion, no edits, no commits.

## 2. Numbered acceptance criteria

1. `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/verdicts/t0-u1b.md` exists with exactly one `## file: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts inventory: <n>` section, where `<n>` is the count of cases you enumerate inside source lines 3730-7708 (the 111th through 220th flat/nested `test(` tokens; loops that generate cases count each generated case as its own inventory line, titled `<loop title> :: <variant>`).
2. The section carries the header annotations `| resources: build server` (correct them if your read shows otherwise) and `| scriptline: test:cf-workers-deploy`, one `- case: <exact test title>` line per enumerated case, and one `- verdict: <case title> | code: KEEP | reason: <one line>` row per case. Every reason names the protection and the outcome guarded, e.g. `protected (C): guards <what the case exercises>` — read enough of each case to name its outcome honestly.
3. Loop-generated cases: enumerate each variant; the inventory count is the runtime case count.
4. You commit nothing. No edits anywhere in the worktree. The verdict table is written by absolute path into the registered checkout (outside any git tree) — this is correct and intended.
5. Your report names the rescued-case evidence handoff: none of the three rescued deploy-core cases (rescue-pack: `capture rejects naming a registered service worker and settles every handler` 3x, `capture refuses a module worker that registers only with its options` 1x) falls in your range — verify this by locating them at lines 10552/11058 (range of T0-U1c) and state it in one line. No diagnosis work in this unit.

## 3. Read-first list

- The leaf plan `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/plan.md` decisions D4, D5, D5a, D9, D10.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` lines 1-1101 (shared harness) — read fully.
- The same file lines 3730-7708 — your case range, read fully.
- `implementation/rescue-pack.md` in the leaf folder — for criterion 5 only.
- This skill folder's `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Write exactly one file: the verdict table at the absolute path in criterion 1 (create the `verdicts/` directory if missing). Nothing else anywhere.
- Table format (machine-parsed — exactness matters):
  - `## file: <repo path> inventory: <n>` — one line, annotations appended after the count as ` | resources: build server | scriptline: test:cf-workers-deploy`. The parser regex reads `^## file: (\S+) inventory: (\d+)` — annotations come after the digits on the same line and must not contain the word `inventory:`.
  - blank line, then `- case: <title>` lines, then `- verdict: <title> | code: KEEP | reason: <reason>` rows. Case titles verbatim; if a title contains `|` write it verbatim in the case line and replace `|` with `/` in the verdict row's title field.
  - Do NOT write `- batch-objection:`/`- batch-answer:` lines; the objection pass adds them.
- You own: the verdict table file only. Shared test resource: none. Consumed output: none. Creation commit of this worktree: 28b9329cebff33de2fb07019e4ebf36d151f2a11.

## 5. Do-not, reasons and exceptions

- Do not edit, delete or commit anything in the worktree — the file is protected and no unit owns it exclusively; a fix-need you spot is a note in your report, never an edit. Exception: none.
- Do not write verdict rows with codes other than KEEP — the file is protected; even a redundant-looking case stays. Exception: none, A4 is verbatim.
- Do not invent case titles or copy them from the design's count — enumerate from the live source. Exception: none.
- Do not run full `bun test` on deploy-core. At most one single-case targeted invocation `bun test --isolate ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t '<exact title>'` to confirm a generated-case shape. Exception: none beyond that one run.
- Return a mismatch with evidence instead of changing scope or the table format; the exception is a revised brief from A authorizing it.
- Standing exclusion: never run any `git stash` subcommand — every worktree of a repo shares one stash and a pop can lift a sibling's edit; to check behavior on the base use a second worktree of the base instead. Replacement for setting work aside: commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once (you have no commits in this unit).
- Standing exclusion: run commands unattended — write no command that waits on a human; write no poll or sleep loop; run a slow command once in the foreground with the tool timeout set above its expected run time and wait on its exit inside your turn; re-express a harness denial inside the same grant and identity, never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch to A with the denial text verbatim; name no env file path on a command line; a value you need that is not declared is a mismatch, not a formulation to work around. No exception.
- Do not stop processes by command-line pattern (`pkill -f`, `killall`, `pgrep ... | xargs kill`); use `akrogon stop-run <run-id>` and report a run you cannot stop as stuck.

Restated: the reasons are protection integrity, parser exactness and shared-worktree safety; the only exceptions are the ones each line names.

## 6. Ordered steps

1. Read the harness (lines 1-1101) and your range (3730-7708) fully. (criteria 1, 2)
2. Enumerate the cases in source order, expanding loops into variants. Write the inventory count and case lines. (criterion 1, 3)
3. Write one KEEP verdict row per case with an honest one-line reason. (criterion 2)
4. Verify counts agree: `python3 -c "rows=[l for l in open('<table>') if l.startswith('- verdict:')]; cases=[l for l in open('<table>') if l.startswith('- case:')]; print(len(rows), len(cases))"`. (criterion 2)
5. Verify criterion 5's statement and write your report. (criteria 4, 5)

Advisory size: 1 file written, ~5,100 lines read, under 30 turns.

## 7. Commands

No test commands needed. Optional single-case probe only: `bun test --isolate ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t '<exact title>'` (`./` prefix mandatory), recorded through `akrogon run-check --name probe-u1b-<n> -- <cmd>`.

## 8. Done-when, evidence and report

Done when the table file exists complete per criteria 1-3, the count check agrees, and your report pastes: the inventory count, the count-check output, the criterion-5 line, and any fix-need notes. Command output you keep goes through `akrogon run-check --name <label> -- <cmd>` citing the printed `check <label>: <exit> <path>` line; `akrogon log <path>` reads a cited log.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
