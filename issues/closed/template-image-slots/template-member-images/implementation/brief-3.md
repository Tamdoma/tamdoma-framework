# Unit 3: by_page contract, validator, audit and composer docs

Worktree: `/home/ivan/.akrogon/worktrees/framework/template-member-images-u3`

## 1. Goal

Implement plan decisions D6–D7: the composition contract, finalize validator Gates 3–4, slot-audit findings, and the template-composition composer instruction accept and cover the `{slot, by_page}` form.

## 2. Numbered acceptance criteria

1. `kit/contracts.md`: the `images` field bullet accepts `{slot, by_page: {<unit_id>: {media_path, alt}}}` on template entries (member `unit_id` → `{media_path, alt}`, both required). Rule 9 accepts the template `{slot, by_page}` form. Rule 4 path safety covers `images[].by_page.*.media_path`.
2. `subroutines/finalize/composition-validator.md`: Gate 3's scan list covers `images[].by_page.*.media_path`; Gate 4 rule 8 accepts `{slot, by_page}` on template entries, requires `media_path`+`alt` per member value, and treats a `by_page` key not in `pages[]` (or a malformed member value) as a shape finding; Gate 4 rule 9 covers `by_page` member `media_path` values.
3. `subroutines/phases/composition-slot-audit.md`: the path-safety findings bullet covers `by_page` member `media_path`; the shape-findings bullet names a `by_page` key not in the template's `pages[]`.
4. `subroutines/build/template-composition.md`: Step 3 "For each section" gains the `by_page` fill rule: when writer pages name per-member images, emit `{slot, by_page: {<unit_id>: {media_path, alt}}}`; members without a named image are omitted; the shared scalar `media_path` stays a placeholder.
5. Style matches the surrounding doc voice; no doc contradicts the new rule (`kit/quickref.md` needs no change — its `media_path` bullets stay true as scalar rules).

## 3. Read-first list

- `.claude/skills/design-create-compositions/kit/contracts.md` — `images` field bullet (~line 86), rule 4 (~line 352), rule 9 (~line 357); copy the existing bullet/rule voice.
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` — Gate 3 scan list, Gate 4 rules 8–9.
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md` — "Unmappable findings" bullets.
- `.claude/skills/design-create-compositions/subroutines/build/template-composition.md` — Step 3 bullet list.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns the four doc files only. Contract facts: `by_page` maps member `unit_id` → `{media_path, alt}`; it appears only on `template-composition-v1` `images[]` entries; a `by_page` key not in `pages[]` is a shape finding; every member `media_path` passes Gate-3 path safety; scalar `media_path` on a `by_page` entry stays inert. Sibling units edit `image-slot-assignment.ts` and `extract-template-family.ts` — do not touch code.

## 5. Do-not, reasons and exceptions

- Do not edit code or tests. Exception: none.
- Do not rewrite rules beyond by_page acceptance — scalar `media_path` on custom entries stays required. Exception: none.
- Do not describe a `by_page` repair write path — the repair lane is unchanged. Exception: none.
- Return a mismatch instead of widening scope; the exception is a revised brief from A authorizing the change.

Restated: mismatches return to A, never silently expand; the only exception is a revised brief from A.

## 6. Ordered steps

1. Edit `kit/contracts.md` (field bullet + rules 4 and 9).
2. Edit `composition-validator.md` (Gate 3 list; Gate 4 rules 8 and 9).
3. Edit `composition-slot-audit.md` (path-safety bullet; shape-findings bullet).
4. Edit `template-composition.md` (Step 3 bullet).
5. Commit the four files on the detached HEAD; return the commit ID and report.

Advisory: 4 files, under 16 turns.

## 7. Commands

No test command — this unit is docs only. Proof is the four diffs read back after editing.

## 8. Done-when, evidence and report

All four doc edits land in one commit containing only those files; diffs read back correct against criteria 1–4; commit ID returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
