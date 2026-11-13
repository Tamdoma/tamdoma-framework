# Brief 3 (U3): rubric and site-design instruction text

## 1. Goal
Plan D7 (rendered review rubric) and D8 (site-design unit sentence). Brief criteria 7 (rubric part) and 8.

## 2. Acceptance criteria
1. In `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`, Step 2 `header` bullet (line 74):
   - `broken_labels over 0` is described by its code meaning: a top-level nav item with a word split across lines or straddling the viewport edge. Replace "(a link's label clipped or ellipsized)".
   - `label_lines` is added as a measured field at all four widths: each measured control (nav item, header CTA, menu toggle) whose label takes more than one line, with its text and line count. It is not judged on its own.
   - One P1 fail condition is added at header captures: an inline-bar or CTA label listed in `label_lines` fails the entry when the PNG shows it broken against the site's design direction, with a `design` finding whose `failure` names each such label. A side-rail label wrapping between words passes.
2. Line 77 keeps "A missing required measured field fails that entry with the field named" and the verify-gate halt clause. It drops "so reviewer and checker run one rule". It states that the measured fields are the checker's floor, not the whole rule, and that the `label_lines` condition above is judged from the PNG. It must name only that condition as PNG-judged. Reason: the existing recordings are re-derived on the claim that an empty `label_lines` opens no new fail path (plan D10).
3. In `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md`, the desktop nav paragraph (line 42) gains one sentence, outside any fence: inline bar labels and the header CTA stay on one line at 1024 and wider. The sentence must contain the words "inline", "CTA", "one line" and "1024". The rail stays allowed to wrap, so do not mention rails as forbidden.
4. Planned test passes: `bun test ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts` (whole file, including `the site-design unit keeps inline bar labels and the header CTA on one line at 1024 and wider`).

## 3. Read-first
- The rubric lines 60–95 (Step 2 state captures, Step 3 findings map).
- site-design.md line 42 paragraph.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list
Text edits in the two files only (owned paths). No prerequisite, no shared resource. Keep the user's style: plain sentences, no new headings.

## 5. Do-not
- Do not edit `rendered-satellite-variety.md` (plan D12) or `site-design-repair.md`. Reason: out of the locked scope.
- Do not edit tests. A red planned test is a mismatch to return. Exception: a brief revised by A.
- Do not add any other rubric condition or change other entries. Reason: every rubric byte re-binds recordings, and the re-derivation claim rests on the change being limited.
Restated: only the two text files; no variety or repair edits; no test edits (mismatch unless A revises the brief); no other rubric changes.

## 6. Steps
1. Edit the rubric (criteria 1, 2).
2. Edit site-design.md (criterion 3).
3. Run section 7 (criterion 4). Commit `docs(review): label_lines in the header rubric; one-line bar labels in site-design (label-lines D7, D8)`. No co-author line.
Advisory size: 2 files, under 8 turns.

## 7. Commands
- `bun install --frozen-lockfile --backend=copyfile` first.
- `akrogon run-check --name u3-instructions -- bun test ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts`
- `akrogon run-check --name u3-photo-rule -- bun test ./.claude/skills/test-audit-satellite-network/test/photo-relevance-rule.test.ts` (it reads the rubric file).

## 8. Report
Paste the changed rubric sentences verbatim in the report.

Changed files and reasons:
Tests run:
Known limitations:
Unverified criteria:
