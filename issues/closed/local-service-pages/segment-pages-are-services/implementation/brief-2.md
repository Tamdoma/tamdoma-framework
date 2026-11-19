# Brief 2: writer Step 4 reads --has-ecommerce from facts/market.yaml (U2)

## 1. Goal

`write-content/subroutines/prep/extract-unit-specs.md` Step 4 passes `--has-ecommerce` when `<business_data_path>/facts/market.yaml` holds `ecommerce_model`, so the IA check and the writer read one source. Plan decision D4.

## 2. Numbered acceptance criteria

1. Step 4 tells the reader to pass `--has-ecommerce` when `<business_data_path>/facts/market.yaml` holds `ecommerce_model`. It no longer says "when the handoff's `has_ecommerce` is true".
2. The rest of Step 4 (command line, scope argument, stdout and exit text) is unchanged.

No planned test: this is a model-read instruction, read by the reviewing seat.

## 3. Read-first list

- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` lines 739-751 (Step 4)
- `.claude/skills/arch-create-wireframe/scripts/wireframe-scripts.ts` line 49 (the same key read by script)
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Replace the sentence "Pass `--has-ecommerce` when the handoff's `has_ecommerce` is true; it unions the Ecommerce TYPE mappings onto the primary scope." with one that names `<business_data_path>/facts/market.yaml` `ecommerce_model` presence as the condition and keeps the "unions the Ecommerce TYPE mappings onto the primary scope" clause.
- Owned path: that file only. Prerequisites: none. Shared test resource: none. Worktree created at `39b2ac757`.

## 5. Do-not, reasons and exceptions

- Do not edit `write-content/SKILL.md` (its `has_ecommerce` input is out of scope, noted for review as plan N3).
- Do not change any other step: the leaf owns only Step 4's condition.
- Do not edit any test.
- Never run any `git stash` subcommand: all worktrees share one stash. Set work aside with a WIP commit, and before returning `git reset --soft 39b2ac757` and make the one unit commit.
- Reasons and exceptions: scope is locked by the plan; the only exception is a revised brief from A.

## 6. Ordered steps

1. Edit the one sentence (criteria 1-2).
2. `git --no-pager diff` and confirm only that sentence changed.
3. Commit once: `docs(write-content prep): Step 4 passes --has-ecommerce from facts/market.yaml ecommerce_model`. No co-author line.

Advisory size: 1 file, under 5 turns.

## 7. Commands

None (no changed-test runner for this text). Show the diff as evidence.

## 8. Done-when, evidence and report

One commit with the one-sentence change.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
