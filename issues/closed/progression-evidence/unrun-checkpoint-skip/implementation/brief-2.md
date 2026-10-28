# Unit D — checkpoint control docs (unrun checkpoint SKIP)

Worktree: `/home/ivan/.akrogon/worktrees/framework/unrun-checkpoint-skip-u2`

## 1. Goal

Criterion 5: the checkpoint control docs state that `CHECKPOINT OVERRIDE: SKIP` also applies to a `checkpoint: true` phase whose skill never ran (no gate armed). Plan decision D7. One sentence each in the two named files.

## 2. Acceptance criteria

- `grep -n 'never ran' .claude/workflow/orchestrator/interaction-checkpoints.md .claude/workflow/orchestrator/invoke-contract.md` shows one hit in each file.

## 3. Read-first list

- `.claude/workflow/orchestrator/interaction-checkpoints.md` — the `CHECKPOINT OVERRIDE: SKIP` bullet under "The user's response is detected by the UserPromptSubmit hook" (~line 288).
- `.claude/workflow/orchestrator/invoke-contract.md` — the override table row (`| CHECKPOINT OVERRIDE: SKIP | ... |`, ~line 115).

## 4. Change list and needed interfaces

Owned paths: the two files above. No other file.

1. `interaction-checkpoints.md`: extend the existing SKIP bullet so it also states the no-gate case, e.g. append "; with no live gate it also applies when the current phase is a `checkpoint: true` phase whose skill never ran, and is refused otherwise" (wording may compress but must state: applies to a checkpoint phase whose skill never ran).
2. `invoke-contract.md`: extend the `CHECKPOINT OVERRIDE: SKIP` table row similarly, e.g. "Advance the checkpoint gate once, recording `skipped` (refused at `approval_required` phases); also applies when the checkpoint skill never ran and no gate is armed".

## 5. Do-not, reasons and exceptions

- Do NOT touch code or tests — unit T owns the product files.
- Do NOT rewrite surrounding lines or tables — one-sentence amendments only; wider rewrites fail the diff check.
- Do NOT state SKIP always succeeds with no gate — the refusals (non-checkpoint phase, `approval_required`, no entry time, invalid selection) stay documented as refusals.
- Any conflict returns a mismatch with evidence; the exception is a revised brief from A.

## 6. Ordered steps

1. Edit `interaction-checkpoints.md` SKIP bullet.
2. Edit `invoke-contract.md` table row.
3. Run the grep acceptance command.

Advisory size: 2 files, under 6 turns.

## 7. Commands

- `akrogon run-check --name 'docs criterion 5' -- grep -n 'never ran' .claude/workflow/orchestrator/interaction-checkpoints.md .claude/workflow/orchestrator/invoke-contract.md`

## 8. Done-when, evidence and report

Grep shows one line in each file; one commit on your detached HEAD carrying only the two files. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
