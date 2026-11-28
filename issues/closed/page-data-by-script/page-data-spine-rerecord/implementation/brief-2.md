# Brief 2 — U2: vocabulary mechanics (criterion 3 code half)

## 1. Goal

Carry `alt` through the singular-image normalization, delete the `.md` section-shape vocabulary copy, and repoint its two `section-contract.js` mentions to the `.ts`. Plan D7-code.

## 2. Numbered acceptance criteria

1. `bun test --isolate ./.claude/hooks/tests/image-slot-assignment.test.ts` — all green, including the new case: `assign` turns `image: {slot, media_path, alt}` into `images: [{slot: 'image', media_path, alt}]`.
2. `bun test --isolate ./.claude/hooks/tests/page-data-guidance.test.ts` — the `section-shape-contract.md is deleted and its four pointers name the .ts` case goes green once your `.md` deletion and `section-contract.js` repoints land (the other two pointers are unit 1's; expect them green only if U1 already landed — judge by content of its failure, not by whether the case is fully green).
3. `_shared/schemas/section-shape-contract.md` is deleted; no `.claude/` reference to it remains except inside your own diff.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/hooks/tests/image-slot-assignment.test.ts:300-320` — the normalization case and fixture.
- `.claude/skills/_shared/scripts/image-slot-assignment.ts:300-330` — the D7 normalization block that drops `alt`.
- `.claude/hooks/tests/page-data-guidance.test.ts` — the pointer/deletion case.
- `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js:140-160,395-415` — the two `section-shape-contract.md` mentions.
- `.claude/skills/_shared/schemas/section-shape-contract.ts` — the live vocabulary the `.md` shadows.

## 4. Change list and needed interfaces

Worker worktree: `/home/ivan/.akrogon/worktrees/framework/page-data-spine-rerecord-u2` at commit `82c644bf2f`. Owned paths:

- `.claude/skills/_shared/scripts/image-slot-assignment.ts` — in the singular `section.image` → `images[]` normalization (~line 312-323), carry `image.alt` into the emitted `images[]` entry when present (same field name `alt`). Nothing else changes: suggestion-only `image` still stays, `by_page` handling untouched.
- `.claude/skills/_shared/schemas/section-shape-contract.md` — delete the file (`git rm`).
- `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js` — the two `section-shape-contract.md` mentions (~lines 149 and 405) become `section-shape-contract.ts`, keeping the `§ Field-Type Purity` anchor if the `.ts` carries an equivalent marker (check; if the `.ts` has no such heading, drop the anchor and name the file).

No prerequisites; disjoint paths from units 1 and 3.

## 5. Do-not, reasons and exceptions

- Do not edit tests — a red or wrong planned test is a mismatch returned to A.
- Do not change any other `images[]`/`image` handling, `checkImageSlots` codes, or the role vocabulary — out of scope.
- Do not `git stash`; WIP-commit then `git reset --soft 82c644bf2f` and make one returned commit.
- Mismatch over scope change; a revised brief from A is the only exception.

## 6. Ordered steps

Advisory size: ~3 files, under 15 turns.

1. Read the normalization block and the test fixture; carry `alt`.
2. `git rm` the `.md`; repoint the two `section-contract.js` comments/mentions; grep `.claude` for remaining `section-shape-contract.md` references outside units' files — report any found in files you don't own (U1 owns the other two pointers).
3. Run section-7 commands.

## 7. Commands

`bun test --isolate ./.claude/hooks/tests/image-slot-assignment.test.ts`
`bun test --isolate ./.claude/hooks/tests/page-data-guidance.test.ts`

## 8. Done-when, evidence and report

Both criteria green or their failures confined to other units' owned text; one commit carrying the changes (deletion included). `Test-Change:` trailers only if a test file is touched — none should be.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
