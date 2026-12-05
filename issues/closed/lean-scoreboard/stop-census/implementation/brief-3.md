# Brief 3: stop-census unit 4 — the mixed-code read

## 1. Goal

Produce `.claude/scoreboard/mixed-read.md`: the one-time labelled read of sampled real stops for every mixed code in the class table, per done-criterion 5 of `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-scoreboard/stop-census/brief.md` and plan decisions D13/D14 in `plan.md` (same folder — read both first).

## 2. Numbered acceptance criteria

1. Every stop in the sample set at `/home/ivan/.akrogon/worktrees/framework/stop-census/.temp/stop-census-sample/` (one `<code>/<NN>.json` file per sampled stop, each naming `code`, `ts`, `sessionId`, `file` (transcript path), `toolUseId`) is labelled exactly once in `mixed-read.md` with a label from {right, wrong} and a non-blank reason naming what the check caught or blocked.
2. Every mixed code in `.claude/scoreboard/class-table.ts` (`classTableMixedCodes()`) appears in the read — for a code with zero real stops, one line `code: <code>` with `no real stops` as its note instead of entries.
3. The artifact holds no client text: no `/home/` path strings, no transcript sentences, no file names of client content. Reasons name the mechanism only ("the write was outside the fork's own scratchpad folder and overwrote nothing" not "X wrote foo.md").
4. The format is exactly, one entry per stop:

```
code: <code>
- label: right
  reason: <one line>
- label: wrong
  reason: <one line>
```

(one `code:` header per code, then one `- label:`/`  reason:` pair per sampled stop of that code, in the sample file's numeric order).

5. `bun test --isolate ./.claude/scoreboard/stop-census.test.ts -t "mixed-code read"` passes against your artifact (the artifact function checks). Do not run the other groups: they are other units.

You write and edit no test.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-scoreboard/stop-census/plan.md` — D8 (class table semantics), D13, D14
- `issues/chart/lean-scoreboard/forks/false-stop.md` in `/home/ivan/Work/infra/tamdoma/framework/issues/` (the registered checkout — the table's `Reason and source` column is the classification rationale you judge against)
- `.claude/scoreboard/class-table.ts` — the embedded table (in your worktree after unit 1 lands)
- `.claude/hooks/validation/validate-fork-scratch.ts`, `validate-orchestrator-work.ts`, `validate-handoff-schema.ts`, `validate-log-route.ts`, `validate-phase-sequence.ts`, `../infrastructure/checkpoint-gate.ts` — what each check actually protects, for the codes you read
- The sample set: `/home/ivan/.akrogon/worktrees/framework/stop-census/.temp/stop-census-sample/`
- `ponytail.md` in the implement-issue skill folder

## 4. Change list and needed interfaces

One file: `.claude/scoreboard/mixed-read.md` in your worktree, the format of §2.4, preceded by a header:

```
# Mixed-code read
run date: <YYYY-MM-DD of the scan cache>
class table version: 2026-12-03
sampled: <total entries> stops over <n> codes
```

Reading method: for each sample file, open the named transcript `file` and read the stop row plus roughly 10-30 surrounding rows (the file is JSONL; grep the `toolUseId` or the timestamp to locate the row, then read the lines before and after in that same file — the surrounding turns are the evidence). Judge each stop: `right` when the refusal protected something real (the check caught a genuine violation of what it guards — e.g. a fork overwriting another fork's files, a handoff missing inputs the dispatch truly needs), `wrong` when the refusal stopped benign or correct work (the agent could not have known, the violation is bookkeeping-only, the write was harmless). Where the truth is mixed, judge what the stop cost: a stop whose message sent the agent on a repair detour for a bookkeeping field is `wrong`. When the surrounding rows show the agent immediately routing around the refusal with no harm, that is evidence of `wrong`; when they show the refusal prevented a real corruption, that is evidence of `right`.

Label coverage: the four top mixed codes (fork-scratch, handoff-schema-invalid, orchestrator-write, the log-route sub-codes) carry up to 30 samples each; codes under 10 real rows are read whole. Your sample set is already selected — label exactly what is there, no more, no fewer.

## 5. Do-not, reasons and exceptions

- Do not edit any file other than `.claude/scoreboard/mixed-read.md` (new). No test edits, no scanner edits. Reason: unit separation; exception: none.
- Do not copy client text into the artifact or your report: no file contents, no paths beyond the mechanism. Reason: criterion 5's "no client text" and criterion 1's privacy line; exception: none.
- Do not run the census scan yourself: the sample set is prepared. Reason: the scan is a shared minutes-scale run already done; exception: none.
- If a sample file's transcript is unreadable (truncated, missing), label it `wrong` only when the evidence says so — otherwise record it `right`/`wrong` by the best evidence and say `evidence thin` inside the reason. Never skip one: every sample file must yield exactly one entry. A sample whose transcript file does not exist at all is a mismatch returned to A. Reason: coverage is mechanical and checked; exception: none.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.
- Never run `git stash`; to set work aside commit WIP and before returning `git reset --soft <creation commit>` into one commit.
- You run commands unattended: nothing interactive, no poll loops; re-express harness denials inside the same grant and identity; a value you need that is not declared is a mismatch. No exception.
- Never stop a process by command-line pattern; use `akrogon stop-run <run-id>` or report stuck.

## 6. Ordered steps

1. Read plan.md, the fork class table, and the validators for the mixed codes.
2. List the sample files; count per code.
3. For each code in turn: read each sample's transcript neighborhood, label it, append its entry. Work code by code so a partial pass still lands whole codes.
4. Run the artifact test command of §7.
5. One commit on top of the creation commit. Return the report.

Advisory size: 1 artifact file, roughly 60-150 sample entries; under 120 turns. Beyond that, return a mismatch with evidence.

## 7. Commands

- `bun test --isolate ./.claude/scoreboard/stop-census.test.ts -t "mixed-code read"` — must pass.

Keep its output through `akrogon run-check --name stop-census-u4-mixed -- <cmd>` and cite the printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

The artifact exists, covers every mixed code, passes the function checks; one commit containing exactly it. Fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
