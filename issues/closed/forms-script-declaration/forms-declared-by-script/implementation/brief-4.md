# Unit brief 4: `prep/forms-provision.md` routes sentence

Worktree: `/home/ivan/.akrogon/worktrees/framework/forms-declared-by-script-u4` (create at leaf HEAD; A fills at wave start — wave 2)

## 1. Goal

Plan decision D4 + lock #769 D3: in `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md`, port Buffalo `f772a0b07`'s hunk — `routes` is the source of every per-route `forms.yaml` entry, and offer forms record every reserved `/<slug>/v/<variant>` route.

## 2. Acceptance criteria

1. The sentence after "Record the form's rendered route: the composition's `page` route for custom maps, and each `pages[]` member's projected route for template maps." reads, verbatim:

   "An offer form also renders on every `/<slug>/v/<variant>` route the offer reserves in `offers.yaml`; record those too. `routes` is the source of every per-route `forms.yaml` entry (`scripts/declare-forms.ts`)."

2. Nothing else in the file changes — Buffalo's base of this file is identical to main, so the head file can also port whole; byte-identical to Buffalo head is acceptable and preferred.

## 3. Read-first

- Buffalo hunk (read-only): `git -C "/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators" show f772a0b07 -- .claude/skills/dev-build-astro/subroutines/prep/forms-provision.md`
- Current file: `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md` (the rendered-route sentence is around line 92, in the form enumeration block of Step 1/Step 3 area)
- `ponytail.md` in the implement-issue skill folder

## 4. Change list and needed interfaces

- One file, one sentence block.
- Owned path: `subroutines/prep/forms-provision.md` (leaf `form-component-wiring` also edits this file's Step 3; your diff is confined to the routes sentence). Shared test resource: none. Prerequisite units: none — this is wave 2 only because waves cap at 3. Creation commit: leaf HEAD at wave-2 start (worktree `forms-declared-by-script-u4`).

## 5. Do-not, reasons and exceptions

- Do not modify tests or any other file. Do not `git stash` (shared stash); WIP commit then `git reset --soft <creation commit>` before one unit commit. Do not stop processes by pattern; `akrogon stop-run <run-id>` only.
- Prose deliverable; no asserting test (criterion 4 read by reviewer). A byte-diff vs Buffalo head is the check.

## 6. Ordered steps

1. `cd` the worktree.
2. Apply the sentence (or port the whole file; base == main so `git show ... > file` is safe — verify with `git diff` that only the routes sentence changed).
3. Commit the single file.

Advisory size: 1 file, under 4 turns.

## 7. Commands

- None required — prose change with no asserting test.

## 8. Done-when, evidence and report

- The two-sentence route recording is present verbatim; diff confined to it; one commit.

Changed files and reasons: <paths and why>
Tests run: <commands and results or "none run, prose only">
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
