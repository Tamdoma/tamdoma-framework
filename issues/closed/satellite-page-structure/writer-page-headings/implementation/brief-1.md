# Implementation brief 1 — assemble-page body-h1 gate (plan D1, criterion 1)

## 1. Goal

`assemble-page.ts` reports one `ASSEMBLY_FINDING` per h1 in the session body, under the existing `paragraphs` kind at page scope (paragraph-0), using `findBodyH1s` from the merged `body-h1-detector` module. The committed tests (red at plan, commit 578bda1) must turn green.

## 2. Acceptance criteria

- `bun test ./.claude/skills/write-satellite-content/test/assemble-page.test.ts -t 'body h1'` passes: an ATX h1 and a setext h1 each produce `ASSEMBLY_FINDING paragraphs frozen-pipes paragraph-0 body_h1: body line <n> <text>`; a clean body reaches `ASSEMBLY_OK`; h2 headings and an h1 inside a fenced block produce no `body_h1` finding.
- No other assembly behavior changes; existing tests in that file still pass.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` — `addFinding`, `emitFindings`, the SOURCE_CHANGED early-emit (~line 328) and the session-body `sessionParas` scan right after it.
- `.claude/shared/satellite-markdown/body-h1.ts` — `findBodyH1s(markdown): BodyH1[]`, `BodyH1 = { line: number; text: string }` (merged at base; import it, never reimplement).
- `.claude/skills/write-satellite-content/test/assemble-page.test.ts` — the committed `body h1 findings` describe (~line 176).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

- Owns: `.claude/skills/write-satellite-content/scripts/assemble-page.ts` only.
- Add the import `import { findBodyH1s } from '../../../shared/satellite-markdown/body-h1';` (relative from `scripts/` up three levels to `.claude/`).
- Immediately after the SOURCE_CHANGED early-emit block (`if (findings.length > 0) return emitFindings();` after the `update.bound_body_sha256` guard) and before the proper-noun scan, scan `sessionBody`:

```ts
for (const h1 of findBodyH1s(sessionBody)) {
  addFinding('paragraphs', 0, 'body_h1: body line ' + h1.line + ' ' + h1.text);
}
if (findings.length > 0) return emitFindings();
```

Placement is deliberate: the session body before link injection (locked decision), and the earliest emit point so a `body_h1` is never reported beside findings whose evidence hash the heading delete invalidates.
- No test writes or edits — the planned tests are committed already.

## 5. Do-not, reasons and exceptions

- Do not touch `findBodyH1s`, the shared module, or any test file: the detector is locked by body-h1-detector and tests are locked after planning. A planned test that stays red once your code is correct is a mismatch returned to A.
- Do not add an `ITEM_KIND` entry to `verify-network.ts`: resolved in plan D2, verify never produces a `body_h1` item.
- Do not reorder or rename the finding kind/detail: `paragraphs` + `body_h1: body line <n> <text>` is the locked format the tests and `repair-paragraphs.md` resolution name.
- Reasons and exceptions restated: a conflicting requirement or red planned test returns a mismatch with evidence, not a scope change; A revises the brief instead.

## 6. Ordered steps

1. Read `assemble-page.ts` top-of-file comment and the finding machinery; add the import and the h1 scan per section 4 (criterion: all four `body h1` tests).
2. Run the section-7 command; expect the four tests green. Fix placement if a test misses.
3. `bun install --frozen-lockfile --backend=copyfile` first if `node_modules` is absent in your worktree.
4. Commit your change on the detached HEAD with message `feat: assemble-page body-h1 finding gate` and return the commit id.

Advisory size: 1 file, under 8 turns.

## 7. Commands

- `bun test ./.claude/skills/write-satellite-content/test/assemble-page.test.ts -t 'body h1'` — the unit's targeted proof.
- `bun test ./.claude/skills/write-satellite-content/test/assemble-page.test.ts` — the whole file must stay green (run once after the gate passes).

## 8. Done-when, evidence and report

Commit id returned, both section-7 commands green with pasted tail output, report lines filled:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
