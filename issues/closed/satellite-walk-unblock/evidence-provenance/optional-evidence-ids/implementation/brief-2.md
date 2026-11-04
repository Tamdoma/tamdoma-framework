# Sub-brief 2: worker and repair instruction files (plan U2, D4)

## 1. Goal

The five worker-facing instruction files stop asking workers to write or preserve `session_id` and `tool_use_id`. Plan decision D4, leaf criterion 4.

## 2. Numbered acceptance criteria

1. `.claude/skills/write-satellite-batch/SKILL.md` line ~74: the evidence-draft field list drops `session_id`, `tool_use_id` (currently reads "`meta_description`, `applied_ideas`, `session_id`, `tool_use_id`, one anchor judgment for every link…").
2. `SKILL.md` line ~92: the stamp description changes to "Assembly stamps `generation` (source, body_sha256, plus session_id/tool_use_id copied from a draft that already carries them)" or equivalent wording that no longer implies the worker must supply them.
3. `SKILL.md` line ~100: the `dilutor_choice` output shape becomes `{ cycle_id, idea_id, candidate_urls, judged_sources, dilutor_url }`.
4. `.claude/skills/write-satellite-content/subroutines/units/dilutor-choice.md` line ~25: the JSON example drops `"session_id": "...", "tool_use_id": "..."` from the choice shape.
5. `.claude/skills/write-satellite-content/subroutines/targeted/repair-links.md` (:42), `repair-review.md` (:41), `repair-paragraphs.md` (:48): delete the clause "and preserve `session_id`/`tool_use_id` fields per the evidence schema" while keeping "Keep the prior `meta_description` when still valid" — a draft field the worker already holds passes through assembly unchanged, so nothing else needs to ask for it.
6. `grep -n "session_id\|tool_use_id"` over the five files returns zero lines that ask the worker to write or preserve ids (the reworded stamp line in #2 may still name the fields as copied output — that is judged acceptable, not an ask).

## 3. Read-first list

- `.claude/skills/write-satellite-batch/SKILL.md` (:60-105)
- `.claude/skills/write-satellite-content/subroutines/units/dilutor-choice.md` (:15-30)
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-links.md` (:35-50), `repair-review.md` (:35-48), `repair-paragraphs.md` (:42-55)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: the five `.md` files above. No code, no tests, no other files. Prerequisites: none. Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not alter the `claim_bindings`, `anchor_judgments_body_sha256`, `applied_ideas` or refusal instructions — criterion 4 removes only the id asks. Exception: none.
- Do not touch `.claude/skills/write-review-copy/subroutines/lanes/satellite.md` even though it mentions the ids — it is explicitly out of this leaf's scope (plan D6). Exception: none.
- Do not add replacement text telling workers what NOT to write — silence is the instruction; just delete. Exception: the stamp line in #2 keeps a factual note of what assembly writes.
- Restated: delete only the id asks in the five named files; everything else returns a mismatch.

## 6. Ordered steps

1. Edit `SKILL.md` lines ~74, ~92, ~100 — criteria 1-3.
2. Edit `dilutor-choice.md` — criterion 4.
3. Edit the three repair files — criterion 5.
4. Run the grep in criterion 6 and record its output.

Advisory: 5 files, under 20 turns.

## 7. Commands

- `grep -n "session_id\|tool_use_id" .claude/skills/write-satellite-batch/SKILL.md .claude/skills/write-satellite-content/subroutines/units/dilutor-choice.md .claude/skills/write-satellite-content/subroutines/targeted/repair-links.md .claude/skills/write-satellite-content/subroutines/targeted/repair-review.md .claude/skills/write-satellite-content/subroutines/targeted/repair-paragraphs.md` — output pasted into the report (it is the criterion evidence; run it through `akrogon run-check` so the log is cited).

## 8. Done-when, evidence and report

All six acceptance criteria met; commit made in your worktree on the detached HEAD; report the commit ID and the grep output via `akrogon run-check --name <label> -- <cmd>` citing the `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
