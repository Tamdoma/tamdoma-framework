# Sub-brief 2: formspark.md restricted-worker clause + forms-provision.md Step 3 sentence

## 1. Goal

Plan decisions D3/D5: restricted batch workers (may not open the business-folder receipt) resolve `form_id` and `botpoison_public_key` from their unit's `form_keys` row; the provision doc's stale "re-reads the receipt" sentence is corrected.

## 2. Acceptance criteria

1. `formspark.md` Step 1 gains, verbatim, after the sentence ending "…authoritative even when a manifest carries older resolved values." and before "Build the action URL":

```md
A batch worker that may not read the business folder resolves `form_id` and
`botpoison_public_key` from its unit's `form_keys` row instead. Page-assembly
prep stamps that row from `form-keys.yaml` after provision reported the key
`ready`, so the receipt checks above already passed for it.
```

2. In `forms-provision.md` Step 3, the sentence "and `forms/formspark` wires from that entry — forms/formspark re-reads the receipt to verify readiness." becomes a statement that batch workers resolve `form_id` and `botpoison_public_key` from the stamped `form_keys` row instead of re-reading the receipt they may not open. Keep the rest of the sentence and the paragraph shape; e.g. "and `forms/formspark` wires from that entry — a batch worker resolves `form_id` and `botpoison_public_key` from the stamped `form_keys` row instead of re-reading the receipt it may not open."

3. No other content of either file changes; formspark.md Step 3's receipt path for unrestricted callers stays untouched.

## 3. Read-first list

- `.claude/skills/_shared/subroutines/forms/formspark.md` — Step 1 target (~line 51).
- `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md` — Step 3 target (~line 192-193).
- `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md` — context only: `form_keys` stamping already exists; do not edit.
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Owns: `.claude/skills/_shared/subroutines/forms/formspark.md`, `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md` only.
- `form_keys` row shape `{key, owner, form_id, botpoison_public_key, file_upload_field?}` is stamped by compute-batch-assignments from `form-keys-v1` minus `routes` — context only.
- Worktree creation commit: `8ae3a83f03` (fill-in at launch).

## 5. Do-not, reasons and exceptions

- Edit nothing outside the two owned files: `component-build.md` and `page-assembly.md` belong to sibling units.
- The unrestricted path still resolves the receipt: never weaken the existing Step 1 checks — they remain authoritative for callers that may read the business folder.
- Do not edit or add tests; a wrong or red planned test is a mismatch returned to A.
- Never run `git stash`: worktrees share one stash. WIP via commit + `git reset --soft <creation commit>` then one returned commit.
- A conflicting requirement returns as a mismatch with evidence; the only exception is a revised brief from A.

## 6. Ordered steps

1. Insert the verbatim paragraph in formspark.md Step 1.
2. Rewrite the re-read sentence in forms-provision.md Step 3.
3. `git diff` both files; one commit e.g. `feat(form-component-wiring): form_keys resolution for restricted form workers`. Return the commit ID.

About 2 files, under 10 turns.

## 7. Commands

No test commands — prose-only. Self-check: `grep -n 'form_keys' .claude/skills/_shared/subroutines/forms/formspark.md` finds the clause; `grep -n 're-reads the receipt' .claude/skills/dev-build-astro/subroutines/prep/forms-provision.md` finds nothing. Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

Both edits present, nothing else changed, one commit containing them.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
