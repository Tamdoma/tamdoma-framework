# Worker brief 3 — U3 page-assembly `<param>` sentence (template-family-key)

## 1. Goal

One sentence fix in `dev-build-astro/subroutines/phases/page-assembly.md` step 2 (#744, plan decision D5). The `<param>` parenthetical must name the template file key the resolver prints (the file basename without `.json`), because families are now keyed by file basename and `templateType` is only a label — with several files sharing a type, the old text would name the wrong key.

## 2. Numbered acceptance criteria

1. The step-2 `<param>` bullet's parenthetical reads that `<param>` derives from the family key `family-membership.ts check` prints, which is the template composition file's basename without `.json` (`templateType` is a label, never the key). The `service-location` → `[...service_location].astro` example stays valid and stays.
2. The sorted-order collision-suffix rule (`service_location2`) is unchanged.
3. No other line of the file changes: step 1's `templates/[type].json` read and the rest of the subroutine are out of scope (locked plan).

## 3. Read-first list

- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` — step 2 bullets under "Create a root rest route file" (~line 246).
- `.claude/skills/_shared/scripts/family-membership.ts` — header and `loadCompositions` comment (read-only context: what the printed key is).
- This skill folder's `ponytail.md` — smallest diff.

## 4. Change list and needed interfaces

Owns: `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` only.
Prerequisites: none (wave 1, parallel with U1's script change; the sentence stands alone once D1/D2 land).
Worker worktree created at commit `2e85095aff` (leaf HEAD at wave start).

Interfaces: none — markdown only.

## 5. Do-not, reasons and exceptions

- Do not edit any other file or any other line of this file; the parenthetical in step 2 is the whole unit.
- Do not remove the sorted collision-suffix rule or the hyphen-to-underscore rationale — both stay verbatim.
- Do not rephrase step 1's `templates/[type].json` wording — plan keeps it (a reader finds the file by the printed key).
- Return a mismatch with evidence instead of widening scope; the exception is a revised brief from A.
- Never run any `git stash` subcommand — all worktrees share one stash; commit a WIP instead and `git reset --soft 2e85095aff` before the single returned commit.
- Do not stop processes by command-line pattern; use `akrogon stop-run <run-id>` for a stuck run.

Restated: one parenthetical in one markdown file; nothing else moves.

## 6. Ordered steps

1. Read the step-2 bullet in context.
2. Replace the parenthetical `(the template composition's `templateType`, lowercased)` with text naming the template composition file's basename without `.json`, keeping "`templateType` is a label, never the key" semantics explicit (criteria 1–3). Reference wording approved by the plan: `(the template composition file's basename without `.json`; `templateType` is a label, never the key)`.
3. Verify the diff touches exactly one line.

Advisory size: 1 file, 1 line, under 4 turns.

## 7. Commands

No test command — documentation-only unit. Prove the diff is one line: `git diff` before commit shows only the `<param>` bullet line.

## 8. Done-when, evidence and report

One commit carrying the single-line doc change. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
