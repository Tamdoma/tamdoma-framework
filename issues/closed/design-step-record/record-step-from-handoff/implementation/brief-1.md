# Brief 1: null-handoff crash repair (record-step-from-handoff check.fix)

## 1. Goal

Repair the proven product bug from review-B F1: a handoff file containing the valid JSON `null` crashes `record-design-step.ts` with `TypeError: null is not an object (evaluating 'doc.inputs')` before any field diagnostic. Brief criterion 3 and plan D2 require a malformed handoff to exit non-zero naming the missing field. Decision IDs: plan D2 (validation order), D9 (exit codes).

## 2. Numbered acceptance criteria

1. Running `bun .claude/skills/design-satellite-homepage/scripts/record-design-step.ts --handoff <file>` where the file contains exactly `null` exits 1 with stderr naming `inputs.network_id` and writes no log row. The reproduction test already committed on your worktree's HEAD (`f91595bcf1`, case `null.json` in `design-step-log.test.ts`) proves this: it is red on the head before your fix and must be green after.
2. Every other case in `design-step-log.test.ts` stays green unchanged — you write and edit no test.
3. The usage contract (exit 2 shapes) and the evidence/elapsed/pricing logic are behaviorally unchanged.

## 3. Read-first list

- `.claude/skills/design-satellite-homepage/scripts/record-design-step.ts` — the file you repair; `readHandoff` at lines 60-73 and its use at line 75-77.
- `.claude/skills/design-satellite-homepage/test/design-step-log.test.ts` — read the `null.json` case and the malformed-case loop; never edit it.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

- Owns: `.claude/skills/design-satellite-homepage/scripts/record-design-step.ts` only.
- The defect: `readHandoff` casts `JSON.parse(raw)` to `HandoffDoc` without checking the value is an object. `JSON.parse('null')` returns `null`, and `doc.inputs?.network_id` throws because optional chaining is on `.inputs`, not on `doc`.
- Minimal repair shape (you own the exact form): after parsing, when the parsed value is not a plain object (null, a string, a number, a boolean), treat it as a fieldless handoff so validation exits naming `inputs.network_id` — the same outcome D2 specifies for any handoff missing that field. Arrays are objects and already flow to the same diagnostic. Do not add a new error class, do not change exit codes, do not touch the evidence/elapsed/pricing logic.
- Chunks that must land first: none. Shared resource: none. Created at lane commit `f91595bcf1` (filled in by A at wave creation).

## 5. Do-not, reasons and exceptions

- Do not write or edit any test file: the reproduction test is already committed by A; a red or wrong planned test is a mismatch returned to A, never fixed in your worktree. Reason: tests are locked after planning; exception: none for a worker.
- Do not change `design-prep.ts` — it is the producer-shape reference, read-only for this leaf. No exception.
- Do not widen the validation order or the exit-code contract (D2/D9). A conflicting requirement is a mismatch with evidence, not a scope change; the exception is a revised brief from A authorizing it.
- Standing exclusion: never run any `git stash` subcommand — every worktree of a repo shares one stash and a pop can lift a sibling's edit; to check behavior on the base use a second worktree of the base instead. To set work aside, commit it as a WIP commit and before returning `git reset --soft <creation commit>` and make the unit's returned commit once.
- Standing exclusion: run commands unattended — no command that waits on a human, no poll or sleep loop; a slow command runs once in the foreground with the timeout above its expected run time. A harness denial is re-expressed inside the same grant and identity, never routed around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch to A with the denial text verbatim. Name no env file path on a command line; a value you need that is not declared is a mismatch. Reason: no human answers your commands. There is no exception.

Restating: the exclusions exist because tests are locked, scope is fixed, and no human is present; the only exceptions are a revised brief from A (scope) and nothing else.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in your worktree (dependencies for the test run).
2. Read the script and the `null.json` case. Run the red reproduction once to see the current failure: `bun test ./.claude/skills/design-satellite-homepage/test/design-step-log.test.ts -t "refuses malformed"` — expect `null.json` to fail with the TypeError.
3. Edit `readHandoff` (or its caller) so a non-object parsed value takes the missing-field path (criterion 1).
4. Run the full targeted command in section 7; expect 6 pass / 0 fail.
5. Commit only your chunk on top of `f91595bcf1` with a message naming the repair.

Advisory size: 1 file, under 8 turns.

## 7. Commands

Targeted test command (the only test command you run):

```
bun test ./.claude/skills/design-satellite-homepage/test/design-step-log.test.ts
```

Keep its output through `akrogon run-check --name dsl-cli-u1 -- bun test ./.claude/skills/design-satellite-homepage/test/design-step-log.test.ts` and cite the printed `check dsl-cli-u1: <exit> <path>` line.

## 8. Done-when, evidence and report

Acceptance: criteria 1-3 green, one commit on top of `f91595bcf1`, report with the four fill-in lines. Command output kept through `akrogon run-check` citing the `check <label>: <exit> <path>` line; `akrogon log <path>` reads a cited log. Worker commits that change existing test files need a `Test-Change:` trailer — you change none.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
