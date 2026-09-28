# Brief 6: font gate steps

## 1. Goal

Add the blocking font-input checks to `variant-assembler.md` and `publish.md`, and the note-sync step to `whole-skill-mockup-refine.md`. Covers plan D10 and AC11, AC12, AC13.

## 2. Numbered acceptance criteria

1. `variant-assembler.md` gains Step 6.6 between current lines 180 and 181: run `check-font-delivery.ts` on the mockups directory, halt with `HALT: FONT_INPUT_MISSING` or `HALT: FONT_NOTE_STALE` plus the script output. No font is ever swapped silently.
2. `publish.md` gains Step 2.9 after Step 2.6 and before Step 3: run `check-font-delivery.ts` on the staged `<publish_dir>` before the Step 3 upload, with the same HALT literals.
3. `whole-skill-mockup-refine.md` gains Step 6.1 between Step 6 (lines 157-161) and Step 7 (line 163): when a design edit changes a font or its loading, update the working copy's font note to match.
4. All three steps name the exact script path `.claude/skills/_shared/scripts/check-font-delivery.ts` and the `--dir` flag.
5. No other step text in the three files changes.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Worktree `.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md` lines 150-200
- Worktree `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` Steps 2-3
- Worktree `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md` lines 145-175
- Leaf `plan.md` D10

Open the grounding index only if a path above is missing.

## 4. Change list and needed interfaces

Edit in the worktree:

- `.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md`: insert Step 6.6 between lines 180 and 181. Command: `bun .claude/skills/_shared/scripts/check-font-delivery.ts --dir "<mockups_dir>"`. On nonzero exit, end with the HALT literal matching the script's finding code plus the full script output.
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`: insert Step 2.9 after Step 2.6 before Step 3. Command: `bun .claude/skills/_shared/scripts/check-font-delivery.ts --dir "<publish_dir>"`. Same HALT behavior. Do not touch Steps 2.5, 2.6, 3, or 6 (rendered-variant-review owns them).
- `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md`: insert Step 6.1 between lines 161 and 163. Rule: when a design edit changes a font family, face, source, or loading tag, update the working copy's `<script id="font-delivery">` note (families, faces, sources, files, embed URLs) to match before writing `final.html`. Do not touch Step 6 itself (variant-code-carry owns it).

## 5. Do-not, reasons and exceptions

- Do not renumber existing steps or reword adjacent text. Reason: locked scope, other leaves and tests may cite step numbers. Exception: none.
- Do not change the script path, flags, HALT literals, or output codes. Reason: brief 1 owns that contract verbatim. Exception: return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Do not touch code, fixtures, or `package.json`. Reason: other briefs own them. Exception: none.

Restated: reasons are locked step scope, the verbatim brief-1 contract, and single-writer files. The only exception path is a mismatch return leading to a revised brief from B.

## 6. Ordered steps

Advisory size: about 3 files, under 12 turns.

1. Confirm insertion anchors by reading each file (criteria 1-3 anchors).
2. Insert Step 6.6 (criterion 1), Step 2.9 (criterion 2), Step 6.1 (criterion 3), each naming the exact path and flag (criterion 4).
3. Diff review: `git diff --stat` plus a read of each hunk to confirm nothing else changed (criterion 5).

## 7. Commands

Run from the worktree root. This is the only regression command:

```bash
export AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted check used inside the steps: `git diff --stat` and hunk reads from step 3.

## 8. Done-when, evidence and report

Done when all five criteria hold, the diff shows only the three insertions, and the section-7 command passes. Paste command results. No end-to-end artifact is owed by this brief.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
