# Brief: unit 2 — quickref halt-code line

Worktree: `/home/ivan/.akrogon/worktrees/framework/upload-scope-guards-u2` (detached HEAD `42aa33782`).

## 1. Goal

Add `UPLOAD_SCOPE_UNSUPPORTED` to the halt-code list in `kit/quickref.md` (plan.md D7). One unit: this file only.

## 2. Acceptance criteria

1. `quickref.md`'s halt-code list contains `- \`UPLOAD_SCOPE_UNSUPPORTED\`` immediately after `- \`UPLOAD_KIT_MISMATCH\``, matching the registration order in `halt-codes.ts` (between `UPLOAD_KIT_MISMATCH` and `UPLOAD_DECLARATION_MISSING`).
2. A second line (comment or the same bullet's continuation consistent with surrounding style) is NOT required; the list is a bare code list. Keep the change to one bullet.
3. No other file changes.

## 3. Read-first list

- `.claude/skills/dev-cf-workers-deploy/kit/quickref.md` — halt-code list around line 79 (`UPLOAD_KIT_MISMATCH`, `UPLOAD_DECLARATION_MISSING` neighbors).

## 4. Change list and needed interfaces

- `kit/quickref.md`: insert one bullet. Owned path: `kit/quickref.md` only. Prerequisites: none. Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not write or edit any test, schema, or code file — outside this unit.
- Do not reformat the list or touch other bullets.
- Return a mismatch with evidence instead of widening scope; the exception is a revised brief from A.

## 6. Ordered steps

1. Insert `- \`UPLOAD_SCOPE_UNSUPPORTED\`` after the `UPLOAD_KIT_MISMATCH` bullet in the halt list.
2. Commit on the detached HEAD: `docs(upload-scope-guards): list UPLOAD_SCOPE_UNSUPPORTED in quickref halts`.

Advisory size: 1 file, under 6 turns.

## 7. Commands

None — no targeted test names this doc change.

## 8. Done-when, evidence and report

The bullet exists in the stated position and the change is committed. Report commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
