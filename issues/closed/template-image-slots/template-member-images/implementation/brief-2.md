# Unit 2: by_page member alt in extract-template-family.ts

Worktree: `/home/ivan/.akrogon/worktrees/framework/template-member-images-u2`

## 1. Goal

Implement plan decision D5: `applyCompositionExtras` strips `by_page` from declared image entries and injects the member's own `by_page[<slug>].alt`; `media_path` still comes only from the manifest binding.

## 2. Numbered acceptance criteria

1. In `applyCompositionExtras` (`.claude/skills/dev-build-astro/scripts/extract-template-family.ts`), the `declared` flatMap deletes `image.by_page` alongside `image.media_path` for every images[] item.
2. When `item.by_page` is a record and `item.by_page[slug]` is a record with a non-empty string `alt`, the declared image entry's `alt` is set to that member value — overriding any shared `alt` on the entry.
3. `media_path` continues to come only from the manifest (`assignments.get(slug|cid|slot)`); `loadAssignments` unchanged.
4. The committed test `by_page members extract their own alt and manifest image` in `.claude/hooks/tests/extract-template-family-spine.test.ts` passes; the existing golden test still passes.

## 3. Read-first list

- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` — `applyCompositionExtras` (around line 600) is the only function to change; the pattern to copy is the existing `delete image.media_path` and `isRecord`.
- `.claude/hooks/tests/extract-template-family-spine.test.ts` — the committed `by_page members extract their own alt and manifest image` test (bottom of file) is the proof.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` only. No signature changes; `slug` (the member unit_id) is already a parameter of `applyCompositionExtras`. Sibling units edit `image-slot-assignment.ts` and docs — do not touch them.

## 5. Do-not, reasons and exceptions

- Do not edit tests — a red planned test returns a mismatch, never a test fix. Exception: none.
- Do not write `by_page` media_path into member data — the manifest is the binding (C3). Exception: none.
- Do not extend the manifest shape. Exception: a revised brief from A.
- Return a mismatch instead of widening scope or changing an interface; the exception is a revised brief from A authorizing the change.

Restated: mismatches return to A, never silently expand; the only exception is a revised brief from A.

## 6. Ordered steps

1. Run the committed test red-confirm (it fails now — `by_page` copied verbatim, shared `alt` kept).
2. Edit `applyCompositionExtras`: strip `by_page`, inject member `alt`.
3. Re-run the targeted command; iterate to green.
4. Commit only `extract-template-family.ts` on the detached HEAD; return the commit ID and report.

Advisory: 1 file, under 6 turns.

## 7. Commands

```bash
bun install --frozen-lockfile --backend=copyfile
bun test ./.claude/hooks/tests/extract-template-family-spine.test.ts
```

Keep output through `akrogon run-check --name extract-u2 -- <cmd>` from the worktree; if run-check reports no leaf match, pass `--holder /home/ivan/Work/infra/tamdoma/framework/issues/open/template-image-slots/template-member-images`.

## 8. Done-when, evidence and report

Both tests in `extract-template-family-spine.test.ts` green, one commit containing only `extract-template-family.ts`, commit ID returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
